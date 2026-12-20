import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyUserToken } from '@/lib/auth/jwt';
import { propagateBinaryVolume } from '@/lib/mlm/binaryEngine';
import { creditDirectReferralBonus } from '@/lib/mlm/royaltyEngine';
import { getShiprocketConfig, createShiprocketOrder } from '@/lib/shiprocket';
import { getSystemSettings } from '@/lib/settings';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { items, shippingAddress, paymentMethod, paymentTxId, saveToProfile, useRepurchaseWallet } = body;

    if (!items || items.length === 0) {
      return NextResponse.json(
        { error: 'Order must contain at least one item' },
        { status: 400 }
      );
    }

    if (!shippingAddress || !shippingAddress.fullName || !shippingAddress.mobile || !shippingAddress.addressLine) {
      return NextResponse.json(
        { error: 'Complete shipping address is required' },
        { status: 400 }
      );
    }

    // Try to get logged-in user from cookie
    let userId: string | null = null;
    let isRealUser = false;
    const token = req.cookies.get('sgm_user_token')?.value;
    if (token) {
      const decoded = verifyUserToken(token);
      if (decoded) {
        userId = decoded.id;
        isRealUser = true;
      }
    }

    // If not logged in, link to root distributor
    if (!userId) {
      const rootUser = await prisma.user.findFirst({
        where: { OR: [{ userCode: 'SGM010001' }, { userCode: 'SGM10001' }] },
      });
      userId = rootUser ? rootUser.id : (await prisma.user.findFirst())?.id || '';
    }

    // Fetch live products from database to ensure price integrity
    const productIds = items.map((i: any) => i.id);
    const dbProducts = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    let totalMrp = 0;
    let totalDp = 0;
    let totalPV = 0;
    let totalBV = 0;
    let activationPV = 0;

    const orderUser = userId
      ? await prisma.user.findUnique({ where: { id: userId }, select: { isActive: true } })
      : null;
    const isUserActive = Boolean(orderUser?.isActive);

    const orderItemsData = items.map((item: any) => {
      const p = productMap.get(item.id);
      if (!p) throw new Error(`Product not found: ${item.id}`);

      const qty = item.quantity || 1;
      const effectiveDp = !isUserActive && (p as any).joiningPrice ? (p as any).joiningPrice : p.dpPrice;
      totalMrp += p.mrp * qty;
      totalDp += effectiveDp * qty;

      // Only Activation products generate Binary PV and Reward Points (RP)
      // Activation products do NOT generate Repurchase BV
      // Repurchase products (BV) do NOT add to Binary Matching PV or Reward Points (RP)
      if (p.isActivation) {
        totalPV += p.pv * qty;
        activationPV += p.pv * qty;
      } else {
        totalBV += p.bv * qty;
      }

      return {
        productId: p.id,
        quantity: qty,
        unitMrp: p.mrp,
        unitDp: effectiveDp,
        unitPV: p.isActivation ? p.pv : 0,
        unitBV: p.isActivation ? 0 : p.bv,
      };
    });

    const sysSettings = await getSystemSettings();
    const deliveryChargeAmount = (sysSettings as any)?.deliveryCharge ?? 50;
    const freeMinOrder = (sysSettings as any)?.freeDeliveryMinOrder ?? 500;
    const deliveryFee =
      deliveryChargeAmount <= 0
        ? 0
        : freeMinOrder > 0 && totalDp >= freeMinOrder
        ? 0
        : deliveryChargeAmount;
    const baseDiscount = Math.max(0, totalMrp - totalDp);

    // Repurchase Wallet (Shopping Balance) usage: max 5% of product price (totalDp)
    let repurchaseDiscount = 0;
    let userWallet: any = null;

    if (userId) {
      userWallet = await prisma.wallet.findUnique({ where: { userId } });
    }

    if (useRepurchaseWallet && userWallet && userWallet.shoppingBalance > 0) {
      const maxAllowed5Percent = parseFloat((totalDp * 0.05).toFixed(2));
      repurchaseDiscount = Math.min(userWallet.shoppingBalance, maxAllowed5Percent);
    }

    const finalPayableDp = Math.max(0, totalDp - repurchaseDiscount) + deliveryFee;

    // Generate Order Number
    const orderCount = await prisma.order.count();
    const orderNumber = `SGM-ORD-${10001 + orderCount}`;

    let isNewActivation = false;

    // Create Order with Items in a transaction
    const order = await prisma.$transaction(async (tx) => {
      // 1. Deduct 5% from Repurchase Wallet if redeemed
      if (repurchaseDiscount > 0 && userWallet) {
        const updatedShoppingWallet = await tx.wallet.update({
          where: { id: userWallet.id },
          data: {
            shoppingBalance: { decrement: repurchaseDiscount },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: userWallet.id,
            type: 'WALLET_PURCHASE',
            walletScope: 'SHOPPING',
            amount: -repurchaseDiscount,
            closingBalance: updatedShoppingWallet.shoppingBalance,
            referenceId: orderNumber,
            remarks: `रीपरचेस ऑर्डर में 5% वॉलेट उपयोग (छूट) - ऑर्डर #${orderNumber}`,
          },
        });
      }

      // 2. If paymentMethod is WALLET (Shopping Wallet Balance), verify and deduct
      if (paymentMethod === 'WALLET') {
        const currentWallet = await tx.wallet.findUnique({ where: { userId } });
        const availableShopBalance = currentWallet?.shopWalletBalance || 0;
        if (!currentWallet || availableShopBalance < finalPayableDp) {
          throw new Error(
            `अपर्याप्त शॉपिंग वॉलेट बैलेंस। उपलब्ध: ₹${availableShopBalance.toFixed(2)}, कुल देय राशि: ₹${finalPayableDp.toFixed(2)}। कृपया पहले Main या P2P वॉलेट से शॉपिंग वॉलेट में फंड ट्रांसफर करें।`
          );
        }
        const updatedShop = await tx.wallet.update({
          where: { id: currentWallet.id },
          data: {
            shopWalletBalance: { decrement: finalPayableDp },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: currentWallet.id,
            type: 'WALLET_PURCHASE',
            walletScope: 'SHOP_WALLET',
            amount: -finalPayableDp,
            closingBalance: updatedShop.shopWalletBalance,
            referenceId: orderNumber,
            remarks: `ऑर्डर भुगतान (शॉपिंग वॉलेट) - ऑर्डर #${orderNumber}`,
          },
        });
      }

      // Check if user was inactive and now qualifies for activation
      const user = await tx.user.findUnique({ where: { id: userId } });
      const willActivate = Boolean(user && !user.isActive && (activationPV >= 100 || totalPV >= 100));
      if (willActivate) {
        await tx.user.update({
          where: { id: userId },
          data: {
            isActive: true,
            activatedAt: new Date(),
          },
        });
        isNewActivation = true;
      }

      const isOrderActivation = Boolean(isNewActivation || (activationPV > 0 && totalBV === 0));

      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          userId,
          totalMrp,
          totalDp: finalPayableDp,
          totalDiscount: baseDiscount + repurchaseDiscount,
          repurchaseWalletUsed: repurchaseDiscount,
          deliveryFee,
          totalPV,
          totalBV,
          isActivation: isOrderActivation,
          orderStatus: 'CONFIRMED',
          paymentStatus: 'PAID',
          paymentMethod: paymentMethod || 'ONLINE',
          paymentTxId: paymentTxId ? String(paymentTxId).trim() : null,
          shippingAddress,
          items: {
            create: orderItemsData,
          },
        },
      });

      // 100% Cashback to Cashback Wallet ONLY on 1st time purchase (joining / first ID activation)
      // Repeat/Repurchase orders do NOT receive cashback income
      if (isNewActivation) {
        const activationAmount = totalDp;

        if (activationAmount > 0) {
          let targetW = await tx.wallet.findUnique({ where: { userId } });
          if (!targetW) {
            targetW = await tx.wallet.create({ data: { userId } });
          }
          const updatedW = await tx.wallet.update({
            where: { id: targetW.id },
            data: {
              shoppingBalance: { increment: activationAmount },
            },
          });
          await tx.walletTransaction.create({
            data: {
              walletId: targetW.id,
              type: 'PURCHASE_CASHBACK',
              walletScope: 'SHOPPING',
              amount: activationAmount,
              closingBalance: updatedW.shoppingBalance,
              referenceId: orderNumber,
              remarks: `100% जॉइनिंग कैशबैक (कैशबैक वॉलेट में क्रेडिट) - ऑर्डर #${orderNumber}`,
            },
          });
        }
      }

      return newOrder;
    });

    // If member asked to save or update this shipping address to profile
    if (saveToProfile && isRealUser && userId) {
      await prisma.user.update({
        where: { id: userId },
        data: {
          addressLine: shippingAddress.addressLine ? shippingAddress.addressLine.trim() : undefined,
          city: shippingAddress.city ? shippingAddress.city.trim() : undefined,
          state: shippingAddress.state ? shippingAddress.state.trim() : undefined,
          pincode: (shippingAddress.pinCode || shippingAddress.pincode) ? (shippingAddress.pinCode || shippingAddress.pincode).trim() : undefined,
        },
      }).catch((err) => {
        console.error('Failed to update profile address on checkout:', err);
      });
    }

    // Propagate Binary PV points up the tree ONLY for Activation packages/products
    // Repurchase (BV) does NOT add to Binary matching PV or Reward Points (RP)!
    if (activationPV > 0) {
      try {
        await propagateBinaryVolume(userId, activationPV);
      } catch (err) {
        console.error('Binary volume propagation warning:', err);
      }
    }

    // If newly activated, credit Direct Referral Bonus (10%) to direct sponsor immediately!
    if (isNewActivation && totalPV > 0) {
      try {
        await creditDirectReferralBonus(userId, totalPV);
      } catch (err) {
        console.error('Direct bonus credit warning:', err);
      }
    }

    // Auto-create Shiprocket Order in background if enabled
    try {
      const shipConfig = await getShiprocketConfig();
      if (shipConfig.enabled && shipConfig.autoCreate && shipConfig.email) {
        createShiprocketOrder(order.id).catch((shipErr) => {
          console.warn('Background Shiprocket order creation error:', shipErr);
        });
      }
    } catch (shipCheckErr) {
      console.warn('Shiprocket auto-order check failed:', shipCheckErr);
    }

    return NextResponse.json({
      success: true,
      message: 'Order placed successfully',
      orderNumber: order.orderNumber,
      orderId: order.id,
      pvCredited: totalPV,
      bvCredited: totalBV,
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to place order' },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const token = req.cookies.get('sgm_user_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const decoded = verifyUserToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Session expired' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, userCode: true },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const orders = await prisma.order.findMany({
      where: {
        OR: [
          { userId: user.id },
          { targetUserCode: user.userCode },
        ],
      },
      include: {
        items: {
          include: {
            product: {
              select: {
                id: true,
                title: true,
                images: true,
                slug: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error: any) {
    console.error('Fetch orders error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch orders' },
      { status: 500 }
    );
  }
}
