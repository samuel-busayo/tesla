import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'FAQ',
  description:
    'Frequently asked questions about Tesla Invest curated funds, multi-currency wallets, KYC limits, withdrawals, and double-entry ledger security.',
  path: '/faq',
});

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return children;
}

