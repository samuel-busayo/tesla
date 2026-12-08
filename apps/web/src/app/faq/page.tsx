'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ChevronDown, Search, ShieldCheck, ArrowRight } from 'lucide-react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { PageHero } from '../../components/marketing-ui';
import { FAQ_ITEMS } from '../../lib/marketing-data';

export default function FaqPage() {
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('ALL');
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const categories = ['ALL', ...Array.from(new Set(FAQ_ITEMS.map((f) => f.category)))];

  const filtered = FAQ_ITEMS.filter((f) => {
    const q = search.toLowerCase();
    const matchesSearch =
      f.q.toLowerCase().includes(q) ||
      f.a.toLowerCase().includes(q) ||
      f.category.toLowerCase().includes(q);
    const matchesCat = activeCategory === 'ALL' || f.category === activeCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-8 w-full">
        <PageHero
          title="Frequently Asked Questions"
          subtitle="Clear operational answers covering our curated fund sleeves, multi-currency FX swaps, double-entry ledger safeguards, KYC daily caps, 24-hour security cooldowns, and maker-checker approvals."
        />

        {/* Search & Category Filters */}
        <div className="p-4 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="relative">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setOpenIndex(0);
              }}
              placeholder="Search topics (e.g. cooldown, dual approval, FX spread, early exit, KYC)..."
              className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-[#E82127]"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setActiveCategory(cat);
                  setOpenIndex(0);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold ${activeCategory === cat
                    ? 'bg-[#E82127] text-white'
                    : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Accordion */}
        <div className="space-y-3">
          {filtered.length === 0 ? (
            <div className="p-8 rounded-2xl bg-[#121216] border border-zinc-800 text-center text-xs text-zinc-400">
              No FAQ entries match your search. Try another keyword or clear filters.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const isOpen = openIndex === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-2xl bg-[#121216] border border-zinc-800 overflow-hidden transition-all"
                >
                  <button
                    type="button"
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="w-full p-5 text-left flex items-center justify-between gap-4 hover:bg-[#18181E]/60 transition-colors"
                  >
                    <div className="space-y-1">
                      <span className="text-[10px] font-extrabold text-[#E82127] uppercase tracking-wider">
                        {item.category}
                      </span>
                      <h2 className="text-sm sm:text-base font-extrabold text-white">{item.q}</h2>
                    </div>
                    <ChevronDown
                      size={18}
                      className={`text-zinc-400 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-[#E82127]' : ''
                        }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 pt-1 text-xs sm:text-sm text-zinc-300 leading-relaxed border-t border-zinc-800/60">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>

        {/* Bottom Help Callout */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#121216] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
              <ShieldCheck size={15} /> Need Direct Compliance or Reviewer Support?
            </div>
            <h3 className="text-lg font-extrabold text-white">Submit an Inquiry to Investor Relations</h3>
            <p className="text-xs text-zinc-400">
              Review our Risk Disclosure, AML Policy, or message our desk directly from the Contact page.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/contact"
              className="px-5 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold hover:bg-[#C4181D] inline-flex items-center gap-1.5"
            >
              Contact Desk <ArrowRight size={14} />
            </Link>
            <Link
              href="/legal/risk-disclosure"
              className="px-5 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-bold hover:bg-zinc-800"
            >
              Risk Disclosure
            </Link>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
