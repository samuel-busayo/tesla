'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus } from 'lucide-react';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { formatMinorUnits, Modal, SkeletonRows, StatusBadge } from '../../../components/ui/primitives';

interface AdminProductRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  currency: string;
  minAmount: number;
  durationDays: number;
  returnRate: number;
  riskLevel: string;
  status: string;
  isPublic: boolean;
  usedSlots: number;
  allowEarlyExit: boolean;
}

export default function AdminInvestmentsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    slug: '',
    name: '',
    category: 'Clean Energy',
    currency: 'USD',
    description: '',
    minMajor: '100',
    durationDays: '90',
    returnRate: '9.5',
    riskLevel: 'MEDIUM',
    allowEarlyExit: true,
  });

  const { data: products = [], isLoading } = useQuery({
    queryKey: ['admin-products'],
    queryFn: () => apiRequest<AdminProductRow[]>('/admin/products'),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/products', {
        method: 'POST',
        body: JSON.stringify({
          slug: form.slug,
          name: form.name,
          category: form.category,
          currency: form.currency,
          description: form.description,
          minAmount: Math.round(Number(form.minMajor) * 100),
          durationDays: Number(form.durationDays),
          returnRate: Number(form.returnRate),
          returnType: 'FIXED',
          returnFrequency: 'MATURITY',
          riskLevel: form.riskLevel,
          allowEarlyExit: form.allowEarlyExit,
          status: 'ACTIVE',
          isPublic: true,
        }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      setModalOpen(false);
      toast('Curated fund created and published', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Failed to create fund', 'error');
    }
  };

  const toggleStatus = async (p: AdminProductRow) => {
    const nextStatus = p.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE';
    await apiRequest(`/admin/products/${p.id}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status: nextStatus, isPublic: nextStatus === 'ACTIVE' }),
    });
    await queryClient.invalidateQueries({ queryKey: ['admin-products'] });
    toast(`Fund status set to ${nextStatus}`, 'info');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Curated Investment Funds Management</h1>
          <p className="text-xs text-zinc-400">Create, pause, and govern multi-currency curated fund mandates</p>
        </div>
        <button
          onClick={() => setModalOpen(true)}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold flex items-center justify-center gap-1.5 shrink-0"
        >
          <Plus size={15} /> Create Curated Fund
        </button>
      </div>

      {isLoading ? (
        <SkeletonRows count={4} />
      ) : (
        <div className="grid gap-4">
          {products.map((p) => (
            <div
              key={p.id}
              className="p-4 sm:p-5 rounded-2xl bg-[#121216] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-sm text-white">{p.name}</span>
                  <StatusBadge status={p.status} />
                  <StatusBadge status={p.riskLevel} />
                </div>
                <div className="text-zinc-400">
                  {p.category} · {p.currency} · Min {formatMinorUnits(p.minAmount, p.currency)} ·{' '}
                  {p.returnRate}% p.a. ({p.durationDays}d) · {p.usedSlots} subscription(s)
                </div>
              </div>
              <button
                onClick={() => toggleStatus(p)}
                className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white shrink-0"
              >
                {p.status === 'ACTIVE' ? 'Pause Fund' : 'Activate Fund'}
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create New Curated Fund">
        <form onSubmit={handleCreate} className="space-y-3 text-xs">
          <input
            required
            placeholder="Slug (e.g. battery-grid-fund)"
            value={form.slug}
            onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <input
            required
            placeholder="Fund Name"
            value={form.name}
            onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
            className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <textarea
            required
            minLength={10}
            rows={3}
            placeholder="Mandate description..."
            value={form.description}
            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
            className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
            <select
              value={form.riskLevel}
              onChange={(e) => setForm((p) => ({ ...p, riskLevel: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            >
              <option value="LOW">LOW RISK</option>
              <option value="MEDIUM">MEDIUM RISK</option>
              <option value="HIGH">HIGH RISK</option>
            </select>
            <input
              type="number"
              required
              placeholder="Min Amount (Major)"
              value={form.minMajor}
              onChange={(e) => setForm((p) => ({ ...p, minMajor: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <input
              type="number"
              required
              step="0.1"
              placeholder="Return Rate %"
              value={form.returnRate}
              onChange={(e) => setForm((p) => ({ ...p, returnRate: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
          </div>
          <button type="submit" className="w-full min-h-[44px] py-3 rounded-xl bg-[#E82127] text-white text-xs font-bold">
            Publish Curated Fund
          </button>
        </form>
      </Modal>
    </div>
  );
}

