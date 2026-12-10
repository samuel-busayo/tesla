'use client';

import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { apiRequest } from '../../../lib/api-client';
import { SkeletonRows } from '../../../components/ui/primitives';

interface AuditRow {
  id: string;
  actorEmail: string | null;
  action: string;
  module: string;
  targetType: string | null;
  targetId: string | null;
  ipAddress: string | null;
  requestId: string | null;
  createdAt: string;
}

export default function AdminAuditLogsPage() {
  const [moduleFilter, setModuleFilter] = useState('ALL');
  const [actionFilter, setActionFilter] = useState('');

  const { data: logs = [], isLoading } = useQuery({
    queryKey: ['admin-audit-logs', moduleFilter, actionFilter],
    queryFn: () => {
      const qs = new URLSearchParams({ module: moduleFilter, limit: '50' });
      if (actionFilter) qs.set('action', actionFilter);
      return apiRequest<AuditRow[]>(`/admin/audit-logs?${qs.toString()}`);
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Audit Log Explorer</h1>
          <p className="text-xs text-zinc-400">Immutable record of authentication, KYC, financial, and admin actions</p>
        </div>
        <div className="grid grid-cols-1 sm:flex sm:items-center gap-2 w-full lg:w-auto">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="w-full sm:w-auto min-h-[44px] bg-[#121216] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2"
          >
            <option value="ALL">All Modules</option>
            <option value="auth">auth</option>
            <option value="kyc">kyc</option>
            <option value="deposits">deposits</option>
            <option value="withdrawals">withdrawals</option>
            <option value="investments">investments</option>
            <option value="wallets">wallets</option>
            <option value="admin">admin</option>
          </select>
          <input
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter action..."
            className="w-full sm:w-auto min-h-[44px] bg-[#121216] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2"
          />
        </div>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={5} />
        ) : (
          <>
            {/* Mobile Audit Cards */}
            <div className="md:hidden space-y-3">
              {logs.map((l) => (
                <div key={l.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono font-bold text-[#FF3B41] break-all">{l.action}</span>
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-bold text-zinc-300 shrink-0">
                      {l.module}
                    </span>
                  </div>
                  <div className="text-white font-semibold break-all">{l.actorEmail || 'System'}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="font-mono">
                      {l.targetType ? `${l.targetType}:${l.targetId?.slice(0, 8)}` : '—'}
                    </span>
                    <span>IP: {l.ipAddress || '—'}</span>
                  </div>
                  <div className="text-[10px] text-zinc-500 pt-1 border-t border-zinc-800/70">
                    {new Date(l.createdAt).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                    <th className="pb-3">Timestamp</th>
                    <th className="pb-3">Actor</th>
                    <th className="pb-3">Action</th>
                    <th className="pb-3">Module</th>
                    <th className="pb-3">Target</th>
                    <th className="pb-3">IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {logs.map((l) => (
                    <tr key={l.id} className="hover:bg-[#18181E]">
                      <td className="py-3 text-zinc-400 whitespace-nowrap">{new Date(l.createdAt).toLocaleString()}</td>
                      <td className="py-3 text-white font-semibold">{l.actorEmail || 'System'}</td>
                      <td className="py-3 font-mono text-[#FF3B41]">{l.action}</td>
                      <td className="py-3 text-zinc-300">{l.module}</td>
                      <td className="py-3 font-mono text-[11px] text-zinc-400">
                        {l.targetType ? `${l.targetType}:${l.targetId?.slice(0, 8)}` : '—'}
                      </td>
                      <td className="py-3 text-zinc-400 whitespace-nowrap">{l.ipAddress || '—'}</td>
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

