'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Search, ShieldAlert } from 'lucide-react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { EmptyState, formatMinorUnits, SkeletonRows, StatusBadge } from '../../components/ui/primitives';
import { fetchPublicFundsWithFallback } from '../../lib/marketing-api';
import { PageHero } from '../../components/marketing-ui';
import { StarterRewardPlans } from '../../components/starter-reward-plans';
import { PLATFORM_KPIS } from '../../lib/marketing-data';

type SortOption = 'FEATURED' | 'YIELD_DESC' | 'DURATION_ASC' | 'MIN_ASC';

export default function TeslaInvestmentsCatalogPage() {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [currencyFilter, setCurrencyFilter] = useState('ALL');
  const [riskFilter, setRiskFilter] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('FEATURED');

  const { data: fundsRes, isLoading } = useQuery({
    queryKey: ['public-funds'],
    queryFn: fetchPublicFundsWithFallback,
    retry: false,
  });

  const products = useMemo(() => fundsRes?.data ?? [], [fundsRes]);

  const categories = ['ALL', ...Array.from(new Set(products.map((p) => p.category)))];

  const filtered = useMemo(() => {
    const base = products.filter((p) => {
      const q = search.toLowerCase();
      const matchesSearch =
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.strategyCode.toLowerCase().includes(q);
      const matchesCat = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchesCurr = currencyFilter === 'ALL' || p.currency === currencyFilter;
      const matchesRisk = riskFilter === 'ALL' || p.riskLevel === riskFilter;
      return matchesSearch && matchesCat && matchesCurr && matchesRisk;
    });

    if (sortBy === 'YIELD_DESC') return [...base].sort((a, b) => b.returnRate - a.returnRate);
    if (sortBy === 'DURATION_ASC') return [...base].sort((a, b) => a.durationDays - b.durationDays);
    if (sortBy === 'MIN_ASC') return [...base].sort((a, b) => a.minAmount - b.minAmount);
    return base;
  }, [products, search, categoryFilter, currencyFilter, riskFilter, sortBy]);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-8 w-full">
        <PageHero
          title="Clean Energy, Mobility & Treasury Mandates"
          subtitle="Every curated fund discloses target annualized yield, lockup horizon, platform fee, early-redemption terms, underlying allocation sleeves, and risk classification."
          rightSlot={
            <div className="text-xs text-zinc-400 font-semibold">
              {products.length} Active Mandates · {PLATFORM_KPIS.yieldRangeLabel} p.a.
            </div>
          }
        />

        {/* KPI Bar */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Active Mandates', value: `${products.length} Curated Funds`, sub: 'Fixed & Variable sleeves' },
            { label: 'Target Return Range', value: PLATFORM_KPIS.yieldRangeLabel, sub: 'Illustrative annualized yield' },
            { label: 'Minimum Entry', value: PLATFORM_KPIS.minEntryUsd, sub: 'USD Treasury Reserve tier' },
            { label: 'Settlement Currencies', value: 'USD · EUR', sub: 'Plus instant GBP/NGN FX swap' },
          ].map((k) => (
            <div key={k.label} className="p-4 rounded-2xl bg-[#121216] border border-zinc-800 space-y-1">
              <div className="text-[11px] text-zinc-400 font-medium">{k.label}</div>
              <div className="text-lg font-black text-white">{k.value}</div>
              <div className="text-[11px] text-zinc-500">{k.sub}</div>
            </div>
          ))}
        </div>

        {/* Filter & Sort Controls */}
        <div className="p-4 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="relative w-full sm:flex-1 sm:min-w-[240px]">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search funds, strategy codes (e.g. TI-USD-MM01), or themes..."
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white pl-10 pr-4 py-2.5 focus:outline-none focus:border-[#E82127]"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {['ALL', 'USD', 'EUR', 'GBP', 'NGN'].map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrencyFilter(curr)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold ${currencyFilter === curr
                    ? 'bg-white text-black'
                    : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                    }`}
                >
                  {curr}
                </button>
              ))}
            </div>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="w-full sm:w-auto bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3 py-2.5 focus:outline-none focus:border-[#E82127]"
            >
              <option value="FEATURED">Sort: Recommended</option>
              <option value="YIELD_DESC">Sort: Highest Target Yield</option>
              <option value="DURATION_ASC">Sort: Shortest Term</option>
              <option value="MIN_ASC">Sort: Lowest Minimum</option>
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-zinc-800/80">
            <div className="flex flex-wrap items-center gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold ${categoryFilter === cat
                    ? 'bg-[#E82127] text-white'
                    : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] text-zinc-500 mr-1">Risk:</span>
              {['ALL', 'LOW', 'MEDIUM', 'HIGH'].map((rk) => (
                <button
                  key={rk}
                  type="button"
                  onClick={() => setRiskFilter(rk)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold ${riskFilter === rk
                    ? 'bg-zinc-200 text-black'
                    : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                    }`}
                >
                  {rk}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Fund Cards */}
        {isLoading ? (
          <SkeletonRows count={3} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No funds match your filter"
            description="Try clearing your search query or switching currency, category, or risk filters."
            action={
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('ALL');
                  setCurrencyFilter('ALL');
                  setRiskFilter('ALL');
                }}
                className="px-4 py-2 rounded-xl bg-zinc-800 text-xs font-bold text-white hover:bg-zinc-700"
              >
                Reset Filters
              </button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((p) => {
              const capacityPct = p.totalSlots
                ? Math.min(100, Math.round((p.usedSlots / p.totalSlots) * 100))
                : null;

              return (
                <div
                  key={p.id}
                  className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 hover:border-[#E82127]/40 transition-all flex flex-col justify-between space-y-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-bold">
                        {p.strategyCode} · {p.category} · {p.currency}
                      </span>
                      <StatusBadge status={`${p.riskLevel} RISK`} />
                    </div>

                    <div>
                      <h2 className="font-extrabold text-xl text-white tracking-tight">{p.name}</h2>
                      <p className="text-[11px] text-[#FF3B41] font-medium mt-0.5">{p.subtitle}</p>
                    </div>

                    <p className="text-xs text-zinc-400 leading-relaxed">{p.description}</p>

                    {/* Allocation Segmented Bar */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between text-[10px] text-zinc-400">
                        <span>Target Sleeve Mix</span>
                        <span>{p.suitabilityTier} Suitability</span>
                      </div>
                      <div className="h-2 w-full rounded-full overflow-hidden flex bg-zinc-900">
                        {p.allocationMix.map((slice) => (
                          <div
                            key={slice.label}
                            style={{ width: `${slice.pct}%`, backgroundColor: slice.color }}
                            title={`${slice.label}: ${slice.pct}%`}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-zinc-400">
                        {p.allocationMix.map((slice) => (
                          <span key={slice.label} className="inline-flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: slice.color }} />
                            {slice.pct}% {slice.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5 p-3.5 rounded-xl bg-[#18181E] border border-zinc-800/80 text-xs">
                      <div>
                        <div className="text-[10px] text-zinc-400">Min. Allocation</div>
                        <div className="font-bold text-white">{formatMinorUnits(p.minAmount, p.currency)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Target Return</div>
                        <div className="font-bold text-emerald-400">{p.returnRate}% p.a.</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Term &amp; Payout</div>
                        <div className="font-bold text-white">
                          {p.durationDays}d · {p.returnFrequency}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-400">Platform Fee</div>
                        <div className="font-bold text-white">{p.feeRate}% ({p.returnType})</div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-zinc-400">
                      <span className="inline-flex items-center gap-1">
                        {p.allowEarlyExit ? (
                          <CheckCircle2 size={13} className="text-emerald-400" />
                        ) : (
                          <ShieldAlert size={13} className="text-amber-400" />
                        )}
                        {p.allowEarlyExit
                          ? `Early exit (${((p.earlyExitPenaltyBps ?? 100) / 100).toFixed(1)}% fee)`
                          : 'Locked to maturity'}
                      </span>
                      {capacityPct !== null && (
                        <span>
                          {p.usedSlots}/{p.totalSlots} slots ({capacityPct}%)
                        </span>
                      )}
                    </div>
                  </div>

                  <Link
                    href={`/investments/${p.slug}`}
                    className="w-full py-3 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] flex items-center justify-center gap-2"
                  >
                    Inspect Factsheet &amp; Subscribe <ArrowRight size={15} />
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        {/* Side-by-Side Comparison Matrix */}
        {products.length > 0 && (
          <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
            <div>
              <h2 className="font-bold text-lg text-white">Full Mandate Comparison Matrix</h2>
              <p className="text-xs text-zinc-400">
                Compare terms, minimums, maximums, payout cadence, fees, and redemption rules side-by-side.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[10px]">
                    <th className="pb-3">Fund</th>
                    <th className="pb-3">Code</th>
                    <th className="pb-3">Curr</th>
                    <th className="pb-3">Target p.a.</th>
                    <th className="pb-3">Type / Payout</th>
                    <th className="pb-3">Horizon</th>
                    <th className="pb-3">Min Ticket</th>
                    <th className="pb-3">Fee</th>
                    <th className="pb-3">Early Exit</th>
                    <th className="pb-3">Risk</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {products.map((f) => (
                    <tr key={f.id} className="hover:bg-[#18181E]">
                      <td className="py-3 font-bold text-white">
                        <Link href={`/investments/${f.slug}`} className="hover:text-[#FF3B41]">
                          {f.name}
                        </Link>
                      </td>
                      <td className="py-3 font-mono text-[11px] text-zinc-400">{f.strategyCode}</td>
                      <td className="py-3 font-bold text-white">{f.currency}</td>
                      <td className="py-3 font-extrabold text-emerald-400">{f.returnRate}%</td>
                      <td className="py-3 text-zinc-300">
                        {f.returnType} · {f.returnFrequency}
                      </td>
                      <td className="py-3 text-zinc-300">{f.durationDays}d</td>
                      <td className="py-3 text-zinc-300">{formatMinorUnits(f.minAmount, f.currency)}</td>
                      <td className="py-3 text-zinc-300">{f.feeRate}%</td>
                      <td className="py-3 text-zinc-300">
                        {f.allowEarlyExit
                          ? `Yes (${((f.earlyExitPenaltyBps ?? 100) / 100).toFixed(1)}%)`
                          : 'Maturity Only'}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={f.riskLevel} />
                      </td>
                    </tr>
                  ))}
                </tbody>
            </table>
            </div>
          </div>
        )}

        <StarterRewardPlans />
      </main>

      <MarketingFooter />
    </div>
  );
}
