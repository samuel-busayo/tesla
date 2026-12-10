'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface LedgerAccountRow {
  id: string;
  code: string;
  name: string;
  type: string;
  currency: string;
  isSystem: boolean;
  balance: number;
}

interface LedgerTxRow {
  id: string;
  reference: string;
  type: string;
  currency: string;
  status: string;
  description: string;
  createdAt: string;
  entries: Array<{
    id: string;
    entryType: string;
    amount: number;
    account: { code: string };
  }>;
}

interface ReconciliationResult {
  isHealthy: boolean;
  checkedAt: string;
  unbalancedTransactionCount: number;
  currencies: Array<{
    currency: string;
    platformCash: number;
    platformRevenue: number;
    withdrawalClearing: number;
    pendingWithdrawalsTotal: number;
    investmentPool: number;
    activeInvestmentsTotal: number;
    investorWalletsTotal: number;
    clearingMatchesPendingWithdrawals: boolean;
    poolCoversActiveInvestments: boolean;
  }>;
}

export default function AdminLedgerPage() {
  const { toast } = useAuth();
  const [reconcileResult, setReconcileResult] = useState<ReconciliationResult | null>(null);
  const [reconciling, setReconciling] = useState(false);

  const { data: accounts = [], isLoading: loadingAcc } = useQuery({
    queryKey: ['admin-ledger-accounts'],
    queryFn: () => apiRequest<LedgerAccountRow[]>('/admin/ledger/accounts'),
  });

  const { data: txs = [] } = useQuery({
    queryKey: ['admin-ledger-txs'],
    queryFn: () => apiRequest<LedgerTxRow[]>('/admin/ledger/transactions?limit=20'),
  });

  const runReconciliation = async () => {
    setReconciling(true);
    try {
      const res = await apiRequest<ReconciliationResult>('/admin/ledger/reconcile', {
        method: 'POST',
      });
      setReconcileResult(res);
      toast(
        res.isHealthy ? 'Ledger reconciliation passed (100% balanced)' : 'Reconciliation discrepancy detected!',
        res.isHealthy ? 'success' : 'error',
      );
    } finally {
      setReconciling(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Double-Entry Ledger &amp; Reconciliation</h1>
          <p className="text-xs text-zinc-400">
            Verify zero-sum debits/credits, platform cash, withdrawal clearing, and fund pool invariants
          </p>
        </div>
        <button
          onClick={runReconciliation}
          disabled={reconciling}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-2 shrink-0"
        >
          <RefreshCw size={14} className={reconciling ? 'animate-spin' : ''} />
          {reconciling ? 'Verifying Invariants...' : 'Run Full Reconciliation'}
        </button>
      </div>

      {reconcileResult && (
        <div
          className={`p-4 sm:p-5 rounded-2xl border space-y-4 ${
            reconcileResult.isHealthy
              ? 'bg-emerald-500/10 border-emerald-500/40'
              : 'bg-[#E82127]/15 border-[#E82127]/40'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-sm text-white">
              <CheckCircle2 size={18} className="text-emerald-400 shrink-0" />
              Reconciliation Status: {reconcileResult.isHealthy ? 'HEALTHY' : 'DISCREPANCY'}
            </div>
            <span className="text-xs text-zinc-300">
              Unbalanced Transactions: {reconcileResult.unbalancedTransactionCount}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {reconcileResult.currencies.map((c) => (
              <div key={c.currency} className="p-3 rounded-xl bg-[#121216] border border-zinc-800 space-y-1">
                <div className="font-black text-white">{c.currency}</div>
                <div className="text-zinc-400">
                  Cash: <span className="text-white">{formatMinorUnits(c.platformCash, c.currency)}</span>
                </div>
                <div className="text-zinc-400">
                  Wallets: <span className="text-white">{formatMinorUnits(c.investorWalletsTotal, c.currency)}</span>
                </div>
                <div className="text-zinc-400">
                  Pool: <span className="text-white">{formatMinorUnits(c.investmentPool, c.currency)}</span>
                </div>
                <div className="text-zinc-400">
                  Revenue: <span className="text-emerald-400">{formatMinorUnits(c.platformRevenue, c.currency)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">System &amp; Investor Ledger Accounts</h2>
        {loadingAcc ? (
          <SkeletonRows count={4} />
        ) : (
          <>
            {/* Mobile Account Cards */}
            <div className="md:hidden space-y-2.5">
              {accounts.slice(0, 40).map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-1.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-white break-all">{a.code}</div>
                      <div className="text-zinc-300 font-medium">{a.name}</div>
                    </div>
                    <span className="font-bold text-emerald-400 shrink-0">
                      {formatMinorUnits(a.balance, a.currency)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>{a.type}</span>
                    <span className="font-bold text-white">{a.currency}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                    <th className="pb-3">Code</th>
                    <th className="pb-3">Name</th>
                    <th className="pb-3">Type</th>
                    <th className="pb-3">Currency</th>
                    <th className="pb-3">Derived Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {accounts.slice(0, 40).map((a) => (
                    <tr key={a.id} className="hover:bg-[#18181E]">
                      <td className="py-2.5 font-mono text-[11px] text-white">{a.code}</td>
                      <td className="py-2.5 text-zinc-300">{a.name}</td>
                      <td className="py-2.5 text-zinc-400">{a.type}</td>
                      <td className="py-2.5 font-bold text-white">{a.currency}</td>
                      <td className="py-2.5 font-bold text-emerald-400 whitespace-nowrap">
                        {formatMinorUnits(a.balance, a.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Recent Posted Journal Transactions</h2>
        <div className="space-y-3">
          {txs.map((t) => (
            <div key={t.id} className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono font-bold text-white break-all">{t.reference} · {t.type}</span>
                <StatusBadge status={t.status} />
              </div>
              <div className="text-zinc-400">{t.description}</div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1 text-[11px]">
                {t.entries.map((e) => (
                  <div key={e.id} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-black/40">
                    <span className={`truncate ${e.entryType === 'DEBIT' ? 'text-[#FF3B41]' : 'text-emerald-400'}`}>
                      {e.entryType} · {e.account.code}
                    </span>
                    <span className="font-mono text-white shrink-0">{formatMinorUnits(e.amount, t.currency)}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

