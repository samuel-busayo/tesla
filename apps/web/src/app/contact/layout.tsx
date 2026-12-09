import type { Metadata } from 'next';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'Contact Investor Desk',
  description:
    'Contact Tesla Invest Investor Relations for inquiries about curated funds, multi-currency settlement, or institutional KYC onboarding.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}

