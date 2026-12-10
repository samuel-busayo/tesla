'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Calculator, Repeat, ShieldCheck, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../components/ui/primitives';
import { fetchPublicFundsWithFallback } from '../../lib/marketing-api';
import { PageHero } from '../../components/marketing-ui';
import { StarterRewardPlans } from '../../components/starter-reward-plans';

export default function TeslaPlansPage() {
  const [selectedSlug, setSelectedSlug] = useState<string>('');
  const [mode, setMode] = useState<'LUMP_SUM' | 'DCA_COMPOUND'>('LUMP_SUM');
  const [majorAmount, setMajorAmount] = useState(5000);
  const [monthlyDca, setMonthlyDca] = useState(500);
  const [horizonMonths, setHorizonMonths] = useState(12);

  const { data: fundsRes, isLoading } = useQuery({
    queryKey: ['public-funds-plans'],
    queryFn: fetchPublicFundsWithFallback,
    retry: false,
  });

  const funds = useMemo(() => fundsRes?.data ?? [], [fundsRes]);

  const activeFund = funds.find((f) => f.slug === selectedSlug) || funds[0];

  const amountMinor = Math.round(majorAmount * 100);
  const feeMinor = activeFund ? Math.round((amountMinor * activeFund.feeRate) / 100) : 0;
  const projectedReturnMinor = activeFund
    ? Math.round((amountMinor * (activeFund.returnRate / 100) * activeFund.durationDays) / 365)
    : 0;
  const netReturnMinor = projectedReturnMinor - feeMinor;

  // Compounding & DCA trajectory builder
  const dcaProjection = useMemo(() => {
    if (!activeFund) return { series: [], finalValueMinor: 0, totalContributedMinor: 0, totalGainMinor: 0 };
    const monthlyRate = activeFund.returnRate / 100 / 12;
    const feeFactor = 1 - activeFund.feeRate / 100;
    let totalBalance = majorAmount * feeFactor;
    let totalPrincipal = majorAmount;

    const series = [
      {
        month: 'M0',
        principal: Math.round(totalPrincipal),
        portfolioValue: Math.round(totalBalance),
      },
    ];

    for (let m = 1; m <= horizonMonths; m++) {
      totalBalance = totalBalance * (1 + monthlyRate) + monthlyDca * feeFactor;
      totalPrincipal += monthlyDca;
      series.push({
        month: `M${m}`,
        principal: Math.round(totalPrincipal),
        portfolioValue: Math.round(totalBalance),
      });
    }

    const finalValueMinor = Math.round(totalBalance * 100);
    const totalContributedMinor = Math.round(totalPrincipal * 100);
    return {
      series,
      finalValueMinor,
      totalContributedMinor,
      totalGainMinor: finalValueMinor - totalContributedMinor,
    };
  }, [activeFund, majorAmount, monthlyDca, horizonMonths]);

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-10 w-full">
        <PageHero
          title="Model Projected Fund Returns, Fees & Compounding"
          subtitle="Estimate single-term pro-rata yield using exact backend settlement math, or simulate monthly DCA + Auto-Reinvest compounding across our multi-currency mandates."
        />

        {isLoading || !activeFund ? (
          <SkeletonRows count={4} />
        ) : (
          <div className="space-y-8">
            <StarterRewardPlans
              onSelectTier={(tier) => {
                setSelectedSlug(tier.fundSlug);
                setMajorAmount(tier.presetAmountMinor / 100);
              }}
            />

            {/* Simulator Card */}
            <div className="p-4 sm:p-10 rounded-3xl bg-[#121216] border border-zinc-800 space-y-8">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-800 pb-6">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E82127]/15 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    {mode === 'LUMP_SUM' ? <Calculator size={20} /> : <Repeat size={20} />}
                  </div>
                  <div>
                    <h2 className="font-extrabold text-xl text-white">Interactive Return Simulator</h2>
                    <p className="text-xs text-zinc-400">
                      Illustrative projections only; variable funds fluctuate with simulated performance.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 bg-[#18181E] p-1 rounded-xl border border-zinc-800">
                  <button
                    type="button"
                    onClick={() => setMode('LUMP_SUM')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'LUMP_SUM' ? 'bg-[#E82127] text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                  >
                    Single-Term Lump Sum
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('DCA_COMPOUND')}
                    className={`px-4 py-2 rounded-lg text-xs font-bold transition-all ${mode === 'DCA_COMPOUND' ? 'bg-[#E82127] text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                  >
                    DCA &amp; Auto-Reinvest
                  </button>
                </div>
              </div>

              <div className="grid lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-6">
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-zinc-300">Select Curated Mandate</label>
                    <select
                      value={activeFund.slug}
                      onChange={(e) => setSelectedSlug(e.target.value)}
                      className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                    >
                      {funds.map((f) => (
                        <option key={f.id} value={f.slug}>
                          {f.name} ({f.currency} · {f.returnRate}% p.a. · {f.durationDays}d · Fee {f.feeRate}%)
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <div className="flex justify-between items-center mb-2 text-xs font-semibold">
                      <span className="text-zinc-400">
                        {mode === 'LUMP_SUM' ? 'Subscription Principal' : 'Initial Allocation'}
                      </span>
                      <span className="text-xl font-black text-white">
                        {formatMinorUnits(amountMinor, activeFund.currency)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={Math.max(50, Math.round(activeFund.minAmount / 100))}
                      max={100000}
                      step={50}
                      value={majorAmount}
                      onChange={(e) => setMajorAmount(Number(e.target.value))}
                      className="w-full h-2 bg-[#18181E] rounded-lg cursor-pointer accent-[#E82127]"
                    />
                  </div>

                  {mode === 'DCA_COMPOUND' && (
                    <div className="grid sm:grid-cols-2 gap-4 pt-2">
                      <div>
                        <div className="flex justify-between items-center mb-2 text-xs font-semibold">
                          <span className="text-zinc-400">Monthly DCA Contribution</span>
                          <span className="font-bold text-white">
                            {formatMinorUnits(monthlyDca * 100, activeFund.currency)}/mo
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={5000}
                          step={50}
                          value={monthlyDca}
                          onChange={(e) => setMonthlyDca(Number(e.target.value))}
                          className="w-full h-2 bg-[#18181E] rounded-lg cursor-pointer accent-[#E82127]"
                        />
                      </div>

                      <div>
                        <div className="text-xs font-semibold text-zinc-400 mb-2">Compounding Horizon</div>
                        <div className="grid grid-cols-3 gap-2">
                          {[6, 12, 24].map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setHorizonMonths(m)}
                              className={`py-2.5 px-2 rounded-xl text-[11px] sm:text-xs font-bold border whitespace-nowrap ${horizonMonths === m
                                  ? 'bg-white text-black border-white'
                                  : 'bg-[#18181E] text-zinc-400 border-zinc-800 hover:text-white'
                                }`}
                            >
                              {m} Months
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {mode === 'LUMP_SUM' ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800">
                        <div className="text-[11px] text-zinc-400">Target Rate</div>
                        <div className="text-lg font-black text-emerald-400">{activeFund.returnRate}% p.a.</div>
                      </div>
                      <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800">
                        <div className="text-[11px] text-zinc-400">Fee ({activeFund.feeRate}%)</div>
                        <div className="text-lg font-black text-white">
                          {formatMinorUnits(feeMinor, activeFund.currency)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800">
                        <div className="text-[11px] text-zinc-400">Gross Term Yield</div>
                        <div className="text-lg font-black text-emerald-400">
                          +{formatMinorUnits(projectedReturnMinor, activeFund.currency)}
                        </div>
                      </div>
                      <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800">
                        <div className="text-[11px] text-zinc-400">Net Gain After Fee</div>
                        <div className="text-lg font-black text-white">
                          {netReturnMinor >= 0 ? '+' : ''}
                          {formatMinorUnits(netReturnMinor, activeFund.currency)}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="h-56 w-full p-4 rounded-2xl bg-[#18181E] border border-zinc-800">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={dcaProjection.series}>
                          <defs>
                            <linearGradient id="dcaGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                          <YAxis stroke="#71717A" fontSize={11} />
                          <Tooltip
                            contentStyle={{ backgroundColor: '#121216', border: '1px solid #27272A', borderRadius: 12, fontSize: 12 }}
                          />
                          <Area
                            type="monotone"
                            dataKey="portfolioValue"
                            name={`Projected Value (${activeFund.currency})`}
                            stroke="#10B981"
                            fill="url(#dcaGrad)"
                            strokeWidth={2.5}
                          />
                          <Area
                            type="monotone"
                            dataKey="principal"
                            name={`Contributed Capital (${activeFund.currency})`}
                            stroke="#A1A1AA"
                            fill="transparent"
                            strokeWidth={1.8}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Right Result Summary */}
                <div className="lg:col-span-5 p-6 rounded-2xl bg-[#18181E] border border-[#E82127]/30 space-y-5">
                  <div className="flex items-center justify-between">
                    <StatusBadge status={`${activeFund.riskLevel} RISK`} />
                    <span className="text-[11px] text-zinc-400">{activeFund.strategyCode}</span>
                  </div>

                  {mode === 'LUMP_SUM' ? (
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs uppercase font-bold text-zinc-400">
                          Projected Maturity Value ({activeFund.durationDays} Days)
                        </div>
                        <div className="text-4xl font-black text-white mt-1">
                          {formatMinorUnits(amountMinor + projectedReturnMinor, activeFund.currency)}
                        </div>
                      </div>
                      <div className="space-y-2 text-xs border-t border-zinc-800 pt-3">
                        <div className="flex justify-between text-zinc-400">
                          <span>Return Type &amp; Payout</span>
                          <span className="text-white font-semibold">
                            {activeFund.returnType} · {activeFund.returnFrequency}
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Total Wallet Debit (w/ Fee)</span>
                          <span className="text-white font-semibold">
                            {formatMinorUnits(amountMinor + feeMinor, activeFund.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Early Redemption Rule</span>
                          <span className="text-white font-semibold">
                            {activeFund.allowEarlyExit
                              ? `${((activeFund.earlyExitPenaltyBps ?? 100) / 100).toFixed(2)}% Exit Fee`
                              : 'Held to Maturity'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <div>
                        <div className="text-xs uppercase font-bold text-zinc-400">
                          Projected {horizonMonths}-Month Compounded Balance
                        </div>
                        <div className="text-4xl font-black text-white mt-1">
                          {formatMinorUnits(dcaProjection.finalValueMinor, activeFund.currency)}
                        </div>
                      </div>
                      <div className="space-y-2 text-xs border-t border-zinc-800 pt-3">
                        <div className="flex justify-between text-zinc-400">
                          <span>Total Capital Contributed</span>
                          <span className="text-white font-semibold">
                            {formatMinorUnits(dcaProjection.totalContributedMinor, activeFund.currency)}
                          </span>
                        </div>
                        <div className="flex justify-between text-zinc-400">
                          <span>Net Compounded Yield (after {activeFund.feeRate}% fee)</span>
                          <span className="text-emerald-400 font-bold">
                            +{formatMinorUnits(dcaProjection.totalGainMinor, activeFund.currency)}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  <Link
                    href={`/investments/${activeFund.slug}`}
                    className="w-full py-3.5 rounded-xl bg-[#E82127] text-white font-extrabold text-xs hover:bg-[#C4181D] flex items-center justify-center gap-2"
                  >
                    Review Fund Factsheet &amp; Subscribe <TrendingUp size={15} />
                  </Link>
                </div>
              </div>
            </div>

            {/* Suitability & Portfolio Construction Matrix */}
            <div className="p-6 sm:p-8 rounded-3xl bg-[#121216] border border-zinc-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-xl text-white">Risk Tier &amp; Portfolio Construction Guide</h2>
                  <p className="text-xs text-zinc-400">
                    Illustrative multi-mandate sleeves mapped to investor risk tolerance classifications.
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-emerald-400 font-semibold">
                  <ShieldCheck size={15} /> Enforced via Suitability Check
                </span>
              </div>

              <div className="grid md:grid-cols-3 gap-5">
                {[
                  {
                    tier: 'CONSERVATIVE CORE',
                    risk: 'LOW',
                    yieldSpan: '5.25% – 8.50% p.a.',
                    horizons: '30 – 120 Days',
                    mandates: ['USD Liquidity & Treasury Reserve', 'Tesla Mobility Fixed Income', 'European Clean Grid & Mobility Bond'],
                    desc: 'Prioritizes capital stability, early-exit optionality on USD notes, and deterministic fixed income payouts.',
                  },
                  {
                    tier: 'BALANCED INFRASTRUCTURE',
                    risk: 'MEDIUM',
                    yieldSpan: '11.75% p.a.',
                    horizons: '180 Days',
                    mandates: ['Gigafactory Clean Energy Growth Fund'],
                    desc: 'Targets utility grid storage deployments and quarterly variable distributions with moderate duration.',
                  },
                  {
                    tier: 'HIGH-CONVICTION INNOVATION',
                    risk: 'HIGH',
                    yieldSpan: '14.50% p.a.',
                    horizons: '365 Days',
                    mandates: ['Autonomous & AI Innovation Fund'],
                    desc: 'Long-horizon thematic exposure suited for investors with higher risk tolerance and recurring DCA sizing.',
                  },
                ].map((tier) => (
                  <div key={tier.tier} className="p-5 rounded-2xl bg-[#18181E] border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black text-[#E82127] tracking-wider">{tier.tier}</span>
                      <StatusBadge status={`${tier.risk} RISK`} />
                    </div>
                    <div className="text-xl font-black text-white">{tier.yieldSpan}</div>
                    <div className="text-[11px] text-zinc-400">Lockup Range: {tier.horizons}</div>
                    <p className="text-xs text-zinc-300 leading-relaxed">{tier.desc}</p>
                    <div className="pt-2 border-t border-zinc-800 space-y-1">
                      <div className="text-[10px] uppercase font-bold text-zinc-500">Included Funds</div>
                      {tier.mandates.map((m) => (
                        <div key={m} className="text-[11px] text-white font-semibold">• {m}</div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      <MarketingFooter />
    </div>
  );
}
