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

    const sourceMode: 'SHOP_WALLET' | 'BOTH' =
      walletSource === 'SHOP_WALLET' || walletSource === 'MAIN' ? 'SHOP_WALLET' : 'BOTH';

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

    // 1. Verify wallet balance (Shopping Wallet, Cashback Wallet 5%, or Both) and deduct atomically
    const wallet = await prisma.wallet.findUnique({
      where: { userId: auth.userId },
    });

    if (!wallet) {
      return NextResponse.json({ error: 'वॉलेट नहीं मिला।' }, { status: 400 });
    }

    const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
    const maxCashbackUsagePct = Number((settings as any)?.repurchaseWalletUsagePercent ?? 5);
    let deductFromCashback = 0;
    let deductFromShopWallet = 0;

    if (sourceMode === 'SHOP_WALLET') {
      if ((wallet.shopWalletBalance || 0) < amount) {
        return NextResponse.json(
          {
            error: `अपर्याप्त शॉपिंग वॉलेट बैलेंस (उपलब्ध: ₹${(wallet.shopWalletBalance || 0).toFixed(2)})। कृपया Main या P2P वॉलेट से शॉपिंग वॉलेट में फंड ट्रांसफर करें।`,
          },
          { status: 400 }
        );
      }
      deductFromShopWallet = amount;
    } else {
      const maxUsableFromCashback = round2((amount * maxCashbackUsagePct) / 100);
      deductFromCashback = round2(Math.min(wallet.shoppingBalance || 0, maxUsableFromCashback));
      deductFromShopWallet = round2(amount - deductFromCashback);

      if ((wallet.shopWalletBalance || 0) < deductFromShopWallet) {
        return NextResponse.json(
          {
            error: `शॉपिंग वॉलेट में कम से कम ₹${deductFromShopWallet.toFixed(2)} बैलेंस होना आवश्यक है। कृपया Main या P2P वॉलेट से शॉपिंग वॉलेट में फंड ट्रांसफर करें। (*Cashback Wallet से रिचार्ज राशि का अधिकतम ${maxCashbackUsagePct}% ही उपयोग होता है।)`,
          },
          { status: 400 }
        );
      }
    }

    await prisma.$transaction(async (tx) => {
      const updated = await tx.wallet.update({
        where: { id: wallet.id },
        data: {
          ...(deductFromCashback > 0 ? { shoppingBalance: { decrement: deductFromCashback } } : {}),
          ...(deductFromShopWallet > 0 ? { shopWalletBalance: { decrement: deductFromShopWallet } } : {}),
        },
      });

      if (deductFromCashback > 0) {
        await tx.walletTransaction.create({
          data: {
            walletId: wallet.id,
            type: 'WALLET_PURCHASE',
            walletScope: 'SHOPPING',
            amount: -deductFromCashback,
            closingBalance: updated.shoppingBalance,
            referenceId: orderId,
            remarks: `${operatorName} Recharge (${cleanNumber}) [Cashback Wallet]`,
          },
        });
      }

      if (deductFromShopWallet > 0) {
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
            ...(deductFromCashback > 0 ? { shoppingBalance: { increment: deductFromCashback } } : {}),
            ...(deductFromShopWallet > 0 ? { shopWalletBalance: { increment: deductFromShopWallet } } : {}),
          },
        });

        if (deductFromCashback > 0) {
          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: 'SYSTEM_CREDIT',
              walletScope: 'SHOPPING',
              amount: deductFromCashback,
              closingBalance: refunded.shoppingBalance,
              referenceId: orderId,
              remarks: `Refund for failed ${operatorName} recharge (${cleanNumber}) [Cashback Wallet]`,
            },
          });
        }

        if (deductFromShopWallet > 0) {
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
