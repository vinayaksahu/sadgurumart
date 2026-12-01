'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, ShoppingBag, ShoppingCart, Package, User } from 'lucide-react';
import { useCart } from '@/lib/cartContext';

interface AppBottomNavProps {
  onHomeClick?: () => void;
  onStoreClick?: () => void;
  activeTab?: 'ALL' | 'STORE' | 'UTILITY';
}

export default function AppBottomNav({
  onHomeClick,
  onStoreClick,
  activeTab,
}: AppBottomNavProps) {
  const pathname = usePathname();
  const { itemCount } = useCart();

  const isHome = pathname === '/app' && activeTab !== 'STORE';
  const isStore = pathname === '/app' && activeTab === 'STORE';
  const isCart = pathname === '/app/cart';
  const isOrders = pathname === '/app/orders';
  const isProfile = pathname === '/app/profile';

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 px-2 py-2 shadow-[0_-4px_20px_rgba(0,0,0,0.06)]">
      <div className="max-w-3xl mx-auto grid grid-cols-5 items-center text-center">
        {onHomeClick ? (
          <button
            type="button"
            onClick={onHomeClick}
            className={`flex flex-col items-center gap-0.5 text-[10px] font-bold cursor-pointer ${
              isHome ? 'text-[#144732]' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </button>
        ) : (
          <Link
            href="/app"
            className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
              isHome ? 'text-[#144732]' : 'text-slate-500'
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Home</span>
          </Link>
        )}

        {onStoreClick ? (
          <button
            type="button"
            onClick={onStoreClick}
            className={`flex flex-col items-center gap-0.5 text-[10px] font-bold cursor-pointer ${
              isStore ? 'text-[#144732]' : 'text-slate-500'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Store</span>
          </button>
        ) : (
          <Link
            href="/app?tab=store"
            className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
              isStore ? 'text-[#144732]' : 'text-slate-500'
            }`}
          >
            <ShoppingBag className="w-5 h-5" />
            <span>Store</span>
          </Link>
        )}

        <Link
          href="/app/cart"
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold relative ${
            isCart ? 'text-[#144732]' : 'text-slate-600'
          }`}
        >
          <div className="w-11 h-11 -mt-5 rounded-full bg-[#144732] text-[#fef08a] flex items-center justify-center shadow-lg border-2 border-white relative">
            <ShoppingCart className="w-5 h-5" />
            {itemCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#d4a359] text-[#0b2b1e] text-[9px] font-black flex items-center justify-center">
                {itemCount}
              </span>
            )}
          </div>
          <span>Cart</span>
        </Link>

        <Link
          href="/app/orders"
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            isOrders ? 'text-[#144732]' : 'text-slate-500 hover:text-[#144732]'
          }`}
        >
          <Package className="w-5 h-5" />
          <span>Orders</span>
        </Link>

        <Link
          href="/app/profile"
          className={`flex flex-col items-center gap-0.5 text-[10px] font-bold ${
            isProfile ? 'text-[#144732]' : 'text-slate-500 hover:text-[#144732]'
          }`}
        >
          <User className="w-5 h-5" />
          <span>Profile</span>
        </Link>
      </div>
    </nav>
  );
}
