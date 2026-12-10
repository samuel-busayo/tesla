'use client';

import React from 'react';
import { formatMinorUnits } from '@investcore/config';
import { X } from 'lucide-react';

export { formatMinorUnits };

export function StatusBadge({ status }: { status: string }) {
  const s = (status || '').toUpperCase();
  const styles =
    ['ACTIVE', 'COMPLETED', 'APPROVED', 'POSTED', 'SETTLED', 'REWARDED', 'HEALTHY'].includes(s)
      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
      : ['PENDING', 'PENDING_REVIEW', 'IN_PROGRESS', 'PENDING_VERIFICATION', 'OPEN'].includes(s)
        ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
        : ['PROCESSING', 'MATURED'].includes(s)
          ? 'bg-blue-500/15 text-blue-400 border-blue-500/30'
          : ['REJECTED', 'FAILED', 'SUSPENDED', 'BANNED', 'REVERSED'].includes(s)
            ? 'bg-[#E82127]/15 text-[#FF3B41] border-[#E82127]/35'
            : 'bg-zinc-800 text-zinc-300 border-zinc-700';

  return (
    <span
      className={`inline-flex items-center whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-bold border tracking-wide uppercase ${styles}`}
    >
      {s.replace(/_/g, ' ')}
    </span>
  );
}

export function StatCard({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: string;
  sub?: string;
  icon?: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border space-y-2 transition-all min-w-0 ${accent
          ? 'bg-gradient-to-br from-[#1A1215] to-[#121216] border-[#E82127]/40'
          : 'bg-[#121216] border-zinc-800 hover:border-zinc-700'
        }`}
    >
      <div className="flex items-center justify-between gap-2 text-xs text-zinc-400 font-medium">
        <span className="truncate">{label}</span>
        {icon && <span className="shrink-0">{icon}</span>}
      </div>
      <div className="text-xl sm:text-2xl font-black text-white tracking-tight break-words">{value}</div>
      {sub && <div className="text-[11px] text-zinc-400">{sub}</div>}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4">
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[#121216] border border-zinc-800 shadow-2xl p-4 sm:p-6 space-y-4 sm:space-y-5 max-h-[90dvh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-zinc-800 pb-3 gap-2">
          <h3 className="text-sm sm:text-base font-extrabold text-white">{title}</h3>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
          >
            <X size={16} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="p-8 rounded-2xl bg-[#121216] border border-dashed border-zinc-800 text-center space-y-3">
      <h4 className="text-sm font-bold text-white">{title}</h4>
      <p className="text-xs text-zinc-400 max-w-md mx-auto">{description}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}

export function SkeletonRows({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-3 animate-pulse">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="h-12 rounded-xl bg-[#18181E] border border-zinc-800/60" />
      ))}
    </div>
  );
}

