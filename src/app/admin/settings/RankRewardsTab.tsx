'use client';

import React, { useState } from 'react';
import {
  DEFAULT_RANK_REWARDS_CONFIG,
  DEFAULT_REWARD_SECTION_LABEL,
  RankRewardsConfig,
  normalizeRankRewardsConfig,
} from '@/lib/mlm/rankConfig';
import { LifestyleFundDefinition, RankDefinition } from '@/lib/mlm/rankData';
import { Award, Gift, RefreshCw, ChevronDown, ChevronUp, Sparkles } from 'lucide-react';

interface Props {
  value: unknown;
  onChange: (nextConfig: RankRewardsConfig) => void;
}

const REWARD_TYPE_OPTIONS: Array<{ value: RankDefinition['rewardType']; label: string }> = [
  { value: 'CASH', label: 'CASH (नकद पुरस्कार)' },
  { value: 'WATCH', label: 'WATCH (घड़ी)' },
  { value: 'MOBILE', label: 'MOBILE (स्मार्टफोन)' },
  { value: 'TOUR', label: 'TOUR (टूर पैकेज)' },
  { value: 'BIKE', label: 'BIKE (बाइक)' },
  { value: 'VEHICLE', label: 'VEHICLE (वाहन)' },
  { value: 'CAR', label: 'CAR (कार)' },
];

const CLUB_OPTIONS: Array<{ value: RankDefinition['club']; label: string }> = [
  { value: 'STAR', label: 'STAR (स्टार क्लब)' },
  { value: 'LEADERSHIP', label: 'LEADERSHIP (लीडरशिप क्लब)' },
  { value: 'CROREPATI', label: 'CROREPATI (करोड़पति क्लब)' },
];

