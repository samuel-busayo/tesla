'use client';

import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Users, TrendingUp, AlertTriangle, Shield, Play, CheckCircle2, XCircle } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../lib/api-client';
import { useAuth } from '../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatCard, StatusBadge } from '../../components/ui/primitives';

interface AdminOverview {
  totalUsers: number;
  activeInvestmentsCount: number;
  aumUsdCents: number;
  pendingKycCount: number;
  pendingWithdrawalsCount: number;
  pendingWithdrawalsUsdCents: number;
  activeFundsCount: number;
  recentWithdrawals: Array<{
    id: string;
    reference: string;
    userName: string;
    amount: number;
    currency: string;
    status: string;
    requestedAt: string;
    requiresDualApproval: boolean;
  }>;
  recentAuditLogs: Array<{
    id: string;
    actorEmail: string | null;
    action: string;
    module: string;
    createdAt: string;
  }>;
}

export default function AdminOverviewPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();

  const { data, isLoading } = useQuery({
    queryKey: ['admin-overview'],
    queryFn: () => apiRequest<AdminOverview>('/admin/overview'),
  });

  const handleApproveWithdrawal = async (id: string) => {
    try {
      const res = await apiRequest<{ stage: string }>(`/admin/withdrawals/${id}/approve`, {
        method: 'POST',
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      toast(`Withdrawal ${res.stage}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Approval failed', 'error');
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    try {
      await apiRequest(`/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Declined during compliance review' }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      toast('Withdrawal rejected and reserved funds refunded', 'info');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Rejection failed', 'error');
    }
  };

  const runMaturities = async () => {
    try {
      const res = await apiRequest<{ settledCount: number }>('/admin/jobs/run-maturities', {
        method: 'POST',
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-overview'] });
      toast(`Maturity job completed: ${res.settledCount} position(s) settled`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Job execution failed', 'error');
    }
  };

  if (isLoading || !data) return <SkeletonRows count={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Operations &amp; Finance Overview</h1>
          <p className="text-xs text-zinc-400">
            Real-time metrics aggregated directly from PostgreSQL double-entry ledger &amp; compliance queues
          </p>
        </div>
        <button
          onClick={runMaturities}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white hover:border-[#E82127] flex items-center justify-center gap-2 shrink-0"
        >
          <Play size={14} className="text-[#E82127]" /> Run Maturity &amp; Snapshot Job
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          accent
          label="Active AUM (USD Eq.)"
          value={formatMinorUnits(data.aumUsdCents, 'USD')}
          sub={`${data.activeInvestmentsCount} active positions across ${data.activeFundsCount} funds`}
          icon={<TrendingUp size={17} className="text-emerald-400" />}
        />
        <StatCard
          label="Registered Users"
          value={String(data.totalUsers)}
          icon={<Users size={17} className="text-blue-400" />}
        />
        <StatCard
          label="Pending Withdrawals"
          value={String(data.pendingWithdrawalsCount)}
          sub={`${formatMinorUnits(data.pendingWithdrawalsUsdCents, 'USD')} awaiting approval`}
          icon={<AlertTriangle size={17} className="text-amber-400" />}
        />
        <StatCard
          label="Pending KYC Reviews"
          value={String(data.pendingKycCount)}
          sub="Awaiting compliance action"
          icon={<Shield size={17} className="text-[#E82127]" />}
        />
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base text-white">Recent Withdrawal Queue</h2>
            <Link href="/admin/withdrawals" className="text-xs text-[#E82127] font-bold hover:underline whitespace-nowrap">
              Manage All →
            </Link>
          </div>

          {/* Mobile Queue Cards */}
          <div className="md:hidden space-y-3">
            {data.recentWithdrawals.map((w) => (
              <div key={w.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2.5 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-white truncate">{w.userName}</div>
                    <div className="text-[11px] text-zinc-400 font-mono truncate">{w.reference}</div>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-sm text-white">
                    {formatMinorUnits(w.amount, w.currency)}
                  </span>
                  {w.requiresDualApproval && (
                    <span className="text-[10px] text-amber-400 font-semibold">Dual Approval</span>
                  )}
                </div>
                {(w.status === 'PENDING' || w.status === 'PROCESSING') && (
                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/70">
                    <button
                      onClick={() => handleApproveWithdrawal(w.id)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold flex items-center justify-center gap-1"
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button
                      onClick={() => handleRejectWithdrawal(w.id)}
                      className="min-h-[40px] px-3 py-2 rounded-lg bg-[#E82127]/15 text-[#FF3B41] font-bold flex items-center justify-center gap-1"
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                  <th className="pb-3">User</th>
                  <th className="pb-3">Amount</th>
                  <th className="pb-3">Status</th>
                  <th className="pb-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {data.recentWithdrawals.map((w) => (
                  <tr key={w.id} className="hover:bg-[#18181E]">
                    <td className="py-3 font-semibold text-white">
                      <div>{w.userName}</div>
                      <div className="text-[10px] text-zinc-400 font-mono">{w.reference}</div>
                    </td>
                    <td className="py-3 font-bold text-white whitespace-nowrap">
                      {formatMinorUnits(w.amount, w.currency)}
                    </td>
                    <td className="py-3">
                      <StatusBadge status={w.status} />
                    </td>
                    <td className="py-3">
                      {(w.status === 'PENDING' || w.status === 'PROCESSING') && (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleApproveWithdrawal(w.id)}
                            className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold flex items-center gap-1 whitespace-nowrap"
                          >
                            <CheckCircle2 size={12} /> Approve
                          </button>
                          <button
                            onClick={() => handleRejectWithdrawal(w.id)}
                            className="px-2.5 py-1 rounded bg-[#E82127]/15 text-[#FF3B41] font-bold flex items-center gap-1 whitespace-nowrap"
                          >
                            <XCircle size={12} /> Reject
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4 p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base text-white">Recent Audit Events</h2>
            <Link href="/admin/audit-logs" className="text-xs text-[#E82127] font-bold hover:underline whitespace-nowrap">
              Explore →
            </Link>
          </div>
          <div className="space-y-2.5 text-xs">
            {data.recentAuditLogs.map((a) => (
              <div key={a.id} className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                <div className="font-bold text-white break-words">{a.action}</div>
                <div className="text-[10px] text-zinc-400 mt-0.5 break-all">
                  {a.actorEmail || 'System'} · {new Date(a.createdAt).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
