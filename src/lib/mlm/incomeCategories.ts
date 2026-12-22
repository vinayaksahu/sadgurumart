export const RAW_INCOME_TRANSACTION_TYPES = [
  'RETAIL_PROFIT',
  'DIRECT_REFERRAL',
  'BINARY_MATCHING',
  'SPONSOR_ROYALTY',
  'AWARD_REWARD',
  'LEADERSHIP_CTO',
  'COMPANY_CTO',
  'AUTOPOOL_INCOME',
  'AUTOPOOL_ENTRY_DEDUCTION',
  'REPURCHASE_TEAM',
  'MOBILE_FUND',
  'BIKE_FUND',
  'CAR_FUND',
  'HOUSE_FUND',
  'MOBILE_RECHARGE_CASHBACK',
  'DTH_RECHARGE_CASHBACK',
] as const;

export type IncomeCategoryKey =
  | 'DIRECT_REFERRAL'
  | 'BINARY_MATCHING'
  | 'SPONSOR_ROYALTY'
  | 'RETAIL_PROFIT'
  | 'SELF_RECHARGE_COMMISSION'
  | 'TEAM_RECHARGE_COMMISSION'
  | 'SELF_REPURCHASE'
  | 'TEAM_REPURCHASE'
  | 'AWARD_REWARD'
  | 'AUTOPOOL_INCOME'
  | 'AUTOPOOL_ENTRY_DEDUCTION'
  | 'LEADERSHIP_CTO'
  | 'COMPANY_CTO'
  | 'MOBILE_FUND'
  | 'BIKE_FUND'
  | 'CAR_FUND'
  | 'HOUSE_FUND';

export type IncomeFilterGroup =
  | 'CORE'
  | 'RECHARGE'
  | 'REPURCHASE'
  | 'REWARDS_POOLS'
  | 'LIFESTYLE_FUNDS';

export interface IncomeCategoryMeta {
  key: IncomeCategoryKey;
  label: string;
  hindi: string;
  shortDesc: string;
  color: string;
  accentGradient: string;
  group: IncomeFilterGroup;
}

export const INCOME_GROUP_LABELS: Record<IncomeFilterGroup, { title: string; hindi: string }> = {
  CORE: { title: 'Core Team & Sales Income', hindi: 'मुख्य बाइनरी व स्पॉन्सर इनकम' },
  RECHARGE: { title: 'Recharge Commission Income', hindi: 'रिचार्ज कमीशन इनकम (सेल्फ व 20-लेवल टीम)' },
  REPURCHASE: { title: 'Repurchase Income', hindi: 'रीपरचेस इनकम (सेल्फ व टीम मैचिंग)' },
  REWARDS_POOLS: { title: 'Awards, AutoPool & CTO Pools', hindi: 'अवार्ड्स, ऑटोपूल एवं CTO पूल' },
  LIFESTYLE_FUNDS: { title: 'Lifestyle Royalty Funds', hindi: '4 लाइफस्टाइल फंड्स (2% CTO)' },
};

