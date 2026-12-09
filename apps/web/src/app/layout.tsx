import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { AppProviders } from '../components/auth-provider';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0A0A0C',
};

export const metadata: Metadata = {
  title: {
    default: 'Tesla Invest — Curated Funds & Multi-Currency Portfolio Portal',
    template: '%s | Tesla Invest',
  },
  description:
    'Portfolio demonstration wealth management platform featuring curated clean-energy and mobility funds, multi-currency USD/EUR/GBP/NGN wallets, and an immutable double-entry ledger.',
  keywords: ['Tesla Invest', 'curated funds', 'multi-currency', 'fintech portfolio', 'double-entry ledger'],
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
    title: 'Tesla Invest — Curated Funds Portal',
    description: 'Curated clean-energy, mobility, and treasury reserve funds.',
    siteName: 'Tesla Invest',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className={`${inter.className} bg-[#0A0A0C] text-white`}>
        <AppProviders>{children}</AppProviders>
      </body>
    </html>
  );
}
