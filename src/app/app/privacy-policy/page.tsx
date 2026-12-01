'use client';

import React from 'react';
import { ShieldCheck } from 'lucide-react';
import AppHeader from '../AppHeader';

export default function AppPrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-12 font-sans">
      <AppHeader title="Privacy Policy" subtitle="SGM Mart Online Service" backHref="/app/login" />

      <main className="max-w-3xl mx-auto px-3.5 pt-4">
        <div className="bg-white rounded-3xl p-5 sm:p-7 border border-slate-100 shadow-sm space-y-5 text-xs sm:text-sm leading-relaxed text-slate-700">
          <div className="flex items-center gap-2 text-[#144732] font-black text-base">
            <ShieldCheck className="w-5 h-5" />
            <span>Privacy Policy (गोपनीयता नीति)</span>
          </div>

          <p>
            <strong>S G M MART ONLINE SERVICE</strong> respects your privacy and is committed to protecting your personal data when you use the SGM Mart mobile application.
          </p>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">1. Information We Collect</h2>
            <p>
              We collect only the information necessary to process your e-commerce orders and provide customer support, including your Name, Mobile Number, Email Address, and Delivery Address.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">2. How We Use Your Data</h2>
            <p>
              Your data is used strictly for order fulfillment, shipping updates, wallet balance management, and 24x7 customer support. We do not sell your personal information to third parties.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">3. Data Security &amp; Deletion</h2>
            <p>
              You can update your profile or request permanent account deletion at any time from your Profile settings inside the app.
            </p>
          </div>

          <div className="space-y-2">
            <h2 className="font-black text-[#144732]">4. Grievance Officer</h2>
            <p>
              <strong>S G M MART ONLINE SERVICE</strong><br />
              Kabirdham (Kawardha), Chhattisgarh, India<br />
              Email: support@sadgurumart.com
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
