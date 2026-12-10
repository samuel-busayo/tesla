'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  Wallet,
  TrendingUp,
  ArrowDownToLine,
  ArrowUpFromLine,
  ShieldAlert,
  ArrowRightLeft,
  Compass,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { StarterRewardPlans } from '../../../components/starter-reward-plans';
import { formatMinorUnits, SkeletonRows, StatCard, StatusBadge } from '../../../components/ui/primitives';

const PIE_COLORS = ['#E82127', '#10B981', '#3B82F6', '#F59E0B', '#8B5CF6'];

interface PortfolioResponse {
  wallet: {
    currency: string;
    availableBalance: { amount: number; currency: string };
    totalInvested: { amount: number; currency: string };
    totalReturns: { amount: number; currency: string };
    reservedBalance: { amount: number; currency: string };
  };
  consolidatedUsd: { amount: number; currency: string };
  activeInvestments: number;
  totalInvestments: number;
  performanceData: Array<{ date: string; value: number }>;
  allocationData: Array<{ name: string; value: number; percentage: number }>;
}

interface InvestmentRow {
  id: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  returnRate: number;
  maturityDate: string | null;
  product: { name: string; slug: string; category: string };
}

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

export default function InvestorDashboardPage() {
  const { user } = useAuth();

  const { data: portfolio, isLoading: loadingPortfolio } = useQuery({
    queryKey: ['portfolio-summary'],
    queryFn: () => apiRequest<PortfolioResponse>('/portfolio'),
  });

  const { data: investments = [] } = useQuery({
    queryKey: ['my-investments-preview'],
    queryFn: () => apiRequest<InvestmentRow[]>('/investments?limit=5'),
  });

  const { data: transactions = [] } = useQuery({
    queryKey: ['my-transactions-preview'],
    queryFn: () => apiRequest<TxRow[]>('/transactions?limit=5'),
  });

  const { data: rewardStatus } = useQuery({
    queryKey: ['starter-reward-status'],
    queryFn: () =>
      apiRequest<{
        enabled: boolean;
        eligible: boolean;
        claimedAmountMinor: number | null;
        claimedTier: string | null;
      }>('/investments/starter-reward-status'),
  });

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Investor Portfolio Cockpit
          </h1>
          <p className="text-xs text-zinc-400 mt-1">
            Double-entry ledger balances across USD, EUR, GBP &amp; NGN
          </p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 w-full sm:w-auto">
          <Link
            href="/deposit"
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#E82127] text-white text-xs font-bold hover:bg-[#C4181D] flex items-center justify-center gap-1.5"
          >
            <ArrowDownToLine size={14} /> Deposit
          </Link>
          <Link
            href="/wallet"
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#18181E] border border-zinc-700 text-zinc-200 text-xs font-bold hover:text-white flex items-center justify-center gap-1.5"
          >
            <ArrowRightLeft size={14} /> FX Swap
          </Link>
          <Link
            href="/investments"
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#18181E] border border-zinc-700 text-zinc-200 text-xs font-bold hover:text-white flex items-center justify-center gap-1.5"
          >
            <Compass size={14} /> Browse Funds
          </Link>
          <Link
            href="/withdraw"
            className="min-h-[44px] px-4 py-2.5 rounded-full bg-[#18181E] border border-zinc-700 text-zinc-200 text-xs font-bold hover:text-white flex items-center justify-center gap-1.5"
          >
            <ArrowUpFromLine size={14} /> Withdraw
          </Link>
        </div>
      </div>

      {/* KYC Action Banner */}
      {user && user.kycStatus !== 'APPROVED' && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <ShieldAlert size={20} className="text-amber-400 shrink-0" />
            <div className="text-xs">
              <div className="font-bold text-white">
                KYC Status: {user.kycStatus.replace(/_/g, ' ')}
              </div>
              <div className="text-zinc-300">
                Complete identity verification to unlock curated fund subscriptions and bank withdrawals.
              </div>
            </div>
          </div>
          <Link
            href="/kyc"
            className="w-full sm:w-auto min-h-[44px] flex items-center justify-center px-4 py-2.5 rounded-full bg-amber-500 text-black font-extrabold text-xs shrink-0"
          >
            Complete KYC
          </Link>
        </div>
      )}

      {/* KPI Grid */}
      {loadingPortfolio || !portfolio ? (
        <SkeletonRows count={2} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            accent
            label="Consolidated Net Worth (USD)"
            value={formatMinorUnits(portfolio.consolidatedUsd.amount, 'USD')}
            sub={`Across all currency wallets · ${portfolio.activeInvestments} active fund(s)`}
            icon={<TrendingUp size={17} className="text-[#E82127]" />}
          />
          <StatCard
            label={`Available Cash (${portfolio.wallet.currency})`}
            value={formatMinorUnits(
              portfolio.wallet.availableBalance.amount,
              portfolio.wallet.currency,
            )}
            sub={`Reserved: ${formatMinorUnits(portfolio.wallet.reservedBalance.amount, portfolio.wallet.currency)}`}
            icon={<Wallet size={17} className="text-emerald-400" />}
          />
          <StatCard
            label={`Active Principal (${portfolio.wallet.currency})`}
            value={formatMinorUnits(
              portfolio.wallet.totalInvested.amount,
              portfolio.wallet.currency,
            )}
            sub={`${portfolio.totalInvestments} total historical positions`}
          />
          <StatCard
            label={`Posted Returns (${portfolio.wallet.currency})`}
            value={formatMinorUnits(
              portfolio.wallet.totalReturns.amount,
              portfolio.wallet.currency,
            )}
            sub="Settled directly to ledger wallet"
          />
        </div>
      )}

      {/* Starter / Elite & Diamond Plans for New Investors or Quick Tier Comparison */}
      {(rewardStatus?.eligible || (portfolio && portfolio.totalInvestments === 0)) && (
        <StarterRewardPlans rewardStatus={rewardStatus} compact />
      )}

      {/* Charts Row */}
      {portfolio && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-bold text-base text-white">Portfolio Valuation History (USD Eq.)</h2>
              <Link href="/portfolio" className="text-xs font-semibold text-[#E82127] hover:underline whitespace-nowrap">
                Full Analytics →
              </Link>
            </div>
            <div className="h-56 sm:h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={portfolio.performanceData}>
                  <defs>
                    <linearGradient id="dashPerf" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#E82127" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#E82127" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} tickFormatter={(v) => `$${v}`} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#121216',
                      border: '1px solid #27272A',
                      borderRadius: 12,
                      fontSize: 12,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    name="Portfolio (USD)"
                    stroke="#E82127"
                    fill="url(#dashPerf)"
                    strokeWidth={2.5}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="lg:col-span-4 p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
            <h2 className="font-bold text-base text-white">Active Fund Allocation</h2>
            {portfolio.allocationData.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center text-xs text-zinc-400 space-y-2">
                <p>No active fund positions yet.</p>
                <Link href="/investments" className="text-[#E82127] font-bold underline">
                  Subscribe to a Curated Fund
                </Link>
              </div>
            ) : (
              <>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={portfolio.allocationData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={45}
                        outerRadius={72}
                      >
                        {portfolio.allocationData.map((_, i) => (
                          <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#121216',
                          border: '1px solid #27272A',
                          borderRadius: 10,
                          fontSize: 12,
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {portfolio.allocationData.map((a, i) => (
                    <div key={a.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-zinc-300">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }}
                        />
                        {a.name}
                      </span>
                      <span className="font-bold text-white">{a.percentage}%</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Active Funds & Recent Transactions */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base text-white">Recent Fund Positions</h2>
            <Link href="/my-investments" className="text-xs font-semibold text-[#E82127] hover:underline whitespace-nowrap">
              Manage All →
            </Link>
          </div>
          {investments.length === 0 ? (
            <p className="text-xs text-zinc-400">No fund subscriptions yet.</p>
          ) : (
            <div className="space-y-3">
              {investments.map((inv) => (
                <div
                  key={inv.id}
                  className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{inv.product.name}</div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {inv.reference} · {inv.returnRate}% p.a.
                    </div>
                  </div>
                  <div className="text-right space-y-1 shrink-0">
                    <div className="font-bold text-white">
                      {formatMinorUnits(inv.amount, inv.currency)}
                    </div>
                    <StatusBadge status={inv.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-base text-white">Recent Ledger Transactions</h2>
            <Link href="/transactions" className="text-xs font-semibold text-[#E82127] hover:underline whitespace-nowrap">
              View All →
            </Link>
          </div>
          {transactions.length === 0 ? (
            <p className="text-xs text-zinc-400">No posted ledger transactions yet.</p>
          ) : (
            <div className="space-y-3">
              {transactions.map((tx) => (
                <div
                  key={tx.id}
                  className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-bold text-white truncate">{tx.description}</div>
                    <div className="text-[10px] text-zinc-400 truncate">
                      {tx.type} · {new Date(tx.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <div
                      className={`font-bold ${tx.direction === 'IN' ? 'text-emerald-400' : 'text-white'
                        }`}
                    >
                      {tx.direction === 'IN' ? '+' : '-'}
                      {formatMinorUnits(tx.amount, tx.currency)}
                    </div>
                    <StatusBadge status={tx.status} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
