'use client';

import Link from 'next/link';
import Image from 'next/image';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  TrendingUp,
  ArrowUpRight,
  ShieldCheck,
  Globe,
  BarChart3,
  ChevronRight,
  CheckCircle2,
  Clock,
  Layers,
  Database,
  Lock,
  Repeat,
  FileCheck2,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { MarketingNavbar } from './components/marketing-navbar';
import { MarketingFooter } from './components/marketing-footer';
import { apiRequest } from '../lib/api-client';
import { formatMinorUnits, StatusBadge } from '../components/ui/primitives';
import { useAuth } from '../components/auth-provider';
import {
  fetchPublicFundsWithFallback,
  fetchPublicNewsWithFallback,
} from '../lib/marketing-api';
import { StarterRewardPlans } from '../components/starter-reward-plans';
import { KYC_TIER_SPECS, PLATFORM_KPIS } from '../lib/marketing-data';

const SERIES_6M = [
  { period: 'M1', liquidity: 10044, mobility: 10071, cleanEnergy: 10098, innovation: 10121 },
  { period: 'M2', liquidity: 10088, mobility: 10142, cleanEnergy: 10196, innovation: 10242 },
  { period: 'M3', liquidity: 10131, mobility: 10213, cleanEnergy: 10294, innovation: 10363 },
  { period: 'M4', liquidity: 10175, mobility: 10283, cleanEnergy: 10392, innovation: 10483 },
  { period: 'M5', liquidity: 10219, mobility: 10354, cleanEnergy: 10490, innovation: 10604 },
  { period: 'M6', liquidity: 10263, mobility: 10425, cleanEnergy: 10588, innovation: 10725 },
];

const SERIES_12M = [
  { period: 'M2', liquidity: 10088, mobility: 10142, cleanEnergy: 10196, innovation: 10242 },
  { period: 'M4', liquidity: 10176, mobility: 10285, cleanEnergy: 10395, innovation: 10489 },
  { period: 'M6', liquidity: 10265, mobility: 10431, cleanEnergy: 10599, innovation: 10742 },
  { period: 'M8', liquidity: 10354, mobility: 10578, cleanEnergy: 10806, innovation: 11001 },
  { period: 'M10', liquidity: 10444, mobility: 10727, cleanEnergy: 11018, innovation: 11267 },
  { period: 'M12', liquidity: 10535, mobility: 10878, cleanEnergy: 11234, innovation: 11540 },
];

