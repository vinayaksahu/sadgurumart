import React from 'react';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { Zap, Sparkles, Wallet } from 'lucide-react';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';
import RechargeActionForm from '@/app/recharge/RechargeActionForm';
import PendingStatusButton from '@/app/recharge/PendingStatusButton';
import { getSystemSettings } from '@/lib/settings';
import { normalizeRechargeConfig } from '@/lib/rechargeConfig';
import { evaluateRechargeCashbackEligibility } from '@/lib/rechargePolicy';
import { reconcileUserPendingRecharges } from '@/lib/mlm/rechargeReconciler';

export const dynamic = 'force-dynamic';

interface AppRechargePageProps {
  searchParams?: Promise<{ type?: string }>;
}

export default async function AppRechargePage(props: AppRechargePageProps) {
  const auth = await getEffectiveMemberAuth();
  if (!auth) {
    redirect('/app/login');
  }

  const resolvedParams = props.searchParams ? await props.searchParams : {};
  const initialServiceType =
    resolvedParams?.type?.toUpperCase() === 'DTH' ? 'DTH_RECHARGE' : 'MOBILE_RECHARGE';

  // Automatically sync any PENDING recharges with KwikAPI
  await reconcileUserPendingRecharges(auth.userId);

  const [user, recharges, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.userId },
      include: { wallet: true },
    }),
    prisma.utilityRecharge.findMany({
      where: { userId: auth.userId },
      take: 10,
      orderBy: { createdAt: 'desc' },
    }),
    getSystemSettings(),
  ]);

  if (!user) {
    redirect('/app/login');
  }

  const rechargeConfig = normalizeRechargeConfig((settings as any)?.rechargeCommissionConfig);
  const cashbackEligibility = await evaluateRechargeCashbackEligibility({
    walletId: user.wallet?.id,
    policy: rechargeConfig.cashbackPolicy,
  });

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader
        title="Mobile & DTH Recharge"
        subtitle="हर रिचार्ज पर 2.50% तुरंत कैशबैक"
        backHref="/app"
      />

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-4">
        {/* Wallet Balance & Cashback Highlight */}
        <div className="bg-gradient-to-br from-[#144732] to-[#0b2b1e] text-white rounded-3xl p-4 shadow-md border border-[#d4a359]/40 flex items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#d4a359]/20 text-[#fef08a] text-[10px] font-black uppercase tracking-wider mb-1.5">
              <Zap className="w-3 h-3" />
              <span>2.50% Cashback</span>
            </div>
            <div className="text-xs text-slate-200 font-medium flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-[#fef08a]" />
              <span>Shopping Wallet Balance</span>
            </div>
            <div className="text-xl font-black text-white mt-0.5">
              ₹{(user.wallet?.shopWalletBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
          </div>

          <div className="text-right text-[11px] text-[#fef08a] font-bold flex items-center gap-1.5 bg-white/10 px-3 py-2 rounded-2xl shrink-0">
            <Sparkles className="w-4 h-4 shrink-0" />
            <span className="leading-tight">
              24×7<br />Instant
            </span>
          </div>
        </div>

        {/* Recharge Form */}
        <div className="bg-white border border-slate-100 rounded-3xl p-4 sm:p-6 shadow-sm">
          <RechargeActionForm
            initialServiceType={initialServiceType}
            rechargeConfig={rechargeConfig}
            shopWalletBalance={user.wallet?.shopWalletBalance || 0}
            mainBalance={user.wallet?.mainBalance || 0}
            shoppingBalance={user.wallet?.shoppingBalance || 0}
            cashbackEligibility={cashbackEligibility}
          />
        </div>

        {/* Recent Recharge History */}
        <div className="bg-white border border-slate-100 rounded-3xl p-4 sm:p-6 shadow-sm">
          <h2 className="text-sm font-black text-[#144732] pb-2.5 mb-3 border-b border-slate-100">
            हाल के रिचार्ज इतिहास (Recent Recharges)
          </h2>

          {recharges.length === 0 ? (
            <div className="py-5 text-center text-xs text-slate-400">
              अभी तक कोई रिचार्ज नहीं किया गया है।
            </div>
          ) : (
            <div className="space-y-2.5">
              {recharges.map((rc) => (
                <div
                  key={rc.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f4f6f9] border border-slate-100 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-black text-slate-900 truncate">
                      {rc.operatorName} • {rc.targetNumber}
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5 font-mono tabular-nums">
                      {rc.serviceType === 'MOBILE_RECHARGE' ? 'मोबाइल' : 'डीटीएच'} •{' '}
                      {new Date(rc.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        timeZone: 'Asia/Kolkata',
                      })}{' '}
                      {new Date(rc.createdAt).toLocaleTimeString('en-GB', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                        hour12: false,
                        timeZone: 'Asia/Kolkata',
                      })}
                    </div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end">
                    <div className="font-black text-slate-900 tabular-nums">₹{rc.rechargeAmount}</div>
                    <div className="text-[10px] font-bold text-emerald-700 tabular-nums">
                      +₹{rc.cashbackEarned.toFixed(2)}
                    </div>
                    <span
                      className={`inline-block mt-0.5 px-2 py-0.5 rounded-full text-[9px] font-bold ${
                        rc.status === 'SUCCESS'
                          ? 'bg-emerald-100 text-emerald-800'
                          : rc.status === 'FAILED'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {rc.status}
                    </span>
                    {rc.status === 'PENDING' && <PendingStatusButton rechargeId={rc.id} />}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <AppBottomNav />
    </div>
  );
}
