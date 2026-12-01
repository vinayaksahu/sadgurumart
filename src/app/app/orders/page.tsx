import React from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import { getEffectiveMemberAuth } from '@/lib/auth/session';
import { Package, ShoppingBag, Clock, CheckCircle2, Truck } from 'lucide-react';
import { formatGoogleDriveUrl } from '@/lib/imageUtils';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';

export const dynamic = 'force-dynamic';

export default async function AppOrdersPage() {
  const auth = await getEffectiveMemberAuth();
  if (!auth) {
    redirect('/app/login');
  }

  const user = await prisma.user.findUnique({
    where: { id: auth.userId },
    select: { id: true, userCode: true, name: true },
  });

  if (!user) {
    redirect('/app/login');
  }

  const orders = await prisma.order.findMany({
    where: {
      OR: [{ userId: user.id }, { targetUserCode: user.userCode }],
    },
    include: {
      items: {
        include: {
          product: {
            select: { id: true, title: true, slug: true, images: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader
        title="My Orders (मेरे ऑर्डर्स)"
        subtitle={`कुल ${orders.length} ऑर्डर्स`}
      />

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-3.5">
        {orders.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-slate-100 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#eaf5ed] text-[#144732] flex items-center justify-center mx-auto">
              <Package className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-base font-black text-[#144732]">
                कोई ऑर्डर नहीं मिला (No Orders Yet)
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                आपने अभी तक कोई शॉपिंग ऑर्डर नहीं किया है।
              </p>
            </div>
            <Link
              href="/app?tab=store"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-xs shadow-md"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>शॉपिंग शुरू करें (Shop Now)</span>
            </Link>
          </div>
        ) : (
          orders.map((order) => (
            <div
              key={order.id}
              className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                <div>
                  <div className="text-xs font-black text-[#144732]">
                    Order #{order.orderNumber}
                  </div>
                  <div className="text-[10px] text-slate-500 font-medium">
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </div>
                </div>

                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase inline-flex items-center gap-1 ${
                    order.orderStatus === 'DELIVERED'
                      ? 'bg-emerald-100 text-emerald-800'
                      : order.orderStatus === 'SHIPPED'
                      ? 'bg-blue-100 text-blue-800'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {order.orderStatus === 'DELIVERED' ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : order.orderStatus === 'SHIPPED' ? (
                    <Truck className="w-3 h-3" />
                  ) : (
                    <Clock className="w-3 h-3" />
                  )}
                  {order.orderStatus}
                </span>
              </div>

              <div className="space-y-2">
                {order.items.map((item) => (
                  <div key={item.id} className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#faf8f4] border border-slate-100 overflow-hidden shrink-0 flex items-center justify-center p-1">
                      <img
                        src={formatGoogleDriveUrl(
                          item.product?.images?.[0] || '/sgm_logo.png'
                        )}
                        alt={item.product?.title || 'Product'}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-slate-800 truncate">
                        {item.product?.title || 'SGM Mart Product'}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Qty: {item.quantity} &times; ₹{item.unitDp}
                      </div>
                    </div>
                    <div className="text-xs font-black text-slate-900">
                      ₹{(item.unitDp * item.quantity).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-semibold">
                  Payment: {order.paymentMethod} ({order.paymentStatus})
                </span>
                <span className="text-sm font-black text-[#144732]">
                  Total: ₹{(order.totalDp + (order.deliveryFee || 0)).toLocaleString('en-IN')}
                </span>
              </div>
            </div>
          ))
        )}
      </main>

      <AppBottomNav />
    </div>
  );
}
