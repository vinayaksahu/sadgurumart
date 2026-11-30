import React from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { Scale, CheckCircle2, ShieldAlert, Package, PhoneCall, HelpCircle } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service | SGM Mart (एस जी एम मार्ट)',
  description: 'Terms and Conditions governing the use of SGM Mart e-commerce store, utility services, and affiliate programs.',
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-[#faf8f2] text-slate-800 flex flex-col font-sans">
      <Navbar />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] rounded-3xl p-8 sm:p-10 text-white shadow-xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#fef08a] text-xs font-black uppercase tracking-wider mb-3">
            <Scale className="w-4 h-4" />
            <span>Legal Agreement</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Terms of Service</h1>
          <p className="text-sm text-slate-300 mt-2">
            Governing SGM Mart E-Commerce, Utility Services &amp; Platform Guidelines
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#e8e3d5] space-y-8 leading-relaxed text-sm sm:text-base text-slate-700">
          
          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">1. Acceptance of Terms</h2>
            <p>
              By downloading, accessing, or using the <strong>SGM Mart</strong> application or website operated by <strong>S G M MART ONLINE SERVICE</strong>, you agree to be bound by these Terms of Service. If you do not agree with any portion of these terms, please refrain from using the platform.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">2. E-Commerce Purchases &amp; Orders</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>All products displayed on SGM Mart (including groceries, spices, health products, garments, and daily utilities) are subject to availability.</li>
              <li>Prices are in Indian Rupees (INR) and inclusive of applicable GST unless explicitly stated otherwise.</li>
              <li>Orders placed via Cash on Delivery (COD) or verified payment references are processed and dispatched through reputable logistics partners.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">3. Utility Services &amp; Digital Recharges</h2>
            <p>
              SGM Mart provides facilitation for utility recharges and bill payments. Users must ensure that mobile numbers, customer account IDs, and operator details entered are accurate before submitting requests. Transactions once successfully executed with telecom/service operators cannot be reversed.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">4. Partner &amp; Affiliate Rewards</h2>
            <p>
              SGM Mart operates a community referral and affiliate partner program in compliance with the <em>Consumer Protection (Direct Selling) Rules, 2021</em>:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Participation in referral programs is strictly voluntary for registered members.</li>
              <li>Rewards and incentives are distributed strictly based on legitimate product sales, retail turnover, and authorized service delivery.</li>
              <li>We do not guarantee unearned returns, investment interest, or get-rich-quick claims. Members are independent promoters.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">5. Prohibited Conduct</h2>
            <p>Users must not engage in fraudulent registrations, bot scripting, unauthorized payment chargebacks, or misuse of promotional codes.</p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">6. Jurisdiction &amp; Disputes</h2>
            <p>
              These terms are governed by the laws of India. Any disputes arising out of the use of SGM Mart shall be subject to the exclusive jurisdiction of the competent courts in <strong>Kabirdham (Kawardha), Chhattisgarh</strong>.
            </p>
          </section>

        </div>
      </main>

      <footer className="bg-[#0b2b1e] text-white py-6 border-t-4 border-[#d4a359] text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; 2026 S G M MART ONLINE SERVICE &bull; All Rights Reserved</p>
          <div className="flex items-center gap-4 text-slate-300 text-xs">
            <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
            <Link href="/refund-policy" className="hover:underline">Refund Policy</Link>
            <Link href="/delete-account" className="hover:underline">Delete Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
