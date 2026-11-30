import React from 'react';
import MemberNavbar from '@/components/MemberNavbar';
import AdminViewBanner from '@/components/AdminViewBanner';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { Layers, ArrowLeft, CheckCircle2, Clock, Sparkles, TrendingUp, ShieldCheck } from 'lucide-react';

interface AutoPoolPageProps {
  searchParams?: Promise<{ user?: string; userId?: string }>;
}

export default async function AutoPoolPage(props: AutoPoolPageProps) {
  const resolvedSearchParams = props.searchParams ? await props.searchParams : {};
  const userParam = resolvedSearchParams?.user || resolvedSearchParams?.userId;

  const auth = await getEffectiveMemberAuth(userParam);
  if (!auth) {
    redirect('/login');
  }

  const [user, entries, autopoolTransactions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.userId },
      include: { wallet: true },
    }),
    prisma.autoPoolEntry.findMany({
      where: { userId: auth.userId },
      include: { children: true },
      orderBy: { poolLevel: 'asc' },
    }),
    prisma.walletTransaction.findMany({
      where: {
        wallet: { userId: auth.userId },
        type: 'AUTOPOOL_INCOME',
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    }),
  ]);

  if (!user) {
    redirect('/login');
  }

  if (user.userCode.toUpperCase() === 'DEMO_CUSTOMER') {
    return (
      <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
        <MemberNavbar user={user} />
        <main className="max-w-2xl mx-auto px-4 py-12 flex-1 w-full">
          <div className="bg-white border border-[#e8e3d5] rounded-3xl p-8 text-center shadow-sm space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#eaf5ed] text-[#144732] flex items-center justify-center mx-auto text-3xl">
              🛍️
            </div>
            <h1 className="text-2xl font-black text-[#144732]">
              ग्राहक खाता (Retail Customer Account)
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              आप वर्तमान में एक सामान्य ग्राहक (Customer) के रूप में लॉग इन हैं। यह सेक्शन केवल पंजीकृत डायरेक्ट सेलिंग पार्टनर्स के लिए उपलब्ध है।
            </p>
            <div className="pt-3 flex flex-wrap justify-center gap-3">
              <a
                href="/store"
                className="px-6 py-2.5 rounded-xl bg-[#144732] text-white font-bold text-xs shadow-sm"
              >
                शॉपिंग स्टोर देखें (Browse Store)
              </a>
              <a
                href="/dashboard"
                className="px-6 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-bold text-xs"
              >
                डैशबोर्ड पर वापस जाएं
              </a>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const poolLevels = [
    { level: 1, formula: '2 × ₹100', gross: '₹ 200', upgrade: '₹ 125', net: '₹ 75', req: 2 },
    { level: 2, formula: '4 × ₹125', gross: '₹ 500', upgrade: '₹ 300', net: '₹ 200', req: 4 },
    { level: 3, formula: '8 × ₹300', gross: '₹ 2,400', upgrade: '₹ 1,000', net: '₹ 1,400', req: 8 },
    { level: 4, formula: '16 × ₹1,000', gross: '₹ 16,000', upgrade: '₹ 6,000', net: '₹ 10,000', req: 16 },
    { level: 5, formula: '32 × ₹6,000', gross: '₹ 1,92,000', upgrade: '₹ 75,000', net: '₹ 1,17,000', req: 32 },
    { level: 6, formula: '64 × ₹75,000', gross: '₹ 48,00,000', upgrade: '₹ 10,00,000', net: '₹ 38,00,000', req: 64 },
    { level: 7, formula: '128 × ₹10,00,000', gross: '₹ 12,80,00,000', upgrade: 'NIL (0)', net: '₹ 12,80,00,000', req: 128 },
  ];

  const entryMap = new Map<number, (typeof entries)[0]>();
  for (const e of entries) {
    const current = entryMap.get(e.poolLevel);
    if (!current || (e.isCompleted && !current.isCompleted)) {
      entryMap.set(e.poolLevel, e);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
      {auth.isAdminActive && (
        <AdminViewBanner userCode={user.userCode} userName={user.name} />
      )}
      <MemberNavbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full space-y-8">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] border-2 border-[#d4a359] rounded-3xl p-6 sm:p-8 text-white shadow-xl relative overflow-hidden">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#d4a359]/20 text-[#fef08a] text-xs font-black uppercase tracking-wider mb-2">
                <Sparkles className="w-3.5 h-3.5" />
                Global Community Pool Matrix
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                कम्युनिटी ऑटोपूल रिवार्ड्स (7 लेवल्स)
              </h1>
              <p className="text-xs text-slate-300 mt-1">
                ऑल-इंडिया कम्युनिटी टर्नओवर आधारित स्वतः प्लेसमेंट एवं वॉल्यूम इंसेंटिव चार्ट
              </p>
            </div>

            <div className="text-right">
              <div className="text-xs text-slate-300">AutoPool Reserve Fund</div>
              <div className="text-2xl font-black text-[#fef08a]">
                ₹{(user.wallet?.autoPoolReserve || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {/* AutoPool Entry Status Banner */}
        <div className={`p-4 sm:p-5 rounded-3xl border flex items-center justify-between gap-4 text-xs ${
          user.autoPoolDeducted || entries.length > 0
            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
            : 'bg-amber-50 border-amber-300 text-amber-900'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 font-bold ${
              user.autoPoolDeducted || entries.length > 0
                ? 'bg-emerald-600 text-white'
                : 'bg-amber-500 text-white'
            }`}>
              {user.autoPoolDeducted || entries.length > 0 ? '✓' : 'ℹ'}
            </div>
            <div>
              <div className="font-black text-sm">
                {user.autoPoolDeducted || entries.length > 0
                  ? 'ऑटोपूल सक्रिय (Active in Universal AutoPool)'
                  : 'ऑटोपूल प्रवेश स्थिति: पहली इनकम से ₹100 कटौती पर सक्रिय'}
              </div>
              <div className="text-[11px] opacity-80 mt-0.5">
                {user.autoPoolDeducted || entries.length > 0
                  ? `प्रथम आमदनी से ₹100 ऑटोपूल प्रवेश शुल्क सफलतापूर्वक समायोजित हो चुका है। आप 2x2 ग्लोबल मैट्रिक्स में शामिल हैं।`
                  : `नियम: आपकी पहली आमदनी (मैचिंग/रेफरल इनकम) से ₹100 कटकर स्वतः 2x2 ग्लोबल ऑटोपूल (लेवल 1) में प्लेसमेंट हो जाएगा।`}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider ${
              user.autoPoolDeducted || entries.length > 0
                ? 'bg-emerald-200 text-emerald-900'
                : 'bg-amber-200 text-amber-900'
            }`}>
              {user.autoPoolDeducted || entries.length > 0 ? 'Active' : `₹${user.autoPoolDeductionPaid || 0} / ₹100 Paid`}
            </span>
          </div>
        </div>

        {/* 7 Levels Master Table */}
        <div className="bg-white border border-[#e8e3d5] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h2 className="text-lg font-black text-[#144732]">
              ऑटोपूल स्तर एवं अपग्रेड चार्ट (Levels 1 to 7)
            </h2>
            <span className="text-xs font-bold text-slate-500">
              100% पारदर्शी ऑटो-अपग्रेड सिस्टम
            </span>
          </div>

          <div className="overflow-x-auto w-full max-w-full">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead>
                <tr className="bg-[#144732] text-white uppercase tracking-wider">
                  <th className="py-3 px-4 rounded-l-xl">लेवल (Level)</th>
                  <th className="py-3 px-4">मैट्रिक्स गणना</th>
                  <th className="py-3 px-4">कुल राशि (Gross)</th>
                  <th className="py-3 px-4">अपग्रेड कटौती</th>
                  <th className="py-3 px-4">शुद्ध आमदनी (Net)</th>
                  <th className="py-3 px-4 text-center rounded-r-xl">आपकी स्थिति (Status)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {poolLevels.map((lvl) => {
                  const userEntry = entryMap.get(lvl.level);
                  const isCompleted = userEntry?.isCompleted || false;
                  const inProgress = !!userEntry && !isCompleted;

                  return (
                    <tr key={lvl.level} className="hover:bg-slate-50">
                      <td className="py-4 px-4 font-black text-[#144732]">
                        <span className="px-2.5 py-1 rounded-lg bg-[#eaf5ed] border border-[#144732]/20">
                          Level {lvl.level}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-bold text-slate-800">{lvl.formula}</td>
                      <td className="py-4 px-4 font-bold text-slate-900">{lvl.gross}</td>
                      <td className="py-4 px-4 font-bold text-red-600">{lvl.upgrade}</td>
                      <td className="py-4 px-4 font-black text-emerald-700 text-sm">{lvl.net}</td>
                      <td className="py-4 px-4 text-center">
                        {isCompleted ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Completed
                          </span>
                        ) : inProgress ? (
                          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                            <Clock className="w-3.5 h-3.5" />
                            In Progress ({userEntry.children.length}/{lvl.req})
                          </span>
                        ) : lvl.level === 1 ? (
                          <span className="inline-block px-3 py-1 rounded-full text-[10px] font-bold text-amber-700 bg-amber-50 border border-amber-200">
                            प्रवेश प्रतीक्षित (₹100 आमदनी कटौती)
                          </span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-400">
                            Queued for Upgrade
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Grand Total Bar */}
          <div className="bg-[#144732] rounded-2xl p-6 text-white flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="font-bold text-sm">
              🏆 कम्युनिटी पूल स्तर स्थिति (Community Pool Level Status):
            </div>
            <div className="text-lg sm:text-xl font-black text-[#fef08a]">
              वॉल्यूम व टर्नओवर अनुसार स्तर अपग्रेड
            </div>
          </div>

          {/* Legal Compliance Disclaimer */}
          <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-500 text-center leading-relaxed font-medium">
            * अस्वीकरण (Disclaimer): उपरोक्त तालिका उपभोक्ता संरक्षण (प्रत्यक्ष बिक्री) नियम, 2021 के अनुसार व्यावसायिक टर्नओवर एवं उत्पाद विक्रय पर आधारित संभावित गणना है। संस्था द्वारा कोई भी निश्चित (Fixed) अथवा गारंटीड गैर-व्यावसायिक रिटर्न नहीं दिया जाता है।
          </div>
        </div>

        {/* AutoPool Received Income & Transactions History */}
        <div className="bg-white border border-[#e8e3d5] rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h2 className="text-lg font-black text-[#144732]">
                AutoPool Credit History (ऑटोपूल आमदनी इतिहास)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ऑल-इंडिया स्पिलओवर द्वारा आपके वॉलेट में प्राप्त समस्त ऑटोपूल इनकम का विवरण।
              </p>
            </div>
            <div className="text-xs font-bold text-[#144732] bg-[#eaf5ed] px-3 py-1.5 rounded-xl border border-[#144732]/20">
              Total Credits: {autopoolTransactions.length}
            </div>
          </div>

          {autopoolTransactions.length === 0 ? (
            <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center mx-auto mb-2">
                <Clock className="w-6 h-6" />
              </div>
              <div className="text-sm font-black text-slate-800">
                No AutoPool Income Received Yet
              </div>
              <div className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                जैसे ही राष्ट्रीय स्तर पर नए सदस्य आपके 2x2 मैट्रिक्स में जुड़ेंगे, ऑटोपूल राशि आपके वॉलेट में स्वतः क्रेडिट हो जाएगी।
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto w-full">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200/80 text-slate-500 font-bold uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">#</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Description</th>
                    <th className="py-3 px-4">Reference</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Closing Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {autopoolTransactions.map((tx, idx) => (
                    <tr key={tx.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono font-bold text-slate-400">{idx + 1}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {new Date(tx.createdAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </td>
                      <td className="py-3 px-4 font-bold text-slate-800">
                        {tx.remarks || 'Universal AutoPool Spillover Income'}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                        {tx.referenceId || 'N/A'}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-emerald-600 font-mono text-sm">
                        +₹{tx.amount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-600">
                        ₹{tx.closingBalance.toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
