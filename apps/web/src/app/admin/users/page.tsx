'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Search } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface AdminUserRow {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  status: string;
  kycStatus: string;
  kycTier: number;
  roles: string[];
  createdAt: string;
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [search, setSearch] = useState('');

  const { data: users = [], isLoading } = useQuery({
    queryKey: ['admin-users', search],
    queryFn: () =>
      apiRequest<AdminUserRow[]>(`/admin/users?search=${encodeURIComponent(search)}&limit=50`),
  });

  const changeStatus = async (id: string, status: 'ACTIVE' | 'SUSPENDED') => {
    try {
      await apiRequest(`/admin/users/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast(`User status updated to ${status}`, 'info');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Status update failed', 'error');
    }
  };

  const forceLogout = async (id: string) => {
    const res = await apiRequest<{ revokedSessions: number }>(`/admin/users/${id}/force-logout`, {
      method: 'POST',
    });
    toast(`Revoked ${res.revokedSessions} active session(s)`, 'info');
  };

  const assignRole = async (id: string, roleName: string) => {
    try {
      await apiRequest(`/admin/users/${id}/roles`, {
        method: 'POST',
        body: JSON.stringify({ roleName }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-users'] });
      toast(`Granted role ${roleName}`, 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Role assignment failed', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Users &amp; RBAC Management</h1>
          <p className="text-xs text-zinc-400">Manage account status, roles, and forced session revocation</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search email or name..."
            className="w-full min-h-[44px] bg-[#121216] border border-zinc-800 rounded-xl text-base sm:text-xs text-white pl-9 pr-3 py-2.5"
          />
        </div>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800">
        {isLoading ? (
          <SkeletonRows count={5} />
        ) : (
          <>
            {/* Mobile User Cards */}
            <div className="md:hidden space-y-3">
              {users.map((u) => (
                <div key={u.id} className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-3 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-white">
                        {u.firstName} {u.lastName}
                      </div>
                      <div className="text-[11px] text-zinc-400 break-all">{u.email}</div>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-zinc-800 text-[10px] font-bold text-zinc-300">
                      {u.roles.join(', ')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={u.status} />
                    <StatusBadge status={u.kycStatus} />
                  </div>

                  <div className="flex flex-wrap gap-2 pt-2 border-t border-zinc-800/70">
                    {u.status === 'ACTIVE' ? (
                      <button
                        onClick={() => changeStatus(u.id, 'SUSPENDED')}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-[#E82127]/15 text-[#FF3B41] font-bold"
                      >
                        Suspend
                      </button>
                    ) : (
                      <button
                        onClick={() => changeStatus(u.id, 'ACTIVE')}
                        className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold"
                      >
                        Activate
                      </button>
                    )}
                    <button
                      onClick={() => forceLogout(u.id)}
                      className="flex-1 min-h-[40px] px-3 py-2 rounded-lg bg-zinc-800 text-zinc-200 font-semibold"
                    >
                      Force Logout
                    </button>
                    {!u.roles.includes('COMPLIANCE') && (
                      <button
                        onClick={() => assignRole(u.id, 'COMPLIANCE')}
                        className="w-full min-h-[40px] px-3 py-2 rounded-lg bg-blue-500/15 text-blue-300 font-semibold"
                      >
                        +Compliance
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-zinc-800 text-zinc-400 text-[10px] uppercase">
                    <th className="pb-3">Investor</th>
                    <th className="pb-3">Roles</th>
                    <th className="pb-3">Status</th>
                    <th className="pb-3">KYC</th>
                    <th className="pb-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/60">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-[#18181E]">
                      <td className="py-3.5">
                        <div className="font-bold text-white">
                          {u.firstName} {u.lastName}
                        </div>
                        <div className="text-[11px] text-zinc-400">{u.email}</div>
                      </td>
                      <td className="py-3.5 text-zinc-300">{u.roles.join(', ')}</td>
                      <td className="py-3.5">
                        <StatusBadge status={u.status} />
                      </td>
                      <td className="py-3.5">
                        <StatusBadge status={u.kycStatus} />
                      </td>
                      <td className="py-3.5 flex flex-wrap gap-2">
                        {u.status === 'ACTIVE' ? (
                          <button
                            onClick={() => changeStatus(u.id, 'SUSPENDED')}
                            className="px-2.5 py-1 rounded bg-[#E82127]/15 text-[#FF3B41] font-bold"
                          >
                            Suspend
                          </button>
                        ) : (
                          <button
                            onClick={() => changeStatus(u.id, 'ACTIVE')}
                            className="px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 font-bold"
                          >
                            Activate
                          </button>
                        )}
                        <button
                          onClick={() => forceLogout(u.id)}
                          className="px-2.5 py-1 rounded bg-zinc-800 text-zinc-200 font-semibold"
                        >
                          Force Logout
                        </button>
                        {!u.roles.includes('COMPLIANCE') && (
                          <button
                            onClick={() => assignRole(u.id, 'COMPLIANCE')}
                            className="px-2.5 py-1 rounded bg-blue-500/15 text-blue-300 font-semibold"
                          >
                            +Compliance
                          </button>
                        )}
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

