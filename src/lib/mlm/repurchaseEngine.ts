import { prisma } from '@/lib/prisma';
import { placeInAutoPool } from './autoPoolEngine';
import { creditIncomeWithAutoPoolCheck } from './incomeDistributor';
import { invalidateUserTeamCountsCache, queryBinaryLegVolumes } from './teamUtils';

const REPURCHASE_MATCH_RATE = 0.10; // 10% of 1:1 matched Left & Right BV
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const REP_MATCH_REF_PREFIX = 'REP_MATCH|';

export interface RepurchaseMatchingResult {
  matchedBV: number;
  repurchaseIncome: number;
  totalLeftBV: number;
  totalRightBV: number;
  leftCarryBV: number;
  rightCarryBV: number;
}

function roundTwo(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function parseAlreadyMatchedBV(
  transactions: Array<{ amount: number; referenceId: string | null }>
): number {
  return transactions.reduce((sum, item) => {
    if (item.amount <= 0) return sum;
    if (item.referenceId && item.referenceId.startsWith(REP_MATCH_REF_PREFIX)) {
      const parsed = Number(item.referenceId.split('|')[1]);
      if (Number.isFinite(parsed) && parsed >= 0) {
        return sum + parsed;
      }
    }
    return sum + item.amount / REPURCHASE_MATCH_RATE;
  }, 0);
}

/**
 * Calculates and credits 1:1 Team Repurchase BV Matching Bonus (10% of matched BV to Main Wallet).
 * Uses ledger-derived matched BV tracking and a per-user PostgreSQL advisory lock inside a
 * transaction so concurrent or repeated closing runs cannot double-pay matched BV.
 */
export async function calculateUserRepurchaseMatching(
  userId: string
): Promise<RepurchaseMatchingResult> {
  const istDateKey = new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

  const txOutcome = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`repurchase_closing_${userId}`}))`;

    const user = await tx.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        userCode: true,
        isActive: true,
        wallet: { select: { id: true } },
        directReferrals: {
          select: { id: true, placementPosition: true, isActive: true },
        },
      },
    });

    if (!user || !user.isActive || !user.wallet) {
      return {
        result: {
          matchedBV: 0,
          repurchaseIncome: 0,
          totalLeftBV: 0,
          totalRightBV: 0,
          leftCarryBV: 0,
          rightCarryBV: 0,
        },
        shouldPlaceAutoPool: false,
      };
    }

    const isRoot = user.userCode === 'SGM010001' || user.userCode === 'SGM10001';
    const hasActiveLeft = user.directReferrals.some(
      (d) => d.placementPosition === 'LEFT' && d.isActive
    );
    const hasActiveRight = user.directReferrals.some(
      (d) => d.placementPosition === 'RIGHT' && d.isActive
    );
    const isQualified = isRoot || (hasActiveLeft && hasActiveRight);

    const [{ leftBV: totalLeftBV, rightBV: totalRightBV }, prevTxs] = await Promise.all([
      queryBinaryLegVolumes(userId, tx),
      tx.walletTransaction.findMany({
        where: {
          walletId: user.wallet.id,
          type: 'REPURCHASE_TEAM',
        },
        select: {
          amount: true,
          referenceId: true,
        },
      }),
    ]);

    const alreadyMatchedBV = parseAlreadyMatchedBV(prevTxs);
    const availLeftBV = Math.max(0, roundTwo(totalLeftBV - alreadyMatchedBV));
    const availRightBV = Math.max(0, roundTwo(totalRightBV - alreadyMatchedBV));

    if (!isQualified || availLeftBV <= 0 || availRightBV <= 0) {
      return {
        result: {
          matchedBV: 0,
          repurchaseIncome: 0,
          totalLeftBV,
          totalRightBV,
          leftCarryBV: availLeftBV,
          rightCarryBV: availRightBV,
        },
        shouldPlaceAutoPool: false,
      };
    }

    const matchedBV = roundTwo(Math.min(availLeftBV, availRightBV));
    const repurchaseIncome = roundTwo(matchedBV * REPURCHASE_MATCH_RATE);

    if (matchedBV <= 0 || repurchaseIncome <= 0) {
      return {
        result: {
          matchedBV: 0,
          repurchaseIncome: 0,
          totalLeftBV,
          totalRightBV,
          leftCarryBV: availLeftBV,
          rightCarryBV: availRightBV,
        },
        shouldPlaceAutoPool: false,
      };
    }

    const leftCarryBV = roundTwo(availLeftBV - matchedBV);
    const rightCarryBV = roundTwo(availRightBV - matchedBV);

    const creditResult = await creditIncomeWithAutoPoolCheck({
      userId: user.id,
      amount: repurchaseIncome,
      type: 'REPURCHASE_TEAM',
      remarks: `Team Repurchase BV Matching (1:1 Binary): ${matchedBV} BV matched @ 10% (Left Carry: ${leftCarryBV} BV, Right Carry: ${rightCarryBV} BV)`,
      referenceId: `${REP_MATCH_REF_PREFIX}${matchedBV}|${istDateKey}`,
      tx,
      skipAutoPoolPlacement: true,
    });

    return {
      result: {
        matchedBV,
        repurchaseIncome,
        totalLeftBV,
        totalRightBV,
        leftCarryBV,
        rightCarryBV,
      },
      shouldPlaceAutoPool: Boolean(creditResult.shouldPlaceAutoPool),
    };
  });

  if (txOutcome.shouldPlaceAutoPool) {
    try {
      await placeInAutoPool(userId, 1);
    } catch (poolErr) {
      console.error('AutoPool placement error after repurchase matching deduction:', poolErr);
    }
  }

  if (txOutcome.result.matchedBV > 0) {
    invalidateUserTeamCountsCache(userId);
  }

  return txOutcome.result;
}
