export interface KwikApiRechargeParams {
  number: string;
  amount: number;
  opid: string;
  orderId: string;
  stateCode?: string;
}

export interface KwikApiRechargeResult {
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  operatorTxId: string | null;
  orderId: string;
  message: string;
  testMode: boolean;
  raw?: unknown;
}

/**
 * Verified KwikAPI v2 Operator IDs (opid) from KwikAPI Dashboard (/Dashboard/Billers)
 * Reference: https://docs.kwikapi.com/ & https://yoflic.github.io/KwikAPI-India/docs/RECHARGE-FLOW.html
 */
export const KWIKAPI_OPERATOR_MAP: Record<string, string> = {
  // Mobile Prepaid
  'Jio': '8',
  'Airtel': '1',
  'Vi (Vodafone Idea)': '21',
  'BSNL': '4',
  // DTH
  'Tata Play': '27',
  'Dish TV': '25',
  'Airtel Digital TV': '23',
  'Sun Direct': '26',
  'D2H': '28',
};

export function getKwikApiOpid(operatorName: string): string | null {
  return KWIKAPI_OPERATOR_MAP[operatorName] ?? null;
}

export function isKwikApiTestMode(): boolean {
  const apiKey = process.env.KWIKAPI_API_KEY?.trim();
  const explicitTestMode = process.env.KWIKAPI_TEST_MODE?.trim().toLowerCase();
  if (explicitTestMode === 'true') return true;
  if (!apiKey) return true;
  return false;
}

export async function executeKwikApiRecharge(
  params: KwikApiRechargeParams
): Promise<KwikApiRechargeResult> {
  const testMode = isKwikApiTestMode();

  if (testMode) {
    // Simulated KwikAPI v2 response for testing
    // Use number ending in 0000 to simulate a FAILED response during testing
    if (params.number.endsWith('0000')) {
      return {
        status: 'FAILED',
        operatorTxId: null,
        orderId: params.orderId,
        message: 'Simulated KwikAPI failure for test number ending in 0000.',
        testMode: true,
        raw: { status: 'FAILED', order_id: params.orderId, message: 'Simulated failure' },
      };
    }

    const simulatedOprId = `KWIKTEST${Date.now().toString().slice(-8)}`;
    return {
      status: 'SUCCESS',
      operatorTxId: simulatedOprId,
      orderId: params.orderId,
      message: 'Test recharge processed successfully (KwikAPI Sandbox/Test Mode).',
      testMode: true,
      raw: {
        status: 'SUCCESS',
        opr_id: simulatedOprId,
        order_id: params.orderId,
        number: params.number,
        amount: params.amount,
      },
    };
  }

  const baseUrl = (process.env.KWIKAPI_BASE_URL || 'https://www.kwikapi.com/api/v2').replace(/\/+$/, '');
  const apiKey = process.env.KWIKAPI_API_KEY!.trim();

  const searchParams = new URLSearchParams({
    api_key: apiKey,
    number: params.number,
    amount: String(params.amount),
    opid: params.opid,
    order_id: params.orderId,
    state_code: params.stateCode || '0',
  });

  const url = `${baseUrl}/recharge.php?${searchParams.toString()}`;

  let response: Response;
  let rawText = '';
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      cache: 'no-store',
    });
    rawText = await response.text();
  } catch (err: unknown) {
    const errMsg = err instanceof Error ? err.message : 'Network error connecting to KwikAPI';
    return {
      status: 'FAILED',
      operatorTxId: null,
      orderId: params.orderId,
      message: `KwikAPI connection failed: ${errMsg}`,
      testMode: false,
      raw: { error: errMsg },
    };
  }

  let data: Record<string, unknown> = {};
  try {
    data = JSON.parse(rawText);
  } catch {
    return {
      status: 'PENDING',
      operatorTxId: null,
      orderId: params.orderId,
      message: `Unexpected non-JSON response from KwikAPI (HTTP ${response.status}).`,
      testMode: false,
      raw: rawText,
    };
  }

  const rawStatus = String(data.status || '').toUpperCase();
  const isSuccessFlag = data.success === false ? false : true;
  const operatorTxId = data.opr_id
    ? String(data.opr_id)
    : data.operator_ref
      ? String(data.operator_ref)
      : data.txid
        ? String(data.txid)
        : null;
  const message = String(data.message || data.msg || 'KwikAPI response received');

  if (rawStatus === 'SUCCESS') {
    return {
      status: 'SUCCESS',
      operatorTxId,
      orderId: params.orderId,
      message,
      testMode: false,
      raw: data,
    };
  }

  if (
    !isSuccessFlag ||
    rawStatus === 'FAILED' ||
    rawStatus === 'FAILURE' ||
    rawStatus === 'ERROR' ||
    rawStatus === 'FALSE'
  ) {
    return {
      status: 'FAILED',
      operatorTxId,
      orderId: params.orderId,
      message,
      testMode: false,
      raw: data,
    };
  }

  return {
    status: 'PENDING',
    operatorTxId,
    orderId: params.orderId,
    message,
    testMode: false,
    raw: data,
  };
}

