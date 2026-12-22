'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Smartphone,
  Tv,
  ArrowRight,
  Zap,
  CheckCircle2,
  AlertCircle,
  Search,
  Sparkles,
  Loader2,
  MapPin,
  X,
  Clock,
  ShieldAlert,
  RotateCcw,
  Copy,
  Check,
  XCircle,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  DEFAULT_RECHARGE_COMMISSION_CONFIG,
  RechargeCommissionConfig,
  calculateRechargeIncomeSplit,
  resolveOperatorRule,
} from '@/lib/rechargeConfig';

interface PlanItem {
  Type?: string;
  rs: number | string;
  validity: string;
  desc: string;
}

interface ROfferItem {
  price: string;
  ofrtext: string;
  logdesc?: string;
  validity?: string;
}

interface CashbackEligibilityInfo {
  canUse: boolean;
  enabled: boolean;
  maxPercent: number;
  monthlyLimit: number;
  usedCount: number;
  remainingCount: number | null;
  periodLabel: string;
  reasonHindi: string;
}

interface RechargeActionFormProps {
  initialServiceType?: 'MOBILE_RECHARGE' | 'DTH_RECHARGE';
  rechargeConfig?: RechargeCommissionConfig;
  shopWalletBalance?: number;
  mainBalance?: number;
  shoppingBalance?: number;
  cashbackEligibility?: CashbackEligibilityInfo;
}

interface RechargeModalState {
  phase: 'PROCESSING' | 'SUCCESS' | 'PENDING' | 'FAILED';
  serviceType: 'MOBILE_RECHARGE' | 'DTH_RECHARGE';
  operatorName: string;
  targetNumber: string;
  amount: number;
  orderId?: string;
  operatorTxId?: string;
  cashbackEarned?: number;
  cashbackUsed?: number;
  shopWalletUsed?: number;
  refunded?: boolean;
  message?: string;
  timestamp?: string;
}

