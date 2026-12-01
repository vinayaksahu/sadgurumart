'use client';

import React, { useState } from 'react';
import { Trash2, AlertTriangle, CheckCircle2 } from 'lucide-react';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';

export default function AppDeleteAccountPage() {
  const [password, setPassword] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password, reason }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not delete account');
      setSuccess(true);
      setTimeout(() => {
        window.location.href = '/app/login';
      }, 1500);
    } catch (err: any) {
      setError(err.message || 'Error deleting account');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader title="Delete Account" subtitle="खाता स्थायी रूप से हटाएं" backHref="/app/profile" />

      <main className="max-w-3xl mx-auto px-3.5 pt-4">
        <div className="bg-white rounded-3xl p-5 border border-red-100 shadow-sm space-y-4">
          <div className="flex items-center gap-2.5 text-red-600 font-black text-base">
            <Trash2 className="w-5 h-5" />
            <span>Permanent Account Deletion</span>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            खाता हटाने पर आपकी प्रोफाइल, एड्रेस और लॉगिन एक्सेस स्थायी रूप से बंद कर दिया जाएगा।
          </p>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>आपका खाता हटा दिया गया है। लॉगिन पेज पर जा रहे हैं...</span>
            </div>
          ) : (
            <form onSubmit={handleDelete} className="space-y-3 text-xs">
              <input
                type="text"
                placeholder="Reason (optional)"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <input
                type="password"
                required
                placeholder="Confirm Password *"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-black text-xs shadow-md disabled:opacity-50 cursor-pointer"
              >
                {loading ? 'Processing...' : 'Permanently Delete My Account'}
              </button>
            </form>
          )}
        </div>
      </main>

      <AppBottomNav />
    </div>
  );
}
