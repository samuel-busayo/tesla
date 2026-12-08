'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useParams } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, ArrowUpRight, Calendar, CheckCircle2, Clock, User } from 'lucide-react';
import { MarketingNavbar } from '../../components/marketing-navbar';
import { MarketingFooter } from '../../components/marketing-footer';
import { EmptyState, SkeletonRows } from '../../../components/ui/primitives';
import { fetchPublicNewsDetailWithFallback } from '../../../lib/marketing-api';
import { MarkdownArticleBody } from '../../../components/marketing-ui';
import { SHOWCASE_FUNDS } from '../../../lib/marketing-data';

export default function NewsDetailPage() {
  const params = useParams<{ slug: string }>();
  const { data: articleRes, isLoading } = useQuery({
    queryKey: ['public-news-detail', params.slug],
    queryFn: () => fetchPublicNewsDetailWithFallback(params.slug),
    enabled: Boolean(params.slug),
    retry: false,
  });

  const article = articleRes?.data ?? null;
  const relatedFund =
    SHOWCASE_FUNDS.find((f) => f.slug === article?.relatedFundSlug) || SHOWCASE_FUNDS[0];

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/news" className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white">
            <ArrowLeft size={14} /> Back to Briefings
          </Link>
        </div>

        {isLoading ? (
          <SkeletonRows count={5} />
        ) : !article ? (
          <EmptyState
            title="Research Briefing Not Found"
            description="The requested article could not be located in the CMS or showcase archive."
            action={
              <Link href="/news" className="inline-flex px-5 py-2 rounded-xl bg-[#E82127] text-xs font-bold text-white">
                Return to News
              </Link>
            }
          />
        ) : (
          <article className="p-6 sm:p-10 rounded-3xl bg-[#121216] border border-zinc-800 space-y-7">
            <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-400">
              <span className="px-2.5 py-1 rounded-full bg-[#E82127]/15 text-[#FF3B41] font-bold">
                {article.category}
              </span>
              <span className="flex items-center gap-1">
                <Calendar size={12} />
                {new Date(article.publishedAt).toLocaleDateString()}
              </span>
              <span className="flex items-center gap-1">
                <Clock size={12} />
                {article.readTime}
              </span>
              <span className="flex items-center gap-1">
                <User size={12} />
                {article.author}
              </span>
            </div>

            <div className="space-y-3">
              <h1 className="text-3xl sm:text-4xl font-black text-white leading-tight">{article.title}</h1>
              <p className="text-sm text-zinc-300 leading-relaxed">{article.excerpt}</p>
            </div>

            <div className="relative h-64 sm:h-80 w-full rounded-2xl overflow-hidden border border-zinc-800 bg-black">
              <Image
                src={article.imageKey || '/images/model_s.png'}
                alt={article.title}
                fill
                className="object-cover"
              />
            </div>

            {/* Key Takeaways Callout */}
            <div className="p-5 rounded-2xl bg-[#18181E] border border-zinc-800 space-y-2.5">
              <div className="text-xs font-black text-[#E82127] uppercase tracking-wider">
                Key Takeaways
              </div>
              {article.keyTakeaways.map((tk) => (
                <div key={tk} className="flex items-start gap-2.5 text-xs text-zinc-200">
                  <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                  <span>{tk}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-zinc-800 pt-6">
              <MarkdownArticleBody content={article.content} />
            </div>

            {/* Related Curated Fund Card */}
            <div className="p-5 rounded-2xl bg-gradient-to-r from-[#18181E] to-[#121216] border border-[#E82127]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="text-[10px] font-black text-[#FF3B41] uppercase tracking-wider">
                  Related Curated Mandate
                </div>
                <div className="text-base font-extrabold text-white">{relatedFund.name}</div>
                <div className="text-xs text-zinc-400">
                  {relatedFund.currency} · {relatedFund.returnRate}% p.a. · {relatedFund.durationDays}d Horizon
                </div>
              </div>
              <Link
                href={`/investments/${relatedFund.slug}`}
                className="px-5 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold hover:bg-[#C4181D] inline-flex items-center gap-1.5 shrink-0"
              >
                Inspect Mandate <ArrowUpRight size={14} />
              </Link>
            </div>
          </article>
        )}
      </main>
      <MarketingFooter />
    </div>
  );
}
