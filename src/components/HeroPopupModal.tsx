'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, ArrowRight } from 'lucide-react';

const STORAGE_KEY = 'sgm_hero_promo_popup_seen_v1';

export default function HeroPopupModal() {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const isSeen = sessionStorage.getItem(STORAGE_KEY);
    if (!isSeen) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 450);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleClose = () => {
    sessionStorage.setItem(STORAGE_KEY, 'true');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[100001] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Sadguru Mart Promotional Offer"
    >
      <div className="fixed inset-0" onClick={handleClose} />

      <div className="relative w-full max-w-lg bg-[#0b2b1e] rounded-3xl shadow-2xl border-2 border-[#d4a359] overflow-hidden z-10 animate-in zoom-in-95 duration-200 flex flex-col max-h-[92vh]">
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 z-20 p-2 rounded-full bg-black/65 hover:bg-black/85 text-white border border-[#d4a359]/60 shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
          aria-label="Close popup"
          title="बंद करें (Close)"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Poster Image */}
        <div className="w-full overflow-hidden bg-[#0b2b1e] flex items-center justify-center">
          <img
            src="/hero-popup.jpg"
            alt="Sadguru Mart - Everything You Need, In One App! Play Store App Launching By 5 December"
            className="w-full h-auto max-h-[76vh] object-contain"
          />
        </div>

        {/* Action Footer */}
        <div className="px-4 py-3 bg-gradient-to-r from-[#144732] via-[#1a5b40] to-[#0b2b1e] border-t border-[#d4a359]/40 flex items-center justify-between gap-3">
          <button
            onClick={handleClose}
            className="px-4 py-2 rounded-xl border border-white/25 hover:bg-white/10 text-white/90 text-xs font-bold transition-colors cursor-pointer"
          >
            बंद करें (Close)
          </button>

          <Link
            href="/register"
            onClick={handleClose}
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#d4a359] via-[#fef08a] to-[#bc853c] text-[#0b2b1e] text-xs sm:text-sm font-black shadow-md hover:opacity-95 transition-all hover:scale-[1.02] active:scale-95"
          >
            <span>आज ही जुड़ें (Join Now)</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>
        </div>
      </div>
    </div>
  );
}
