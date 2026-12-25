'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  LineChart,
  ArrowUpRight,
  ArrowDownRight,
  LayoutGrid,
  ChevronRight,
} from 'lucide-react';
import {
  INCOME_CATEGORIES,
  INCOME_GROUP_LABELS,
  IncomeFilterGroup,
  getIncomeCategoryKey,
} from '@/lib/mlm/incomeCategories';
import {
  ANALYTICS_PERIOD_OPTIONS,
  AnalyticsPeriod,
  buildTimeBuckets,
  calcDeltaPercent,
  formatInrExact,
  getPeriodBounds,
} from '@/lib/analytics/timeRange';
import { CategoryDonutChart, TrendChart } from './IncomeCharts';

export interface MemberIncomeTx {
  type: string;
  amount: number;
  referenceId: string | null;
  remarks: string | null;
  createdAt: string; // ISO string
}

const GROUP_ORDER: IncomeFilterGroup[] = [
  'RECHARGE',
  'CORE',
  'REPURCHASE',
  'REWARDS_POOLS',
  'LIFESTYLE_FUNDS',
];

const GROUP_COLORS: Record<IncomeFilterGroup, { hex: string; short: string }> = {
  CORE: { hex: '#144732', short: 'Core MLM' },
  RECHARGE: { hex: '#0f766e', short: 'Recharge Comm.' },
  REPURCHASE: { hex: '#2563eb', short: 'Repurchase' },
  REWARDS_POOLS: { hex: '#b45309', short: 'Awards & Pools' },
  LIFESTYLE_FUNDS: { hex: '#6d28d9', short: 'Lifestyle Funds' },
};

