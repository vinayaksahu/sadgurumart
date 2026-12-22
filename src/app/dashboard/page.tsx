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
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { getUserTeamCounts, getUserTeamVolumes } from '@/lib/mlm/teamUtils';
import { syncUserRank } from '@/lib/mlm/rankEngine';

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
          where: { walletId: user.wallet.id, walletScope: 'MAIN' },
          select: { type: true, amount: true, referenceId: true, remarks: true },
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

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
      {auth.isAdminActive && (
        <AdminViewBanner userCode={user.userCode} userName={user.name} />
      )}
      <MemberNavbar user={user} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full space-y-6 sm:space-y-8">
        {/* Dashboard Top Greeting Banner (Matches Member Portal Mobile UI) */}
        <div className="bg-gradient-to-r from-[#d9381e] via-[#e25822] to-[#ea580c] rounded-3xl p-5 sm:p-6 text-white shadow-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black tracking-tight">Dashboard</h1>
            <p className="text-xs sm:text-sm text-white/95 font-medium mt-0.5">Welcome, {user.name} ({user.userCode})</p>
          </div>
          <div className="text-xs font-bold bg-white/20 px-3 py-1.5 rounded-xl text-white flex items-center gap-1.5 shadow-xs">
            <Home className="w-4 h-4" />
            <span>&gt; Dashboard</span>
          </div>
        </div>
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

        {/* User Identity & Rank Header */}
        <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] border-2 border-[#d4a359] rounded-3xl p-5 sm:p-8 text-white shadow-xl relative overflow-hidden w-full max-w-full">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 relative z-10 w-full min-w-0">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 w-full min-w-0">
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/10 border-2 border-[#d4a359] flex items-center justify-center font-black text-2xl text-[#fef08a] shadow-md shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1 w-full">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <h1 className="text-xl sm:text-3xl font-black tracking-tight break-words">{user.name}</h1>
                  <span className={`px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-xs font-black uppercase tracking-wider ${
                    user.isActive ? 'bg-emerald-500 text-white' : 'bg-amber-500 text-slate-900'
                  }`}>
                    {user.isActive ? 'Active Member' : 'Pending Activation'}
                  </span>
                </div>
                <div className="text-xs text-slate-300 font-semibold mt-1.5 flex flex-wrap items-center gap-2 sm:gap-3">
                  <span>Member ID: <strong className="text-[#fef08a] font-mono">{user.userCode}</strong></span>
                  <span>•</span>
                  <Link
                    href="/rewards"
                    className="inline-flex items-center gap-1 hover:underline text-emerald-300 group font-bold"
                    title="View Rank & Lifestyle Rewards"
                  >
                    <Award className="w-3.5 h-3.5 text-[#fef08a]" />
                    <span>Rank: <strong className="text-[#fef08a]">{user.rank.replace('_', ' ')}</strong> (रिवार्ड्स देखें →)</span>
                  </Link>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-white/10 text-[#fef08a] border border-[#d4a359]/30 font-bold">
                    <span>Package:</span>
                    <strong className="text-white font-mono font-black">{user.isActive ? `${activePackagePV} PV` : 'None (Inactive)'}</strong>
                  </span>
                  <span>•</span>
                  <span>KYC: <strong className={isKYCApproved ? 'text-emerald-300' : 'text-amber-300'}>
                    {user.kycDetail?.status || 'NOT SUBMITTED'}
                  </strong></span>
                  {user.sponsor && (
                    <>
                      <span>•</span>
                      <span>Sponsor: {user.sponsor.name} ({user.sponsor.userCode})</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-center gap-2.5 sm:gap-3 w-full lg:w-auto">
              <Link
                href="/wallet?action=add-fund"
                className="w-full lg:w-auto px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-black text-xs transition-transform hover:scale-[1.02] flex items-center justify-center gap-2 shadow-xl border border-emerald-300 text-center"
              >
                <PlusCircle className="w-4 h-4 text-emerald-100 shrink-0" />
                <span>फ़ंड जोड़ें (Add Fund via UPI / Bank)</span>
              </Link>
              <Link
                href="/wallet"
                className="w-full lg:w-auto px-4 py-2.5 sm:px-5 sm:py-3 rounded-2xl bg-[#d4a359] hover:bg-[#bc853c] text-[#0b2b1e] font-black text-xs transition-colors flex items-center justify-center gap-2 shadow-md text-center"
              >
                <Wallet className="w-4 h-4 text-[#0b2b1e] shrink-0" />
                <span>वॉलेट हब व P2P (Wallet Hub)</span>
              </Link>
              <Link
                href="/orders"
                className="w-full lg:w-auto px-4 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <ShoppingBag className="w-4 h-4 text-[#fef08a] shrink-0" />
                <span>My Orders</span>
              </Link>
              <Link
                href="/kyc"
                className="w-full lg:w-auto px-4 py-2.5 sm:px-4 sm:py-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 text-center"
              >
                <Building className="w-4 h-4 text-[#fef08a] shrink-0" />
                <span>Bank & KYC</span>
              </Link>
            </div>
          </div>

          {/* Referral Link Copy Bar */}
          <div className="mt-5 pt-4 sm:mt-6 sm:pt-5 border-t border-white/10 w-full min-w-0">
            <DashboardCopyBox userCode={user.userCode} />
          </div>
        </div>

        {/* Performance & Live Incomes Section (1-Column on Mobile, responsive grid on desktop) */}
        <div>
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <h2 className="text-base sm:text-lg font-black text-slate-800 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-[#144732]" />
              <span>लाइव इनकम व टीम परफॉरमेंस (Live Incomes & Team)</span>
            </h2>
            <Link href="/payout" className="text-xs font-bold text-[#144732] hover:underline">
              विस्तृत लेजर देखें →
            </Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
            {performanceCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="bg-white rounded-2xl p-4 sm:p-5 shadow-xs border border-slate-100 flex items-center gap-4 hover:shadow-md transition-all group"
                >
                  <div
                    className={`w-12 h-12 rounded-2xl bg-gradient-to-br ${card.gradient} flex items-center justify-center text-white shadow-sm shrink-0 group-hover:scale-105 transition-transform`}
                  >
                    <Icon className="w-6 h-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-lg sm:text-xl font-black text-slate-800 tracking-tight truncate">
                      {card.value}
                    </div>
                    <div className="text-xs font-semibold text-slate-500 mt-0.5 truncate">
                      {card.label}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Multi-Wallet Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Main Wallet */}
          <div className="bg-white border-2 border-[#144732]/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>1. Main Wallet (विड्रॉल)</span>
                <Wallet className="w-4 h-4 text-[#144732]" />
              </div>
              <div className="text-3xl font-black text-[#144732]">
                ₹{wallet.mainBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                साप्ताहिक बैंक ट्रांसफर व P2P हेतु
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#144732]">
              <Link href="/wallet" className="text-[#144732] hover:underline">P2P में भेजें</Link>
              <Link href="/wallet" className="text-[#92580a] hover:underline">बैंक विड्रॉल →</Link>
            </div>
          </div>

          {/* P2P Wallet */}
          <div className="bg-white border-2 border-[#92580a]/40 rounded-3xl p-6 shadow-sm flex flex-col justify-between bg-gradient-to-b from-white to-[#fdfaf3]">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>2. P2P Wallet (ट्रांसफर)</span>
                <ArrowLeftRight className="w-4 h-4 text-[#92580a]" />
              </div>
              <div className="text-3xl font-black text-[#92580a]">
                ₹{wallet.p2pBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                सदस्य ट्रांसफर व आईडी एक्टिवेशन
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#92580a]">
              <Link href="/wallet" className="text-[#144732] hover:underline">आईडी एक्टिवेट करें</Link>
              <Link href="/wallet" className="hover:underline">P2P भेजें →</Link>
            </div>
          </div>

          {/* Cashback / Shopping Wallet */}
          <div className="bg-white border-2 border-[#d4a359]/30 rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>3. Cashback Wallet (कैशबैक वॉलेट)</span>
                <ShoppingBag className="w-4 h-4 text-[#92580a]" />
              </div>
              <div className="text-3xl font-black text-[#92580a]">
                ₹{wallet.shoppingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                1st टाइम जॉइनिंग पर 100% कैशबैक • रीपरचेस पर 5% उपयोग
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-[#92580a]">
              <Link href="/recharge" className="text-emerald-700 hover:underline">Recharge (रिचार्ज करें) →</Link>
              <Link href="/store" className="hover:underline">Shop (5% Off) →</Link>
            </div>
          </div>

          {/* AutoPool Reserve */}
          <div className="bg-white border border-[#e8e3d5] rounded-3xl p-6 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                <span>4. AutoPool Reserve (अपग्रेड)</span>
                <Layers className="w-4 h-4 text-purple-600" />
              </div>
              <div className="text-3xl font-black text-slate-800">
                ₹{wallet.autoPoolReserve.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                अगले लेवल अपग्रेड हेतु रिज़र्व
              </div>
            </div>
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-purple-700">
              <span>7 लेवल्स 2x2</span>
              <Link href="/autopool" className="hover:underline">View Status →</Link>
            </div>
          </div>
        </div>

        {/* Team Binary Volume & Repurchase Hub (Left & Right PV and BV + Self BV) */}
        <div className="bg-white border-2 border-[#144732]/20 rounded-3xl p-5 sm:p-7 shadow-sm space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-[#144732]/10 text-[#144732] flex items-center justify-center">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <h2 className="text-lg sm:text-xl font-black text-slate-800">
                  टीम बाइनरी वॉल्यूम स्थिति (Team Left & Right Volume)
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-1 ml-11">
                लेफ्ट-राइट टीम वॉल्यूम (PV व BV) एवं स्वयं की रीपरचेस खरीदारी (Self BV) का लाइव विवरण
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs font-bold px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200">
                10% 1:1 मैचिंग अनुपात
              </span>
              <Link
                href="/genealogy/binary"
                className="text-xs font-black text-[#144732] hover:underline flex items-center gap-1"
              >
                <span>बाइनरी ट्री देखें →</span>
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
            {/* LEFT TEAM VOLUME CARD */}
            <div className="bg-gradient-to-br from-[#f0fdf4] to-white border-2 border-emerald-300/80 rounded-2xl p-5 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
                  <span className="text-xs font-black text-emerald-900 uppercase tracking-wider">
                    LEFT TEAM (लेफ्ट विंग)
                  </span>
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {teamCounts.leftTeamCount} सदस्य
                </span>
              </div>

              <div className="space-y-3">
                <div className="bg-white/90 p-3.5 rounded-xl border border-emerald-200 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Left PV (कुल एक्टिवेशन PV)
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-emerald-900 mt-0.5">
                    {teamVolumes.totalLeftPV.toLocaleString('en-IN')} <span className="text-sm font-bold text-emerald-700">PV</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>Carry Forward:</span>
                    <strong className="text-emerald-800 font-mono font-bold">{teamVolumes.leftCarryPV.toLocaleString('en-IN')} PV</strong>
                  </div>
                </div>

                <div className="bg-white/90 p-3.5 rounded-xl border border-emerald-200 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Left BV (कुल रीपरचेस BV)
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-[#92580a] mt-0.5">
                    {teamVolumes.leftBV.toLocaleString('en-IN')} <span className="text-sm font-bold text-[#92580a]">BV</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    लेफ्ट टीम की संपूर्ण स्टोर खरीदारी का BV
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT TEAM VOLUME CARD */}
            <div className="bg-gradient-to-br from-[#eff6ff] to-white border-2 border-blue-300/80 rounded-2xl p-5 shadow-xs relative overflow-hidden">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-blue-500 animate-pulse" />
                  <span className="text-xs font-black text-blue-900 uppercase tracking-wider">
                    RIGHT TEAM (राइट विंग)
                  </span>
                </div>
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800">
                  {teamCounts.rightTeamCount} सदस्य
                </span>
              </div>

              <div className="space-y-3">
                <div className="bg-white/90 p-3.5 rounded-xl border border-blue-200 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Right PV (कुल एक्टिवेशन PV)
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-blue-900 mt-0.5">
                    {teamVolumes.totalRightPV.toLocaleString('en-IN')} <span className="text-sm font-bold text-blue-700">PV</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                    <span>Carry Forward:</span>
                    <strong className="text-blue-800 font-mono font-bold">{teamVolumes.rightCarryPV.toLocaleString('en-IN')} PV</strong>
                  </div>
                </div>

                <div className="bg-white/90 p-3.5 rounded-xl border border-blue-200 shadow-2xs">
                  <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    Total Right BV (कुल रीपरचेस BV)
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-[#92580a] mt-0.5">
                    {teamVolumes.rightBV.toLocaleString('en-IN')} <span className="text-sm font-bold text-[#92580a]">BV</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    राइट टीम की संपूर्ण स्टोर खरीदारी का BV
                  </div>
                </div>
              </div>
            </div>

            {/* SELF REPURCHASE CARD */}
            <div className="bg-gradient-to-br from-[#faf5ff] to-white border-2 border-purple-300/80 rounded-2xl p-5 shadow-xs relative overflow-hidden flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-purple-600 animate-pulse" />
                    <span className="text-xs font-black text-purple-900 uppercase tracking-wider">
                      SELF REPURCHASE (स्वयं खरीदारी)
                    </span>
                  </div>
                  <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-purple-100 text-purple-800">
                    {selfRepurchaseCount} ऑर्डर
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="bg-white/90 p-3.5 rounded-xl border border-purple-200 shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Self Repurchase BV (स्वयं का रीपरचेस BV)
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-purple-900 mt-0.5">
                      {selfRepurchaseBV.toLocaleString('en-IN')} <span className="text-sm font-bold text-purple-700">BV</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>कैशबैक दर:</span>
                      <strong className="text-purple-800 font-bold">10% Self BV (12:01 AM)</strong>
                    </div>
                  </div>

                  <div className="bg-white/90 p-3.5 rounded-xl border border-purple-200 shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Total Purchased Amount (कुल खरीदारी राशि)
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-[#92580a] mt-0.5">
                      ₹{selfRepurchaseAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1">
                      स्वयं की सफल स्टोर रीपरचेस खरीदारी
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-purple-100 flex items-center justify-between text-xs font-bold text-purple-900">
                <span>स्टोर रीपरचेस</span>
                <Link href="/products" className="hover:underline text-purple-700 flex items-center gap-1">
                  <span>शॉपिंग करें →</span>
                </Link>
              </div>
            </div>

            {/* MATCHING & VOLUME SUMMARY */}
            <div className="bg-gradient-to-br from-[#fdfaf3] to-white border-2 border-[#d4a359]/70 rounded-2xl p-5 shadow-xs flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-black text-[#92580a] uppercase tracking-wider">
                    MATCHING & TEAM TOTALS
                  </span>
                  <Award className="w-4 h-4 text-[#92580a]" />
                </div>

                <div className="space-y-3">
                  <div className="bg-white/90 p-3.5 rounded-xl border border-amber-200 shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Total Matched PV (कुल मैचिंग पेड)
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-[#144732] mt-0.5">
                      {teamVolumes.totalMatchedPV.toLocaleString('en-IN')} <span className="text-sm font-bold text-[#144732]">PV</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>मैचिंग इनकम:</span>
                      <strong className="text-emerald-700 font-bold">₹{getSum(['BINARY_MATCHING']).toFixed(2)}</strong>
                    </div>
                  </div>

                  <div className="bg-white/90 p-3.5 rounded-xl border border-amber-200 shadow-2xs">
                    <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                      Total Team BV (कुल रीपरचेस बिजनेस)
                    </div>
                    <div className="text-2xl sm:text-3xl font-black text-[#92580a] mt-0.5">
                      {teamVolumes.totalTeamBV.toLocaleString('en-IN')} <span className="text-sm font-bold text-[#92580a]">BV</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                      <span>लेफ्ट + राइट:</span>
                      <strong className="text-slate-700 font-mono">{teamVolumes.leftBV} L : {teamVolumes.rightBV} R</strong>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-[#144732]">
                <span>1:1 बाइनरी सिस्टम</span>
                <Link href="/genealogy/binary" className="hover:underline text-[#92580a]">
                  संपूर्ण ट्री खोलें →
                </Link>
              </div>
            </div>
          </div>
        </div>

        {/* 5 Feature Action Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6">
          <Link
            href="/rewards"
            className="p-6 rounded-3xl bg-gradient-to-br from-white to-amber-50/40 border-2 border-amber-300 hover:border-[#92580a] shadow-sm hover:shadow-md transition-all group block"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-100 text-[#92580a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Award className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-black text-base text-slate-900">Rank & Rewards</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#d4a359] text-slate-950">3% Pool</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              15 रैंक पदनाम, कार, बाइक, टूर, नकद व 4 लाइफस्टाइल फंड्स।
            </p>
          </Link>

          <Link
            href="/genealogy/binary"
            className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-[#144732] shadow-sm hover:shadow-md transition-all group block"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#eaf5ed] text-[#144732] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-[#144732]">Binary Genealogy</h3>
            <p className="text-xs text-slate-500 mt-1">
              लेफ्ट व राइट डाउनलाइन ट्री एवं लाइव मैचिंग स्थिति।
            </p>
          </Link>

          <Link
            href="/autopool"
            className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-purple-600 shadow-sm hover:shadow-md transition-all group block"
          >
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Layers className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-purple-900">AutoPool Status</h3>
            <p className="text-xs text-slate-500 mt-1">
              ऑल इंडिया कम्युनिटी पूल पोजीशन एवं स्टेटस विवरण।
            </p>
          </Link>

          <Link
            href="/payout"
            className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-[#92580a] shadow-sm hover:shadow-md transition-all group block"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#fdfaf3] text-[#92580a] flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Wallet className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-[#92580a]">Payout & Ledger</h3>
            <p className="text-xs text-slate-500 mt-1">
              बैंक विड्रॉल अनुरोध, 5% + 5% कटौती एवं पूरा लेजर।
            </p>
          </Link>

          <Link
            href="/recharge"
            className="p-6 rounded-3xl bg-white border border-[#e8e3d5] hover:border-emerald-600 shadow-sm hover:shadow-md transition-all group block"
          >
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <Smartphone className="w-6 h-6" />
            </div>
            <div className="flex items-center gap-2">
              <h3 className="font-black text-base text-emerald-900">Utility Recharge</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">शीघ्र</span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              मोबाइल व टीवी रिचार्ज सेवा शीघ्र प्रारंभ की जा रही है।
            </p>
          </Link>
        </div>

        {/* Recent Orders Section */}
        <div className="bg-white border border-[#e8e3d5] rounded-3xl p-6 sm:p-8 shadow-sm">
          <div className="flex items-center justify-between pb-4 mb-4 border-b border-slate-100">
            <h2 className="text-lg font-black text-[#144732]">
              हाल के ऑर्डर्स (Recent Purchases)
            </h2>
            <Link href="/store" className="text-xs font-bold text-[#144732] hover:underline">
              नया ऑर्डर करें →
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
                    <Link href={`/orders/${ord.orderNumber}`} className="font-bold text-[#144732] hover:underline truncate block">
                      {ord.orderNumber}
                    </Link>
                    <div className="text-[11px] text-slate-400 truncate">
                      {new Date(ord.createdAt).toLocaleDateString('hi-IN')} • {ord.paymentMethod}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-black text-slate-900">₹{ord.totalDp}</div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      {ord.orderStatus}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
