'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import AppBottomNav from './AppBottomNav';
import {
  ShoppingBag,
  Smartphone,
  Tv,
  Zap,
  Flame,
  Car,
  Shield,
  Wifi,
  Phone,
  Droplets,
  CreditCard,
  Wallet,
  Search,
  Check,
  Home,
  Package,
  User,
  LogOut,
  HelpCircle,
  Clock,
  X,
  Sparkles,
  ShoppingCart,
} from 'lucide-react';
import { useCart } from '@/lib/cartContext';
import { formatGoogleDriveUrl } from '@/lib/imageUtils';

interface ProductItem {
  id: string;
  title: string;
  slug: string;
  mrp: number;
  dpPrice: number;
  joiningPrice?: number | null;
  pv: number;
  bv: number;
  isActivation?: boolean;
  description: string;
  images?: string[];
  category?: { id: string; name: string; slug: string } | null;
}

interface SgmAppHomeProps {
  user: {
    name: string;
    userCode: string;
    mobile: string;
    isActive?: boolean;
  };
  wallet: {
    shoppingBalance: number;
    shopWalletBalance: number;
    mainBalance: number;
  };
  products: ProductItem[];
  categories: Array<{ id: string; name: string; slug: string }>;
}

export default function SgmAppHome({
  user,
  wallet,
  products,
  categories,
}: SgmAppHomeProps) {
  const { addToCart, itemCount } = useCart();
  const [activeTab, setActiveTab] = useState<'ALL' | 'STORE' | 'UTILITY'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);
  const [comingSoonService, setComingSoonService] = useState<string | null>(null);
  const [quickViewProduct, setQuickViewProduct] = useState<ProductItem | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tab') === 'store') {
        setActiveTab('STORE');
      }
    }
  }, []);

  const rechargeServices = [
    { name: 'Mobile', icon: Smartphone, color: 'text-blue-600 bg-blue-50' },
    { name: 'DTH', icon: Tv, color: 'text-purple-600 bg-purple-50' },
    { name: 'Postpaid', icon: Phone, color: 'text-emerald-600 bg-emerald-50' },
    { name: 'Electricity', icon: Zap, color: 'text-amber-600 bg-amber-50' },
  ];

  const billServices = [
    { name: 'LPG Gas', icon: Flame, color: 'text-orange-600 bg-orange-50' },
    { name: 'Fastag', icon: Car, color: 'text-indigo-600 bg-indigo-50' },
    { name: 'Insurance', icon: Shield, color: 'text-teal-600 bg-teal-50' },
    { name: 'Broadband', icon: Wifi, color: 'text-cyan-600 bg-cyan-50' },
    { name: 'Landline', icon: Phone, color: 'text-slate-600 bg-slate-100' },
    { name: 'Water', icon: Droplets, color: 'text-sky-600 bg-sky-50' },
    { name: 'Cable TV', icon: Tv, color: 'text-pink-600 bg-pink-50' },
    { name: 'EMI / Loan', icon: CreditCard, color: 'text-rose-600 bg-rose-50' },
  ];

  const filteredProducts = products.filter((p) => {
    if (!user.isActive && !p.isActivation) return false;
    const matchesCat =
      selectedCategory === 'ALL' || p.category?.id === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.category?.name || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const getEffectivePrice = (p: ProductItem) =>
    !user.isActive && p.joiningPrice ? p.joiningPrice : p.dpPrice;

  const handleAdd = (product: ProductItem) => {
    const effectivePrice = getEffectivePrice(product);
    addToCart({ ...product, dpPrice: effectivePrice } as any, 1);
    setAddedId(product.id);
    setTimeout(() => setAddedId(null), 1100);
  };

  const totalRepurchaseWallet = (wallet.shoppingBalance || 0) + (wallet.mainBalance || 0);

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      {/* Top Dark Header (SajPe-inspired clean mobile header) */}
      <header className="bg-gradient-to-b from-[#0b2b1e] via-[#144732] to-[#1a5b40] text-white px-4 pt-4 pb-6 rounded-b-3xl shadow-lg">
        {/* Top Row: Avatar, Name, Help, Logout */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-full bg-white p-0.5 border-2 border-[#d4a359] shrink-0 overflow-hidden">
              <img
                src="/sgm_logo.png"
                alt="SGM Mart"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-black text-white truncate">
                {user.name}
              </div>
              <div className="text-[10px] font-bold text-[#fef08a] tracking-wide">
                ID: {user.userCode}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              href="/app/support"
              className="px-3 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Help</span>
            </Link>
            <a
              href="/api/auth/logout?target=user&redirect=/app/login"
              className="p-2 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-100 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* Quick Mode Tabs (Pay/Utility | E-Store | Orders) */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={`py-2 px-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'ALL'
                ? 'bg-[#fef08a] text-[#0b2b1e] shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>All Services</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('STORE')}
            className={`py-2 px-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'STORE'
                ? 'bg-[#fef08a] text-[#0b2b1e] shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>E-Store</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('UTILITY')}
            className={`py-2 px-2 rounded-2xl text-xs font-black flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'UTILITY'
                ? 'bg-[#fef08a] text-[#0b2b1e] shadow-md'
                : 'bg-white/10 text-white hover:bg-white/20'
            }`}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Recharge</span>
          </button>
        </div>

        {/* Shopping Wallet & Cashback Wallet Cards */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/wallet"
            className="bg-white/10 backdrop-blur-md border border-sky-300/40 rounded-2xl p-3 block active:scale-[0.98] transition-transform"
          >
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-200">
              <Wallet className="w-3.5 h-3.5 text-[#fef08a]" />
              <span>Shopping Wallet</span>
            </div>
            <div className="text-base sm:text-lg font-black text-white mt-0.5">
              ₹{(wallet.shopWalletBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[9px] text-sky-100/90 font-medium mt-0.5">
              For Shopping &amp; Recharge →
            </div>
          </Link>

          <div className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-3">
            <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#fef08a]">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Cashback Wallet</span>
            </div>
            <div className="text-base sm:text-lg font-black text-white mt-0.5">
              ₹{(wallet.shoppingBalance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </div>
            <div className="text-[9px] text-slate-300 font-medium mt-0.5">
              5% usable per repurchase
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-4">
        {/* Utility & Recharge Sections */}
        {(activeTab === 'ALL' || activeTab === 'UTILITY') && (
          <>
            {/* Recharge Card */}
            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-black text-slate-900">
                  Recharge (रिचार्ज)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                  Live
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {rechargeServices.map((srv) => {
                  const Icon = srv.icon;
                  const isLiveService = srv.name === 'Mobile' || srv.name === 'DTH';
                  if (isLiveService) {
                    return (
                      <Link
                        key={srv.name}
                        href={srv.name === 'DTH' ? '/app/recharge?type=DTH' : '/app/recharge'}
                        className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                      >
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${srv.color}`}>
                          <Icon className="w-5 h-5" />
                        </div>
                        <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
                          {srv.name}
                        </span>
                      </Link>
                    );
                  }
                  return (
                    <button
                      key={srv.name}
                      type="button"
                      onClick={() => setComingSoonService(srv.name)}
                      className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                    >
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${srv.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
                        {srv.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Bill Payments Card */}
            <section className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-black text-slate-900">
                  Bill Payments (बिल भुगतान)
                </h2>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                  Coming Soon
                </span>
              </div>

              <div className="grid grid-cols-4 gap-y-4 gap-x-2">
                {billServices.map((srv) => {
                  const Icon = srv.icon;
                  return (
                    <button
                      key={srv.name}
                      type="button"
                      onClick={() => setComingSoonService(srv.name)}
                      className="flex flex-col items-center gap-1.5 p-1.5 rounded-2xl hover:bg-slate-50 active:scale-95 transition-all cursor-pointer"
                    >
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shadow-sm ${srv.color}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-bold text-slate-700 text-center leading-tight">
                        {srv.name}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {/* E-Commerce Store / Repurchase Section */}
        {(activeTab === 'ALL' || activeTab === 'STORE') && (
          <section className="space-y-3">
            <div className="bg-white rounded-3xl p-4 shadow-sm border border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-black text-[#144732]">
                    SGM E-Store (शॉपिंग व रिपरचेज)
                  </h2>
                  <p className="text-[11px] text-slate-500 font-medium">
                    वॉलेट बैलेंस या ऑनलाइन पेमेंट से सीधे ऑर्डर करें
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('STORE')}
                  className="text-xs font-black text-[#144732] hover:underline shrink-0 cursor-pointer"
                >
                  View All &rarr;
                </button>
              </div>

              {/* Search Bar */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search groceries, health, personal care..."
                  className="w-full pl-10 pr-4 py-2.5 bg-[#f4f6f9] border border-slate-200 rounded-2xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#144732]"
                />
              </div>

              {/* Category Filter Pills */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategory === 'ALL'
                      ? 'bg-[#144732] text-[#fef08a]'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  All Products
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                      selectedCategory === cat.id
                        ? 'bg-[#144732] text-[#fef08a]'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {/* 2-Column Mobile Product Grid */}
            {filteredProducts.length === 0 ? (
              <div className="bg-white rounded-3xl p-8 text-center border border-slate-100">
                <ShoppingBag className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <div className="text-xs font-bold text-slate-500">
                  कोई उत्पाद नहीं मिला
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {filteredProducts.map((p) => {
                  const discount =
                    p.mrp > getEffectivePrice(p)
                      ? Math.round(((p.mrp - getEffectivePrice(p)) / p.mrp) * 100)
                      : 0;
                  const imgSrc = formatGoogleDriveUrl(
                    p.images?.[0] || '/sgm_logo.png'
                  );
                  const isAdded = addedId === p.id;

                  return (
                    <div
                      key={p.id}
                      className="bg-white rounded-2xl p-3 border border-slate-100 shadow-sm flex flex-col justify-between relative"
                    >
                      {discount > 0 && (
                        <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-black">
                          {discount}% OFF
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => setQuickViewProduct(p)}
                        className="block mb-2.5 text-left w-full cursor-pointer"
                      >
                        <div className="w-full h-32 rounded-xl bg-[#faf8f4] overflow-hidden flex items-center justify-center p-2">
                          <img
                            src={imgSrc}
                            alt={p.title}
                            className="w-full h-full object-contain"
                          />
                        </div>
                        <div className="text-[10px] font-bold text-[#92580a] mt-2 truncate">
                          {p.category?.name || 'SGM Mart'}
                        </div>
                        <h3 className="text-xs font-black text-slate-800 line-clamp-2 leading-snug mt-0.5 min-h-[2rem]">
                          {p.title}
                        </h3>
                      </button>

                      <div className="space-y-2 pt-1 border-t border-slate-100">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-sm font-black text-[#144732]">
                            ₹{getEffectivePrice(p)}
                          </span>
                          {p.mrp > getEffectivePrice(p) && (
                            <span className="text-[10px] text-slate-400 line-through font-semibold">
                              ₹{p.mrp}
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAdd(p)}
                          className={`w-full py-2 rounded-xl text-[11px] font-black transition-all flex items-center justify-center gap-1 cursor-pointer ${
                            isAdded
                              ? 'bg-emerald-600 text-white'
                              : 'bg-[#144732] text-[#fef08a] hover:bg-[#0b2b1e]'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Added</span>
                            </>
                          ) : (
                            <>
                              <ShoppingBag className="w-3.5 h-3.5" />
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </main>

      {/* Coming Soon Modal */}
      {comingSoonService && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl border border-[#d4a359]/40 space-y-4 relative">
            <button
              type="button"
              onClick={() => setComingSoonService(null)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800"
            >
              <X className="w-4 h-4" />
            </button>
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div>
              <h3 className="text-lg font-black text-[#144732]">
                {comingSoonService} — Coming Soon!
              </h3>
              <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                यह यूटिलिटी सेवा जल्द ही SGM Mart ऐप पर लाइव की जा रही है। तब तक आप ई-स्टोर से शॉपिंग का आनंद लें।
              </p>
            </div>
            <button
              type="button"
              onClick={() => setComingSoonService(null)}
              className="w-full py-2.5 rounded-xl bg-[#144732] text-[#fef08a] font-black text-xs cursor-pointer"
            >
              ठीक है (OK)
            </button>
          </div>
        </div>
      )}

      {/* Product Quick View Modal */}
      {quickViewProduct && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-t-3xl sm:rounded-3xl p-5 max-w-md w-full shadow-2xl border-t sm:border border-[#d4a359]/40 space-y-4 relative max-h-[85vh] overflow-y-auto">
            <button
              type="button"
              onClick={() => setQuickViewProduct(null)}
              className="absolute top-3.5 right-3.5 p-1.5 rounded-full bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="w-full h-48 rounded-2xl bg-[#faf8f4] flex items-center justify-center p-3">
              <img
                src={formatGoogleDriveUrl(quickViewProduct.images?.[0] || '/sgm_logo.png')}
                alt={quickViewProduct.title}
                className="w-full h-full object-contain"
              />
            </div>

            <div>
              <div className="text-[11px] font-bold text-[#92580a]">
                {quickViewProduct.category?.name || 'SGM Mart'}
              </div>
              <h3 className="text-lg font-black text-[#144732] mt-0.5">
                {quickViewProduct.title}
              </h3>
              <div className="flex items-baseline gap-2 mt-1.5">
                <span className="text-xl font-black text-[#144732]">
                  ₹{getEffectivePrice(quickViewProduct)}
                </span>
                {quickViewProduct.mrp > getEffectivePrice(quickViewProduct) && (
                  <span className="text-xs text-slate-400 line-through font-semibold">
                    ₹{quickViewProduct.mrp}
                  </span>
                )}
              </div>
              {quickViewProduct.description && (
                <p className="text-xs text-slate-600 mt-2.5 leading-relaxed">
                  {quickViewProduct.description}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                handleAdd(quickViewProduct);
                setQuickViewProduct(null);
              }}
              className="w-full py-3 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Add to Cart (₹{getEffectivePrice(quickViewProduct)})</span>
            </button>
          </div>
        </div>
      )}

      {/* Native-Style Fixed Bottom Navigation Bar */}
      <AppBottomNav
        activeTab={activeTab}
        onHomeClick={() => {
          setActiveTab('ALL');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onStoreClick={() => {
          setActiveTab('STORE');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
      />
    </div>
  );
}
