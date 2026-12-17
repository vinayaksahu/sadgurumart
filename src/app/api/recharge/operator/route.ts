import { NextRequest, NextResponse } from 'next/server';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { fetchKwikApiOperator } from '@/lib/kwikapi';

export async function POST(req: NextRequest) {
  try {
    const auth = await getEffectiveMemberAuth();
    if (!auth) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await req.json();
    const cleanNumber = String(body?.number || '').replace(/\D/g, '');

    if (!/^[6-9]\d{9}$/.test(cleanNumber)) {
      return NextResponse.json(
        { error: 'कृपया सही 10 अंकों का मोबाइल नंबर दर्ज करें।' },
        { status: 400 }
      );
    }

    const result = await fetchKwikApiOperator(cleanNumber);
    if (!result.success) {
      return NextResponse.json(
        { error: result.message || 'ऑपरेटर और सर्कल डिटेक्ट नहीं हो सका।' },
        { status: 400 }
      );
    }

    return NextResponse.json(result);
  } catch (error: unknown) {
    console.error('Operator Detect API Error:', error);
    return NextResponse.json({ error: 'Failed to detect operator' }, { status: 500 });
  }
}
