'use client';

import React, { useState, useEffect } from 'react';
import { HelpCircle, Send, CheckCircle2, Clock } from 'lucide-react';
import AppHeader from '../AppHeader';
import AppBottomNav from '../AppBottomNav';

export default function AppSupportPage() {
  const [tickets, setTickets] = useState<any[]>([]);
  const [category, setCategory] = useState('ORDER_ISSUE');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const loadTickets = () => {
    fetch('/api/support/tickets')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.tickets) setTickets(data.tickets);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadTickets();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccess('');

    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          subject,
          description,
          priority: 'MEDIUM',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit ticket');
      setSuccess('सहायता टिकट सफलतापूर्वक दर्ज हो गया!');
      setSubject('');
      setDescription('');
      loadTickets();
    } catch (err: any) {
      setError(err.message || 'Error submitting ticket');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f4f6f9] text-slate-800 pb-24 font-sans">
      <AppHeader
        title="24x7 Customer Support"
        subtitle="ऑर्डर, डिलीवरी व खाता सहायता"
      />

      <main className="max-w-3xl mx-auto px-3.5 pt-4 space-y-4">
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-3xl p-4 sm:p-5 border border-slate-100 shadow-sm space-y-3.5"
        >
          <div className="flex items-center gap-2 text-sm font-black text-[#144732]">
            <HelpCircle className="w-4 h-4 text-[#92580a]" />
            <span>नया सहायता टिकट दर्ज करें</span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{success}</span>
            </div>
          )}

          <div className="space-y-3 text-xs">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-bold"
            >
              <option value="ORDER_ISSUE">Order &amp; Delivery Issue</option>
              <option value="PAYMENT_ISSUE">Wallet / Payment Issue</option>
              <option value="ACCOUNT_ISSUE">Account / Profile Help</option>
              <option value="GENERAL">General Enquiry</option>
            </select>

            <input
              type="text"
              required
              placeholder="Subject (विषय) *"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
            />

            <textarea
              required
              rows={3}
              placeholder="Describe your issue (अपनी समस्या लिखें) *"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#f4f6f9] border border-slate-200 font-semibold"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-2xl bg-[#144732] text-[#fef08a] font-black text-xs shadow-md flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            <Send className="w-4 h-4" />
            <span>{loading ? 'Submitting...' : 'Submit Support Ticket'}</span>
          </button>
        </form>

        {/* Previous Tickets */}
        <div className="space-y-2.5">
          <h3 className="text-xs font-black uppercase tracking-wider text-slate-500 px-1">
            My Support Tickets ({tickets.length})
          </h3>
          {tickets.map((t) => (
            <div
              key={t.id}
              className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-black text-[#144732]">#{t.ticketNumber}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black inline-flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  {t.status}
                </span>
              </div>
              <div className="font-bold text-slate-800">{t.subject}</div>
              <div className="text-slate-500">{t.description}</div>
              {t.adminReply && (
                <div className="mt-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900">
                  <span className="font-black">Reply: </span>
                  {t.adminReply}
                </div>
              )}
            </div>
          ))}
        </div>
      </main>

      <AppBottomNav />
    </div>
  );
}
