'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ArrowRightLeft, Globe, Layers } from 'lucide-react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { formatMinorUnits, StatusBadge } from '../../components/ui/primitives';
import {
  fetchPublicFundsWithFallback,
  fetchPublicFxRatesWithFallback,
} from '../../lib/marketing-api';
import { PageHero } from '../../components/marketing-ui';
import { MACRO_BENCHMARKS, PLATFORM_KPIS } from '../../lib/marketing-data';

export default function TeslaMarketsPage() {
  const [fromCurr, setFromCurr] = useState('USD');
  const [toCurr, setToCurr] = useState('EUR');
  const [swapAmount, setSwapAmount] = useState('2500');

  const { data: fxRes } = useQuery({
    queryKey: ['public-fx-rates'],
    queryFn: fetchPublicFxRatesWithFallback,
    retry: false,
  });

  const { data: fundsRes } = useQuery({
    queryKey: ['public-funds-markets'],
    queryFn: fetchPublicFundsWithFallback,
    retry: false,
  });

  const fxRates = useMemo(() => fxRes?.data ?? [], [fxRes]);
  const funds = useMemo(() => fundsRes?.data ?? [], [fundsRes]);

  const chartData = funds.map((f) => ({
    name: f.name.split(' ').slice(0, 2).join(' '),
    yield: f.returnRate,
    fee: f.feeRate,
  }));

  const matchedPair = useMemo(() => {
    if (fromCurr === toCurr) return { rate: 1, spreadBps: 0 };
    const direct = fxRates.find(
      (r) => r.baseCurrency === fromCurr && r.quoteCurrency === toCurr,
    );
    if (direct) return direct;
    const inverse = fxRates.find(
      (r) => r.baseCurrency === toCurr && r.quoteCurrency === fromCurr,
    );
    if (inverse && inverse.rate > 0) {
      return { rate: 1 / inverse.rate, spreadBps: inverse.spreadBps };
    }
    const viaUsdFrom = fxRates.find(
      (r) => r.baseCurrency === fromCurr && r.quoteCurrency === 'USD',
    );
    const viaUsdTo = fxRates.find(
      (r) => r.baseCurrency === 'USD' && r.quoteCurrency === toCurr,
    );
    if (viaUsdFrom && viaUsdTo) {
      return {
        rate: viaUsdFrom.rate * viaUsdTo.rate,
        spreadBps: Math.max(viaUsdFrom.spreadBps, viaUsdTo.spreadBps),
      };
    }
    return null;
  }, [fxRates, fromCurr, toCurr]);

  const numericAmount = Math.max(0, Number(swapAmount) || 0);
  const netFactor = matchedPair ? 1 - matchedPair.spreadBps / 10000 : 1;
  const estimatedQuoteMajor = matchedPair ? numericAmount * matchedPair.rate * netFactor : 0;

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-10 w-full">
        <PageHero
          title="Curated Mandate Yields & FX Desk"
          subtitle="Track target annualized yields across fixed-income, clean-energy, and thematic funds alongside configured multi-currency settlement pairs and macro benchmark drivers."
          rightSlot={
            <span className="text-xs text-zinc-400 font-semibold">
              Primary Unit: USD · {fxRates.length} Active Pairs
            </span>
          }
        />

        {/* Market Stats Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[
            { label: 'Target Return Span', value: PLATFORM_KPIS.yieldRangeLabel, sub: 'Across 5 active curated mandates' },
            { label: 'Configured FX Pairs', value: `${fxRates.length} Active`, sub: PLATFORM_KPIS.currenciesLabel },
            { label: 'FX Desk Spreads', value: '25 – 40 bps', sub: '0.25% to 0.40% deterministic spread' },
            { label: 'Fee Transparency', value: PLATFORM_KPIS.feeRangeLabel, sub: 'Upfront subscription fee on principal' },
          ].map((item) => (
            <div key={item.label} className="p-4 rounded-2xl bg-[#121216] border border-zinc-800 space-y-1">
              <div className="text-[11px] text-zinc-400 font-medium">{item.label}</div>
              <div className="text-lg font-black text-white">{item.value}</div>
              <div className="text-[11px] text-zinc-500">{item.sub}</div>
            </div>
          ))}
        </div>

        <div className="grid lg:grid-cols-12 gap-8 items-start">
          {/* Left 7: BarChart + Macro Benchmarks */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div>
                <h2 className="font-bold text-lg text-white">Annualized Target Yield vs. Platform Fee (%)</h2>
                <p className="text-xs text-zinc-400">
                  Gross target rate compared against upfront management/subscription fee per mandate.
                </p>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                    <YAxis stroke="#71717A" fontSize={11} unit="%" />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121216', border: '1px solid #27272A', borderRadius: 12, fontSize: 12 }}
                    />
                    <Bar dataKey="yield" name="Target Return (% p.a.)" fill="#E82127" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="fee" name="Subscription Fee (%)" fill="#3B82F6" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Sector Macro Benchmark Drivers */}
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <h2 className="font-bold text-lg text-white flex items-center gap-2">
                <Layers size={18} className="text-[#E82127]" />
                Curated Sleeve Yield Drivers &amp; Reference Benchmarks
              </h2>
              <div className="grid sm:grid-cols-2 gap-4">
                {MACRO_BENCHMARKS.map((m) => (
                  <div key={m.sector} className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white">{m.sector}</span>
                      <span className="text-[11px] font-bold text-emerald-400">{m.yieldRef}</span>
                    </div>
                    <div className="text-[11px] text-[#FF3B41] font-semibold">
                      Horizon: {m.duration} · {m.role}
                    </div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{m.driver}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right 5: Interactive FX Converter + All Pairs */}
          <div className="lg:col-span-5 space-y-6">
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-white flex items-center gap-2">
                  <ArrowRightLeft size={17} className="text-[#E82127]" />
                  Quick Multi-Currency FX Estimator
                </h2>
                <Link href="/wallet" className="text-xs font-bold text-[#E82127] hover:underline">
                  Swap in Wallet →
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <label className="text-[11px] text-zinc-400">From Currency</label>
                  <select
                    value={fromCurr}
                    onChange={(e) => setFromCurr(e.target.value)}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl px-3 py-2.5 text-white font-bold"
                  >
                    {['USD', 'EUR', 'GBP', 'NGN'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-zinc-400">To Currency</label>
                  <select
                    value={toCurr}
                    onChange={(e) => setToCurr(e.target.value)}
                    className="w-full bg-[#18181E] border border-zinc-800 rounded-xl px-3 py-2.5 text-white font-bold"
                  >
                    {['USD', 'EUR', 'GBP', 'NGN'].map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] text-zinc-400">Conversion Amount ({fromCurr})</label>
                <input
                  type="number"
                  min={1}
                  value={swapAmount}
                  onChange={(e) => setSwapAmount(e.target.value)}
                  className="w-full bg-[#18181E] border border-zinc-800 rounded-xl px-3.5 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-[#E82127]"
                />
              </div>

              <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
                <div className="flex justify-between text-zinc-400">
                  <span>Reference Mid-Rate</span>
                  <span className="font-mono font-bold text-white">
                    {matchedPair ? `1 ${fromCurr} = ${matchedPair.rate.toFixed(4)} ${toCurr}` : 'Pair unavailable'}
                  </span>
                </div>
                <div className="flex justify-between text-zinc-400">
                  <span>Configured Spread</span>
                  <span className="text-zinc-200">
                    {matchedPair ? `${matchedPair.spreadBps} bps (${(matchedPair.spreadBps / 100).toFixed(2)}%)` : '—'}
                  </span>
                </div>
                <div className="flex justify-between pt-2 border-t border-zinc-800 text-zinc-300">
                  <span>Estimated Settlement Credit</span>
                  <span className="font-black text-emerald-400 text-sm">
                    {formatMinorUnits(Math.round(estimatedQuoteMajor * 100), toCurr)}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-base text-white flex items-center gap-2">
                  <Globe size={18} className="text-[#E82127]" />
                  Multi-Currency FX Pairs
                </h2>
                <span className="text-[10px] text-zinc-400">Atomic Clearing</span>
              </div>
              <div className="space-y-2">
                {fxRates.map((r) => (
                  <div
                    key={r.id}
                    className="p-3 rounded-xl bg-[#18181E] border border-zinc-800 flex items-center justify-between text-xs gap-2"
                  >
                    <div>
                      <div className="font-bold text-white">
                        {r.baseCurrency} / {r.quoteCurrency}
                      </div>
                      {r.deskNote && <div className="text-[10px] text-zinc-500">{r.deskNote}</div>}
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono font-bold text-emerald-400">{r.rate.toFixed(4)}</div>
                      <div className="text-[10px] text-zinc-400">Spread {(r.spreadBps / 100).toFixed(2)}%</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Full Mandate Specifications Table */}
        <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-lg text-white">Active Mandate Specifications</h2>
            <Link href="/investments" className="text-xs font-bold text-[#E82127] hover:underline">
              Explore Full Fund Cards →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[780px]">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[10px]">
                  <th className="pb-3">Fund</th>
                  <th className="pb-3">Category</th>
                  <th className="pb-3">Currency</th>
                  <th className="pb-3">Min Allocation</th>
                  <th className="pb-3">Term &amp; Payout</th>
                  <th className="pb-3">Target Yield</th>
                  <th className="pb-3">Fee</th>
                  <th className="pb-3">Risk</th>
                  <th className="pb-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {funds.map((f) => (
                  <tr key={f.id} className="hover:bg-[#18181E]">
                    <td className="py-3.5 font-bold text-white">{f.name}</td>
                    <td className="py-3.5 text-zinc-300">{f.category}</td>
                    <td className="py-3.5 font-bold text-white">{f.currency}</td>
                    <td className="py-3.5 text-zinc-300">{formatMinorUnits(f.minAmount, f.currency)}</td>
                    <td className="py-3.5 text-zinc-300">{f.durationDays}d · {f.returnFrequency}</td>
                    <td className="py-3.5 font-bold text-emerald-400">{f.returnRate}% p.a.</td>
                    <td className="py-3.5 text-zinc-300">{f.feeRate}%</td>
                    <td className="py-3.5">
                      <StatusBadge status={f.riskLevel} />
                    </td>
                    <td className="py-3.5 text-right">
                      <Link
                        href={`/investments/${f.slug}`}
                        className="inline-flex items-center gap-1 text-[#E82127] font-bold hover:underline"
                      >
                        Details <ArrowRight size={12} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
