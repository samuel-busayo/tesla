'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, ArrowUpFromLine } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface BankAccountItem {
  id: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  currency: string;
  isVerified: boolean;
}

interface WithdrawalItem {
  id: string;
  reference: string;
  amount: number;
  fee: number;
  netAmount: number;
  currency: string;
  status: string;
  requiresDualApproval: boolean;
  rejectionReason?: string | null;
  requestedAt: string;
  bankAccount?: { bankName: string; accountNumber: string };
}

export default function WithdrawPage() {
  const queryClient = useQueryClient();
  const { user, toast } = useAuth();
  const [bankAccountId, setBankAccountId] = useState('');
  const [majorAmount, setMajorAmount] = useState('100');
  const [submitting, setSubmitting] = useState(false);

  const { data: accounts = [] } = useQuery({
    queryKey: ['my-bank-accounts'],
    queryFn: () => apiRequest<BankAccountItem[]>('/bank-accounts'),
  });

  const { data: withdrawals = [], isLoading } = useQuery({
    queryKey: ['my-withdrawals'],
    queryFn: () => apiRequest<WithdrawalItem[]>('/withdrawals'),
  });

  const verifiedAccounts = accounts.filter((a) => a.isVerified);
  const selectedBank =
    verifiedAccounts.find((a) => a.id === bankAccountId) || verifiedAccounts[0];
  const amountMinor = Math.round(Number(majorAmount || 0) * 100);
  const estFeeMinor = Math.round((amountMinor * 50) / 10000);
  const netMinor = Math.max(0, amountMinor - estFeeMinor);

  const holdActive =
    user?.withdrawalHoldUntil && new Date(user.withdrawalHoldUntil) > new Date();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedBank) return;
    setSubmitting(true);
    try {
      const created = await apiRequest<WithdrawalItem>('/withdrawals', {
        method: 'POST',
        body: JSON.stringify({
          bankAccountId: selectedBank.id,
          amount: amountMinor,
          currency: selectedBank.currency,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['my-withdrawals'] });
      await queryClient.invalidateQueries({ queryKey: ['wallet-overview'] });
      toast(`Withdrawal ${created.reference} reserved and submitted`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Withdrawal failed', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Request Payout Withdrawal</h1>
        <p className="text-xs text-zinc-400">
          Funds are reserved atomically in WITHDRAWAL_CLEARING until compliance settlement or reversal
        </p>
      </div>

      {holdActive && (
        <div className="p-4 rounded-2xl bg-[#E82127]/15 border border-[#E82127]/40 flex items-center gap-3 text-xs text-red-200">
          <AlertTriangle size={18} className="shrink-0" />
          <span>
            24-hour security withdrawal cooldown is active until{' '}
            <strong>{new Date(user!.withdrawalHoldUntil!).toLocaleString()}</strong> following a recent security change.
          </span>
        </div>
      )}

      {verifiedAccounts.length === 0 ? (
        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3 text-xs">
          <p className="text-zinc-300">You need at least one verified bank account before requesting a withdrawal.</p>
          <Link
            href="/bank-accounts"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#E82127] text-white font-bold"
          >
            Add &amp; Verify Bank Account
          </Link>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">Verified Payout Bank</label>
              <select
                value={selectedBank?.id || ''}
                onChange={(e) => setBankAccountId(e.target.value)}
                className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-3"
              >
                {verifiedAccounts.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.bankName} — ••••{a.accountNumber.slice(-4)} ({a.currency})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-zinc-300">
                Gross Amount ({selectedBank?.currency || 'USD'})
              </label>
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
              disabled={submitting || Boolean(holdActive)}
              className="w-full min-h-[44px] py-3 px-4 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <ArrowUpFromLine size={15} />
              {submitting ? 'Reserving Funds...' : 'Submit Withdrawal'}
            </button>
          </div>

          {selectedBank && (
            <div className="text-xs text-zinc-400 flex flex-wrap gap-3 sm:gap-6 pt-2 border-t border-zinc-800">
              <span>Est. Fee (0.50%): {formatMinorUnits(estFeeMinor, selectedBank.currency)}</span>
              <span className="text-white font-bold">
                Net Payout: {formatMinorUnits(netMinor, selectedBank.currency)}
              </span>
            </div>
          )}
        </form>
      )}

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Withdrawal Requests</h2>
        {isLoading ? (
          <SkeletonRows count={3} />
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="md:hidden space-y-3">
              {withdrawals.map((w) => (
                <div key={w.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-zinc-400 truncate">{w.reference}</div>
                      <div className="text-sm font-black text-white mt-0.5">
                        {formatMinorUnits(w.amount, w.currency)}
                      </div>
                      <div className="text-[11px] text-zinc-400">
                        Net Payout: {formatMinorUnits(w.netAmount, w.currency)}
                      </div>
                    </div>
                    <StatusBadge status={w.status} />
                  </div>
                  <div className="text-[11px] text-zinc-300">
                    {w.bankAccount
                      ? `${w.bankAccount.bankName} (••••${w.bankAccount.accountNumber.slice(-4)})`
                      : '—'}
                  </div>
                  {w.requiresDualApproval && (
                    <div className="text-[10px] text-amber-400 font-semibold">Dual Approval Required</div>
                  )}
                  {w.rejectionReason && (
                    <div className="text-[11px] text-red-300">{w.rejectionReason}</div>
                  )}
                  <div className="text-[10px] text-zinc-400 pt-1 border-t border-zinc-800/70">
                    {new Date(w.requestedAt).toLocaleString()}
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
                    <th className="pb-3">Destination</th>
                    <th className="pb-3">Gross / Net</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">Requested</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {withdrawals.map((w) => (
                    <tr key={w.id} className="hover:bg-[#18181E]">
                      <td className="py-3.5 font-mono text-[11px] text-white">
                        <div>{w.reference}</div>
                        {w.requiresDualApproval && (
                          <span className="text-[10px] text-amber-400">Dual Approval Required</span>
                        )}
                      </td>
                      <td className="py-3.5 text-zinc-300">
                        {w.bankAccount
                          ? `${w.bankAccount.bankName} (••••${w.bankAccount.accountNumber.slice(-4)})`
                          : '—'}
                      </td>
                      <td className="py-3.5 whitespace-nowrap">
                        <div className="font-bold text-white">{formatMinorUnits(w.amount, w.currency)}</div>
                        <div className="text-[10px] text-zinc-400">
                          Net: {formatMinorUnits(w.netAmount, w.currency)}
                        </div>
                      </td>
                      <td className="py-3.5 space-y-1">
                        <StatusBadge status={w.status} />
                        {w.rejectionReason && (
                          <div className="text-[10px] text-red-300">{w.rejectionReason}</div>
                        )}
                      </td>
                      <td className="py-3.5 text-zinc-400 whitespace-nowrap">
                        {new Date(w.requestedAt).toLocaleString()}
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

