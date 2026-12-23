import { prisma } from '@/lib/prisma';
import { checkKwikApiStatus, getKwikApiOpid, isKwikApiTestMode } from '@/lib/kwikapi';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';
import { distributeRechargeCashback } from '@/lib/mlm/rechargeCashbackEngine';

// Throttle automatic page-load status checks to protect KwikAPI's 100/day status rate limit
const lastAutoCheckMap = new Map<string, number>();
const AUTO_CHECK_COOLDOWN_MS = 2 * 60 * 1000; // 2 minutes per recharge

export interface ReconcileRechargeResult {
  found: boolean;
  alreadyProcessed?: boolean;
  status?: 'SUCCESS' | 'PENDING' | 'FAILED';
  cashbackEarned?: number;
  operatorTxId?: string | null;
  orderId?: string | null;
  refunded?: boolean;
  message?: string;
}

/**
 * Finds the original client order_id (pid) stored in WalletTransaction.referenceId
 * for a UtilityRecharge record. Supports both single-wallet and split-wallet debits.
 */
export async function findRechargeOrderId(recharge: {
  id: string;
  userId: string;
  operatorTxId: string | null;
  targetNumber: string;
  createdAt: Date;
}): Promise<string | null> {
  const wallet = await prisma.wallet.findUnique({
    where: { userId: recharge.userId },
    select: { id: true },
  });

  if (wallet) {
    // 1. Direct match via operatorTxId (when initial response had no opr_id)
    if (recharge.operatorTxId) {
      const directTx = await prisma.walletTransaction.findFirst({
        where: {
          walletId: wallet.id,
          type: 'WALLET_PURCHASE',
          referenceId: recharge.operatorTxId,
        },
        select: { referenceId: true },
      });
      if (directTx?.referenceId) return directTx.referenceId;
    }

    // 2. Fallback match by targetNumber + nearby timestamp (within +/- 5 minutes)
    const windowStart = new Date(recharge.createdAt.getTime() - 5 * 60 * 1000);
    const windowEnd = new Date(recharge.createdAt.getTime() + 5 * 60 * 1000);
    const nearbyTx = await prisma.walletTransaction.findFirst({
      where: {
        walletId: wallet.id,
        type: 'WALLET_PURCHASE',
        createdAt: { gte: windowStart, lte: windowEnd },
        remarks: { contains: recharge.targetNumber },
      },
      orderBy: { createdAt: 'desc' },
      select: { referenceId: true },
    });
    if (nearbyTx?.referenceId) return nearbyTx.referenceId;
  }

  return recharge.operatorTxId;
}

/**
 * Safely reconciles a single PENDING UtilityRecharge against KwikAPI /status.php.
 * Uses a PostgreSQL advisory transaction lock so callback + auto-sync + manual click
 * cannot double-credit cashback or double-refund the wallet.
 */
