import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Create Account',
  description:
    'Open a Tesla Invest multi-currency account with USD, EUR, GBP, and NGN wallets and access curated clean-energy and mobility funds.',
  path: '/register',
});

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}

