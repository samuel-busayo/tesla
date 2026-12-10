'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, XCircle } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, Modal, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface WithdrawalRow {
  id: string;
  reference: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status: string;
  requiresDualApproval: boolean;
  firstApprovedBy?: string | null;
  requestedAt: string;
  user?: { email: string };
  bankAccount?: { bankName: string; accountNumber: string; accountName: string };
}

export default function AdminWithdrawalsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [reason, setReason] = useState('');

  const { data: withdrawals = [], isLoading } = useQuery({
    queryKey: ['admin-withdrawals', statusFilter],
    queryFn: () =>
      apiRequest<WithdrawalRow[]>(`/admin/withdrawals?status=${statusFilter}&limit=50`),
  });

  const approve = async (id: string) => {
    try {
      const res = await apiRequest<{ stage: string }>(`/admin/withdrawals/${id}/approve`, {
        method: 'POST',
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
      toast(`Withdrawal: ${res.stage.replace(/_/g, ' ')}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Approval failed', 'error');
    }
  };

  const reject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectId) return;
    await apiRequest(`/admin/withdrawals/${rejectId}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    setRejectId(null);
    setReason('');
    await queryClient.invalidateQueries({ queryKey: ['admin-withdrawals'] });
    toast('Withdrawal rejected and reserved funds returned to investor wallet', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Withdrawal Approval Queue</h1>
          <p className="text-xs text-zinc-400">
            Supports dual-admin maker-checker sign-off for high-value payouts
          </p>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
          {['ALL', 'PENDING', 'PROCESSING', 'COMPLETED', 'REJECTED'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`min-h-[40px] px-3.5 py-2 rounded-full text-xs font-bold shrink-0 whitespace-nowrap ${
                statusFilter === s ? 'bg-[#E82127] text-white' : 'bg-[#121216] border border-zinc-800 text-zinc-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={4} />
        ) : (
          <>
            {/* Mobile Withdrawal Queue Cards */}
            <div className="md:hidden space-y-3">
              {withdrawals.map((w) => (
                <div key={w.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-zinc-400 truncate">{w.reference}</div>
                      <div className="text-sm font-black text-white mt-0.5">
                        {formatMinorUnits(w.netAmount, w.currency)}
                      </div>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>
                  <div className="space-y-0.5 text-[11px]">
                    <div className="font-semibold text-white break-all">{w.user?.email}</div>
                    <div className="text-zinc-400 break-words">
                      {w.bankAccount?.bankName} · {w.bankAccount?.accountNumber}
                    </div>
                  </div>
                  <div className="text-[11px]">
                    {w.requiresDualApproval ? (
                      <span className="text-amber-400 font-bold">
                        {w.firstApprovedBy ? '1/2 Signed (Needs 2nd Admin)' : 'Dual Approval Required'}
                      </span>
                    ) : (
                      <span className="text-zinc-400">Single Admin</span>
                    )}
                  </div>
                  {(w.status === 'PENDING' || w.status === 'PROCESSING') && (
                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-zinc-800/70">
                      <button
                        onClick={() => approve(w.id)}
                        className="min-h-[42px] px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold flex items-center justify-center gap-1"
                      >
                        <CheckCircle2 size={13} /> Approve
                      </button>
                      <button
                        onClick={() => setRejectId(w.id)}
                        className="min-h-[42px] px-3 py-2 rounded-lg bg-[#E82127]/15 text-[#FF3B41] font-bold flex items-center justify-center gap-1"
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
                    <th className="pb-3">Reference</th>
                    <th className="pb-3">Investor &amp; Bank</th>
                    <th className="pb-3">Net Payout</th>
                    <th className="pb-3">Control</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-[#18181E]">
                      <td className="py-3 font-mono text-[11px] text-white">{w.reference}</td>
                      <td className="py-3">
                        <div className="font-semibold text-white">{w.user?.email}</div>
                        <div className="text-[11px] text-zinc-400">
                          {w.bankAccount?.bankName} · {w.bankAccount?.accountNumber}
                        </div>
                      </td>
                      <td className="py-3 font-bold text-white whitespace-nowrap">
                        {formatMinorUnits(w.netAmount, w.currency)}
                      </td>
                      <td className="py-3 text-[11px]">
                        {w.requiresDualApproval ? (
                          <span className="text-amber-400 font-bold">
                            {w.firstApprovedBy ? '1/2 Signed (Needs 2nd Admin)' : 'Dual Approval Required'}
                          </span>
                        ) : (
                          <span className="text-zinc-400">Single Admin</span>
                        )}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={w.status} />
                      </td>
                      <td className="py-3">
                        {(w.status === 'PENDING' || w.status === 'PROCESSING') && (
                          <div className="flex gap-2">
                            <button
                              onClick={() => approve(w.id)}
                              className="px-3 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold flex items-center gap-1 whitespace-nowrap"
                            >
                              <CheckCircle2 size={12} /> Approve
                            </button>
                            <button
                              onClick={() => setRejectId(w.id)}
                              className="px-3 py-1 rounded bg-[#E82127]/15 text-[#FF3B41] font-bold flex items-center gap-1 whitespace-nowrap"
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
          </>
        )}
      </div>

      <Modal open={Boolean(rejectId)} onClose={() => setRejectId(null)} title="Reject & Reverse Withdrawal">
        <form onSubmit={reject} className="space-y-4">
          <textarea
            required
            minLength={4}
            rows={3}
            placeholder="Reason for rejecting withdrawal..."
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <button type="submit" className="w-full min-h-[44px] py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold">
            Reject &amp; Restore Funds to Investor
          </button>
        </form>
      </Modal>
    </div>
  );
}

