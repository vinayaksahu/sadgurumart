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
  message?: string;
}> {
  if (isKwikApiTestMode()) {
    return { ok: true, balance: 0, planCredit: 0, message: 'Test mode active' };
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

    if (Number.isFinite(balance)) {
      return {
        ok: true,
        balance,
        planCredit: Number.isFinite(planCredit) ? planCredit : undefined,
        message: String(data.message || 'OK'),
      };
    }
    return { ok: false, message: String(data.message || 'Unable to parse balance') };
  } catch (err: unknown) {
    return { ok: false, message: err instanceof Error ? err.message : 'Balance check failed' };
  }
}
