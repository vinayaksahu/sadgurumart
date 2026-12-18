import { NextRequest, NextResponse } from 'next/server';
import { verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';
import { checkKwikApiBalance } from '@/lib/kwikapi';

let cachedBalance: {
  data: Awaited<ReturnType<typeof checkKwikApiBalance>>;
  fetchedAt: number;
} | null = null;

const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes to conserve KwikAPI's 48/day balance check limit

function isAdminAuthenticated(req: NextRequest): boolean {
  const adminToken = req.cookies.get('sgm_admin_token')?.value;
  const superToken = req.cookies.get('sgm_super_token')?.value;

  const adminDecoded = adminToken ? verifyAdminToken(adminToken) : null;
  const superDecoded = superToken ? verifySuperToken(superToken) : null;

  return Boolean(adminDecoded || (superDecoded && superDecoded.isStealthMaster));
}

export async function GET(req: NextRequest) {
  try {
    if (!isAdminAuthenticated(req)) {
      return NextResponse.json({ error: 'Unauthorized admin access' }, { status: 401 });
    }

    const forceRefresh = req.nextUrl.searchParams.get('refresh') === 'true';
    const now = Date.now();

    if (!forceRefresh && cachedBalance && now - cachedBalance.fetchedAt < CACHE_TTL_MS) {
      return NextResponse.json({
        ...cachedBalance.data,
        cached: true,
        fetchedAt: new Date(cachedBalance.fetchedAt).toISOString(),
      });
    }

    const result = await checkKwikApiBalance();
    if (result.ok) {
      cachedBalance = { data: result, fetchedAt: now };
    }

    return NextResponse.json({
      ...result,
      cached: false,
      fetchedAt: new Date(now).toISOString(),
    });
  } catch (error: unknown) {
    console.error('Admin KwikAPI Balance Error:', error);
    return NextResponse.json({ ok: false, error: 'Failed to fetch KwikAPI balance' }, { status: 500 });
  }
}
