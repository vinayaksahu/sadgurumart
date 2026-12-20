'use client';

import React, { useState } from 'react';
import {
  Landmark,
  QrCode,
  CreditCard,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  KeyRound,
  Smartphone,
} from 'lucide-react';
import ImageUploader from '@/components/ImageUploader';
import { formatGoogleDriveUrl } from '@/lib/imageUtils';

interface Props {
  formData: any;
  handleInputChange: (field: string, value: any) => void;
  onSubmit: (e: React.FormEvent) => void;
}

const GATEWAY_PROVIDERS = [
  { id: 'RAZORPAY', label: 'Razorpay' },
  { id: 'CASHFREE', label: 'Cashfree' },
  { id: 'PHONEPE', label: 'PhonePe PG' },
  { id: 'PAYTM', label: 'Paytm PG' },
  { id: 'CUSTOM', label: 'Custom / Other API' },
];

export default function PaymentSettingsTab({ formData, handleInputChange, onSubmit }: Props) {
  const [showSecret, setShowSecret] = useState(false);
  const [showWebhookSecret, setShowWebhookSecret] = useState(false);

  const qrPreview = formData.companyQrImageUrl
    ? formatGoogleDriveUrl(formData.companyQrImageUrl)
    : '/payment-qr.jpg';

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* 1. Company Official Bank Account Details */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#144732]/10 text-[#144732] flex items-center justify-center shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#144732]">
                Company Bank Details (कंपनी बैंक विवरण)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                ये बैंक विवरण Checkout पेज एवं Add Fund (Wallet Top-up) पेज दोनों जगह ग्राहकों को दिखेंगे।
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black bg-emerald-100 text-emerald-800 w-fit">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Live on Checkout & Add Fund
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Bank Name (बैंक का नाम)</label>
            <input
              type="text"
              value={formData.companyBankName || ''}
              onChange={(e) => handleInputChange('companyBankName', e.target.value)}
              placeholder="e.g. State Bank of India"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Account Holder Name (खाताधारक का नाम)</label>
            <input
              type="text"
              value={formData.companyAccountName || ''}
              onChange={(e) => handleInputChange('companyAccountName', e.target.value)}
              placeholder="e.g. SGM Mart Online Service Pvt. Ltd."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Account Number (खाता संख्या)</label>
            <input
              type="text"
              value={formData.companyAccountNumber || ''}
              onChange={(e) => handleInputChange('companyAccountNumber', e.target.value)}
              placeholder="e.g. 45402311868"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">IFSC Code (आईएफएससी कोड)</label>
            <input
              type="text"
              value={formData.companyIfscCode || ''}
              onChange={(e) => handleInputChange('companyIfscCode', e.target.value.toUpperCase())}
              placeholder="e.g. SBIN0002880"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono font-bold uppercase focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5 md:col-span-2">
            <label className="text-xs font-black text-slate-700">Branch Name / Address (शाखा)</label>
            <input
              type="text"
              value={formData.companyBranch || ''}
              onChange={(e) => handleInputChange('companyBranch', e.target.value)}
              placeholder="e.g. Main Branch, Raipur"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Company UPI ID & QR Scanner */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-start gap-3 pb-4 border-b border-slate-100">
          <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <QrCode className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-black text-[#144732]">
              UPI ID & QR Scanner Image (यूपीआई एवं क्यूआर स्कैनर)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              ग्राहक PhonePe, Google Pay, Paytm आदि से इस UPI ID या QR कोड को स्कैन करके तुरंत भुगतान कर सकते हैं।
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
                <Smartphone className="w-3.5 h-3.5 text-[#144732]" />
                <span>Official UPI ID</span>
              </label>
              <input
                type="text"
                value={formData.companyUpiId || ''}
                onChange={(e) => handleInputChange('companyUpiId', e.target.value)}
                placeholder="e.g. sgmmart@upi"
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-black text-slate-700">
                QR Scanner Image URL या अपलोड करें
              </label>
              <input
                type="text"
                value={formData.companyQrImageUrl || ''}
                onChange={(e) => handleInputChange('companyQrImageUrl', e.target.value)}
                placeholder="/payment-qr.jpg or https://..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono focus:bg-white focus:border-[#144732] focus:outline-none"
              />
              <div className="pt-2">
                <ImageUploader
                  label="Upload New QR Scanner Image"
                  value={formData.companyQrImageUrl || ''}
                  onChange={(url) => handleInputChange('companyQrImageUrl', url)}
                  folder="general"
                />
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-[#faf8f4] border-2 border-dashed border-[#d4a359] rounded-2xl p-4 text-center space-y-2">
              <div className="text-[11px] font-black text-[#144732] uppercase tracking-wider">
                Live QR Preview
              </div>
              <div className="w-48 h-48 mx-auto rounded-xl overflow-hidden bg-white border border-slate-200 shadow-sm flex items-center justify-center p-2">
                <img
                  src={qrPreview}
                  alt="Company Payment QR"
                  className="w-full h-full object-contain"
                />
              </div>
              <div className="text-xs font-mono font-bold text-slate-700 break-all">
                {formData.companyUpiId || 'UPI ID not set'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 3. Payment Gateway API Configuration */}
      <div className="bg-white border-2 border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-800 flex items-center justify-center shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-[#144732]">
                Payment Gateway API Settings (पेमेंट गेटवे API)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Razorpay, Cashfree, PhonePe, Paytm या अन्य ऑनलाइन पेमेंट गेटवे की API Keys यहाँ सुरक्षित रखें।
              </p>
            </div>
          </div>

          <label className="inline-flex items-center gap-2.5 cursor-pointer bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2 shrink-0">
            <input
              type="checkbox"
              checked={Boolean(formData.paymentGatewayEnabled)}
              onChange={(e) => handleInputChange('paymentGatewayEnabled', e.target.checked)}
              className="w-4 h-4 accent-[#144732] rounded cursor-pointer"
            />
            <span className="text-xs font-black text-slate-800">
              {formData.paymentGatewayEnabled ? 'Gateway Enabled' : 'Gateway Disabled'}
            </span>
          </label>
        </div>

        <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-900">
          <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>सुरक्षा सूचना:</strong> आपकी Secret Key और Webhook Secret केवल सर्वर पर सुरक्षित रहती हैं और कभी भी पब्लिक API में नहीं दिखाई जातीं।
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Gateway Provider</label>
            <select
              value={formData.paymentGatewayProvider || 'RAZORPAY'}
              onChange={(e) => handleInputChange('paymentGatewayProvider', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            >
              {GATEWAY_PROVIDERS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Mode (Environment)</label>
            <select
              value={formData.paymentGatewayMode || 'TEST'}
              onChange={(e) => handleInputChange('paymentGatewayMode', e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-bold focus:bg-white focus:border-[#144732] focus:outline-none"
            >
              <option value="TEST">TEST / Sandbox Mode</option>
              <option value="LIVE">LIVE / Production Mode</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Merchant ID (Optional)</label>
            <input
              type="text"
              value={formData.paymentGatewayMerchantId || ''}
              onChange={(e) => handleInputChange('paymentGatewayMerchantId', e.target.value)}
              placeholder="e.g. MID / Merchant ID"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700 flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-slate-500" />
              <span>API Key ID / Client ID</span>
            </label>
            <input
              type="text"
              value={formData.paymentGatewayKeyId || ''}
              onChange={(e) => handleInputChange('paymentGatewayKeyId', e.target.value)}
              placeholder="rzp_live_xxxxxxxxxxxx"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono focus:bg-white focus:border-[#144732] focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">API Key Secret</label>
            <div className="relative">
              <input
                type={showSecret ? 'text' : 'password'}
                value={formData.paymentGatewayKeySecret || ''}
                onChange={(e) => handleInputChange('paymentGatewayKeySecret', e.target.value)}
                placeholder="Enter Key Secret"
                className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono focus:bg-white focus:border-[#144732] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowSecret((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle secret visibility"
              >
                {showSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-black text-slate-700">Webhook Secret (Optional)</label>
            <div className="relative">
              <input
                type={showWebhookSecret ? 'text' : 'password'}
                value={formData.paymentGatewayWebhookSecret || ''}
                onChange={(e) => handleInputChange('paymentGatewayWebhookSecret', e.target.value)}
                placeholder="Enter Webhook Secret"
                className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-slate-300 bg-slate-50 text-xs font-mono focus:bg-white focus:border-[#144732] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowWebhookSecret((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Toggle webhook secret visibility"
              >
                {showWebhookSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center gap-2 text-[11px] font-bold">
          {formData.paymentGatewayEnabled ? (
            <span className="inline-flex items-center gap-1.5 text-emerald-700">
              <CheckCircle2 className="w-4 h-4" />
              Active: {formData.paymentGatewayProvider || 'RAZORPAY'} ({formData.paymentGatewayMode || 'TEST'} mode)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <AlertCircle className="w-4 h-4" />
              Gateway बंद है — Checkout पर कंपनी Bank Details, UPI ID व QR Scanner दिखाया जाएगा।
            </span>
          )}
        </div>
      </div>
    </form>
  );
}