export const INCOME_CATEGORIES: IncomeCategoryMeta[] = [
  // Core
  {
    key: 'DIRECT_REFERRAL',
    label: 'Direct Referral Bonus',
    hindi: 'डायरेक्ट रेफरल बोनस',
    shortDesc: '10% PV डायरेक्ट',
    color: 'bg-blue-100 text-blue-800',
    accentGradient: 'from-[#3b82f6] to-[#4f46e5]',
    group: 'CORE',
  },
  {
    key: 'BINARY_MATCHING',
    label: 'Binary Matching Income',
    hindi: 'बाइनरी मैचिंग इनकम',
    shortDesc: '10% मैचिंग PV',
    color: 'bg-indigo-100 text-indigo-800',
    accentGradient: 'from-[#6366f1] to-[#7c3aed]',
    group: 'CORE',
  },
  {
    key: 'SPONSOR_ROYALTY',
    label: 'Sponsor Royalty',
    hindi: 'स्पॉन्सर रॉयल्टी',
    shortDesc: '10% स्पॉन्सर',
    color: 'bg-purple-100 text-purple-800',
    accentGradient: 'from-[#f43f5e] to-[#ea580c]',
    group: 'CORE',
  },
  {
    key: 'RETAIL_PROFIT',
    label: 'Retail Profit',
    hindi: 'रिटेल प्रॉफिट',
    shortDesc: 'MRP-DP बचत',
    color: 'bg-emerald-100 text-emerald-800',
    accentGradient: 'from-[#059669] to-[#047857]',
    group: 'CORE',
  },

  // Recharge Commission
  {
    key: 'SELF_RECHARGE_COMMISSION',
    label: 'Self Recharge Commission',
    hindi: 'सेल्फ रिचार्ज कमीशन',
    shortDesc: 'मोबाइल व DTH सेल्फ',
    color: 'bg-lime-100 text-lime-800',
    accentGradient: 'from-[#16a34a] to-[#059669]',
    group: 'RECHARGE',
  },
  {
    key: 'TEAM_RECHARGE_COMMISSION',
    label: 'Team Recharge Commission',
    hindi: 'टीम रिचार्ज कमीशन (20 लेवल)',
    shortDesc: '20-लेवल टीम इनकम',
    color: 'bg-green-100 text-green-800',
    accentGradient: 'from-[#0d9488] to-[#0f766e]',
    group: 'RECHARGE',
  },

  // Repurchase
  {
    key: 'SELF_REPURCHASE',
    label: 'Self Repurchase Cashback',
    hindi: 'सेल्फ रीपरचेस कैशबैक',
    shortDesc: '10% सेल्फ BV',
    color: 'bg-fuchsia-100 text-fuchsia-800',
    accentGradient: 'from-[#9333ea] to-[#7c3aed]',
    group: 'REPURCHASE',
  },
  {
    key: 'TEAM_REPURCHASE',
    label: 'Team Repurchase Matching',
    hindi: 'टीम रीपरचेस मैचिंग',
    shortDesc: '10% टीम BV मैचिंग',
    color: 'bg-cyan-100 text-cyan-800',
    accentGradient: 'from-[#0891b2] to-[#0e7490]',
    group: 'REPURCHASE',
  },

  // Awards, AutoPool & CTO
  {
    key: 'AWARD_REWARD',
    label: 'Award & Reward',
    hindi: 'अवार्ड व रिवार्ड',
    shortDesc: 'रैंक रिवार्ड पूल',
    color: 'bg-amber-100 text-amber-800',
    accentGradient: 'from-[#f59e0b] to-[#d97706]',
    group: 'REWARDS_POOLS',
  },
  {
    key: 'AUTOPOOL_INCOME',
    label: 'Universal AutoPool',
    hindi: 'ऑटोपूल इनकम',
    shortDesc: '2x2 ऑटोपूल मैट्रिक्स',
    color: 'bg-teal-100 text-teal-800',
    accentGradient: 'from-[#ec4899] to-[#f43f5e]',
    group: 'REWARDS_POOLS',
  },
  {
    key: 'AUTOPOOL_ENTRY_DEDUCTION',
    label: 'AutoPool Entry Deduction',
    hindi: 'ऑटोपूल एंट्री कटौती (1st इनकम)',
    shortDesc: '₹100 एंट्री रिजर्व',
    color: 'bg-rose-100 text-rose-800',
    accentGradient: 'from-[#e11d48] to-[#be123c]',
    group: 'REWARDS_POOLS',
  },
  {
    key: 'LEADERSHIP_CTO',
    label: 'Leadership Pool (5%)',
    hindi: 'लीडरशिप पूल (CTO)',
    shortDesc: '5% CTO पूल',
    color: 'bg-rose-100 text-rose-800',
    accentGradient: 'from-[#6366f1] to-[#4f46e5]',
    group: 'REWARDS_POOLS',
  },
  {
    key: 'COMPANY_CTO',
    label: 'Company Turnover (5%)',
    hindi: 'कंपनी टर्नओवर (CTO)',
    shortDesc: '5% CTO रॉयल्टी',
    color: 'bg-yellow-100 text-yellow-800',
    accentGradient: 'from-[#ca8a04] to-[#a16207]',
    group: 'REWARDS_POOLS',
  },

  // Lifestyle Funds
  {
    key: 'MOBILE_FUND',
    label: 'Mobile Fund (2%)',
    hindi: 'मोबाइल फंड',
    shortDesc: '2% CTO फंड',
    color: 'bg-violet-100 text-violet-800',
    accentGradient: 'from-[#7c3aed] to-[#6d28d9]',
    group: 'LIFESTYLE_FUNDS',
  },
  {
    key: 'BIKE_FUND',
    label: 'Bike Fund (2%)',
    hindi: 'बाइक फंड',
    shortDesc: '2% CTO फंड',
    color: 'bg-fuchsia-100 text-fuchsia-800',
    accentGradient: 'from-[#c026d3] to-[#a21caf]',
    group: 'LIFESTYLE_FUNDS',
  },
  {
    key: 'CAR_FUND',
    label: 'Car Fund (2%)',
    hindi: 'कार फंड',
    shortDesc: '2% CTO फंड',
    color: 'bg-pink-100 text-pink-800',
    accentGradient: 'from-[#db2777] to-[#be185d]',
    group: 'LIFESTYLE_FUNDS',
  },
  {
    key: 'HOUSE_FUND',
    label: 'House Fund (2%)',
    hindi: 'हाउस फंड',
    shortDesc: '2% CTO फंड',
    color: 'bg-orange-100 text-orange-800',
    accentGradient: 'from-[#ea580c] to-[#c2410c]',
    group: 'LIFESTYLE_FUNDS',
  },
];

