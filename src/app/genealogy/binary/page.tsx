'use client';

import React, { Suspense } from 'react';
import MemberNavbar from '@/components/MemberNavbar';
import BinaryGenealogyTree from '@/components/BinaryGenealogyTree';

function MemberGenealogyContent() {
  return (
    <BinaryGenealogyTree
      mode="member"
      title="Binary Genealogy Tree (2-लेग बाइनरी ट्री)"
      subtitle="अनलिमिटेड डेप्थ • 10% 1:1 मैचिंग • सटीक ट्री व्यू व लाइव मेंबर जानकारी"
      fallbackBackHref="/dashboard"
      unauthorizedRedirect="/login"
      showResetButton={true}
    />
  );
}

export default function BinaryGenealogyPage() {
  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
      <MemberNavbar />
      <Suspense
        fallback={
          <div className="p-24 text-center">
            <div className="w-8 h-8 border-3 border-[#144732] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <div className="text-xs font-bold text-slate-500">
              Loading Binary Genealogy...
            </div>
          </div>
        }
      >
        <MemberGenealogyContent />
      </Suspense>
    </div>
  );
}
