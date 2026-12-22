'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import MemberNavbar from '@/components/MemberNavbar';
import {
  TrendingUp,
  ArrowLeft,
  ChevronRight,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  INCOME_CATEGORIES,
  INCOME_GROUP_LABELS,
  IncomeFilterGroup,
  classifyIncomeTransaction,
} from '@/lib/mlm/incomeCategories';

interface Transaction {
  id: string;
  type: string;
  categoryKey?: string;
  amount: number;
  closingBalance: number;
  remarks: string;
  referenceId: string | null;
  counterpartyUserCode: string | null;
  counterpartyName: string | null;
  createdAt: string;
}

const GROUP_ORDER: IncomeFilterGroup[] = [
  'RECHARGE',
  'CORE',
  'REPURCHASE',
  'REWARDS_POOLS',
  'LIFESTYLE_FUNDS',
];

export default function IncomeHistoryPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [categoryBreakdown, setCategoryBreakdown] = useState<Record<string, number>>({});
  const [categoryCounts, setCategoryCounts] = useState<Record<string, number>>({});
  const [totalIncome, setTotalIncome] = useState(0);

  // Filters
  const [selectedType, setSelectedType] = useState<string>(() => {
    if (typeof window !== 'undefined') {
      return new URLSearchParams(window.location.search).get('type') || 'ALL';
    }
    return 'ALL';
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [initializedFromUrl, setInitializedFromUrl] = useState(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const urlType = new URLSearchParams(window.location.search).get('type');
      if (urlType) {
        setSelectedType(urlType);
      }
    }
    setInitializedFromUrl(true);
  }, []);

  const fetchIncomeData = async (type = 'ALL') => {
    setLoading(true);
    setError('');
    try {
      const url = type !== 'ALL' ? `/api/income/history?type=${encodeURIComponent(type)}` : '/api/income/history';
      const res = await fetch(url, { cache: 'no-store' });
      if (res.status === 401) {
        window.location.href = '/login';
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load income history');
      setTransactions(data.transactions || []);
      setCategoryBreakdown(data.categoryBreakdown || {});
      setCategoryCounts(data.categoryCounts || {});
      setTotalIncome(data.totalIncome || 0);
    } catch (err: any) {
      setError(err.message || 'Error loading income history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initializedFromUrl) return;
    fetchIncomeData(selectedType);
  }, [selectedType, initializedFromUrl]);

  const filteredTransactions = transactions.filter((tx) => {
    const meta = classifyIncomeTransaction(tx);
    const q = searchTerm.toLowerCase();
    return (
      !q ||
      tx.remarks.toLowerCase().includes(q) ||
      meta.label.toLowerCase().includes(q) ||
      meta.hindi.includes(searchTerm) ||
      Boolean(tx.referenceId && tx.referenceId.toLowerCase().includes(q))
    );
  });

  const formatAmount = (val: number) =>
    Number(val || 0).toLocaleString('en-IN', {
      minimumFractionDigits: Math.abs(val) % 1 !== 0 ? 2 : 0,
      maximumFractionDigits: 2,
    });

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <MemberNavbar />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Link href="/dashboard" className="hover:text-[#144732] flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <Link href="/payout" className="hover:text-[#144732]">
            My Income
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-[#144732] font-bold">Income History & Details</span>
        </div>

        {/* Hero Header */}
        <div className="bg-gradient-to-r from-[#0b2b1e] via-[#144732] to-[#0b2b1e] text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-[#d4a359]/30 relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#fef08a] text-xs font-bold uppercase tracking-wider mb-2 border border-white/10">
                <TrendingUp className="w-3.5 h-3.5" />
                Category-Wise Earnings Ledger
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                Income Details & History (कैटेगरी-वाइज इनकम हिस्ट्री)
              </h1>
              <p className="text-sm text-slate-300 mt-1 max-w-2xl">
                Self Recharge Commission, 20-Level Team Recharge Commission सहित सभी प्रकार की इनकम का कैटेगरी-वाइज विवरण एवं संपूर्ण लेजर।
              </p>
            </div>

            <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
              <div className="text-xs text-slate-300">Total All-Time Income Earned</div>
              <div className="text-3xl font-black text-[#fef08a]">
                ₹{formatAmount(totalIncome)}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <Link
                  href="/autopool"
                  className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20"
                >
                  AutoPool Status →
                </Link>
                <Link
                  href="/payout"
                  className="px-3 py-1.5 rounded-lg bg-[#d4a359] text-[#0b2b1e] text-xs font-black hover:bg-[#c39248]"
                >
                  Request Payout →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* Category-Wise Complete Income Breakdown Grid */}
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm sm:text-base font-black text-[#144732]">
              कैटेगरी-वाइज इनकम सारांश (All Income Categories)
            </h2>
            {selectedType !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedType('ALL')}
                className="text-xs font-bold px-3 py-1 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-800 cursor-pointer"
              >
                Clear Filter (सभी देखें) ✕
              </button>
            )}
          </div>

          <div className="space-y-4">
            {GROUP_ORDER.map((groupKey) => {
              const items = INCOME_CATEGORIES.filter((c) => c.group === groupKey);
              const groupInfo = INCOME_GROUP_LABELS[groupKey];
              const groupTotal = items.reduce((sum, item) => sum + (categoryBreakdown[item.key] || 0), 0);

              return (
                <div
                  key={groupKey}
                  className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2">
                    <div>
                      <span className="text-xs font-black text-[#144732]">{groupInfo.hindi}</span>
                      <span className="text-[11px] font-semibold text-slate-400 ml-2">
                        {groupInfo.title}
                      </span>
                    </div>
                    <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200 font-mono">
                      ₹{formatAmount(groupTotal)}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
                    {items.map((item) => {
                      const amount = categoryBreakdown[item.key] || 0;
                      const count = categoryCounts[item.key] || 0;
                      const isSelected = selectedType === item.key;

                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => setSelectedType(isSelected ? 'ALL' : item.key)}
                          className={`text-left p-3 rounded-xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#144732] text-white border-[#144732] shadow-md ring-2 ring-[#144732]/20'
                              : 'bg-slate-50/70 text-slate-800 border-slate-200/80 hover:border-[#144732]/50 hover:bg-white'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <span
                              className={`text-[10px] font-bold truncate ${
                                isSelected ? 'text-[#fef08a]' : 'text-slate-500'
                              }`}
                            >
                              {item.hindi}
                            </span>
                            {count > 0 && (
                              <span
                                className={`text-[9px] font-black px-1.5 py-0.5 rounded-full shrink-0 ${
                                  isSelected
                                    ? 'bg-white/20 text-white'
                                    : 'bg-emerald-100 text-emerald-800'
                                }`}
                              >
                                {count}
                              </span>
                            )}
                          </div>
                          <div className="text-sm sm:text-base font-black mt-1 font-mono">
                            ₹{formatAmount(amount)}
                          </div>
                          <div
                            className={`text-[10px] truncate mt-0.5 ${
                              isSelected ? 'text-slate-200' : 'text-slate-500'
                            }`}
                          >
                            {item.label}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Filter and Search Bar */}
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
          {/* Search Box */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by remarks, reference ID, or income name..."
              className="w-full pl-10 pr-4 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#144732]/20 focus:border-[#144732] font-medium"
            />
          </div>

          {/* Income Type Dropdown Filter */}
          <div className="flex items-center gap-2">
            <label className="text-xs font-bold text-slate-500 shrink-0">Filter Income:</label>
            <select
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="bg-slate-50 border border-slate-200 text-xs font-bold rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#144732]/20"
            >
              <option value="ALL">All Incomes (समस्त इनकम)</option>
              <optgroup label="Recharge Commission (रिचार्ज कमीशन)">
                <option value="SELF_RECHARGE_COMMISSION">Self Recharge Commission (सेल्फ रिचार्ज कमीशन)</option>
                <option value="TEAM_RECHARGE_COMMISSION">Team Recharge Commission (20-लेवल टीम)</option>
                <option value="ALL_RECHARGE">All Recharge Income (मोबाइल + DTH सभी)</option>
                <option value="MOBILE_RECHARGE_CASHBACK">Mobile Recharge Commission (मोबाइल)</option>
                <option value="DTH_RECHARGE_CASHBACK">DTH Recharge Commission (डीटीएच)</option>
              </optgroup>
              <optgroup label="Core Income (मुख्य इनकम)">
                <option value="DIRECT_REFERRAL">Direct Referral Bonus (10% PV)</option>
                <option value="BINARY_MATCHING">Binary Matching (10% मैचिंग)</option>
                <option value="SPONSOR_ROYALTY">Sponsor Royalty (10%)</option>
                <option value="RETAIL_PROFIT">Retail Profit (रिटेल प्रॉफिट)</option>
              </optgroup>
              <optgroup label="Repurchase Income (रीपरचेस इनकम)">
                <option value="SELF_REPURCHASE">Self Repurchase Cashback (10% सेल्फ)</option>
                <option value="TEAM_REPURCHASE">Team Repurchase Matching (10% टीम)</option>
                <option value="REPURCHASE_TEAM">All Repurchase Bonus (सेल्फ + टीम)</option>
              </optgroup>
              <optgroup label="Awards, AutoPool & CTO Pools">
                <option value="AWARD_REWARD">Awards & Rewards (रैंक रिवार्ड्स)</option>
                <option value="AUTOPOOL_INCOME">Universal AutoPool (2x2 पूल)</option>
                <option value="AUTOPOOL_ENTRY_DEDUCTION">AutoPool Entry Deduction (1st इनकम)</option>
                <option value="LEADERSHIP_CTO">Leadership Pool (5% CTO)</option>
                <option value="COMPANY_CTO">Company Turnover (5% CTO)</option>
              </optgroup>
              <optgroup label="Lifestyle Royalty Funds (2% CTO)">
                <option value="LIFESTYLE_FUNDS">All Lifestyle Funds (चारों फंड्स)</option>
                <option value="MOBILE_FUND">Mobile Fund (2% CTO)</option>
                <option value="BIKE_FUND">Bike Fund (2% CTO)</option>
                <option value="CAR_FUND">Car Fund (2% CTO)</option>
                <option value="HOUSE_FUND">House Fund (2% CTO)</option>
              </optgroup>
            </select>
          </div>
        </div>

        {/* Detailed Transactions Statement Table */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <RefreshCw className="w-8 h-8 text-[#144732] animate-spin mx-auto mb-3" />
              <div className="text-xs font-bold text-slate-500">Loading Income History...</div>
            </div>
          ) : error ? (
            <div className="p-12 text-center text-rose-600 font-bold text-xs">{error}</div>
          ) : filteredTransactions.length === 0 ? (
            <div className="p-12 text-center">
              <div className="w-14 h-14 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                <TrendingUp className="w-7 h-7" />
              </div>
              <h3 className="text-sm font-black text-slate-800">No Income Transactions Yet</h3>
              <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                {selectedType === 'ALL'
                  ? 'जैसे ही आपकी आईडी या टीम एक्टिव होगी, आय स्वतः यहाँ क्रेडिट होगी।'
                  : 'इस इनकम कैटेगरी में अभी तक कोई लेन-देन दर्ज नहीं हुआ है।'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3.5 px-4">#</th>
                    <th className="py-3.5 px-4">Date & Time</th>
                    <th className="py-3.5 px-4">Income Category (प्रकार)</th>
                    <th className="py-3.5 px-4">Remarks / Description</th>
                    <th className="py-3.5 px-4 text-right">Amount Credited</th>
                    <th className="py-3.5 px-4 text-right">Wallet Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTransactions.map((tx, idx) => {
                    const meta = classifyIncomeTransaction(tx);

                    return (
                      <tr key={tx.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-400">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                          })}{' '}
                          <span className="text-[10px] text-slate-400">
                            {new Date(tx.createdAt).toLocaleTimeString('en-IN', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${meta.color}`}
                          >
                            {meta.label}
                          </span>
                          {meta.hindi && (
                            <div className="text-[10px] text-slate-500 mt-0.5">{meta.hindi}</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-slate-700 font-medium">
                          <div>{tx.remarks}</div>
                          {tx.referenceId && (
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                              Ref: {tx.referenceId}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-black text-emerald-600 text-sm whitespace-nowrap font-mono">
                          +₹{formatAmount(tx.amount)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-600 whitespace-nowrap">
                          ₹{formatAmount(tx.closingBalance)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
