'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { DashboardSidebar, DashboardHeader, DashboardMobileBottomNav } from './components/dashboard-nav';
import { useAuth } from '../../components/auth-provider';

export default function InvestorLayout({ children }: { children: React.ReactNode }) {
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const { user, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace('/login');
    }
  }, [isLoading, user, router]);

  if (isLoading || !user) {
    return (
      <div className="min-h-screen bg-[#0A0A0C] text-white flex items-center justify-center">
        <div className="text-xs text-zinc-400 animate-pulse">Loading Tesla Invest Portal...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex">
      <aside className="hidden lg:block w-[260px] h-screen fixed top-0 left-0 z-50">
        <DashboardSidebar />
      </aside>

      {isMobileNavOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            onClick={() => setIsMobileNavOpen(false)}
          />
          <div className="relative w-[270px] max-w-full h-full z-10">
            <DashboardSidebar onClose={() => setIsMobileNavOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 lg:ml-[260px] flex flex-col min-w-0">
        <DashboardHeader onOpenMobileNav={() => setIsMobileNavOpen(true)} />
        <main className="p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 flex-1 max-w-[1600px] w-full mx-auto">{children}</main>
      </div>
      <DashboardMobileBottomNav onOpenMore={() => setIsMobileNavOpen(true)} />
    </div>
  );
}
