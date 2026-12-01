'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  User,
  MapPin,
  Lock,
  Save,
  CheckCircle2,
  AlertTriangle,
  Trash2,
  LogOut,
  FileText,
} from 'lucide-react';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';

interface AppProfileClientProps {
  user: {
    name: string;
    userCode: string;
    email: string;
    mobile: string;
    addressLine: string;
    city: string;
    state: string;
    pincode: string;
  };
}

export default function AppProfileClient({ user }: AppProfileClientProps) {
  const [email, setEmail] = useState(user.email || '');
  const [mobile, setMobile] = useState(user.mobile || '');
  const [addressLine, setAddressLine] = useState(user.addressLine || '');
  const [city, setCity] = useState(user.city || '');
  const [stateName, setStateName] = useState(user.state || '');
  const [pincode, setPincode] = useState(user.pincode || '');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/profile/edit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          mobile,
          addressLine,
          city,
          state: stateName,
          pincode,
          currentPassword: currentPassword || undefined,
          newPassword: newPassword || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not update profile');
      }
      setSuccess('प्रोफाइल सफलतापूर्वक अपडेट हो गई!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err: any) {
      setError(err.message || 'Error saving profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader
        title="My Profile (मेरी प्रोफाइल)"
        subtitle={`${user.name} • ${user.userCode}`}
      />

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-4">
        {/* Clean Customer Identity Card */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-lg flex items-center justify-center shrink-0">
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-black text-slate-900 truncate">{user.name}</h2>
            <p className="text-xs text-slate-500 font-semibold">
              Account ID: {user.userCode} &bull; {user.mobile}
            </p>
          </div>
        </div>

        {/* Profile & Address Form */}
        <form
          onSubmit={handleSave}
          className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-4"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#144732]">
              <User className="w-4 h-4" />
              <span>Contact Details (संपर्क विवरण)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-500 mb-1">
                  Mobile Number *
                </label>
                <input
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
                />
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#144732]">
              <MapPin className="w-4 h-4" />
              <span>Delivery Address (डिलीवरी पता)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="text"
                placeholder="House No, Street, Area"
                value={addressLine}
                onChange={(e) => setAddressLine(e.target.value)}
                className="sm:col-span-2 w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <input
                type="text"
                placeholder="City"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <input
                type="text"
                placeholder="State"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <input
                type="text"
                maxLength={6}
                placeholder="Pincode"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-2 text-xs font-black uppercase tracking-wider text-[#144732]">
              <Lock className="w-4 h-4" />
              <span>Change Password (Optional)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <input
                type="password"
                placeholder="Current Password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
              <input
                type="password"
                placeholder="New Password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{loading ? 'Saving...' : 'Save Changes'}</span>
          </button>
        </form>

        {/* Legal & Account Actions */}
        <div className="bg-white rounded-3xl p-4 border border-slate-100 shadow-sm space-y-2.5 text-xs">
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <Link href="/app/privacy-policy" className="font-bold text-slate-700 flex items-center gap-2">
              <FileText className="w-4 h-4 text-[#144732]" />
              <span>Privacy Policy &amp; Terms</span>
            </Link>
            <Link href="/app/terms" className="text-[#144732] font-black">
              View &rarr;
            </Link>
          </div>

          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <Link href="/app/delete-account" className="font-bold text-red-600 flex items-center gap-2">
              <Trash2 className="w-4 h-4" />
              <span>Delete Account (खाता हटाएं)</span>
            </Link>
            <Link href="/app/delete-account" className="text-red-600 font-black">
              Manage &rarr;
            </Link>
          </div>

          <a
            href="/api/auth/logout?target=user&redirect=/app/login"
            className="w-full mt-2 py-3 rounded-2xl bg-red-50 hover:bg-red-100 text-red-700 font-black text-xs flex items-center justify-center gap-2 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout from SGM Mart</span>
          </a>
        </div>
      </main>

      <AppBottomNav />
    </div>
  );
}
