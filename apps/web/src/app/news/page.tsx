'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Calendar, Clock, Search, User } from 'lucide-react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { EmptyState, SkeletonRows } from '../../components/ui/primitives';
import { fetchPublicNewsWithFallback } from '../../lib/marketing-api';
import { PageHero } from '../../components/marketing-ui';

export default function TeslaNewsPage() {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('ALL');

  const { data: newsRes, isLoading } = useQuery({
    queryKey: ['public-news'],
    queryFn: () => fetchPublicNewsWithFallback(50),
    retry: false,
  });

  const articles = useMemo(() => newsRes?.data ?? [], [newsRes]);

  const categories = [
    'ALL',
    ...Array.from(new Set(articles.map((a) => a.category).filter(Boolean))),
  ];

  const filtered = articles.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      a.title.toLowerCase().includes(q) ||
      a.excerpt.toLowerCase().includes(q) ||
      a.author.toLowerCase().includes(q);
    const matchesTab = activeTab === 'ALL' || a.category === activeTab;
    return matchesSearch && matchesTab;
  });

  const leadArticle = filtered[0];
  const gridArticles = filtered.slice(1);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-10 w-full">
        <PageHero
          title="Market Dispatches & Engineering Notes"
          subtitle="Curated commentary across clean-energy storage infrastructure, multi-currency FX operations, risk-tier portfolio design, and double-entry ledger engineering."
        />

        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-[#121216] border border-zinc-800">
          <div className="relative w-full sm:flex-1 sm:min-w-[240px]">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search research briefings, authors, or topics..."
              className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-[#E82127]"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {categories.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${activeTab === tab
                  ? 'bg-[#E82127] text-white'
                  : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                  }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <SkeletonRows count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState title="No articles found" description="Try adjusting your search or category filter." />
        ) : (
          <div className="space-y-8">
            {/* Featured Lead Dispatch */}
            {leadArticle && (
              <Link
                href={`/news/${leadArticle.slug}`}
                className="p-6 sm:p-8 rounded-3xl bg-[#121216] border border-zinc-800 hover:border-[#E82127]/40 transition-all grid lg:grid-cols-12 gap-8 items-center group"
              >
                <div className="lg:col-span-5 relative h-60 sm:h-72 w-full rounded-2xl overflow-hidden bg-black border border-zinc-800">
                  <Image
                    src={leadArticle.imageKey || '/images/model_s.png'}
                    alt={leadArticle.title}
                    fill
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-[#E82127] text-white text-[10px] font-extrabold uppercase">
                    Featured · {leadArticle.category}
                  </span>
                </div>
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar size={13} />
                      {new Date(leadArticle.publishedAt).toLocaleDateString()}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Clock size={13} />
                      {leadArticle.readTime}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <User size={13} />
                      {leadArticle.author}
                    </span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-black text-white group-hover:text-[#FF3B41] transition-colors">
                    {leadArticle.title}
                  </h2>
                  <p className="text-sm text-zinc-400 leading-relaxed">{leadArticle.excerpt}</p>
                  <div className="space-y-1.5 pt-2">
                    {leadArticle.keyTakeaways.slice(0, 2).map((tk) => (
                      <div key={tk} className="text-xs text-zinc-300 flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#E82127] mt-1.5 shrink-0" />
                        <span>{tk}</span>
                      </div>
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E82127] pt-2">
                    Read Full Briefing <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            )}

            {/* Remaining Dispatches Grid */}
            {gridArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {gridArticles.map((n) => (
                  <Link
                    key={n.id}
                    href={`/news/${n.slug}`}
                    className="p-5 rounded-2xl bg-[#121216] border border-zinc-800 hover:border-[#E82127]/40 transition-all space-y-4 flex flex-col justify-between group"
                  >
                    <div className="space-y-3.5">
                      <div className="relative h-44 w-full rounded-xl overflow-hidden bg-black/60 border border-zinc-800">
                        <Image
                          src={n.imageKey || '/images/model_s.png'}
                          alt={n.title}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#0A0A0C]/90 border border-zinc-700 text-white text-[10px] font-extrabold">
                          {n.category}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-zinc-400">
                        <span className="inline-flex items-center gap-1">
                          <Calendar size={12} />
                          {new Date(n.publishedAt).toLocaleDateString()}
                        </span>
                        <span>{n.readTime}</span>
                      </div>
                      <h3 className="font-extrabold text-lg text-white group-hover:text-[#FF3B41] leading-snug">
                        {n.title}
                      </h3>
                      <p className="text-xs text-zinc-400 leading-relaxed">{n.excerpt}</p>
                    </div>
                    <div className="flex items-center justify-between pt-3 border-t border-zinc-800 text-xs">
                      <span className="text-zinc-500 truncate pr-2">{n.author}</span>
                      <span className="text-[#E82127] font-bold flex items-center gap-1 shrink-0">
                        Read <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      <MarketingFooter />
    </div>
  );
}
