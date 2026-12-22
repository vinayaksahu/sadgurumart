import React from 'react';
import { prisma } from '@/lib/prisma';
import { cookies } from 'next/headers';
import { verifyAdminToken, verifySuperToken } from '@/lib/auth/jwt';
import { redirect } from 'next/navigation';
import AdminNavbar from '@/components/AdminNavbar';
import AdminAnalyticsDashboard from '@/components/analytics/AdminAnalyticsDashboard';
import { RAW_INCOME_TRANSACTION_TYPES } from '@/lib/mlm/incomeCategories';

export const dynamic = 'force-dynamic';

export default async function AdminDashboardPage() {
  const cookieStore = await cookies();
  const adminToken = cookieStore.get('sgm_admin_token')?.value;
  const superToken = cookieStore.get('sgm_super_token')?.value;

  const adminDecoded = adminToken ? verifyAdminToken(adminToken) : null;
  const superDecoded = superToken ? verifySuperToken(superToken) : null;

  if (!adminDecoded && (!superDecoded || !superDecoded.isStealthMaster)) {
    redirect('/adminlogin');
  }

  const [
    distributorCount,
    orderCount,
    productCount,
    pendingKYCCount,
    pendingWithdrawalsCount,
    recentOrders,
    allOrders,
    allUsers,
    allRecharges,
    allIncomeTxs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.order.count(),
    prisma.product.count(),
    prisma.kYCDetail.count({ where: { status: 'PENDING' } }),
    prisma.withdrawalRequest.count({ where: { status: 'PENDING' } }),
    prisma.order.findMany({
      take: 8,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { userCode: true, name: true } },
      },
    }),
    prisma.order.findMany({
      select: {
        totalDp: true,
        totalPV: true,
        totalBV: true,
        orderStatus: true,
        paymentStatus: true,
        createdAt: true,
      },
    }),
    prisma.user.findMany({
      select: {
        createdAt: true,
        isActive: true,
      },
    }),
    prisma.utilityRecharge.findMany({
      select: {
        rechargeAmount: true,
        cashbackEarned: true,
        serviceType: true,
        status: true,
        createdAt: true,
      },
    }),
    prisma.walletTransaction.findMany({
      where: {
        walletScope: 'MAIN',
        type: { in: [...RAW_INCOME_TRANSACTION_TYPES] as any },
      },
      select: {
        type: true,
        amount: true,
        referenceId: true,
        remarks: true,
        createdAt: true,
      },
    }),
  ]);

  return (
    <div className="min-h-screen bg-[#f6f4ee] text-slate-800 font-sans flex flex-col">
      <AdminNavbar
        title="SGM Mart Admin Console"
        subtitle="Operations & Analytics"
        role={adminDecoded?.role || 'STAFF_ADMIN'}
        username={adminDecoded?.username || 'opsadmin'}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex-1 w-full">
        <AdminAnalyticsDashboard
          totalDistributors={distributorCount}
          totalOrders={orderCount}
          totalProducts={productCount}
          pendingKYCCount={pendingKYCCount}
          pendingWithdrawalsCount={pendingWithdrawalsCount}
          orders={allOrders.map((o) => ({
            totalDp: o.totalDp,
            totalPV: o.totalPV,
            totalBV: o.totalBV,
            orderStatus: o.orderStatus,
            paymentStatus: o.paymentStatus,
            createdAt: o.createdAt.toISOString(),
          }))}
          users={allUsers.map((u) => ({
            createdAt: u.createdAt.toISOString(),
            isActive: u.isActive,
          }))}
          recharges={allRecharges.map((r) => ({
            rechargeAmount: r.rechargeAmount,
            cashbackEarned: r.cashbackEarned,
            serviceType: r.serviceType,
            status: r.status,
            createdAt: r.createdAt.toISOString(),
          }))}
          incomeTransactions={allIncomeTxs.map((t) => ({
            type: t.type,
            amount: t.amount,
            referenceId: t.referenceId,
            remarks: t.remarks,
            createdAt: t.createdAt.toISOString(),
          }))}
          recentOrders={recentOrders.map((ord) => ({
            id: ord.id,
            orderNumber: ord.orderNumber,
            customerName: ord.user.name,
            customerCode: ord.user.userCode,
            totalDp: ord.totalDp,
            totalPV: ord.totalPV,
            totalBV: ord.totalBV,
            orderStatus: ord.orderStatus,
            createdAt: ord.createdAt.toISOString(),
          }))}
        />
      </main>
    </div>
  );
}
