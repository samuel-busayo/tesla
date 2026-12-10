'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, Search } from 'lucide-react';
import { apiDownloadBlob, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface TxRow {
  id: string;
  reference: string;
  type: string;
  description: string;
  currency: string;
  amount: number;
  direction: string;
  status: string;
  createdAt: string;
}

export default function TransactionsPage() {
  const { toast } = useAuth();
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [currency, setCurrency] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['my-transactions', search, type, currency],
    queryFn: () => {
      const qs = new URLSearchParams();
      if (search) qs.set('search', search);
      if (type) qs.set('type', type);
      if (currency) qs.set('currency', currency);
      qs.set('limit', '50');
      return apiRequest<TxRow[]>(`/transactions?${qs.toString()}`);
    },
  });

  const handleExport = async (format: 'csv' | 'pdf') => {
    try {
      const qs = new URLSearchParams({ format });
      if (currency) qs.set('currency', currency);
      if (type) qs.set('type', type);
      const blob = await apiDownloadBlob(`/transactions/export?${qs.toString()}`);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = format === 'pdf' ? 'tesla-invest-statement.pdf' : 'tesla-invest-transactions.csv';
      a.click();
      URL.revokeObjectURL(url);
      toast(`Exported ${format.toUpperCase()} statement`, 'success');
    } catch {
      toast('Export failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Transaction History</h1>
          <p className="text-xs text-zinc-400">Filterable double-entry ledger history &amp; exports</p>
        </div>
        <div className="grid grid-cols-2 sm:flex w-full sm:w-auto gap-2">
          <button
            onClick={() => handleExport('csv')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <Download size={14} /> Export CSV
          </button>
          <button
            onClick={() => handleExport('pdf')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#E82127] text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <Download size={14} /> Export PDF
          </button>
        </div>
      </div>

      <div className="p-4 rounded-2xl bg-[#121216] border border-zinc-800 grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            placeholder="Search reference or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white pl-9 pr-3 py-2.5"
          />
        </div>
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
        >
          <option value="">All Types</option>
          <option value="DEPOSIT">DEPOSIT</option>
          <option value="INVESTMENT">INVESTMENT</option>
          <option value="RETURN">RETURN</option>
          <option value="WITHDRAWAL_RESERVATION">WITHDRAWAL_RESERVATION</option>
          <option value="WITHDRAWAL_REVERSAL">WITHDRAWAL_REVERSAL</option>
          <option value="TRANSFER">FX TRANSFER</option>
        </select>
        <select
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
        >
          <option value="">All Currencies</option>
          <option value="USD">USD</option>
          <option value="EUR">EUR</option>
          <option value="GBP">GBP</option>
          <option value="NGN">NGN</option>
        </select>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={5} />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {items.map((tx) => (
                <div key={tx.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-zinc-400 truncate">{tx.reference}</div>
                      <div className="font-bold text-white mt-0.5">{tx.description}</div>
                    </div>
                    <span
                      className={`font-bold shrink-0 text-right ${
                        tx.direction === 'IN' ? 'text-emerald-400' : 'text-white'
                      }`}
                    >
                      {tx.direction === 'IN' ? '+' : '-'}
                      {formatMinorUnits(tx.amount, tx.currency)}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-zinc-800/70">
                    <span className="text-[11px] text-zinc-400">
                      {tx.type} · {new Date(tx.createdAt).toLocaleDateString()}
                    </span>
                    <StatusBadge status={tx.status} />
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                    <th className="pb-3">Reference</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Description</th>
                    <th className="pb-3">Amount</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {items.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#18181E]">
                      <td className="py-3 font-mono text-[11px] text-zinc-300">{tx.reference}</td>
                      <td className="py-3 font-semibold text-white">{tx.type}</td>
                      <td className="py-3 text-zinc-300">{tx.description}</td>
                      <td
                        className={`py-3 font-bold whitespace-nowrap ${
                          tx.direction === 'IN' ? 'text-emerald-400' : 'text-white'
                        }`}
                      >
                        {tx.direction === 'IN' ? '+' : '-'}
                        {formatMinorUnits(tx.amount, tx.currency)}
                      </td>
                      <td className="py-3">
                        <StatusBadge status={tx.status} />
                      </td>
                      <td className="py-3 text-zinc-400 whitespace-nowrap">{new Date(tx.createdAt).toLocaleString()}</td>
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

