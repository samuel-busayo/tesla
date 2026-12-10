'use client';

import { useQuery } from '@tanstack/react-query';
import { Copy, Users } from 'lucide-react';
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

  const copyLink = async () => {
    if (!summary) return;
    await navigator.clipboard.writeText(summary.referralLink);
    toast('Referral link copied to clipboard', 'success');
  };

  if (isLoading || !summary) return <SkeletonRows count={3} />;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Referral Program</h1>
        <p className="text-xs text-zinc-400">
          Earn {formatMinorUnits(summary.rewardPerReferralUsd, 'USD')} in USD wallet bonus when a referred investor completes their first fund subscription
        </p>
      </div>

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

