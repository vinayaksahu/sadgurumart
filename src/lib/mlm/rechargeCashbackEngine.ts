import { TransactionType } from '@prisma/client';
import { getSystemSettings } from '@/lib/settings';
import {
  calculateRechargeIncomeSplit,
  normalizeRechargeConfig,
  resolveOperatorRule,
} from '@/lib/rechargeConfig';

export interface DistributeRechargeCashbackParams {
  tx: any; // Prisma transaction client
  userId: string;
  walletId: string;
  serviceType: 'MOBILE_RECHARGE' | 'DTH_RECHARGE';
  operatorName: string;
  opid: string;
  targetNumber: string;
  rechargeAmount: number;
  orderId: string;
}

export interface DistributeRechargeCashbackResult {
  selfCashback: number;
  teamDistributedTotal: number;
  teamLevelsPaid: number;
  companyCommission: number;
  commissionPercent: number;
}

/**
 * Distributes Recharge Cashback Income on a successful recharge:
 * 1. Self Recharge Cashback -> User's Main Income Wallet (shows in Income History)
 * 2. 20-Level Team Recharge Cashback -> Sponsor upline chain (Levels 1-20) Main Income Wallet
 */
export async function distributeRechargeCashback({
  tx,
  userId,
  walletId,
  serviceType,
  operatorName,
  opid,
  targetNumber,
  rechargeAmount,
  orderId,
}: DistributeRechargeCashbackParams): Promise<DistributeRechargeCashbackResult> {
  const settings = await getSystemSettings();
  const config = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
  const rule = resolveOperatorRule(config, opid);
  const split = calculateRechargeIncomeSplit(rechargeAmount, rule);

  const txType: TransactionType =
    serviceType === 'MOBILE_RECHARGE' ? 'MOBILE_RECHARGE_CASHBACK' : 'DTH_RECHARGE_CASHBACK';

  // 1. Credit Self Recharge Cashback to user's Main Income Wallet
  if (split.selfCashback > 0) {
    const credited = await tx.wallet.update({
      where: { id: walletId },
      data: {
        mainBalance: { increment: split.selfCashback },
        totalEarned: { increment: split.selfCashback },
      },
    });

    await tx.walletTransaction.create({
      data: {
        walletId,
        type: txType,
        walletScope: 'MAIN',
        amount: split.selfCashback,
        closingBalance: credited.mainBalance,
        referenceId: orderId,
        remarks: `Self Recharge Cashback (${rule?.selfPercent ?? 70}% of ${split.commissionPercent}% comm.) on ₹${rechargeAmount} ${operatorName} (${targetNumber})`,
      },
    });
  }

  // 2. Credit 20-Level Team Recharge Cashback up the sponsor chain
  let teamDistributedTotal = 0;
  let teamLevelsPaid = 0;

  if (split.perLevelCashback > 0) {
    const selfUser = await tx.user.findUnique({
      where: { id: userId },
      select: { userCode: true, sponsorId: true },
    });

    const sourceCode = selfUser?.userCode || 'MEMBER';
    let currentSponsorId: string | null = selfUser?.sponsorId ?? null;
    const visited = new Set<string>([userId]);

    for (let level = 1; level <= 20 && currentSponsorId; level++) {
      if (visited.has(currentSponsorId)) break;
      visited.add(currentSponsorId);

      const upline: {
        id: string;
        isActive: boolean;
        sponsorId: string | null;
        wallet: { id: string } | null;
      } | null = await tx.user.findUnique({
        where: { id: currentSponsorId },
        select: {
          id: true,
          isActive: true,
          sponsorId: true,
          wallet: { select: { id: true } },
        },
      });

      if (!upline) break;

      if (upline.isActive && upline.wallet) {
        const updatedUplineWallet = await tx.wallet.update({
          where: { id: upline.wallet.id },
          data: {
            mainBalance: { increment: split.perLevelCashback },
            totalEarned: { increment: split.perLevelCashback },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: upline.wallet.id,
            type: txType,
            walletScope: 'MAIN',
            amount: split.perLevelCashback,
            closingBalance: updatedUplineWallet.mainBalance,
            referenceId: `${orderId}_L${level}`,
            remarks: `Level ${level} Team Recharge Cashback from ${sourceCode} on ₹${rechargeAmount} ${operatorName} (${targetNumber})`,
          },
        });

        teamDistributedTotal = Math.round((teamDistributedTotal + split.perLevelCashback) * 100) / 100;
        teamLevelsPaid++;
      }

      currentSponsorId = upline.sponsorId;
    }
  }

  return {
    selfCashback: split.selfCashback,
    teamDistributedTotal,
    teamLevelsPaid,
    companyCommission: split.companyCommission,
    commissionPercent: split.commissionPercent,
  };
}
