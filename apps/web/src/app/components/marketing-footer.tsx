import Link from 'next/link';
import { TeslaBrandLogo } from './tesla-brand-logo';

export function MarketingFooter() {
  return (
    <footer className="mt-auto border-t border-zinc-800/80 bg-[#0A0A0C] text-xs text-zinc-400 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <TeslaBrandLogo size="sm" />
            <p className="text-xs text-zinc-400 leading-relaxed max-w-md">
              Multi-currency curated wealth platform featuring an immutable PostgreSQL double-entry ledger, USD/EUR/GBP/NGN FX clearing, tiered KYC limits, and maker-checker withdrawal governance.
            </p>
            <div className="flex flex-wrap gap-2 pt-1 text-[10px] font-bold text-zinc-300">
              <span className="px-2.5 py-1 rounded-md bg-[#121216] border border-zinc-800">USD Primary</span>
              <span className="px-2.5 py-1 rounded-md bg-[#121216] border border-zinc-800">EUR · GBP · NGN</span>
              <span className="px-2.5 py-1 rounded-md bg-[#121216] border border-zinc-800">Double-Entry SQL</span>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold text-white uppercase tracking-wider">Mandates</div>
            <div className="flex flex-col space-y-2">
              <Link href="/investments" className="hover:text-white transition-colors">Curated Funds</Link>
              <Link href="/markets" className="hover:text-white transition-colors">Markets &amp; FX Desk</Link>
              <Link href="/plans" className="hover:text-white transition-colors">Yield &amp; DCA Simulator</Link>
              <Link href="/login" className="hover:text-white transition-colors">Investor Portal</Link>
            </div>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <div className="text-[11px] font-extrabold text-white uppercase tracking-wider">Platform</div>
            <div className="flex flex-col space-y-2">
              <Link href="/about" className="hover:text-white transition-colors">About Platform</Link>
              <Link href="/how-it-works" className="hover:text-white transition-colors">How It Works</Link>
              <Link href="/news" className="hover:text-white transition-colors">Research Briefings</Link>
              <Link href="/faq" className="hover:text-white transition-colors">FAQ</Link>
              <Link href="/contact" className="hover:text-white transition-colors">Contact Desk</Link>
            </div>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <div className="text-[11px] font-extrabold text-white uppercase tracking-wider">Compliance &amp; Legal</div>
            <div className="flex flex-col space-y-2">
              <Link href="/legal/terms" className="hover:text-white transition-colors">Terms of Use</Link>
              <Link href="/legal/privacy" className="hover:text-white transition-colors">Privacy Policy</Link>
              <Link href="/legal/risk-disclosure" className="hover:text-white transition-colors">Risk Disclosure</Link>
              <Link href="/legal/aml" className="hover:text-white transition-colors">AML &amp; KYC Policy</Link>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-zinc-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-[11px] text-zinc-500">
          <span>© 2026 Tesla Invest (Portfolio Demonstration Platform).</span>
          <span>support@teslainvest.portfolio.local · +1 (800) 555-0194</span>
        </div>

        <div className="text-[11px] text-zinc-500 leading-relaxed">
          <strong>Portfolio Demonstration Notice:</strong> Tesla Invest is a full-stack fintech portfolio demonstration featuring an immutable PostgreSQL double-entry ledger, multi-currency wallets (USD/EUR/GBP/NGN), KYC workflows, and simulated curated fund allocations. Figures and target yields are illustrative and do not constitute investment advice or an offer of securities.
        </div>
      </div>
    </footer>
  );
}
