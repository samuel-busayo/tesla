'use client';

import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../../lib/api-client';
import { formatMinorUnits, SkeletonRows, StatCard } from '../../../components/ui/primitives';

export default function AdminReportsPage() {
  const { data: revenue, isLoading } = useQuery({
    queryKey: ['admin-report-revenue'],
    queryFn: () =>
      apiRequest<{
        totalUsdEquivalent: number;
        byCurrency: Array<{ currency: string; totalRevenue: number; usdEquivalent: number }>;
      }>('/admin/reports/revenue'),
  });

  const { data: investments } = useQuery({
    queryKey: ['admin-report-investments'],
    queryFn: () =>
      apiRequest<{
        byProduct: Array<{
          id: string;
          name: string;
          currency: string;
          subscriptions: number;
          totalCapital: number;
        }>;
      }>('/admin/reports/investments'),
  });

  const { data: usersReport } = useQuery({
    queryKey: ['admin-report-users'],
    queryFn: () =>
      apiRequest<{
        total: number;
        byStatus: Array<{ status: string; _count: number }>;
        byKyc: Array<{ kycStatus: string; _count: number }>;
      }>('/admin/reports/users'),
  });

  if (isLoading || !revenue) return <SkeletonRows count={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Financial &amp; Operational Reports</h1>
        <p className="text-xs text-zinc-400">Platform fee revenue, capital allocation by fund, and KYC distribution</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          accent
          label="Total Platform Revenue (USD Eq.)"
          value={formatMinorUnits(revenue.totalUsdEquivalent, 'USD')}
        />
        <StatCard label="Total Registered Accounts" value={String(usersReport?.total ?? 0)} />
        <StatCard
          label="Active Curated Funds"
          value={String(investments?.byProduct.length ?? 0)}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <h2 className="font-bold text-base text-white">Revenue by Currency</h2>
          <div className="space-y-2 text-xs">
            {revenue.byCurrency.map((r) => (
              <div
                key={r.currency}
                className="p-3 rounded-xl bg-[#18181E] border border-zinc-800 flex items-center justify-between gap-3"
              >
                <span className="font-bold text-white">{r.currency}</span>
                <span className="font-bold text-emerald-400 shrink-0">
                  {formatMinorUnits(r.totalRevenue, r.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <h2 className="font-bold text-base text-white">Capital Allocated per Curated Fund</h2>
          <div className="space-y-2 text-xs">
            {investments?.byProduct.map((p) => (
              <div
                key={p.id}
                className="p-3 rounded-xl bg-[#18181E] border border-zinc-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{p.name}</div>
                  <div className="text-zinc-400">{p.subscriptions} allocation(s)</div>
                </div>
                <span className="font-bold text-white shrink-0">
                  {formatMinorUnits(p.totalCapital, p.currency)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

