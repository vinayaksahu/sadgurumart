import React from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { RotateCcw, PackageCheck, AlertCircle, Clock, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Return & Refund Policy | SGM Mart (एस जी एम मार्ट)',
  description: 'Learn about return, cancellation, and refund policies for products purchased on SGM Mart.',
};

export default function RefundPolicyPage() {
  return (
    <div className="min-h-screen bg-[#faf8f2] text-slate-800 flex flex-col font-sans">
      <Navbar />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] rounded-3xl p-8 sm:p-10 text-white shadow-xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#fef08a] text-xs font-black uppercase tracking-wider mb-3">
            <RotateCcw className="w-4 h-4" />
            <span>Customer Protection</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Return &amp; Refund Policy</h1>
          <p className="text-sm text-slate-300 mt-2">
            Clear, Fair &amp; Transparent Return Standards for SGM Mart Customers
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#e8e3d5] space-y-8 leading-relaxed text-sm sm:text-base text-slate-700">
          
          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#d4a359]" />
              1. 7-Day Replacement &amp; Return Window
            </h2>
            <p>
              We want you to be completely satisfied with your purchases from SGM Mart. If you receive a product that is damaged, defective, expired, or significantly different from the item ordered:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li>You may raise a return/replacement request within <strong>7 days</strong> of delivery.</li>
              <li>The item must be in its original packaging with tags, invoices, and accessories intact.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-[#d4a359]" />
              2. Cancellation Policy
            </h2>
            <p>
              Orders for physical goods can be cancelled anytime before they are dispatched for shipping. Once an order is shipped, you may choose to reject delivery upon arrival or request a return within the 7-day window.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#d4a359]" />
              3. Refund Process &amp; Timelines
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>Upon receipt and inspection of the returned package at our fulfillment center, refund approval is initiated within <strong>24 to 48 hours</strong>.</li>
              <li>For prepaid orders, the refund will be credited back to your original source (Bank account / UPI / Wallet) within <strong>5 to 7 business days</strong>.</li>
              <li>For Cash on Delivery (COD) orders, refunds are credited directly to your bank account via NEFT/UPI or your internal SGM Mart store wallet as requested.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-[#d4a359]" />
              4. Non-Returnable Items
            </h2>
            <p>For health, hygiene, and safety reasons, certain categories cannot be returned once opened:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>Perishable grocery items and opened food packages (unless delivered expired or damaged).</li>
              <li>Personal hygiene products, innerwear, and cosmetics once seals are broken.</li>
              <li>Digital utility services, mobile recharges, and bill payments that have already been executed with service operators.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732]">5. How to Request a Return or Refund</h2>
            <p>Contact our customer support team with your Order ID and photo of the issue:</p>
            <div className="bg-[#f4efe4] rounded-2xl p-4 border border-[#e2d8c3] text-sm space-y-1">
              <p><strong>Support Email:</strong> <a href="mailto:drsahu7611@gmail.com" className="font-bold underline">drsahu7611@gmail.com</a></p>
              <p><strong>Helpline / WhatsApp:</strong> <a href="tel:+916267392508" className="font-bold underline">+91 6267392508</a></p>
              <p><strong>Support Hours:</strong> Monday &ndash; Saturday: 10:00 AM &ndash; 7:00 PM</p>
            </div>
          </section>

        </div>
      </main>

      <footer className="bg-[#0b2b1e] text-white py-6 border-t-4 border-[#d4a359] text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; 2026 S G M MART ONLINE SERVICE &bull; All Rights Reserved</p>
          <div className="flex items-center gap-4 text-slate-300 text-xs">
            <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
            <Link href="/delete-account" className="hover:underline">Delete Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
