'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, HelpCircle, LogOut } from 'lucide-react';

interface AppHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
}

export default function AppHeader({ title, subtitle, backHref = '/app' }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-40 bg-gradient-to-r from-[#0b2b1e] via-[#144732] to-[#0b2b1e] text-white px-4 py-3.5 shadow-md border-b border-[#d4a359]/30">
      <div className="max-w-3xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Link
            href={backHref}
            className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-[#fef08a] transition-colors shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-black text-white truncate">{title}</h1>
            {subtitle && (
              <p className="text-[10px] font-semibold text-[#fef08a] truncate">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/app/support"
            className="px-2.5 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-bold flex items-center gap-1 transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Help</span>
          </Link>
          <a
            href="/api/auth/logout?target=user&redirect=/app/login"
            className="p-2 rounded-full bg-red-500/20 hover:bg-red-500/40 text-red-100 transition-colors"
            title="Logout"
          >
            <LogOut className="w-4 h-4" />
          </a>
        </div>
      </div>
    </header>
  );
}
