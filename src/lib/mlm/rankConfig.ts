import {
  LIFESTYLE_FUNDS,
  LifestyleFundDefinition,
  RANK_DEFINITIONS,
  RankDefinition,
} from './rankData';

export interface RankRewardsConfig {
  ranks: RankDefinition[];
  lifestyleFunds: LifestyleFundDefinition[];
}

export const DEFAULT_REWARD_SECTION_LABEL = 'शानदार रिवॉर्ड / नकद पुरस्कार';

export const DEFAULT_RANK_REWARDS_CONFIG: RankRewardsConfig = {
  ranks: RANK_DEFINITIONS.map((r) => ({
    ...r,
    leftRequiredRP: r.leftRequiredRP ?? r.requiredRP,
    rightRequiredRP: r.rightRequiredRP ?? r.requiredRP,
    rewardSectionLabel: r.rewardSectionLabel || DEFAULT_REWARD_SECTION_LABEL,
  })),
  lifestyleFunds: LIFESTYLE_FUNDS.map((f) => ({ ...f })),
};

const VALID_CLUBS = new Set<RankDefinition['club']>(['STAR', 'LEADERSHIP', 'CROREPATI']);
const VALID_REWARD_TYPES = new Set<RankDefinition['rewardType']>([
  'CASH',
  'WATCH',
  'MOBILE',
  'TOUR',
  'BIKE',
  'CAR',
  'VEHICLE',
]);

function safeNumber(val: unknown, fallback: number, min = 0): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= min ? n : fallback;
}

function safeString(val: unknown, fallback: string): string {
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed.length > 0 ? trimmed : fallback;
  }
  return fallback;
}

export function getRankRPRequirements(rank: RankDefinition): { leftReq: number; rightReq: number } {
  const fallback = safeNumber(rank.requiredRP, 0);
  const leftReq = rank.leftRequiredRP !== undefined ? safeNumber(rank.leftRequiredRP, fallback) : fallback;
  const rightReq = rank.rightRequiredRP !== undefined ? safeNumber(rank.rightRequiredRP, fallback) : fallback;
  return { leftReq, rightReq };
}

export function normalizeRankRewardsConfig(raw: unknown): RankRewardsConfig {
  const parsed = (raw && typeof raw === 'object' ? raw : {}) as Partial<RankRewardsConfig>;
  const rawRanks = Array.isArray(parsed.ranks) ? parsed.ranks : [];
  const rawRanksById = new Map(rawRanks.map((r) => [String(r?.id), r]));

  const ranks: RankDefinition[] = RANK_DEFINITIONS.map((def) => {
    const saved = rawRanksById.get(def.id);
    if (!saved) {
      return {
        ...def,
        leftRequiredRP: def.requiredRP,
        rightRequiredRP: def.requiredRP,
        rewardSectionLabel: DEFAULT_REWARD_SECTION_LABEL,
      };
    }

    const legacyReq = safeNumber(saved.requiredRP, def.requiredRP);
    const leftRequiredRP =
      saved.leftRequiredRP !== undefined ? safeNumber(saved.leftRequiredRP, legacyReq) : legacyReq;
    const rightRequiredRP =
      saved.rightRequiredRP !== undefined ? safeNumber(saved.rightRequiredRP, legacyReq) : legacyReq;
    const requiredRP = Math.max(leftRequiredRP, rightRequiredRP);

    const club = VALID_CLUBS.has(saved.club as RankDefinition['club'])
      ? (saved.club as RankDefinition['club'])
      : def.club;
    const rewardType = VALID_REWARD_TYPES.has(saved.rewardType as RankDefinition['rewardType'])
      ? (saved.rewardType as RankDefinition['rewardType'])
      : def.rewardType;

    return {
      level: Math.max(1, Math.round(safeNumber(saved.level, def.level, 1))),
      id: def.id, // Keep immutable enum ID so User.rank & REWARD_<id> idempotency stay intact
      name: safeString(saved.name, def.name),
      hindiName: safeString(saved.hindiName, def.hindiName),
      club,
      clubName: safeString(saved.clubName, def.clubName),
      clubNameHindi: safeString(saved.clubNameHindi, def.clubNameHindi),
      requiredRP,
      leftRequiredRP,
      rightRequiredRP,
      rewardSectionLabel: safeString(saved.rewardSectionLabel, DEFAULT_REWARD_SECTION_LABEL),
      rewardTitle: safeString(saved.rewardTitle, def.rewardTitle),
      rewardHindi: safeString(saved.rewardHindi, def.rewardHindi),
      rewardType,
      rewardValueApprox: safeNumber(saved.rewardValueApprox, def.rewardValueApprox),
      badgeColor: safeString(saved.badgeColor, def.badgeColor),
      iconEmoji: safeString(saved.iconEmoji, def.iconEmoji),
    };
  }).sort((a, b) => a.level - b.level);

  const rawFunds = Array.isArray(parsed.lifestyleFunds) ? parsed.lifestyleFunds : [];
  const rawFundsById = new Map(rawFunds.map((f) => [String(f?.id), f]));

  const lifestyleFunds: LifestyleFundDefinition[] = LIFESTYLE_FUNDS.map((def) => {
    const saved = rawFundsById.get(def.id);
    if (!saved) return { ...def };
    return {
      id: def.id,
      name: safeString(saved.name, def.name),
      hindiName: safeString(saved.hindiName, def.hindiName),
      percentageCTO: safeNumber(saved.percentageCTO, def.percentageCTO),
      descriptionHindi: safeString(saved.descriptionHindi, def.descriptionHindi),
      descriptionEnglish: safeString(saved.descriptionEnglish, def.descriptionEnglish),
      icon: safeString(saved.icon, def.icon),
      colorClass: safeString(saved.colorClass, def.colorClass),
    };
  });

  return { ranks, lifestyleFunds };
}
