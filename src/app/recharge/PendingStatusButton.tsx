'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';

export default function PendingStatusButton({ rechargeId }: { rechargeId: string }) {
  const [checking, setChecking] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const router = useRouter();

  const handleCheck = async () => {
    setChecking(true);
    setNote(null);
    try {
      const res = await fetch('/api/recharge/sync-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rechargeId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNote(data.error || 'चेक विफल रहा');
      } else if (data.status === 'SUCCESS') {
        setNote('SUCCESS ✓');
        router.refresh();
      } else if (data.status === 'FAILED') {
        setNote('FAILED (रिफंड)');
        router.refresh();
      } else {
        setNote('अभी भी Pending है');
      }
    } catch {
      setNote('नेटवर्क त्रुटि');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-0.5 mt-1">
      <button
        type="button"
        onClick={handleCheck}
        disabled={checking}
        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0f3a29] hover:bg-[#144732] text-[#fef08a] text-[9px] font-bold cursor-pointer disabled:opacity-60 transition-colors"
      >
        <RefreshCw className={`w-2.5 h-2.5 ${checking ? 'animate-spin' : ''}`} />
        <span>{checking ? 'चेक हो रहा...' : 'Check Status'}</span>
      </button>
      {note && <span className="text-[9px] font-semibold text-slate-500">{note}</span>}
    </div>
  );
}
