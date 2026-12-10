'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckCircle2, Copy, Gift, Users } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatCard, StatusBadge } from '../../../components/ui/primitives';

interface ReferralSummary {
  referralCode: string;
  referralLink: string;
  totalReferrals: number;
  rewardedReferrals: number;
  pendingReferrals: number;
  totalRewardsEarnedUsd: number;
  rewardPerReferralUsd: number;
}

interface ReferralRow {
  id: string;
  status: string;
  rewardAmount: number | null;
  currency: string;
  createdAt: string;
  rewardedAt: string | null;
}

export default function ReferralsPage() {
  const { toast } = useAuth();

  const { data: summary, isLoading } = useQuery({
    queryKey: ['my-referrals'],
    queryFn: () => apiRequest<ReferralSummary>('/referrals'),
  });

  const { data: history = [] } = useQuery({
    queryKey: ['my-referrals-history'],
    queryFn: () => apiRequest<ReferralRow[]>('/referrals/history'),
  });

  const { data: rewardStatus } = useQuery({
    queryKey: ['starter-reward-status'],
    queryFn: () =>
      apiRequest<{
        enabled: boolean;
        eligible: boolean;
        claimedAmountMinor: number | null;
        claimedTier: string | null;
      }>('/investments/starter-reward-status'),
  });

  const copyLink = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary.referralLink);
    toast('Referral link copied to clipboard', 'success');
  };

  if (isLoading || !summary) return <SkeletonRows count={3} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Rewards &amp; Referral Program</h1>
        <p className="text-xs text-zinc-400">
          Unlock a first-subscription USD welcome reward ($10–$500) and earn {formatMinorUnits(summary.rewardPerReferralUsd, 'USD')} per referred investor
        </p>
      </div>

      {rewardStatus?.enabled && (
        <div className="p-4 sm:p-6 rounded-2xl bg-gradient-to-br from-[#161B19] to-[#121216] border border-emerald-500/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-400 uppercase tracking-wide">
              <Gift size={15} /> Starter Welcome Reward Program
            </div>
            {rewardStatus.claimedAmountMinor ? (
              <>
                <div className="text-lg font-black text-white flex items-center gap-2">
                  <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
                  +{formatMinorUnits(rewardStatus.claimedAmountMinor, 'USD')} Claimed ({rewardStatus.claimedTier || 'Starter Tier'})
                </div>
                <p className="text-xs text-zinc-400">
                  Your one-time welcome reward was credited directly to your USD ledger wallet.
                </p>
              </>
            ) : rewardStatus.eligible ? (
              <>
                <div className="text-lg font-black text-white">
                  Up to +$500.00 USD on Your First Allocation
                </div>
                <p className="text-xs text-zinc-300">
                  Start with an Elite ($100–$1,000) or Diamond ($1,500–$100,000) bracket in any USD curated fund to receive an automatic welcome credit.
                </p>
              </>
            ) : (
              <>
                <div className="text-sm font-bold text-white">First-Allocation Bonus Already Used</div>
                <p className="text-xs text-zinc-400">
                  Continue earning by inviting friends via your referral link below.
                </p>
              </>
            )}
          </div>
          <Link
            href="/plans"
            className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black text-xs font-extrabold flex items-center justify-center gap-1.5 shrink-0"
          >
            {rewardStatus.eligible ? 'Explore Plans' : 'View Plans'} <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="text-xs text-zinc-400">Your Referral Code</div>
          <div className="text-2xl font-black text-white tracking-wider">{summary.referralCode}</div>
          <div className="text-[11px] text-zinc-400 mt-1 break-all">{summary.referralLink}</div>
        </div>
        <button
          onClick={copyLink}
          className="w-full sm:w-auto min-h-[44px] px-5 py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-2 shrink-0"
        >
          <Copy size={14} /> Copy Invite Link
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Invited" value={String(summary.totalReferrals)} icon={<Users size={16} />} />
        <StatCard label="Rewarded Investors" value={String(summary.rewardedReferrals)} />
        <StatCard
          accent
          label="Total Rewards Earned"
          value={formatMinorUnits(summary.totalRewardsEarnedUsd, 'USD')}
        />
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3">
        <h2 className="font-bold text-base text-white">Referral History</h2>
        {history.length === 0 ? (
          <p className="text-xs text-zinc-400">No referred accounts yet.</p>
        ) : (
          <div className="space-y-2">
            {history.map((r) => (
              <div
                key={r.id}
                className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <span className="text-zinc-300">
                  Invited on {new Date(r.createdAt).toLocaleDateString()}
                </span>
                <div className="flex items-center justify-between sm:justify-end gap-3">
                  {r.rewardAmount !== null && (
                    <span className="font-bold text-emerald-400">
                      +{formatMinorUnits(r.rewardAmount, r.currency)}
                    </span>
                  )}
                  <StatusBadge status={r.status} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

