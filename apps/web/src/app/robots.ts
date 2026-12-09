import type { MetadataRoute } from 'next';
import { getSiteUrl } from '../lib/seo';

export default function robots(): MetadataRoute.Robots {
  const siteUrl = getSiteUrl();

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin',
          '/dashboard',
          '/portfolio',
          '/my-investments',
          '/wallet',
          '/deposit',
          '/withdraw',
          '/transactions',
          '/statements',
          '/kyc',
          '/bank-accounts',
          '/referrals',
          '/notifications',
          '/profile',
          '/security',
          '/reset-password',
          '/verify-email',
        ],
      },
    ],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

