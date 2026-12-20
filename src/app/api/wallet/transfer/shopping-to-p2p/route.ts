import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyUserToken } from '@/lib/auth/jwt';

export async function POST(req: NextRequest) {
  try {
    const token = req.cookies.get('sgm_user_token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'Unauthorized. Please login.' }, { status: 401 });
    }

    const decoded = verifyUserToken(token);
    if (!decoded) {
      return NextResponse.json({ error: 'Session expired' }, { status: 401 });
    }

    const body = await req.json();
    const amount = parseFloat(body.amount);
    const remarks = body.remarks?.trim() || 'Shopping to P2P Wallet Transfer';

    if (isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'कृपया एक मान्य राशि दर्ज करें (Enter a valid amount)' },
        { status: 400 }
      );
    }

    if (amount < 10) {
      return NextResponse.json(
        { error: 'न्यूनतम ट्रांसफर राशि ₹10 है (Minimum transfer amount is ₹10)' },
        { status: 400 }
      );
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      include: { wallet: true },
    });

    if (!user || !user.wallet) {
      return NextResponse.json({ error: 'User wallet not found' }, { status: 404 });
    }

    if (user.wallet.shopWalletBalance < amount) {
      return NextResponse.json(
        { error: `अपर्याप्त शॉपिंग वॉलेट बैलेंस। उपलब्ध: ₹${user.wallet.shopWalletBalance.toFixed(2)}` },
        { status: 400 }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const updatedWallet = await tx.wallet.update({
        where: { id: user.wallet!.id },
        data: {
          shopWalletBalance: { decrement: amount },
          p2pBalance: { increment: amount },
        },
      });

      const refId = `S2P-${Date.now().toString().slice(-8)}`;

      await tx.walletTransaction.create({
        data: {
          walletId: user.wallet!.id,
          type: 'SHOPPING_TO_P2P_TRANSFER',
          walletScope: 'SHOP_WALLET',
          amount: -amount,
          closingBalance: updatedWallet.shopWalletBalance,
          referenceId: refId,
          remarks: `शॉपिंग वॉलेट से P2P वॉलेट में ट्रांसफर: ₹${amount.toFixed(2)} (${remarks})`,
        },
      });

      await tx.walletTransaction.create({
        data: {
          walletId: user.wallet!.id,
          type: 'SHOPPING_TO_P2P_TRANSFER',
          walletScope: 'P2P',
          amount: amount,
          closingBalance: updatedWallet.p2pBalance,
          referenceId: refId,
          remarks: `शॉपिंग वॉलेट से P2P वॉलेट में प्राप्त राशि: ₹${amount.toFixed(2)}`,
        },
      });

      return updatedWallet;
    });

    return NextResponse.json({
      success: true,
      message: `₹${amount.toFixed(2)} सफलतापूर्वक शॉपिंग वॉलेट से P2P वॉलेट में स्थानांतरित किए गए।`,
      shopWalletBalance: result.shopWalletBalance,
      p2pBalance: result.p2pBalance,
    });
  } catch (error: any) {
    console.error('Shopping to P2P Wallet transfer error:', error);
    return NextResponse.json(
      { error: error.message || 'ट्रांसफर विफल रहा (Transfer failed)' },
      { status: 500 }
    );
  }
}
