import Link from 'next/link';
import type { Metadata } from 'next';
import {
  ShieldCheck,
  Wallet,
  TrendingUp,
  CheckCircle2,
  ArrowRight,
  Database,
  Lock,
  BellRing,
  FileText,
} from 'lucide-react';
import { MarketingNavbar } from '../components/marketing-navbar';
import { MarketingFooter } from '../components/marketing-footer';
import { PageHero } from '../../components/marketing-ui';
import { KYC_TIER_SPECS, LEDGER_FLOW_STAGES } from '../../lib/marketing-data';
import { buildPageMetadata } from '../../lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'How It Works',
  description:
    'Understand Tesla Invest KYC verification tiers, multi-currency wallet funding, curated fund subscription terms, and immutable PostgreSQL double-entry ledger governance.',
  path: '/how-it-works',
});

const STEPS = [
  {
    step: '01',
    title: 'Register, Secure 2FA & Verify Tiered KYC',
    badge: 'Tier 1: $5k/d · Tier 2: $250k/d',
    desc: 'Verify your email token, set up AES-256-GCM encrypted TOTP Two-Factor Authentication, complete Investor Suitability profiling, and submit ID documents stored behind 15-minute HMAC-signed private links.',
    icon: ShieldCheck,
  },
  {
    step: '02',
    title: 'Fund Multi-Currency Wallets & Swap FX',
    badge: 'USD · EUR · GBP · NGN · 25–40 bps',
    desc: 'Deposit via Sandbox settlement or HMAC-SHA512 verified webhooks. Swap seamlessly between USD, EUR, GBP, and NGN using atomic double-entry FX clearing accounts with integer minor-unit math.',
    icon: Wallet,
  },
  {
    step: '03',
    title: 'Allocate to Curated Funds & Automate DCA',
    badge: '5.25% – 14.50% Target p.a.',
    desc: 'Subscribe to fixed-income, Treasury liquidity, clean-energy, or AI innovation mandates with captured Offering Terms version, optional Auto-Reinvest at maturity, and scheduled Recurring DCA plans.',
    icon: TrendingUp,
  },
  {
    step: '04',
    title: 'Track Payouts, Export Statements & Withdraw',
    badge: 'Maker-Checker >= $50k · 24h Hold',
    desc: 'Receive automated daily/periodic yield distributions with live SSE notifications, download PDFKit statements or CSV ledgers, and submit withdrawals gated by KYC daily caps and dual-admin approval.',
    icon: CheckCircle2,
  },
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 space-y-12 w-full">
        <PageHero
          title="How Tesla Invest Works"
          subtitle="Every USD cent, EUR cent, GBP penny, and NGN kobo flows through an immutable double-entry PostgreSQL ledger enforced by Serializable locking and deferred balance constraint triggers."
        />

        {/* 4 Onboarding & Allocation Steps */}
        <div className="grid md:grid-cols-2 gap-6">
          {STEPS.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.step}
                className="p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-3 hover:border-[#E82127]/40 transition-all"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-black text-[#FF3B41] tracking-wider uppercase">
                    STEP {s.step} · {s.badge}
                  </span>
                  <Icon size={20} className="text-[#E82127]" />
                </div>
                <h2 className="text-xl font-extrabold text-white">{s.title}</h2>
                <p className="text-xs text-zinc-400 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>

        {/* Double-Entry Ledger Flow Table */}
        <div className="p-6 sm:p-8 rounded-3xl bg-[#121216] border border-zinc-800 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-black text-white flex items-center gap-2">
                <Database size={18} className="text-[#E82127]" />
                Double-Entry Ledger Journal Blueprint
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Balances are never overwritten directly; every mutation creates balanced DEBIT and CREDIT postings committed atomically.
              </p>
            </div>
            <span className="text-[11px] font-mono text-emerald-400 font-bold">
              SUM(DEBIT) = SUM(CREDIT)
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[760px]">
              <thead>
                <tr className="border-b border-zinc-800 text-zinc-400 uppercase text-[10px]">
                  <th className="pb-3">Lifecycle Stage</th>
                  <th className="pb-3">Ledger Type</th>
                  <th className="pb-3">DEBIT Account(s)</th>
                  <th className="pb-3">CREDIT Account(s)</th>
                  <th className="pb-3">Control Trigger</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/60">
                {LEDGER_FLOW_STAGES.map((row) => (
                  <tr key={row.event} className="hover:bg-[#18181E]">
                    <td className="py-3.5 font-bold text-white">{row.event}</td>
                    <td className="py-3.5 font-mono text-[11px] text-[#FF3B41]">{row.reference}</td>
                    <td className="py-3.5 font-mono text-[11px] text-zinc-300">{row.debitAccount}</td>
                    <td className="py-3.5 font-mono text-[11px] text-emerald-400">{row.creditAccount}</td>
                    <td className="py-3.5 text-zinc-400">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* KYC Tiers & Security Mechanics */}
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
            <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Lock size={17} className="text-[#E82127]" />
              KYC Tiered Daily Withdrawal Limits
            </h2>
            <div className="space-y-3">
              {KYC_TIER_SPECS.map((tier) => (
                <div
                  key={tier.tier}
                  className="p-4 rounded-xl bg-[#18181E] border border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-xs font-extrabold text-white">{tier.tier}</div>
                    <div className="text-[11px] text-zinc-400">{tier.requirement}</div>
                    <div className="text-[11px] text-zinc-300">{tier.fundAccess}</div>
                  </div>
                  <div className="text-left sm:text-right shrink-0">
                    <div className="text-sm font-black text-emerald-400">{tier.dailyWithdrawLimit}</div>
                    <div className="text-[10px] text-zinc-500">Rolling 24h Window</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 p-6 rounded-2xl bg-[#121216] border border-zinc-800 space-y-4">
            <h2 className="text-lg font-extrabold text-white">Automated Platform Operations</h2>
            <div className="space-y-3 text-xs">
              <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-start gap-3">
                <BellRing size={16} className="text-[#E82127] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">Real-Time SSE Event Stream</div>
                  <p className="text-zinc-400 mt-0.5">
                    Deposits, KYC decisions, payout postings, and withdrawal status changes stream live to connected investor sessions.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-start gap-3">
                <FileText size={16} className="text-[#E82127] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">PDFKit Statements &amp; CSV Ledger Exports</div>
                  <p className="text-zinc-400 mt-0.5">
                    Generate monthly account statements or export raw audit-ready ledger CSVs directly from the Investor Portal.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[#18181E] border border-zinc-800 flex items-start gap-3">
                <ShieldCheck size={16} className="text-[#E82127] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white">Circuit Breakers &amp; 24h Security Freeze</div>
                  <p className="text-zinc-400 mt-0.5">
                    Administrators can toggle `PAUSE_DEPOSITS`, `PAUSE_WITHDRAWALS`, or `MAINTENANCE_MODE` cleanly without downtime.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            href="/investments"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-[#E82127] text-white text-xs font-extrabold hover:bg-[#C4181D]"
          >
            Browse Curated Funds <ArrowRight size={16} />
          </Link>
          <Link
            href="/plans"
            className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-zinc-900 border border-zinc-700 text-zinc-200 text-xs font-bold hover:bg-zinc-800"
          >
            Simulate Returns
          </Link>
        </div>
      </main>

      <MarketingFooter />
    </div>
  );
}
