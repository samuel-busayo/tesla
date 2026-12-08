'use client';

import Link from 'next/link';
import Image from 'next/image';
import {
  ArrowRight,
  Cpu,
  Database,
  Factory,
  Globe,
  Layers,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { PageHero } from '../../components/marketing-ui';
import { PLATFORM_KPIS } from '../../lib/marketing-data';

const MANDATE_VERTICALS = [
  {
    name: 'Utility Megapack & Clean Grid BESS',
    region: 'North America & EMEA Corridors',
    allocation: '180-Day & 120-Day Clean Energy Sleeves',
    summary:
      'Models utility-scale battery storage deployments, peak frequency contracts, and commercial solar renewable PPAs.',
  },
  {
    name: 'Supercharger & EV Fleet Infrastructure',
    region: 'US Interstate & Metro Charging Hubs',
    allocation: '90-Day Mobility Fixed-Income Mandate',
    summary:
      'Structured short-term fixed-income participation aligned to high-utilization fast-charging and commercial fleet receivables.',
  },
  {
    name: 'Autonomous Mobility & AI Compute',
    region: 'Austin & Bay Area R&D Theme',
    allocation: '365-Day High-Conviction Innovation Fund',
    summary:
      'Long-horizon thematic exposure modeling inference compute expansion and industrial robotics manufacturing automation.',
  },
  {
    name: 'USD Treasury & Multi-Currency Reserve',
    region: 'USD · EUR · GBP · NGN Ledger Core',
    allocation: '30-Day Money Market & Instant FX Desk',
    summary:
      'Short-duration US Treasury bills and prime liquidity reserves providing instant settlement stability across four currencies.',
  },
];

const GOVERNANCE_DESKS = [
  {
    name: 'Mandate Structuring Desk',
    role: 'Curated Fund & Fixed-Income Committee',
    desc: 'Defines term duration, offering terms versioning, fee transparency, and early-redemption liquidity windows for each curated fund.',
    img: '/images/model_s.png',
  },
  {
    name: 'Compliance & Maker-Checker Desk',
    role: 'Tiered KYC, AML & Dual-Approval Controls',
    desc: 'Enforces Tier 1 ($5k/day) and Tier 2 ($250k/day) limits alongside dual-admin approval for withdrawals at or above $50,000 USD.',
    img: '/images/cybertruck.png',
  },
  {
    name: 'Quantitative Ledger Engineering',
    role: 'Immutable PostgreSQL Accounting Architecture',
    desc: 'Guarantees zero-drift integer minor-unit math via Serializable isolation, deferred DEBIT = CREDIT triggers, and daily reconciliation.',
    img: '/images/roadster.png',
  },
];

export default function TeslaAboutPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans selection:bg-[#E82127]/30 selection:text-white">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-14 w-full">
        <PageHero
          title="Institutional Wealth Architecture for Clean Energy & Mobility"
          subtitle="Tesla Invest combines curated fixed-income, utility storage, and autonomous innovation mandates across USD, EUR, GBP, and NGN wallets with an immutable double-entry ledger."
        />

        {/* Platform Telemetry KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: 'Settlement Currencies', value: '4 Wallets', sub: PLATFORM_KPIS.currenciesLabel, icon: Globe },
            { label: 'Curated Product Mix', value: '5 Mandates', sub: `${PLATFORM_KPIS.yieldRangeLabel} target span`, icon: Layers },
            { label: 'Ledger Integrity', value: 'Zero Drift', sub: 'Deferred SQL DEBIT = CREDIT triggers', icon: Database },
            { label: 'Dual-Control Guardrail', value: PLATFORM_KPIS.dualApprovalThreshold, sub: `${PLATFORM_KPIS.securityCooldownHours}h cooldown + Maker-Checker`, icon: Lock },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="p-5 rounded-2xl bg-[#121216] border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs text-zinc-400">
                  <span>{k.label}</span>
                  <Icon size={16} className="text-[#E82127]" />
                </div>
                <div className="text-2xl font-black text-white">{k.value}</div>
                <div className="text-[11px] text-zinc-400">{k.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Clean Energy & Autonomous Thesis Feature */}
        <div className="p-8 sm:p-10 rounded-3xl bg-[#121216] border border-zinc-800 shadow-2xl">
          <div className="grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 relative h-72 sm:h-96 w-full rounded-2xl overflow-hidden border border-zinc-800">
              <Image
                src="/images/elon_musk_hero.png"
                alt="Tesla Invest Clean Energy Thesis"
                fill
                className="object-cover object-top"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0C] via-transparent to-transparent opacity-85" />
            </div>

            <div className="lg:col-span-7 space-y-5">
              <span className="text-xs font-bold text-[#E82127] uppercase tracking-widest">
                Portfolio Demonstration Scope &amp; Thesis
              </span>
              <h2 className="text-3xl sm:text-4xl font-black text-white leading-tight">
                Curated Thematic Mandates Instead of Speculative Noise
              </h2>
              <p className="text-zinc-400 text-sm leading-relaxed">
                Inspired by the global transition toward utility-scale battery storage, electrified transport corridors, and autonomous AI systems, this platform models curated fixed-income and variable thematic funds anchored by USD Treasury liquidity.
              </p>
              <p className="text-zinc-400 text-sm leading-relaxed">
                All fund terms, yields, KYC workflows, payment webhooks, and dual-approval queues execute inside a real NestJS + PostgreSQL backend designed strictly for technical portfolio demonstration—not live brokerage custody.
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800">
                  <div className="text-lg font-black text-white">BigInt</div>
                  <div className="text-[11px] text-zinc-400">Integer Minor-Unit Precision</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800">
                  <div className="text-lg font-black text-emerald-400">Serializable</div>
                  <div className="text-[11px] text-zinc-400">ACID Ledger Transactions</div>
                </div>
                <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800">
                  <div className="text-lg font-black text-white">AES-256-GCM</div>
                  <div className="text-[11px] text-zinc-400">Encrypted 2FA &amp; Signed KYC</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Mandate Verticals Grid */}
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-[#E82127] uppercase tracking-widest">
              Thematic Infrastructure Sleeves
            </span>
            <h2 className="text-3xl font-black text-white mt-1">Core Allocation Verticals</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {MANDATE_VERTICALS.map((v) => (
              <div
                key={v.name}
                className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3 hover:border-[#E82127]/40 transition-all"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#E82127]/10 border border-[#E82127]/30 flex items-center justify-center text-[#E82127]">
                    <Factory size={20} />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-base text-white">{v.name}</h3>
                    <p className="text-xs text-zinc-400">{v.region}</p>
                  </div>
                </div>
                <div className="text-[11px] font-bold text-emerald-400">{v.allocation}</div>
                <p className="text-xs text-zinc-300 leading-relaxed">{v.summary}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Governance & Operational Desks */}
        <div className="space-y-6">
          <div>
            <span className="text-xs font-bold text-[#E82127] uppercase tracking-widest">
              Operational Governance Framework
            </span>
            <h2 className="text-3xl font-black text-white mt-1">Platform Desks &amp; Control Architecture</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {GOVERNANCE_DESKS.map((desk) => (
              <div
                key={desk.name}
                className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4 hover:border-zinc-700 transition-all"
              >
                <div className="relative h-44 w-full rounded-xl overflow-hidden bg-black/60 border border-zinc-800">
                  <Image src={desk.img} alt={desk.name} fill className="object-cover object-center" />
                </div>
                <div>
                  <h3 className="font-extrabold text-lg text-white">{desk.name}</h3>
                  <div className="text-xs font-semibold text-[#E82127] mb-2">{desk.role}</div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{desk.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Engineering Stack Banner */}
        <div className="p-8 rounded-3xl bg-[#121216] border border-zinc-800 space-y-5">
          <div className="flex items-center gap-2 text-xs font-bold text-[#E82127] uppercase tracking-wider">
            <Cpu size={16} />
            Technical Stack Under The Hood
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              { title: 'Frontend Showcase & Portal', detail: 'Next.js 16 (Turbopack), React Query, Tailwind CSS 4, Recharts telemetry' },
              { title: 'Backend Core & Cron', detail: 'NestJS, class-validator, Swagger OpenAPI, scheduled DCA & maturity jobs' },
              { title: 'Immutable Accounting', detail: 'Prisma 7 + PostgreSQL 16 SERIALIZABLE ledger & deferred balance triggers' },
              { title: 'Security & Reporting', detail: 'JWT w/ JTI rotation, TOTP 2FA, PDFKit statements, CSV export, SSE alerts' },
            ].map((s) => (
              <div key={s.title} className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 space-y-1.5">
                <div className="font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400" />
                  {s.title}
                </div>
                <p className="text-zinc-400 leading-relaxed">{s.detail}</p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA */}
        <div className="p-8 sm:p-12 rounded-3xl bg-gradient-to-r from-[#18181E] via-[#121216] to-[#18181E] border border-zinc-800 text-center space-y-5">
          <h2 className="text-3xl sm:text-4xl font-black text-white">Explore Curated Innovation Mandates</h2>
          <p className="text-zinc-400 text-sm max-w-2xl mx-auto">
            Compare live mandate specifications, run DCA compounding scenarios, or sign in to inspect the investor and admin ledgers.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/investments"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E82127] text-white font-extrabold text-xs hover:bg-[#C4181D] shadow-xl shadow-[#E82127]/30 transition-all"
            >
              Browse Curated Funds <ArrowRight size={16} />
            </Link>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 font-bold text-xs hover:bg-zinc-800"
            >
              Read Ledger Architecture
            </Link>
          </div>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
