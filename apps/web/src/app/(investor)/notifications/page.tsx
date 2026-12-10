'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, CheckCheck } from 'lucide-react';
import { apiRequest } from '../../../lib/api-client';
import { useAuth } from '../../../components/auth-provider';
import { EmptyState, SkeletonRows } from '../../../components/ui/primitives';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  status: string;
  readAt: string | null;
  createdAt: string;
}

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { refreshUnreadCount, toast } = useAuth();

  const { data: items = [], isLoading } = useQuery({
    queryKey: ['my-notifications'],
    queryFn: () => apiRequest<NotificationItem[]>('/notifications?limit=50'),
  });

  const markRead = async (id: string) => {
    await apiRequest(`/notifications/${id}/read`, { method: 'PUT' });
    await queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
    await refreshUnreadCount();
  };

  const markAllRead = async () => {
    await apiRequest('/notifications/read-all', { method: 'PUT' });
    await queryClient.invalidateQueries({ queryKey: ['my-notifications'] });
    await refreshUnreadCount();
    toast('All notifications marked as read', 'info');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Notifications</h1>
          <p className="text-xs text-zinc-400">Account activity, KYC, deposit, and maturity alerts</p>
        </div>
        <button
          onClick={markAllRead}
          className="w-full sm:w-auto min-h-[44px] px-4 py-2.5 rounded-xl bg-[#18181E] border border-zinc-700 text-xs font-bold text-white flex items-center justify-center gap-1.5"
        >
          <CheckCheck size={14} /> Mark All Read
        </button>
      </div>

      {isLoading ? (
        <SkeletonRows count={4} />
      ) : items.length === 0 ? (
        <EmptyState title="No notifications yet" description="System alerts and activity updates will appear here." />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n.id}
              className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 ${n.readAt
                  ? 'bg-[#121216] border-zinc-800/80 opacity-80'
                  : 'bg-[#18181E] border-[#E82127]/40'
                }`}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-[#E82127]/15 text-[#E82127] flex items-center justify-center shrink-0 mt-0.5">
                  <Bell size={15} />
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="text-sm font-bold text-white break-words">{n.title}</div>
                  <p className="text-xs text-zinc-300 break-words">{n.body}</p>
                  <div className="text-[10px] text-zinc-500">
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
              </div>
              {!n.readAt && (
                <button
                  onClick={() => markRead(n.id)}
                  className="w-full sm:w-auto min-h-[40px] px-3 py-2 rounded-lg bg-zinc-800 text-xs font-bold text-zinc-200 shrink-0"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