export interface KwikApiStatusResult {
  status: 'SUCCESS' | 'PENDING' | 'FAILED';
  operatorTxId: string | null;
  orderId: string;
  message: string;
  raw?: unknown;
}

/**
 * Check transaction status via KwikAPI v2 (/status.php)
 */
export async function checkKwikApiStatus(orderId: string): Promise<KwikApiStatusResult> {
  if (isKwikApiTestMode()) {
    return {
      status: 'SUCCESS',
      operatorTxId: `KWIKTEST${orderId.slice(-8)}`,
      orderId,
      message: 'Test mode status check.',
    };
  }

  const baseUrl = (process.env.KWIKAPI_BASE_URL || 'https://www.kwikapi.com/api/v2').replace(/\/+$/, '');
  const apiKey = process.env.KWIKAPI_API_KEY!.trim();
  const url = `${baseUrl}/status.php?api_key=${encodeURIComponent(apiKey)}&order_id=${encodeURIComponent(orderId)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = (await response.json()) as Record<string, unknown>;
    const respObj = (data.response && typeof data.response === 'object' ? data.response : data) as Record<
      string,
      unknown
    >;

    const rawStatus = String(respObj.status || data.status || '').toUpperCase();
    const operatorTxId = respObj.operator_ref
      ? String(respObj.operator_ref)
      : respObj.opr_id
        ? String(respObj.opr_id)
        : null;
    const message = String(data.message || respObj.message || 'Status fetched');

    if (rawStatus === 'SUCCESS') {
      return { status: 'SUCCESS', operatorTxId, orderId, message, raw: data };
    }
    if (rawStatus === 'FAILED' || rawStatus === 'FAILURE' || rawStatus === 'ERROR' || rawStatus === 'FALSE') {
      return { status: 'FAILED', operatorTxId, orderId, message, raw: data };
    }
    return { status: 'PENDING', operatorTxId, orderId, message, raw: data };
  } catch (err: unknown) {
    return {
      status: 'PENDING',
      operatorTxId: null,
      orderId,
      message: err instanceof Error ? err.message : 'Status check failed',
    };
  }
}

/**
 * Check KwikAPI partner wallet balance (/balance.php)
 */
export async function checkKwikApiBalance(): Promise<{
  ok: boolean;
  balance?: number;
  planCredit?: number;
  rateLimit?: { limit?: number; used?: number; remaining?: number };
  message?: string;
}> {
  if (isKwikApiTestMode()) {
    return {
      ok: true,
      balance: 0,
      planCredit: 0,
      rateLimit: { limit: 48, used: 0, remaining: 48 },
      message: 'Test mode active',
    };
  }

  const baseUrl = (process.env.KWIKAPI_BASE_URL || 'https://www.kwikapi.com/api/v2').replace(/\/+$/, '');
  const apiKey = process.env.KWIKAPI_API_KEY!.trim();
  const url = `${baseUrl}/balance.php?api_key=${encodeURIComponent(apiKey)}`;

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      cache: 'no-store',
    });
    const data = (await response.json()) as Record<string, unknown>;
    const respObj = (data.response && typeof data.response === 'object' ? data.response : data) as Record<
      string,
      unknown
    >;
    const balance = Number(respObj.balance);
    const planCredit = Number(respObj.plan_credit);
    const rawLimit = (respObj.rate_limit && typeof respObj.rate_limit === 'object'
      ? respObj.rate_limit
      : {}) as Record<string, unknown>;

    if (Number.isFinite(balance)) {
      return {
        ok: true,
        balance,
        planCredit: Number.isFinite(planCredit) ? planCredit : undefined,
        rateLimit: {
          limit: Number.isFinite(Number(rawLimit.limit)) ? Number(rawLimit.limit) : undefined,
          used: Number.isFinite(Number(rawLimit.used)) ? Number(rawLimit.used) : undefined,
          remaining: Number.isFinite(Number(rawLimit.remaining)) ? Number(rawLimit.remaining) : undefined,
        },
        message: String(data.message || 'OK'),
      };
    }
    return { ok: false, message: String(data.message || 'Unable to parse balance') };
  } catch (err: unknown) {
    return { ok: false, message: err instanceof Error ? err.message : 'Balance check failed' };
  }
}

function getKwikApiConfig() {
  const baseUrl = (process.env.KWIKAPI_BASE_URL || 'https://www.kwikapi.com/api/v2').replace(/\/+$/, '');
  const apiKey = process.env.KWIKAPI_API_KEY?.trim() || '';
  return { baseUrl, apiKey };
}

export function mapKwikApiOperatorToUiName(opid?: string, provider?: string): string | null {
  const id = String(opid || '').trim();
  const prov = String(provider || '').toLowerCase();

  if (['8', '181', '191', '192', '278', '279'].includes(id) || prov.includes('jio')) {
    return 'Jio';
  }
  if (['1', '177', '193', '284'].includes(id) || prov.includes('airtel')) {
    return 'Airtel';
  }
  if (['3', '21', '178', '285'].includes(id) || prov.includes('vodafone') || prov.includes('idea') || prov === 'vi') {
    return 'Vi (Vodafone Idea)';
  }
  if (['4', '5', '179', '180', '190', '1617'].includes(id) || prov.includes('bsnl')) {
    return 'BSNL';
  }
  return null;
}

export interface KwikApiOperatorDetectResult {
  success: boolean;
  provider?: string;
  opid?: string;
  operatorName?: string | null;
  circleCode?: string;
  circleName?: string;
  creditBalance?: string;
  message?: string;
}

/**
 * MNP-aware Operator & Circle Fetch API (POST /api/v2/operator_fetch_v2.php)
 */
export async function fetchKwikApiOperator(number: string): Promise<KwikApiOperatorDetectResult> {
  if (isKwikApiTestMode()) {
    return {
      success: true,
      provider: 'Reliance Jio',
      opid: '8',
      operatorName: 'Jio',
      circleCode: '5',
      circleName: 'Delhi (DL)',
      creditBalance: '1000',
      message: 'Test mode operator detection',
    };
  }

  const { baseUrl, apiKey } = getKwikApiConfig();
  try {
    const body = new URLSearchParams({
      api_key: apiKey,
      number,
    });

    const response = await fetch(`${baseUrl}/operator_fetch_v2.php`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      cache: 'no-store',
    });

    const data = (await response.json()) as Record<string, unknown>;
    const details = (data.details && typeof data.details === 'object' ? data.details : {}) as Record<string, unknown>;

    if (!data.success) {
      return {
        success: false,
        message: String(data.message || 'Operator detection failed'),
      };
    }

    const opid = details.opid ? String(details.opid) : undefined;
    const provider = details.provider ? String(details.provider) : undefined;
    return {
      success: true,
      provider,
      opid,
      operatorName: mapKwikApiOperatorToUiName(opid, provider),
      circleCode: details.circle_code ? String(details.circle_code) : undefined,
      circleName: details.circle_name ? String(details.circle_name) : undefined,
      creditBalance: data.credit_balance !== undefined ? String(data.credit_balance) : undefined,
      message: data.message ? String(data.message) : 'Operator detected',
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Operator detection request failed',
    };
  }
}

export interface KwikApiPlanItem {
  Type?: string;
  rs: number | string;
  validity: string;
  desc: string;
}

export interface KwikApiPlansResult {
  success: boolean;
  operator?: string;
  circle?: string;
  message?: string;
  plans: Record<string, KwikApiPlanItem[]>;
}

/**
 * Recharge Plans Fetch API
 * Mobile: POST /api/v2/recharge_plans.php
 * DTH: POST /api/v2/DTH_plans.php
 */
export async function fetchKwikApiPlans(params: {
  serviceType: 'MOBILE_RECHARGE' | 'DTH_RECHARGE';
  opid: string;
  stateCode?: string;
}): Promise<KwikApiPlansResult> {
  if (isKwikApiTestMode()) {
    return {
      success: true,
      operator: params.serviceType === 'MOBILE_RECHARGE' ? 'JIO' : 'TATA PLAY',
      circle: 'ALL',
      message: 'Test mode plans',
      plans: {
        Popular: [
          { Type: 'Unlimited', rs: 299, validity: '28 Days', desc: '2GB/Day + Unlimited Calls + 100 SMS/Day' },
          { Type: 'Unlimited', rs: 666, validity: '84 Days', desc: '1.5GB/Day + Unlimited Calls + 100 SMS/Day' },
        ],
        Data: [
          { Type: 'Data', rs: 29, validity: '2 Days', desc: '2GB High Speed Data Pack' },
        ],
      },
    };
  }

  const { baseUrl, apiKey } = getKwikApiConfig();
  const isDth = params.serviceType === 'DTH_RECHARGE';
  const endpoint = isDth ? `${baseUrl}/DTH_plans.php` : `${baseUrl}/recharge_plans.php`;

  const body = new URLSearchParams({
    api_key: apiKey,
    opid: params.opid,
    ...(isDth ? {} : { state_code: params.stateCode || '1' }),
  });

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      cache: 'no-store',
    });

    const data = (await response.json()) as Record<string, unknown>;
    const rawPlans =
      data.plans && typeof data.plans === 'object' && !Array.isArray(data.plans)
        ? (data.plans as Record<string, KwikApiPlanItem[]>)
        : {};

    if (!data.success && Object.keys(rawPlans).length === 0) {
      return {
        success: false,
        message: String(data.message || 'Unable to fetch plans'),
        plans: {},
      };
    }

    return {
      success: true,
      operator: data.operator ? String(data.operator) : undefined,
      circle: data.circle ? String(data.circle) : undefined,
      message: data.message ? String(data.message) : undefined,
      plans: rawPlans,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'Plans fetch request failed',
      plans: {},
    };
  }
}

export interface KwikApiROfferItem {
  price: string;
  ofrtext: string;
  logdesc?: string;
  validity?: string;
}

export interface KwikApiROfferResult {
  success: boolean;
  operator?: string;
  mobileNo?: string;
  message?: string;
  offers: KwikApiROfferItem[];
}

/**
 * R-Offer Check API (POST /api/v2/R-OFFER_check.php) — Airtel & VI only
 */
export async function fetchKwikApiROffers(params: {
  opid: string;
  mobile: string;
}): Promise<KwikApiROfferResult> {
  if (isKwikApiTestMode()) {
    return {
      success: true,
      operator: 'Airtel',
      mobileNo: params.mobile,
      message: 'Test mode R-Offers',
      offers: [
        {
          price: '199',
          ofrtext: 'Special R-Offer: 1.5GB/Day + Unlimited Calls + 100 SMS/Day',
          validity: '28',
        },
        {
          price: '299',
          ofrtext: 'Special R-Offer: 2GB/Day + Unlimited Calls',
          validity: '28',
        },
      ],
    };
  }

  const { baseUrl, apiKey } = getKwikApiConfig();
  const body = new URLSearchParams({
    api_key: apiKey,
    opid: params.opid,
    mobile: params.mobile,
  });

  try {
    const response = await fetch(`${baseUrl}/R-OFFER_check.php`, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
      cache: 'no-store',
    });

    const data = (await response.json()) as Record<string, unknown>;
    const offers = Array.isArray(data.offers) ? (data.offers as KwikApiROfferItem[]) : [];

    if (!data.success) {
      return {
        success: false,
        message: String(data.message || 'No R-Offers available'),
        offers: [],
      };
    }

    return {
      success: true,
      operator: data.operator ? String(data.operator) : undefined,
      mobileNo: data.mobile_no ? String(data.mobile_no) : params.mobile,
      message: data.message ? String(data.message) : 'Offer Successfully Checked',
      offers,
    };
  } catch (err: unknown) {
    return {
      success: false,
      message: err instanceof Error ? err.message : 'R-Offer check request failed',
      offers: [],
    };
  }
}
