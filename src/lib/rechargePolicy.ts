import { prisma } from '@/lib/prisma';
import { CashbackRechargePolicy } from '@/lib/rechargeConfig';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export interface RechargeCashbackEligibility {
  canUse: boolean;
  enabled: boolean;
  maxPercent: number;
  monthlyLimit: number;
  usedCount: number;
  remainingCount: number | null; // null = unlimited
  periodLabel: string;
  reasonHindi: string;
}

export function getStartOfCurrentIstMonth(): Date {
  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  const year = nowIst.getUTCFullYear();
  const month = nowIst.getUTCMonth(); // 0-indexed
  const startUtcMs = Date.UTC(year, month, 1, 0, 0, 0, 0) - IST_OFFSET_MS;
  return new Date(startUtcMs);
}

export function getCurrentIstMonthLabel(): string {
  const nowIst = new Date(Date.now() + IST_OFFSET_MS);
  return nowIst.toLocaleString('en-IN', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/**
 * Counts how many NON-REFUNDED recharge transactions used Cashback Wallet
 * in the current IST calendar month.
 * Repurchase store orders are strictly excluded from this count.
 */
export async function getMonthlyRechargeCashbackUsage(walletId: string): Promise<{
  usedCount: number;
  periodLabel: string;
}> {
  const monthStart = getStartOfCurrentIstMonth();
  const periodLabel = getCurrentIstMonthLabel();

  const [debits, refunds] = await Promise.all([
    prisma.walletTransaction.findMany({
      where: {
        walletId,
        walletScope: 'SHOPPING',
        type: 'WALLET_PURCHASE',
        createdAt: { gte: monthStart },
        remarks: { contains: 'Recharge', mode: 'insensitive' },
      },
      select: { referenceId: true },
    }),
    prisma.walletTransaction.findMany({
      where: {
        walletId,
        walletScope: 'SHOPPING',
        type: 'SYSTEM_CREDIT',
        createdAt: { gte: monthStart },
        remarks: { contains: 'Refund', mode: 'insensitive' },
      },
      select: { referenceId: true },
    }),
  ]);

  const refundedRefs = new Set(
    refunds.map((r) => r.referenceId).filter((id): id is string => Boolean(id))
  );

  const activeDebitRefs = new Set<string>();
  let unreferencedCount = 0;

  for (const d of debits) {
    if (d.referenceId) {
      if (!refundedRefs.has(d.referenceId)) {
        activeDebitRefs.add(d.referenceId);
      }
    } else {
      unreferencedCount++;
    }
  }

  return {
    usedCount: activeDebitRefs.size + unreferencedCount,
    periodLabel,
  };
}

export async function evaluateRechargeCashbackEligibility(params: {
  walletId: string | null | undefined;
  policy: CashbackRechargePolicy;
}): Promise<RechargeCashbackEligibility> {
  const { walletId, policy } = params;
  const periodLabel = getCurrentIstMonthLabel();

  if (!policy.enabled || policy.maxPercent <= 0) {
    return {
      canUse: false,
      enabled: false,
      maxPercent: policy.maxPercent,
      monthlyLimit: policy.monthlyUsageLimit,
      usedCount: 0,
      remainingCount: 0,
      periodLabel,
      reasonHindi: 'Admin द्वारा रिचार्ज पर Cashback Wallet उपयोग बंद किया गया है। (केवल रीपरचेस में 5% उपयोग होता है)',
    };
  }

  if (!walletId) {
    return {
      canUse: false,
      enabled: policy.enabled,
      maxPercent: policy.maxPercent,
      monthlyLimit: policy.monthlyUsageLimit,
      usedCount: 0,
      remainingCount: policy.monthlyUsageLimit > 0 ? policy.monthlyUsageLimit : null,
      periodLabel,
      reasonHindi: 'वॉलेट सक्रिय नहीं है।',
    };
  }

  const { usedCount } = await getMonthlyRechargeCashbackUsage(walletId);

  if (policy.monthlyUsageLimit === 0) {
    return {
      canUse: true,
      enabled: true,
      maxPercent: policy.maxPercent,
      monthlyLimit: 0,
      usedCount,
      remainingCount: null,
      periodLabel,
      reasonHindi: `हर रिचार्ज पर अधिकतम ${policy.maxPercent}% Cashback Wallet उपयोग उपलब्ध है।`,
    };
  }

  const remainingCount = Math.max(0, policy.monthlyUsageLimit - usedCount);
  if (remainingCount <= 0) {
    return {
      canUse: false,
      enabled: true,
      maxPercent: policy.maxPercent,
      monthlyLimit: policy.monthlyUsageLimit,
      usedCount,
      remainingCount: 0,
      periodLabel,
      reasonHindi: `इस महीने (${periodLabel}) में Cashback Wallet उपयोग सीमा (${usedCount}/${policy.monthlyUsageLimit} बार) पूर्ण हो चुकी है। इस महीने के बाकी रिचार्ज केवल Shopping Wallet से होंगे।`,
    };
  }

  return {
    canUse: true,
    enabled: true,
    maxPercent: policy.maxPercent,
    monthlyLimit: policy.monthlyUsageLimit,
    usedCount,
    remainingCount,
    periodLabel,
    reasonHindi: `इस महीने (${periodLabel}) ${policy.monthlyUsageLimit} में से ${remainingCount} बार रिचार्ज पर अधिकतम ${policy.maxPercent}% Cashback Wallet उपयोग कर सकते हैं।`,
  };
}
