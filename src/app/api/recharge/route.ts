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
      walletSource,
    } = body ?? {};

    const sourceMode: 'MAIN' | 'SHOPPING' | 'BOTH' =
      walletSource === 'MAIN' || walletSource === 'SHOPPING' || walletSource === 'BOTH'
        ? walletSource
        : 'BOTH';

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

    const orderId = `SGM${Date.now()}${Math.floor(1000 + Math.random() * 9000)}`;

    // 1. Verify wallet balance (Main Wallet, Cashback/Shopping Wallet, or Both) and deduct atomically
    const wallet = await prisma.wallet.findUnique({
      where: { userId: auth.userId },
    });

    if (!wallet) {
      return NextResponse.json({ error: 'वॉलेट नहीं मिला।' }, { status: 400 });
    }

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    let deductFromShopping = 0;
    let deductFromMain = 0;

    if (sourceMode === 'MAIN') {
      if (wallet.mainBalance < amount) {
        return NextResponse.json(
          { error: 'अपर्याप्त मेन वॉलेट बैलेंस (Insufficient Main Wallet Balance).' },
          { status: 400 }
        );
      }
      deductFromMain = amount;
    } else if (sourceMode === 'SHOPPING') {
      if (wallet.shoppingBalance < amount) {
        return NextResponse.json(
          { error: 'अपर्याप्त कैशबैक वॉलेट बैलेंस (Insufficient Cashback Wallet Balance).' },
          { status: 400 }
        );
      }
      deductFromShopping = amount;
    } else {
      const totalAvailable = round2((wallet.shoppingBalance || 0) + (wallet.mainBalance || 0));
      if (totalAvailable < amount) {
        return NextResponse.json(
          { error: 'मेन और कैशबैक दोनों वॉलेट में कुल बैलेंस अपर्याप्त है (Insufficient Combined Balance).' },
          { status: 400 }
        );
      }
      deductFromShopping = round2(Math.min(wallet.shoppingBalance || 0, amount));
      deductFromMain = round2(amount - deductFromShopping);
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          ...(deductFromShopping > 0 ? { shoppingBalance: { decrement: deductFromShopping } } : {}),
          ...(deductFromMain > 0 ? { mainBalance: { decrement: deductFromMain } } : {}),
        },
      });

      if (deductFromShopping > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'WALLET_PURCHASE',
            walletScope: 'SHOPPING',
            amount: -deductFromShopping,
            closingBalance: updated.shoppingBalance,
            referenceId: orderId,
            remarks: `${operatorName} Recharge (${cleanNumber}) [Cashback Wallet]`,
          },
        });
      }

      if (deductFromMain > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'WALLET_PURCHASE',
            walletScope: 'MAIN',
            amount: -deductFromMain,
            closingBalance: updated.mainBalance,
            referenceId: orderId,
            remarks: `${operatorName} Recharge (${cleanNumber}) [Main Wallet]`,
          },
        });
      }
    });

    // 2. Call KwikAPI
    const kwikResult = await executeKwikApiRecharge({
      number: cleanNumber,
      amount,
      opid,
      orderId,
      stateCode: stateCode ? String(stateCode).trim() : undefined,
    });

    // 3. Handle FAILED -> Refund exact deducted wallet(s)
    if (kwikResult.status === 'FAILED') {
      await prisma.$transaction(async (tx) => {
        const refunded = await tx.wallet.update({
          where: { id: wallet.id },
          data: {
            ...(deductFromShopping > 0 ? { shoppingBalance: { increment: deductFromShopping } } : {}),
            ...(deductFromMain > 0 ? { mainBalance: { increment: deductFromMain } } : {}),
          },
        });

        if (deductFromShopping > 0) {
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: 'SYSTEM_CREDIT',
              walletScope: 'SHOPPING',
              amount: deductFromShopping,
              closingBalance: refunded.shoppingBalance,
              referenceId: orderId,
              remarks: `Refund for failed ${operatorName} recharge (${cleanNumber}) [Cashback Wallet]`,
            },
          });
        }

        if (deductFromMain > 0) {
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: 'SYSTEM_CREDIT',
              walletScope: 'MAIN',
              amount: deductFromMain,
              closingBalance: refunded.mainBalance,
              referenceId: orderId,
              remarks: `Refund for failed ${operatorName} recharge (${cleanNumber}) [Main Wallet]`,
            },
          });
        }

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
