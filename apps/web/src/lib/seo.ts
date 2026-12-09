import type { Metadata } from 'next';

export const SITE_NAME = 'Tesla Invest';
export const DEFAULT_TITLE = 'Tesla Invest — Curated Clean-Energy & Mobility Funds';
export const DEFAULT_DESCRIPTION =
  'Allocate across USD, EUR, GBP, and NGN wallets into curated clean-energy, autonomous mobility, and treasury reserve funds backed by an immutable double-entry ledger.';

export function getSiteUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '') ||
    'http://localhost:3000';

  return raw.replace(/\/+$/, '');
}

interface PageMetaOptions {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
}: PageMetaOptions): Metadata {
  const fullTitle = `${title} | ${SITE_NAME}`;
  const ogImages = [
    {
      url: '/opengraph-image',
      width: 1200,
      height: 630,
      alt: DEFAULT_TITLE,
    },
  ];

  return {
    title: {
      default: fullTitle,
      template: `%s | ${SITE_NAME}`,
    },
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      title: fullTitle,
      description,
      url: path,
      images: ogImages,
    },
    twitter: {
      card: 'summary_large_image',
      title: fullTitle,
      description,
      images: ['/twitter-image'],
    },
    ...(noIndex ? { robots: { index: false, follow: false } } : {}),
  };
}

