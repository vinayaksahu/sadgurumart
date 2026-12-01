'use client';

import React from 'react';
import { Scale } from 'lucide-react';
import AppHeader from '../AppHeader';

export default function AppTermsPage() {
  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-12 font-sans">
      <AppHeader title="Terms of Service" subtitle="SGM Mart Online Service" backHref="/app/login" />

      <main className="max-w-3xl mx-auto px-3.5 pt-4">
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-100 shadow-sm space-y-5 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2 text-[#144732] font-black text-base">
            <Scale className="w-5 h-5" />
            <span>Terms of Service (नियम व शर्तें)</span>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">1. Acceptance of Terms</h2>
            <p>
              By accessing or using the <strong>SGM Mart</strong> mobile application operated by <strong>S G M MART ONLINE SERVICE</strong>, you agree to be bound by these Terms of Service.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">2. E-Commerce Purchases &amp; Wallet</h2>
            <p>
              All products displayed on SGM Mart are subject to availability. Prices are in Indian Rupees (INR) and inclusive of applicable GST. Wallet and Cashback Wallet balances can be used for eligible product repurchases as per platform rules.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">3. Jurisdiction</h2>
            <p>
              These terms are governed by the laws of India, subject to the jurisdiction of courts in <strong>Kabirdham (Kawardha), Chhattisgarh</strong>.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
