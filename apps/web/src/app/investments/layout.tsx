import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Curated Funds',
  description:
    'Compare fixed-income, money-market, clean-energy, and autonomous mobility investment mandates with target annualized yields, fees, and lockup terms.',
  path: '/investments',
});

export default function InvestmentsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