export default function RechargeActionForm({
  initialServiceType = 'MOBILE_RECHARGE',
  rechargeConfig = DEFAULT_RECHARGE_COMMISSION_CONFIG,
  shopWalletBalance = 0,
  mainBalance = 0,
  shoppingBalance = 0,
  cashbackEligibility,
}: RechargeActionFormProps) {
  const canUseCashback = Boolean(cashbackEligibility?.canUse && shoppingBalance > 0);
  const maxCashbackPct = cashbackEligibility?.maxPercent ?? rechargeConfig.cashbackPolicy.maxPercent ?? 5;
  const [serviceType, setServiceType] = useState<'MOBILE_RECHARGE' | 'DTH_RECHARGE'>(initialServiceType);
  const [operatorName, setOperatorName] = useState(
    initialServiceType === 'DTH_RECHARGE' ? 'Tata Play' : 'Jio'
  );
  const [targetNumber, setTargetNumber] = useState('');
  const [rechargeAmount, setRechargeAmount] = useState('299');
  const [walletSource, setWalletSource] = useState<'BOTH' | 'SHOP_WALLET'>(
    canUseCashback ? 'BOTH' : 'SHOP_WALLET'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Operator & Circle Detect state
  const [detectingOp, setDetectingOp] = useState(false);
  const [detectedCircleCode, setDetectedCircleCode] = useState<string | null>(null);
  const [detectedCircleName, setDetectedCircleName] = useState<string | null>(null);
  const [detectedOpid, setDetectedOpid] = useState<string | null>(null);
  const [detectedProvider, setDetectedProvider] = useState<string | null>(null);
  const lastDetectedNumberRef = useRef<string>('');

  // Recharge Plans state
  const [loadingPlans, setLoadingPlans] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [plansData, setPlansData] = useState<Record<string, PlanItem[]>>({});
  const [activePlanCategory, setActivePlanCategory] = useState<string>('');

  // R-Offer state
  const [loadingROffer, setLoadingROffer] = useState(false);
  const [rOffersOpen, setROffersOpen] = useState(false);
  const [rOffers, setROffers] = useState<ROfferItem[]>([]);

  // Processing & Result Receipt Modal state
  const [rechargeModal, setRechargeModal] = useState<RechargeModalState | null>(null);
  const [processingStep, setProcessingStep] = useState<1 | 2 | 3>(1);
  const [copiedOrderId, setCopiedOrderId] = useState(false);

  const router = useRouter();

  // Warn user if they attempt to close/refresh the browser while recharge is in progress
  useEffect(() => {
    if (rechargeModal?.phase !== 'PROCESSING') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    const t1 = window.setTimeout(() => setProcessingStep(2), 900);
    const t2 = window.setTimeout(() => setProcessingStep(3), 2400);
    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [rechargeModal?.phase]);

  const mobileOperators = ['Jio', 'Airtel', 'Vi (Vodafone Idea)', 'BSNL'];
  const dthOperators = ['Tata Play', 'Dish TV', 'Airtel Digital TV', 'Sun Direct', 'D2H'];

  const numAmount = parseFloat(rechargeAmount) || 0;
  const activeOpid = rechargeConfig.activeOpids[operatorName] || detectedOpid || '8';
  const activeRule = resolveOperatorRule(rechargeConfig, activeOpid);
  const splitPreview = calculateRechargeIncomeSplit(numAmount, activeRule);
  const cashback = splitPreview.selfCashback;
  const effectiveSelfPct = activeRule
    ? Math.round(((activeRule.commissionPercent * activeRule.selfPercent) / 100) * 100) / 100
    : 2.5;
  const isROfferSupported =
    serviceType === 'MOBILE_RECHARGE' &&
    (operatorName === 'Airtel' || operatorName === 'Vi (Vodafone Idea)');

  const handleTabChange = (type: 'MOBILE_RECHARGE' | 'DTH_RECHARGE') => {
    setServiceType(type);
    setOperatorName(type === 'MOBILE_RECHARGE' ? 'Jio' : 'Tata Play');
    setError('');
    setSuccess('');
    setDetectedCircleCode(null);
    setDetectedCircleName(null);
    setDetectedOpid(null);
    setDetectedProvider(null);
    lastDetectedNumberRef.current = '';
    setPlansOpen(false);
    setPlansData({});
    setROffersOpen(false);
    setROffers([]);
  };

  const detectOperatorAndCircle = async (mobileNum: string) => {
    const clean = mobileNum.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(clean)) return;
    if (lastDetectedNumberRef.current === clean) return;

    lastDetectedNumberRef.current = clean;
    setDetectingOp(true);
    try {
      const res = await fetch('/api/recharge/operator', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: clean }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.operatorName && mobileOperators.includes(data.operatorName)) {
          setOperatorName(data.operatorName);
        }
        setDetectedOpid(data.opid || null);
        setDetectedProvider(data.provider || null);
        setDetectedCircleCode(data.circleCode || null);
        setDetectedCircleName(data.circleName || null);
      }
    } catch {
      // Silently ignore auto-detect network issues so user can still pick manually
    } finally {
      setDetectingOp(false);
    }
  };

  useEffect(() => {
    if (serviceType !== 'MOBILE_RECHARGE') return;
    const clean = targetNumber.replace(/\D/g, '');
    if (clean.length === 10 && /^[6-9]\d{9}$/.test(clean)) {
      detectOperatorAndCircle(clean);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetNumber, serviceType]);

  const handleFetchPlans = async () => {
    setError('');
    setLoadingPlans(true);
    setROffersOpen(false);
    try {
      const res = await fetch('/api/recharge/plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType,
          operatorName,
          opid: detectedOpid || undefined,
          stateCode: detectedCircleCode || '1',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'प्लान्स लोड नहीं हो सके।');

      const categories = Object.keys(data.plans || {}).filter(
        (cat) => Array.isArray(data.plans[cat]) && data.plans[cat].length > 0
      );
      if (categories.length === 0) {
        throw new Error('इस ऑपरेटर/सर्कल के लिए कोई प्लान उपलब्ध नहीं है।');
      }
      setPlansData(data.plans);
      setActivePlanCategory(categories[0]);
      setPlansOpen(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'प्लान्स लोड करने में त्रुटि हुई।');
    } finally {
      setLoadingPlans(false);
    }
  };

  const handleFetchROffers = async () => {
    setError('');
    const clean = targetNumber.replace(/\D/g, '');
    if (!/^[6-9]\d{9}$/.test(clean)) {
      setError('R-Offer देखने के लिए पहले 10 अंकों का मोबाइल नंबर दर्ज करें।');
      return;
    }

    setLoadingROffer(true);
    setPlansOpen(false);
    try {
      const res = await fetch('/api/recharge/r-offer', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          operatorName,
          opid: detectedOpid || undefined,
          mobile: clean,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'R-Offer उपलब्ध नहीं है।');

      if (!Array.isArray(data.offers) || data.offers.length === 0) {
        throw new Error('इस नंबर पर अभी कोई विशेष R-Offer उपलब्ध नहीं है।');
      }
      setROffers(data.offers);
      setROffersOpen(true);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'R-Offer चेक करने में त्रुटि हुई।');
    } finally {
      setLoadingROffer(false);
    }
  };

  const resetForAnotherRecharge = () => {
    setRechargeModal(null);
    setError('');
    setSuccess('');
    setTargetNumber('');
    setDetectedCircleCode(null);
    setDetectedCircleName(null);
    setDetectedOpid(null);
    setDetectedProvider(null);
    lastDetectedNumberRef.current = '';
    setPlansOpen(false);
    setROffersOpen(false);
    setCopiedOrderId(false);
  };

  const handleCopyOrderId = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedOrderId(true);
      window.setTimeout(() => setCopiedOrderId(false), 1800);
    } catch {
      // Ignore clipboard failures on restricted webviews
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const submittedService = serviceType;
    const submittedOperator = operatorName;
    const submittedNumber = targetNumber.trim();
    const submittedAmount = numAmount;

    setLoading(true);
    setError('');
    setSuccess('');
    setProcessingStep(1);
    setCopiedOrderId(false);
    setRechargeModal({
      phase: 'PROCESSING',
      serviceType: submittedService,
      operatorName: submittedOperator,
      targetNumber: submittedNumber,
      amount: submittedAmount,
    });

    try {
      const res = await fetch('/api/recharge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceType: submittedService,
          operatorName: submittedOperator,
          targetNumber: submittedNumber,
          rechargeAmount: submittedAmount,
          walletSource: canUseCashback ? walletSource : 'SHOP_WALLET',
          stateCode: detectedCircleCode || undefined,
          circleName: detectedCircleName || undefined,
          detectedOpid: detectedOpid || undefined,
        }),
      });

      const data = await res.json();
      const nowLabel = new Date().toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });

      if (!res.ok) {
        const errMsg = data.error || 'रिचार्ज विफल रहा।';
        setError(errMsg);
        setRechargeModal({
          phase: 'FAILED',
          serviceType: submittedService,
          operatorName: submittedOperator,
          targetNumber: submittedNumber,
          amount: submittedAmount,
          orderId: data.orderId,
          operatorTxId: data.operatorTxId,
          cashbackUsed: data.cashbackUsed,
          shopWalletUsed: data.shopWalletUsed,
          refunded: Boolean(data.refunded),
          message: errMsg,
          timestamp: nowLabel,
        });
        router.refresh();
        return;
      }

      if (data.status === 'PENDING') {
        setSuccess(
          'रिचार्ज प्रोसेसिंग (PENDING) में है। कन्फर्म होते ही सेल्फ व 20-लेवल टीम कैशबैक मेन वॉलेट में क्रेडिट हो जाएगा।'
        );
        setRechargeModal({
          phase: 'PENDING',
          serviceType: submittedService,
          operatorName: submittedOperator,
          targetNumber: submittedNumber,
          amount: submittedAmount,
          orderId: data.orderId,
          operatorTxId: data.operatorTxId,
          cashbackEarned: 0,
          cashbackUsed: data.cashbackUsed ?? 0,
          shopWalletUsed: data.shopWalletUsed ?? submittedAmount,
          message: data.message,
          timestamp: nowLabel,
        });
      } else {
        setSuccess(
          `रिचार्ज सफल! ₹${data.cashback} सेल्फ कैशबैक आपके मेन इनकम वॉलेट में क्रेडिट कर दिया गया है।`
        );
        setRechargeModal({
          phase: 'SUCCESS',
          serviceType: submittedService,
          operatorName: submittedOperator,
          targetNumber: submittedNumber,
          amount: submittedAmount,
          orderId: data.orderId,
          operatorTxId: data.operatorTxId,
          cashbackEarned: data.cashback ?? 0,
          cashbackUsed: data.cashbackUsed ?? 0,
          shopWalletUsed: data.shopWalletUsed ?? submittedAmount,
          message: data.message,
          timestamp: nowLabel,
        });
      }

      setTargetNumber('');
      setDetectedCircleCode(null);
      setDetectedCircleName(null);
      setDetectedOpid(null);
      setDetectedProvider(null);
      lastDetectedNumberRef.current = '';
      setPlansOpen(false);
      setROffersOpen(false);
      router.refresh();
    } catch (err: unknown) {
      const errMsg =
        err instanceof Error
          ? err.message
          : 'नेटवर्क त्रुटि हुई। कृपया रिचार्ज हिस्ट्री में स्टेटस की जाँच करें।';
      setError(errMsg);
      setRechargeModal({
        phase: 'FAILED',
        serviceType: submittedService,
        operatorName: submittedOperator,
        targetNumber: submittedNumber,
        amount: submittedAmount,
        refunded: false,
        message: errMsg,
      });
    } finally {
      setLoading(false);
    }
  };

  const planCategories = Object.keys(plansData).filter(
    (cat) => Array.isArray(plansData[cat]) && plansData[cat].length > 0
  );

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Service Selection Tabs */}
      <div className="grid grid-cols-2 gap-3 p-1.5 rounded-2xl bg-[#faf8f4] border border-[#e8e3d5]">
        <button
          type="button"
          onClick={() => handleTabChange('MOBILE_RECHARGE')}
          className={`py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
            serviceType === 'MOBILE_RECHARGE'
              ? 'bg-[#144732] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#144732]'
          }`}
        >
          <Smartphone className="w-4 h-4" />
          <span>Mobile Recharge (मोबाइल)</span>
        </button>

        <button
          type="button"
          onClick={() => handleTabChange('DTH_RECHARGE')}
          className={`py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer ${
            serviceType === 'DTH_RECHARGE'
              ? 'bg-[#144732] text-white shadow-sm'
              : 'text-slate-600 hover:text-[#144732]'
          }`}
        >
          <Tv className="w-4 h-4" />
          <span>DTH TV Recharge (डीटीएच)</span>
        </button>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-600" />
          <span>{success}</span>
        </div>
      )}

      {/* Mobile Number or DTH Subscriber ID */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-xs font-bold text-slate-700">
            {serviceType === 'MOBILE_RECHARGE'
              ? 'मोबाइल नंबर (10-Digit Mobile)'
              : 'डीटीएच ग्राहक आईडी (Subscriber ID)'}{' '}
            *
          </label>
          {serviceType === 'MOBILE_RECHARGE' && detectingOp && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#144732]">
              <Loader2 className="w-3 h-3 animate-spin" />
              ऑपरेटर खोज रहे हैं...
            </span>
          )}
        </div>
        <input
          type="text"
          value={targetNumber}
          onChange={(e) => {
            setTargetNumber(e.target.value);
            if (e.target.value.replace(/\D/g, '').length < 10) {
              setDetectedCircleCode(null);
              setDetectedCircleName(null);
              setDetectedOpid(null);
              setDetectedProvider(null);
              lastDetectedNumberRef.current = '';
            }
          }}
          placeholder={serviceType === 'MOBILE_RECHARGE' ? 'e.g. 9876543210' : 'e.g. 1023456789'}
          required
          className="w-full bg-[#faf8f4] border border-[#d8d0bf] focus:border-[#144732] rounded-xl px-4 py-2.5 text-sm font-mono text-slate-900 focus:outline-none"
        />

        {serviceType === 'MOBILE_RECHARGE' && (detectedCircleName || detectedProvider) && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-bold">
            <MapPin className="w-3.5 h-3.5 text-emerald-600" />
            <span>
              {detectedProvider || operatorName}
              {detectedCircleName ? ` • ${detectedCircleName}` : ''}
            </span>
          </div>
        )}
      </div>

      {/* Operator Select */}
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5">
          ऑपरेटर चुनें (Select Operator) *
        </label>
        <select
          value={operatorName}
          onChange={(e) => {
            setOperatorName(e.target.value);
            setDetectedOpid(null);
            setPlansOpen(false);
            setROffersOpen(false);
          }}
          className="w-full bg-[#faf8f4] border border-[#d8d0bf] focus:border-[#144732] rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none"
        >
          {(serviceType === 'MOBILE_RECHARGE' ? mobileOperators : dthOperators).map((op) => (
            <option key={op} value={op}>
              {op}
            </option>
          ))}
        </select>
      </div>

      {/* Recharge Amount + Browse Plans & R-Offer Buttons */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
          <label className="block text-xs font-bold text-slate-700">
            रिचार्ज राशि (Recharge Amount in ₹) *
          </label>
          <div className="flex items-center gap-2">
            {isROfferSupported && (
              <button
                type="button"
                onClick={handleFetchROffers}
                disabled={loadingROffer}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-300 text-amber-900 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
              >
                {loadingROffer ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Sparkles className="w-3 h-3 text-amber-600" />
                )}
                <span>R-Offer देखें</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleFetchPlans}
              disabled={loadingPlans}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#eaf5ed] hover:bg-[#d7ecd9] border border-[#144732]/25 text-[#144732] text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-60"
            >
              {loadingPlans ? (
                <Loader2 className="w-3 h-3 animate-spin" />
              ) : (
                <Search className="w-3 h-3" />
              )}
              <span>प्लान्स देखें (View Plans)</span>
            </button>
          </div>
        </div>

        <input
          type="number"
          min="10"
          value={rechargeAmount}
          onChange={(e) => setRechargeAmount(e.target.value)}
          placeholder="Enter plan amount"
          required
          className="w-full bg-[#faf8f4] border border-[#d8d0bf] focus:border-[#144732] rounded-xl px-4 py-2.5 text-base font-black text-slate-900 focus:outline-none"
        />

        {/* Quick Amount Pills */}
        <div className="flex flex-wrap gap-2 mt-2">
          {['199', '299', '666', '719', '859', '999'].map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => setRechargeAmount(amt)}
              className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-[#eaf5ed] hover:text-[#144732] text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              ₹{amt}
            </button>
          ))}
        </div>
      </div>

      {/* R-Offer Panel */}
      {rOffersOpen && rOffers.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/60 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
              <Sparkles className="w-4 h-4 text-amber-600" />
              <span>स्पेशल R-Offers ({operatorName})</span>
            </div>
            <button
              type="button"
              onClick={() => setROffersOpen(false)}
              className="p-1 rounded-lg hover:bg-amber-200/50 text-amber-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="max-h-60 overflow-y-auto space-y-2 pr-1">
            {rOffers.map((offer, idx) => (
              <button
                key={`${offer.price}-${idx}`}
                type="button"
                onClick={() => {
                  setRechargeAmount(String(offer.price));
                  setROffersOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-white hover:bg-amber-100/70 border border-amber-200 transition-colors cursor-pointer flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-semibold text-slate-800 leading-snug">{offer.ofrtext}</p>
                  {offer.validity && (
                    <span className="inline-block text-[10px] font-bold text-amber-800">
                      Validity: {offer.validity} Days
                    </span>
                  )}
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#144732] text-white text-xs font-black">
                  ₹{offer.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Plans Browser Panel */}
      {plansOpen && planCategories.length > 0 && (
        <div className="rounded-2xl border border-[#144732]/25 bg-[#faf8f4] p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-[#144732]">
              {operatorName} प्लान्स {detectedCircleName ? `(${detectedCircleName})` : ''}
            </span>
            <button
              type="button"
              onClick={() => setPlansOpen(false)}
              className="p-1 rounded-lg hover:bg-slate-200 text-slate-600 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {planCategories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActivePlanCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  activePlanCategory === cat
                    ? 'bg-[#144732] text-white'
                    : 'bg-white text-slate-600 border border-[#e8e3d5] hover:text-[#144732]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
            {(plansData[activePlanCategory] || []).map((plan, idx) => (
              <button
                key={`${plan.rs}-${idx}`}
                type="button"
                onClick={() => {
                  setRechargeAmount(String(plan.rs));
                  setPlansOpen(false);
                }}
                className="w-full text-left p-3 rounded-xl bg-white hover:bg-[#eaf5ed] border border-[#e8e3d5] transition-colors cursor-pointer flex items-start justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-[#144732]">
                    <span>Validity: {plan.validity || 'N/A'}</span>
                    {plan.Type && <span className="text-slate-400">• {plan.Type}</span>}
                  </div>
                  <p className="text-xs text-slate-700 leading-snug">{plan.desc}</p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-lg bg-[#144732] text-white text-xs font-black">
                  ₹{plan.rs}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Payment Wallet Selector (Cashback Wallet allowed per Admin Monthly Policy) */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label className="block text-xs font-bold text-slate-700">
            भुगतान वॉलेट (Payment Wallet)
          </label>
          {cashbackEligibility?.enabled && (
            <span
              className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                cashbackEligibility.canUse
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-600 border-slate-200'
              }`}
            >
              {cashbackEligibility.monthlyLimit === 0
                ? 'Cashback: Unlimited'
                : `Cashback: ${cashbackEligibility.usedCount}/${cashbackEligibility.monthlyLimit} used`}
            </span>
          )}
        </div>

        {canUseCashback ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setWalletSource('BOTH')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                walletSource === 'BOTH'
                  ? 'bg-[#eaf5ed] border-[#144732] ring-1 ring-[#144732]'
                  : 'bg-[#faf8f4] border-[#d8d0bf] hover:border-[#144732]/50'
              }`}
            >
              <div className="text-[11px] font-black text-[#144732]">
                Shopping + Cashback ({maxCashbackPct}%)
              </div>
              <div className="text-[11px] font-bold text-slate-700 mt-1 tabular-nums">
                Shop: ₹{shopWalletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setWalletSource('SHOP_WALLET')}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                walletSource === 'SHOP_WALLET'
                  ? 'bg-[#eaf5ed] border-[#144732] ring-1 ring-[#144732]'
                  : 'bg-[#faf8f4] border-[#d8d0bf] hover:border-[#144732]/50'
              }`}
            >
              <div className="text-[11px] font-black text-slate-700">
                केवल Shopping Wallet (100%)
              </div>
              <div className="text-[11px] font-bold text-slate-900 mt-1 tabular-nums">
                ₹{shopWalletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
            </button>
          </div>
        ) : (
          <div className="p-3.5 rounded-xl border bg-[#eaf5ed] border-[#144732] flex items-center justify-between gap-3">
            <div>
              <div className="text-xs font-black text-[#144732]">
                Shopping Wallet (100% रिचार्ज भुगतान)
              </div>
              <div className="text-[11px] text-slate-600 mt-0.5">
                रिचार्ज राशि सीधे Shopping Wallet से कटेगी
              </div>
            </div>
            <div className="text-base font-black text-slate-900 shrink-0 tabular-nums">
              ₹{shopWalletBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>
        )}

        <div
          className={`text-[11px] font-semibold rounded-xl px-3 py-2 border flex flex-col sm:flex-row sm:items-center justify-between gap-1 ${
            canUseCashback && walletSource === 'BOTH'
              ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
              : 'bg-amber-50/70 border-amber-200 text-amber-900'
          }`}
        >
          <span>
            {cashbackEligibility?.reasonHindi ||
              `*महीने में केवल 1 बार ${maxCashbackPct}% Cashback Wallet उपयोग होता है।`}
          </span>
          {canUseCashback && walletSource === 'BOTH' && numAmount > 0 && (
            <span className="font-bold text-slate-800 shrink-0 tabular-nums">
              CB: ₹{Math.min(shoppingBalance, Math.round(numAmount * maxCashbackPct) / 100).toFixed(2)} + Shop: ₹
              {(numAmount - Math.min(shoppingBalance, Math.round(numAmount * maxCashbackPct) / 100)).toFixed(2)}
            </span>
          )}
        </div>
      </div>

      {/* Instant Self Cashback Summary Banner */}
      {numAmount > 0 && (
        <div className="p-4 rounded-2xl bg-[#eaf5ed] border border-[#144732]/20 flex items-center justify-between text-xs">
          <div>
            <div className="font-bold text-[#144732]">
              {effectiveSelfPct}% इंस्टेंट सेल्फ कैशबैक अर्न:
            </div>
            <div className="text-[11px] text-slate-500">
              तुरंत आपके मेन इनकम वॉलेट में क्रेडिट होगा (+20 लेवल टीम इनकम)
            </div>
          </div>
          <div className="text-xl font-black text-[#144732]">+₹{cashback}</div>
        </div>
      )}

      {/* Submit Button */}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 px-6 rounded-2xl bg-[#144732] hover:bg-[#0f3626] disabled:opacity-60 text-white font-black text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md"
      >
        <Zap className="w-4 h-4 text-[#fef08a]" />
        <span>{loading ? 'रिचार्ज प्रोसेस हो रहा है...' : 'रिचार्ज करें (Proceed to Recharge)'}</span>
        {!loading && <ArrowRight className="w-4 h-4" />}
      </button>

      {/* Processing / Success / Pending / Failed Dedicated Modal Window */}
      {rechargeModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-live="polite"
        >
          <div className="w-full max-w-md bg-white rounded-3xl border border-[#e4dfd3] shadow-2xl overflow-hidden">
            {/* PROCESSING STATE (Cannot be closed) */}
            {rechargeModal.phase === 'PROCESSING' && (
              <div className="p-6 sm:p-7 text-center space-y-5">
                <div className="mx-auto w-20 h-20 rounded-full bg-[#f3f0e8] border-2 border-[#c89a49]/40 flex items-center justify-center relative">
                  <Loader2 className="w-10 h-10 text-[#0f3a29] animate-spin" />
                  <Zap className="w-4 h-4 text-[#a67628] absolute" />
                </div>

                <div>
                  <h3 className="text-xl font-bold text-[#0f3a29]">
                    Recharge In Process…
                  </h3>
                  <p className="text-xs font-semibold text-slate-600 mt-1">
                    रिचार्ज प्रोसेस हो रहा है, कृपया प्रतीक्षा करें
                  </p>
                </div>

                <div className="flex items-center gap-2 justify-center px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-semibold">
                  <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Please don&apos;t close, press back, or refresh this window</span>
                </div>

                <div className="bg-[#faf9f5] border border-[#e8e3d5] rounded-2xl p-4 text-left space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Operator</span>
                    <span className="font-bold text-slate-900">{rechargeModal.operatorName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">
                      {rechargeModal.serviceType === 'MOBILE_RECHARGE' ? 'Mobile Number' : 'Subscriber ID'}
                    </span>
                    <span className="font-mono font-bold text-slate-900">{rechargeModal.targetNumber}</span>
                  </div>
                  <div className="flex items-center justify-between border-t border-[#e8e3d5] pt-2">
                    <span className="text-slate-500">Amount</span>
                    <span className="font-bold text-base text-[#0f3a29] tabular-nums">
                      ₹{rechargeModal.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>

                {/* 3-Step Live Progress Indicator */}
                <div className="space-y-2 text-left text-[11px] px-1">
                  {[
                    { step: 1, label: 'Verifying wallet & initiating order' },
                    { step: 2, label: `Connecting to ${rechargeModal.operatorName} gateway` },
                    { step: 3, label: 'Confirming live recharge status' },
                  ].map((s) => {
                    const done = processingStep > s.step;
                    const active = processingStep === s.step;
                    return (
                      <div key={s.step} className="flex items-center gap-2.5">
                        {done ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : active ? (
                          <Loader2 className="w-4 h-4 text-[#0f3a29] animate-spin shrink-0" />
                        ) : (
                          <span className="w-4 h-4 rounded-full border-2 border-slate-300 shrink-0" />
                        )}
                        <span
                          className={
                            done
                              ? 'font-semibold text-emerald-700'
                              : active
                                ? 'font-bold text-[#0f3a29]'
                                : 'text-slate-400'
                          }
                        >
                          {s.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SUCCESS / PENDING / FAILED STATES */}
            {rechargeModal.phase !== 'PROCESSING' && (
              <>
                <div
                  className={`px-6 py-6 text-center relative ${
                    rechargeModal.phase === 'SUCCESS'
                      ? 'bg-[#0f3a29] text-white'
                      : rechargeModal.phase === 'PENDING'
                        ? 'bg-amber-50 border-b border-amber-200 text-amber-950'
                        : 'bg-rose-50 border-b border-rose-200 text-rose-950'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setRechargeModal(null)}
                    aria-label="Close"
                    className={`absolute right-4 top-4 p-1.5 rounded-full cursor-pointer transition-colors ${
                      rechargeModal.phase === 'SUCCESS'
                        ? 'hover:bg-white/15 text-slate-200'
                        : 'hover:bg-black/5 text-slate-600'
                    }`}
                  >
                    <X className="w-4 h-4" />
                  </button>

                  <div
                    className={`mx-auto w-14 h-14 rounded-2xl flex items-center justify-center mb-3 ${
                      rechargeModal.phase === 'SUCCESS'
                        ? 'bg-emerald-500/20 border border-emerald-400/40 text-emerald-300'
                        : rechargeModal.phase === 'PENDING'
                          ? 'bg-amber-100 border border-amber-300 text-amber-700'
                          : 'bg-rose-100 border border-rose-300 text-rose-700'
                    }`}
                  >
                    {rechargeModal.phase === 'SUCCESS' ? (
                      <CheckCircle2 className="w-8 h-8" />
                    ) : rechargeModal.phase === 'PENDING' ? (
                      <Clock className="w-8 h-8" />
                    ) : (
                      <XCircle className="w-8 h-8" />
                    )}
                  </div>

                  <h3 className="text-xl font-bold tracking-tight">
                    {rechargeModal.phase === 'SUCCESS'
                      ? 'Recharge Successful!'
                      : rechargeModal.phase === 'PENDING'
                        ? 'Recharge Pending'
                        : 'Recharge Failed'}
                  </h3>
                  <p
                    className={`text-xs mt-1 ${
                      rechargeModal.phase === 'SUCCESS' ? 'text-emerald-200' : 'text-slate-600'
                    }`}
                  >
                    {rechargeModal.phase === 'SUCCESS'
                      ? 'आपका रिचार्ज सफलतापूर्वक पूर्ण हो गया है'
                      : rechargeModal.phase === 'PENDING'
                        ? 'ऑपरेटर से अंतिम कन्फर्मेशन की प्रतीक्षा है'
                        : rechargeModal.message || 'रिचार्ज पूरा नहीं हो सका'}
                  </p>
                  <div
                    className={`text-3xl font-bold mt-3 tabular-nums ${
                      rechargeModal.phase === 'SUCCESS' ? 'text-[#fef08a]' : 'text-slate-900'
                    }`}
                  >
                    ₹{rechargeModal.amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="p-5 sm:p-6 space-y-4">
                  {/* Cashback Highlight on SUCCESS */}
                  {rechargeModal.phase === 'SUCCESS' && (rechargeModal.cashbackEarned || 0) > 0 && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-emerald-900">Self Cashback Credited</div>
                        <div className="text-[11px] text-emerald-700">Main Income Wallet (+20-Lvl Team)</div>
                      </div>
                      <span className="text-lg font-bold text-emerald-700 tabular-nums">
                        +₹{Number(rechargeModal.cashbackEarned).toFixed(2)}
                      </span>
                    </div>
                  )}

                  {/* Reassurance Note on PENDING */}
                  {rechargeModal.phase === 'PENDING' && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 font-medium leading-relaxed">
                      कृपया दोबारा रिचार्ज न करें। कन्फर्म होते ही स्टेटस ऑटोमैटिक अपडेट हो जाएगा — सफल होने पर कैशबैक मेन वॉलेट में क्रेडिट होगा, और फेल होने पर पूरी राशि वॉलेट में वापस आ जाएगी।
                    </div>
                  )}

                  {/* Refund Badge on FAILED */}
                  {rechargeModal.phase === 'FAILED' && rechargeModal.refunded && (
                    <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800 flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>काटी गई राशि आपके वॉलेट में सुरक्षित वापस (Refund) कर दी गई है।</span>
                    </div>
                  )}

                  {/* Receipt Summary Details */}
                  <div className="bg-[#faf9f5] border border-[#e8e3d5] rounded-2xl p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">Operator</span>
                      <span className="font-bold text-slate-900">{rechargeModal.operatorName}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">
                        {rechargeModal.serviceType === 'MOBILE_RECHARGE' ? 'Mobile Number' : 'Subscriber ID'}
                      </span>
                      <span className="font-mono font-bold text-slate-900">{rechargeModal.targetNumber}</span>
                    </div>
                    {rechargeModal.orderId && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Order ID</span>
                        <button
                          type="button"
                          onClick={() => handleCopyOrderId(rechargeModal.orderId!)}
                          className="inline-flex items-center gap-1 font-mono font-bold text-[#0f3a29] hover:underline cursor-pointer"
                          title="Copy Order ID"
                        >
                          <span>{rechargeModal.orderId}</span>
                          {copiedOrderId ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3 h-3 text-slate-400" />
                          )}
                        </button>
                      </div>
                    )}
                    {rechargeModal.operatorTxId && rechargeModal.operatorTxId !== rechargeModal.orderId && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Operator Tx ID</span>
                        <span className="font-mono font-semibold text-slate-800">{rechargeModal.operatorTxId}</span>
                      </div>
                    )}
                    {(rechargeModal.shopWalletUsed || 0) > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Shopping Wallet</span>
                        <span className="font-semibold text-slate-800 tabular-nums">
                          ₹{Number(rechargeModal.shopWalletUsed).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {(rechargeModal.cashbackUsed || 0) > 0 && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Cashback Wallet Used</span>
                        <span className="font-semibold text-[#a67628] tabular-nums">
                          ₹{Number(rechargeModal.cashbackUsed).toFixed(2)}
                        </span>
                      </div>
                    )}
                    {rechargeModal.timestamp && (
                      <div className="flex items-center justify-between gap-2 border-t border-[#e8e3d5] pt-2">
                        <span className="text-slate-500">Date &amp; Time</span>
                        <span className="font-medium text-slate-700">{rechargeModal.timestamp}</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={resetForAnotherRecharge}
                      className="w-full py-3 px-4 rounded-xl bg-[#0f3a29] hover:bg-[#144732] text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[#fef08a]" />
                      <span>
                        {rechargeModal.phase === 'FAILED' ? 'Try Again' : 'Do Another Recharge'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRechargeModal(null)}
                      className="w-full py-3 px-4 rounded-xl bg-white hover:bg-slate-50 border border-[#d8d1c2] text-slate-800 font-semibold text-xs cursor-pointer transition-colors"
                    >
                      Done / Close
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </form>
  );
}
