import React from 'react';
import MemberNavbar from '@/components/MemberNavbar';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyUserToken } from '@/lib/auth/jwt';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  Wallet, 
  TrendingUp, 
  Users, 
  Award, 
  Share2, 
  Copy, 
  CheckCircle2, 
  Clock, 
  Layers, 
  ArrowUpRight,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  Building,
  ArrowLeftRight,
  LogOut,
  Home,
  IndianRupee,
  User,
  GitFork,
  PlusCircle
} from 'lucide-react';
import DashboardCopyBox from './DashboardCopyBox';
import { getSystemSettings } from '@/lib/settings';
import AdminNoticeBanner from '@/components/AdminNoticeBanner';
import AdminPopupModal from '@/components/AdminPopupModal';
import AdminViewBanner from '@/components/AdminViewBanner';
import MemberIncomeAnalytics from '@/components/analytics/MemberIncomeAnalytics';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { getUserTeamCounts, getUserTeamVolumes } from '@/lib/mlm/teamUtils';
import { syncUserRank } from '@/lib/mlm/rankEngine';
import { RAW_INCOME_TRANSACTION_TYPES } from '@/lib/mlm/incomeCategories';

export default async function DashboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ user?: string; userId?: string }>;
}) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const requestedUser = resolvedSearchParams?.user || resolvedSearchParams?.userId;

  const auth = await getEffectiveMemberAuth(requestedUser);
  if (!auth) redirect('/login');

  // Automatically sync rank & credit rank rewards if eligible
  await syncUserRank(auth.userId);

  const [user, settings] = await Promise.all([
    prisma.user.findUnique({
      where: { id: auth.userId },
      include: {
        wallet: true,
        sponsor: { select: { userCode: true, name: true } },
        directReferrals: { select: { id: true, userCode: true, name: true, isActive: true, createdAt: true } },
        orders: { take: 5, orderBy: { createdAt: 'desc' } },
        kycDetail: { select: { status: true, bankName: true } },
      },
    }),
    getSystemSettings(),
  ]);

  if (!user) redirect('/login');

  const wallet = user.wallet || {
    id: '',
    mainBalance: 0,
    p2pBalance: 0,
    shopWalletBalance: 0,
    shoppingBalance: 0,
    holdBalance: 0,
    autoPoolReserve: 0,
    totalEarned: 0,
    totalWithdrawn: 0,
  };

  const isKYCApproved = user.kycDetail?.status === 'APPROVED';

  // Dedicated Retail Customer Dashboard for Google Play Store Review / Demo Customer Account
  if (user.userCode.toUpperCase() === 'DEMO_CUSTOMER') {
    return (
      <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
        {auth.isAdminActive && (
          <AdminViewBanner userCode={user.userCode} userName={user.name} />
        )}
        <MemberNavbar user={user} />

        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6">
          {/* Customer Welcome Banner */}
          <div className="bg-gradient-to-r from-[#144732] via-[#1a5b40] to-[#0b2b1e] rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border border-[#d4a359]/30">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#fef08a] text-xs font-black uppercase tracking-wider mb-2">
                <ShoppingBag className="w-3.5 h-3.5" />
                Retail Customer Account
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                नमस्ते, {user.name} 👋
              </h1>
              <p className="text-xs sm:text-sm text-slate-200 mt-1">
                SGM Mart पर आपकी स्मार्ट शॉपिंग, ऑर्डर्स और कैशबैक वॉलेट का विवरण।
              </p>
            </div>
            <Link
              href="/store"
              className="px-6 py-3 rounded-2xl bg-gradient-to-r from-[#d4a359] via-[#fef08a] to-[#bc853c] text-[#0b2b1e] font-black text-xs sm:text-sm shadow-md hover:opacity-95 transition-all flex items-center gap-2 shrink-0"
            >
              <span>शॉपिंग स्टोर देखें (Shop Now)</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
          </div>

          {/* Customer Quick Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-3xl border border-[#e8e3d5] shadow-sm">
              <div className="text-xs font-bold text-slate-500">शॉपिंग व कैशबैक वॉलेट</div>
              <div className="text-2xl font-black text-[#144732] mt-1">
                ₹{wallet.shoppingBalance.toFixed(2)}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold mt-1">
                चेकआउट पर उपयोग हेतु उपलब्ध
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-[#e8e3d5] shadow-sm">
              <div className="text-xs font-bold text-slate-500">कुल ऑर्डर्स (Total Orders)</div>
              <div className="text-2xl font-black text-[#144732] mt-1">
                {user.orders.length}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold mt-1">
                ऑर्डर हिस्ट्री व ट्रैकिंग
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-[#e8e3d5] shadow-sm">
              <div className="text-xs font-bold text-slate-500">डिलीवरी पता (Delivery Address)</div>
              <div className="text-sm font-black text-slate-800 mt-1 truncate">
                {user.city || 'Kawardha'}, {user.state || 'Chhattisgarh'}
              </div>
              <div className="text-[11px] text-slate-500 font-semibold mt-1 truncate">
                {user.addressLine || 'Address saved on profile'}
              </div>
            </div>

            <div className="bg-white p-5 rounded-3xl border border-[#e8e3d5] shadow-sm">
              <div className="text-xs font-bold text-slate-500">खाता स्थिति (Account Status)</div>
              <div className="text-lg font-black text-emerald-700 mt-1 flex items-center gap-1.5">
                <CheckCircle2 className="w-5 h-5" />
                Verified Customer
              </div>
              <div className="text-[11px] text-slate-500 font-semibold mt-1">
                Mobile: {user.mobile}
              </div>
            </div>
          </div>

          {/* Quick E-Commerce Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            <Link
              href="/store"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-[#144732] shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#eaf5ed] text-[#144732] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-[#144732]">उत्पाद स्टोर (Browse Store)</h3>
              <p className="text-xs text-slate-500 mt-1">
                किचन, हेल्थ, पर्सनल केयर और दैनिक उपयोग के सभी उत्पाद खरीदें।
              </p>
            </Link>

            <Link
              href="/orders"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-[#92580a] shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#fdfaf3] text-[#92580a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Clock className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-[#92580a]">मेरे ऑर्डर्स (My Orders)</h3>
              <p className="text-xs text-slate-500 mt-1">
                अपने सभी शॉपिंग ऑर्डर्स, इनवॉइस और लाइव डिलीवरी स्थिति देखें।
              </p>
            </Link>

            <Link
              href="/wallet"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-emerald-600 shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <Wallet className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-emerald-800">शॉपिंग वॉलेट (Wallet)</h3>
              <p className="text-xs text-slate-500 mt-1">
                अपना कैशबैक बैलेंस, रिवार्ड पॉइंट्स और ट्रांजेक्शन हिस्ट्री देखें।
              </p>
            </Link>

            <Link
              href="/cart"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-blue-600 shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-blue-900">शॉपिंग कार्ट (Shopping Cart)</h3>
              <p className="text-xs text-slate-500 mt-1">
                कार्ट में जोड़े गए उत्पाद देखें और सुरक्षित चेकआउट पूरा करें।
              </p>
            </Link>

            <Link
              href="/profile/edit"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-slate-700 shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <User className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-slate-800">प्रोफाइल एवं पता (My Profile)</h3>
              <p className="text-xs text-slate-500 mt-1">
                नाम, ईमेल, मोबाइल नंबर, डिलीवरी पता और पासवर्ड अपडेट करें।
              </p>
            </Link>

            <Link
              href="/support"
              className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-[#144732] shadow-sm hover:shadow-md transition-all group block"
            >
              <div className="w-12 h-12 rounded-2xl bg-[#eaf5ed] text-[#144732] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="font-black text-base text-[#144732]">ग्राहक सहायता (24x7 Support)</h3>
              <p className="text-xs text-slate-500 mt-1">
                ऑर्डर, डिलीवरी या किसी भी सहायता के लिए सपोर्ट टिकट दर्ज करें।
              </p>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  // Live Incomes & Team Analytics matching Member Portal Mobile View
  const [walletTransactions, teamCounts, teamVolumes, userPaidOrders] = await Promise.all([
    user.wallet?.id
      ? prisma.walletTransaction.findMany({
          where: {
            walletId: user.wallet.id,
            walletScope: 'MAIN',
            type: { in: [...RAW_INCOME_TRANSACTION_TYPES] as any },
          },
          select: { type: true, amount: true, referenceId: true, remarks: true, createdAt: true },
          orderBy: { createdAt: 'desc' },
        })
      : Promise.resolve([]),
    getUserTeamCounts(user.id),
    getUserTeamVolumes(user.id),
    prisma.order.findMany({
      where: {
        OR: [
          { userId: user.id },
          { targetUserCode: user.userCode },
        ],
        paymentStatus: 'PAID',
        orderStatus: { not: 'CANCELLED' },
      },
      select: { userId: true, totalPV: true, totalBV: true, totalDp: true, isActivation: true },
      orderBy: { createdAt: 'desc' },
    }),
  ]);

  // Compute active package PV bought
  const activationOrder = userPaidOrders.find((o) => o.isActivation || o.totalPV >= 100);
  const totalPersonalPV = userPaidOrders.reduce((sum, o) => sum + (o.totalPV || 0), 0);
  const activePackagePV = activationOrder?.totalPV || (user.isActive ? Math.max(100, totalPersonalPV) : 0);

  // Compute Self Repurchase Volume (BV) and Total Repurchased Amount (Excluding Activation orders)
  const selfRepurchaseOrders = userPaidOrders.filter(
    (o) => o.userId === user.id && !o.isActivation
  );
  const selfRepurchaseBV = selfRepurchaseOrders.reduce((sum, o) => sum + (o.totalBV || 0), 0);
  const selfRepurchaseAmount = selfRepurchaseOrders.reduce((sum, o) => sum + (o.totalDp || 0), 0);
  const selfRepurchaseCount = selfRepurchaseOrders.length;

  const getSum = (typeList: string[]) => {
    return walletTransactions
      .filter((t) => typeList.includes(t.type) && t.amount > 0)
      .reduce((sum, t) => sum + t.amount, 0);
  };

  const selfRepurchaseIncomeSum = walletTransactions
    .filter((t) => t.type === 'REPURCHASE_TEAM' && t.amount > 0 && t.referenceId?.startsWith('SELF_REP|'))
    .reduce((sum, t) => sum + t.amount, 0);

  const teamRepurchaseIncomeSum = walletTransactions
    .filter((t) => t.type === 'REPURCHASE_TEAM' && t.amount > 0 && !t.referenceId?.startsWith('SELF_REP|'))
    .reduce((sum, t) => sum + t.amount, 0);

  const isTeamRechargeTx = (t: { type: string; referenceId: string | null; remarks: string | null }) =>
    (t.type === 'MOBILE_RECHARGE_CASHBACK' || t.type === 'DTH_RECHARGE_CASHBACK') &&
    (Boolean(t.referenceId && /_L\d+$/i.test(t.referenceId)) ||
      Boolean(t.remarks && /team recharge|level\s+\d+\s+team/i.test(t.remarks)));

  const selfRechargeCommissionSum = walletTransactions
    .filter(
      (t) =>
        (t.type === 'MOBILE_RECHARGE_CASHBACK' || t.type === 'DTH_RECHARGE_CASHBACK') &&
        t.amount > 0 &&
        !isTeamRechargeTx(t)
    )
    .reduce((sum, t) => sum + t.amount, 0);

  const teamRechargeCommissionSum = walletTransactions
    .filter((t) => t.amount > 0 && isTeamRechargeTx(t))
    .reduce((sum, t) => sum + t.amount, 0);

  const directTeamCount = teamCounts.directTeamCount;
  const totalTeamCount = teamCounts.totalTeamCount;

  const performanceCards = [
    { label: 'Active Package', value: user.isActive ? `${activePackagePV} PV` : '0 PV (Inactive)', gradient: 'from-[#059669] to-[#047857]', icon: Award },
    { label: 'Total Team', value: String(totalTeamCount), gradient: 'from-[#06b6d4] to-[#2563eb]', icon: Users },
    { label: 'Total Direct Team', value: `${directTeamCount} (${teamCounts.activeDirectCount} Active)`, gradient: 'from-[#f43f5e] to-[#e11d48]', icon: User },
    { label: 'Left Team / Right Team', value: `${teamCounts.leftTeamCount} L : ${teamCounts.rightTeamCount} R`, gradient: 'from-[#0d9488] to-[#0f766e]', icon: GitFork },
    { label: 'Left PV / Right PV', value: `${teamVolumes.totalLeftPV} L : ${teamVolumes.totalRightPV} R`, gradient: 'from-[#059669] to-[#047857]', icon: Award },
    { label: 'Left BV / Right BV', value: `${teamVolumes.leftBV} L : ${teamVolumes.rightBV} R`, gradient: 'from-[#0891b2] to-[#0e7490]', icon: ShoppingBag },
    { label: 'Self Repurchase BV', value: `${selfRepurchaseBV.toLocaleString('en-IN')} BV (₹${selfRepurchaseAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })})`, gradient: 'from-[#7c3aed] to-[#9333ea]', icon: ShoppingBag },
    { label: 'Award & Reward Income', value: `₹${getSum(['AWARD_REWARD']).toFixed(2)}`, gradient: 'from-[#f59e0b] to-[#d97706]', icon: Award },
    { label: 'Total Direct Income', value: `₹${getSum(['DIRECT_REFERRAL']).toFixed(2)}`, gradient: 'from-[#3b82f6] to-[#4f46e5]', icon: User },
    { label: 'Matching Income', value: `₹${getSum(['BINARY_MATCHING']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: User },
    { label: 'Direct Sponsor Income', value: `₹${getSum(['SPONSOR_ROYALTY']).toFixed(2)}`, gradient: 'from-[#f43f5e] to-[#ea580c]', icon: TrendingUp },
    { label: 'Autopool Income', value: `₹${getSum(['AUTOPOOL_INCOME']).toFixed(2)}`, gradient: 'from-[#f43f5e] to-[#ec4899]', icon: TrendingUp },
    { label: 'Leadership Income', value: `₹${getSum(['LEADERSHIP_CTO']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Repurchase Income', value: `₹${selfRepurchaseIncomeSum.toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Repurchase Matching Income', value: `₹${teamRepurchaseIncomeSum.toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Self Recharge Commission', value: `₹${selfRechargeCommissionSum.toFixed(2)}`, gradient: 'from-[#16a34a] to-[#059669]', icon: IndianRupee },
    { label: 'Team Recharge Commission (20 Lvl)', value: `₹${teamRechargeCommissionSum.toFixed(2)}`, gradient: 'from-[#0d9488] to-[#0f766e]', icon: IndianRupee },
    { label: 'Retail Profit', value: `₹${getSum(['RETAIL_PROFIT']).toFixed(2)}`, gradient: 'from-[#059669] to-[#047857]', icon: IndianRupee },
    { label: 'CTO Income', value: `₹${getSum(['COMPANY_CTO']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Mobile Fund', value: `₹${getSum(['MOBILE_FUND']).toFixed(2)}`, gradient: 'from-[#7c3aed] to-[#6d28d9]', icon: IndianRupee },
    { label: 'Bike Fund', value: `₹${getSum(['BIKE_FUND']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Car Fund', value: `₹${getSum(['CAR_FUND']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'House Fund', value: `₹${getSum(['HOUSE_FUND']).toFixed(2)}`, gradient: 'from-[#6366f1] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Total Income', value: `₹${wallet.totalEarned.toFixed(2)}`, gradient: 'from-[#4f46e5] to-[#7c3aed]', icon: IndianRupee },
    { label: 'Cash Wallet Balance', value: `₹${wallet.mainBalance.toFixed(2)}`, gradient: 'from-[#06b6d4] to-[#0284c7]', icon: IndianRupee },
  ];

  const serializedIncomeTxs = walletTransactions.map((t) => ({
    type: t.type,
    amount: t.amount,
    referenceId: t.referenceId,
    remarks: t.remarks,
    createdAt: t.createdAt.toISOString(),
  }));

  const pvTotalForBar = Math.max(1, teamVolumes.totalLeftPV + teamVolumes.totalRightPV);
  const leftPvPct = Math.round((teamVolumes.totalLeftPV / pvTotalForBar) * 100);
  const rightPvPct = 100 - leftPvPct;

  return (
    <div className="min-h-screen bg-[#f6f4ee] text-slate-800 font-sans flex flex-col">
      {auth.isAdminActive && (
        <AdminViewBanner userCode={user.userCode} userName={user.name} />
      )}
      <MemberNavbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7 flex-1 w-full space-y-6">
        {/* Admin Notice Banner (If enabled by Admin) */}
        {settings.noticeEnabled && (
          <AdminNoticeBanner
            enabled={settings.noticeEnabled}
            type={settings.noticeType}
            title={settings.noticeTitle}
            text={settings.noticeText}
            link={settings.noticeLink}
          />
        )}

        {/* Global Popup Modal for Members */}
        {settings.popupEnabled && (settings.popupTarget === 'ALL' || settings.popupTarget === 'MEMBERS') && (
          <AdminPopupModal
            enabled={settings.popupEnabled}
            title={settings.popupTitle}
            content={settings.popupContent}
            imageUrl={settings.popupImageUrl}
            buttonText={settings.popupButtonText}
            buttonLink={settings.popupButtonLink}
            updatedAt={settings.updatedAt}
          />
        )}

        {/* Executive Member Identity Header */}
        <section className="bg-[#0f3a29] border border-[#c89a49]/40 rounded-2xl p-5 sm:p-7 text-white shadow-sm w-full max-w-full">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-5 w-full min-w-0">
            <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 w-full min-w-0">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/10 border border-[#c89a49]/60 flex items-center justify-center font-bold text-xl text-[#fef08a] shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight break-words">
                    {user.name}
                  </h1>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border ${
                      user.isActive
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-400/30'
                        : 'bg-amber-500/20 text-amber-200 border-amber-400/30'
                    }`}
                  >
                    {user.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                <div className="text-xs text-slate-300 mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span>
                    ID: <strong className="text-[#fef08a] font-mono">{user.userCode}</strong>
                  </span>
                  <Link
                    href="/rewards"
                    className="inline-flex items-center gap-1 hover:text-white text-emerald-200 font-medium"
                  >
                    <Award className="w-3.5 h-3.5 text-[#c89a49]" />
                    <span>{user.rank.replace(/_/g, ' ')}</span>
                  </Link>
                  <span className="tabular-nums">
                    Pkg: <strong className="text-white">{user.isActive ? `${activePackagePV} PV` : '0 PV'}</strong>
                  </span>
                  <span>
                    KYC:{' '}
                    <strong className={isKYCApproved ? 'text-emerald-300' : 'text-amber-300'}>
                      {user.kycDetail?.status || 'NOT SUBMITTED'}
                    </strong>
                  </span>
                  {user.sponsor && (
                    <span className="text-slate-300/90">
                      Sponsor: {user.sponsor.name} ({user.sponsor.userCode})
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Clean Quick Actions */}
            <div className="grid grid-cols-2 lg:flex lg:flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
              <Link
                href="/wallet?action=add-fund"
                className="px-3.5 py-2.5 rounded-xl bg-[#c89a49] hover:bg-[#b58738] text-[#0b2b1e] font-bold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <PlusCircle className="w-3.5 h-3.5 shrink-0" />
                <span>Add Fund</span>
              </Link>
              <Link
                href="/recharge"
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <Smartphone className="w-3.5 h-3.5 text-[#fef08a] shrink-0" />
                <span>Recharge</span>
              </Link>
              <Link
                href="/wallet"
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <Wallet className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                <span>Wallets</span>
              </Link>
              <Link
                href="/kyc"
                className="px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white font-semibold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <Building className="w-3.5 h-3.5 text-slate-200 shrink-0" />
                <span>Bank &amp; KYC</span>
              </Link>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <DashboardCopyBox userCode={user.userCode} />
            </div>
            <div className="flex items-center gap-5 text-xs shrink-0 pt-2 lg:pt-0 border-t lg:border-t-0 border-white/10">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">All-Time Earned</div>
                <div className="text-lg font-bold text-[#fef08a] tabular-nums">
                  ₹{wallet.totalEarned.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Total Team</div>
                <div className="text-lg font-bold text-white tabular-nums">
                  {totalTeamCount.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="h-8 w-px bg-white/15" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Direct</div>
                <div className="text-lg font-bold text-white tabular-nums">
                  {directTeamCount}
                  <span className="text-[11px] font-medium text-emerald-300 ml-1">
                    ({teamCounts.activeDirectCount})
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 5-Wallet Strip (Clean Hairline Financial Cards) */}
        <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
          <Link
            href="/payout"
            className="bg-white border border-[#e4dfd3] hover:border-[#144732] rounded-2xl p-4 shadow-xs transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Main Wallet</span>
              <Wallet className="w-3.5 h-3.5 text-[#144732]" />
            </div>
            <div className="text-xl font-bold text-[#0f3a29] mt-2 tabular-nums">
              ₹{wallet.mainBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Bank payout &amp; transfer</div>
          </Link>

          <Link
            href="/wallet"
            className="bg-white border border-[#e4dfd3] hover:border-[#a67628] rounded-2xl p-4 shadow-xs transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>P2P Wallet</span>
              <ArrowLeftRight className="w-3.5 h-3.5 text-[#a67628]" />
            </div>
            <div className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
              ₹{wallet.p2pBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Transfers &amp; activation</div>
          </Link>

          <Link
            href="/recharge"
            className="bg-white border border-[#e4dfd3] hover:border-[#0f766e] rounded-2xl p-4 shadow-xs transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Shopping Wallet</span>
              <Smartphone className="w-3.5 h-3.5 text-[#0f766e]" />
            </div>
            <div className="text-xl font-bold text-[#0f766e] mt-2 tabular-nums">
              ₹{(wallet.shopWalletBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">Store &amp; live recharge</div>
          </Link>

          <Link
            href="/store"
            className="bg-white border border-[#e4dfd3] hover:border-[#b45309] rounded-2xl p-4 shadow-xs transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>Cashback Wallet</span>
              <ShoppingBag className="w-3.5 h-3.5 text-[#b45309]" />
            </div>
            <div className="text-xl font-bold text-[#a67628] mt-2 tabular-nums">
              ₹{wallet.shoppingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">5% repurchase &amp; 1×/mo recharge</div>
          </Link>

          <Link
            href="/autopool"
            className="col-span-2 md:col-span-1 bg-white border border-[#e4dfd3] hover:border-slate-400 rounded-2xl p-4 shadow-xs transition-colors flex flex-col justify-between"
          >
            <div className="flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-slate-500">
              <span>AutoPool Reserve</span>
              <Layers className="w-3.5 h-3.5 text-slate-600" />
            </div>
            <div className="text-xl font-bold text-slate-900 mt-2 tabular-nums">
              ₹{wallet.autoPoolReserve.toLocaleString('en-IN')}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">7-level 2×2 matrix reserve</div>
          </Link>
        </section>

        {/* Interactive Income Analytics: Daily / Weekly / Monthly / All-Time + Graphs + Categorized Grid */}
        <MemberIncomeAnalytics transactions={serializedIncomeTxs} />

        {/* Binary Team Volume & Self Repurchase Panel */}
        <section className="bg-white border border-[#e4dfd3] rounded-2xl p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0f3a29] tracking-tight">
                Team Volume &amp; Repurchase Summary
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                लेफ्ट-राइट PV/BV स्थिति व स्वयं की रीपरचेस खरीदारी ({teamVolumes.totalMatchedPV.toLocaleString('en-IN')} PV matched)
              </p>
            </div>
            <Link
              href="/genealogy/binary"
              className="text-xs font-semibold text-[#144732] hover:underline self-start sm:self-auto"
            >
              Open Binary Tree →
            </Link>
          </div>

          {/* Left vs Right PV Balance Bar */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
              <span>Left Leg: {teamVolumes.totalLeftPV.toLocaleString('en-IN')} PV ({teamCounts.leftTeamCount})</span>
              <span>Right Leg: {teamVolumes.totalRightPV.toLocaleString('en-IN')} PV ({teamCounts.rightTeamCount})</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-[#ede9df] overflow-hidden flex">
              <div className="bg-[#144732] h-full transition-all" style={{ width: `${leftPvPct}%` }} />
              <div className="bg-[#c89a49] h-full transition-all" style={{ width: `${rightPvPct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e8e3d5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#0f3a29]">Left Team</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 tabular-nums">
                  {teamCounts.leftTeamCount} members
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {teamVolumes.totalLeftPV.toLocaleString('en-IN')} <span className="text-xs font-semibold text-slate-500">PV</span>
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Carry: {teamVolumes.leftCarryPV.toLocaleString('en-IN')} PV · BV: {teamVolumes.leftBV.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e8e3d5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#a67628]">Right Team</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 tabular-nums">
                  {teamCounts.rightTeamCount} members
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {teamVolumes.totalRightPV.toLocaleString('en-IN')} <span className="text-xs font-semibold text-slate-500">PV</span>
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Carry: {teamVolumes.rightCarryPV.toLocaleString('en-IN')} PV · BV: {teamVolumes.rightBV.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e8e3d5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">Self Repurchase</span>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-200/70 text-slate-700 tabular-nums">
                  {selfRepurchaseCount} orders
                </span>
              </div>
              <div>
                <div className="text-2xl font-bold text-slate-900 tabular-nums">
                  {selfRepurchaseBV.toLocaleString('en-IN')} <span className="text-xs font-semibold text-slate-500">BV</span>
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Amount: ₹{selfRepurchaseAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })} · 10% Self BV
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#faf9f5] border border-[#e8e3d5] space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">Matched &amp; Team BV</span>
                <Award className="w-3.5 h-3.5 text-[#a67628]" />
              </div>
              <div>
                <div className="text-2xl font-bold text-[#0f3a29] tabular-nums">
                  {teamVolumes.totalMatchedPV.toLocaleString('en-IN')} <span className="text-xs font-semibold text-slate-500">PV</span>
                </div>
                <div className="text-[11px] text-slate-500 tabular-nums">
                  Team BV: {teamVolumes.totalTeamBV.toLocaleString('en-IN')} · Match Paid: ₹{getSum(['BINARY_MATCHING']).toFixed(2)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Quick Navigation Strip */}
        <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {[
            { href: '/rewards', title: 'Rank & Rewards', desc: '15 ranks & 4 funds', icon: Award },
            { href: '/genealogy/binary', title: 'Binary Tree', desc: 'Left & right network', icon: GitFork },
            { href: '/autopool', title: 'AutoPool Status', desc: '2×2 matrix positions', icon: Layers },
            { href: '/payout', title: 'Payout & Ledger', desc: 'Withdrawals & summary', icon: Wallet },
            { href: '/recharge', title: 'Mobile & DTH', desc: 'Live recharge portal', icon: Smartphone, live: true },
          ].map((nav) => {
            const Icon = nav.icon;
            return (
              <Link
                key={nav.href}
                href={nav.href}
                className="p-4 rounded-2xl bg-white border border-[#e4dfd3] hover:border-[#144732]/60 shadow-xs transition-all group flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-[#f3f0e8] group-hover:bg-[#0f3a29] text-[#0f3a29] group-hover:text-[#fef08a] flex items-center justify-center transition-colors">
                    <Icon className="w-4 h-4" />
                  </div>
                  {nav.live && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 uppercase">
                      Live
                    </span>
                  )}
                </div>
                <div>
                  <div className="font-bold text-xs text-slate-900">{nav.title}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{nav.desc}</div>
                </div>
              </Link>
            );
          })}
        </section>

        {/* Recent Orders Section */}
        <section className="bg-white border border-[#e4dfd3] rounded-2xl p-5 sm:p-6 shadow-xs">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <h2 className="text-sm sm:text-base font-bold text-[#0f3a29]">
              Recent Purchases (हाल के ऑर्डर्स)
            </h2>
            <Link href="/store" className="text-xs font-semibold text-[#144732] hover:underline">
              New Order →
            </Link>
          </div>

          {user.orders.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500">
              अभी तक कोई ऑर्डर नहीं किया गया है।
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {user.orders.map((ord) => (
                <div key={ord.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                  <div className="min-w-0 flex-1">
                    <Link href={`/orders/${ord.orderNumber}`} className="font-mono font-bold text-[#0f3a29] hover:underline truncate block">
                      {ord.orderNumber}
                    </Link>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {new Date(ord.createdAt).toLocaleDateString('en-IN', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })}{' '}
                      · {ord.paymentMethod}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-bold text-slate-900 tabular-nums">₹{ord.totalDp.toLocaleString('en-IN')}</div>
                    <span className="inline-block mt-0.5 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      {ord.orderStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
