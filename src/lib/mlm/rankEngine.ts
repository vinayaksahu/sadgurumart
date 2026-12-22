import { prisma } from '@/lib/prisma';
import { RankDesignation } from '@prisma/client';
import { RANK_DEFINITIONS, RankDefinition } from './rankData';
import { getRankRPRequirements, normalizeRankRewardsConfig } from './rankConfig';
import { getSystemSettings } from '@/lib/settings';
import { creditIncomeWithAutoPoolCheck } from './incomeDistributor';

export interface UserRankStatus {
  currentRank: RankDefinition | null;
  rankEnum: RankDesignation;
  rankName: string;
  rankHindiName: string;
  rankLevel: number;
  leftRP: number;
  rightRP: number;
  matchedRP: number;
  nextRank: RankDefinition | null;
  progressPercent: number;
  rpNeededForNext: number;
  allRanks: Array<
    RankDefinition & {
      status: 'ACHIEVED' | 'CURRENT' | 'NEXT' | 'LOCKED';
      progressPercent: number;
      rpNeeded: number;
      isCredited?: boolean;
    }
  >;
}

function isRankQualified(
  rank: RankDefinition,
  leftRP: number,
  rightRP: number,
  matchedRP: number
): boolean {
  const { leftReq, rightReq } = getRankRPRequirements(rank);
  if (leftReq === rightReq) {
    return matchedRP >= leftReq;
  }
  return leftRP >= leftReq && rightRP >= rightReq;
}

/**
 * Calculates real-time RP and rank progression for a given user
 */
export function calculateRankProgress(
  user: {
    rank: RankDesignation;
    leftVolumePV?: number;
    rightVolumePV?: number;
    leftCarryForwardPV?: number;
    rightCarryForwardPV?: number;
    totalMatchingPaidPV?: number;
    rewardPointsRP?: number;
  },
  creditedRewardIds: string[] = [],
  ranksConfig: RankDefinition[] = RANK_DEFINITIONS
): UserRankStatus {
  const orderedRanks = [...ranksConfig].sort((a, b) => a.level - b.level);

  // Activation PV volume (Repurchase BV is NOT included in RP or Binary Matching)
  const leftVolPV = (user.leftVolumePV || 0) + (user.leftCarryForwardPV || 0) + (user.totalMatchingPaidPV || 0);
  const rightVolPV = (user.rightVolumePV || 0) + (user.rightCarryForwardPV || 0) + (user.totalMatchingPaidPV || 0);
  
  // Rule: 100 PV = 1 RP (1:1 Left & Right Matching)
  const leftRP = Math.floor(leftVolPV / 100);
  const rightRP = Math.floor(rightVolPV / 100);

  // RP is strictly earned from 1:1 Left & Right Matching (100 PV matched = 1 RP)
  const matchedRP = Math.floor((user.totalMatchingPaidPV || 0) / 100);

  // Find user's highest qualified rank based on configured Left/Right RP (or 1:1 matched RP)
  let qualifiedRankDef: RankDefinition | null = null;
  for (let i = orderedRanks.length - 1; i >= 0; i--) {
    if (isRankQualified(orderedRanks[i], leftRP, rightRP, matchedRP)) {
      qualifiedRankDef = orderedRanks[i];
      break;
    }
  }

  // The true earned rank is based on actual matching/leg RP
  const currentRank = qualifiedRankDef;
  const currentLevel = currentRank ? currentRank.level : 0;
  const maxLevel = orderedRanks.length > 0 ? orderedRanks[orderedRanks.length - 1].level : 15;

  // Next rank is the immediate next milestone
  const nextRank = orderedRanks.find((r) => r.level > currentLevel) || null;

  const computeRankProgressPct = (r: RankDefinition, useInterval: boolean): { pct: number; needed: number } => {
    const { leftReq, rightReq } = getRankRPRequirements(r);
    if (leftReq === rightReq) {
      const needed = Math.max(0, leftReq - matchedRP);
      if (useInterval) {
        const prevRequired = currentRank ? getRankRPRequirements(currentRank).leftReq : 0;
        const interval = Math.max(1, leftReq - prevRequired);
        const progressInInterval = Math.max(0, matchedRP - prevRequired);
        return { pct: Math.min(99, Math.round((progressInInterval / interval) * 100)), needed };
      }
      return { pct: leftReq > 0 ? Math.min(99, Math.round((matchedRP / leftReq) * 100)) : 100, needed };
    }
    const leftNeeded = Math.max(0, leftReq - leftRP);
    const rightNeeded = Math.max(0, rightReq - rightRP);
    const leftRatio = leftReq > 0 ? Math.min(1, leftRP / leftReq) : 1;
    const rightRatio = rightReq > 0 ? Math.min(1, rightRP / rightReq) : 1;
    return {
      pct: Math.min(99, Math.round(((leftRatio + rightRatio) / 2) * 100)),
      needed: Math.max(leftNeeded, rightNeeded),
    };
  };

  let progressPercent = 0;
  let rpNeededForNext = 0;

  if (nextRank) {
    const nextProg = computeRankProgressPct(nextRank, true);
    progressPercent = nextProg.pct;
    rpNeededForNext = nextProg.needed;
  } else if (currentRank && currentRank.level >= maxLevel) {
    progressPercent = 100;
    rpNeededForNext = 0;
  }

  const creditedSet = new Set(creditedRewardIds);

  const allRanks = orderedRanks.map((r) => {
    let status: 'ACHIEVED' | 'CURRENT' | 'NEXT' | 'LOCKED' = 'LOCKED';
    let rankProgress = 0;
    let rpNeeded = 0;

    if (isRankQualified(r, leftRP, rightRP, matchedRP)) {
      if (currentRank && r.level === currentRank.level) {
        status = 'CURRENT';
      } else {
        status = 'ACHIEVED';
      }
      rankProgress = 100;
      rpNeeded = 0;
    } else if (nextRank && r.level === nextRank.level) {
      status = 'NEXT';
      rankProgress = progressPercent;
      rpNeeded = rpNeededForNext;
    } else {
      status = 'LOCKED';
      const p = computeRankProgressPct(r, false);
      rankProgress = p.pct;
      rpNeeded = p.needed;
    }

    const isCredited = creditedSet.has(`REWARD_${r.id}`) || creditedSet.has(r.id);

    return {
      ...r,
      status,
      progressPercent: rankProgress,
      rpNeeded,
      isCredited,
    };
  });

  return {
    currentRank,
    rankEnum: currentRank ? currentRank.id : 'DISTRIBUTOR',
    rankName: currentRank ? currentRank.name : 'Distributor',
    rankHindiName: currentRank ? currentRank.hindiName : 'डिस्ट्रिब्यूटर (शुरुआती)',
    rankLevel: currentLevel,
    leftRP,
    rightRP,
    matchedRP,
    nextRank,
    progressPercent,
    rpNeededForNext,
    allRanks,
  };
}

