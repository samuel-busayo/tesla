'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  BarChart3,
  Users,
  Shield,
  TrendingUp,
  ArrowDownToLine,
  ArrowUpFromLine,
  Database,
  FileText,
  Settings,
  LogOut,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { TeslaBrandLogo } from '../components/tesla-brand-logo';
import { useAuth } from '../../components/auth-provider';

const ADMIN_MOBILE_TABS = [
  { href: '/admin', label: 'Overview', icon: BarChart3 },
  { href: '/admin/kyc', label: 'KYC', icon: Shield },
  { href: '/admin/withdrawals', label: 'Payouts', icon: ArrowUpFromLine },
  { href: '/admin/users', label: 'Users', icon: Users },
];

const ADMIN_NAV = [
  { href: '/admin', label: 'Overview', icon: BarChart3 },
  { href: '/admin/users', label: 'Users & Roles', icon: Users },
  { href: '/admin/kyc', label: 'KYC Compliance', icon: Shield },
  { href: '/admin/investments', label: 'Curated Funds', icon: TrendingUp },
  { href: '/admin/deposits', label: 'Deposits', icon: ArrowDownToLine },
  { href: '/admin/withdrawals', label: 'Withdrawals', icon: ArrowUpFromLine },
  { href: '/admin/ledger', label: 'Ledger & Reconcile', icon: Database },
  { href: '/admin/reports', label: 'Financial Reports', icon: FileText },
  { href: '/admin/audit-logs', label: 'Audit Logs', icon: FileText },
  { href: '/admin/settings', label: 'Settings, FX & CMS', icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isLoading, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isLoading) {
      if (!user) {
        router.replace('/login?next=/admin');
      } else if (!isAdmin) {
        router.replace('/dashboard');
      }
    }
  }, [isLoading, user, isAdmin, router]);

  if (isLoading || !user || !isAdmin) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] text-white flex items-center justify-center">
        <div className="text-xs text-zinc-400 animate-pulse">Verifying Admin Privileges...</div>
      </div>
    );
  }

  const fullName =
    user.profile?.firstName || user.profile?.lastName
      ? `${user.profile.firstName} ${user.profile.lastName}`.trim()
      : user.email;

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const navContent = (
    <div className="flex flex-col justify-between h-full bg-[#121216] border-r border-zinc-800 overflow-y-auto">
      <div>
        <div className="p-4 border-b border-zinc-800 flex items-center justify-between">
          <TeslaBrandLogo size="sm" href="/admin" />
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileOpen(false)}
            className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg text-zinc-400 hover:text-white"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="p-3 space-y-1">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/admin' ? pathname === '/admin' : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`min-h-[40px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#E82127]/15 text-white border-l-4 border-[#E82127] font-bold'
                    : 'text-zinc-400 hover:text-white hover:bg-zinc-800/60'
                }`}
              >
                <Icon size={15} className={active ? 'text-[#E82127]' : 'text-zinc-400'} />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <Link
            href="/dashboard"
            onClick={() => setMobileOpen(false)}
            className="min-h-[40px] flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-zinc-300 hover:text-white hover:bg-zinc-800/60 mt-3 border-t border-zinc-800 pt-3"
          >
            <LayoutDashboard size={15} />
            <span>Switch to Investor View</span>
          </Link>
        </nav>
      </div>

      <div className="p-4 border-t border-zinc-800 space-y-3">
        <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
          <div className="text-xs font-bold text-white truncate">{fullName}</div>
          <div className="text-[10px] text-[#E82127] font-bold mt-0.5">
            {user.roles.join(', ')}
          </div>
        </div>
        <button
          onClick={handleLogout}
          className="w-full min-h-[44px] py-2.5 rounded-xl border border-zinc-800 text-xs font-semibold text-zinc-400 hover:text-white flex items-center justify-center gap-2"
        >
          <LogOut size={14} /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex">
      <aside className="hidden lg:block w-[260px] h-screen fixed top-0 left-0 z-50">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <div className="relative w-[260px] max-w-[85vw] h-full z-10">{navContent}</div>
        </div>
      )}

      <div className="flex-1 lg:ml-[260px] min-w-0 flex flex-col">
        <header className="h-14 bg-[#0A0A0C]/95 backdrop-blur-md border-b border-zinc-800 px-3 sm:px-6 flex items-center justify-between gap-2 sticky top-0 z-40">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open admin menu"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-zinc-400 hover:text-white hover:bg-zinc-800/70"
            >
              <Menu size={20} />
            </button>
            <span className="text-[11px] sm:text-xs font-bold text-zinc-400 uppercase tracking-wider truncate">
              Tesla Invest Operations Console
            </span>
          </div>
          <span className="shrink-0 text-[10px] sm:text-[11px] px-2 sm:px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 font-bold whitespace-nowrap">
            RBAC ENFORCED
          </span>
        </header>

        <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-[1600px] w-full mx-auto">{children}</main>

        {/* Mobile Bottom Tab Bar */}
        <nav
          aria-label="Admin mobile navigation"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0A0A0C]/95 backdrop-blur-xl border-t border-zinc-800/90 px-2 pb-[env(safe-area-inset-bottom)]"
        >
          <div className="grid grid-cols-5 gap-1 h-16">
            {ADMIN_MOBILE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active =
                tab.href === '/admin' ? pathname === '/admin' : pathname.startsWith(tab.href);
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={`flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold transition-colors min-h-[44px] ${
                    active ? 'text-[#E82127]' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Icon size={18} strokeWidth={active ? 2.4 : 1.9} />
                  <span>{tab.label}</span>
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold text-zinc-400 hover:text-white transition-colors min-h-[44px]"
            >
              <Menu size={18} />
              <span>More</span>
            </button>
          </div>
        </nav>
      </div>
    </div>
  );
}

