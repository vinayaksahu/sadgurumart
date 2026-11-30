'use client';

import React, { useState } from 'react';
import Navbar from '@/components/Navbar';
import Link from 'next/link';
import { Trash2, AlertTriangle, CheckCircle2, ShieldCheck, ArrowRight, UserX, Info } from 'lucide-react';

export default function DeleteAccountPage() {
  const [userCode, setUserCode] = useState('');
  const [mobile, setMobile] = useState('');
  const [reason, setReason] = useState('');
  const [confirmCheckbox, setConfirmCheckbox] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!userCode.trim() || !mobile.trim()) {
      setErrorMessage('Please enter both User ID and registered Mobile Number.');
      return;
    }

    if (!confirmCheckbox) {
      setErrorMessage('Please confirm that you understand account deletion is permanent.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userCode: userCode.trim(),
          mobile: mobile.trim(),
          reason: reason.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit account deletion request.');
      }

      setSuccessMessage(data.message || 'Your account deletion request has been submitted successfully.');
      setUserCode('');
      setMobile('');
      setReason('');
      setConfirmCheckbox(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Error submitting deletion request. Please try again or contact support.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#faf8f2] text-slate-800 flex flex-col font-sans">
      <Navbar />

      <main className="flex-grow max-w-2xl mx-auto px-4 sm:px-6 py-10 w-full">
        {/* Header */}
        <div className="bg-gradient-to-r from-red-900 to-rose-950 rounded-3xl p-8 sm:p-10 text-white shadow-xl mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-red-200 text-xs font-black uppercase tracking-wider mb-3">
            <UserX className="w-4 h-4" />
            <span>Google Play User Data Compliance</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white">Delete Account &amp; Data</h1>
          <p className="text-sm text-red-100 mt-2">
            Request permanent removal of your SGM Mart account and personal information
          </p>
        </div>

        {/* Info card */}
        <div className="bg-amber-50 border border-amber-200 rounded-3xl p-6 text-sm text-amber-900 mb-8 space-y-2">
          <div className="flex items-center gap-2 font-black text-amber-950 text-base">
            <Info className="w-5 h-5 text-amber-700 shrink-0" />
            <span>What happens when you delete your account?</span>
          </div>
          <p className="text-xs sm:text-sm text-amber-800 leading-relaxed">
            Upon processing your request:
          </p>
          <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-amber-900">
            <li>Your login access, active sessions, and profile details (name, email, shipping address) will be permanently revoked and purged.</li>
            <li>Any pending orders should be delivered or cancelled prior to requesting deletion.</li>
            <li>Unused wallet balances or vouchers should be withdrawn before deleting your profile.</li>
            <li>Historical purchase invoice data required by Indian tax/statutory regulations will be retained securely in compliance with the law.</li>
          </ul>
        </div>

        {/* Request Form */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-[#e8e3d5]">
          {successMessage ? (
            <div className="text-center py-8 space-y-4">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-700 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-black text-emerald-900">Request Received</h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">{successMessage}</p>
              <div className="pt-4">
                <Link
                  href="/"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-[#144732] text-white font-bold text-sm hover:bg-[#0b2b1e] transition-all"
                >
                  Return to Home
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {errorMessage && (
                <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-red-800 text-xs sm:text-sm flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  User ID / User Code <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. SGM10001"
                  value={userCode}
                  onChange={(e) => setUserCode(e.target.value)}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-semibold uppercase"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Registered Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="tel"
                  placeholder="10-digit mobile number"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  maxLength={10}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm font-semibold"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Reason for leaving (Optional)
                </label>
                <textarea
                  placeholder="Tell us why you wish to delete your account..."
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={3}
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 text-sm"
                />
              </div>

              <div className="flex items-start gap-3 pt-2">
                <input
                  type="checkbox"
                  id="confirmCheck"
                  checked={confirmCheckbox}
                  onChange={(e) => setConfirmCheckbox(e.target.checked)}
                  className="mt-1 w-4 h-4 rounded text-red-600 focus:ring-red-500 border-slate-300"
                />
                <label htmlFor="confirmCheck" className="text-xs text-slate-600 leading-normal select-none cursor-pointer">
                  I understand that this action is permanent and will remove my account profile, access, and saved details from SGM Mart.
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 px-6 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-sm transition-all shadow-lg hover:shadow-red-600/30 flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <Trash2 className="w-4 h-4" />
                <span>{submitting ? 'Processing Request...' : 'Permanently Delete My Account'}</span>
              </button>
            </form>
          )}
        </div>

        <div className="mt-8 text-center text-xs text-slate-500">
          Need assistance or change your mind? Contact our support at{' '}
          <a href="mailto:drsahu7611@gmail.com" className="font-bold underline text-slate-700">drsahu7611@gmail.com</a>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-[#0b2b1e] text-white py-6 border-t-4 border-[#d4a359] text-center text-xs text-slate-400">
        <div className="max-w-4xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>&copy; 2026 S G M MART ONLINE SERVICE &bull; All Rights Reserved</p>
          <div className="flex items-center gap-4 text-slate-300 text-xs">
            <Link href="/privacy-policy" className="hover:underline">Privacy Policy</Link>
            <Link href="/terms" className="hover:underline">Terms of Service</Link>
            <Link href="/refund-policy" className="hover:underline">Refund Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
