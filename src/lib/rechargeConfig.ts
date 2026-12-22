export type RechargeCategory = 'MOBILE_PREPAID' | 'DTH';

export interface RechargeOperatorRule {
  billerId: string;
  name: string;
  category: RechargeCategory;
  uiGroup: string;
  commissionPercent: number;
  selfPercent: number;     // % of commission -> Self Recharge Cashback (default 70)
  teamPercent: number;     // % of commission -> 20-Level Team Recharge Cashback (default 20 = 1% per level)
  companyPercent: number;  // % of commission -> SGM Mart Company Commission (default 10)
}

export interface CashbackRechargePolicy {
  enabled: boolean;          // Allow Cashback Wallet usage on recharge
  maxPercent: number;        // Max % of recharge amount usable from Cashback Wallet (default 5)
  monthlyUsageLimit: number; // Max times Cashback Wallet can be used per IST calendar month (default 1; 0 = unlimited)
}

export interface RechargeCommissionConfig {
  operators: RechargeOperatorRule[];
  activeOpids: Record<string, string>;
  cashbackPolicy: CashbackRechargePolicy;
}

export const OPERATOR_SWITCH_OPTIONS: Record<string, Array<{ billerId: string; label: string }>> = {
  Jio: [
    { billerId: '278', label: 'Jio T1 (278)' },
    { billerId: '279', label: 'Jio T2 (279)' },
    { billerId: '181', label: 'Jio Official (181)' },
    { billerId: '8', label: 'Reliance Jio (8)' },
    { billerId: '192', label: 'JIO Mix (192)' },
  ],
  Airtel: [
    { billerId: '284', label: 'Airtel RO (284)' },
    { billerId: '193', label: 'Airtel Mix (193)' },
    { billerId: '1', label: 'Airtel (1)' },
    { billerId: '177', label: 'Airtel Official (177)' },
  ],
  'Vi (Vodafone Idea)': [
    { billerId: '285', label: 'VI RO (285)' },
    { billerId: '3', label: 'VI (3)' },
    { billerId: '178', label: 'VI Official (178)' },
  ],
  BSNL: [
    { billerId: '4', label: 'Bsnl Topup (4)' },
    { billerId: '5', label: 'Bsnl Special (5)' },
    { billerId: '179', label: 'Bsnl Topup Official (179)' },
    { billerId: '180', label: 'Bsnl Special Official (180)' },
  ],
  'Tata Play': [
    { billerId: '27', label: 'TATA SKY DTH (27)' },
    { billerId: '185', label: 'Tata Sky Official (185)' },
  ],
  'Dish TV': [
    { billerId: '25', label: 'DISH DTH (25)' },
    { billerId: '187', label: 'Dish TV Official (187)' },
  ],
  'Airtel Digital TV': [
    { billerId: '23', label: 'AIRTEL DTH (23)' },
    { billerId: '189', label: 'Airtel DTH Official (189)' },
  ],
  'Sun Direct': [
    { billerId: '26', label: 'SUN DTH (26)' },
    { billerId: '186', label: 'Sun Direct Official (186)' },
  ],
  D2H: [
    { billerId: '28', label: 'VIDEOCON DTH (28)' },
    { billerId: '188', label: 'Videocon D2h Official (188)' },
  ],
};

