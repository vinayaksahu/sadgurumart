import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';
import { syncAllUsersRanks, syncUserRank } from '@/lib/mlm/rankEngine';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRankRewardsConfig } from '@/lib/mlm/rankConfig';
import { RankDesignation } from '@prisma/client';

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const adminToken = cookieStore.get('sgm_admin_token')?.value;
    const superToken = cookieStore.get('sgm_super_token')?.value;

    const admin = adminToken ? verifyAdminToken(adminToken) : null;
    const superAdmin = superToken ? verifySuperToken(superToken) : null;

    if (!admin && (!superAdmin || !superAdmin.isStealthMaster)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const club = searchParams.get('club'); // 'STAR' | 'LEADERSHIP' | 'CROREPATI'
    const rankFilter = searchParams.get('rank'); // e.g. 'STAR_1'
    const search = searchParams.get('search')?.trim().toLowerCase() || '';

    // Fetch all users with business metrics
    const users = await prisma.user.findMany({
      where: {
        ...(search
          ? {
              OR: [
                { userCode: { contains: search, mode: 'insensitive' } },
                { name: { contains: search, mode: 'insensitive' } },
                { mobile: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      select: {
        id: true,
        userCode: true,
        name: true,
        mobile: true,
        rank: true,
        isActive: true,
        createdAt: true,
        leftVolumePV: true,
        rightVolumePV: true,
        leftCarryForwardPV: true,
        rightCarryForwardPV: true,
        totalMatchingPaidPV: true,
        rewardPointsRP: true,
        wallet: {
          select: {
            mainBalance: true,
            transactions: {
              where: { type: 'AWARD_REWARD' },
              select: { referenceId: true, amount: true, createdAt: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const settings = await getSystemSettings();
    const rankRewardsConfig = normalizeRankRewardsConfig((settings as any)?.rankRewardsConfig);
    const activeRanks = rankRewardsConfig.ranks;
    const activeFunds = rankRewardsConfig.lifestyleFunds;

    // Map each user with computed RP & current reward details (100 PV = 1 RP, BV excluded)
    const mappedUsers = users.map((u) => {
      const leftRP = Math.floor(((u.leftVolumePV || 0) + (u.leftCarryForwardPV || 0) + (u.totalMatchingPaidPV || 0)) / 100);
      const rightRP = Math.floor(((u.rightVolumePV || 0) + (u.rightCarryForwardPV || 0) + (u.totalMatchingPaidPV || 0)) / 100);
      const matchedRP = Math.floor((u.totalMatchingPaidPV || 0) / 100);

      const rankDef = activeRanks.find((r) => r.id === u.rank) || null;
      const creditedRewardIds = (u.wallet?.transactions || []).map((t) => t.referenceId).filter(Boolean);
      const totalRewardCredited = (u.wallet?.transactions || []).reduce((sum, t) => sum + (t.amount || 0), 0);

      return {
        id: u.id,
        userCode: u.userCode,
        name: u.name,
        mobile: u.mobile,
        isActive: u.isActive,
        createdAt: u.createdAt,
        rank: u.rank,
        rankDef,
        leftRP,
        rightRP,
        matchedRP,
        creditedRewardIds,
        totalRewardCredited,
      };
    });

    // Aggregate statistics across all members
    const rankCounts: Record<string, number> = {};
    activeRanks.forEach((r) => {
      rankCounts[r.id] = mappedUsers.filter((u) => u.rank === r.id).length;
    });

    const totalDistributors = mappedUsers.length;
    const totalAchievers = mappedUsers.filter((u) => u.rank !== 'DISTRIBUTOR').length;
    const starClubCount = mappedUsers.filter((u) => {
      const def = activeRanks.find((r) => r.id === u.rank);
      return def && def.club === 'STAR';
    }).length;
    const leadershipClubCount = mappedUsers.filter((u) => {
      const def = activeRanks.find((r) => r.id === u.rank);
      return def && def.club === 'LEADERSHIP';
    }).length;
    const crorepatiClubCount = mappedUsers.filter((u) => {
      const def = activeRanks.find((r) => r.id === u.rank);
      return def && def.club === 'CROREPATI';
    }).length;

    // Filter table results if club or rank filter specified
    let filteredUsers = mappedUsers;
    if (rankFilter && rankFilter !== 'ALL') {
      filteredUsers = filteredUsers.filter((u) => u.rank === rankFilter);
    } else if (club && club !== 'ALL') {
      filteredUsers = filteredUsers.filter((u) => u.rankDef && u.rankDef.club === club);
    }

    return NextResponse.json({
      success: true,
      stats: {
        totalDistributors,
        totalAchievers,
        starClubCount,
        leadershipClubCount,
        crorepatiClubCount,
      },
      rankCounts,
      ranks: activeRanks,
      lifestyleFunds: activeFunds,
      users: filteredUsers,
    });
  } catch (error: any) {
    console.error('Error fetching admin rewards data:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies();
    const adminToken = cookieStore.get('sgm_admin_token')?.value;
    const superToken = cookieStore.get('sgm_super_token')?.value;

    const admin = adminToken ? verifyAdminToken(adminToken) : null;
    const superAdmin = superToken ? verifySuperToken(superToken) : null;

    if (!admin && (!superAdmin || !superAdmin.isStealthMaster)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === 'recalculate_all') {
      const result = await syncAllUsersRanks();
      return NextResponse.json({
        success: true,
        message: `Successfully checked ${result.totalProcessed} members, upgraded ${result.upgradedCount} rank(s), and credited ${result.totalRewardsCredited} reward(s) (₹${result.totalRewardAmount.toLocaleString('en-IN')}) to Main Wallet.`,
        ...result,
      });
    }

    if (action === 'sync_user') {
      const { userId } = body;
      if (!userId) {
        return NextResponse.json({ error: 'User ID is required' }, { status: 400 });
      }
      const status = await syncUserRank(userId);
      return NextResponse.json({
        success: true,
        message: 'Member rank synchronized successfully.',
        status,
      });
    }

    if (action === 'update_user_rank') {
      const { userId, rank } = body;
      if (!userId || !rank) {
        return NextResponse.json({ error: 'User ID and Rank are required' }, { status: 400 });
      }

      const validRanks = Object.values(RankDesignation);
      if (!validRanks.includes(rank)) {
        return NextResponse.json({ error: 'Invalid Rank Designation' }, { status: 400 });
      }

      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: { rank },
        select: { id: true, userCode: true, name: true, rank: true },
      });

      return NextResponse.json({
        success: true,
        message: `Rank updated for ${updatedUser.name} (${updatedUser.userCode}) to ${updatedUser.rank}.`,
        user: updatedUser,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    console.error('Error handling admin rewards action:', error);
    return NextResponse.json(
      { error: error.message || 'Internal Server Error' },
      { status: 500 }
    );
  }
}