export default function MemberIncomeAnalytics({
  transactions,
}: {
  transactions: MemberIncomeTx[];
}) {
  const [period, setPeriod] = useState<AnalyticsPeriod>('monthly');
  const [chartMode, setChartMode] = useState<'bar' | 'area'>('bar');
  const [viewMode, setViewMode] = useState<'both' | 'graph' | 'categories'>('categories');
  const [activeGroup, setActiveGroup] = useState<'ALL' | IncomeFilterGroup>('ALL');

  const computed = useMemo(() => {
    const positiveTxs = transactions
      .filter((t) => t.amount > 0)
      .map((t) => ({
        ...t,
        ts: new Date(t.createdAt).getTime(),
        catKey: getIncomeCategoryKey(t),
      }));

    const bounds = getPeriodBounds(period);
    const inPeriod = positiveTxs.filter((t) => t.ts >= bounds.startMs && t.ts < bounds.endMs);
    const inPrev =
      bounds.prevStartMs !== null && bounds.prevEndMs !== null
        ? positiveTxs.filter((t) => t.ts >= bounds.prevStartMs! && t.ts < bounds.prevEndMs!)
        : null;

    const totalPeriod = inPeriod.reduce((s, t) => s + t.amount, 0);
    const totalPrev = inPrev ? inPrev.reduce((s, t) => s + t.amount, 0) : null;
    const deltaPct = calcDeltaPercent(totalPeriod, totalPrev);

    const filteredForChart =
      activeGroup === 'ALL'
        ? inPeriod
        : inPeriod.filter((t) => {
            const cat = INCOME_CATEGORIES.find((c) => c.key === t.catKey);
            return cat?.group === activeGroup;
          });

    const buckets = buildTimeBuckets(
      period,
      positiveTxs.map((t) => t.ts)
    );

    const chartPoints = buckets.map((b) => {
      const slice = filteredForChart.filter((t) => t.ts >= b.startMs && t.ts < b.endMs);
      return {
        key: b.key,
        label: b.label,
        fullLabel: b.fullLabel,
        value: Math.round(slice.reduce((s, t) => s + t.amount, 0) * 100) / 100,
        count: slice.length,
      };
    });

    const categoryTotals: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    for (const c of INCOME_CATEGORIES) {
      categoryTotals[c.key] = 0;
      categoryCounts[c.key] = 0;
    }
    for (const t of inPeriod) {
      categoryTotals[t.catKey] = Math.round(((categoryTotals[t.catKey] || 0) + t.amount) * 100) / 100;
      categoryCounts[t.catKey] = (categoryCounts[t.catKey] || 0) + 1;
    }

    const groupSegments = GROUP_ORDER.map((g) => {
      const val = INCOME_CATEGORIES.filter((c) => c.group === g).reduce(
        (s, c) => s + (categoryTotals[c.key] || 0),
        0
      );
      return {
        key: g,
        label: GROUP_COLORS[g].short,
        hindi: INCOME_GROUP_LABELS[g].hindi,
        value: Math.round(val * 100) / 100,
        color: GROUP_COLORS[g].hex,
      };
    });

    const selfRecharge = categoryTotals.SELF_RECHARGE_COMMISSION || 0;
    const teamRecharge = categoryTotals.TEAM_RECHARGE_COMMISSION || 0;
    const activeStreams = INCOME_CATEGORIES.filter(
      (c) => c.key !== 'AUTOPOOL_ENTRY_DEDUCTION' && (categoryTotals[c.key] || 0) > 0
    ).length;

    const topCat = INCOME_CATEGORIES.filter((c) => c.key !== 'AUTOPOOL_ENTRY_DEDUCTION').reduce(
      (best, cur) =>
        (categoryTotals[cur.key] || 0) > (categoryTotals[best.key] || 0) ? cur : best,
      INCOME_CATEGORIES[0]
    );

    return {
      subtitle: bounds.subtitle,
      totalPeriod: Math.round(totalPeriod * 100) / 100,
      txCount: inPeriod.length,
      deltaPct,
      chartPoints,
      categoryTotals,
      categoryCounts,
      groupSegments,
      selfRecharge,
      teamRecharge,
      activeStreams,
      topCategory: (categoryTotals[topCat.key] || 0) > 0 ? topCat : null,
      topCategoryVal: categoryTotals[topCat.key] || 0,
    };
  }, [transactions, period, activeGroup]);

  return (
    <section className="space-y-4">
      {/* Toolbar: Title + Period Filter + View Toggle */}
      <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-[#0f3a29] tracking-tight">
            Income Analytics &amp; Breakdown
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {computed.subtitle} • कैटेगरी-वाइज इनकम, रिचार्ज कमीशन व ट्रेंड ग्राफ
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Period Segmented Control */}
          <div className="inline-flex p-1 rounded-xl bg-[#f3f0e8] border border-[#e4dfd3]">
            {ANALYTICS_PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  period === opt.id
                    ? 'bg-[#0f3a29] text-white shadow-xs'
                    : 'text-slate-600 hover:text-[#0f3a29]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {/* View Switcher */}
          <div className="inline-flex p-1 rounded-xl bg-[#f3f0e8] border border-[#e4dfd3]">
            <button
              type="button"
              onClick={() => setViewMode('categories')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'categories' ? 'bg-white text-[#0f3a29] shadow-xs' : 'text-slate-500'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Categories</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('graph')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer inline-flex items-center gap-1 ${
                viewMode === 'graph' ? 'bg-white text-[#0f3a29] shadow-xs' : 'text-slate-500'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Graph</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('both')}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                viewMode === 'both' ? 'bg-white text-[#0f3a29] shadow-xs' : 'text-slate-500'
              }`}
              title="Categories + Graph"
            >
              All
            </button>
          </div>
        </div>
      </div>

      {/* 4 Restrained KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Period Earnings
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0f3a29] mt-1 tabular-nums">
            {formatInrExact(computed.totalPeriod)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            {computed.deltaPct !== null ? (
              <span
                className={`inline-flex items-center font-semibold tabular-nums ${
                  computed.deltaPct >= 0 ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                {computed.deltaPct >= 0 ? (
                  <ArrowUpRight className="w-3.5 h-3.5" />
                ) : (
                  <ArrowDownRight className="w-3.5 h-3.5" />
                )}
                {Math.abs(computed.deltaPct)}%
              </span>
            ) : null}
            <span className="text-slate-500 tabular-nums">
              {computed.txCount} credit{computed.txCount === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Self Recharge Comm.
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#0f766e] mt-1 tabular-nums">
            {formatInrExact(computed.selfRecharge)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">
            मोबाइल व DTH सेल्फ
          </div>
        </div>

        <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Team Recharge (20 Lvl)
          </div>
          <div className="text-xl sm:text-2xl font-bold text-[#144732] mt-1 tabular-nums">
            {formatInrExact(computed.teamRecharge)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5">
            20-लेवल टीम कमीशन
          </div>
        </div>

        <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 shadow-xs">
          <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
            Top Stream
          </div>
          <div className="text-base sm:text-lg font-bold text-slate-900 mt-1 truncate">
            {computed.topCategory ? computed.topCategory.label : '—'}
          </div>
          <div className="text-[11px] text-slate-500 mt-1.5 tabular-nums">
            {computed.topCategory
              ? `${formatInrExact(computed.topCategoryVal)} • ${computed.activeStreams} active`
              : `${computed.activeStreams} active streams`}
          </div>
        </div>
      </div>

      {/* Graph Row */}
      {(viewMode === 'both' || viewMode === 'graph') && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Earnings Trend ({computed.subtitle})
                </h3>
                <div className="flex flex-wrap gap-1.5 mt-1.5">
                  <button
                    type="button"
                    onClick={() => setActiveGroup('ALL')}
                    className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer border ${
                      activeGroup === 'ALL'
                        ? 'bg-[#0f3a29] text-white border-[#0f3a29]'
                        : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    All
                  </button>
                  {GROUP_ORDER.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setActiveGroup(g)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold cursor-pointer border inline-flex items-center gap-1 ${
                        activeGroup === g
                          ? 'bg-slate-900 text-white border-slate-900'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: GROUP_COLORS[g].hex }}
                      />
                      {GROUP_COLORS[g].short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="inline-flex p-0.5 rounded-lg bg-[#f3f0e8] border border-[#e4dfd3] self-start">
                <button
                  type="button"
                  onClick={() => setChartMode('bar')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    chartMode === 'bar' ? 'bg-white text-[#0f3a29] shadow-xs' : 'text-slate-500'
                  }`}
                  title="Bar Chart"
                >
                  <BarChart3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('area')}
                  className={`p-1.5 rounded-md cursor-pointer ${
                    chartMode === 'area' ? 'bg-white text-[#0f3a29] shadow-xs' : 'text-slate-500'
                  }`}
                  title="Area Trend"
                >
                  <LineChart className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <TrendChart
              data={computed.chartPoints}
              mode={chartMode}
              color={activeGroup === 'ALL' ? '#144732' : GROUP_COLORS[activeGroup].hex}
              emptyLabel="No income credited in this period"
              unitLabel="credits"
            />
          </div>

          <div className="lg:col-span-4 bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Share by Category</h3>
              <Link
                href="/income/history"
                className="text-[11px] font-semibold text-[#144732] hover:underline inline-flex items-center gap-0.5"
              >
                Ledger <ChevronRight className="w-3 h-3" />
              </Link>
            </div>

            <CategoryDonutChart
              segments={computed.groupSegments}
              totalValue={computed.totalPeriod}
              centerLabel={period === 'all' ? 'All Time' : period}
            />
          </div>
        </div>
      )}

      {/* Categorized Income Breakdown */}
      {(viewMode === 'both' || viewMode === 'categories') && (
        <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <h3 className="text-sm sm:text-base font-bold text-slate-900">
                Category-Wise Income Breakdown ({computed.subtitle})
              </h3>
              <p className="text-xs text-slate-500">
                किसी भी कैटेगरी पर क्लिक करें और उसका पूरा दिनांक-वार लेजर देखें
              </p>
            </div>
            <Link
              href="/income/history"
              className="text-xs font-semibold text-[#144732] hover:underline"
            >
              Open Full History →
            </Link>
          </div>

          <div className="space-y-4">
            {GROUP_ORDER.map((groupKey) => {
              const items = INCOME_CATEGORIES.filter(
                (c) => c.group === groupKey && c.key !== 'AUTOPOOL_ENTRY_DEDUCTION'
              );
              const groupInfo = INCOME_GROUP_LABELS[groupKey];
              const groupTotal = items.reduce(
                (sum, item) => sum + (computed.categoryTotals[item.key] || 0),
                0
              );

              return (
                <div key={groupKey} className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: GROUP_COLORS[groupKey].hex }}
                      />
                      <span className="text-xs font-bold text-slate-800">{groupInfo.hindi}</span>
                      <span className="text-[11px] text-slate-400 hidden sm:inline">
                        {groupInfo.title}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#0f3a29] tabular-nums">
                      {formatInrExact(groupTotal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
                    {items.map((item) => {
                      const val = computed.categoryTotals[item.key] || 0;
                      const cnt = computed.categoryCounts[item.key] || 0;
                      return (
                        <Link
                          key={item.key}
                          href={`/income/history?type=${item.key}`}
                          className="p-3 rounded-xl bg-[#faf9f5] hover:bg-[#f0f5f2] border border-[#e8e3d5] hover:border-[#144732]/40 transition-colors flex flex-col justify-between group"
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span className="text-[10px] font-semibold text-slate-500 truncate">
                              {item.hindi}
                            </span>
                            {cnt > 0 && (
                              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 tabular-nums shrink-0">
                                {cnt}
                              </span>
                            )}
                          </div>
                          <div className="text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#0f3a29] mt-1 tabular-nums">
                            {formatInrExact(val)}
                          </div>
                          <div className="text-[10px] text-slate-500 truncate mt-0.5">
                            {item.label}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