export const DEFAULT_RECHARGE_OPERATORS: RechargeOperatorRule[] = [
  // Mobile Prepaid (18 operators)
  { billerId: '285', name: 'VI RO', category: 'MOBILE_PREPAID', uiGroup: 'Vi (Vodafone Idea)', commissionPercent: 4.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '284', name: 'Airtel RO', category: 'MOBILE_PREPAID', uiGroup: 'Airtel', commissionPercent: 4.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '3', name: 'VI', category: 'MOBILE_PREPAID', uiGroup: 'Vi (Vodafone Idea)', commissionPercent: 3.3, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '5', name: 'Bsnl Special', category: 'MOBILE_PREPAID', uiGroup: 'BSNL', commissionPercent: 2.8, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '4', name: 'Bsnl Topup', category: 'MOBILE_PREPAID', uiGroup: 'BSNL', commissionPercent: 2.8, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '193', name: 'Airtel Mix', category: 'MOBILE_PREPAID', uiGroup: 'Airtel', commissionPercent: 1.8, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '278', name: 'Jio T1', category: 'MOBILE_PREPAID', uiGroup: 'Jio', commissionPercent: 1.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '279', name: 'Jio T2', category: 'MOBILE_PREPAID', uiGroup: 'Jio', commissionPercent: 1.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '180', name: 'Bsnl Special Official', category: 'MOBILE_PREPAID', uiGroup: 'BSNL', commissionPercent: 1.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '179', name: 'Bsnl Topup Official', category: 'MOBILE_PREPAID', uiGroup: 'BSNL', commissionPercent: 1.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '182', name: 'MTNL Official', category: 'MOBILE_PREPAID', uiGroup: 'MTNL', commissionPercent: 1.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '183', name: 'MTNL Spl Official', category: 'MOBILE_PREPAID', uiGroup: 'MTNL', commissionPercent: 1.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '1', name: 'Airtel', category: 'MOBILE_PREPAID', uiGroup: 'Airtel', commissionPercent: 0.6, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '177', name: 'Airtel Official', category: 'MOBILE_PREPAID', uiGroup: 'Airtel', commissionPercent: 0.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '181', name: 'Jio Official', category: 'MOBILE_PREPAID', uiGroup: 'Jio', commissionPercent: 0.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '178', name: 'VI Official', category: 'MOBILE_PREPAID', uiGroup: 'Vi (Vodafone Idea)', commissionPercent: 0.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '8', name: 'Reliance Jio', category: 'MOBILE_PREPAID', uiGroup: 'Jio', commissionPercent: 0.4, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '192', name: 'JIO Mix', category: 'MOBILE_PREPAID', uiGroup: 'Jio', commissionPercent: 0.3, selfPercent: 70, teamPercent: 20, companyPercent: 10 },

  // DTH (10 operators)
  { billerId: '23', name: 'AIRTEL DTH', category: 'DTH', uiGroup: 'Airtel Digital TV', commissionPercent: 4.05, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '25', name: 'DISH DTH', category: 'DTH', uiGroup: 'Dish TV', commissionPercent: 3.6, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '28', name: 'VIDEOCON DTH', category: 'DTH', uiGroup: 'D2H', commissionPercent: 3.6, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '26', name: 'SUN DTH', category: 'DTH', uiGroup: 'Sun Direct', commissionPercent: 3.15, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '27', name: 'TATA SKY DTH', category: 'DTH', uiGroup: 'Tata Play', commissionPercent: 3.15, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '186', name: 'Sun Direct Official', category: 'DTH', uiGroup: 'Sun Direct', commissionPercent: 2.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '185', name: 'Tata Sky Official', category: 'DTH', uiGroup: 'Tata Play', commissionPercent: 2.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '188', name: 'Videocon D2h Official', category: 'DTH', uiGroup: 'D2H', commissionPercent: 2.5, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '187', name: 'Dish TV Official', category: 'DTH', uiGroup: 'Dish TV', commissionPercent: 1.0, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
  { billerId: '189', name: 'Airtel DTH Official', category: 'DTH', uiGroup: 'Airtel Digital TV', commissionPercent: 0.75, selfPercent: 70, teamPercent: 20, companyPercent: 10 },
];

export const DEFAULT_ACTIVE_OPIDS: Record<string, string> = {
  Jio: '278',
  Airtel: '1',
  'Vi (Vodafone Idea)': '3',
  BSNL: '4',
  'Tata Play': '27',
  'Dish TV': '25',
  'Airtel Digital TV': '23',
  'Sun Direct': '26',
  D2H: '28',
};

export const DEFAULT_CASHBACK_RECHARGE_POLICY: CashbackRechargePolicy = {
  enabled: true,
  maxPercent: 5,
  monthlyUsageLimit: 1,
};

export const DEFAULT_RECHARGE_COMMISSION_CONFIG: RechargeCommissionConfig = {
  operators: DEFAULT_RECHARGE_OPERATORS,
  activeOpids: DEFAULT_ACTIVE_OPIDS,
  cashbackPolicy: DEFAULT_CASHBACK_RECHARGE_POLICY,
};

function roundNum(val: number, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : fallback;
}

export function normalizeRechargeConfig(raw: unknown): RechargeCommissionConfig {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as Partial<RechargeCommissionConfig>;
  const rawOps = Array.isArray(parsed.operators) ? parsed.operators : [];
  const byId = new Map(rawOps.map((o) => [String(o.billerId), o]));

  const operators = DEFAULT_RECHARGE_OPERATORS.map((def) => {
    const saved = byId.get(def.billerId);
    if (!saved) return { ...def };
    return {
      ...def,
      commissionPercent: roundNum(saved.commissionPercent, def.commissionPercent),
      selfPercent: roundNum(saved.selfPercent, def.selfPercent),
      teamPercent: roundNum(saved.teamPercent, def.teamPercent),
      companyPercent: roundNum(saved.companyPercent, def.companyPercent),
    };
  });

  const rawActive = (parsed.activeOpids && typeof parsed.activeOpids === 'object'
    ? parsed.activeOpids
    : {}) as Record<string, string>;

  const activeOpids: Record<string, string> = { ...DEFAULT_ACTIVE_OPIDS };
  for (const [group, defaultId] of Object.entries(DEFAULT_ACTIVE_OPIDS)) {
    const candidate = rawActive[group];
    const allowed = OPERATOR_SWITCH_OPTIONS[group]?.some((opt) => opt.billerId === candidate);
    activeOpids[group] = allowed ? candidate : defaultId;
  }

  const rawPolicy = (parsed.cashbackPolicy && typeof parsed.cashbackPolicy === 'object'
    ? parsed.cashbackPolicy
    : {}) as Partial<CashbackRechargePolicy>;

  const cashbackPolicy: CashbackRechargePolicy = {
    enabled: typeof rawPolicy.enabled === 'boolean' ? rawPolicy.enabled : DEFAULT_CASHBACK_RECHARGE_POLICY.enabled,
    maxPercent: Math.min(100, roundNum(rawPolicy.maxPercent ?? DEFAULT_CASHBACK_RECHARGE_POLICY.maxPercent, DEFAULT_CASHBACK_RECHARGE_POLICY.maxPercent)),
    monthlyUsageLimit: Math.max(0, Math.round(roundNum(rawPolicy.monthlyUsageLimit ?? DEFAULT_CASHBACK_RECHARGE_POLICY.monthlyUsageLimit, DEFAULT_CASHBACK_RECHARGE_POLICY.monthlyUsageLimit))),
  };

  return { operators, activeOpids, cashbackPolicy };
}

export function resolveOperatorRule(
  config: RechargeCommissionConfig,
  opid: string
): RechargeOperatorRule | undefined {
  return config.operators.find((o) => o.billerId === String(opid));
}

export function calculateRechargeIncomeSplit(
  rechargeAmount: number,
  rule?: RechargeOperatorRule
): {
  commissionPercent: number;
  totalCommission: number;
  selfCashback: number;
  teamPool: number;
  perLevelCashback: number;
  companyCommission: number;
} {
  const commissionPercent = rule?.commissionPercent ?? 2.5;
  const selfPct = rule?.selfPercent ?? 70;
  const teamPct = rule?.teamPercent ?? 20;
  const companyPct = rule?.companyPercent ?? 10;

  const totalCommission = Math.round(((rechargeAmount * commissionPercent) / 100) * 10000) / 10000;
  const selfCashback = Math.round(((totalCommission * selfPct) / 100) * 100) / 100;
  const teamPool = Math.round(((totalCommission * teamPct) / 100) * 100) / 100;
  const perLevelCashback = Math.round((teamPool / 20) * 100) / 100;
  const companyCommission = Math.round(((totalCommission * companyPct) / 100) * 100) / 100;

  return {
    commissionPercent,
    totalCommission,
    selfCashback,
    teamPool,
    perLevelCashback,
    companyCommission,
  };
}
