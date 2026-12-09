import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Briefings & Research',
  description:
    'Read research notes and platform dispatches covering clean-energy grid storage, multi-currency FX operations, and fund allocation strategy.',
  path: '/news',
});

export default function NewsLayout({ children }: { children: React.ReactNode }) {
  return children;
}

