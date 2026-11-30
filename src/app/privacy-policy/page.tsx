import React from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { ShieldCheck, Lock, Mail, Phone, MapPin, Eye, FileText, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | SGM Mart (एस जी एम मार्ट)',
  description: 'Official Privacy Policy of SGM Mart (S G M MART ONLINE SERVICE). Learn how we collect, protect, and handle your data in compliance with Google Play Developer Policies and IT Rules 2011.',
};

export default function PrivacyPolicyPage() {
  const lastUpdated = 'November 30, 2026';

  return (
    <div className="min-h-screen bg-[#faf8f2] text-slate-800 flex flex-col font-sans">
      <Navbar />

      <main className="flex-grow max-w-4xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#144732] to-[#0b2b1e] rounded-3xl p-8 sm:p-10 text-white shadow-xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-[#fef08a] text-xs font-black uppercase tracking-wider mb-3">
            <ShieldCheck className="w-4 h-4" />
            <span>Google Play Policy Compliant</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Privacy Policy</h1>
          <p className="text-sm text-slate-300 mt-2">
            S G M MART ONLINE SERVICE (SGM Mart) &bull; Last Updated: {lastUpdated}
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-sm border border-[#e8e3d5] space-y-8 leading-relaxed text-sm sm:text-base text-slate-700">
          
          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <FileText className="w-5 h-5 text-[#d4a359]" />
              1. Introduction & Overview
            </h2>
            <p>
              Welcome to <strong>SGM Mart</strong> (&quot;Application&quot;, &quot;Platform&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), operated by <strong>S G M MART ONLINE SERVICE</strong>, a registered entity based at Gram Kisungarh, Pandariya, Kabirdham, Chhattisgarh - 491559, India.
            </p>
            <p>
              SGM Mart is an e-commerce marketplace and utility services mobile application providing groceries, household goods, personal care items, fashion accessories, and digital utility support (such as recharges and customer service). We respect your privacy and are committed to protecting the personal data you share with us.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <Eye className="w-5 h-5 text-[#d4a359]" />
              2. Information We Collect
            </h2>
            <p>To provide our shopping and utility services, we may collect the following categories of information:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>Personal Identification Details:</strong> Name, phone number, email address, and registered user ID when you create an account.</li>
              <li><strong>Delivery & Shipping Information:</strong> Postal address, landmark, PIN code, and recipient contact number to ship and deliver physical merchandise.</li>
              <li><strong>Transaction & Order History:</strong> Products purchased, order dates, payment mode (COD, UPI UTR / reference), and invoice records.</li>
              <li><strong>Device & Log Information:</strong> Basic device details (operating system version, network status, app version) to ensure application stability and prevent fraudulent activities.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#d4a359]" />
              3. Device Permissions We Request
            </h2>
            <p>In adherence to Google Play Store Developer Guidelines, our app asks only for necessary permissions:</p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>INTERNET & NETWORK STATE:</strong> Required to fetch product listings, manage shopping cart, process orders, and connect with our backend servers.</li>
              <li><strong>CAMERA / STORAGE (Optional):</strong> Only requested when you choose to scan a QR code for payments or upload a receipt / KYC document. You can deny this permission and use alternative manual entry without losing core app features.</li>
              <li><strong>NOTIFICATIONS (Optional):</strong> To inform you regarding your order status, shipment tracking, and important account notices.</li>
            </ul>
            <p className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 font-medium">
              We DO NOT access your private SMS, Call Logs, Contacts, or background microphone audio.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#d4a359]" />
              4. How We Use Your Information
            </h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>To process, pack, and deliver e-commerce product orders to your doorstep.</li>
              <li>To provide utility service confirmations and customer support tickets.</li>
              <li>To authenticate user sessions securely and maintain account security.</li>
              <li>To comply with statutory legal requirements under Indian law (GST invoicing, Consumer Protection Act 2019, and Direct Selling Rules 2021).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#d4a359]" />
              5. No Sale of Personal Data
            </h2>
            <p>
              <strong>We do NOT sell, rent, or trade your personal information</strong> to third-party marketing companies, data brokers, or advertisers under any circumstances. Data is only shared with authorized logistics partners (e.g. courier / delivery agents) strictly for order fulfillment.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <Lock className="w-5 h-5 text-[#d4a359]" />
              6. User Rights & Account Deletion Policy
            </h2>
            <p>
              In accordance with Google Play Store User Data &amp; Account Deletion policies, you have complete control over your account and data:
            </p>
            <ul className="list-disc pl-6 space-y-2">
              <li><strong>In-App Deletion:</strong> You can permanently delete your account and personal profile at any time by navigating to <em>Profile &rarr; Edit Profile &rarr; Delete Account</em>.</li>
              <li><strong>Web Deletion Portal:</strong> You can also request complete account deletion directly online without opening the app at: <Link href="/delete-account" className="text-[#144732] font-bold underline">https://sgmmart.in/delete-account</Link>.</li>
              <li>Upon account deletion, all personal data, active sessions, and profile entries are purged permanently from our active databases within 30 days, except for statutory tax/financial invoice copies required by Indian law.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-black text-[#144732] flex items-center gap-2">
              <Mail className="w-5 h-5 text-[#d4a359]" />
              7. Grievance Officer & Contact Information
            </h2>
            <p>
              If you have any questions, feedback, or concerns regarding your privacy or data protection, you may reach our designated Grievance Officer:
            </p>
            <div className="bg-[#f4efe4] rounded-2xl p-5 border border-[#e2d8c3] space-y-2 text-sm">
              <p><strong>Grievance Officer:</strong> Daluram Sahu</p>
              <p><strong>Entity Name:</strong> S G M MART ONLINE SERVICE (SGM Mart)</p>
              <p className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[#144732]" /> Gram Kisungarh, Pandariya, Kabirdham, Chhattisgarh - 491559, India</p>
              <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-[#144732]" /> Email: <a href="mailto:drsahu7611@gmail.com" className="font-bold underline">drsahu7611@gmail.com</a></p>
              <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-[#144732]" /> Phone / WhatsApp: <a href="tel:+916267392508" className="font-bold underline">+91 6267392508</a></p>
            </div>
          </section>

        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0b2b1e] text-white py-6 border-t-4 border-[#d4a359] text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; 2026 S G M MART ONLINE SERVICE &bull; All Rights Reserved</p>
          <div className="flex items-center gap-4 text-slate-300 text-xs">
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
            <Link href="/refund-policy" className="hover:underline">Refund Policy</Link>
            <Link href="/delete-account" className="hover:underline">Delete Account</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
