'use client';

import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  AlertTriangle,
  CheckCircle2,
  Gift,
  ShieldCheck,
  BarChart3,
  Layers,
} from 'lucide-react';
import { resolveStarterRewardTier } from '@investcore/config';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MarketingNavbar } from '../../components/marketing-navbar';
import { MarketingFooter } from '../../components/marketing-footer';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { EmptyState, formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';
import { fetchPublicFundBySlugWithFallback } from '../../../lib/marketing-api';

export default function FundDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, toast } = useAuth();

  const [majorAmount, setMajorAmount] = useState<string | null>(null);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [autoReinvest, setAutoReinvest] = useState(false);
  const [ackRiskMismatch, setAckRiskMismatch] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const { data: rewardStatus } = useQuery({
    queryKey: ['starter-reward-status'],
    queryFn: () =>
      apiRequest<{
        enabled: boolean;
        eligible: boolean;
        claimedAmountMinor: number | null;
      }>('/investments/starter-reward-status'),
    enabled: Boolean(user),
    retry: false,
  });

  const { data: fundRes, isLoading } = useQuery({
    queryKey: ['public-fund', params.slug],
    queryFn: async () => {
      const res = await fetchPublicFundBySlugWithFallback(params.slug);
      const rawAmount =
        typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('amount') : null;
      const parsedAmount = rawAmount ? Number(rawAmount) : NaN;
      return {
        ...res,
        nowMs: Date.now(),
        urlPresetAmount: Number.isFinite(parsedAmount) && parsedAmount > 0 ? String(parsedAmount) : null,
      };
    },
    enabled: Boolean(params.slug),
    retry: false,
  });

  const fund = fundRes?.data ?? null;
  const referenceNowMs = fundRes?.nowMs ?? null;
  const displayAmount = majorAmount ?? fundRes?.urlPresetAmount ?? '1000';

  const amountMinor = Math.max(0, Math.round((Number(displayAmount) || 0) * 100));
  const estFeeMinor = fund ? Math.round((amountMinor * fund.feeRate) / 100) : 0;
  const estReturnMinor = fund
    ? Math.round((amountMinor * (fund.returnRate / 100) * fund.durationDays) / 365)
    : 0;
  const netReturnMinor = estReturnMinor - estFeeMinor;
  const earlyExitFeeMinor =
    fund && fund.allowEarlyExit
      ? Math.round((amountMinor * (fund.earlyExitPenaltyBps ?? 100)) / 10000)
      : 0;

  const estMaturityDate =
    fund && referenceNowMs
      ? new Date(referenceNowMs + fund.durationDays * 86400_000).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
      : fund
        ? `T+${fund.durationDays} days`
        : '';

  const offeringTerm = fund?.activeTerm ?? (fund ? { ...fund.fallbackTerm, id: 'fallback-term' } : null);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fund) return;
    if (!user) {
      router.push(`/login?next=/investments/${fund.slug}`);
      return;
    }
    if (fund.isFallback) {
      setError('This fund mandate is currently unavailable for live allocation. Please refresh or choose an active fund.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const created = await apiRequest<{
        id: string;
        starterReward?: { tierLabel: string; bonusAmountMinor: number } | null;
      }>('/investments', {
        method: 'POST',
        body: JSON.stringify({
          productId: fund.id,
          amount: amountMinor,
          acceptTerms,
          autoReinvest,
          acknowledgeRiskMismatch: ackRiskMismatch,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
      await queryClient.invalidateQueries({ queryKey: ['my-investments'] });
      await queryClient.invalidateQueries({ queryKey: ['starter-reward-status'] });
      toast(
        created.starterReward
          ? `Subscribed to ${fund.name} & unlocked +${formatMinorUnits(created.starterReward.bonusAmountMinor, 'USD')} USD welcome bonus!`
          : `Subscribed to ${fund.name}`,
        'success',
      );
      router.push('/my-investments');
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : 'Subscription failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 flex-1 w-full space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/investments"
            className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-400 hover:text-white"
          >
            <ArrowLeft size={14} /> Back to Curated Funds
          </Link>
        </div>

        {isLoading ? (
          <SkeletonRows count={5} />
        ) : !fund ? (
          <EmptyState
            title="Curated Fund Not Found"
            description="The requested mandate slug does not exist in the active catalog."
            action={
              <Link
                href="/investments"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E82127] text-xs font-bold text-white"
              >
                Browse Curated Funds
              </Link>
            }
          />
        ) : (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Factsheet */}
            <div className="lg:col-span-7 space-y-6">
              <div className="p-6 sm:p-8 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-zinc-800 text-zinc-300 text-[10px] font-bold">
                    {fund.strategyCode} · {fund.category} · {fund.currency}
                  </span>
                  <StatusBadge status={`${fund.riskLevel} RISK`} />
                  {fund.allowEarlyExit ? (
                    <span className="px-2.5 py-1 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[10px] font-bold">
                      Early Exit Eligible ({((fund.earlyExitPenaltyBps ?? 100) / 100).toFixed(2)}% fee)
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full bg-zinc-800 border border-zinc-700 text-zinc-300 text-[10px] font-bold">
                      Maturity Lockup ({fund.durationDays}d)
                    </span>
                  )}
                </div>

                <div>
                  <h1 className="text-3xl sm:text-4xl font-black text-white">{fund.name}</h1>
                  <p className="text-xs font-semibold text-[#FF3B41] mt-1">{fund.subtitle}</p>
                </div>

                <p className="text-sm text-zinc-300 leading-relaxed">{fund.description}</p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                    <div className="text-[10px] text-zinc-400">Target Return</div>
                    <div className="text-lg font-black text-emerald-400">{fund.returnRate}% p.a.</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                    <div className="text-[10px] text-zinc-400">Lockup Duration</div>
                    <div className="text-lg font-black text-white">{fund.durationDays} Days</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                    <div className="text-[10px] text-zinc-400">Min Allocation</div>
                    <div className="text-lg font-black text-white">
                      {formatMinorUnits(fund.minAmount, fund.currency)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                    <div className="text-[10px] text-zinc-400">Subscription Fee</div>
                    <div className="text-lg font-black text-white">{fund.feeRate}%</div>
                  </div>
                </div>
              </div>

              {/* 6-Month Modeled Index vs Benchmark */}
              <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-bold text-base text-white flex items-center gap-2">
                      <BarChart3 size={17} className="text-[#E82127]" />
                      6-Month Modeled Index vs. Benchmark
                    </h2>
                    <p className="text-[11px] text-zinc-400">
                      Illustrative 10,000 unit trajectory vs. {fund.benchmarkName}
                    </p>
                  </div>
                  <span className="text-[11px] text-zinc-400">{fund.modeledVolatility}</span>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={fund.historicalSeries}>
                      <defs>
                        <linearGradient id="fundFactGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#E82127" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#E82127" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                      <YAxis domain={['auto', 'auto']} stroke="#71717A" fontSize={11} />
                      <Tooltip
                        contentStyle={{ backgroundColor: '#121216', border: '1px solid #27272A', borderRadius: 12, fontSize: 12 }}
                      />
                      <Area
                        type="monotone"
                        dataKey="fundIndex"
                        name={fund.name}
                        stroke="#E82127"
                        fill="url(#fundFactGrad)"
                        strokeWidth={2.5}
                      />
                      <Area
                        type="monotone"
                        dataKey="benchmarkIndex"
                        name={fund.benchmarkName}
                        stroke="#3B82F6"
                        fill="transparent"
                        strokeWidth={1.8}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Underlying Asset Allocation Mix & Parameters */}
              <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-base text-white flex items-center gap-2">
                    <Layers size={17} className="text-[#E82127]" />
                    Target Allocation Sleeves &amp; Fact Sheet
                  </h2>
                  <span className="text-[11px] text-zinc-400">{fund.targetPoolLabel}</span>
                </div>

                <div className="h-3 w-full rounded-full overflow-hidden flex bg-zinc-900">
                  {fund.allocationMix.map((slice) => (
                    <div
                      key={slice.label}
                      style={{ width: `${slice.pct}%`, backgroundColor: slice.color }}
                    />
                  ))}
                </div>

                <div className="grid sm:grid-cols-3 gap-3">
                  {fund.allocationMix.map((slice) => (
                    <div key={slice.label} className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                        <span>{slice.pct}%</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 mt-1">{slice.label}</div>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs pt-2 border-t border-zinc-800/80">
                  <div className="p-3 rounded-xl bg-[#18181E]/70 border border-zinc-800/70">
                    <div className="text-[10px] text-zinc-400 uppercase font-bold">Return Type &amp; Cadence</div>
                    <div className="font-bold text-white mt-0.5">
                      {fund.returnType} · {fund.returnFrequency}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E]/70 border border-zinc-800/70">
                    <div className="text-[10px] text-zinc-400 uppercase font-bold">Allocation Range</div>
                    <div className="font-bold text-white mt-0.5">
                      {formatMinorUnits(fund.minAmount, fund.currency)} –{' '}
                      {fund.maxAmount ? formatMinorUnits(fund.maxAmount, fund.currency) : 'Uncapped'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E]/70 border border-zinc-800/70">
                    <div className="text-[10px] text-zinc-400 uppercase font-bold">Liquidity Policy</div>
                    <div className="font-semibold text-zinc-200 mt-0.5">{fund.liquidityTerms}</div>
                  </div>
                  <div className="p-3 rounded-xl bg-[#18181E]/70 border border-zinc-800/70">
                    <div className="text-[10px] text-zinc-400 uppercase font-bold">Custody &amp; Suitability</div>
                    <div className="font-semibold text-zinc-200 mt-0.5">
                      {fund.suitabilityTier} · {fund.totalSlots ? `${fund.usedSlots}/${fund.totalSlots} slots` : 'Open'}
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                  <div className="text-xs font-bold text-white">Mandate Highlights</div>
                  {fund.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2 text-xs text-zinc-300">
                      <CheckCircle2 size={14} className="text-emerald-400 shrink-0 mt-0.5" />
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              {offeringTerm && (
                <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-bold text-base text-white">{offeringTerm.title}</h2>
                    <span className="text-[10px] text-zinc-400">Version {offeringTerm.version}</span>
                  </div>
                  <p className="text-xs text-zinc-300 leading-relaxed whitespace-pre-line">
                    {offeringTerm.content}
                  </p>
                </div>
              )}
            </div>

            {/* Right Subscription Panel */}
            <div className="lg:col-span-5 p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-5 lg:sticky lg:top-24">
              <h2 className="text-lg font-extrabold text-white">Subscribe to {fund.name}</h2>

              {error && (
                <div className="p-3 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-xs text-red-200 flex items-start gap-2">
                  <AlertTriangle size={15} className="shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubscribe} className="space-y-4">
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-zinc-300">
                    Subscription Principal ({fund.currency})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min={fund.minAmount / 100}
                    value={displayAmount}
                    onChange={(e) => setMajorAmount(e.target.value)}
                    className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-sm font-bold text-white px-4 py-3 focus:outline-none focus:border-[#E82127]"
                  />
                  <div className="flex flex-wrap gap-2">
                    {[
                      Math.round(fund.minAmount / 100),
                      100,
                      300,
                      500,
                      1000,
                      1500,
                      5000,
                      10000,
                    ]
                      .filter((v, idx, arr) => v >= fund.minAmount / 100 && arr.indexOf(v) === idx)
                      .slice(0, 6)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setMajorAmount(String(preset))}
                          className="min-h-[34px] px-2.5 py-1 rounded-lg bg-[#18181E] border border-zinc-800 text-[11px] font-semibold text-zinc-300 hover:border-[#E82127] hover:text-white"
                        >
                          {formatMinorUnits(preset * 100, fund.currency)}
                        </button>
                      ))}
                  </div>
                </div>

                {(() => {
                  const qualifyingTier = resolveStarterRewardTier(amountMinor, fund.currency);
                  const showBonus =
                    qualifyingTier &&
                    (rewardStatus ? rewardStatus.enabled && rewardStatus.eligible : true);
                  if (!qualifyingTier || !showBonus) return null;
                  return (
                    <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/35 text-xs space-y-1">
                      <div className="flex items-center justify-between gap-2 font-extrabold text-emerald-400">
                        <span className="flex items-center gap-1.5">
                          <Gift size={14} /> {qualifyingTier.tierLabel} Welcome Bonus
                        </span>
                        <span>+{formatMinorUnits(qualifyingTier.welcomeBonusMinor, 'USD')}</span>
                      </div>
                      <p className="text-[11px] text-zinc-300">
                        Credited automatically to your USD wallet upon completing your first qualifying subscription ($100+).
                      </p>
                    </div>
                  );
                })()}

                <div className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
                  <div className="flex justify-between text-zinc-400">
                    <span>Principal</span>
                    <span className="font-bold text-white">{formatMinorUnits(amountMinor, fund.currency)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Platform Fee ({fund.feeRate}%)</span>
                    <span className="font-bold text-white">{formatMinorUnits(estFeeMinor, fund.currency)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Total Wallet Debit</span>
                    <span className="font-bold text-white">
                      {formatMinorUnits(amountMinor + estFeeMinor, fund.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-zinc-800 text-zinc-300">
                    <span>Gross Projected Return ({fund.durationDays}d)</span>
                    <span className="font-extrabold text-emerald-400">
                      +{formatMinorUnits(estReturnMinor, fund.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Net Gain After Fee</span>
                    <span className="font-bold text-emerald-300">
                      {netReturnMinor >= 0 ? '+' : ''}
                      {formatMinorUnits(netReturnMinor, fund.currency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-zinc-400">
                    <span>Est. Maturity Date</span>
                    <span className="font-semibold text-white">{estMaturityDate}</span>
                  </div>
                  {fund.allowEarlyExit && (
                    <div className="flex justify-between pt-2 border-t border-zinc-800/70 text-[11px] text-blue-300">
                      <span>Early Exit Penalty ({((fund.earlyExitPenaltyBps ?? 100) / 100).toFixed(2)}%)</span>
                      <span>{formatMinorUnits(earlyExitFeeMinor, fund.currency)}</span>
                    </div>
                  )}
                </div>

                <label className="flex items-center gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoReinvest}
                    onChange={(e) => setAutoReinvest(e.target.checked)}
                    className="accent-[#E82127] w-4 h-4"
                  />
                  <span>Auto-reinvest principal &amp; yield at maturity</span>
                </label>

                {fund.riskLevel === 'HIGH' && (
                  <label className="flex items-start gap-2.5 text-xs text-amber-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={ackRiskMismatch}
                      onChange={(e) => setAckRiskMismatch(e.target.checked)}
                      className="accent-[#E82127] w-4 h-4 mt-0.5"
                    />
                    <span>I acknowledge this is a HIGH risk thematic fund suitable for high-risk tolerance.</span>
                  </label>
                )}

                <label className="flex items-start gap-2.5 text-xs text-zinc-300 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="accent-[#E82127] w-4 h-4 mt-0.5"
                  />
                  <span>
                    I have read and accept the Offering Memorandum terms (v{offeringTerm?.version ?? 1}) and Risk Disclosure.
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={submitting || (Boolean(user) && Boolean(fund.isFallback))}
                  className="w-full min-h-[44px] py-3.5 rounded-xl bg-[#E82127] text-white font-extrabold text-xs hover:bg-[#C4181D] disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  {user
                    ? submitting
                      ? 'Submitting Allocation...'
                      : 'Confirm Subscription'
                    : 'Sign In to Subscribe'}
                  <CheckCircle2 size={16} />
                </button>

                <div className="flex items-center gap-2 text-[11px] text-zinc-400 pt-1">
                  <ShieldCheck size={14} className="text-emerald-400" />
                  <span>Requires approved KYC &amp; sufficient {fund.currency} wallet balance.</span>
                </div>
              </form>
            </div>
          </div>
        )}
      </main>

      <MarketingFooter />
    </div>
  );
}
