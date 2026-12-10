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
 * Standard KwikAPI v2 Operator IDs (opid)
 * Reference: https://docs.kwikapi.com/ & https://yoflic.github.io/KwikAPI-India/docs/RECHARGE-FLOW.html
 */
export const KWIKAPI_OPERATOR_MAP: Record<string, string> = {
  // Mobile Prepaid
  'Jio': '11',
  'Airtel': '1',
  'Vi (Vodafone Idea)': '23',
  'BSNL': '4',
  // DTH
  'Tata Play': '32',
  'Dish TV': '25',
  'Airtel Digital TV': '24',
  'Sun Direct': '27',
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

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
    cache: 'no-store',
  });

  const rawText = await response.text();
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
  const operatorTxId = data.opr_id ? String(data.opr_id) : data.txid ? String(data.txid) : null;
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

  if (rawStatus === 'FAILED' || rawStatus === 'FAILURE' || rawStatus === 'ERROR') {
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