/**
 * Credits eligible rank rewards to user's main wallet if not already credited.
 * Uses referenceId 'REWARD_' + rank.id for idempotency.
 */
export async function creditEligibleRankRewards(
  userId: string,
  ranksOverride?: RankDefinition[]
): Promise<{
  creditedCount: number;
  creditedAmount: number;
  creditedRanks: string[];
}> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      leftVolumePV: true,
      rightVolumePV: true,
      leftCarryForwardPV: true,
      rightCarryForwardPV: true,
      totalMatchingPaidPV: true,
      wallet: {
        select: {
          id: true,
          transactions: {
            where: {
              type: 'AWARD_REWARD',
            },
            select: {
              referenceId: true,
            },
          },
        },
      },
    },
  });

  if (!user || !user.wallet) {
    return { creditedCount: 0, creditedAmount: 0, creditedRanks: [] };
  }

  const ranksConfig =
    ranksOverride ||
    normalizeRankRewardsConfig((await getSystemSettings() as any)?.rankRewardsConfig).ranks;

  const leftVolPV = (user.leftVolumePV || 0) + (user.leftCarryForwardPV || 0) + (user.totalMatchingPaidPV || 0);
  const rightVolPV = (user.rightVolumePV || 0) + (user.rightCarryForwardPV || 0) + (user.totalMatchingPaidPV || 0);
  const leftRP = Math.floor(leftVolPV / 100);
  const rightRP = Math.floor(rightVolPV / 100);
  const matchedRP = Math.floor((user.totalMatchingPaidPV || 0) / 100);

  const existingRewardRefIds = new Set(
    user.wallet.transactions.map((t) => t.referenceId).filter(Boolean)
  );

  let creditedCount = 0;
  let creditedAmount = 0;
  const creditedRanks: string[] = [];

  for (const rank of ranksConfig) {
    if (isRankQualified(rank, leftRP, rightRP, matchedRP)) {
      const refId = `REWARD_${rank.id}`;
      if (!existingRewardRefIds.has(refId) && rank.rewardValueApprox > 0) {
        await creditIncomeWithAutoPoolCheck({
          userId: user.id,
          amount: rank.rewardValueApprox,
          type: 'AWARD_REWARD',
          referenceId: refId,
          remarks: `रैंक रिवार्ड - ${rank.name} (${rank.hindiName}): ${rank.rewardHindi}`,
        });
        existingRewardRefIds.add(refId);
        creditedCount++;
        creditedAmount += rank.rewardValueApprox;
        creditedRanks.push(rank.name);
      }
    }
  }

  return { creditedCount, creditedAmount, creditedRanks };
}

