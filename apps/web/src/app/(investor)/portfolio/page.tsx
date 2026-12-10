'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiRequest } from '../../../lib/api-client';
import { formatMinorUnits, SkeletonRows, StatCard } from '../../../components/ui/primitives';

export default function PortfolioPage() {
  const [range, setRange] = useState<'7D' | '30D' | '90D' | '1Y'>('30D');

  const { data: summary, isLoading } = useQuery({
    queryKey: ['portfolio-summary'],
    queryFn: () =>
      apiRequest<{
        consolidatedUsd: { amount: number; currency: string };
        activeInvestments: number;
        totalInvestments: number;
        wallets: Array<{
          currency: string;
          availableBalance: { amount: number; currency: string };
          totalInvested: { amount: number; currency: string };
          totalReturns: { amount: number; currency: string };
        }>;
        allocationData: Array<{ name: string; value: number; percentage: number }>;
      }>('/portfolio'),
  });

  const { data: perf = [] } = useQuery({
    queryKey: ['portfolio-perf', range],
    queryFn: () =>
      apiRequest<Array<{ date: string; value: number }>>(`/portfolio/performance?range=${range}`),
  });

  if (isLoading || !summary) return <SkeletonRows count={5} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Portfolio Analytics</h1>
          <p className="text-xs text-zinc-400">Multi-currency valuation, asset allocation &amp; historical curves</p>
        </div>
        <div className="grid grid-cols-4 sm:flex w-full sm:w-auto gap-1.5 bg-[#121216] p-1 rounded-xl border border-zinc-800">
          {(['7D', '30D', '90D', '1Y'] as const).map((r) => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 rounded-lg text-xs font-bold text-center ${
                range === r ? 'bg-[#E82127] text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          accent
          label="Consolidated Net Worth (USD)"
          value={formatMinorUnits(summary.consolidatedUsd.amount, 'USD')}
        />
        <StatCard label="Active Fund Mandates" value={String(summary.activeInvestments)} />
        <StatCard label="Total Lifetime Positions" value={String(summary.totalInvestments)} />
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Historical Portfolio Value ({range})</h2>
        <div className="h-56 sm:h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={perf}>
              <defs>
                <linearGradient id="portGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#E82127" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#E82127" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis dataKey="date" stroke="#71717A" fontSize={11} />
              <YAxis stroke="#71717A" fontSize={11} tickFormatter={(v) => `$${v}`} />
              <Tooltip
                contentStyle={{ backgroundColor: '#121216', border: '1px solid #27272A', borderRadius: 12, fontSize: 12 }}
              />
              <Area type="monotone" dataKey="value" stroke="#E82127" fill="url(#portGrad)" strokeWidth={2.5} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">Balances by Currency</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {summary.wallets.map((w) => (
            <div key={w.currency} className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
              <div className="font-black text-white text-sm">{w.currency}</div>
              <div className="flex justify-between text-zinc-400">
                <span>Available</span>
                <span className="font-bold text-white">
                  {formatMinorUnits(w.availableBalance.amount, w.currency)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Invested</span>
                <span className="font-bold text-white">
                  {formatMinorUnits(w.totalInvested.amount, w.currency)}
                </span>
              </div>
              <div className="flex justify-between text-zinc-400">
                <span>Returns</span>
                <span className="font-bold text-emerald-400">
                  {formatMinorUnits(w.totalReturns.amount, w.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