export default function TeslaLandingPage() {
  const { toast } = useAuth();
  const [horizon, setHorizon] = useState<'6M' | '12M'>('6M');
  const [contactForm, setContactForm] = useState({
    name: '',
    email: '',
    topic: 'General Investment Inquiry',
    message: '',
  });
  const [sendingContact, setSendingContact] = useState(false);

  const { data: fundsRes } = useQuery({
    queryKey: ['public-funds-home'],
    queryFn: fetchPublicFundsWithFallback,
    retry: false,
  });

  const { data: newsRes } = useQuery({
    queryKey: ['public-news-home'],
    queryFn: () => fetchPublicNewsWithFallback(4),
    retry: false,
  });

  const funds = fundsRes?.data ?? [];
  const news = newsRes?.data ?? [];

  const activeSeries = horizon === '6M' ? SERIES_6M : SERIES_12M;

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSendingContact(true);
    try {
      await apiRequest('/contact', {
        method: 'POST',
        skipAuth: true,
        body: JSON.stringify(contactForm),
      });
      toast('Inquiry logged successfully. Our advisory desk will respond shortly.', 'success');
      setContactForm({ name: '', email: '', topic: 'General Investment Inquiry', message: '' });
    } catch {
      toast('Please provide a valid name, email, and message (10+ characters) and try again.', 'error');
    } finally {
      setSendingContact(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      {/* Hero */}
      <section className="relative pt-12 pb-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full overflow-hidden">
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[300px] bg-[#E82127]/15 blur-[140px] pointer-events-none rounded-full" />

        <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-6 text-left">
            <h1 className="text-4xl sm:text-6xl font-black tracking-tight leading-[1.08]">
              Curated Clean-Energy <br />
              <span className="text-gradient-red">&amp; Mobility Funds.</span>
            </h1>

            <p className="text-zinc-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Allocate across USD, EUR, GBP, and NGN wallets into transparent fixed-income and thematic innovation mandates backed by an immutable PostgreSQL double-entry ledger.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/investments"
                className="px-7 py-3.5 rounded-full bg-[#E82127] text-white font-bold text-sm hover:bg-[#C4181D] shadow-xl shadow-[#E82127]/40 transition-all flex items-center gap-2"
              >
                Explore Curated Funds
                <ArrowUpRight size={18} />
              </Link>
              <Link
                href="/plans"
                className="px-6 py-3.5 rounded-full bg-zinc-900/90 border border-zinc-700 text-zinc-200 font-bold text-sm hover:bg-zinc-800 hover:text-white transition-all flex items-center gap-2"
              >
                Yield Simulator
                <ChevronRight size={17} />
              </Link>
              <Link
                href="/login"
                className="px-6 py-3.5 rounded-full bg-transparent border border-zinc-800 text-zinc-300 font-semibold text-sm hover:border-zinc-600 hover:text-white transition-all"
              >
                Investor Portal
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 max-w-lg text-xs">
              <div className="p-3 rounded-xl bg-[#121216]/90 border border-zinc-800">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">Target Return Span</div>
                <div className="font-black text-emerald-400 text-sm mt-0.5">{PLATFORM_KPIS.yieldRangeLabel}</div>
              </div>
              <div className="p-3 rounded-xl bg-[#121216]/90 border border-zinc-800">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">Minimum Entry</div>
                <div className="font-black text-white text-sm mt-0.5">{PLATFORM_KPIS.minEntryUsd} USD eq.</div>
              </div>
              <div className="p-3 rounded-xl bg-[#121216]/90 border border-zinc-800">
                <div className="text-[10px] text-zinc-400 uppercase font-bold">Platform Fee Range</div>
                <div className="font-black text-white text-sm mt-0.5">{PLATFORM_KPIS.feeRangeLabel}</div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative mt-6 lg:mt-0">
            <div className="relative rounded-2xl overflow-hidden border border-zinc-800 bg-gradient-to-b from-[#18181E] to-[#121216] shadow-2xl p-4">
              <div className="relative h-[320px] sm:h-[380px] w-full rounded-xl overflow-hidden bg-black/40">
                <Image
                  src="/images/elon_musk_hero.png"
                  alt="Tesla Innovation Mandate"
                  fill
                  className="object-cover object-top"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-transparent opacity-90" />
              </div>

              <div className="absolute bottom-6 left-6 right-6 p-4 rounded-xl bg-[#0A0A0C]/90 backdrop-blur-md border border-[#E82127]/30 space-y-2">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="font-bold text-[#E82127] uppercase tracking-wider">Curated Innovation Mandate</span>
                  <span className="text-emerald-400 font-bold">USD Primary · Multi-Currency</span>
                </div>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Structured around short-duration Treasury liquidity, contracted clean-energy Megapack PPAs, and autonomous mobility innovation.
                </p>
                <div className="flex items-center justify-between pt-1 border-t border-zinc-800 text-[10px] text-zinc-400">
                  <span>{PLATFORM_KPIS.currenciesLabel}</span>
                  <span>Tier 2 Cap: {PLATFORM_KPIS.tier2DailyCap}/day</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Architecture & Safeguard Highlights */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-12 space-y-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: 'Accounting Core', value: 'Double-Entry', sub: 'Deferred SQL DEBIT = CREDIT triggers', icon: Database },
            { label: 'Supported Wallets', value: '4 Currencies', sub: 'USD · EUR · GBP · NGN + Atomic FX Swap', icon: Globe },
            { label: 'Curated Mandates', value: `${funds.length || 5} Live Funds`, sub: 'Fixed & Variable Yield Tiers', icon: Layers },
            { label: 'Security Posture', value: '2FA + RBAC', sub: '24h Cooldowns & Dual-Admin >= $50k', icon: ShieldCheck },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div
                key={i}
                className="p-5 rounded-2xl bg-[#121216] border border-zinc-800/80 hover:border-[#E82127]/40 transition-all"
              >
                <div className="flex items-center gap-3 mb-3">
                  <div className="w-9 h-9 rounded-xl bg-[#E82127]/10 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    <Icon size={18} />
                  </div>
                  <span className="text-xs text-zinc-400 font-medium">{stat.label}</span>
                </div>
                <div className="text-xl sm:text-2xl font-black text-white tracking-tight mb-1">
                  {stat.value}
                </div>
                <div className="text-xs text-zinc-400">{stat.sub}</div>
              </div>
            );
          })}
        </div>

        {/* 4-Step Capital Lifecycle Strip */}
        <div className="p-5 rounded-2xl bg-[#121216] border border-zinc-800 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { step: '01', title: 'Tiered KYC Verification', detail: 'Tier 1 ($5k/d) & Tier 2 ($250k/d) limits', icon: FileCheck2 },
            { step: '02', title: 'Multi-Currency Funding', detail: 'Sandbox/Paystack deposit + 25–40 bps FX', icon: Repeat },
            { step: '03', title: 'Curated Fund Allocation', detail: 'Auto-reinvest, DCA & accepted terms lock', icon: TrendingUp },
            { step: '04', title: 'Dual-Approval Settlement', detail: 'Maker-checker sign-off >= $50k USD eq.', icon: Lock },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="flex items-start gap-3 p-3 rounded-xl bg-[#18181E]/70 border border-zinc-800/80">
                <div className="w-8 h-8 rounded-lg bg-[#E82127]/15 text-[#FF3B41] flex items-center justify-center shrink-0">
                  <Icon size={16} />
                </div>
                <div>
                  <div className="text-[10px] font-black text-[#E82127]">STEP {item.step}</div>
                  <div className="text-xs font-bold text-white">{item.title}</div>
                  <div className="text-[11px] text-zinc-400 mt-0.5">{item.detail}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Main Content Grid */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-16">
        <div className="grid lg:grid-cols-12 gap-8">
          {/* Left: Model Performance Chart + Limits Matrix + News */}
          <div className="lg:col-span-8 space-y-8">
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-bold text-lg text-white">Illustrative $10,000 Curated Mandate Curve</h2>
                  <p className="text-xs text-zinc-400">
                    Modeled compounding comparison across all 4 USD curated tiers ({horizon === '6M' ? '6-Month' : '12-Month'} View)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {(['6M', '12M'] as const).map((h) => (
                    <button
                      key={h}
                      type="button"
                      onClick={() => setHorizon(h)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold ${horizon === h
                        ? 'bg-[#E82127] text-white'
                        : 'bg-[#18181E] text-zinc-400 border border-zinc-800 hover:text-white'
                        }`}
                    >
                      {h}
                    </button>
                  ))}
                  <Link href="/plans" className="text-xs font-bold text-[#E82127] hover:underline ml-2">
                    Open Simulator →
                  </Link>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activeSeries}>
                    <defs>
                      <linearGradient id="homeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E82127" stopOpacity={0.35} />
                        <stop offset="95%" stopColor="#E82127" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis dataKey="period" stroke="#71717A" fontSize={11} />
                    <YAxis
                      domain={[10000, horizon === '6M' ? 10800 : 11650]}
                      stroke="#71717A"
                      fontSize={11}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#121216', border: '1px solid #27272A', borderRadius: 12, fontSize: 12 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="innovation"
                      name="AI & Robotics (14.50% p.a.)"
                      stroke="#E82127"
                      fill="url(#homeGrad)"
                      strokeWidth={2.5}
                    />
                    <Area
                      type="monotone"
                      dataKey="cleanEnergy"
                      name="Clean Energy (11.75% p.a.)"
                      stroke="#10B981"
                      fill="transparent"
                      strokeWidth={2}
                    />
                    <Area
                      type="monotone"
                      dataKey="mobility"
                      name="Mobility Fixed (8.50% p.a.)"
                      stroke="#F59E0B"
                      fill="transparent"
                      strokeWidth={1.8}
                    />
                    <Area
                      type="monotone"
                      dataKey="liquidity"
                      name="USD Liquidity (5.25% p.a.)"
                      stroke="#3B82F6"
                      fill="transparent"
                      strokeWidth={1.8}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Operational Tier Limits & Fee Transparency */}
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-bold text-base text-white">KYC Tiers, Settlement Limits &amp; Fee Transparency</h2>
                  <p className="text-xs text-zinc-400">
                    Enforced server-side prior to subscriptions, FX conversions, and withdrawals.
                  </p>
                </div>
                <Link href="/how-it-works" className="text-xs font-bold text-[#E82127] hover:underline">
                  Full Architecture →
                </Link>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {KYC_TIER_SPECS.map((t) => (
                  <div key={t.tier} className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-white">{t.tier}</span>
                    </div>
                    <div className="text-sm font-black text-emerald-400">{t.dailyWithdrawLimit}</div>
                    <p className="text-[11px] text-zinc-400 leading-relaxed">{t.requirement}</p>
                    <div className="pt-1 border-t border-zinc-800/80 text-[10px] text-zinc-300">
                      {t.fundAccess}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Latest News & Research */}
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-bold text-base text-white flex items-center gap-2">
                  <Clock size={16} className="text-[#E82127]" />
                  Platform Briefings &amp; Research
                </h2>
                <Link href="/news" className="text-xs font-semibold text-[#E82127] hover:underline">
                  View All Briefings →
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                {news.map((item) => (
                  <Link
                    key={item.id}
                    href={`/news/${item.slug}`}
                    className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 hover:border-[#E82127]/40 transition-all flex items-start gap-3 group"
                  >
                    <div className="relative w-16 h-16 rounded-lg overflow-hidden shrink-0 bg-black border border-zinc-800">
                      <Image
                        src={item.imageKey || '/images/model_s.png'}
                        alt={item.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 text-[10px]">
                        <span className="font-bold text-[#E82127] uppercase">{item.category}</span>
                        <span className="text-zinc-500">· {item.readTime}</span>
                      </div>
                      <h3 className="font-semibold text-xs text-white line-clamp-2 group-hover:text-[#FF3B41]">
                        {item.title}
                      </h3>
                      <p className="text-[11px] text-zinc-400 line-clamp-2">{item.excerpt}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Curated Funds & Safeguards */}
          <div className="lg:col-span-4 space-y-6">
            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-extrabold text-lg text-white flex items-center gap-2">
                  <BarChart3 size={18} className="text-[#E82127]" />
                  Curated Funds
                </h2>
                <span className="text-[11px] font-semibold text-zinc-400">
                  {funds.length} Active
                </span>
              </div>

              <div className="space-y-3">
                {funds.map((fund) => (
                  <Link
                    key={fund.id}
                    href={`/investments/${fund.slug}`}
                    className="block p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 hover:border-[#E82127]/40 transition-all space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white truncate">{fund.name}</span>
                      <StatusBadge status={fund.riskLevel} />
                    </div>
                    <div className="text-[11px] text-zinc-400 flex items-center justify-between">
                      <span>{fund.category} · {fund.currency}</span>
                      <span>{fund.returnType} · {fund.returnFrequency}</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-300 pt-1 border-t border-zinc-800/70">
                      <span>
                        Min {formatMinorUnits(fund.minAmount, fund.currency)} · {fund.durationDays}d
                      </span>
                      <span className="font-extrabold text-emerald-400">
                        {fund.returnRate}% p.a.
                      </span>
                    </div>
                  </Link>
                ))}
              </div>

              <Link
                href="/investments"
                className="w-full py-3 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] flex items-center justify-center gap-2"
              >
                Compare All {funds.length} Mandates <TrendingUp size={15} />
              </Link>
            </div>

            <div className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3">
              <h3 className="font-extrabold text-sm text-white">Institutional Safeguards</h3>
              {[
                'Immutable PostgreSQL double-entry ledger triggers',
                'AES-256-GCM encrypted TOTP 2FA secrets',
                '24h withdrawal cooldown after security resets',
                'Dual-admin maker-checker approval >= $50,000',
                'HMAC-signed 15-min expiring private KYC links',
              ].map((pt, idx) => (
                <div key={idx} className="flex items-start gap-2 text-xs text-zinc-300">
                  <CheckCircle2 size={15} className="text-[#E82127] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </div>
              ))}
            </div>

            <div className="p-5 rounded-2xl bg-gradient-to-br from-[#18181E] to-[#121216] border border-zinc-800 space-y-3 text-xs">
              <div className="text-[10px] font-black text-[#E82127] uppercase tracking-wider">
                Investor Portal Access
              </div>
              <p className="text-zinc-400 text-[11px] leading-relaxed">
                Sign in to manage USD, EUR, GBP, and NGN wallets, submit KYC documents, and track active curated mandates in real time.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
                <Link
                  href="/login"
                  className="block w-full text-center py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 font-bold text-white hover:bg-zinc-800"
                >
                  Go to Login →
                </Link>
                <Link
                  href="/register"
                  className="block w-full text-center py-2.5 rounded-xl bg-[#E82127] font-bold text-white hover:bg-[#C4181D]"
                >
                  Create Account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Starter & Reward Plans Section */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-16">
        <StarterRewardPlans />
      </section>

      {/* Contact Section */}
      <section className="px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full mb-20" id="contact">
        <div className="p-8 sm:p-10 rounded-3xl bg-[#121216] border border-zinc-800 grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-6 space-y-3">
            <h2 className="text-2xl sm:text-3xl font-black text-white">
              Have Questions About Our Curated Mandates?
            </h2>
            <p className="text-zinc-400 text-xs leading-relaxed">
              Submit an inquiry directly to our Investor Relations desk for assistance with multi-currency wallets, fund schedules, or institutional onboarding.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-2 text-[11px]">
              <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                <div className="text-zinc-400">Desk Response Target</div>
                <div className="font-bold text-white mt-0.5">&lt; 4 Hours</div>
              </div>
              <div className="p-3 rounded-xl bg-[#18181E] border border-zinc-800">
                <div className="text-zinc-400">Settlement Coverage</div>
                <div className="font-bold text-white mt-0.5">USD · EUR · GBP · NGN</div>
              </div>
            </div>
          </div>
          <div className="lg:col-span-6">
            <form onSubmit={handleContactSubmit} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  type="text"
                  placeholder="Full Name"
                  value={contactForm.name}
                  onChange={(e) => setContactForm((p) => ({ ...p, name: e.target.value }))}
                  className="bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3.5 py-2.5 focus:outline-none focus:border-[#E82127]"
                />
                <input
                  required
                  type="email"
                  placeholder="Email Address"
                  value={contactForm.email}
                  onChange={(e) => setContactForm((p) => ({ ...p, email: e.target.value }))}
                  className="bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3.5 py-2.5 focus:outline-none focus:border-[#E82127]"
                />
              </div>
              <select
                value={contactForm.topic}
                onChange={(e) => setContactForm((p) => ({ ...p, topic: e.target.value }))}
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3.5 py-2.5 focus:outline-none focus:border-[#E82127]"
              >
                <option>General Investment Inquiry</option>
                <option>Curated Fund Allocation Strategy</option>
                <option>KYC Verification &amp; Withdrawal Limits</option>
                <option>Multi-Currency &amp; FX Settlement</option>
              </select>
              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="How can our advisory desk assist? (minimum 10 characters)"
                value={contactForm.message}
                onChange={(e) => setContactForm((p) => ({ ...p, message: e.target.value }))}
                className="w-full bg-[#18181E] border border-zinc-800 rounded-xl text-xs text-white px-3.5 py-2.5 focus:outline-none focus:border-[#E82127]"
              />
              <button
                type="submit"
                disabled={sendingContact}
                className="w-full py-3 rounded-xl bg-[#E82127] text-white font-bold text-xs hover:bg-[#C4181D] disabled:opacity-60"
              >
                {sendingContact ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
}
