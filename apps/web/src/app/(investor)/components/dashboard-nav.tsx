'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import {
  LayoutDashboard,
  Briefcase,
  TrendingUp,
  Wallet,
  ArrowDownToLine,
  ArrowUpFromLine,
  Receipt,
  FileSpreadsheet,
  ShieldCheck,
  Landmark,
  Users,
  Bell,
  UserCircle,
  Lock,
  Compass,
  Shield,
  Menu,
  X,
  LogOut,
} from 'lucide-react';
import { TeslaBrandLogo } from '../../components/tesla-brand-logo';
import { useAuth } from '../../../components/auth-provider';
import { apiRequest } from '../../../lib/api-client';
import { formatMinorUnits, StatusBadge } from '../../../components/ui/primitives';

const SIDEBAR_LINKS = [
  { href: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { href: '/portfolio', label: 'Portfolio', icon: Briefcase },
  { href: '/my-investments', label: 'My Funds', icon: TrendingUp },
  { href: '/investments', label: 'Browse Funds', icon: Compass },
  { href: '/wallet', label: 'Wallet & FX Swap', icon: Wallet },
  { href: '/deposit', label: 'Deposit', icon: ArrowDownToLine },
  { href: '/withdraw', label: 'Withdraw', icon: ArrowUpFromLine },
  { href: '/transactions', label: 'Transactions', icon: Receipt },
  { href: '/statements', label: 'Statements', icon: FileSpreadsheet },
  { href: '/kyc', label: 'KYC Verification', icon: ShieldCheck },
  { href: '/bank-accounts', label: 'Bank Accounts', icon: Landmark },
  { href: '/referrals', label: 'Referrals', icon: Users },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/profile', label: 'Profile & Risk', icon: UserCircle },
  { href: '/security', label: 'Security & 2FA', icon: Lock },
];

export function DashboardSidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAdmin, logout } = useAuth();

  const { data: walletSummary } = useQuery({
    queryKey: ['wallet-overview'],
    queryFn: () =>
      apiRequest<{
        primaryCurrency: string;
        consolidatedUsd: { amount: number; currency: string };
        primaryWallet: { availableBalance: { amount: number; currency: string } };
      }>('/wallet'),
  });

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  return (
    <aside className="w-[260px] h-full bg-[#121216] border-r border-zinc-800 flex flex-col justify-between overflow-y-auto no-scrollbar">
      <div>
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <TeslaBrandLogo size="sm" />
          {onClose && (
            <button onClick={onClose} className="p-1 text-zinc-400 hover:text-white">
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="p-3 space-y-0.5">
          {SIDEBAR_LINKS.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all ${isActive
                    ? 'bg-[#E82127]/15 text-white border-l-4 border-[#E82127] font-bold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                  }`}
              >
                <Icon size={15} className={isActive ? 'text-[#E82127]' : 'text-zinc-400'} />
                <span>{link.label}</span>
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              onClick={onClose}
              className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-[#FF3B41] bg-[#E82127]/10 border border-[#E82127]/30 mt-2"
            >
              <Shield size={15} />
              <span>Admin Control Portal</span>
            </Link>
          )}
        </nav>
      </div>

      <div className="p-4 border-t border-zinc-800 space-y-3">
        <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-white">Net Worth (USD Eq.)</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
          </div>
          <div className="text-lg font-black text-white">
            {walletSummary
              ? formatMinorUnits(walletSummary.consolidatedUsd.amount, 'USD')
              : '$0.00'}
          </div>
          {walletSummary && (
            <div className="text-[10px] text-zinc-400">
              Primary ({walletSummary.primaryCurrency}):{' '}
              {formatMinorUnits(
                walletSummary.primaryWallet.availableBalance.amount,
                walletSummary.primaryCurrency,
              )}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full py-2 rounded-xl border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800/60 flex items-center justify-center gap-2"
        >
          <LogOut size={14} />
          Sign Out
        </button>
      </div>
    </aside>
  );
}

export function DashboardHeader({ onOpenMobileNav }: { onOpenMobileNav?: () => void }) {
  const { user, unreadNotifications } = useAuth();
  const fullName =
    user?.profile?.firstName || user?.profile?.lastName
      ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
      : user?.email || 'Investor';
  const initials = fullName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="h-16 bg-[#0A0A0C] border-b border-zinc-800 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <button onClick={onOpenMobileNav} className="lg:hidden p-2 text-zinc-400 hover:text-white">
          <Menu size={22} />
        </button>
        <div className="hidden sm:flex items-center gap-2 text-xs text-zinc-400">
          <span>Primary Currency:</span>
          <span className="px-2 py-0.5 rounded bg-[#18181E] border border-zinc-800 text-white font-bold">
            {user?.primaryCurrency || 'USD'}
          </span>
          <span className="text-zinc-600">|</span>
          <span>KYC:</span>
          <StatusBadge status={user?.kycStatus || 'NOT_STARTED'} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Link
          href="/notifications"
          className="relative w-9 h-9 rounded-full bg-[#16161C] border border-zinc-800 flex items-center justify-center text-zinc-300 hover:text-white"
        >
          <Bell size={17} />
          {unreadNotifications > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E82127] text-white text-[10px] font-extrabold flex items-center justify-center">
              {unreadNotifications > 9 ? '9+' : unreadNotifications}
            </span>
          )}
        </Link>

        <Link
          href="/profile"
          className="flex items-center gap-2.5 p-1.5 pr-3 rounded-full bg-[#16161C] border border-zinc-800 hover:border-zinc-700"
        >
          <div className="w-8 h-8 rounded-full bg-[#E82127]/20 border border-[#E82127]/40 text-[#FF3B41] text-xs font-extrabold flex items-center justify-center">
            {initials || 'TI'}
          </div>
          <div className="hidden sm:block text-left">
            <div className="text-xs font-bold text-white leading-tight">{fullName}</div>
            <div className="text-[10px] text-zinc-400 leading-tight">{user?.email}</div>
          </div>
        </Link>
      </div>
    </header>
  );
}
