import Link from 'next/link';
import type { Metadata } from 'next';
import { ArrowLeft, FileCheck2 } from 'lucide-react';
import { MarketingNavbar } from '../../components/marketing-navbar';
import { MarketingFooter } from '../../components/marketing-footer';
import { buildPageMetadata } from '../../../lib/seo';

const LEGAL_DOCS: Record<
  string,
  { title: string; updated: string; version: string; sections: Array<{ h: string; p: string }> }
> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    version: 'v2.1',
    sections: [
      {
        h: '1. Scope & Data Collected',
        p: 'Tesla Invest stores account credentials (bcrypt-hashed passwords with per-user salts), optional profile and suitability records, next-of-kin beneficiary metadata, encrypted TOTP 2FA secrets (AES-256-GCM), uploaded KYC verification documents, and immutable double-entry financial ledger records.',
      },
      {
        h: '2. Document Storage & Expiring Access Controls',
        p: 'Identity verification documents are stored in private non-public storage outside Next.js web roots and validated using server-side file magic-byte inspection. Documents are served exclusively via HMAC-SHA256 signed links expiring after 15 minutes.',
      },
      {
        h: '3. Audit Logging & Retention',
        p: 'Security-sensitive events including sign-ins, 2FA toggles, password resets, KYC reviews, withdrawal approvals, and circuit-breaker changes are permanently recorded inside audit_logs with actor ID, request context, and timestamp.',
      },
      {
        h: '4. Session & Cookie Security',
        p: 'Refresh tokens are delivered in HttpOnly cookies with rotation and token-reuse revocation checks. Short-lived access tokens remain in memory to minimize cross-site scripting exposure.',
      },
    ],
  },
  terms: {
    title: 'Terms of Use',
    updated: 'December 2026',
    version: 'v2.1',
    sections: [
      {
        h: '1. Portfolio Demonstration Scope',
        p: 'Tesla Invest is a technical portfolio showcase demonstrating institutional wealth platform architecture, multi-currency accounting, and curated mandate lifecycle workflows. It does not offer regulated financial securities, brokerage custody, or personalized investment advice.',
      },
      {
        h: '2. Fund Subscriptions & Captured Terms Version',
        p: 'Each curated fund discloses its settlement currency (USD or EUR), lockup duration, target yield type (FIXED or VARIABLE), fee rate, early exit policy, and offering terms version. Your acceptance timestamp and term version are locked at subscription.',
      },
      {
        h: '3. Early Redemption & Maturity Rollover',
        p: 'Only funds explicitly marked eligible allow early redemption prior to maturity, subject to the disclosed early-exit basis-point fee (1.00% on USD Liquidity Reserve; 2.00% on Tesla Mobility Fixed Income). Enabling Auto-Reinvest automatically rolls matured capital and net yield into a new subscription cycle.',
      },
      {
        h: '4. Platform Circuit Breakers',
        p: 'Administrators retain emergency operational controls (`MAINTENANCE_MODE`, `PAUSE_DEPOSITS`, `PAUSE_WITHDRAWALS`) to halt capital flows cleanly during maintenance or anomalous activity.',
      },
    ],
  },
  'risk-disclosure': {
    title: 'Risk Disclosure Statement',
    updated: 'December 2026',
    version: 'v2.1',
    sections: [
      {
        h: '1. Capital Risk & Illustrative Yields',
        p: 'Target returns shown across curated funds (5.25% to 14.50% p.a.) are illustrative benchmarks simulated for this demonstration environment and are never guaranteed. Past modeled performance does not guarantee future returns.',
      },
      {
        h: '2. Fixed vs. Variable Mandate Dispersion',
        p: 'Variable-return thematic sleeves (such as Clean Energy Grid Growth and Autonomous & AI Innovation) carry higher simulated variance and capital lockup risk. Conservative suitability profiles require explicit risk-mismatch acknowledgment before subscribing to High-risk mandates.',
      },
      {
        h: '3. Foreign Exchange & Spread Risk',
        p: 'Converting between USD, EUR, GBP, and NGN wallets via the FX Desk incurs configured spread adjustments (typically 25–40 bps). Investors holding cash in non-fund currencies bear cross-currency rate exposure prior to settlement.',
      },
      {
        h: '4. Liquidity Lockup & Early Exit Charges',
        p: 'Medium and long-term funds (120 to 365 days) cannot be redeemed prior to maturity. Funds permitting early exit apply disclosed exit fees directly to redeemed principal.',
      },
    ],
  },
  aml: {
    title: 'AML & KYC Compliance Policy',
    updated: 'December 2026',
    version: 'v2.1',
    sections: [
      {
        h: '1. Tiered Identity Verification',
        p: 'All investors must complete KYC verification before subscribing to funds or requesting withdrawals. Tier 1 Approved accounts are capped at $5,000 USD equivalent per rolling 24-hour withdrawal window; Tier 2 Enhanced accounts support up to $250,000 USD equivalent per day.',
      },
      {
        h: '2. Security Change Cooldown Policy',
        p: 'To mitigate credential compromise, resetting a password, changing a password, or disabling TOTP 2FA automatically places a 24-hour `withdrawalHoldUntil` cooldown on all outbound transfers.',
      },
      {
        h: '3. Dual-Admin Maker-Checker Approvals',
        p: 'Withdrawal requests equal to or exceeding $50,000 USD equivalent cannot be released by a single operator; two distinct administrators must independently verify and approve the transaction.',
      },
      {
        h: '4. Immutable Double-Entry Auditability',
        p: 'PostgreSQL Serializable isolation and deferred trigger constraints reject any manual tampering with posted ledger entries and guarantee every USD, EUR, GBP, and NGN flow reconciles to zero variance.',
      },
    ],
  },
};