export const INCOME_CATEGORY_MAP: Record<string, IncomeCategoryMeta> = Object.fromEntries(
  INCOME_CATEGORIES.map((c) => [c.key, c])
);

const LIFESTYLE_TYPES = new Set(['MOBILE_FUND', 'BIKE_FUND', 'CAR_FUND', 'HOUSE_FUND']);
const RECHARGE_TYPES = new Set(['MOBILE_RECHARGE_CASHBACK', 'DTH_RECHARGE_CASHBACK']);

export function isTeamRechargeTransaction(tx: {
  type: string;
  referenceId?: string | null;
  remarks?: string | null;
}): boolean {
  if (!RECHARGE_TYPES.has(tx.type)) return false;
  if (tx.referenceId && /_L\d+$/i.test(tx.referenceId)) return true;
  if (tx.remarks && /team recharge|level\s+\d+\s+team/i.test(tx.remarks)) return true;
  return false;
}

export function isSelfRepurchaseTransaction(tx: {
  type: string;
  referenceId?: string | null;
}): boolean {
  return tx.type === 'REPURCHASE_TEAM' && Boolean(tx.referenceId?.startsWith('SELF_REP|'));
}

export function classifyIncomeTransaction(tx: {
  type: string;
  referenceId?: string | null;
  remarks?: string | null;
}): IncomeCategoryMeta {
  if (RECHARGE_TYPES.has(tx.type)) {
    const isTeam = isTeamRechargeTransaction(tx);
    const base = isTeam
      ? INCOME_CATEGORY_MAP.TEAM_RECHARGE_COMMISSION
      : INCOME_CATEGORY_MAP.SELF_RECHARGE_COMMISSION;
    const subTag = tx.type === 'DTH_RECHARGE_CASHBACK' ? 'DTH' : 'Mobile';
    return {
      ...base,
      label: isTeam ? `Team Recharge Comm. (${subTag})` : `Self Recharge Comm. (${subTag})`,
    };
  }

  if (tx.type === 'REPURCHASE_TEAM') {
    return isSelfRepurchaseTransaction(tx)
      ? INCOME_CATEGORY_MAP.SELF_REPURCHASE
      : INCOME_CATEGORY_MAP.TEAM_REPURCHASE;
  }

  return (
    INCOME_CATEGORY_MAP[tx.type] || {
      key: tx.type as IncomeCategoryKey,
      label: tx.type.replace(/_/g, ' '),
      hindi: '',
      shortDesc: '',
      color: 'bg-slate-100 text-slate-700',
      accentGradient: 'from-slate-500 to-slate-700',
      group: 'CORE',
    }
  );
}

export function getIncomeCategoryKey(tx: {
  type: string;
  referenceId?: string | null;
  remarks?: string | null;
}): string {
  if (RECHARGE_TYPES.has(tx.type)) {
    return isTeamRechargeTransaction(tx) ? 'TEAM_RECHARGE_COMMISSION' : 'SELF_RECHARGE_COMMISSION';
  }
  if (tx.type === 'REPURCHASE_TEAM') {
    return isSelfRepurchaseTransaction(tx) ? 'SELF_REPURCHASE' : 'TEAM_REPURCHASE';
  }
  return tx.type;
}

export function isValidIncomeFilter(filterKey?: string | null): boolean {
  if (!filterKey || filterKey === 'ALL') return false;
  if (filterKey === 'LIFESTYLE_FUNDS' || filterKey === 'ALL_RECHARGE') return true;
  if (filterKey in INCOME_CATEGORY_MAP) return true;
  return (RAW_INCOME_TRANSACTION_TYPES as readonly string[]).includes(filterKey);
}

export function isTransactionInFilter(
  tx: { type: string; referenceId?: string | null; remarks?: string | null },
  filterKey: string
): boolean {
  if (!filterKey || filterKey === 'ALL') return true;
  if (filterKey === 'LIFESTYLE_FUNDS') return LIFESTYLE_TYPES.has(tx.type);
  if (filterKey === 'ALL_RECHARGE') return RECHARGE_TYPES.has(tx.type);
  if (filterKey === 'SELF_RECHARGE_COMMISSION' || filterKey === 'TEAM_RECHARGE_COMMISSION') {
    return getIncomeCategoryKey(tx) === filterKey;
  }
  if (filterKey === 'SELF_REPURCHASE' || filterKey === 'TEAM_REPURCHASE') {
    return getIncomeCategoryKey(tx) === filterKey;
  }
  return tx.type === filterKey;
}
