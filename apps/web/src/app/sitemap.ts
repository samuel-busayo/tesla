import type { MetadataRoute } from 'next';
import { SHOWCASE_FUNDS, SHOWCASE_NEWS } from '../lib/marketing-data';
import { getSiteUrl } from '../lib/seo';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = getSiteUrl();
  const lastModified = new Date('2026-12-09T00:00:00.000Z');

  const staticRoutes = [
    '',
    '/investments',
    '/markets',
    '/plans',
    '/how-it-works',
    '/about',
    '/news',
    '/faq',
    '/contact',
    '/login',
    '/register',
    '/legal/terms',
    '/legal/privacy',
    '/legal/risk-disclosure',
    '/legal/aml',
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${baseUrl}${route}`,
      lastModified,
      changeFrequency: route === '' || route === '/investments' ? ('daily' as const) : ('weekly' as const),
      priority: route === '' ? 1 : route === '/investments' ? 0.9 : 0.7,
    })),
    ...SHOWCASE_FUNDS.map((fund) => ({
      url: `${baseUrl}/investments/${fund.slug}`,
      lastModified,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
    ...SHOWCASE_NEWS.map((article) => ({
      url: `${baseUrl}/news/${article.slug}`,
      lastModified,
      changeFrequency: 'monthly' as const,
      priority: 0.6,
    })),
  ];
}

