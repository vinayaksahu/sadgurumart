import { NextRequest, NextResponse } from 'next/server';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { fetchKwikApiROffers, getKwikApiOpid } from '@/lib/kwikapi';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';

const AIRTEL_OPIDS = new Set(['1', '177', '193', '284']);
const VI_OPIDS = new Set(['3', '21', '178', '285']);

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuth();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const operatorName = String(body?.operatorName || '');
    const settings = await getSystemSettings();
    const rechargeConfig = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
    const opid =
      rechargeConfig.activeOpids[operatorName] ||
      (body?.opid ? String(body.opid).trim() : getKwikApiOpid(operatorName));
    const mobile = String(body?.mobile || '').replace(/\D/g, '');

    if (!/^[6-9]\d{9}$/.test(mobile)) {
      return NextResponse.json(
        { error: 'R-Offer चेक करने के लिए सही 10 अंकों का मोबाइल नंबर दर्ज करें।' },
        { status: 400 }
      );
    }

    if (!opid || (!AIRTEL_OPIDS.has(opid) && !VI_OPIDS.has(opid))) {
      return NextResponse.json(
        { error: 'R-Offer चेक केवल Airtel और Vi (Vodafone Idea) के लिए उपलब्ध है।' },
        { status: 400 }
      );
    }

    const result = await fetchKwikApiROffers({ opid, mobile });
    if (!result.success) {
      return NextResponse.json(
        { error: result.message || 'इस नंबर के लिए कोई R-Offer नहीं मिला।' },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('R-Offer API Error:', error);
    return NextResponse.json({ error: 'Failed to check R-Offers' }, { status: 500 });
  }
}
