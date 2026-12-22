'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  LineChart,
  ArrowUpRight,
  ArrowDownRight,
  Users,
  ShoppingBag,
  Smartphone,
  Wallet,
  FileCheck,
  ArrowRight,
  Package,
  Building,
  Layers,
  GitFork,
  Award,
  Sliders,
  Image as ImageIcon,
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
  formatInrCompact,
  formatInrExact,
  getPeriodBounds,
} from '@/lib/analytics/timeRange';
import { CategoryDonutChart, TrendChart } from './IncomeCharts';

export interface AdminAnalyticsOrder {
  totalDp: number;
  totalPV: number;
  totalBV: number;
  orderStatus: string;
  paymentStatus: string;
  createdAt: string;
}

export interface AdminAnalyticsUser {
  createdAt: string;
  isActive: boolean;
}

export interface AdminAnalyticsRecharge {
  rechargeAmount: number;
  cashbackEarned: number;
  serviceType: string;
  status: string;
  createdAt: string;
}

export interface AdminAnalyticsIncomeTx {
  type: string;
  amount: number;
  referenceId: string | null;
  remarks: string | null;
  createdAt: string;
}

export interface AdminRecentOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerCode: string;
  totalDp: number;
  totalPV: number;
  totalBV: number;
  orderStatus: string;
  createdAt: string;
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

type AdminMetric = 'revenue' | 'recharge' | 'income' | 'members';

