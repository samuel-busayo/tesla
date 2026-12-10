'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { RefreshCw, Repeat, PlusCircle } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import {
  EmptyState,
  formatMinorUnits,
  Modal,
  SkeletonRows,
  StatusBadge,
} from '../../../components/ui/primitives';

interface InvestmentItem {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  returnRate: number;
  expectedReturn: number | null;
  actualReturn: number | null;
  autoReinvest: boolean;
  startDate: string | null;
  maturityDate: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    allowEarlyExit: boolean;
    earlyExitPenaltyBps: number;
  };
}

interface RecurringPlan {
  id: string;
  amount: number;
  currency: string;
  frequency: string;
  status: string;
  nextRunAt: string;
  product: { id: string; name: string; slug: string };
}

interface FundOption {
  id: string;
  name: string;
  currency: string;
  minAmount: number;
}

export default function MyInvestmentsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [dcaModalOpen, setDcaModalOpen] = useState(false);
  const [dcaProductId, setDcaProductId] = useState('');
  const [dcaMajorAmount, setDcaMajorAmount] = useState('250');
  const [dcaFrequency, setDcaFrequency] = useState<'WEEKLY' | 'BIWEEKLY' | 'MONTHLY'>('MONTHLY');

  const { data: investments = [], isLoading } = useQuery({
    queryKey: ['my-investments', statusFilter],
    queryFn: () => apiRequest<InvestmentItem[]>(`/investments?status=${statusFilter}`),
  });

  const { data: recurring = [] } = useQuery({
    queryKey: ['my-recurring-plans'],
    queryFn: () => apiRequest<RecurringPlan[]>('/investments/recurring'),
  });

  const { data: funds = [] } = useQuery({
    queryKey: ['public-funds-dca'],
    queryFn: () => apiRequest<FundOption[]>('/investments/products', { skipAuth: true }),
  });

  const toggleAutoReinvest = async (inv: InvestmentItem) => {
    try {
      await apiRequest(`/investments/${inv.id}/auto-reinvest`, {
        method: 'PATCH',
        body: JSON.stringify({ autoReinvest: !inv.autoReinvest }),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-investments'] });
      toast(`Auto-reinvest ${!inv.autoReinvest ? 'enabled' : 'disabled'}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to update', 'error');
    }
  };

  const handleEarlyExit = async (inv: InvestmentItem) => {
    try {
      await apiRequest(`/investments/${inv.id}/early-exit`, { method: 'POST' });
      await queryClient.invalidateQueries({ queryKey: ['my-investments'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
      toast('Early redemption settled to your wallet', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Early exit failed', 'error');
    }
  };

  const handleCreateDca = async (e: React.FormEvent) => {
    e.preventDefault();
    const productId = dcaProductId || funds[0]?.id;
    if (!productId) return;
    try {
      await apiRequest('/investments/recurring', {
        method: 'POST',
        body: JSON.stringify({
          productId,
          amount: Math.round(Number(dcaMajorAmount) * 100),
          frequency: dcaFrequency,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-recurring-plans'] });
      setDcaModalOpen(false);
      toast('Recurring DCA auto-invest plan created', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to create plan', 'error');
    }
  };

  const updateDcaStatus = async (id: string, status: 'ACTIVE' | 'PAUSED' | 'CANCELLED') => {
    await apiRequest(`/investments/recurring/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    await queryClient.invalidateQueries({ queryKey: ['my-recurring-plans'] });
    toast(`Recurring plan ${status.toLowerCase()}`, 'info');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">My Fund Positions &amp; Recurring Plans</h1>
          <p className="text-xs text-zinc-400">
            Manage auto-reinvest rollovers, early redemptions, and recurring DCA allocations
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <button
            onClick={() => setDcaModalOpen(true)}
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full bg-[#18181E] border border-zinc-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
          >
            <Repeat size={14} className="text-[#E82127]" /> New Recurring Plan
          </button>
          <Link
            href="/investments"
            className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-full bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-1.5"
          >
            <PlusCircle size={14} /> Subscribe to Fund
          </Link>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0 sm:flex-wrap">
        {['ALL', 'ACTIVE', 'MATURED', 'CANCELLED'].map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`min-h-[40px] px-4 py-2 rounded-full text-xs font-bold shrink-0 whitespace-nowrap ${
              statusFilter === st
                ? 'bg-[#E82127] text-white'
                : 'bg-[#121216] border border-zinc-800 text-zinc-400'
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {isLoading ? (
        <SkeletonRows count={4} />
      ) : investments.length === 0 ? (
        <EmptyState
          title="No investments in this view"
          description="Explore curated clean-energy, mobility, and treasury mandates to start allocating."
          action={
            <Link
              href="/investments"
              className="inline-block px-5 py-2 rounded-full bg-[#E82127] text-white text-xs font-bold"
            >
              Browse Curated Funds
            </Link>
          }
        />
      ) : (
        <div className="grid gap-4">
          {investments.map((inv) => (
            <div
              key={inv.id}
              className="p-4 sm:p-5 rounded-2xl bg-[#121216] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-base text-white">{inv.product.name}</span>
                  <StatusBadge status={inv.status} />
                </div>
                <div className="text-xs text-zinc-400">
                  {inv.reference} · Rate: {inv.returnRate}% p.a. · Maturity:{' '}
                  {inv.maturityDate ? new Date(inv.maturityDate).toLocaleDateString() : '—'}
                </div>
              </div>

              <div className="w-full sm:w-auto flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 pt-3 sm:pt-0 border-t border-zinc-800/70 sm:border-t-0">
                <div className="text-left sm:text-right">
                  <div className="text-[10px] text-zinc-400 uppercase">Principal</div>
                  <div className="text-base font-black text-white">
                    {formatMinorUnits(inv.amount, inv.currency)}
                  </div>
                  <div className="text-[11px] text-emerald-400">
                    Exp. Yield:{' '}
                    {formatMinorUnits(inv.expectedReturn ?? 0, inv.currency)}
                  </div>
                </div>

                {inv.status === 'ACTIVE' && (
                  <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
                    <button
                      onClick={() => toggleAutoReinvest(inv)}
                      className={`flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 ${
                        inv.autoReinvest
                          ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                          : 'bg-[#18181E] border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <RefreshCw size={12} />
                      {inv.autoReinvest ? 'Auto-Reinvest ON' : 'Auto-Reinvest OFF'}
                    </button>

                    {inv.product.allowEarlyExit && (
                      <button
                        onClick={() => handleEarlyExit(inv)}
                        className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-lg bg-[#E82127]/15 border border-[#E82127]/40 text-[#FF3B41] text-[11px] font-bold hover:bg-[#E82127]/30"
                      >
                        Early Exit ({(inv.product.earlyExitPenaltyBps / 100).toFixed(1)}% fee)
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Recurring DCA Section */}
      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Recurring Auto-Invest (DCA) Schedules</h2>
        {recurring.length === 0 ? (
          <p className="text-xs text-zinc-400">No recurring auto-invest plans configured.</p>
        ) : (
          <div className="grid sm:grid-cols-2 gap-4">
            {recurring.map((plan) => (
              <div
                key={plan.id}
                className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{plan.product.name}</div>
                  <div className="text-zinc-400">
                    {formatMinorUnits(plan.amount, plan.currency)} · {plan.frequency} · Next:{' '}
                    {new Date(plan.nextRunAt).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                  <StatusBadge status={plan.status} />
                  {plan.status === 'ACTIVE' && (
                    <button
                      onClick={() => updateDcaStatus(plan.id, 'PAUSED')}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-zinc-800 text-zinc-200 font-semibold"
                    >
                      Pause
                    </button>
                  )}
                  {plan.status === 'PAUSED' && (
                    <button
                      onClick={() => updateDcaStatus(plan.id, 'ACTIVE')}
                      className="min-h-[38px] px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                    >
                      Resume
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <Modal open={dcaModalOpen} onClose={() => setDcaModalOpen(false)} title="Create Recurring DCA Plan">
        <form onSubmit={handleCreateDca} className="space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-zinc-300">Target Curated Fund</label>
            <select
              value={dcaProductId || funds[0]?.id || ''}
              onChange={(e) => setDcaProductId(e.target.value)}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              {funds.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.currency})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Amount (Major Unit)</label>
              <input
                type="number"
                min="50"
                step="0.01"
                required
                value={dcaMajorAmount}
                onChange={(e) => setDcaMajorAmount(e.target.value)}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Cadence</label>
              <select
                value={dcaFrequency}
                onChange={(e) => setDcaFrequency(e.target.value as 'WEEKLY' | 'BIWEEKLY' | 'MONTHLY')}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
              >
                <option value="WEEKLY">Weekly</option>
                <option value="BIWEEKLY">Bi-Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </select>
            </div>
          </div>
          <button type="submit" className="w-full min-h-[44px] py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold">
            Activate Recurring Schedule
          </button>
        </form>
      </Modal>
    </div>
  );
}

