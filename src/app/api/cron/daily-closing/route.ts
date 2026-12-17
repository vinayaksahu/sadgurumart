import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { calculateUserBinaryMatching } from '@/lib/mlm/binaryEngine';
import {
  calculateUserRepurchaseMatching,
  calculateUserSelfRepurchase,
} from '@/lib/mlm/repurchaseEngine';
import { creditSponsorMatchingRoyalty } from '@/lib/mlm/royaltyEngine';
import { syncAllUsersRanks } from '@/lib/mlm/rankEngine';
import { invalidateUserTeamCountsCache } from '@/lib/mlm/teamUtils';
import { verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';

async function processDailyClosing(req: NextRequest) {
  // Security check: authorized via Authorization Bearer / x-cron-secret / query OR Admin/Superadmin cookie
  const { searchParams } = new URL(req.url);
  const authHeader = req.headers.get('authorization');
  const cronSecretBearer =
    authHeader && authHeader.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length).trim()
      : null;
  const cronSecretHeader = req.headers.get('x-cron-secret');
  const cronSecretQuery = searchParams.get('secret');
  const configuredSecret = process.env.CRON_SECRET || 'sgm_daily_cron_secret_2026';

  const isSecretMatch =
    (cronSecretBearer && cronSecretBearer === configuredSecret) ||
    (cronSecretHeader && cronSecretHeader === configuredSecret) ||
    (cronSecretQuery && cronSecretQuery === configuredSecret);

  const adminCookie = req.cookies.get('sgm_admin_token')?.value;
  const superCookie = req.cookies.get('sgm_super_token')?.value;

  const isAuthorizedByAdmin = Boolean(adminCookie && verifyAdminToken(adminCookie));
  const isAuthorizedBySuper = Boolean(superCookie && verifySuperToken(superCookie)?.isStealthMaster);

  if (!isSecretMatch && !isAuthorizedByAdmin && !isAuthorizedBySuper) {
    return {
      authorized: false,
      response: NextResponse.json(
        { error: 'Unauthorized daily closing execution. Admin session or cron secret required.' },
        { status: 401 }
      ),
    };
  }

  console.log('⏰ Starting SGM Mart Daily Midnight Closing Calculation...');

  const activeUsers = await prisma.user.findMany({
    where: { isActive: true },
    select: { id: true, userCode: true, name: true, sponsorId: true },
  });

  let totalMatchedPV = 0;
  let totalMatchingPaid = 0;
  let totalRoyaltyPaid = 0;
  let totalMatchedBV = 0;
  let totalRepurchasePaid = 0;
  let totalSelfBV = 0;
  let totalSelfRepurchasePaid = 0;
  let processedCount = 0;

  for (const user of activeUsers) {
    const matchResult = await calculateUserBinaryMatching(user.id);
    if (matchResult.matchingIncome > 0) {
      totalMatchedPV += matchResult.matchedPV;
      totalMatchingPaid += matchResult.matchingIncome;

      // Credit 10% Sponsor Matching Royalty to direct sponsor
      if (user.sponsorId) {
        const royalty = await creditSponsorMatchingRoyalty(user.id, matchResult.matchingIncome);
        totalRoyaltyPaid += royalty;
      }
    }

    const repurchaseResult = await calculateUserRepurchaseMatching(user.id);
    if (repurchaseResult.repurchaseIncome > 0) {
      totalMatchedBV += repurchaseResult.matchedBV;
      totalRepurchasePaid += repurchaseResult.repurchaseIncome;
    }

    const selfRepResult = await calculateUserSelfRepurchase(user.id);
    if (selfRepResult.selfRepurchaseIncome > 0) {
      totalSelfBV += selfRepResult.creditedSelfBV;
      totalSelfRepurchasePaid += selfRepResult.selfRepurchaseIncome;
    }

    processedCount++;
  }

  // Rank Promotion Check strictly based on cumulative matching reward points (RP)
  await syncAllUsersRanks();

  // Clear cached team volume summaries after closing payouts are recorded
  invalidateUserTeamCountsCache();

  // Update last closing timestamp in system settings
  await prisma.systemSetting.updateMany({
    data: { lastClosingAt: new Date() },
  });

  console.log(
    `✅ Daily Closing Finished. Evaluated: ${processedCount}, Matching PV: ₹${totalMatchingPaid}, Royalty: ₹${totalRoyaltyPaid}, Team Repurchase (${totalMatchedBV} BV): ₹${totalRepurchasePaid}, Self Repurchase (${totalSelfBV} BV): ₹${totalSelfRepurchasePaid}`
  );

  return {
    authorized: true,
    data: {
      success: true,
      message: 'Daily Midnight Closing completed successfully',
      summary: {
        usersEvaluated: processedCount,
        totalMatchedPV,
        totalMatchingPaid,
        totalRoyaltyPaid,
        totalMatchedBV,
        totalRepurchasePaid,
        totalSelfBV,
        totalSelfRepurchasePaid,
        timestamp: new Date().toISOString(),
      },
    },
  };
}

export async function POST(req: NextRequest) {
  try {
    const result = await processDailyClosing(req);
    if (!result.authorized || !result.data) {
      return result.response!;
    }
    return NextResponse.json(result.data);
  } catch (error: any) {
    console.error('Daily closing error:', error);
    return NextResponse.json(
      { error: error.message || 'Daily closing failed' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const result = await processDailyClosing(req);
    if (!result.authorized || !result.data) {
      return result.response!;
    }

    // Check if client expects HTML (browser navigation) or JSON
    const acceptHeader = req.headers.get('accept') || '';
    const wantsJson = acceptHeader.includes('application/json') || new URL(req.url).searchParams.get('format') === 'json';

    if (!wantsJson && acceptHeader.includes('text/html')) {
      // Redirect back to Admin Closing UI with execution summary query parameters
      const url = new URL('/admin/withdrawals', req.url);
      url.searchParams.set('view', 'closing');
      url.searchParams.set('executed', 'true');
      url.searchParams.set('evaluated', String(result.data.summary.usersEvaluated));
      url.searchParams.set('matchedPV', String(result.data.summary.totalMatchedPV));
      url.searchParams.set('matchingPaid', String(result.data.summary.totalMatchingPaid));
      url.searchParams.set('royaltyPaid', String(result.data.summary.totalRoyaltyPaid));
      url.searchParams.set('matchedBV', String(result.data.summary.totalMatchedBV));
      url.searchParams.set('repurchasePaid', String(result.data.summary.totalRepurchasePaid));
      url.searchParams.set('selfBV', String(result.data.summary.totalSelfBV));
      url.searchParams.set('selfRepurchasePaid', String(result.data.summary.totalSelfRepurchasePaid));
      return NextResponse.redirect(url);
    }

    return NextResponse.json(result.data);
  } catch (error: any) {
    console.error('Daily closing error:', error);
    return NextResponse.json(
      { error: error.message || 'Daily closing failed' },
      { status: 500 }
    );
  }
}
