export type AnalyticsPeriod = 'daily' | 'weekly' | 'monthly' | 'all';

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

export interface TimeBucket {
  key: string;
  label: string;
  fullLabel: string;
  startMs: number;
  endMs: number;
}

export const ANALYTICS_PERIOD_OPTIONS: Array<{
  id: AnalyticsPeriod;
  label: string;
  hindi: string;
}> = [
  { id: 'daily', label: 'Daily', hindi: 'आज' },
  { id: 'weekly', label: 'Weekly', hindi: '7 दिन' },
  { id: 'monthly', label: 'Monthly', hindi: '30 दिन' },
  { id: 'all', label: 'All Time', hindi: 'समस्त' },
];

function getIstParts(utcMs: number) {
  const d = new Date(utcMs + IST_OFFSET_MS);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth(),
    day: d.getUTCDate(),
    hour: d.getUTCHours(),
  };
}

function istMidnightUtcMs(year: number, month: number, day: number): number {
  return Date.UTC(year, month, day, 0, 0, 0, 0) - IST_OFFSET_MS;
}

export function getPeriodBounds(period: AnalyticsPeriod, nowMs = Date.now()): {
  startMs: number;
  endMs: number;
  prevStartMs: number | null;
  prevEndMs: number | null;
  subtitle: string;
} {
  const { year, month, day } = getIstParts(nowMs);
  const todayStart = istMidnightUtcMs(year, month, day);
  const todayEnd = todayStart + DAY_MS;

  if (period === 'daily') {
    return {
      startMs: todayStart,
      endMs: todayEnd,
      prevStartMs: todayStart - DAY_MS,
      prevEndMs: todayStart,
      subtitle: 'Today (IST)',
    };
  }
  if (period === 'weekly') {
    const startMs = todayStart - 6 * DAY_MS;
    return {
      startMs,
      endMs: todayEnd,
      prevStartMs: startMs - 7 * DAY_MS,
      prevEndMs: startMs,
      subtitle: 'Last 7 Days (IST)',
    };
  }
  if (period === 'monthly') {
    const startMs = todayStart - 29 * DAY_MS;
    return {
      startMs,
      endMs: todayEnd,
      prevStartMs: startMs - 30 * DAY_MS,
      prevEndMs: startMs,
      subtitle: 'Last 30 Days (IST)',
    };
  }

  return {
    startMs: 0,
    endMs: todayEnd,
    prevStartMs: null,
    prevEndMs: null,
    subtitle: 'All Time',
  };
}

export function buildTimeBuckets(
  period: AnalyticsPeriod,
  timestampsMs: number[],
  nowMs = Date.now()
): TimeBucket[] {
  const { year, month, day } = getIstParts(nowMs);
  const todayStart = istMidnightUtcMs(year, month, day);

  if (period === 'daily') {
    const slotLabels = ['12–4a', '4–8a', '8–12p', '12–4p', '4–8p', '8–12a'];
    const slotFull = [
      '12:00 AM – 4:00 AM IST',
      '4:00 AM – 8:00 AM IST',
      '8:00 AM – 12:00 PM IST',
      '12:00 PM – 4:00 PM IST',
      '4:00 PM – 8:00 PM IST',
      '8:00 PM – 12:00 AM IST',
    ];
    return slotLabels.map((label, idx) => ({
      key: `h_${idx}`,
      label,
      fullLabel: slotFull[idx],
      startMs: todayStart + idx * 4 * 60 * 60 * 1000,
      endMs: todayStart + (idx + 1) * 4 * 60 * 60 * 1000,
    }));
  }

  if (period === 'weekly') {
    const buckets: TimeBucket[] = [];
    for (let i = 6; i >= 0; i--) {
      const startMs = todayStart - i * DAY_MS;
      const d = new Date(startMs + IST_OFFSET_MS);
      const shortDay = d.toLocaleDateString('en-IN', { weekday: 'short', timeZone: 'UTC' });
      const dateStr = d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
      buckets.push({
        key: `d_${i}`,
        label: shortDay,
        fullLabel: `${shortDay}, ${dateStr}`,
        startMs,
        endMs: startMs + DAY_MS,
      });
    }
    return buckets;
  }

  if (period === 'monthly') {
    const buckets: TimeBucket[] = [];
    for (let i = 29; i >= 0; i--) {
      const startMs = todayStart - i * DAY_MS;
      const d = new Date(startMs + IST_OFFSET_MS);
      const dayNum = d.getUTCDate();
      const dateStr = d.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        timeZone: 'UTC',
      });
      buckets.push({
        key: `m_${i}`,
        label: i % 5 === 0 || i === 0 ? `${dayNum} ${d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' })}` : '',
        fullLabel: dateStr,
        startMs,
        endMs: startMs + DAY_MS,
      });
    }
    return buckets;
  }

  // All Time -> monthly buckets (at least last 6 months, or from earliest timestamp up to 18 months)
  let minMonthIndex = year * 12 + month - 5;
  const maxMonthIndex = year * 12 + month;
  if (timestampsMs.length > 0) {
    const earliest = Math.min(...timestampsMs);
    const ep = getIstParts(earliest);
    const earliestIdx = ep.year * 12 + ep.month;
    minMonthIndex = Math.max(maxMonthIndex - 17, Math.min(minMonthIndex, earliestIdx));
  }

  const buckets: TimeBucket[] = [];
  for (let idx = minMonthIndex; idx <= maxMonthIndex; idx++) {
    const y = Math.floor(idx / 12);
    const m = idx % 12;
    const startMs = istMidnightUtcMs(y, m, 1);
    const ny = Math.floor((idx + 1) / 12);
    const nm = (idx + 1) % 12;
    const endMs = istMidnightUtcMs(ny, nm, 1);
    const d = new Date(startMs + IST_OFFSET_MS);
    const shortLabel = d.toLocaleDateString('en-IN', { month: 'short', timeZone: 'UTC' });
    const fullLabel = d.toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    });
    buckets.push({
      key: `ym_${y}_${m}`,
      label: shortLabel,
      fullLabel,
      startMs,
      endMs,
    });
  }
  return buckets;
}

export function formatInrCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`;
  if (abs >= 100000) return `₹${(value / 100000).toFixed(1)}L`;
  if (abs >= 1000) return `₹${(value / 1000).toFixed(abs >= 10000 ? 0 : 1)}k`;
  return `₹${Math.round(value)}`;
}

export function formatInrExact(value: number, forceDecimals = false): string {
  const v = Number.isFinite(value) ? value : 0;
  const hasDecimals = forceDecimals || Math.abs(v % 1) > 0.001;
  return `₹${v.toLocaleString('en-IN', {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function calcDeltaPercent(current: number, previous: number | null): number | null {
  if (previous === null) return null;
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / Math.abs(previous)) * 100);
}
