'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Landmark, Star, Trash2 } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface BankAccountItem {
  id: string;
  bankName: string;
  bankCode: string;
  accountNumber: string;
  accountName: string;
  currency: string;
  isVerified: boolean;
  isPrimary: boolean;
}

export default function BankAccountsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [form, setForm] = useState({
    bankName: '',
    bankCode: '',
    accountNumber: '',
    accountName: '',
    currency: 'USD',
  });
  const [adding, setAdding] = useState(false);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ['my-bank-accounts'],
    queryFn: () => apiRequest<BankAccountItem[]>('/bank-accounts'),
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await apiRequest('/bank-accounts', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-bank-accounts'] });
      setForm({ bankName: '', bankCode: '', accountNumber: '', accountName: '', currency: 'USD' });
      toast('Bank account added. Click Verify to activate payouts.', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to add bank account', 'error');
    } finally {
      setAdding(false);
    }
  };

  const handleVerify = async (id: string) => {
    await apiRequest(`/bank-accounts/${id}/verify`, { method: 'POST' });
    await queryClient.invalidateQueries({ queryKey: ['my-bank-accounts'] });
    toast('Bank account verified', 'success');
  };

  const handlePrimary = async (id: string) => {
    await apiRequest(`/bank-accounts/${id}/primary`, { method: 'PUT' });
    await queryClient.invalidateQueries({ queryKey: ['my-bank-accounts'] });
    toast('Primary payout account updated', 'info');
  };

  const handleDelete = async (id: string) => {
    try {
      await apiRequest(`/bank-accounts/${id}`, { method: 'DELETE' });
      await queryClient.invalidateQueries({ queryKey: ['my-bank-accounts'] });
      toast('Bank account removed', 'info');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Cannot remove account', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-black text-white">Payout Bank Accounts</h1>
        <p className="text-xs text-zinc-400">
          Add multi-currency payout destinations in USD, EUR, GBP, or NGN
        </p>
      </div>

      <form
        onSubmit={handleAdd}
        className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
      >
        <h2 className="font-bold text-base text-white flex items-center gap-2">
          <Landmark size={17} className="text-[#E82127] shrink-0" /> Add Payout Account
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <input
            required
            placeholder="Bank Name"
            value={form.bankName}
            onChange={(e) => setForm((p) => ({ ...p, bankName: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <input
            required
            placeholder="Routing / Bank Code"
            value={form.bankCode}
            onChange={(e) => setForm((p) => ({ ...p, bankCode: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <input
            required
            placeholder="Account / IBAN Number"
            value={form.accountNumber}
            onChange={(e) => setForm((p) => ({ ...p, accountNumber: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <input
            required
            placeholder="Account Holder Name"
            value={form.accountName}
            onChange={(e) => setForm((p) => ({ ...p, accountName: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <select
            value={form.currency}
            onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          >
            <option value="USD">USD</option>
            <option value="EUR">EUR</option>
            <option value="GBP">GBP</option>
            <option value="NGN">NGN</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={adding}
          className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold"
        >
          {adding ? 'Saving...' : 'Save Bank Account'}
        </button>
      </form>

      <div className="space-y-3">
        {isLoading ? (
          <SkeletonRows count={2} />
        ) : (
          accounts.map((acc) => (
            <div
              key={acc.id}
              className="p-4 sm:p-5 rounded-2xl bg-[#121216] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-white">{acc.bankName}</span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-zinc-300 font-bold">
                    {acc.currency}
                  </span>
                  {acc.isPrimary && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-bold">
                      PRIMARY
                    </span>
                  )}
                  <StatusBadge status={acc.isVerified ? 'APPROVED' : 'PENDING'} />
                </div>
                <div className="text-zinc-400 mt-1 break-all">
                  {acc.accountName} · {acc.accountNumber} ({acc.bankCode})
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto pt-3 sm:pt-0 border-t border-zinc-800/70 sm:border-t-0">
                {!acc.isVerified && (
                  <button
                    onClick={() => handleVerify(acc.id)}
                    className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold flex items-center justify-center gap-1"
                  >
                    <CheckCircle2 size={13} /> Verify
                  </button>
                )}
                {!acc.isPrimary && (
                  <button
                    onClick={() => handlePrimary(acc.id)}
                    className="flex-1 sm:flex-initial min-h-[40px] px-3 py-2 rounded-lg bg-[#18181E] border border-zinc-700 text-zinc-200 font-semibold flex items-center justify-center gap-1"
                  >
                    <Star size={13} /> Set Primary
                  </button>
                )}
                <button
                  onClick={() => handleDelete(acc.id)}
                  aria-label="Delete bank account"
                  className="min-w-[40px] min-h-[40px] p-2 rounded-lg bg-[#18181E] border border-zinc-800 text-zinc-400 hover:text-[#FF3B41] flex items-center justify-center"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

