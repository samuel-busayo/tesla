import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'About Tesla Invest',
  description:
    'Learn about Tesla Invest’s double-entry PostgreSQL accounting architecture, multi-currency treasury settlement, and institutional compliance controls.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}

