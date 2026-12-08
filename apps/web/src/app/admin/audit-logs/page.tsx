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
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Audit Log Explorer</h1>
          <p className="text-xs text-zinc-400">Immutable record of authentication, KYC, financial, and admin actions</p>
        </div>
        <div className="flex gap-2">
          <select
            value={moduleFilter}
            onChange={(e) => setModuleFilter(e.target.value)}
            className="bg-[#121216] border border-zinc-800 rounded-xl text-xs text-white px-3 py-2"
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
            className="bg-[#121216] border border-zinc-800 rounded-xl text-xs text-white px-3 py-2"
          />
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={5} />
        ) : (
          <div className="overflow-x-auto">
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
                    <td className="py-3 text-zinc-400">{new Date(l.createdAt).toLocaleString()}</td>
                    <td className="py-3 text-white font-semibold">{l.actorEmail || 'System'}</td>
                    <td className="py-3 font-mono text-[#FF3B41]">{l.action}</td>
                    <td className="py-3 text-zinc-300">{l.module}</td>
                    <td className="py-3 font-mono text-[11px] text-zinc-400">
                      {l.targetType ? `${l.targetType}:${l.targetId?.slice(0, 8)}` : '—'}
                    </td>
                    <td className="py-3 text-zinc-400">{l.ipAddress || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