const POLICY_TABS = [
  { slug: 'terms', label: 'Terms of Use' },
  { slug: 'privacy', label: 'Privacy Policy' },
  { slug: 'risk-disclosure', label: 'Risk Disclosure' },
  { slug: 'aml', label: 'AML & KYC Policy' },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug] || LEGAL_DOCS['terms'];
  return buildPageMetadata({
    title: doc.title,
    description: `${doc.title} (${doc.version}) — Tesla Invest platform compliance, ledger governance, and investor disclosures.`,
    path: `/legal/${LEGAL_DOCS[slug] ? slug : 'terms'}`,
  });
}

export default async function LegalPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug] || LEGAL_DOCS['terms'];

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-white flex flex-col font-sans">
      <MarketingNavbar />
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 flex-1 w-full space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center gap-2 text-xs text-zinc-400 hover:text-white">
            <ArrowLeft size={14} /> Back to Home
          </Link>
          <div className="flex flex-wrap gap-2">
            {POLICY_TABS.map((t) => (
              <Link
                key={t.slug}
                href={`/legal/${t.slug}`}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all ${
                  (LEGAL_DOCS[slug] ? slug : 'terms') === t.slug
                    ? 'bg-[#E82127] text-white'
                    : 'bg-[#121216] border border-zinc-800 text-zinc-400 hover:text-white'
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>
        </div>

        <div className="p-8 sm:p-10 rounded-3xl bg-[#121216] border border-zinc-800 space-y-6">
          <div className="border-b border-zinc-800 pb-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#FF3B41] uppercase tracking-wider mb-1">
                <FileCheck2 size={14} /> Compliance &amp; Disclosure Framework
              </div>
              <h1 className="text-3xl font-black text-white">{doc.title}</h1>
            </div>
            <div className="text-left sm:text-right text-xs text-zinc-400">
              <div className="font-bold text-white">Policy {doc.version}</div>
              <div>Last Updated: {doc.updated}</div>
            </div>
          </div>

          <div className="space-y-6">
            {doc.sections.map((s, idx) => (
              <div key={idx} className="space-y-2">
                <h2 className="text-sm sm:text-base font-extrabold text-white">{s.h}</h2>
                <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">{s.p}</p>
              </div>
            ))}
          </div>
        </div>
      </main>
      <MarketingFooter />
    </div>
  );
}
