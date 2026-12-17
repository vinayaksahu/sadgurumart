import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkKwikApiStatus, isKwikApiTestMode } from '@/lib/kwikapi';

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

    // Locate the recharge record via operatorTxId or WalletTransaction referenceId
    let recharge = await prisma.utilityRecharge.findFirst({
      where: { operatorTxId: clientId },
    });

    if (!recharge) {
      const purchaseTx = await prisma.walletTransaction.findFirst({
        where: { referenceId: clientId, type: 'WALLET_PURCHASE' },
        include: { wallet: true },
      });

      if (purchaseTx) {
        recharge = await prisma.utilityRecharge.findFirst({
          where: {
            userId: purchaseTx.wallet.userId,
            status: 'PENDING',
            rechargeAmount: Math.abs(purchaseTx.amount),
          },
          orderBy: { createdAt: 'desc' },
        });
      }
    }

    if (!recharge) {
      return NextResponse.json({ error: 'Recharge order not found' }, { status: 404 });
    }

    // Idempotency: only process PENDING recharges
    if (recharge.status !== 'PENDING') {
      return NextResponse.json({
        success: true,
        alreadyProcessed: true,
        status: recharge.status,
      });
    }

    // Verify status directly with KwikAPI in live mode to prevent spoofed callbacks
    let verifiedStatus: 'SUCCESS' | 'PENDING' | 'FAILED' =
      rawStatus === 'SUCCESS'
        ? 'SUCCESS'
        : rawStatus === 'FAILED' || rawStatus === 'FAILURE'
          ? 'FAILED'
          : 'PENDING';
    let verifiedRef = operatorRef || payId || recharge.operatorTxId;

    if (!isKwikApiTestMode()) {
      const statusCheck = await checkKwikApiStatus(clientId);
      verifiedStatus = statusCheck.status;
      if (statusCheck.operatorTxId) {
        verifiedRef = statusCheck.operatorTxId;
      }
    }

    if (verifiedStatus === 'PENDING') {
      return NextResponse.json({ success: true, status: 'PENDING' });
    }

    const wallet = await prisma.wallet.findUnique({
      where: { userId: recharge.userId },
    });

    if (!wallet) {
      return NextResponse.json({ error: 'User wallet not found' }, { status: 404 });
    }

    if (verifiedStatus === 'FAILED') {
      await prisma.$transaction(async (tx) => {
        const refunded = await tx.wallet.update({
          where: { id: wallet.id },
          data: { shoppingBalance: { increment: recharge.rechargeAmount } },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'SYSTEM_CREDIT',
            walletScope: 'SHOPPING',
            amount: recharge.rechargeAmount,
            closingBalance: refunded.shoppingBalance,
            referenceId: clientId,
            remarks: `Refund for failed ${recharge.operatorName} recharge (${recharge.targetNumber})`,
          },
        });

        await tx.utilityRecharge.update({
          where: { id: recharge.id },
          data: {
            status: 'FAILED',
            cashbackEarned: 0,
            operatorTxId: verifiedRef,
          },
        });
      });

      return NextResponse.json({ success: true, status: 'FAILED', refunded: true });
    }

    // verifiedStatus === 'SUCCESS'
    const cashback = parseFloat((recharge.rechargeAmount * 0.025).toFixed(2));
    await prisma.$transaction(async (tx) => {
      if (cashback > 0) {
        const credited = await tx.wallet.update({
          where: { id: wallet.id },
          data: { shoppingBalance: { increment: cashback } },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type:
              recharge.serviceType === 'MOBILE_RECHARGE'
                ? 'MOBILE_RECHARGE_CASHBACK'
                : 'DTH_RECHARGE_CASHBACK',
            walletScope: 'SHOPPING',
            amount: cashback,
            closingBalance: credited.shoppingBalance,
            referenceId: clientId,
            remarks: `2.50% Cashback on ${recharge.operatorName} recharge (${recharge.targetNumber})`,
          },
        });
      }

      await tx.utilityRecharge.update({
        where: { id: recharge.id },
        data: {
          status: 'SUCCESS',
          cashbackEarned: cashback,
          operatorTxId: verifiedRef,
        },
      });
    });

    return NextResponse.json({ success: true, status: 'SUCCESS', cashback });
  } catch (error: unknown) {
    console.error('KwikAPI Callback Error:', error);
    return NextResponse.json({ error: 'Callback processing failed' }, { status: 500 });
  }
}
