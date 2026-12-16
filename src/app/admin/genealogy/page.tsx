'use client';

import React, { Suspense } from 'react';
import AdminNavbar from '@/components/AdminNavbar';
import BinaryGenealogyTree from '@/components/BinaryGenealogyTree';

function AdminGenealogyContent() {
  return (
    <BinaryGenealogyTree
      mode="admin"
      title="Binary Genealogy Tree (2-लेग नेटवर्क ट्री)"
      subtitle="एडमिनिस्ट्रेटिव कंट्रोल • असीमित डेप्थ • सभी मेंबर्स का 1:1 मैचिंग व PV वॉल्यूम स्थिति"
      fallbackBackHref="/admin/dashboard"
      unauthorizedRedirect="/adminlogin"
      showResetButton={true}
    />
  );
}

export default function AdminGenealogyPage() {
  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col">
      <AdminNavbar
        title="SGM Mart Staff Admin Desk"
        subtitle="Binary Genealogy Network Tree"
        role="STAFF_ADMIN"
      />
      <Suspense
        fallback={
          <div className="p-24 text-center">
            <div className="w-8 h-8 border-3 border-[#144732] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <div className="text-xs font-bold text-slate-500">
              Loading Admin Genealogy...
            </div>
          </div>
        }
      >
        <AdminGenealogyContent />
      </Suspense>
    </div>
  );
}
