'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  ArrowRight,
  Wallet,
  Truck,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import { useCart } from '@/lib/cartContext';
import { formatGoogleDriveUrl } from '@/lib/imageUtils';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';

export default function AppCartPage() {
  const { items, updateQuantity, removeFromCart, clearCart, totalDp, totalMrp, totalSavings } = useCart();
  const router = useRouter();

  const [userWallet, setUserWallet] = useState({ shoppingBalance: 0, mainBalance: 0 });
  const [deliveryConfig, setDeliveryConfig] = useState({ deliveryCharge: 50, freeDeliveryMinOrder: 500 });
  const [useRepurchaseWallet, setUseRepurchaseWallet] = useState(true);
  const [paymentMethod] = useState<'WALLET'>('WALLET');
  const [showCheckout, setShowCheckout] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [orderSuccess, setOrderSuccess] = useState<string | null>(null);

  const [shipping, setShipping] = useState({
    fullName: '',
    mobile: '',
    email: '',
    addressLine: '',
    city: '',
    state: '',
    pinCode: '',
  });

  useEffect(() => {
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.user) {
          setShipping({
            fullName: data.user.name || '',
            mobile: data.user.mobile || '',
            email: data.user.email || '',
            addressLine: data.user.addressLine || '',
            city: data.user.city || '',
            state: data.user.state || '',
            pinCode: data.user.pincode || '',
          });
          setUserWallet({
            shoppingBalance: data.user.wallet?.shoppingBalance || 0,
            mainBalance: data.user.wallet?.mainBalance || 0,
          });
        }
      })
      .catch(() => {});

    fetch('/api/public/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.settings) {
          setDeliveryConfig({
            deliveryCharge: data.settings.deliveryCharge ?? 50,
            freeDeliveryMinOrder: data.settings.freeDeliveryMinOrder ?? 500,
          });
        }
      })
      .catch(() => {});
  }, []);

  const deliveryFee =
    totalDp === 0 || deliveryConfig.deliveryCharge <= 0
      ? 0
      : deliveryConfig.freeDeliveryMinOrder > 0 && totalDp >= deliveryConfig.freeDeliveryMinOrder
      ? 0
      : deliveryConfig.deliveryCharge;
  const repurchaseDiscount =
    useRepurchaseWallet && userWallet.shoppingBalance > 0
      ? Math.min(userWallet.shoppingBalance, parseFloat((totalDp * 0.05).toFixed(2)))
      : 0;
  const grandTotal = Math.max(0, totalDp - repurchaseDiscount) + deliveryFee;
  const hasInsufficientBalance = (userWallet.mainBalance || 0) < grandTotal;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: items.map((i) => ({ id: i.id, quantity: i.quantity })),
          shippingAddress: shipping,
          paymentMethod,
          useRepurchaseWallet,
          saveToProfile: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to place order');
      }
      clearCart();
      setOrderSuccess(data.orderNumber || 'SUCCESS');
      setTimeout(() => {
        router.push('/app/orders');
      }, 1600);
    } catch (err: any) {
      setError(err.message || 'Order could not be placed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader
        title="Shopping Cart (शॉपिंग कार्ट)"
        subtitle={`${items.length} उत्पाद कार्ट में उपलब्ध हैं`}
      />

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-4">
        {orderSuccess ? (
          <div className="bg-white rounded-3xl p-8 text-center shadow-sm border border-emerald-200 space-y-3">
            <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
            <h2 className="text-xl font-black text-[#144732]">ऑर्डर सफलतापूर्वक दर्ज हुआ!</h2>
            <p className="text-xs text-slate-600">
              Order Number: <span className="font-black text-slate-900">{orderSuccess}</span>
            </p>
            <p className="text-xs text-slate-500">आपके ऑर्डर्स पेज पर जा रहे हैं...</p>
          </div>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-3xl p-10 text-center shadow-sm border border-slate-100 space-y-4">
            <div className="w-16 h-16 rounded-full bg-[#eaf5ed] text-[#144732] flex items-center justify-center mx-auto">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#144732]">आपका कार्ट खाली है</h2>
              <p className="text-xs text-slate-500 mt-1">
                दैनिक उपयोग के शुद्ध उत्पाद जोड़ने के लिए स्टोर देखें।
              </p>
            </div>
            <Link
              href="/app?tab=store"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-xs shadow-md"
            >
              <span>शॉपिंग स्टोर देखें (Shop Now)</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            {/* Clear Cart Row */}
            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearCart}
                className="text-xs font-bold text-red-600 flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear Cart</span>
              </button>
            </div>

            {/* Cart Items List (Clean E-Commerce — NO PV/BV) */}
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-3.5 border border-slate-100 shadow-sm flex items-center gap-3"
                >
                  <div className="w-16 h-16 rounded-xl bg-[#faf8f4] overflow-hidden shrink-0 flex items-center justify-center p-1 border border-slate-100">
                    <img
                      src={formatGoogleDriveUrl(item.image || '/sgm_logo.png')}
                      alt={item.title}
                      className="w-full h-full object-contain"
                    />
                  </div>

                  <div className="flex-1 min-w-0">
                    <h3 className="text-xs sm:text-sm font-black text-slate-800 truncate">
                      {item.title}
                    </h3>
                    <div className="flex items-baseline gap-2 mt-1">
                      <span className="text-sm font-black text-[#144732]">
                        ₹{item.dpPrice}
                      </span>
                      {item.mrp > item.dpPrice && (
                        <span className="text-[11px] text-slate-400 line-through">
                          ₹{item.mrp}
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between mt-2">
                      <div className="inline-flex items-center border border-slate-200 rounded-xl bg-slate-50">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1.5 text-slate-600 hover:text-[#144732] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="px-2.5 text-xs font-black text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1.5 text-slate-600 hover:text-[#144732] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-black text-slate-900">
                          ₹{(item.dpPrice * item.quantity).toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="p-1.5 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Price Summary */}
            <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-2.5 text-xs">
              <h2 className="text-sm font-black text-[#144732] pb-2 border-b border-slate-100">
                Order Summary (बिल विवरण)
              </h2>
              <div className="flex justify-between text-slate-600">
                <span>Total MRP</span>
                <span>₹{totalMrp.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Product Discount</span>
                <span>- ₹{totalSavings.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Delivery Charges</span>
                <span className={deliveryFee === 0 ? 'text-emerald-700 font-bold' : ''}>
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </span>
              </div>
              <div className="flex justify-between text-base font-black text-[#144732] pt-2 border-t border-slate-100">
                <span>Payable Total</span>
                <span>₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>

              {!showCheckout && (
                <button
                  type="button"
                  onClick={() => setShowCheckout(true)}
                  className="w-full mt-2 py-3.5 rounded-2xl bg-gradient-to-r from-[#144732] to-[#0b2b1e] text-[#fef08a] font-black text-sm shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Proceed to Checkout</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Built-in Clean App Checkout Form */}
            {showCheckout && (
              <form
                onSubmit={handlePlaceOrder}
                className="bg-white rounded-3xl p-4 border border-[#d4a359]/40 shadow-sm space-y-4"
              >
                <div className="flex items-center gap-2 text-sm font-black text-[#144732]">
                  <MapPin className="w-4 h-4 text-[#92580a]" />
                  <span>Delivery Address &amp; Payment</span>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                    {error}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <input
                    type="text"
                    required
                    placeholder="Full Name *"
                    value={shipping.fullName}
                    onChange={(e) => setShipping({ ...shipping, fullName: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Mobile Number *"
                    value={shipping.mobile}
                    onChange={(e) => setShipping({ ...shipping, mobile: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                  <input
                    type="text"
                    required
                    placeholder="House / Street Address *"
                    value={shipping.addressLine}
                    onChange={(e) => setShipping({ ...shipping, addressLine: e.target.value })}
                    className="sm:col-span-2 w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                  <input
                    type="text"
                    required
                    placeholder="City *"
                    value={shipping.city}
                    onChange={(e) => setShipping({ ...shipping, city: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                  <input
                    type="text"
                    required
                    placeholder="State *"
                    value={shipping.state}
                    onChange={(e) => setShipping({ ...shipping, state: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="6-Digit Pincode *"
                    value={shipping.pinCode}
                    onChange={(e) => setShipping({ ...shipping, pinCode: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                  />
                </div>

                {/* Cashback Wallet Option */}
                <label className="flex items-center justify-between p-3 rounded-2xl bg-[#eaf5ed] border border-[#144732]/20 cursor-pointer">
                  <div className="flex items-center gap-2.5 pr-2">
                    <Wallet className="w-4 h-4 text-[#144732] shrink-0" />
                    <div>
                      <div className="text-xs font-black text-[#144732]">
                        Use Cashback Wallet Balance
                      </div>
                      <div className="text-[11px] text-slate-600">
                        Available: ₹{(userWallet.shoppingBalance || 0).toFixed(2)}
                      </div>
                      <div className="text-[10px] text-[#92580a] font-semibold">
                        *Cashback Wallet balance से 5% ही उपयोग होता है
                      </div>
                    </div>
                  </div>
                  <input
                    type="checkbox"
                    checked={useRepurchaseWallet}
                    onChange={(e) => setUseRepurchaseWallet(e.target.checked)}
                    className="w-4 h-4 accent-[#144732] shrink-0"
                  />
                </label>

                {/* Main Wallet Balance Payment */}
                <div className="p-3 rounded-2xl bg-[#144732] text-[#fef08a] flex items-center justify-between text-xs font-bold">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 shrink-0" />
                    <span>Use Main Wallet Balance</span>
                  </div>
                  <span className="font-black">
                    ₹{(userWallet.mainBalance || 0).toFixed(2)}
                  </span>
                </div>

                {hasInsufficientBalance && (
                  <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                    अपर्याप्त मेन वॉलेट बैलेंस। ऑर्डर कन्फर्म करने के लिए कृपया मेन वॉलेट में कम से कम ₹{grandTotal.toFixed(2)} रखें।
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || hasInsufficientBalance}
                  className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#d4a359] via-[#fef08a] to-[#bc853c] text-[#0b2b1e] font-black text-sm shadow-md disabled:opacity-50 cursor-pointer"
                >
                  {loading ? 'Placing Order...' : `Confirm Order (₹${grandTotal.toLocaleString('en-IN')})`}
                </button>
              </form>
            )}
          </>
        )}
      </main>

      <AppBottomNav />
    </div>
  );
}
