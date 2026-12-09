import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Sign In',
  description:
    'Sign in to your Tesla Invest portal to manage USD, EUR, GBP, and NGN wallets, curated fund allocations, and security settings.',
  path: '/login',
});

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}

