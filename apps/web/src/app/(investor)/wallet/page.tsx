'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowRightLeft } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows } from '../../../components/ui/primitives';

interface WalletOverview {
  primaryCurrency: string;
  consolidatedUsd: { amount: number; currency: string };
  wallets: Array<{
    currency: string;
    availableBalance: { amount: number; currency: string };
    reservedBalance: { amount: number; currency: string };
    totalInvested: { amount: number; currency: string };
    totalReturns: { amount: number; currency: string };
  }>;
}

interface FxRate {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  spreadBps: number;
}

interface LedgerRow {
  id: string;
  reference: string;
  transactionType: string;
  entryType: string;
  amount: number;
  currency: string;
  balanceAfter: number | null;
  description: string;
  createdAt: string;
}

export default function WalletPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [fromCurr, setFromCurr] = useState<'USD' | 'EUR' | 'GBP' | 'NGN'>('USD');
  const [toCurr, setToCurr] = useState<'USD' | 'EUR' | 'GBP' | 'NGN'>('EUR');
  const [majorAmount, setMajorAmount] = useState('500');
  const [converting, setConverting] = useState(false);

  const { data: overview, isLoading } = useQuery({
    queryKey: ['wallet-overview'],
    queryFn: () => apiRequest<WalletOverview>('/wallet'),
  });

  const { data: fxRates = [] } = useQuery({
    queryKey: ['public-fx-rates'],
    queryFn: () => apiRequest<FxRate[]>('/wallet/fx-rates', { skipAuth: true }),
  });

  const { data: entries = [] } = useQuery({
    queryKey: ['wallet-ledger-entries'],
    queryFn: () => apiRequest<LedgerRow[]>('/wallet/ledger?limit=20'),
  });

  const activePair = fxRates.find(
    (r) => r.baseCurrency === fromCurr && r.quoteCurrency === toCurr,
  );
  const grossPreview = activePair ? Number(majorAmount || 0) * activePair.rate : 0;
  const netPreview = activePair
    ? grossPreview * (1 - activePair.spreadBps / 10000)
    : 0;

  const handleConvert = async (e: React.FormEvent) => {
    e.preventDefault();
    setConverting(true);
    try {
      await apiRequest('/wallet/convert', {
        method: 'POST',
        body: JSON.stringify({
          fromCurrency: fromCurr,
          toCurrency: toCurr,
          amount: Math.round(Number(majorAmount) * 100),
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet-ledger-entries'] });
      toast(`Converted ${majorAmount} ${fromCurr} to ${toCurr}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'FX conversion failed', 'error');
    } finally {
      setConverting(false);
    }
  };

  if (isLoading || !overview) return <SkeletonRows count={5} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Multi-Currency Wallets &amp; Atomic FX Swap</h1>
        <p className="text-xs text-zinc-400">
          Consolidated USD Valuation: {formatMinorUnits(overview.consolidatedUsd.amount, 'USD')}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {overview.wallets.map((w) => (
          <div key={w.currency} className="p-4 sm:p-5 rounded-2xl bg-[#121216] border border-zinc-800 space-y-2 min-w-0">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold text-zinc-400">{w.currency} WALLET</span>
              {w.currency === overview.primaryCurrency && (
                <span className="px-2 py-0.5 rounded bg-[#E82127]/20 text-[#FF3B41] text-[10px] font-bold">
                  PRIMARY
                </span>
              )}
            </div>
            <div className="text-xl sm:text-2xl font-black text-white break-words">
              {formatMinorUnits(w.availableBalance.amount, w.currency)}
            </div>
            <div className="text-[11px] text-zinc-400">
              Invested: {formatMinorUnits(w.totalInvested.amount, w.currency)} · Reserved:{' '}
              {formatMinorUnits(w.reservedBalance.amount, w.currency)}
            </div>
          </div>
        ))}
      </div>

      {/* Atomic FX Swap */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <div className="flex items-center gap-2">
          <ArrowRightLeft size={18} className="text-[#E82127] shrink-0" />
          <h2 className="font-bold text-base text-white">Instant Double-Entry Currency Conversion</h2>
        </div>

        <form onSubmit={handleConvert} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300">From Currency</label>
            <select
              value={fromCurr}
              onChange={(e) => setFromCurr(e.target.value as 'USD' | 'EUR' | 'GBP' | 'NGN')}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
            >
              {(['USD', 'EUR', 'GBP', 'NGN'] as const).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300">To Currency</label>
            <select
              value={toCurr}
              onChange={(e) => setToCurr(e.target.value as 'USD' | 'EUR' | 'GBP' | 'NGN')}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
            >
              {(['USD', 'EUR', 'GBP', 'NGN'] as const).map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300">Amount ({fromCurr})</label>
            <input
              type="number"
              min="1"
              step="0.01"
              required
              value={majorAmount}
              onChange={(e) => setMajorAmount(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
            />
          </div>
          <button
            type="submit"
            disabled={converting || !activePair}
            className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] disabled:opacity-50"
          >
            {converting
              ? 'Converting...'
              : activePair
              ? `Receive ~${netPreview.toFixed(2)} ${toCurr}`
              : 'Pair Unavailable'}
          </button>
        </form>
      </div>

      {/* Double-Entry Ledger Entries */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Immutable Wallet Ledger Entries</h2>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {entries.map((e) => (
            <div key={e.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[11px] text-zinc-400 truncate">{e.reference}</div>
                  <div className="font-bold text-white mt-0.5">{e.description}</div>
                </div>
                <span
                  className={`font-bold shrink-0 text-right ${
                    e.entryType === 'CREDIT' ? 'text-emerald-400' : 'text-[#FF3B41]'
                  }`}
                >
                  {e.entryType === 'CREDIT' ? '+' : '-'}
                  {formatMinorUnits(e.amount, e.currency)}
                </span>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400 pt-2 border-t border-zinc-800/70">
                <span>
                  Bal: {e.balanceAfter !== null ? formatMinorUnits(e.balanceAfter, e.currency) : '—'}
                </span>
                <span>{new Date(e.createdAt).toLocaleString()}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                <th className="pb-3">Ref</th>
                <th className="pb-3">Entry</th>
                <th className="pb-3">Description</th>
                <th className="pb-3">Amount</th>
                <th className="pb-3">Balance After</th>
                <th className="pb-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/60">
              {entries.map((e) => (
                <tr key={e.id} className="hover:bg-[#18181E]">
                  <td className="py-3 font-mono text-[11px] text-zinc-300">{e.reference}</td>
                  <td className="py-3">
                    <span
                      className={`font-bold ${
                        e.entryType === 'CREDIT' ? 'text-emerald-400' : 'text-[#FF3B41]'
                      }`}
                    >
                      {e.entryType}
                    </span>
                  </td>
                  <td className="py-3 text-zinc-300">{e.description}</td>
                  <td className="py-3 font-bold text-white whitespace-nowrap">
                    {formatMinorUnits(e.amount, e.currency)}
                  </td>
                  <td className="py-3 text-zinc-300 whitespace-nowrap">
                    {e.balanceAfter !== null ? formatMinorUnits(e.balanceAfter, e.currency) : '—'}
                  </td>
                  <td className="py-3 text-zinc-400 whitespace-nowrap">{new Date(e.createdAt).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

