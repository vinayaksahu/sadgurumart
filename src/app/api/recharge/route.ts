import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { executeKwikApiRecharge, getKwikApiOpid } from '@/lib/kwikapi';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';
import { distributeRechargeCashback } from '@/lib/mlm/rechargeCashbackEngine';

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuth();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized. Please login first.' }, { status: 401 });
    }

    const body = await req.json();
    const {
      serviceType,
      operatorName,
      targetNumber,
      rechargeAmount,
      stateCode,
      circleName,
      detectedOpid,
    } = body ?? {};

    if (serviceType !== 'MOBILE_RECHARGE' && serviceType !== 'DTH_RECHARGE') {
      return NextResponse.json({ error: 'Invalid service type.' }, { status: 400 });
    }

    const settings = await getSystemSettings();
    const rechargeConfig = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
    const configuredOpid = rechargeConfig.activeOpids[String(operatorName || '')];
    const opid = configuredOpid || (detectedOpid ? String(detectedOpid).trim() : getKwikApiOpid(String(operatorName || '')));
    if (!opid) {
      return NextResponse.json({ error: 'Unsupported operator selected.' }, { status: 400 });
    }

    const cleanNumber = String(targetNumber || '').trim();
    if (!cleanNumber || cleanNumber.length < 6 || cleanNumber.length > 20) {
      return NextResponse.json(
        { error: 'कृपया सही मोबाइल नंबर या DTH सब्सक्राइबर ID दर्ज करें।' },
        { status: 400 }
      );
    }

    const amount = Number(rechargeAmount);
    if (!Number.isFinite(amount) || amount < 10) {
      return NextResponse.json(
        { error: 'रिचार्ज राशि कम से कम ₹10 होनी चाहिए।' },
        { status: 400 }
      );
    }

    // KwikAPI requires order_id to be 1 to 20 numeric digits only (no letters/prefix)
    const orderId = `${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Verify Shopping Wallet balance and deduct 100% atomically
    // NOTE: Cashback Wallet (shoppingBalance) is NEVER used for recharge — only 5% on repurchase orders.
    const wallet = await prisma.wallet.findUnique({
      where: { userId: auth.userId },
    });

    if (!wallet) {
      return NextResponse.json({ error: 'वॉलेट नहीं मिला।' }, { status: 400 });
    }

    const deductFromShopWallet = amount;

    if ((wallet.shopWalletBalance || 0) < deductFromShopWallet) {
      return NextResponse.json(
        {
          error: `अपर्याप्त शॉपिंग वॉलेट बैलेंस (उपलब्ध: ₹${(wallet.shopWalletBalance || 0).toFixed(2)})। रिचार्ज के लिए केवल Shopping Wallet का उपयोग होता है (*Cashback Wallet केवल रीपरचेस में 5% उपयोग होता है)। कृपया Main या P2P वॉलेट से Shopping Wallet में फंड ट्रांसफर करें।`,
        },
        { status: 400 }
      );
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          shopWalletBalance: { decrement: deductFromShopWallet },
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: wallet.id,
          type: 'WALLET_PURCHASE',
          walletScope: 'SHOP_WALLET',
          amount: -deductFromShopWallet,
          closingBalance: updated.shopWalletBalance,
          referenceId: orderId,
          remarks: `${operatorName} Recharge (${cleanNumber}) [Shopping Wallet]`,
        },
      });
    });

    // 2. Call KwikAPI
    const kwikResult = await executeKwikApiRecharge({
      number: cleanNumber,
      amount,
      opid,
      orderId,
      stateCode: stateCode ? String(stateCode).trim() : undefined,
    });

    // 3. Handle FAILED -> Refund exact deducted Shopping Wallet amount
    if (kwikResult.status === 'FAILED') {
      await prisma.$transaction(async (tx) => {
        const refunded = await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            shopWalletBalance: { increment: deductFromShopWallet },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'SYSTEM_CREDIT',
            walletScope: 'SHOP_WALLET',
            amount: deductFromShopWallet,
            closingBalance: refunded.shopWalletBalance,
            referenceId: orderId,
            remarks: `Refund for failed ${operatorName} recharge (${cleanNumber}) [Shopping Wallet]`,
          },
        });

        await tx.utilityRecharge.create({
          data: {
            userId: auth.userId,
            serviceType,
            operatorName,
            circleOrRegion: circleName ? String(circleName) : null,
            targetNumber: cleanNumber,
            rechargeAmount: amount,
            cashbackEarned: 0,
            status: 'FAILED',
            operatorTxId: kwikResult.operatorTxId || orderId,
          },
        });
      });

      return NextResponse.json(
        { error: kwikResult.message || 'रिचार्ज विफल रहा, राशि आपके वॉलेट में वापस कर दी गई है।' },
        { status: 400 }
      );
    }

    // 4. Handle SUCCESS / PENDING -> Record recharge & distribute Self + 20-Level Team Cashback on SUCCESS
    let selfCashbackEarned = 0;
    const rechargeRecord = await prisma.$transaction(async (tx) => {
      if (kwikResult.status === 'SUCCESS') {
        const distResult = await distributeRechargeCashback({
          tx,
          userId: auth.userId,
          walletId: wallet.id,
          serviceType,
          operatorName,
          opid,
          targetNumber: cleanNumber,
          rechargeAmount: amount,
          orderId,
        });
        selfCashbackEarned = distResult.selfCashback;
      }

      return tx.utilityRecharge.create({
        data: {
          userId: auth.userId,
          serviceType,
          operatorName,
          circleOrRegion: circleName ? String(circleName) : null,
          targetNumber: cleanNumber,
          rechargeAmount: amount,
          cashbackEarned: selfCashbackEarned,
          status: kwikResult.status,
          operatorTxId: kwikResult.operatorTxId || orderId,
        },
      });
    });

    return NextResponse.json({
      success: true,
      status: kwikResult.status,
      orderId,
      operatorTxId: rechargeRecord.operatorTxId,
      cashback: rechargeRecord.cashbackEarned,
      testMode: kwikResult.testMode,
      message: kwikResult.message,
    });
  } catch (error: unknown) {
    console.error('Recharge API Error:', error);
    return NextResponse.json(
      { error: 'रिचार्ज प्रक्रिया में त्रुटि हुई। कृपया पुनः प्रयास करें।' },
      { status: 500 }
    );
  }
}
