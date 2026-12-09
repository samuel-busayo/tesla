import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Yield & DCA Simulator',
  description:
    'Simulate lump-sum and monthly Dollar-Cost Averaging returns across Tesla Invest fixed and variable curated yield mandates.',
  path: '/plans',
});

export default function PlansLayout({ children }: { children: React.ReactNode }) {
  return children;
}