export async function reconcilePendingRecharge(
  rechargeId: string,
  options?: {
    clientOrderId?: string;
    hintStatus?: 'SUCCESS' | 'PENDING' | 'FAILED';
    hintOperatorRef?: string | null;
    skipRemoteVerify?: boolean;
  }
): Promise<ReconcileRechargeResult> {
  const recharge = await prisma.utilityRecharge.findUnique({
    where: { id: rechargeId },
  });

  if (!recharge) {
    return { found: false, message: 'Recharge record not found.' };
  }

  if (recharge.status !== 'PENDING') {
    return {
      found: true,
      alreadyProcessed: true,
      status: recharge.status as 'SUCCESS' | 'FAILED',
      cashbackEarned: recharge.cashbackEarned,
      operatorTxId: recharge.operatorTxId,
    };
  }

  const orderId = options?.clientOrderId || (await findRechargeOrderId(recharge));
  if (!orderId) {
    return {
      found: true,
      status: 'PENDING',
      message: 'Order reference ID not found for status check.',
    };
  }

  let verifiedStatus: 'SUCCESS' | 'PENDING' | 'FAILED' = options?.hintStatus || 'PENDING';
  let verifiedRef: string | null = options?.hintOperatorRef || recharge.operatorTxId || orderId;
  let statusMessage = 'Status checked.';

  if (!options?.skipRemoteVerify && !isKwikApiTestMode()) {
    const check = await checkKwikApiStatus(orderId);
    verifiedStatus = check.status;
    statusMessage = check.message;
    if (check.operatorTxId) {
      verifiedRef = check.operatorTxId;
    }
  }

  if (verifiedStatus === 'PENDING') {
    return {
      found: true,
      status: 'PENDING',
      orderId,
      operatorTxId: verifiedRef,
      message: statusMessage || 'Recharge is still pending at operator end.',
    };
  }

  const wallet = await prisma.wallet.findUnique({
    where: { userId: recharge.userId },
  });

  if (!wallet) {
    return { found: true, status: 'PENDING', message: 'User wallet not found.' };
  }

  const settings = await getSystemSettings();
  const rechargeConfig = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
  const opid =
    rechargeConfig.activeOpids[recharge.operatorName] ||
    getKwikApiOpid(recharge.operatorName) ||
    '8';

  const txResult = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`recharge_reconcile_${recharge.id}`}))`;

    const fresh = await tx.utilityRecharge.findUnique({
      where: { id: recharge.id },
    });

    if (!fresh || fresh.status !== 'PENDING') {
      return {
        alreadyProcessed: true,
        status: (fresh?.status || 'PENDING') as 'SUCCESS' | 'PENDING' | 'FAILED',
        cashbackEarned: fresh?.cashbackEarned ?? 0,
        operatorTxId: fresh?.operatorTxId ?? verifiedRef,
        refunded: false,
      };
    }

    if (verifiedStatus === 'FAILED') {
      const purchaseTxs = await tx.walletTransaction.findMany({
        where: {
          walletId: wallet.id,
          referenceId: orderId,
          type: 'WALLET_PURCHASE',
        },
      });

      let refundShopping = 0;
      let refundShopWallet = 0;
      let refundMain = 0;
      for (const ptx of purchaseTxs) {
        if (ptx.walletScope === 'MAIN') refundMain += Math.abs(ptx.amount);
        else if (ptx.walletScope === 'SHOP_WALLET') refundShopWallet += Math.abs(ptx.amount);
        else refundShopping += Math.abs(ptx.amount);
      }

      if (refundShopping === 0 && refundShopWallet === 0 && refundMain === 0) {
        refundShopWallet = fresh.rechargeAmount;
      }

      const refunded = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          ...(refundShopping > 0 ? { shoppingBalance: { increment: refundShopping } } : {}),
          ...(refundShopWallet > 0 ? { shopWalletBalance: { increment: refundShopWallet } } : {}),
          ...(refundMain > 0 ? { mainBalance: { increment: refundMain } } : {}),
        },
      });

      if (refundShopping > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'SYSTEM_CREDIT',
            walletScope: 'SHOPPING',
            amount: refundShopping,
            closingBalance: refunded.shoppingBalance,
            referenceId: orderId,
            remarks: `Refund for failed ${fresh.operatorName} recharge (${fresh.targetNumber}) [Cashback Wallet]`,
          },
        });
      }

      if (refundShopWallet > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'SYSTEM_CREDIT',
            walletScope: 'SHOP_WALLET',
            amount: refundShopWallet,
            closingBalance: refunded.shopWalletBalance,
            referenceId: orderId,
            remarks: `Refund for failed ${fresh.operatorName} recharge (${fresh.targetNumber}) [Shopping Wallet]`,
          },
        });
      }

      if (refundMain > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'SYSTEM_CREDIT',
            walletScope: 'MAIN',
            amount: refundMain,
            closingBalance: refunded.mainBalance,
            referenceId: orderId,
            remarks: `Refund for failed ${fresh.operatorName} recharge (${fresh.targetNumber})`,
          },
        });
      }

      await tx.utilityRecharge.update({
        where: { id: fresh.id },
        data: {
          status: 'FAILED',
          cashbackEarned: 0,
          operatorTxId: verifiedRef,
        },
      });

      return {
        alreadyProcessed: false,
        status: 'FAILED' as const,
        cashbackEarned: 0,
        operatorTxId: verifiedRef,
        refunded: true,
      };
    }

    // verifiedStatus === 'SUCCESS'
    const distResult = await distributeRechargeCashback({
      tx,
      userId: fresh.userId,
      walletId: wallet.id,
      serviceType: fresh.serviceType as 'MOBILE_RECHARGE' | 'DTH_RECHARGE',
      operatorName: fresh.operatorName,
      opid,
      targetNumber: fresh.targetNumber,
      rechargeAmount: fresh.rechargeAmount,
      orderId,
    });

    await tx.utilityRecharge.update({
      where: { id: fresh.id },
      data: {
        status: 'SUCCESS',
        cashbackEarned: distResult.selfCashback,
        operatorTxId: verifiedRef,
      },
    });

    return {
      alreadyProcessed: false,
      status: 'SUCCESS' as const,
      cashbackEarned: distResult.selfCashback,
      operatorTxId: verifiedRef,
      refunded: false,
    };
  }, { maxWait: 10000, timeout: 30000 });

  return {
    found: true,
    orderId,
    ...txResult,
    message:
      txResult.status === 'SUCCESS'
        ? `Recharge confirmed SUCCESS! Self cashback ₹${txResult.cashbackEarned.toFixed(2)} credited.`
        : txResult.status === 'FAILED'
          ? 'Recharge FAILED at operator end; amount refunded to wallet.'
          : statusMessage,
  };
}

/**
 * Auto-reconciles up to 3 PENDING recharges for a user when loading the recharge page.
 * Throttled per rechargeId (2 min) to respect KwikAPI's 100/day status rate limit.
 */
export async function reconcileUserPendingRecharges(userId: string): Promise<void> {
  if (isKwikApiTestMode()) return;

  const pending = await prisma.utilityRecharge.findMany({
    where: { userId, status: 'PENDING' },
    orderBy: { createdAt: 'desc' },
    take: 3,
    select: { id: true, createdAt: true },
  });

  const now = Date.now();
  for (const rc of pending) {
    // Give brand-new recharges 20s before polling
    if (now - rc.createdAt.getTime() < 20 * 1000) continue;
    const lastChecked = lastAutoCheckMap.get(rc.id) || 0;
    if (now - lastChecked < AUTO_CHECK_COOLDOWN_MS) continue;
    lastAutoCheckMap.set(rc.id, now);
    try {
      await reconcilePendingRecharge(rc.id);
    } catch (err) {
      console.error('Auto-reconcile pending recharge error:', rc.id, err);
    }
  }
}
