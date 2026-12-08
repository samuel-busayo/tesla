'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { Menu, X, ArrowUpRight, LayoutDashboard, Shield } from 'lucide-react';
import { TeslaBrandLogo } from './tesla-brand-logo';
import { useAuth } from '../../components/auth-provider';

export function MarketingNavbar() {
  const pathname = usePathname();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  const NAV_LINKS = [
    { href: '/', label: 'Home' },
    { href: '/investments', label: 'Curated Funds' },
    { href: '/markets', label: 'Markets' },
    { href: '/plans', label: 'Calculator' },
    { href: '/how-it-works', label: 'How It Works' },
    { href: '/about', label: 'About' },
    { href: '/news', label: 'News' },
    { href: '/contact', label: 'Contact' },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/10 transition-all">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-4">
        <TeslaBrandLogo />

        <nav className="hidden lg:flex items-center gap-5 xl:gap-6 text-sm font-medium">
          {NAV_LINKS.map((link) => {
            const isActive = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
            return (
              <Link
                key={link.label}
                href={link.href}
                className={`transition-colors font-semibold whitespace-nowrap ${isActive ? 'text-[#E82127]' : 'text-zinc-300 hover:text-white'
                  }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {user ? (
            <>
              {isAdmin && (
                <Link
                  href="/admin"
                  className="px-4 py-2 rounded-full text-xs font-semibold border border-zinc-700 text-zinc-200 hover:bg-zinc-800 flex items-center gap-1.5"
                >
                  <Shield size={14} className="text-[#E82127]" />
                  Admin
                </Link>
              )}
              <Link
                href="/dashboard"
                className="px-5 py-2 rounded-full text-xs font-bold bg-[#E82127] text-white hover:bg-[#C4181D] shadow-lg shadow-[#E82127]/30 flex items-center gap-1.5"
              >
                <LayoutDashboard size={14} />
                Open Portal
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="px-5 py-2 rounded-full text-sm font-medium border border-zinc-700 text-zinc-200 hover:bg-zinc-800 hover:text-white hover:border-zinc-500 transition-all"
              >
                Log In
              </Link>
              <Link
                href="/register"
                className="px-6 py-2 rounded-full text-sm font-semibold bg-[#E82127] text-white hover:bg-[#C4181D] shadow-lg shadow-[#E82127]/30 hover:scale-105 transition-all flex items-center gap-1.5"
              >
                Sign Up
                <ArrowUpRight size={16} />
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          className="lg:hidden p-2 text-zinc-400 hover:text-white focus:outline-none"
          aria-label="Toggle Navigation Menu"
        >
          {isMobileMenuOpen ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      {isMobileMenuOpen && (
        <div className="lg:hidden bg-[#121216] border-b border-zinc-800 px-6 py-6 space-y-4">
          <nav className="flex flex-col space-y-3 text-base font-medium">
            {NAV_LINKS.map((link) => {
              const isActive = link.href === '/' ? pathname === '/' : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`transition-colors py-1 ${isActive ? 'text-[#E82127] font-bold' : 'text-zinc-300 hover:text-white'
                    }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>
          <div className="pt-4 border-t border-zinc-800 flex flex-col gap-3">
            {user ? (
              <Link
                href="/dashboard"
                onClick={() => setIsMobileMenuOpen(false)}
                className="w-full text-center py-2.5 rounded-full bg-[#E82127] text-white text-sm font-semibold"
              >
                Open Investor Portal
              </Link>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-full border border-zinc-700 text-sm font-semibold text-zinc-200"
                >
                  Log In
                </Link>
                <Link
                  href="/register"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="w-full text-center py-2.5 rounded-full bg-[#E82127] text-white text-sm font-semibold"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