const BADGE_COLOR_PRESETS = [
  { label: 'Emerald', value: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  { label: 'Slate / Silver', value: 'bg-slate-100 text-slate-800 border-slate-300' },
  { label: 'Amber / Gold', value: 'bg-amber-100 text-amber-900 border-amber-300' },
  { label: 'Rose / Ruby', value: 'bg-rose-100 text-rose-800 border-rose-300' },
  { label: 'Teal / Platinum', value: 'bg-teal-100 text-teal-800 border-teal-300' },
  { label: 'Cyan / Diamond', value: 'bg-cyan-100 text-cyan-900 border-cyan-300' },
  { label: 'Indigo', value: 'bg-indigo-100 text-indigo-900 border-indigo-300' },
  { label: 'Purple', value: 'bg-purple-100 text-purple-900 border-purple-300' },
  { label: 'Yellow / Kohinoor', value: 'bg-yellow-100 text-yellow-900 border-yellow-400' },
  { label: 'Orange / Ambassador', value: 'bg-orange-100 text-orange-900 border-orange-400' },
  { label: 'Gold Gradient (Crown)', value: 'bg-gradient-to-r from-amber-300 to-yellow-500 text-slate-900 border-amber-500' },
];

export default function RankRewardsTab({ value, onChange }: Props) {
  const config = normalizeRankRewardsConfig(value);
  const [filterClub, setFilterClub] = useState<'ALL' | 'STAR' | 'LEADERSHIP' | 'CROREPATI' | 'FUNDS'>('ALL');
  const [expandedRankId, setExpandedRankId] = useState<string | null>(config.ranks[1]?.id || config.ranks[0]?.id || null);

  const updateRank = (rankId: RankDefinition['id'], patch: Partial<RankDefinition>) => {
    const nextRanks = config.ranks.map((r) => {
      if (r.id !== rankId) return r;
      const merged = { ...r, ...patch };
      const leftReq = merged.leftRequiredRP ?? merged.requiredRP;
      const rightReq = merged.rightRequiredRP ?? merged.requiredRP;
      return {
        ...merged,
        leftRequiredRP: leftReq,
        rightRequiredRP: rightReq,
        requiredRP: Math.max(leftReq, rightReq),
      };
    });
    onChange({
      ...config,
      ranks: nextRanks,
    });
  };

  const updateFund = (fundId: string, patch: Partial<LifestyleFundDefinition>) => {
    const nextFunds = config.lifestyleFunds.map((f) => (f.id === fundId ? { ...f, ...patch } : f));
    onChange({
      ...config,
      lifestyleFunds: nextFunds,
    });
  };

  const handleReset = () => {
    if (!confirm('क्या आप सभी 15 रैंक अवार्ड/रिवार्ड व 4 लाइफस्टाइल फंड्स को डिफ़ॉल्ट पर रीसेट करना चाहते हैं?')) return;
    onChange(DEFAULT_RANK_REWARDS_CONFIG);
  };

  const visibleRanks =
    filterClub === 'ALL'
      ? config.ranks
      : config.ranks.filter((r) => r.club === filterClub);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] text-white rounded-3xl p-6 shadow-md border border-[#d4a359]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-wider text-[#fef08a] mb-1">
            <Award className="w-3.5 h-3.5" />
            <span>Dynamic Award & Reward Configuration</span>
          </div>
          <h2 className="text-lg sm:text-xl font-black text-white">
            रैंक, अवार्ड एवं रिवार्ड सेटिंग्स (Modify All Fields)
          </h2>
          <p className="text-xs text-slate-200 mt-1 leading-relaxed">
            यहाँ से हर रैंक का <strong>Left RP</strong>, <strong>Right RP</strong>, क्लब नाम, इमोजी,{' '}
            <strong>शानदार रिवॉर्ड / नकद पुरस्कार</strong> शीर्षक, रिवार्ड नाम (हिंदी/अंग्रेज़ी) व <strong>रिवार्ड मूल्य (₹)</strong> बदल सकते हैं। बदलाव लागू करने के लिए ऊपर <strong>Save Settings</strong> दबाएं।
          </p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-xs font-bold text-white shrink-0 cursor-pointer transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>डिफ़ॉल्ट रीसेट करें</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'ALL', label: `सभी ${config.ranks.length} रैंक (All Ranks)` },
          { id: 'STAR', label: '⭐ Star Club' },
          { id: 'LEADERSHIP', label: '🏆 Leadership Club' },
          { id: 'CROREPATI', label: '👑 Crorepati Club' },
          { id: 'FUNDS', label: '💎 4 Lifestyle Funds (CTO)' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilterClub(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs font-black transition-all cursor-pointer ${
              filterClub === tab.id
                ? 'bg-[#144732] text-[#fef08a] shadow-sm'
                : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {filterClub === 'FUNDS' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {config.lifestyleFunds.map((fund) => (
            <div
              key={fund.id}
              className="bg-white rounded-3xl border border-[#e8e3d5] p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2.5">
                  <span className="text-2xl">{fund.icon}</span>
                  <div>
                    <h3 className="text-sm font-black text-[#144732]">{fund.hindiName}</h3>
                    <span className="text-[11px] text-slate-500 font-mono">{fund.id}</span>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black">
                  {fund.percentageCTO}% CTO
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Icon / Emoji</label>
                  <input
                    type="text"
                    value={fund.icon}
                    onChange={(e) => updateFund(fund.id, { icon: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">CTO % (प्रतिशत)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fund.percentageCTO}
                    onChange={(e) =>
                      updateFund(fund.id, {
                        percentageCTO: Math.max(0, parseFloat(e.target.value) || 0),
                      })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">नाम (Hindi)</label>
                  <input
                    type="text"
                    value={fund.hindiName}
                    onChange={(e) => updateFund(fund.id, { hindiName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Name (English)</label>
                  <input
                    type="text"
                    value={fund.name}
                    onChange={(e) => updateFund(fund.id, { name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold"
                  />
                </div>
              </div>

              <div className="space-y-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">विवरण (Description Hindi)</label>
                  <textarea
                    rows={2}
                    value={fund.descriptionHindi}
                    onChange={(e) => updateFund(fund.id, { descriptionHindi: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-medium"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Description (English)</label>
                  <textarea
                    rows={2}
                    value={fund.descriptionEnglish}
                    onChange={(e) => updateFund(fund.id, { descriptionEnglish: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-medium"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {visibleRanks.map((rank) => {
            const isExpanded = expandedRankId === rank.id;
            const leftReq = rank.leftRequiredRP ?? rank.requiredRP;
            const rightReq = rank.rightRequiredRP ?? rank.requiredRP;
            const sectionLabel = rank.rewardSectionLabel || DEFAULT_REWARD_SECTION_LABEL;

            return (
              <div
                key={rank.id}
                className={`bg-white rounded-3xl border-2 transition-all overflow-hidden ${
                  isExpanded ? 'border-[#144732] shadow-md' : 'border-[#e8e3d5] shadow-xs hover:border-[#d4a359]'
                }`}
              >
                {/* Accordion Header */}
                <button
                  type="button"
                  onClick={() => setExpandedRankId(isExpanded ? null : rank.id)}
                  className="w-full px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-left bg-[#faf8f4]/60 hover:bg-[#faf8f4] cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-xl bg-slate-900 text-white font-mono font-black text-xs flex items-center justify-center shrink-0">
                      {String(rank.level).padStart(2, '0')}
                    </span>
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-xl shrink-0">
                      {rank.iconEmoji}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-black text-sm text-slate-900">{rank.hindiName}</span>
                        <span className="text-xs font-semibold text-slate-500">({rank.name})</span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-200 text-slate-700">
                          {rank.clubNameHindi}
                        </span>
                      </div>
                      <div className="text-[11px] font-bold text-[#92580a] mt-0.5 truncate">
                        लेफ्ट: {leftReq.toLocaleString('en-IN')} RP • राइट: {rightReq.toLocaleString('en-IN')} RP — {rank.rewardHindi} (₹{rank.rewardValueApprox.toLocaleString('en-IN')})
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[11px] font-bold text-[#144732] px-3 py-1 rounded-full bg-[#eaf5ed]">
                      {isExpanded ? 'बंद करें' : 'एडिट करें (Edit)'}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#144732]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-500" />
                    )}
                  </div>
                </button>

                {/* Accordion Body: Full Editor + Live Card Preview */}
                {isExpanded && (
                  <div className="p-5 sm:p-6 border-t border-[#e8e3d5] grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: Editable Fields */}
                    <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                      <div>
                        <label className="block font-bold text-slate-600 mb-1">रैंक क्रम (Level #)</label>
                        <input
                          type="number"
                          min="1"
                          value={rank.level}
                          onChange={(e) =>
                            updateRank(rank.id, { level: Math.max(1, parseInt(e.target.value, 10) || 1) })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">आइकन / इमोजी</label>
                        <input
                          type="text"
                          value={rank.iconEmoji}
                          onChange={(e) => updateRank(rank.id, { iconEmoji: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">क्लब (Club Type)</label>
                        <select
                          value={rank.club}
                          onChange={(e) =>
                            updateRank(rank.id, { club: e.target.value as RankDefinition['club'] })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        >
                          {CLUB_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">रैंक नाम (Hindi)</label>
                        <input
                          type="text"
                          value={rank.hindiName}
                          onChange={(e) => updateRank(rank.id, { hindiName: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Rank Name (English)</label>
                        <input
                          type="text"
                          value={rank.name}
                          onChange={(e) => updateRank(rank.id, { name: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">बैज कलर (Badge Color)</label>
                        <select
                          value={rank.badgeColor}
                          onChange={(e) => updateRank(rank.id, { badgeColor: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        >
                          {!BADGE_COLOR_PRESETS.some((p) => p.value === rank.badgeColor) && (
                            <option value={rank.badgeColor}>Custom</option>
                          )}
                          {BADGE_COLOR_PRESETS.map((p) => (
                            <option key={p.value} value={p.value}>
                              {p.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2 md:col-span-2">
                        <label className="block font-bold text-slate-600 mb-1">क्लब शीर्षक (Club Label Hindi)</label>
                        <input
                          type="text"
                          value={rank.clubNameHindi}
                          onChange={(e) => updateRank(rank.id, { clubNameHindi: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">Club Label (English)</label>
                        <input
                          type="text"
                          value={rank.clubName}
                          onChange={(e) => updateRank(rank.id, { clubName: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        />
                      </div>

                      {/* Left & Right RP */}
                      <div>
                        <label className="block font-black text-[#144732] mb-1">लेफ्ट आवश्यक RP (Left RP)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={leftReq}
                          onChange={(e) =>
                            updateRank(rank.id, {
                              leftRequiredRP: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 font-black text-[#144732]"
                        />
                      </div>

                      <div>
                        <label className="block font-black text-[#144732] mb-1">राइट आवश्यक RP (Right RP)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={rightReq}
                          onChange={(e) =>
                            updateRank(rank.id, {
                              rightRequiredRP: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-emerald-300 bg-emerald-50/40 font-black text-[#144732]"
                        />
                      </div>

                      <div>
                        <label className="block font-bold text-slate-600 mb-1">रिवार्ड प्रकार (Reward Type)</label>
                        <select
                          value={rank.rewardType}
                          onChange={(e) =>
                            updateRank(rank.id, {
                              rewardType: e.target.value as RankDefinition['rewardType'],
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-slate-900"
                        >
                          {REWARD_TYPE_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Reward Header & Details */}
                      <div className="sm:col-span-2 md:col-span-2">
                        <label className="block font-black text-[#92580a] mb-1">
                          रिवार्ड बॉक्स हेडिंग (जैसे: शानदार रिवॉर्ड / नकद पुरस्कार)
                        </label>
                        <input
                          type="text"
                          value={sectionLabel}
                          onChange={(e) => updateRank(rank.id, { rewardSectionLabel: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border-2 border-amber-300 bg-amber-50/40 font-bold text-amber-950"
                        />
                      </div>

                      <div>
                        <label className="block font-black text-[#92580a] mb-1">रिवार्ड मूल्य / नकद राशि (₹)</label>
                        <input
                          type="number"
                          min="0"
                          step="1"
                          value={rank.rewardValueApprox}
                          onChange={(e) =>
                            updateRank(rank.id, {
                              rewardValueApprox: Math.max(0, parseFloat(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-xl border-2 border-amber-300 bg-amber-50/40 font-black text-[#92580a]"
                        />
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block font-bold text-slate-600 mb-1">रिवार्ड विवरण (Hindi — जैसे: ⌚ आकर्षक कलाई घड़ी (Watch))</label>
                        <input
                          type="text"
                          value={rank.rewardHindi}
                          onChange={(e) => updateRank(rank.id, { rewardHindi: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-bold text-[#144732]"
                        />
                      </div>

                      <div className="sm:col-span-2 md:col-span-3">
                        <label className="block font-bold text-slate-600 mb-1">Reward Subtitle (English — e.g. Attractive Wrist Watch)</label>
                        <input
                          type="text"
                          value={rank.rewardTitle}
                          onChange={(e) => updateRank(rank.id, { rewardTitle: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-[#faf8f4] font-semibold text-slate-800"
                        />
                      </div>
                    </div>

                    {/* Right: Live Member Card Preview */}
                    <div className="lg:col-span-4 space-y-2">
                      <div className="text-[10px] font-black uppercase tracking-wider text-slate-500 flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-[#92580a]" />
                        <span>लाइव मेंबर कार्ड प्रीव्यू (Live Preview)</span>
                      </div>
                      <div className="rounded-3xl border-2 border-amber-400 bg-amber-50/30 p-5 space-y-4">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-8 h-8 rounded-xl bg-slate-900 text-white font-mono font-black text-xs flex items-center justify-center">
                              {String(rank.level).padStart(2, '0')}
                            </span>
                            <span className="text-[11px] font-bold text-slate-500">
                              {rank.clubNameHindi}
                            </span>
                          </div>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-400 text-slate-900">
                            प्रीव्यू
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          <div className="w-12 h-12 rounded-2xl bg-slate-50 border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                            {rank.iconEmoji}
                          </div>
                          <div className="min-w-0">
                            <div className="font-black text-lg text-slate-900 truncate">{rank.hindiName}</div>
                            <div className="text-xs font-semibold text-slate-500">{rank.name}</div>
                          </div>
                        </div>

                        <div className="bg-[#faf8f4] border border-[#e8e3d5] rounded-2xl p-3 text-xs">
                          <div className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                            आवश्यक मैचिंग पॉइंट्स (1:1 Left & Right)
                          </div>
                          <div className="flex items-center justify-between font-black text-slate-900">
                            <span>लेफ्ट: {leftReq.toLocaleString('en-IN')} RP</span>
                            <span className="text-[#92580a]">•</span>
                            <span>राइट: {rightReq.toLocaleString('en-IN')} RP</span>
                          </div>
                        </div>

                        <div className="bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-3">
                          <div className="text-[10px] font-black text-[#92580a] uppercase tracking-wider flex items-center gap-1 mb-1">
                            <Gift className="w-3 h-3" />
                            <span>{sectionLabel}</span>
                          </div>
                          <div className="font-black text-sm text-[#144732] leading-snug">
                            {rank.rewardHindi}
                          </div>
                          <div className="text-[11px] font-semibold text-slate-600 mt-1 flex items-center justify-between gap-2">
                            <span className="truncate">{rank.rewardTitle}</span>
                            <span className="font-bold text-[#92580a] shrink-0">
                              मूल्य: ₹{rank.rewardValueApprox.toLocaleString('en-IN')}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
