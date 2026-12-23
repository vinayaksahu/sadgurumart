import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { reconcilePendingRecharge } from '@/lib/mlm/rechargeReconciler';

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuth();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const rechargeId = String(body?.rechargeId || '').trim();
    if (!rechargeId) {
      return NextResponse.json({ error: 'Missing rechargeId' }, { status: 400 });
    }

    const record = await prisma.utilityRecharge.findUnique({
      where: { id: rechargeId },
      select: { id: true, userId: true },
    });

    if (!record) {
      return NextResponse.json({ error: 'Recharge record not found' }, { status: 404 });
    }

    if (record.userId !== auth.userId && !auth.isAdminActive) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    const result = await reconcilePendingRecharge(record.id);
    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error: unknown) {
    console.error('Sync Recharge Status Error:', error);
    return NextResponse.json({ error: 'स्टेटस चेक करने में त्रुटि हुई।' }, { status: 500 });
  }
}
