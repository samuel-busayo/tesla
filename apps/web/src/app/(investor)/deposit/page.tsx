'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, ArrowDownToLine } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface DepositItem {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  provider: string;
  authorizationUrl?: string;
  createdAt: string;
}

export default function DepositPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [currency, setCurrency] = useState<'USD' | 'EUR' | 'GBP' | 'NGN'>('USD');
  const [provider, setProvider] = useState<'SANDBOX' | 'PAYSTACK' | 'BANK_TRANSFER'>('SANDBOX');
  const [majorAmount, setMajorAmount] = useState('1000');
  const [loading, setLoading] = useState(false);

  const { data: deposits = [], isLoading } = useQuery({
    queryKey: ['my-deposits'],
    queryFn: () => apiRequest<DepositItem[]>('/deposits'),
  });

  const handleInit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const created = await apiRequest<DepositItem>('/deposits/initialize', {
        method: 'POST',
        body: JSON.stringify({
          amount: Math.round(Number(majorAmount) * 100),
          currency,
          provider,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-deposits'] });
      toast(`Deposit ${created.reference} initialized`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Deposit initialization failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSandbox = async (id: string) => {
    try {
      await apiRequest(`/deposits/${id}/confirm-sandbox`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['my-deposits'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
      await queryClient.invalidateQueries({ queryKey: ['portfolio-summary'] });
      toast('Deposit confirmed and credited to wallet ledger!', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Confirmation failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Fund Multi-Currency Wallet</h1>
        <p className="text-xs text-zinc-400">
          Initialize deposits in USD, EUR, GBP, or NGN and settle into your immutable double-entry ledger
        </p>
      </div>

      <form
        onSubmit={handleInit}
        className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end"
      >
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-300">Currency</label>
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value as 'USD' | 'EUR' | 'GBP' | 'NGN')}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
          >
            {(['USD', 'EUR', 'GBP', 'NGN'] as const).map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-300">Payment Rail</label>
          <select
            value={provider}
            onChange={(e) => setProvider(e.target.value as 'SANDBOX' | 'PAYSTACK' | 'BANK_TRANSFER')}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
          >
            <option value="SANDBOX">Sandbox Instant Wire/Card</option>
            <option value="PAYSTACK">Paystack Gateway</option>
            <option value="BANK_TRANSFER">Bank Transfer</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-semibold text-zinc-300">Amount ({currency})</label>
          <input
            type="number"
            min="25"
            step="0.01"
            required
            value={majorAmount}
            onChange={(e) => setMajorAmount(e.target.value)}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] flex items-center justify-center gap-2"
        >
          <ArrowDownToLine size={15} />
          {loading ? 'Initializing...' : 'Initialize Deposit'}
        </button>
      </form>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Deposit History</h2>
        {isLoading ? (
          <SkeletonRows count={3} />
        ) : (
          <>
            {/* Mobile Cards */}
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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span>{d.provider}</span>
                    <span>{new Date(d.createdAt).toLocaleString()}</span>
                  </div>
                  {d.status === 'PENDING' && (d.provider === 'SANDBOX' || d.provider === 'BANK_TRANSFER') && (
                    <button
                      onClick={() => handleConfirmSandbox(d.id)}
                      className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 size={14} /> Confirm Sandbox Deposit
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
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Provider</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Date</th>
                    <th className="pb-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {deposits.map((d) => (
                    <tr key={d.id} className="hover:bg-[#18181E]">
                      <td className="py-3.5 font-mono text-[11px] text-white">{d.reference}</td>
                      <td className="py-3.5 font-bold text-white whitespace-nowrap">
                        {formatMinorUnits(d.amount, d.currency)}
                      </td>
                      <td className="py-3.5 text-zinc-300">{d.provider}</td>
                      <td className="py-3.5">
                        <StatusBadge status={d.status} />
                      </td>
                      <td className="py-3.5 text-zinc-400 whitespace-nowrap">
                        {new Date(d.createdAt).toLocaleString()}
                      </td>
                      <td className="py-3.5">
                        {d.status === 'PENDING' && (d.provider === 'SANDBOX' || d.provider === 'BANK_TRANSFER') ? (
                          <button
                            onClick={() => handleConfirmSandbox(d.id)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-[11px] font-bold flex items-center gap-1 whitespace-nowrap"
                          >
                            <CheckCircle2 size={12} /> Confirm Sandbox
                          </button>
                        ) : (
                          <span className="text-zinc-500">—</span>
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

