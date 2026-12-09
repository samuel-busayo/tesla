import type { Metadata } from 'next';
import { SHOWCASE_FUNDS } from '../../../lib/marketing-data';
import { buildPageMetadata } from '../../../lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const fund = SHOWCASE_FUNDS.find((item) => item.slug === slug);

  if (!fund) {
    return buildPageMetadata({
      title: 'Curated Fund Details',
      description: 'Review curated fund strategy details, target yield, lockup horizon, and subscription terms.',
      path: `/investments/${slug}`,
    });
  }

  return buildPageMetadata({
    title: fund.name,
    description: `${fund.name} (${fund.currency}) — ${fund.returnRate}% p.a. target over ${fund.durationDays} days. ${fund.description}`,
    path: `/investments/${fund.slug}`,
  });
}

export default function FundDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}

