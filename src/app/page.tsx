import React from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import ProductCard from '@/components/ProductCard';
import HomeGallery from '@/components/HomeGallery';
import { prisma } from '@/lib/prisma';
import { getSystemSettings } from '@/lib/settings';
import AdminNoticeBanner from '@/components/AdminNoticeBanner';
import AdminPopupModal from '@/components/AdminPopupModal';
import { 
  ShoppingBag, 
  Sparkles, 
  ShieldCheck, 
  TrendingUp, 
  Users, 
  Award, 
  ArrowRight, 
  CheckCircle2, 
  Layers, 
  PhoneCall, 
  MessageSquare,
  Lock,
  ChevronRight,
  Download,
  Smartphone
} from 'lucide-react';

export const revalidate = 60; // ISR: Ultra-fast cached responses, background revalidation every 60s

export default async function HomePage() {
  let featuredProducts: any[] = [];
  let galleryItems: any[] = [];
  let settings: any = null;

  try {
    const [prods, gallery, stngs] = await Promise.all([
      prisma.product.findMany({
        where: { isActive: true },
        include: { category: true },
        orderBy: { createdAt: 'desc' },
        take: 8,
      }),
      prisma.galleryItem.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      }),
      getSystemSettings(),
    ]);
    featuredProducts = prods;
    galleryItems = gallery;
    settings = stngs;
  } catch (err) {
    console.error('HomePage data fetch error:', err);
  }
  const categories = [
    { name: 'किचन केयर (Kitchen Care)', count: 'इलायची व अमृततुल्य चाय', icon: '🍃', desc: 'असम की चुनिंदा पत्तियाँ व प्राकृतिक इलायची' },
    { name: 'हेल्थ केयर (Health Care)', count: 'तुलसी ड्रॉप्स व बेरी जूस', icon: '🌿', desc: 'रोगमुक्त जीवन हेतु 100% प्राकृतिक सप्लीमेंट्स' },
    { name: 'पर्सनल केयर (Personal Care)', count: 'सैफ्रन फेस वॉश व पेस्ट', icon: '✨', desc: 'दैनिक त्वचा पोषण एवं ओरल हाइजीन' },
    { name: 'होम केयर (Home Care)', count: 'प्रीमियम अगरबत्ती व धूप', icon: '🪔', desc: 'गुलाब, मोगरा और चंदन की पवित्र खुशबू' },
    { name: 'ब्यूटी केयर (Beauty Care)', count: 'हेयर ऑयल व शैम्पू', icon: '🌸', desc: 'बालों की जड़ों को पोषण एवं प्राकृतिक चमक' },
    { name: 'कपड़े (Clothing)', count: 'डेली वियर व एथनिक', icon: '👔', desc: 'उच्च गुणवत्ता वाले आरामदायक परिधान' },
    { name: 'ज्वेलरी (Jewellery)', count: 'पारंपरिक व ट्रेंडी डिजाइन्स', icon: '💎', desc: 'फैशन एक्सेसरीज एवं प्रीमियम आभूषण' },
    { name: 'एग्रीकल्चर (Agriculture)', count: 'जैविक खाद व उत्पाद', icon: '🌱', desc: 'किसानों की उपज बढ़ाने हेतु प्राकृतिक पोषण' },
    { name: 'इलेक्ट्रॉनिक्स (Electronics)', count: 'स्मार्ट गैजेट्स व एप्लायंसेज', icon: '⚡', desc: 'किफायती दाम पर आधुनिक तकनीकी उपकरण' },
  ];

  const highlights = [
    { title: 'किफायती उत्पाद बंडल', subtitle: 'हर परिवार के अनुकूल शुद्ध व उपयोगी सामान', icon: CheckCircle2 },
    { title: 'स्मार्ट सेविंग्स व कैशबैक', subtitle: 'हर खरीदारी पर विशेष डिस्काउंट व लॉयल्टी रिवार्ड्स', icon: TrendingUp },
    { title: 'सुरक्षित एवं त्वरित पेआउट्स', subtitle: 'सत्यापित बैंक ट्रांसफर व पारदर्शी सिस्टम', icon: ShieldCheck },
    { title: '100% कानूनी एवं प्रमाणित', subtitle: 'कस्टमर प्रोटेक्शन डायरेक्ट सेलिंग नियम 2021 अनुकूल', icon: Award },
  ];

  return (
    <div className="min-h-screen bg-[#f8f6f0] text-[#1f2937] font-sans flex flex-col selection:bg-[#d4a359] selection:text-[#0b2b1e]">
      <Navbar />

      {/* Admin Broadcast Notice (Only visible to logged-in members as requested) */}
      {settings?.noticeEnabled && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 w-full">
          <AdminNoticeBanner
            enabled={settings.noticeEnabled}
            type={settings.noticeType}
            title={settings.noticeTitle}
            text={settings.noticeText}
            link={settings.noticeLink}
            requireMemberLogin={true}
          />
        </div>
      )}

      {/* Global Screen Popup Modal (If enabled for ALL or GUESTS) */}
      {settings?.popupEnabled && (settings.popupTarget === 'ALL' || settings.popupTarget === 'GUESTS') && (
        <AdminPopupModal
          enabled={settings.popupEnabled}
          title={settings.popupTitle}
          content={settings.popupContent}
          imageUrl={settings.popupImageUrl}
          buttonText={settings.popupButtonText}
          buttonLink={settings.popupButtonLink}
          updatedAt={settings.updatedAt}
        />
      )}

      {/* Hero Section */}
      <section className="relative pt-10 pb-16 sm:pt-14 sm:pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden bg-[#f6f4ee]">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-[#e4dfd3] text-[#0f3a29] text-[11px] font-semibold tracking-wide">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                उत्पादों के साथ आत्मनिर्भर व्यापार का अवसर
              </div>

              <h1 className="text-3xl sm:text-5xl lg:text-[52px] font-bold text-[#0f3a29] tracking-tight leading-[1.14]">
                मार्केट रेट पर उपयोगी उत्पाद,{' '}
                <span className="text-[#a67628]">स्मार्ट बचत और रिवार्ड्स</span>
              </h1>

              <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
                किचन, पर्सनल केयर और स्वास्थ्यवर्धक आयुर्वेदिक उत्पादों की सीधी खरीदारी करें तथा SGM Mart के स्मार्ट शॉपिंग एवं डायरेक्ट सेलिंग पार्टनर रिवार्ड नेटवर्क का लाभ उठाएं।
              </p>

              {/* Clean, Balanced CTA Buttons */}
              <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 pt-1">
                <Link
                  href="/register"
                  className="px-6 py-3.5 rounded-xl bg-[#0f3a29] hover:bg-[#144732] text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 text-center"
                >
                  <span>आज ही मेंबर बनें (Start Now)</span>
                  <ArrowRight className="w-4 h-4 shrink-0 text-[#c89a49]" />
                </Link>
                <Link
                  href="/login"
                  className="px-6 py-3.5 rounded-xl bg-white border border-[#d8d1c2] hover:border-[#0f3a29] text-[#0f3a29] font-semibold text-sm transition-colors flex items-center justify-center gap-2 text-center"
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>डिस्ट्रीब्यूटर लॉगिन</span>
                </Link>
                <a
                  href="/sgm-mart.apk"
                  download="SGM-Mart.apk"
                  className="px-5 py-3.5 rounded-xl bg-[#f1ede3] hover:bg-[#e6e0d2] border border-[#d8d1c2] text-[#0f3a29] font-semibold text-sm transition-colors flex items-center justify-center gap-2 text-center"
                >
                  <Smartphone className="w-4 h-4 text-[#a67628] shrink-0" />
                  <span>Android APK</span>
                  <Download className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              {/* 4 Feature Highlights */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-6 border-t border-[#e0dacb]">
                {highlights.map((h, i) => {
                  const Icon = h.icon;
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-bold text-[#0f3a29]">
                        <Icon className="w-3.5 h-3.5 text-[#a67628] flex-shrink-0" />
                        <span className="leading-tight">{h.title}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 leading-snug">
                        {h.subtitle}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Side Refined Showcase Card */}
            <div id="rewards" className="lg:col-span-5">
              <div className="bg-[#0f3a29] border border-[#c89a49]/50 rounded-2xl p-6 sm:p-7 text-white shadow-lg">
                <div className="flex items-center justify-between border-b border-white/10 pb-4 mb-5">
                  <div className="text-[11px] uppercase tracking-widest text-[#fef08a] font-semibold">
                    Customer &amp; Partner Rewards
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-slate-100 text-[10px] font-semibold">
                    स्मार्ट खरीदारी
                  </span>
                </div>

                <div className="space-y-3">
                  <div className="bg-white/[0.06] rounded-xl p-4 border border-white/10 flex justify-between items-center gap-3">
                    <div>
                      <div className="text-[11px] text-slate-300">रिटेल बचत एवं डिस्काउंट</div>
                      <div className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5">
                        5% – 50% Retail Profit
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 shrink-0">
                      सीधी बचत
                    </span>
                  </div>

                  <div className="bg-white/[0.06] rounded-xl p-4 border border-white/10 flex justify-between items-center gap-3">
                    <div>
                      <div className="text-[11px] text-slate-300">सेल्फ परचेस कैशबैक</div>
                      <div className="text-lg sm:text-xl font-bold text-white tabular-nums mt-0.5">
                        10% BV Cashback
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-amber-500/20 text-amber-200 shrink-0">
                      हर खरीदारी पर
                    </span>
                  </div>

                  <div className="bg-white/[0.06] rounded-xl p-4 border border-white/10 flex justify-between items-center gap-3">
                    <div>
                      <div className="text-[11px] text-slate-300">पार्टनर सेल्स टर्नओवर इंसेंटिव</div>
                      <div className="text-lg sm:text-xl font-bold text-[#fef08a] mt-0.5">
                        टीम टर्नओवर रिवार्ड्स
                      </div>
                    </div>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/10 text-slate-200 shrink-0">
                      DS Rules 2021
                    </span>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-xs text-slate-300">
                  <span>आधिकारिक पोर्टल</span>
                  <span className="text-[#fef08a] font-semibold">www.sadgurumart.com</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9 Categories Section */}
      <section id="categories" className="py-16 bg-white border-y border-[#e4dfd3]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-10">
            <span className="text-[11px] uppercase tracking-[0.18em] text-[#a67628] font-semibold">
              Comprehensive Segments
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0f3a29] tracking-tight mt-1">
              एक ही प्लेटफ़ॉर्म पर 9 प्रमुख प्रोडक्ट कैटेगरी
            </h2>
            <p className="text-sm text-slate-600 mt-2">
              दैनिक जीवन में इस्तेमाल होने वाले गुणवत्ता युक्त उत्पाद मार्केट कॉम्पिटिटिव दरों पर उपलब्ध।
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {categories.map((c, i) => (
              <div
                key={i}
                className="p-5 rounded-2xl bg-[#faf9f5] border border-[#e4dfd3] hover:border-[#0f3a29]/40 transition-colors flex items-start gap-4"
              >
                <div className="w-11 h-11 rounded-xl bg-white border border-[#e4dfd3] flex items-center justify-center text-2xl shrink-0">
                  {c.icon}
                </div>
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#0f3a29]">{c.name}</h3>
                  <div className="text-xs font-semibold text-[#a67628] mt-0.5">{c.count}</div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{c.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Live Products Showcase Section (Direct from DB, No Login Required) */}
      <section id="products" className="py-20 bg-[#f8f6f0] border-b border-[#e8e3d5]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4 mb-12">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#144732]/10 border border-[#144732]/20 text-[#144732] text-xs font-black tracking-wide uppercase mb-3">
                <ShoppingBag className="w-3.5 h-3.5 text-[#d4a359]" />
                लाइव प्रोडक्ट कैटलॉग (Live Products)
              </div>
              <h2 className="text-3xl sm:text-4xl font-black text-[#144732] tracking-tight">
                लोकप्रिय उत्पाद एवं <span className="text-[#92580a]">विशेष कॉम्बो पैक</span>
              </h2>
              <p className="text-slate-600 text-sm font-medium mt-1">
                एडमिन पैनल से लाइव अपडेटेड प्रोडक्ट्स — बिना लॉगिन किए भी सीधे कार्ट में जोड़ें व ऑर्डर करें।
              </p>
            </div>

            <Link
              href="/store"
              className="px-6 py-3 rounded-2xl bg-[#144732] hover:bg-[#0b2b1e] text-[#fef08a] font-black text-xs shadow-md transition-all flex items-center gap-2 shrink-0 group"
            >
              <span>सभी उत्पाद स्टोर देखें (View Full Store)</span>
              <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {featuredProducts.length === 0 ? (
            <div className="p-12 text-center bg-white rounded-3xl border border-[#e8e3d5]">
              <ShoppingBag className="w-12 h-12 text-slate-300 mx-auto mb-3" />
              <div className="text-sm font-bold text-slate-600">प्रोडक्ट्स लोड हो रहे हैं...</div>
              <p className="text-xs text-slate-400 mt-1">एडमिन इन्वेंट्री डेस्क से नए प्रोडक्ट्स जोड़े जा सकते हैं।</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((p) => (
                <ProductCard key={p.id} product={p as any} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Photo Gallery Section (Updated from Admin Panel) */}
      <HomeGallery items={galleryItems as any} />

      {/* Footer */}
      <footer className="bg-[#0b2b1e] text-white pt-14 pb-8 border-t-4 border-[#d4a359]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-white/10">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-full bg-[#144732] flex items-center justify-center font-black text-white border border-[#d4a359]">
                  SGM
                </div>
                <span className="font-black text-xl tracking-tight text-white">SGM MART</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed font-medium">
                SGM Mart Online Service Pvt. Ltd. दैनिक उपयोग के उपयोगी उत्पादों के साथ हर भारतीय परिवार के लिए स्वरोजगार व समृद्धि का मार्ग।
              </p>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#d4a359] uppercase tracking-wider mb-4">Quick Links</h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li><Link href="/login" className="hover:text-white">Member Sign In</Link></li>
                <li><Link href="/register" className="hover:text-white">New Registration</Link></li>
                <li><Link href="/adminlogin" className="hover:text-white">Staff Admin Login</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#d4a359] uppercase tracking-wider mb-4">Legal & Compliance</h4>
              <ul className="space-y-2 text-xs text-slate-300">
                <li><Link href="/privacy-policy" className="hover:text-white font-semibold text-emerald-400">Privacy Policy (गोपनीयता नीति)</Link></li>
                <li><Link href="/terms" className="hover:text-white">Terms of Service (नियम व शर्तें)</Link></li>
                <li><Link href="/refund-policy" className="hover:text-white">Return & Refund Policy (वापसी नीति)</Link></li>
                <li><Link href="/delete-account" className="hover:text-white text-red-300">Delete Account (खाता हटाएं)</Link></li>
                <li><Link href="/rules#certificates" className="hover:text-white">वैधानिक दस्तावेज़ (Certificates)</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-sm font-bold text-[#d4a359] uppercase tracking-wider mb-4">Support & Portal</h4>
              <div className="space-y-2 text-xs text-slate-300">
                <p className="flex items-center gap-2"><MessageSquare className="w-3.5 h-3.5 text-[#22c55e]" /> 24x7 ऑनलाइन सपोर्ट टिकट</p>
                <p className="text-[#fef08a] font-semibold mt-2">www.sadgurumart.com</p>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-4">
            <div>
              © 2026 SGM MART ONLINE SERVICE PVT. LTD. All Rights Reserved.
            </div>
            <div className="flex items-center gap-4">
              <span>Customer First • Always Transparent</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
