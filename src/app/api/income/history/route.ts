import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuthApi } from '@/lib/auth/session';
import {
  INCOME_CATEGORIES,
  RAW_INCOME_TRANSACTION_TYPES,
  getIncomeCategoryKey,
  isTransactionInFilter,
  isValidIncomeFilter,
} from '@/lib/mlm/incomeCategories';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const selectedType = searchParams.get('type') || 'ALL';
    const userParam = searchParams.get('user') || searchParams.get('userId') || undefined;

    const auth = await getEffectiveMemberAuthApi(req, userParam);
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await prisma.user.findUnique({
      where: { id: auth.userId },
      include: {
        wallet: true,
      },
    });

    if (!user || !user.wallet) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }

    const incomeTypes = [...RAW_INCOME_TRANSACTION_TYPES];

    // Fetch all income transactions for this wallet (MAIN cash wallet incomes only)
    const allIncomeTransactions = await prisma.walletTransaction.findMany({
      where: {
        walletId: user.wallet.id,
        walletScope: 'MAIN',
        type: { in: incomeTypes as any },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Raw enum breakdown (kept for backward compatibility)
    const incomeBreakdown: Record<string, number> = {};
    for (const type of incomeTypes) {
      incomeBreakdown[type] = 0;
    }

    // Category-wise breakdown (separates Self vs Team Recharge Commission, Self vs Team Repurchase, etc.)
    const categoryBreakdown: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    for (const cat of INCOME_CATEGORIES) {
      categoryBreakdown[cat.key] = 0;
      categoryCounts[cat.key] = 0;
    }

    for (const tx of allIncomeTransactions) {
      incomeBreakdown[tx.type] = Math.round(((incomeBreakdown[tx.type] || 0) + tx.amount) * 100) / 100;
      const catKey = getIncomeCategoryKey(tx);
      categoryBreakdown[catKey] = Math.round(((categoryBreakdown[catKey] || 0) + tx.amount) * 100) / 100;
      categoryCounts[catKey] = (categoryCounts[catKey] || 0) + 1;
    }

    const totalIncome =
      Math.round(Object.values(incomeBreakdown).reduce((a, b) => a + b, 0) * 100) / 100;

    const filterActive = isValidIncomeFilter(selectedType);
    const filteredTransactions = filterActive
      ? allIncomeTransactions.filter((tx) => isTransactionInFilter(tx, selectedType))
      : allIncomeTransactions;

    return NextResponse.json({
      success: true,
      totalIncome,
      incomeBreakdown,
      categoryBreakdown,
      categoryCounts,
      transactions: filteredTransactions.slice(0, 200).map((tx) => ({
        id: tx.id,
        type: tx.type,
        categoryKey: getIncomeCategoryKey(tx),
        amount: tx.amount,
        closingBalance: tx.closingBalance,
        remarks: tx.remarks || 'Income Credited',
        referenceId: tx.referenceId,
        counterpartyUserCode: tx.counterpartyUserCode,
        counterpartyName: tx.counterpartyName,
        createdAt: tx.createdAt,
      })),
    });
  } catch (error: any) {
    console.error('Error fetching income history:', error);
    return NextResponse.json({ error: 'Failed to fetch income history' }, { status: 500 });
  }
}
