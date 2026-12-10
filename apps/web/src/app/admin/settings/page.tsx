'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiClientError, apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { SkeletonRows } from '../../../components/ui/primitives';

interface SettingRow {
  key: string;
  value: unknown;
  description: string | null;
}

interface FxRow {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  rate: string;
  spreadBps: number;
}

interface InquiryRow {
  id: string;
  name: string;
  email: string;
  topic: string;
  message: string;
  createdAt: string;
}

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const { toast } = useAuth();
  const [newsForm, setNewsForm] = useState({
    slug: '',
    title: '',
    category: 'Platform News',
    excerpt: '',
    content: '',
  });

  const { data: settings = [], isLoading } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: () => apiRequest<SettingRow[]>('/admin/settings'),
  });

  const { data: fxRates = [] } = useQuery({
    queryKey: ['admin-fx-rates'],
    queryFn: () => apiRequest<FxRow[]>('/admin/fx-rates'),
  });

  const { data: inquiries = [] } = useQuery({
    queryKey: ['admin-inquiries'],
    queryFn: () => apiRequest<InquiryRow[]>('/admin/inquiries'),
  });

  const toggleBoolSetting = async (s: SettingRow) => {
    try {
      await apiRequest(`/admin/settings/${s.key}`, {
        method: 'PUT',
        body: JSON.stringify({ value: !(s.value === true) }),
      });
      await queryClient.invalidateQueries({ queryKey: ['admin-settings'] });
      toast(`Updated ${s.key}`, 'info');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Update failed', 'error');
    }
  };

  const publishNews = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/admin/news', {
        method: 'POST',
        body: JSON.stringify({ ...newsForm, isPublished: true }),
      });
      setNewsForm({ slug: '', title: '', category: 'Platform News', excerpt: '', content: '' });
      toast('News briefing published', 'success');
    } catch (err) {
      toast(err instanceof ApiClientError ? err.message : 'Publish failed', 'error');
    }
  };

  if (isLoading) return <SkeletonRows count={4} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-white">Platform Settings, Circuit Breakers, FX &amp; CMS</h1>
        <p className="text-xs text-zinc-400">Control emergency pauses, FX spread configuration, news publishing, and support inquiries</p>
      </div>

      <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
        <h2 className="font-bold text-base text-white">System Configuration &amp; Circuit Breakers</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {settings.map((s) => (
            <div
              key={s.key}
              className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0">
                <div className="font-mono font-bold text-white break-all">{s.key}</div>
                <div className="text-[11px] text-zinc-400 break-words">{s.description}</div>
              </div>
              {typeof s.value === 'boolean' ? (
                <button
                  onClick={() => toggleBoolSetting(s)}
                  className={`w-full sm:w-auto min-h-[38px] px-4 py-1.5 rounded-full font-bold text-[11px] shrink-0 ${
                    s.value ? 'bg-[#E82127] text-white' : 'bg-zinc-800 text-zinc-300'
                  }`}
                >
                  {s.value ? 'ENABLED' : 'OFF'}
                </button>
              ) : (
                <span className="font-mono font-bold text-emerald-400 break-all sm:text-right">
                  {JSON.stringify(s.value)}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <h2 className="font-bold text-base text-white">Publish News Briefing</h2>
          <form onSubmit={publishNews} className="space-y-3 text-xs">
            <input
              required
              placeholder="Slug (e.g. q4-grid-storage-update)"
              value={newsForm.slug}
              onChange={(e) => setNewsForm((p) => ({ ...p, slug: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <input
              required
              placeholder="Headline Title"
              value={newsForm.title}
              onChange={(e) => setNewsForm((p) => ({ ...p, title: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <input
              placeholder="Short Excerpt"
              value={newsForm.excerpt}
              onChange={(e) => setNewsForm((p) => ({ ...p, excerpt: e.target.value }))}
              className="w-full min-h-[44px] bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <textarea
              required
              minLength={10}
              rows={3}
              placeholder="Markdown / article body..."
              value={newsForm.content}
              onChange={(e) => setNewsForm((p) => ({ ...p, content: e.target.value }))}
              className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-base sm:text-xs text-white px-3 py-2.5"
            />
            <button type="submit" className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E82127] text-white text-xs font-bold">
              Publish Article
            </button>
          </form>
        </div>

        <div className="p-4 sm:p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
          <h2 className="font-bold text-base text-white">Configured FX Pairs &amp; Recent Inquiries</h2>
          <div className="space-y-2 text-xs">
            {fxRates.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-[#18181E] border border-zinc-800">
                <span className="font-bold text-white">
                  {r.baseCurrency}/{r.quoteCurrency}
                </span>
                <span className="font-mono text-emerald-400">
                  {Number(r.rate).toFixed(4)} (spread {(r.spreadBps / 100).toFixed(2)}%)
                </span>
              </div>
            ))}
          </div>
          <div className="pt-3 border-t border-zinc-800 space-y-2 text-xs">
            <h3 className="font-bold text-zinc-300">Investor Inquiries ({inquiries.length})</h3>
            {inquiries.slice(0, 4).map((inq) => (
              <div key={inq.id} className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                <div className="font-bold text-white break-words">
                  {inq.name} ({inq.email}) — {inq.topic}
                </div>
                <p className="text-zinc-400 mt-1 break-words">{inq.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

