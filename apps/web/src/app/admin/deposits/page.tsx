'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface DepositRow {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  createdAt: string;
  user: { email: string };
}

export default function AdminDepositsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');

  const { data: deposits = [], isLoading } = useQuery({
    queryKey: ['admin-deposits', statusFilter],
    queryFn: () => apiRequest<DepositRow[]>(`/admin/deposits?status=${statusFilter}&limit=50`),
  });

  const confirmManual = async (id: string) => {
    try {
      await apiRequest(`/admin/deposits/${id}/confirm`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['admin-deposits'] });
      toast('Deposit confirmed and credited via double-entry ledger', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Manual confirm failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Deposits Monitor</h1>
          <p className="text-xs text-zinc-400">Inspect incoming deposits and manually settle verified bank transfers</p>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
          {['ALL', 'PENDING', 'COMPLETED', 'FAILED'].map((s) => (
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
            {/* Mobile Deposit Cards */}
            <div className="md:hidden space-y-3">
              {deposits.map((d) => (
                <div key={d.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-zinc-400 truncate">{d.reference}</div>
                      <div className="text-sm font-black text-white mt-0.5">
                        {formatMinorUnits(d.amount, d.currency)}
                      </div>
                    </div>
                    <StatusBadge status={d.status} />
                  </div>
                  <div className="text-[11px] text-zinc-300 break-all">{d.user?.email}</div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{d.provider}</span>
                    <span>{new Date(d.createdAt).toLocaleDateString()}</span>
                  </div>
                  {d.status === 'PENDING' && (
                    <button
                      onClick={() => confirmManual(d.id)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={13} /> Confirm Credit
                    </button>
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
                    <th className="pb-3">Investor</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Provider</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {deposits.map((d) => (
                    <tr key={d.id} className="hover:bg-[#18181E]">
                      <td className="py-3 font-mono text-[11px] text-white">{d.reference}</td>
                      <td className="py-3 text-zinc-300">{d.user?.email}</td>
                      <td className="py-3 font-bold text-white whitespace-nowrap">{formatMinorUnits(d.amount, d.currency)}</td>
                      <td className="py-3 text-zinc-300">{d.provider}</td>
                      <td className="py-3">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="py-3">
                        {d.status === 'PENDING' && (
                          <button
                            onClick={() => confirmManual(d.id)}
                            className="px-3 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold flex items-center gap-1 whitespace-nowrap"
                          >
                            <CheckCircle2 size={12} /> Confirm Credit
                          </button>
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
    </div>
  );
}

