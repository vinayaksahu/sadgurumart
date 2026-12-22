'use client';

import React, { useState } from 'react';
import {
  DEFAULT_RECHARGE_COMMISSION_CONFIG,
  OPERATOR_SWITCH_OPTIONS,
  RechargeCategory,
  RechargeCommissionConfig,
  RechargeOperatorRule,
  calculateRechargeIncomeSplit,
  normalizeRechargeConfig,
} from '@/lib/rechargeConfig';
import { Smartphone, Tv, RefreshCw, ArrowLeftRight, AlertTriangle, Wallet, Loader2 } from 'lucide-react';

interface Props {
  value: unknown;
  onChange: (nextConfig: RechargeCommissionConfig) => void;
}

export default function RechargeCommissionTab({ value, onChange }: Props) {
  const [previewAmountInput, setPreviewAmountInput] = useState('100');
  const previewAmount = Math.max(0, parseFloat(previewAmountInput) || 0);
  const config = normalizeRechargeConfig(value);

  const [kwikBalance, setKwikBalance] = useState<{
    ok: boolean;
    balance?: number;
    planCredit?: number;
    rateLimit?: { limit?: number; used?: number; remaining?: number };
    fetchedAt?: string;
    message?: string;
    error?: string;
  } | null>(null);
  const [loadingBalance, setLoadingBalance] = useState(false);

  const handleCheckKwikBalance = async (forceRefresh = true) => {
    setLoadingBalance(true);
    try {
      const res = await fetch(`/api/admin/kwikapi-balance${forceRefresh ? '?refresh=true' : ''}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      setKwikBalance(data);
    } catch {
      setKwikBalance({ ok: false, message: 'बैलेंस चेक करने में त्रुटि हुई।' });
    } finally {
      setLoadingBalance(false);
    }
  };

  const mobileOperators = config.operators.filter((o) => o.category === 'MOBILE_PREPAID');
  const dthOperators = config.operators.filter((o) => o.category === 'DTH');

  const activeIdSet = new Set(Object.values(config.activeOpids));

  const updateOperatorField = (
    billerId: string,
    field: keyof Pick<
      RechargeOperatorRule,
      'commissionPercent' | 'selfPercent' | 'teamPercent' | 'companyPercent'
    >,
    rawVal: string
  ) => {
    const parsed = parseFloat(rawVal);
    const cleanVal = Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;

    const nextOperators = config.operators.map((op) => {
      if (op.billerId !== billerId) return op;
      return { ...op, [field]: cleanVal };
    });

    onChange({
      ...config,
      operators: nextOperators,
    });
  };

  const handleSwitchOperator = (group: string, billerId: string) => {
    onChange({
      ...config,
      activeOpids: {
        ...config.activeOpids,
        [group]: billerId,
      },
    });
  };

  const handleResetDefaults = () => {
    onChange(DEFAULT_RECHARGE_COMMISSION_CONFIG);
  };

  const renderTable = (
    title: string,
    subtitle: string,
    category: RechargeCategory,
    rows: RechargeOperatorRule[],
    icon: React.ReactNode
  ) => (
    <div className="bg-white rounded-3xl border border-[#e8e3d5] shadow-sm overflow-hidden">
      <div className="px-6 py-4 bg-[#faf8f4] border-b border-[#e8e3d5] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {icon}
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#144732]">{title}</h3>
            <p className="text-[11px] text-slate-500">{subtitle}</p>
          </div>
        </div>
        <span className="text-[11px] font-bold px-3 py-1 rounded-full bg-[#eaf5ed] text-[#144732] self-start sm:self-auto">
          {rows.length} ऑपरेटर्स
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[820px] text-left text-xs">
          <thead>
            <tr className="bg-slate-50 text-slate-600 uppercase text-[10px] tracking-wider border-b border-slate-200">
              <th className="py-3 px-4">Biller ID</th>
              <th className="py-3 px-4">ऑपरेटर (Operator)</th>
              <th className="py-3 px-3">कमीशन %</th>
              <th className="py-3 px-3">Self Cashback %</th>
              <th className="py-3 px-3">20-Level Team %</th>
              <th className="py-3 px-3">SGM Mart (Co.) %</th>
              <th className="py-3 px-4">₹{previewAmount} रिचार्ज पर बंटवारा</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((op) => {
              const totalSplit = Math.round((op.selfPercent + op.teamPercent + op.companyPercent) * 100) / 100;
              const isValidSplit = Math.abs(totalSplit - 100) < 0.01;
              const splitPreview = calculateRechargeIncomeSplit(previewAmount, op);
              const perLevelPct = Math.round((op.teamPercent / 20) * 1000) / 1000;
              const isActive = activeIdSet.has(op.billerId);

              return (
                <tr key={`${category}-${op.billerId}`} className={isActive ? 'bg-emerald-50/40' : 'hover:bg-slate-50/60'}>
                  <td className="py-2.5 px-4 font-mono font-bold text-slate-700">{op.billerId}</td>
                  <td className="py-2.5 px-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900">{op.name}</span>
                      {isActive && (
                        <span className="px-2 py-0.5 rounded-full text-[9px] font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                          Active Route
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={op.commissionPercent}
                      onChange={(e) => updateOperatorField(op.billerId, 'commissionPercent', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-slate-300 focus:border-[#144732] focus:outline-none font-bold text-slate-900 bg-white"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={op.selfPercent}
                      onChange={(e) => updateOperatorField(op.billerId, 'selfPercent', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-emerald-300 focus:border-[#144732] focus:outline-none font-bold text-emerald-900 bg-white"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        step="0.5"
                        min="0"
                        max="100"
                        value={op.teamPercent}
                        onChange={(e) => updateOperatorField(op.billerId, 'teamPercent', e.target.value)}
                        className="w-20 px-2.5 py-1.5 rounded-lg border border-indigo-300 focus:border-[#144732] focus:outline-none font-bold text-indigo-900 bg-white"
                      />
                      <span className="text-[10px] text-slate-500 whitespace-nowrap">({perLevelPct}%/lvl)</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <input
                      type="number"
                      step="0.5"
                      min="0"
                      max="100"
                      value={op.companyPercent}
                      onChange={(e) => updateOperatorField(op.billerId, 'companyPercent', e.target.value)}
                      className="w-20 px-2.5 py-1.5 rounded-lg border border-amber-300 focus:border-[#144732] focus:outline-none font-bold text-amber-900 bg-white"
                    />
                  </td>
                  <td className="py-2.5 px-4">
                    {!isValidSplit ? (
                      <div className="inline-flex items-center gap-1 text-[11px] font-bold text-red-600">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>कुल {totalSplit}% (100% होना चाहिए)</span>
                      </div>
                    ) : (
                      <div className="text-[11px] text-slate-700 space-y-0.5 whitespace-nowrap">
                        <div>
                          <span className="font-bold text-emerald-700">Self: ₹{splitPreview.selfCashback.toFixed(2)}</span>
                          {' • '}
                          <span className="font-bold text-indigo-700">Team: ₹{splitPreview.teamPool.toFixed(2)}</span>
                          {' • '}
                          <span className="font-bold text-amber-700">Co: ₹{splitPreview.companyCommission.toFixed(2)}</span>
                        </div>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-8">
      {/* KwikAPI Live Wallet Balance Card */}
      <div className="bg-white rounded-3xl border border-[#e8e3d5] p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#144732] to-[#0b2b1e] text-[#fef08a] flex items-center justify-center shrink-0 shadow-sm">
            <Wallet className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm sm:text-base font-black text-[#144732]">
                KwikAPI लाइव रिचार्ज वॉलेट बैलेंस
              </h3>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                Max 48 checks/day
              </span>
            </div>
            {kwikBalance?.ok ? (
              <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                <span className="font-black text-lg text-[#144732]">
                  ₹{Number(kwikBalance.balance ?? 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
                {kwikBalance.planCredit !== undefined && (
                  <span className="font-bold text-slate-700">
                    Plan Credits: <span className="text-[#92580a]">{kwikBalance.planCredit}</span>
                  </span>
                )}
                {kwikBalance.rateLimit?.remaining !== undefined && (
                  <span className="text-slate-500 font-semibold">
                    Checks Left Today: {kwikBalance.rateLimit.remaining}/{kwikBalance.rateLimit.limit ?? 48}
                  </span>
                )}
              </div>
            ) : kwikBalance && !kwikBalance.ok ? (
              <p className="text-xs font-bold text-red-600 mt-1">
                {kwikBalance.message || kwikBalance.error || 'बैलेंस लोड नहीं हो सका।'}
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">
                KwikAPI का लाइव रिचार्ज बैलेंस और Plan Credits देखने के लिए बटन पर क्लिक करें।
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => handleCheckKwikBalance(true)}
          disabled={loadingBalance}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#144732] hover:bg-[#0f3626] disabled:opacity-60 text-white text-xs font-black cursor-pointer transition-colors shrink-0 shadow-xs"
        >
          {loadingBalance ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <RefreshCw className="w-4 h-4" />
          )}
          <span>{loadingBalance ? 'चेक हो रहा है...' : 'बैलेंस चेक / रिफ्रेश करें'}</span>
        </button>
      </div>

      {/* Cashback Wallet Monthly Recharge Policy Card */}
      <div className="bg-white rounded-2xl border border-[#e4dfd3] p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-[#0f3a29] tracking-tight">
              Cashback Wallet रिचार्ज उपयोग नियम (Monthly Policy)
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              नियंत्रित करें कि रिचार्ज में Cashback Wallet कब, कितना %, और महीने में कितनी बार उपयोग हो सकता है। (स्टोर रीपरचेस इससे प्रभावित नहीं होता)
            </p>
          </div>
          <label className="inline-flex items-center gap-2.5 cursor-pointer select-none shrink-0">
            <span className="text-xs font-semibold text-slate-700">
              {config.cashbackPolicy.enabled ? 'रिचार्ज पर चालू (ON)' : 'रिचार्ज पर बंद (OFF)'}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={config.cashbackPolicy.enabled}
              onClick={() =>
                onChange({
                  ...config,
                  cashbackPolicy: {
                    ...config.cashbackPolicy,
                    enabled: !config.cashbackPolicy.enabled,
                  },
                })
              }
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer ${
                config.cashbackPolicy.enabled ? 'bg-[#144732]' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                  config.cashbackPolicy.enabled ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              अधिकतम Cashback उपयोग (%)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              value={config.cashbackPolicy.maxPercent}
              onChange={(e) => {
                const val = Math.min(100, Math.max(0, parseFloat(e.target.value) || 0));
                onChange({
                  ...config,
                  cashbackPolicy: { ...config.cashbackPolicy, maxPercent: val },
                });
              }}
              disabled={!config.cashbackPolicy.enabled}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#144732] focus:outline-none text-sm font-bold text-slate-900 bg-[#faf8f4] disabled:opacity-50 tabular-nums"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              प्रति माह अधिकतम बार (0 = असीमित, 1 = महीने में 1 बार)
            </label>
            <input
              type="number"
              min="0"
              step="1"
              value={config.cashbackPolicy.monthlyUsageLimit}
              onChange={(e) => {
                const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                onChange({
                  ...config,
                  cashbackPolicy: { ...config.cashbackPolicy, monthlyUsageLimit: val },
                });
              }}
              disabled={!config.cashbackPolicy.enabled}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:border-[#144732] focus:outline-none text-sm font-bold text-slate-900 bg-[#faf8f4] disabled:opacity-50 tabular-nums"
            />
          </div>

          <div className="px-3.5 py-2.5 rounded-xl bg-[#f6f4ee] border border-[#e4dfd3] text-xs text-slate-700 leading-snug">
            <span className="font-semibold text-[#0f3a29]">सक्रिय नियम: </span>
            {!config.cashbackPolicy.enabled || config.cashbackPolicy.maxPercent <= 0
              ? 'रिचार्ज पर Cashback Wallet उपयोग बंद है। सभी रिचार्ज केवल Shopping Wallet से होंगे।'
              : config.cashbackPolicy.monthlyUsageLimit === 0
                ? `हर रिचार्ज पर अधिकतम ${config.cashbackPolicy.maxPercent}% Cashback Wallet उपयोग होगा।`
                : `एक कैलेंडर महीने में केवल ${config.cashbackPolicy.monthlyUsageLimit} बार (अधिकतम ${config.cashbackPolicy.maxPercent}%) Cashback Wallet उपयोग होगा; उसके बाद 100% Shopping Wallet लगेगा।`}
          </div>
        </div>
      </div>

      {/* Header & Reset */}
      <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] text-white rounded-3xl p-6 shadow-md border border-[#d4a359]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-black text-[#fef08a]">
            रिचार्ज कमीशन, 20-लेवल टीम कैशबैक एवं ऑपरेटर रूट सेटिंग्स
          </h2>
          <p className="text-xs text-slate-200 mt-1 leading-relaxed">
            यहाँ से आप तय कर सकते हैं कि किस ऑपरेटर पर कितना कमीशन मिलता है और उसका कितना %{' '}
            <strong>Self Recharge Cashback</strong>, कितना % <strong>20-Level Team Cashback</strong> (20 लेवल में बराबर), और कितना %{' '}
            <strong>SGM Mart (Company)</strong> को मिलेगा। ऊपर <strong>Save Settings</strong> दबाना न भूलें।
          </p>
        </div>

        <button
          type="button"
          onClick={handleResetDefaults}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white shrink-0 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>डिफ़ॉल्ट (70/20/10) रीसेट करें</span>
        </button>
      </div>

      {/* Operator Route Switcher */}
      <div className="bg-white rounded-3xl border border-[#e8e3d5] p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#eaf5ed] text-[#144732] flex items-center justify-center">
            <ArrowLeftRight className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-black text-[#144732]">
              ऑपरेटर रूट स्विचर (Switch Same Operator Route)
            </h3>
            <p className="text-[11px] text-slate-500">
              चुनें कि लाइव रिचार्ज में Jio (T1 / T2 / Official / Mix), Airtel, Vi, BSNL व DTH के लिए कौन-सा KwikAPI Biller ID इस्तेमाल हो
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.entries(OPERATOR_SWITCH_OPTIONS).map(([group, options]) => {
            const currentId = config.activeOpids[group] || options[0]?.billerId;
            const currentRule = config.operators.find((o) => o.billerId === currentId);

            return (
              <div key={group} className="p-3.5 rounded-2xl bg-[#faf8f4] border border-[#e8e3d5] space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-800">{group}</label>
                  {currentRule && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Comm: {currentRule.commissionPercent}%
                    </span>
                  )}
                </div>
                <select
                  value={currentId}
                  onChange={(e) => handleSwitchOperator(group, e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#d8d0bf] bg-white text-xs font-bold text-slate-900 focus:border-[#144732] focus:outline-none"
                >
                  {options.map((opt) => (
                    <option key={opt.billerId} value={opt.billerId}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>
      </div>

      {/* Preview Amount Calculator Bar */}
      <div className="bg-white rounded-3xl border border-[#e8e3d5] p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-xs sm:text-sm font-black text-[#144732]">
            बंटवारा कैलकुलेटर प्रीव्यू (Preview Recharge Amount)
          </h3>
          <p className="text-[11px] text-slate-500">
            कोई भी रिचार्ज राशि डालें (जैसे 100, 200, 899) और नीचे हर ऑपरेटर पर तुरंत Self, 20-Level Team और SGM Mart का हिस्सा देखें
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-[#d8d0bf] bg-[#faf8f4] px-3 py-1.5 focus-within:border-[#144732]">
            <span className="text-xs font-black text-slate-600 mr-1">₹</span>
            <input
              type="number"
              min="1"
              step="1"
              value={previewAmountInput}
              onChange={(e) => setPreviewAmountInput(e.target.value)}
              placeholder="100"
              className="w-24 bg-transparent text-sm font-black text-slate-900 focus:outline-none"
            />
          </div>
          {['100', '200', '299', '899'].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setPreviewAmountInput(amt)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                previewAmountInput === amt
                  ? 'bg-[#144732] text-white'
                  : 'bg-slate-100 hover:bg-[#eaf5ed] text-slate-700 hover:text-[#144732]'
              }`}
            >
              ₹{amt}
            </button>
          ))}
        </div>
      </div>

      {/* 1. Mobile Prepaid Recharge Table (18 Operators) */}
      {renderTable(
        '1. Mobile Prepaid Recharge (18 ऑपरेटर्स)',
        'डिफ़ॉल्ट बंटवारा: Self = 70%, 20-Level Team = 20% (1% प्रति लेवल), SGM Mart = 10%',
        'MOBILE_PREPAID',
        mobileOperators,
        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
          <Smartphone className="w-4 h-4" />
        </div>
      )}

      {/* 2. DTH Recharge Table (10 Operators) */}
      {renderTable(
        '2. DTH Recharge (10 ऑपरेटर्स)',
        'डिफ़ॉल्ट बंटवारा: Self = 70%, 20-Level Team = 20% (1% प्रति लेवल), SGM Mart = 10%',
        'DTH',
        dthOperators,
        <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
          <Tv className="w-4 h-4" />
        </div>
      )}
    </div>
  );
}
