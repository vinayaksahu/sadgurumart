'use client';

import React, { useState, useEffect } from 'react';
import { User, Lock, ArrowRight, Eye, EyeOff, ShoppingBag, ShieldCheck } from 'lucide-react';
import Link from 'next/link';

export default function AppLoginPage() {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [matchedAccounts, setMatchedAccounts] = useState<Array<{ userCode: string; name: string; rank?: string }>>([]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const prefillId = params.get('id') || params.get('userCode') || '';
      if (prefillId) {
        setIdentifier(prefillId.toUpperCase());
      }
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const res = await fetch('/api/auth/user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        if (data.multipleAccounts && data.accounts) {
          setMatchedAccounts(data.accounts);
        }
        throw new Error(data.error || 'Login failed');
      }

      setMatchedAccounts([]);
      setSuccess(true);
      setTimeout(() => {
        window.location.href = '/app';
      }, 600);
    } catch (err: any) {
      setError(err.message || 'Invalid Login Details');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#0b2b1e] via-[#144732] to-[#f8f6f0] flex flex-col justify-between p-4 sm:p-6 font-sans">
      <div className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md bg-white rounded-3xl p-7 sm:p-9 shadow-2xl border border-[#d4a359]/40">
          {/* Brand Logo & Header */}
          <div className="text-center mb-7">
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-white p-1.5 mb-3 shadow-lg border-2 border-[#d4a359]">
              <img src="/sgm_logo.png" alt="SGM Mart" className="w-full h-full object-contain" />
            </div>
            <div className="text-[11px] uppercase tracking-[0.2em] text-[#92580a] font-black">
              SGM MART
            </div>
            <h1 className="text-2xl font-black text-[#144732] tracking-tight mt-0.5">
              Welcome Back
            </h1>
            <p className="text-xs text-slate-500 mt-1 font-medium">
              Smart E-Commerce Shopping &amp; Utility Services
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold text-center">
              {error}
            </div>
          )}

          {matchedAccounts.length > 0 && (
            <div className="mb-5 p-4 rounded-2xl bg-amber-50 border border-amber-300">
              <div className="text-xs font-bold text-amber-900 mb-2">
                इस मोबाइल/ईमेल से {matchedAccounts.length} अकाउंट लिंक हैं। लॉगिन करने के लिए चुनें:
              </div>
              <div className="space-y-2">
                {matchedAccounts.map((acc) => (
                  <button
                    key={acc.userCode}
                    type="button"
                    onClick={() => {
                      setIdentifier(acc.userCode);
                      setMatchedAccounts([]);
                      setError('');
                    }}
                    className="w-full text-left p-2.5 rounded-xl bg-white border border-amber-300 hover:border-[#144732] hover:bg-emerald-50 transition-all flex items-center justify-between cursor-pointer"
                  >
                    <div>
                      <div className="font-black text-xs text-[#144732]">{acc.userCode}</div>
                      <div className="text-[11px] text-slate-600">{acc.name}</div>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                      चुनें
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {success && (
            <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
              लॉगिन सफल! ऐप खुल रहा है...
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                User ID / Mobile / Email
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="Enter ID or Mobile Number"
                  className="w-full pl-10 pr-4 py-3 bg-[#f8f6f0] border border-[#d8d0bf] rounded-xl text-sm text-slate-900 font-semibold focus:outline-none focus:border-[#144732] transition-colors"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
                Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter Password"
                  className="w-full pl-10 pr-12 py-3 bg-[#f8f6f0] border border-[#d8d0bf] rounded-xl text-sm text-slate-900 font-semibold focus:outline-none focus:border-[#144732] transition-colors"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-slate-600"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || success}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#144732] to-[#0b2b1e] hover:opacity-95 text-[#fef08a] font-black text-sm shadow-lg shadow-[#144732]/25 transition-all flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <span>{loading ? 'Signing In...' : 'Sign In to SGM Mart'}</span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-center gap-4 text-[11px] font-semibold text-slate-500">
            <Link href="/app/privacy-policy" className="hover:text-[#144732]">Privacy Policy</Link>
            <span>&bull;</span>
            <Link href="/app/terms" className="hover:text-[#144732]">Terms</Link>
            <span>&bull;</span>
            <Link href="/app/support" className="hover:text-[#144732]">Help</Link>
          </div>
        </div>
      </div>

      <div className="text-center text-[11px] text-slate-500 font-medium pt-4">
        <span className="inline-flex items-center gap-1">
          <ShieldCheck className="w-3.5 h-3.5 text-[#144732]" />
          100% Secure E-Commerce &amp; Utility Platform
        </span>
      </div>
    </div>
  );
}
