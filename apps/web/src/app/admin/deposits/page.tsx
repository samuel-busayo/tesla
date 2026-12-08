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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Deposits Monitor</h1>
          <p className="text-xs text-zinc-400">Inspect incoming deposits and manually settle verified bank transfers</p>
        </div>
        <div className="flex gap-2">
          {['ALL', 'PENDING', 'COMPLETED', 'FAILED'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                statusFilter === s ? 'bg-[#E82127] text-white' : 'bg-[#121216] border border-zinc-800 text-zinc-400'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={4} />
        ) : (
          <div className="overflow-x-auto">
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
                    <td className="py-3 font-bold text-white">{formatMinorUnits(d.amount, d.currency)}</td>
                    <td className="py-3 text-zinc-300">{d.provider}</td>
                    <td className="py-3">
                      <StatusBadge status={d.status} />
                    </td>
                    <td className="py-3">
                      {d.status === 'PENDING' && (
                        <button
                          onClick={() => confirmManual(d.id)}
                          className="px-3 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold flex items-center gap-1"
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
        )}
      </div>
    </div>
  );
}

