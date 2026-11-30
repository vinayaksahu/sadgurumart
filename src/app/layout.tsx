import type { Metadata, Viewport } from 'next';
import { Outfit, Noto_Sans_Devanagari } from 'next/font/google';
import './globals.css';
import { CartProvider } from '@/lib/cartContext';

const outfit = Outfit({
  subsets: ['latin'],
  display: 'swap',
  variable: '--font-outfit',
});

const notoSansDevanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700', '800', '900'],
  display: 'swap',
  variable: '--font-devanagari',
});

export const metadata: Metadata = {
  title: 'SGM Mart | Online Shopping & Utility Services',
  description: 'SGM Mart - High Quality Daily Essentials, Groceries & Utility Services.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/icon-192.png', sizes: '192x192' },
      { url: '/icon-512.png', sizes: '512x512' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/icon-192.png',
    apple: '/icon-512.png',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
  themeColor: '#0b2b1e',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="hi"
      suppressHydrationWarning
      className={`${outfit.variable} ${notoSansDevanagari.variable} overflow-x-hidden max-w-full`}
    >
      <body className="min-h-screen flex flex-col antialiased selection:bg-[#d4a359] selection:text-[#0b2b1e] overflow-x-hidden w-full max-w-full">
        <CartProvider>
          {children}
        </CartProvider>
      </body>
    </html>
  );
}