export default function AdminAnalyticsDashboard({
  totalDistributors,
  totalOrders,
  totalProducts,
  pendingKYCCount,
  pendingWithdrawalsCount,
  orders,
  users,
  recharges,
  incomeTransactions,
  recentOrders,
}: {
  totalDistributors: number;
  totalOrders: number;
  totalProducts: number;
  pendingKYCCount: number;
  pendingWithdrawalsCount: number;
  orders: AdminAnalyticsOrder[];
  users: AdminAnalyticsUser[];
  recharges: AdminAnalyticsRecharge[];
  incomeTransactions: AdminAnalyticsIncomeTx[];
  recentOrders: AdminRecentOrder[];
}) {
  const [period, setPeriod] = useState<AnalyticsPeriod>('monthly');
  const [metric, setMetric] = useState<AdminMetric>('revenue');
  const [chartMode, setChartMode] = useState<'bar' | 'area'>('bar');

  const computed = useMemo(() => {
    const bounds = getPeriodBounds(period);
    const inRange = (ts: number) => ts >= bounds.startMs && ts < bounds.endMs;
    const inPrev = (ts: number) =>
      bounds.prevStartMs !== null &&
      bounds.prevEndMs !== null &&
      ts >= bounds.prevStartMs &&
      ts < bounds.prevEndMs;

    const validOrders = orders
      .filter((o) => o.orderStatus !== 'CANCELLED')
      .map((o) => ({ ...o, ts: new Date(o.createdAt).getTime() }));
    const successRecharges = recharges
      .filter((r) => r.status === 'SUCCESS')
      .map((r) => ({ ...r, ts: new Date(r.createdAt).getTime() }));
    const usersWithTs = users.map((u) => ({ ...u, ts: new Date(u.createdAt).getTime() }));
    const posIncomes = incomeTransactions
      .filter((t) => t.amount > 0)
      .map((t) => ({
        ...t,
        ts: new Date(t.createdAt).getTime(),
        catKey: getIncomeCategoryKey(t),
      }));

    const pOrders = validOrders.filter((o) => inRange(o.ts));
    const prevOrders = bounds.prevStartMs !== null ? validOrders.filter((o) => inPrev(o.ts)) : null;

    const pRecharges = successRecharges.filter((r) => inRange(r.ts));
    const prevRecharges =
      bounds.prevStartMs !== null ? successRecharges.filter((r) => inPrev(r.ts)) : null;

    const pUsers = usersWithTs.filter((u) => inRange(u.ts));
    const prevUsers = bounds.prevStartMs !== null ? usersWithTs.filter((u) => inPrev(u.ts)) : null;

    const pIncomes = posIncomes.filter((t) => inRange(t.ts));
    const prevIncomes = bounds.prevStartMs !== null ? posIncomes.filter((t) => inPrev(t.ts)) : null;

    const revenue = pOrders.reduce((s, o) => s + (o.totalDp || 0), 0);
    const prevRevenue = prevOrders ? prevOrders.reduce((s, o) => s + (o.totalDp || 0), 0) : null;

    const rechargeVol = pRecharges.reduce((s, r) => s + (r.rechargeAmount || 0), 0);
    const prevRechargeVol = prevRecharges
      ? prevRecharges.reduce((s, r) => s + (r.rechargeAmount || 0), 0)
      : null;

    const incomeDist = pIncomes.reduce((s, t) => s + t.amount, 0);
    const prevIncomeDist = prevIncomes ? prevIncomes.reduce((s, t) => s + t.amount, 0) : null;

    const newMembers = pUsers.length;
    const prevMembers = prevUsers ? prevUsers.length : null;

    const allTimestamps = [
      ...validOrders.map((o) => o.ts),
      ...successRecharges.map((r) => r.ts),
      ...usersWithTs.map((u) => u.ts),
      ...posIncomes.map((t) => t.ts),
    ];

    const buckets = buildTimeBuckets(period, allTimestamps);

    const chartPoints = buckets.map((b) => {
      if (metric === 'revenue') {
        const s = validOrders.filter((o) => o.ts >= b.startMs && o.ts < b.endMs);
        return {
          key: b.key,
          label: b.label,
          fullLabel: b.fullLabel,
          value: Math.round(s.reduce((acc, o) => acc + (o.totalDp || 0), 0) * 100) / 100,
          count: s.length,
        };
      }
      if (metric === 'recharge') {
        const s = successRecharges.filter((r) => r.ts >= b.startMs && r.ts < b.endMs);
        return {
          key: b.key,
          label: b.label,
          fullLabel: b.fullLabel,
          value: Math.round(s.reduce((acc, r) => acc + (r.rechargeAmount || 0), 0) * 100) / 100,
          count: s.length,
        };
      }
      if (metric === 'income') {
        const s = posIncomes.filter((t) => t.ts >= b.startMs && t.ts < b.endMs);
        return {
          key: b.key,
          label: b.label,
          fullLabel: b.fullLabel,
          value: Math.round(s.reduce((acc, t) => acc + t.amount, 0) * 100) / 100,
          count: s.length,
        };
      }
      const s = usersWithTs.filter((u) => u.ts >= b.startMs && u.ts < b.endMs);
      return {
        key: b.key,
        label: b.label,
        fullLabel: b.fullLabel,
        value: s.length,
        count: s.filter((u) => u.isActive).length,
      };
    });

    const categoryTotals: Record<string, number> = {};
    const categoryCounts: Record<string, number> = {};
    for (const c of INCOME_CATEGORIES) {
      categoryTotals[c.key] = 0;
      categoryCounts[c.key] = 0;
    }
    for (const t of pIncomes) {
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

    return {
      subtitle: bounds.subtitle,
      revenue,
      revenueCount: pOrders.length,
      revenueDelta: calcDeltaPercent(revenue, prevRevenue),
      rechargeVol,
      rechargeCount: pRecharges.length,
      rechargeDelta: calcDeltaPercent(rechargeVol, prevRechargeVol),
      incomeDist,
      incomeCount: pIncomes.length,
      incomeDelta: calcDeltaPercent(incomeDist, prevIncomeDist),
      newMembers,
      activeNewMembers: pUsers.filter((u) => u.isActive).length,
      membersDelta: calcDeltaPercent(newMembers, prevMembers),
      chartPoints,
      categoryTotals,
      categoryCounts,
      groupSegments,
    };
  }, [orders, users, recharges, incomeTransactions, period, metric]);

  const metricMeta: Record<AdminMetric, { label: string; color: string; unit: string }> = {
    revenue: { label: 'Orders Revenue', color: '#144732', unit: 'orders' },
    recharge: { label: 'Recharge Volume', color: '#0f766e', unit: 'recharges' },
    income: { label: 'Income Distributed', color: '#b45309', unit: 'credits' },
    members: { label: 'New Members', color: '#2563eb', unit: 'active' },
  };

  const renderDelta = (delta: number | null) => {
    if (delta === null) return null;
    return (
      <span
        className={`inline-flex items-center font-semibold tabular-nums ${
          delta >= 0 ? 'text-emerald-700' : 'text-rose-600'
        }`}
      >
        {delta >= 0 ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
        {Math.abs(delta)}%
      </span>
    );
  };

  const desks = [
    { href: '/admin/members', title: 'Members Directory', desc: 'Team, binary PV & wallet status', icon: Users },
    { href: '/admin/orders', title: 'Orders & Dispatch', desc: `${totalOrders} total • Tracking & AWB`, icon: ShoppingBag },
    { href: '/admin/inventory', title: 'Inventory & Products', desc: `${totalProducts} products • DP, PV & stock`, icon: Package },
    { href: '/admin/kyc', title: 'KYC Verification', desc: `${pendingKYCCount} pending approvals`, icon: FileCheck },
    { href: '/admin/withdrawals', title: 'Payout Settlements', desc: `${pendingWithdrawalsCount} pending payouts`, icon: Building },
    { href: '/admin/autopool', title: '2×2 AutoPool Matrix', desc: 'Entries, tree & pool distribution', icon: Layers },
    { href: '/admin/genealogy', title: 'Binary Genealogy', desc: 'Left & right PV network view', icon: GitFork },
    { href: '/admin/rewards', title: 'Rank & Rewards', desc: '15 ranks & lifestyle funds', icon: Award },
    { href: '/admin/gallery', title: 'Company Gallery', desc: 'Events, seminars & awards photos', icon: ImageIcon },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header + Period Filter */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-[#e4dfd3]">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-[#a67628]">
            Operations Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0f3a29] tracking-tight mt-0.5">
            Admin Dashboard
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {computed.subtitle} • {totalDistributors.toLocaleString('en-IN')} registered members • Live database analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex p-1 rounded-xl bg-[#ede9df] border border-[#e0dacb]">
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

          <Link
            href="/admin/settings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0f3a29] hover:bg-[#144732] text-[#fef08a] text-xs font-semibold transition-colors shadow-xs"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Settings</span>
          </Link>
        </div>
      </div>

      {/* Period KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => setMetric('revenue')}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer ${
            metric === 'revenue'
              ? 'border-[#144732] ring-1 ring-[#144732] shadow-sm'
              : 'border-[#e4dfd3] hover:border-slate-300 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Orders Revenue</span>
            <ShoppingBag className="w-4 h-4 text-[#144732]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatInrExact(computed.revenue)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            {renderDelta(computed.revenueDelta)}
            <span className="text-slate-500 tabular-nums">{computed.revenueCount} orders</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMetric('recharge')}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer ${
            metric === 'recharge'
              ? 'border-[#0f766e] ring-1 ring-[#0f766e] shadow-sm'
              : 'border-[#e4dfd3] hover:border-slate-300 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Recharge Volume</span>
            <Smartphone className="w-4 h-4 text-[#0f766e]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatInrExact(computed.rechargeVol)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            {renderDelta(computed.rechargeDelta)}
            <span className="text-slate-500 tabular-nums">{computed.rechargeCount} success</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMetric('income')}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer ${
            metric === 'income'
              ? 'border-[#b45309] ring-1 ring-[#b45309] shadow-sm'
              : 'border-[#e4dfd3] hover:border-slate-300 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>Income Distributed</span>
            <Wallet className="w-4 h-4 text-[#b45309]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {formatInrExact(computed.incomeDist)}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            {renderDelta(computed.incomeDelta)}
            <span className="text-slate-500 tabular-nums">{computed.incomeCount} payouts</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setMetric('members')}
          className={`text-left bg-white rounded-2xl p-4 sm:p-5 border transition-all cursor-pointer ${
            metric === 'members'
              ? 'border-[#2563eb] ring-1 ring-[#2563eb] shadow-sm'
              : 'border-[#e4dfd3] hover:border-slate-300 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <span>New Members</span>
            <Users className="w-4 h-4 text-[#2563eb]" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {computed.newMembers.toLocaleString('en-IN')}
          </div>
          <div className="mt-1.5 flex items-center gap-1.5 text-[11px]">
            {renderDelta(computed.membersDelta)}
            <span className="text-slate-500 tabular-nums">
              {computed.activeNewMembers} active • {totalDistributors} total
            </span>
          </div>
        </button>
      </div>

      {/* Pending Action Queues Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <Link
          href="/admin/kyc"
          className="bg-white border border-[#e4dfd3] hover:border-[#b45309] rounded-2xl px-5 py-3.5 flex items-center justify-between transition-colors shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#b45309] flex items-center justify-center">
              <FileCheck className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Pending KYC Queue</div>
              <div className="text-[11px] text-slate-500">PAN &amp; bank verification awaiting review</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-[#b45309] tabular-nums">{pendingKYCCount}</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </div>
        </Link>

        <Link
          href="/admin/withdrawals"
          className="bg-white border border-[#e4dfd3] hover:border-[#144732] rounded-2xl px-5 py-3.5 flex items-center justify-between transition-colors shadow-xs"
        >
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#144732] flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">Pending Withdrawals</div>
              <div className="text-[11px] text-slate-500">Member bank transfer requests awaiting settlement</div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xl font-bold text-[#144732] tabular-nums">{pendingWithdrawalsCount}</span>
            <ArrowRight className="w-4 h-4 text-slate-400" />
          </div>
        </Link>
      </div>

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-8 bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm sm:text-base font-bold text-slate-900">
                {metricMeta[metric].label} — {computed.subtitle}
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Click any KPI card above to switch metric series
              </p>
            </div>
            <div className="inline-flex p-0.5 rounded-lg bg-[#f3f0e8] border border-[#e4dfd3]">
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
                title="Area Chart"
              >
                <LineChart className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <TrendChart
            data={computed.chartPoints}
            mode={chartMode}
            color={metricMeta[metric].color}
            valueFormatter={
              metric === 'members'
                ? (v) => `${Math.round(v)} member${Math.round(v) === 1 ? '' : 's'}`
                : formatInrExact
            }
            axisFormatter={metric === 'members' ? (v) => `${Math.round(v)}` : formatInrCompact}
            emptyLabel="No activity recorded in this period"
            unitLabel={metricMeta[metric].unit}
          />
        </div>

        <div className="lg:col-span-4 bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Income Mix
            </h2>
            <span className="text-[11px] font-semibold text-slate-400">{computed.subtitle}</span>
          </div>
          <CategoryDonutChart
            segments={computed.groupSegments}
            totalValue={computed.incomeDist}
            centerLabel="Distributed"
          />
        </div>
      </div>

      {/* Category-Wise Distributed Income Breakdown */}
      <div className="bg-white border border-[#e4dfd3] rounded-2xl p-4 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">
              Category-Wise Income Distributed ({computed.subtitle})
            </h2>
            <p className="text-xs text-slate-500">
              Platform-wide member payout distribution across every income category
            </p>
          </div>
          <span className="text-xs font-bold text-[#0f3a29] bg-[#f3f0e8] px-3 py-1 rounded-lg tabular-nums">
            Total: {formatInrExact(computed.incomeDist)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-2.5">
          {INCOME_CATEGORIES.filter((c) => c.key !== 'AUTOPOOL_ENTRY_DEDUCTION').map((item) => {
            const val = computed.categoryTotals[item.key] || 0;
            const cnt = computed.categoryCounts[item.key] || 0;
            return (
              <div
                key={item.key}
                className="p-3 rounded-xl bg-[#faf9f5] border border-[#e8e3d5] space-y-1"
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
                <div className="text-sm sm:text-base font-bold text-slate-900 tabular-nums">
                  {formatInrExact(val)}
                </div>
                <div className="text-[10px] text-slate-500 truncate">{item.label}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Management Modules Grid */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">Management Desks</h2>
          <Link
            href="/admin/settings?tab=recharge"
            className="text-xs font-semibold text-[#144732] hover:underline"
          >
            Recharge &amp; KwikAPI →
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {desks.map((d) => {
            const Icon = d.icon;
            return (
              <Link
                key={d.href}
                href={d.href}
                className="bg-white border border-[#e4dfd3] hover:border-[#144732]/60 rounded-2xl p-4 flex items-center justify-between gap-3 transition-all group shadow-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#f3f0e8] group-hover:bg-[#0f3a29] text-[#0f3a29] group-hover:text-[#fef08a] flex items-center justify-center shrink-0 transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{d.title}</div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">{d.desc}</div>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-300 group-hover:text-[#0f3a29] group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white border border-[#e4dfd3] rounded-2xl p-5 sm:p-6 shadow-xs">
        <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-slate-900">Recent Orders</h2>
            <p className="text-[11px] text-slate-500">Latest fulfillment activity</p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-semibold text-[#144732] hover:underline"
          >
            View all orders →
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] text-left text-xs">
            <thead>
              <tr className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-200">
                <th className="py-2.5 px-3">Order</th>
                <th className="py-2.5 px-3">Customer</th>
                <th className="py-2.5 px-3 text-right">Amount</th>
                <th className="py-2.5 px-3">PV / BV</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((ord) => (
                <tr key={ord.id} className="hover:bg-[#faf9f5]">
                  <td className="py-3 px-3 font-mono font-bold text-[#0f3a29]">{ord.orderNumber}</td>
                  <td className="py-3 px-3">
                    <span className="font-semibold text-slate-800">{ord.customerName}</span>
                    <span className="text-[11px] text-slate-400 ml-1.5 font-mono">
                      ({ord.customerCode})
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right font-bold text-slate-900 tabular-nums">
                    {formatInrExact(ord.totalDp)}
                  </td>
                  <td className="py-3 px-3 font-medium text-[#a67628] tabular-nums">
                    {ord.totalPV} PV{ord.totalBV > 0 ? ` · ${ord.totalBV} BV` : ''}
                  </td>
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        ord.orderStatus === 'DELIVERED'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : ord.orderStatus === 'CANCELLED'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}
                    >
                      {ord.orderStatus}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right text-slate-500 whitespace-nowrap tabular-nums">
                    {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
