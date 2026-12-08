'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ExternalLink, CheckCircle2, XCircle } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { Modal, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface KycRow {
  id: string;
  status: string;
  tier: number;
  rejectionReason?: string | null;
  user: { email: string; profile?: { firstName: string; lastName: string } | null };
  documents: Array<{ id: string; type: string; mimeType: string; signedUrl: string }>;
}

export default function AdminKycPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [statusFilter, setStatusFilter] = useState('PENDING_REVIEW');
  const [rejectTarget, setRejectTarget] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['admin-kyc', statusFilter],
    queryFn: () => apiRequest<KycRow[]>(`/admin/kyc?status=${statusFilter}`),
  });

  const approve = async (id: string) => {
    try {
      await apiRequest(`/admin/kyc/${id}/approve`, {
        method: 'POST',
        body: JSON.stringify({ tier: 2 }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });
      toast('KYC approved (Tier 2)', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Approval failed', 'error');
    }
  };

  const reject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    await apiRequest(`/admin/kyc/${rejectTarget}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason: rejectReason }),
    });
    setRejectTarget(null);
    setRejectReason('');
    await queryClient.invalidateQueries({ queryKey: ['admin-kyc'] });
    toast('KYC rejected with feedback', 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">KYC Compliance Review Queue</h1>
          <p className="text-xs text-zinc-400">
            Inspect private identity documents via signed URLs and approve or reject submissions
          </p>
        </div>
        <div className="flex gap-2">
          {['PENDING_REVIEW', 'APPROVED', 'REJECTED', 'ALL'].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold ${
                statusFilter === s
                  ? 'bg-[#E82127] text-white'
                  : 'bg-[#121216] border border-zinc-800 text-zinc-400'
              }`}
            >
              {s.replace(/_/g, ' ')}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <SkeletonRows count={4} />
      ) : (
        <div className="space-y-4">
          {items.map((k) => (
            <div
              key={k.id}
              className="p-5 rounded-2xl bg-[#121216] border border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-white">
                    {k.user.profile?.firstName} {k.user.profile?.lastName} ({k.user.email})
                  </span>
                  <StatusBadge status={k.status} />
                  <span className="text-zinc-400">Tier {k.tier}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {k.documents.map((d) => (
                    <a
                      key={d.id}
                      href={d.signedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="px-3 py-1 rounded-lg bg-[#18181E] border border-zinc-700 text-zinc-200 hover:border-[#E82127] flex items-center gap-1"
                    >
                      {d.type} <ExternalLink size={11} />
                    </a>
                  ))}
                </div>
              </div>

              {k.status === 'PENDING_REVIEW' && (
                <div className="flex gap-2">
                  <button
                    onClick={() => approve(k.id)}
                    className="px-4 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold flex items-center gap-1.5"
                  >
                    <CheckCircle2 size={14} /> Approve Tier 2
                  </button>
                  <button
                    onClick={() => setRejectTarget(k.id)}
                    className="px-4 py-2 rounded-xl bg-[#E82127]/15 border border-[#E82127]/40 text-[#FF3B41] font-bold flex items-center gap-1.5"
                  >
                    <XCircle size={14} /> Reject
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <Modal open={Boolean(rejectTarget)} onClose={() => setRejectTarget(null)} title="Reject KYC Submission">
        <form onSubmit={reject} className="space-y-4">
          <textarea
            required
            minLength={4}
            rows={3}
            placeholder="Specify clear rejection reason for the investor..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3 py-2.5"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold">
            Confirm Rejection
          </button>
        </form>
      </Modal>
    </div>
  );
}

