import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Markets & FX Desk',
  description:
    'Explore multi-currency FX conversion rates across USD, EUR, GBP, and NGN alongside clean-energy and treasury benchmarks.',
  path: '/markets',
});

export default function MarketsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

