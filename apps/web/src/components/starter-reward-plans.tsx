'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Gem, Gift, ShieldCheck, TrendingUp } from 'lucide-react';
import type { PlanGroup, StarterRewardTier } from '@investcore/config';
import { formatMinorUnits, StatusBadge } from './ui/primitives';
import { fetchStarterPlansWithFallback } from '../lib/marketing-api';

interface StarterRewardStatusSummary {
  enabled: boolean;
  eligible: boolean;
  hasInvestedBefore?: boolean;
  claimedAmountMinor: number | null;
  claimedTier: string | null;
}

export function StarterRewardPlans({
  rewardStatus,
  compact = false,
  onSelectTier,
}: {
  rewardStatus?: StarterRewardStatusSummary | null;
  compact?: boolean;
  onSelectTier?: (tier: StarterRewardTier) => void;
}) {
  const { data: plansRes } = useQuery({
    queryKey: ['public-starter-plans'],
    queryFn: fetchStarterPlansWithFallback,
    retry: false,
  });

  const tiers = plansRes?.data.tiers ?? [];
  const enabled = rewardStatus ? rewardStatus.enabled : (plansRes?.data.enabled ?? true);

  const [mobileGroup, setMobileGroup] = useState<'ALL' | PlanGroup>('ALL');
  const [selectedId, setSelectedId] = useState<string>('elite-500');

  const selectedTier = tiers.find((t) => t.id === selectedId) || tiers[3] || tiers[0];
  const eliteTiers = tiers.filter((t) => t.group === 'ELITE');
  const diamondTiers = tiers.filter((t) => t.group === 'DIAMOND');

  const handleSelect = (tier: StarterRewardTier) => {
    setSelectedId(tier.id);
    onSelectTier?.(tier);
  };

  if (tiers.length === 0) return null;

  const estTermReturnMinor = selectedTier
    ? Math.round(
        (selectedTier.presetAmountMinor * (selectedTier.targetRatePct / 100) * selectedTier.durationDays) /
          365,
      )
    : 0;

  return (
    <section className="rounded-3xl bg-[#121216] border border-zinc-800 p-4 sm:p-8 space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E82127]/15 border border-[#E82127]/35 text-[11px] font-extrabold text-[#FF3B41] tracking-wide uppercase">
            <Gift size={13} /> Starter &amp; Reward Plans
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Elite &amp; Diamond Allocation Tiers
          </h2>
          <p className="text-xs text-zinc-400 leading-relaxed">
            Pick a structured USD bracket from $100 to $100,000 to match your goal with an audited fund mandate and unlock a one-time welcome bonus on your first qualifying subscription.
          </p>
        </div>

        {rewardStatus ? (
          rewardStatus.claimedAmountMinor ? (
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 text-xs shrink-0 space-y-0.5">
              <div className="flex items-center gap-1.5 font-extrabold text-emerald-400">
                <CheckCircle2 size={15} /> Welcome Bonus Claimed
              </div>
              <div className="text-zinc-300">
                +{formatMinorUnits(rewardStatus.claimedAmountMinor, 'USD')} credited ({rewardStatus.claimedTier || 'Starter Tier'})
              </div>
            </div>
          ) : rewardStatus.eligible ? (
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/35 text-xs shrink-0 space-y-0.5">
              <div className="flex items-center gap-1.5 font-extrabold text-emerald-400">
                <Gift size={15} /> Welcome Reward Eligible
              </div>
              <div className="text-zinc-300">
                Earn +$10 to +$500 USD on your first allocation ($100+)
              </div>
            </div>
          ) : (
            <div className="px-4 py-3 rounded-2xl bg-[#18181E] border border-zinc-800 text-xs shrink-0">
              <div className="font-bold text-zinc-200">Standard Tier Pricing</div>
              <div className="text-zinc-400 text-[11px]">Welcome bonus applies to first subscription only</div>
            </div>
          )
        ) : (
          enabled && (
            <div className="px-4 py-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-xs shrink-0 space-y-0.5">
              <div className="flex items-center gap-1.5 font-extrabold text-emerald-400">
                <Gift size={15} /> First-Allocation Bonus: +$10 to +$500
              </div>
              <div className="text-zinc-400 text-[11px]">Credited automatically to USD wallet</div>
            </div>
          )
        )}
      </div>

      {/* Group Filter Tabs on Mobile/Tablet */}
      <div className="grid grid-cols-3 lg:hidden gap-1.5 bg-[#18181E] p-1 rounded-xl border border-zinc-800">
        {(['ALL', 'ELITE', 'DIAMOND'] as const).map((grp) => (
          <button
            key={grp}
            type="button"
            onClick={() => setMobileGroup(grp)}
            className={`min-h-[40px] px-2 py-2 rounded-lg text-[11px] font-bold transition-colors ${
              mobileGroup === grp ? 'bg-[#E82127] text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            {grp === 'ALL' ? 'All (12)' : grp === 'ELITE' ? 'Elite ($100–$1k)' : 'Diamond ($1.5k+)'}
          </button>
        ))}
      </div>

      {/* Two-Column Elite vs Diamond Tier Cards */}
      <div className={`grid gap-5 ${compact ? 'lg:grid-cols-2' : 'lg:grid-cols-2'}`}>
        {(mobileGroup === 'ALL' || mobileGroup === 'ELITE') && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#18181E] border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#E82127]/15 text-[#E82127] flex items-center justify-center shrink-0">
                  <TrendingUp size={16} />
                </div>
                <div>
                  <h3 className="font-black text-base text-white">Elite Plans</h3>
                  <div className="text-[11px] text-zinc-400">Entry brackets · $100 – $1,000 USD</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-zinc-900 border border-zinc-700 text-[10px] font-bold text-zinc-300 whitespace-nowrap">
                8.50% – 14.50% p.a.
              </span>
            </div>

            <div className="space-y-2">
              {eliteTiers.map((tier) => {
                const active = selectedTier?.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handleSelect(tier)}
                    className={`w-full min-h-[54px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#E82127]/10 border-[#E82127] shadow-md shadow-[#E82127]/10'
                        : 'bg-[#121216] border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-white">
                          {formatMinorUnits(tier.presetAmountMinor, 'USD')}
                        </span>
                        <span className="text-[11px] text-zinc-400">{tier.bracketLabel}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {tier.fundName} · {tier.targetRatePct}% p.a. ({tier.durationDays}d)
                      </div>
                    </div>
                    {enabled && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                        +{formatMinorUnits(tier.welcomeBonusMinor, 'USD')} Bonus
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {(mobileGroup === 'ALL' || mobileGroup === 'DIAMOND') && (
          <div className="p-4 sm:p-5 rounded-2xl bg-[#18181E] border border-zinc-800 space-y-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <Gem size={16} />
                </div>
                <div>
                  <h3 className="font-black text-base text-white">Diamond Plans</h3>
                  <div className="text-[11px] text-zinc-400">Priority brackets · $1,500 – $100,000 USD</div>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-[10px] font-bold text-amber-300 whitespace-nowrap">
                11.75% – 14.50% p.a.
              </span>
            </div>

            <div className="space-y-2">
              {diamondTiers.map((tier) => {
                const active = selectedTier?.id === tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => handleSelect(tier)}
                    className={`w-full min-h-[54px] p-3 rounded-xl border text-left transition-all flex items-center justify-between gap-3 ${
                      active
                        ? 'bg-[#E82127]/10 border-[#E82127] shadow-md shadow-[#E82127]/10'
                        : 'bg-[#121216] border-zinc-800 hover:border-zinc-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-extrabold text-sm text-white">
                          {formatMinorUnits(tier.presetAmountMinor, 'USD')}
                        </span>
                        <span className="text-[11px] text-zinc-400">{tier.bracketLabel}</span>
                      </div>
                      <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                        {tier.fundName} · {tier.targetRatePct}% p.a. ({tier.durationDays}d)
                      </div>
                    </div>
                    {enabled && (
                      <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-[11px] font-extrabold whitespace-nowrap shrink-0">
                        +{formatMinorUnits(tier.welcomeBonusMinor, 'USD')} Bonus
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Selected Plan Preview & Direct Start CTA */}
      {selectedTier && (
        <div className="p-4 sm:p-5 rounded-2xl bg-[#0A0A0C] border border-[#E82127]/35 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm sm:text-base font-black text-white">{selectedTier.tierLabel}</span>
              <StatusBadge status={`${selectedTier.riskLevel} RISK`} />
              <span className="text-xs text-zinc-400">
                Matched Fund: <strong className="text-white">{selectedTier.fundName}</strong>
              </span>
            </div>
            <p className="text-xs text-zinc-400">{selectedTier.highlight}</p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs pt-1">
              <span className="text-zinc-300">
                Entry: <strong className="text-white">{formatMinorUnits(selectedTier.presetAmountMinor, 'USD')}</strong>
              </span>
              <span className="text-zinc-300">
                Est. Term Yield ({selectedTier.durationDays}d):{' '}
                <strong className="text-emerald-400">+{formatMinorUnits(estTermReturnMinor, 'USD')}</strong>
              </span>
              {enabled && (
                <span className="text-emerald-400 font-bold">
                  1st Subscription Bonus: +{formatMinorUnits(selectedTier.welcomeBonusMinor, 'USD')} USD
                </span>
              )}
            </div>
          </div>

          <Link
            href={`/investments/${selectedTier.fundSlug}?amount=${selectedTier.presetAmountMinor / 100}`}
            className="w-full lg:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#E82127] hover:bg-[#C4181D] text-white text-xs font-extrabold flex items-center justify-center gap-2 shrink-0 transition-colors"
          >
            Get Started with {formatMinorUnits(selectedTier.presetAmountMinor, 'USD')} <ArrowRight size={15} />
          </Link>
        </div>
      )}

      <div className="flex items-start gap-2 text-[11px] text-zinc-500 leading-relaxed pt-1">
        <ShieldCheck size={14} className="text-zinc-400 shrink-0 mt-0.5" />
        <span>
          Target yields reflect annualized mandate rates calculated pro-rata over the selected fund lockup. Promotional welcome credits are paid once per investor account upon completing a qualifying first USD allocation ($100+); simulated platform balances do not represent guaranteed financial returns.
        </span>
      </div>
    </section>
  );
}

