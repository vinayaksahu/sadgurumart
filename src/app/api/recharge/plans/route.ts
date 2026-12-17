import { NextRequest, NextResponse } from 'next/server';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { fetchKwikApiPlans, getKwikApiOpid } from '@/lib/kwikapi';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuth();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const serviceType = body?.serviceType;
    const operatorName = String(body?.operatorName || '');
    const settings = await getSystemSettings();
    const rechargeConfig = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
    const opid =
      rechargeConfig.activeOpids[operatorName] ||
      (body?.opid ? String(body.opid).trim() : getKwikApiOpid(operatorName));
    const stateCode = body?.stateCode ? String(body.stateCode).trim() : '1';

    if (serviceType !== 'MOBILE_RECHARGE' && serviceType !== 'DTH_RECHARGE') {
      return NextResponse.json({ error: 'Invalid service type.' }, { status: 400 });
    }

    if (!opid) {
      return NextResponse.json({ error: 'Unsupported operator selected.' }, { status: 400 });
    }

    const result = await fetchKwikApiPlans({
      serviceType,
      opid,
      stateCode,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.message || 'रिचार्ज प्लान्स लोड नहीं हो सके।' },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Recharge Plans API Error:', error);
    return NextResponse.json({ error: 'Failed to fetch recharge plans' }, { status: 500 });
  }
}