/**
 * Re-evaluates a single user's rank from DB, upgrades user.rank to qualified rank,
 * and credits any eligible rank rewards to the user's Main Wallet.
 */
export async function syncUserRank(userId: string): Promise<UserRankStatus | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      rank: true,
      leftVolumePV: true,
      rightVolumePV: true,
      leftCarryForwardPV: true,
      rightCarryForwardPV: true,
      totalMatchingPaidPV: true,
      rewardPointsRP: true,
      wallet: {
        select: {
          transactions: {
            where: { type: 'AWARD_REWARD' },
            select: { referenceId: true },
          },
        },
      },
    },
  });

  if (!user) return null;

  const settings = await getSystemSettings();
  const ranksConfig = normalizeRankRewardsConfig((settings as any)?.rankRewardsConfig).ranks;

  // Credit any eligible uncredited rank rewards first
  await creditEligibleRankRewards(userId, ranksConfig);

  const existingRewardRefIds = (user.wallet?.transactions || [])
    .map((t) => t.referenceId)
    .filter(Boolean) as string[];

  const status = calculateRankProgress(user, existingRewardRefIds, ranksConfig);
  const correctRank = status.currentRank ? status.currentRank.id : 'DISTRIBUTOR';

  if (user.rank !== correctRank || user.rewardPointsRP !== status.matchedRP) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        rank: correctRank,
        rewardPointsRP: status.matchedRP,
      },
    });
  }

  return status;
}

/**
 * Evaluates all active members across the database, updates their rank designations,
 * and credits any eligible rank rewards to their Main Wallet.
 */
export async function syncAllUsersRanks(): Promise<{
  totalProcessed: number;
  upgradedCount: number;
  totalRewardsCredited: number;
  totalRewardAmount: number;
}> {
  const settings = await getSystemSettings();
  const ranksConfig = normalizeRankRewardsConfig((settings as any)?.rankRewardsConfig).ranks;

  const users = await prisma.user.findMany({
    select: {
      id: true,
      rank: true,
      leftVolumePV: true,
      rightVolumePV: true,
      leftCarryForwardPV: true,
      rightCarryForwardPV: true,
      totalMatchingPaidPV: true,
      rewardPointsRP: true,
    },
  });

  let upgradedCount = 0;
  let totalRewardsCredited = 0;
  let totalRewardAmount = 0;

  for (const u of users) {
    const status = calculateRankProgress(u, [], ranksConfig);
    const correctRank = status.currentRank ? status.currentRank.id : 'DISTRIBUTOR';

    if (u.rank !== correctRank || u.rewardPointsRP !== status.matchedRP) {
      await prisma.user.update({
        where: { id: u.id },
        data: {
          rank: correctRank,
          rewardPointsRP: status.matchedRP,
        },
      });
      upgradedCount++;
    }

    if (status.currentRank) {
      const rewardRes = await creditEligibleRankRewards(u.id, ranksConfig);
      totalRewardsCredited += rewardRes.creditedCount;
      totalRewardAmount += rewardRes.creditedAmount;
    }
  }

  return {
    totalProcessed: users.length,
    upgradedCount,
    totalRewardsCredited,
    totalRewardAmount,
  };
}
