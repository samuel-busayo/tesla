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
  Gift,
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
  { href: '/plans', label: 'Plans & Rewards', icon: Gift },
  { href: '/wallet', label: 'Wallet & FX Swap', icon: Wallet },
  { href: '/deposit', label: 'Deposit', icon: ArrowDownToLine },
  { href: '/withdraw', label: 'Withdraw', icon: ArrowUpFromLine },
  { href: '/transactions', label: 'Transactions', icon: Receipt },
  { href: '/statements', label: 'Statements', icon: FileSpreadsheet },
  { href: '/kyc', label: 'KYC Verification', icon: ShieldCheck },
  { href: '/bank-accounts', label: 'Bank Accounts', icon: Landmark },
  { href: '/referrals', label: 'Rewards & Referrals', icon: Users },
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
            <button
              onClick={onClose}
              aria-label="Close navigation"
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800"
            >
              <X size={20} />
            </button>
          )}
        </div>

        <nav className="p-3 space-y-1">
          {SIDEBAR_LINKS.map((link) => {
            const Icon = link.icon;
            const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={onClose}
                className={`min-h-[40px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${isActive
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
      <div className="flex items-center gap-2 sm:gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/50"
        >
          <Menu size={22} />
        </button>
        <div className="flex sm:hidden items-center gap-1.5 min-w-0">
          <span className="px-2 py-0.5 rounded bg-[#18181E] border border-zinc-800 text-white text-[11px] font-bold">
            {user?.primaryCurrency || 'USD'}
          </span>
          <StatusBadge status={user?.kycStatus || 'NOT_STARTED'} />
        </div>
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

const MOBILE_BOTTOM_TABS = [
  { href: '/dashboard', label: 'Home', icon: LayoutDashboard },
  { href: '/investments', label: 'Funds', icon: Compass },
  { href: '/wallet', label: 'Wallet', icon: Wallet },
  { href: '/transactions', label: 'Activity', icon: Receipt },
];

export function DashboardMobileBottomNav({ onOpenMore }: { onOpenMore?: () => void }) {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Mobile investor quick navigation"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-[#0A0A0C]/95 backdrop-blur-md border-t border-zinc-800 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))]"
    >
      <div className="grid grid-cols-5 gap-1">
        {MOBILE_BOTTOM_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = pathname === tab.href || pathname.startsWith(`${tab.href}/`);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold min-h-[44px] transition-colors ${
                isActive ? 'text-[#E82127] bg-[#E82127]/10 font-bold' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Icon size={17} />
              <span className="mt-1">{tab.label}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onOpenMore}
          className="flex flex-col items-center justify-center py-1.5 rounded-xl text-[10px] font-semibold text-zinc-400 hover:text-white min-h-[44px]"
        >
          <Menu size={17} />
          <span className="mt-1">More</span>
        </button>
      </div>
    </nav>
  );
}
