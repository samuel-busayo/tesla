import type { Metadata } from 'next';
import { SHOWCASE_NEWS } from '../../../lib/marketing-data';
import { buildPageMetadata } from '../../../lib/seo';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = SHOWCASE_NEWS.find((item) => item.slug === slug);

  if (!article) {
    return buildPageMetadata({
      title: 'Research Dispatch',
      description: 'Read clean-energy, mobility, and multi-currency platform briefings from Tesla Invest.',
      path: `/news/${slug}`,
    });
  }

  return buildPageMetadata({
    title: article.title,
    description: article.excerpt,
    path: `/news/${article.slug}`,
  });
}

export default function NewsDetailLayout({ children }: { children: React.ReactNode }) {
  return children;
}

