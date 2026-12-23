import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { reconcilePendingRecharge } from '@/lib/mlm/rechargeReconciler';

/**
 * KwikAPI Webhook / Callback Handler
 * Expected query params: ?payid=#payid&client_id=#client_id&operator_ref=#ref_id&status=#status
 */
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl;
    const clientId = searchParams.get('client_id')?.trim();
    const payId = searchParams.get('payid')?.trim();
    const operatorRef = searchParams.get('operator_ref')?.trim();
    const rawStatus = searchParams.get('status')?.trim().toUpperCase();

    if (!clientId) {
      return NextResponse.json({ error: 'Missing client_id' }, { status: 400 });
    }

    // Locate the recharge record via operatorTxId OR via WalletTransaction referenceId
    let recharge = await prisma.utilityRecharge.findFirst({
      where: { operatorTxId: clientId },
    });

    if (!recharge) {
      const purchaseTxs = await prisma.walletTransaction.findMany({
        where: { referenceId: clientId, type: 'WALLET_PURCHASE' },
        include: { wallet: true },
      });

      if (purchaseTxs.length > 0) {
        const userId = purchaseTxs[0].wallet.userId;
        const combinedAmount =
          Math.round(purchaseTxs.reduce((sum, tx) => sum + Math.abs(tx.amount), 0) * 100) / 100;

        recharge = await prisma.utilityRecharge.findFirst({
          where: {
            userId,
            status: 'PENDING',
            rechargeAmount: combinedAmount,
          },
          orderBy: { createdAt: 'desc' },
        });
      }
    }

    if (!recharge) {
      return NextResponse.json({ error: 'Recharge order not found' }, { status: 404 });
    }

    const hintStatus: 'SUCCESS' | 'PENDING' | 'FAILED' =
      rawStatus === 'SUCCESS'
        ? 'SUCCESS'
        : rawStatus === 'FAILED' || rawStatus === 'FAILURE'
          ? 'FAILED'
          : 'PENDING';

    const result = await reconcilePendingRecharge(recharge.id, {
      clientOrderId: clientId,
      hintStatus,
      hintOperatorRef: operatorRef || payId || recharge.operatorTxId,
    });

    return NextResponse.json({
      success: true,
      alreadyProcessed: Boolean(result.alreadyProcessed),
      status: result.status,
      cashback: result.cashbackEarned ?? 0,
      refunded: Boolean(result.refunded),
    });
  } catch (error: unknown) {
    console.error('KwikAPI Callback Error:', error);
    return NextResponse.json({ error: 'Callback processing failed' }, { status: 500 });
  }
}
