export interface FundAllocationSlice {
  label: string;
  pct: number;
  color: string;
}

export interface FundHistoricalPoint {
  month: string;
  fundIndex: number;
  benchmarkIndex: number;
}

export interface PublicFund {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string;
  currency: string;
  minAmount: number;
  maxAmount: number | null;
  durationDays: number;
  returnRate: number;
  returnType: string;
  returnFrequency: string;
  riskLevel: string;
  feeRate: number;
  allowEarlyExit: boolean;
  earlyExitPenaltyBps?: number;
  totalSlots: number | null;
  usedSlots: number;
  activeTerm?: { id: string; title: string; content: string; version: number } | null;
}

export interface FundEnrichment {
  strategyCode: string;
  subtitle: string;
  benchmarkName: string;
  suitabilityTier: 'CONSERVATIVE' | 'MODERATE' | 'AGGRESSIVE';
  targetPoolLabel: string;
  liquidityTerms: string;
  custodyStructure: string;
  modeledVolatility: string;
  imageKey: string;
  highlights: string[];
  allocationMix: FundAllocationSlice[];
  historicalSeries: FundHistoricalPoint[];
  fallbackTerm: { title: string; content: string; version: number };
}

export type EnrichedFund = PublicFund & FundEnrichment & { isFallback?: boolean };

export interface FxRateItem {
  id: string;
  baseCurrency: string;
  quoteCurrency: string;
  rate: number;
  spreadBps: number;
  deskNote?: string;
}

export interface ShowcaseNewsArticle {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  imageKey: string;
  publishedAt: string;
  author: string;
  readTime: string;
  keyTakeaways: string[];
  relatedFundSlug: string;
  isFallback?: boolean;
}

export const PLATFORM_KPIS = {
  currenciesLabel: 'USD · EUR · GBP · NGN',
  currencyCount: 4,
  yieldRangeLabel: '5.25% – 14.50%',
  minEntryUsd: '$50',
  tier1DailyCap: '$5,000',
  tier2DailyCap: '$250,000',
  dualApprovalThreshold: '$50,000',
  securityCooldownHours: 24,
  feeRangeLabel: '0.25% – 1.25%',
};

export const FUND_ENRICHMENTS: Record<string, FundEnrichment> = {
  'usd-treasury-liquidity-fund': {
    strategyCode: 'TI-USD-MM01',
    subtitle: 'Ultra-short US Treasury bills & EV supply-chain liquidity buffer',
    benchmarkName: 'ICE BofA 0–3M US Treasury Index',
    suitabilityTier: 'CONSERVATIVE',
    targetPoolLabel: '$15.0M Simulated Mandate Cap',
    liquidityTerms: '30-day cycle · Early exit permitted with 1.00% fee',
    custodyStructure: 'Segregated USD double-entry pool (`INVESTMENT_POOL_USD`)',
    modeledVolatility: '0.4% annualized (Low Variance)',
    imageKey: '/images/model_s.png',
    highlights: [
      'Monthly return distribution directly to investor USD wallet ledger',
      'Lowest subscription threshold ($50 minimum) for flexible cash parking',
      'Early redemption option preserves capital agility before 30-day maturity',
      'Backed 1:1 by balanced PostgreSQL Serializable ledger commitments',
    ],
    allocationMix: [
      { label: 'US Treasury Bills (1–3M)', pct: 65, color: '#3B82F6' },
      { label: 'Prime Institutional Repo', pct: 20, color: '#10B981' },
      { label: 'OEM Supplier Commercial Paper', pct: 15, color: '#A1A1AA' },
    ],
    historicalSeries: [
      { month: 'Jul', fundIndex: 10000, benchmarkIndex: 10000 },
      { month: 'Aug', fundIndex: 10042, benchmarkIndex: 10038 },
      { month: 'Sep', fundIndex: 10086, benchmarkIndex: 10075 },
      { month: 'Oct', fundIndex: 10130, benchmarkIndex: 10114 },
      { month: 'Nov', fundIndex: 10174, benchmarkIndex: 10152 },
      { month: 'Dec', fundIndex: 10218, benchmarkIndex: 10190 },
    ],
    fallbackTerm: {
      title: 'USD Liquidity & Treasury Reserve — Offering Memorandum v1',
      version: 1,
      content:
        '30-day lockup with optional early redemption (1.00% early exit fee). Target annualized yield 5.25% p.a. Management fee 0.25% charged upon subscription. All balances are accounted in USD cents.',
    },
  },
  'tesla-mobility-fixed-income': {
    strategyCode: 'TI-MOB-FI02',
    subtitle: 'Structured 90-day note backed by charging corridor & fleet receivables',
    benchmarkName: 'US Short-Duration Corporate Credit Benchmark',
    suitabilityTier: 'CONSERVATIVE',
    targetPoolLabel: '$22.5M Simulated Mandate Cap',
    liquidityTerms: '90-day fixed term · Early exit permitted with 2.00% fee',
    custodyStructure: 'Ring-fenced USD fixed-income settlement tranche',
    modeledVolatility: '1.8% annualized (Low Variance)',
    imageKey: '/images/roadster.png',
    highlights: [
      'Contracted cash-flow focus across Supercharger expansion & fleet leases',
      'Predictable fixed-rate structure settled in full upon 90-day maturity',
      'Supports optional Auto-Reinvest rollover at maturity without manual action',
      'Designed as the core income anchor inside a diversified USD portfolio',
    ],
    allocationMix: [
      { label: 'Supercharger Corridor Notes', pct: 50, color: '#E82127' },
      { label: 'Commercial EV Fleet Leases', pct: 35, color: '#F59E0B' },
      { label: 'Short Treasury Cash Buffer', pct: 15, color: '#3B82F6' },
    ],
    historicalSeries: [
      { month: 'Jul', fundIndex: 10000, benchmarkIndex: 10000 },
      { month: 'Aug', fundIndex: 10068, benchmarkIndex: 10045 },
      { month: 'Sep', fundIndex: 10138, benchmarkIndex: 10092 },
      { month: 'Oct', fundIndex: 10209, benchmarkIndex: 10138 },
      { month: 'Nov', fundIndex: 10280, benchmarkIndex: 10186 },
      { month: 'Dec', fundIndex: 10352, benchmarkIndex: 10234 },
    ],
    fallbackTerm: {
      title: 'Tesla Mobility Fixed Income — Subscription Agreement v1',
      version: 1,
      content:
        '90-day term. Target yield 8.50% annualized, settled at maturity. 0.50% platform fee. Early redemption incurs a 2.00% principal exit fee.',
    },
  },
  'gigafactory-clean-energy-fund': {
    strategyCode: 'TI-ENG-GR03',
    subtitle: 'Utility-scale Megapack storage deployments & solar microgrid PPAs',
    benchmarkName: 'Global Clean Energy Infrastructure Credit Proxy',
    suitabilityTier: 'MODERATE',
    targetPoolLabel: '$30.0M Simulated Mandate Cap',
    liquidityTerms: '180-day commitment · Locked until maturity',
    custodyStructure: 'Quarterly yield distribution pool (`INVESTOR_RETURNS_USD`)',
    modeledVolatility: '5.4% annualized (Moderate Variance)',
    imageKey: '/images/cybertruck.png',
    highlights: [
      'Tracks utility grid frequency stabilization & BESS capacity contracts',
      'Quarterly variable coupon distribution aligned to energy dispatch cycles',
      'Multi-region renewable PPA exposure hedged in US Dollars',
      'Requires Tier 1+ KYC and Moderate or Aggressive suitability match',
    ],
    allocationMix: [
      { label: 'Utility Megapack Grid BESS', pct: 55, color: '#10B981' },
      { label: 'Grid Frequency Contracts', pct: 30, color: '#E82127' },
      { label: 'USD Liquidity Reserve', pct: 15, color: '#3B82F6' },
    ],
    historicalSeries: [
      { month: 'Jul', fundIndex: 10000, benchmarkIndex: 10000 },
      { month: 'Aug', fundIndex: 10095, benchmarkIndex: 10060 },
      { month: 'Sep', fundIndex: 10180, benchmarkIndex: 10112 },
      { month: 'Oct', fundIndex: 10292, benchmarkIndex: 10188 },
      { month: 'Nov', fundIndex: 10398, benchmarkIndex: 10240 },
      { month: 'Dec', fundIndex: 10495, benchmarkIndex: 10310 },
    ],
    fallbackTerm: {
      title: 'Gigafactory Clean Energy Fund — Risk & Disclosure v1',
      version: 1,
      content:
        '180-day horizon. Variable target return 11.75% annualized with quarterly distributions. Returns fluctuate based on energy dispatch performance and are not guaranteed.',
    },
  },
  'autonomous-ai-robotics-fund': {
    strategyCode: 'TI-AIR-HI04',
    subtitle: 'High-conviction 365-day thematic sleeve in autonomous software & compute',
    benchmarkName: 'Thematic Autonomous & AI Compute Growth Index',
    suitabilityTier: 'AGGRESSIVE',
    targetPoolLabel: '$40.0M Simulated Mandate Cap',
    liquidityTerms: '365-day lockup · Locked to full annual maturity',
    custodyStructure: 'Thematic long-horizon allocation tranche',
    modeledVolatility: '11.2% annualized (High Conviction / High Variance)',
    imageKey: '/images/elon_musk_hero.png',
    highlights: [
      'Concentrated exposure to Dojo inference infrastructure & industrial robotics',
      'Quarterly variable accrual reviews with explicit high-risk acknowledgment',
      'Ideal for recurring DCA builds paired with a core Treasury liquidity buffer',
      'Strict suitability warning & risk-mismatch confirmation for conservative users',
    ],
    allocationMix: [
      { label: 'Dojo & AI Compute Notes', pct: 45, color: '#E82127' },
      { label: 'Autonomous Fleet R&D Tranche', pct: 35, color: '#8B5CF6' },
      { label: 'Industrial Robotics Debt', pct: 20, color: '#F59E0B' },
    ],
    historicalSeries: [
      { month: 'Jul', fundIndex: 10000, benchmarkIndex: 10000 },
      { month: 'Aug', fundIndex: 10120, benchmarkIndex: 10075 },
      { month: 'Sep', fundIndex: 10215, benchmarkIndex: 10140 },
      { month: 'Oct', fundIndex: 10360, benchmarkIndex: 10225 },
      { month: 'Nov', fundIndex: 10545, benchmarkIndex: 10345 },
      { month: 'Dec', fundIndex: 10680, benchmarkIndex: 10420 },
    ],
    fallbackTerm: {
      title: 'Autonomous & AI Innovation Fund — Risk Disclosure v1',
      version: 1,
      content:
        '365-day commitment. High-risk thematic innovation exposure targeting 14.50% annualized return. Capital is at risk and past performance does not guarantee future results.',
    },
  },
  'euro-clean-grid-bond': {
    strategyCode: 'TI-EUR-GB05',
    subtitle: 'Euro-denominated fixed note for European Gigafactory PPAs & charging',
    benchmarkName: 'EUR Short-Term Green Corporate Bond Proxy',
    suitabilityTier: 'CONSERVATIVE',
    targetPoolLabel: '€18.0M Simulated Mandate Cap',
    liquidityTerms: '120-day term · Locked to maturity with quarterly payout',
    custodyStructure: 'Segregated EUR ledger pool (`INVESTMENT_POOL_EUR`)',
    modeledVolatility: '1.5% annualized (Low Variance)',
    imageKey: '/images/model_s.png',
    highlights: [
      'Native EUR settlement eliminates USD/EUR FX drag for Euro wallet holders',
      'Funded directly from EUR deposits or instant in-app USD→EUR FX swap',
      'Fixed 7.80% p.a. coupon rate with transparent 0.50% subscription fee',
      '120-day medium-short horizon balancing steady income and capital turnover',
    ],
    allocationMix: [
      { label: 'EU Gigafactory Renewable PPAs', pct: 60, color: '#10B981' },
      { label: 'EV Freight Charging Corridors', pct: 30, color: '#3B82F6' },
      { label: 'EUR Liquidity Buffer', pct: 10, color: '#A1A1AA' },
    ],
    historicalSeries: [
      { month: 'Jul', fundIndex: 10000, benchmarkIndex: 10000 },
      { month: 'Aug', fundIndex: 10062, benchmarkIndex: 10040 },
      { month: 'Sep', fundIndex: 10124, benchmarkIndex: 10082 },
      { month: 'Oct', fundIndex: 10188, benchmarkIndex: 10122 },
      { month: 'Nov', fundIndex: 10252, benchmarkIndex: 10164 },
      { month: 'Dec', fundIndex: 10316, benchmarkIndex: 10205 },
    ],
    fallbackTerm: {
      title: 'European Clean Grid Bond — Terms v1',
      version: 1,
      content:
        '120-day EUR-denominated note targeting 7.80% p.a. with quarterly coupon distributions.',
    },
  },
};

const DEFAULT_ENRICHMENT: FundEnrichment = FUND_ENRICHMENTS['tesla-mobility-fixed-income'];

export const SHOWCASE_FUNDS: PublicFund[] = [
  {
    id: 'showcase-usd-treasury-liquidity',
    slug: 'usd-treasury-liquidity-fund',
    name: 'USD Liquidity & Treasury Reserve',
    description:
      'A liquid 30-day reserve fund allocated across short-duration US Treasury bills and high-grade EV supply-chain commercial paper. Designed for capital preservation and steady monthly distributions.',
    category: 'Money Market',
    currency: 'USD',
    minAmount: 5000,
    maxAmount: 25000000,
    durationDays: 30,
    returnRate: 5.25,
    returnType: 'FIXED',
    returnFrequency: 'MONTHLY',
    riskLevel: 'LOW',
    feeRate: 0.25,
    allowEarlyExit: true,
    earlyExitPenaltyBps: 100,
    totalSlots: 500,
    usedSlots: 184,
    activeTerm: {
      id: 'term-mm-1',
      ...FUND_ENRICHMENTS['usd-treasury-liquidity-fund'].fallbackTerm,
    },
  },
  {
    id: 'showcase-tesla-mobility-fixed',
    slug: 'tesla-mobility-fixed-income',
    name: 'Tesla Mobility Fixed Income Fund',
    description:
      'A 90-day structured fixed-income note supporting North American Supercharger infrastructure expansion and commercial EV fleet leasing receivables.',
    category: 'Fixed Income',
    currency: 'USD',
    minAmount: 10000,
    maxAmount: 50000000,
    durationDays: 90,
    returnRate: 8.5,
    returnType: 'FIXED',
    returnFrequency: 'MATURITY',
    riskLevel: 'LOW',
    feeRate: 0.5,
    allowEarlyExit: true,
    earlyExitPenaltyBps: 200,
    totalSlots: 300,
    usedSlots: 142,
    activeTerm: {
      id: 'term-fi-1',
      ...FUND_ENRICHMENTS['tesla-mobility-fixed-income'].fallbackTerm,
    },
  },
  {
    id: 'showcase-gigafactory-clean-energy',
    slug: 'gigafactory-clean-energy-fund',
    name: 'Gigafactory Clean Energy Growth Fund',
    description:
      'A medium-term balanced fund participating in utility-scale Megapack battery storage deployments, grid frequency stabilization contracts, and solar microgrid assets.',
    category: 'Clean Energy',
    currency: 'USD',
    minAmount: 50000,
    maxAmount: 100000000,
    durationDays: 180,
    returnRate: 11.75,
    returnType: 'VARIABLE',
    returnFrequency: 'QUARTERLY',
    riskLevel: 'MEDIUM',
    feeRate: 1.0,
    allowEarlyExit: false,
    earlyExitPenaltyBps: 0,
    totalSlots: 200,
    usedSlots: 118,
    activeTerm: {
      id: 'term-ce-1',
      ...FUND_ENRICHMENTS['gigafactory-clean-energy-fund'].fallbackTerm,
    },
  },
  {
    id: 'showcase-autonomous-ai-robotics',
    slug: 'autonomous-ai-robotics-fund',
    name: 'Autonomous & AI Innovation Fund',
    description:
      'A 365-day high-conviction thematic fund allocating capital toward autonomous fleet software, Dojo compute infrastructure, and industrial robotics R&D notes.',
    category: 'AI & Robotics',
    currency: 'USD',
    minAmount: 100000,
    maxAmount: 250000000,
    durationDays: 365,
    returnRate: 14.5,
    returnType: 'VARIABLE',
    returnFrequency: 'QUARTERLY',
    riskLevel: 'HIGH',
    feeRate: 1.25,
    allowEarlyExit: false,
    earlyExitPenaltyBps: 0,
    totalSlots: 100,
    usedSlots: 64,
    activeTerm: {
      id: 'term-ai-1',
      ...FUND_ENRICHMENTS['autonomous-ai-robotics-fund'].fallbackTerm,
    },
  },
  {
    id: 'showcase-euro-clean-grid-bond',
    slug: 'euro-clean-grid-bond',
    name: 'European Clean Grid & Mobility Bond',
    description:
      'Euro-denominated 120-day fixed-income allocation backing European Gigafactory renewable power purchase agreements and commercial charging corridors.',
    category: 'Fixed Income',
    currency: 'EUR',
    minAmount: 25000,
    maxAmount: 50000000,
    durationDays: 120,
    returnRate: 7.8,
    returnType: 'FIXED',
    returnFrequency: 'QUARTERLY',
    riskLevel: 'LOW',
    feeRate: 0.5,
    allowEarlyExit: false,
    earlyExitPenaltyBps: 0,
    totalSlots: 250,
    usedSlots: 91,
    activeTerm: {
      id: 'term-eur-1',
      ...FUND_ENRICHMENTS['euro-clean-grid-bond'].fallbackTerm,
    },
  },
];

export function enrichFund(fund: PublicFund, isFallback = false): EnrichedFund {
  const meta = FUND_ENRICHMENTS[fund.slug] ?? DEFAULT_ENRICHMENT;
  return {
    ...fund,
    ...meta,
    isFallback,
  };
}

export const SHOWCASE_FX_RATES: FxRateItem[] = [
  { id: 'fx-usd-eur', baseCurrency: 'USD', quoteCurrency: 'EUR', rate: 0.9259, spreadBps: 25, deskNote: 'Core USD→EUR treasury swap' },
  { id: 'fx-eur-usd', baseCurrency: 'EUR', quoteCurrency: 'USD', rate: 1.08, spreadBps: 25, deskNote: 'Euro repatriation to USD' },
  { id: 'fx-usd-gbp', baseCurrency: 'USD', quoteCurrency: 'GBP', rate: 0.7874, spreadBps: 25, deskNote: 'US Dollar to Sterling corridor' },
  { id: 'fx-gbp-usd', baseCurrency: 'GBP', quoteCurrency: 'USD', rate: 1.27, spreadBps: 25, deskNote: 'Sterling to USD reserve clearing' },
  { id: 'fx-usd-ngn', baseCurrency: 'USD', quoteCurrency: 'NGN', rate: 1540.0, spreadBps: 40, deskNote: 'USD to West African Naira settlement' },
  { id: 'fx-ngn-usd', baseCurrency: 'NGN', quoteCurrency: 'USD', rate: 0.000649, spreadBps: 40, deskNote: 'NGN wallet funding conversion to USD' },
  { id: 'fx-eur-gbp', baseCurrency: 'EUR', quoteCurrency: 'GBP', rate: 0.8504, spreadBps: 30, deskNote: 'Cross-European liquidity pair' },
  { id: 'fx-gbp-eur', baseCurrency: 'GBP', quoteCurrency: 'EUR', rate: 1.1759, spreadBps: 30, deskNote: 'UK→EU clean grid bond funding' },
];

export const MACRO_BENCHMARKS = [
  {
    sector: 'Short-Duration USD Treasury Bills',
    yieldRef: '4.55% – 5.25%',
    duration: '30 – 90 Days',
    role: 'Capital preservation & instant reserve anchor',
    driver: 'Anchored to short-end US money market liquidity & OEM supplier paper.',
  },
  {
    sector: 'Utility Grid Battery Storage (BESS)',
    yieldRef: '10.50% – 12.25%',
    duration: '180 Days',
    role: 'Contracted clean-energy yield sleeve',
    driver: 'Grid frequency stabilization & peak-shaving off-take contracts across North America.',
  },
  {
    sector: 'European Clean Grid PPAs (EUR)',
    yieldRef: '7.20% – 8.10%',
    duration: '120 Days',
    role: 'Native EUR fixed-income diversification',
    driver: 'Renewable industrial power purchase agreements & cross-border EV corridors.',
  },
  {
    sector: 'Autonomous Fleet & Dojo Compute',
    yieldRef: '13.00% – 15.50%',
    duration: '365 Days',
    role: 'High-conviction growth sleeve (Variable)',
    driver: 'Compute capacity financing and long-horizon autonomous mobility R&D tranches.',
  },
];

export const SHOWCASE_NEWS: ShowcaseNewsArticle[] = [
  {
    id: 'news-megapack-q3',
    slug: 'q3-utility-energy-storage-expansion',
    title: 'Utility-Scale Megapack Deployments Drive Clean Energy Fund Performance',
    excerpt:
      'Quarterly grid storage installations surpassed 14 GWh globally, strengthening contracted cash flows across balanced clean-energy mandates.',
    content: `# Clean Energy Storage Expansion\n\nUtility-scale battery energy storage systems (BESS) continue to anchor long-duration energy contracts across North America and Europe. Grid operators increasingly rely on multi-megawatt storage installations to balance intermittent solar and wind generation.\n\n## Portfolio Impact\n- Diversified contracted cash flows backed by utility off-take schedules\n- Lower drawdowns relative to unhedged spot growth equities\n- Quarterly yield distribution cadence tailored for income-focused portfolios\n\n## Mandate Alignment\nInvestors seeking exposure to utility storage cash flows typically pair the Gigafactory Clean Energy Growth Fund (11.75% target p.a.) with the 30-day USD Liquidity & Treasury Reserve as a volatility buffer.\n\n*For portfolio demonstration purposes only. Figures and yield projections are illustrative.*`,
    category: 'Clean Energy',
    imageKey: '/images/cybertruck.png',
    publishedAt: '2026-12-04T09:00:00.000Z',
    author: 'Clean Energy Research Desk',
    readTime: '4 min read',
    keyTakeaways: [
      '14+ GWh quarterly grid storage deployment milestone supports contracted revenue durability.',
      'Quarterly variable payouts reflect dispatch volume and ancillary grid stabilization fees.',
      'Medium-risk sleeve designed for 180-day commitments with transparent fee structure.',
    ],
    relatedFundSlug: 'gigafactory-clean-energy-fund',
  },
  {
    id: 'news-multicurrency-launch',
    slug: 'multi-currency-treasury-reserves-launch',
    title: 'Tesla Invest Introduces Multi-Currency USD, EUR, GBP & NGN Wallets',
    excerpt:
      'Investors can now hold isolated double-entry cash wallets across four currencies and perform atomic FX swaps at transparent spreads.',
    content: `# Multi-Currency Treasury Infrastructure\n\nEvery investor account now provisions isolated double-entry ledger accounts per currency (Wallet, Reserved, and Returns Liability accounts), guaranteeing atomic balance verification and real-time auditability.\n\n## Architecture Highlights\n- Double-entry immutable ledger enforced via PostgreSQL Serializable transactions\n- Deferred SQL constraint triggers guaranteeing SUM(DEBIT) equals SUM(CREDIT) on every posting\n- USD primary consolidated reporting with instant EUR, GBP, and NGN FX clearing\n- Transparent spreads between 25 bps (0.25%) and 40 bps (0.40%)\n\n## Why It Matters for Allocation\nInvestors holding EUR can subscribe directly into the European Clean Grid & Mobility Bond without incurring external wire conversion fees.`,
    category: 'Platform News',
    imageKey: '/images/model_s.png',
    publishedAt: '2026-12-06T12:00:00.000Z',
    author: 'Treasury Systems Team',
    readTime: '3 min read',
    keyTakeaways: [
      'Four native currency wallets: USD, EUR, GBP, and NGN backed by PostgreSQL integer minor units.',
      'Atomic FX conversion engine records every swap leg with zero unbacked rounding drift.',
      'Primary reporting currency automatically rolls multi-currency balances into USD equivalent.',
    ],
    relatedFundSlug: 'euro-clean-grid-bond',
  },
  {
    id: 'news-risk-tiers-guide',
    slug: 'understanding-curated-fund-risk-tiers',
    title: 'Understanding Fixed-Income vs. Variable Innovation Fund Risk',
    excerpt:
      'A practical framework for balancing 30-day Treasury liquidity reserves with 180-day clean-energy and 365-day AI robotics mandates.',
    content: `# Risk & Asset Allocation Guide\n\nChoosing between Low, Medium, and High risk mandates depends on three personal constraints: liquidity horizon, downside tolerance, and cash-flow cadence.\n\n## Three Core Mandate Sleeves\n- **Low Risk (5.25% – 8.50% p.a.):** Short-term USD liquidity, US Treasury bills, and contracted Supercharger / European Grid notes with 30 to 120 day maturities.\n- **Medium Risk (11.75% p.a.):** Balanced clean-energy project participation subject to quarterly utility dispatch performance.\n- **High Risk (14.50% p.a.):** Long-horizon 365-day autonomous mobility and Dojo AI compute allocations where returns are variable and capital is locked.\n\n## Risk Suitability Safeguard\nTesla Invest evaluates your Risk Suitability Questionnaire before high-conviction subscriptions and requires explicit acknowledgment whenever a fund exceeds your conservative profile.`,
    category: 'Education',
    imageKey: '/images/roadster.png',
    publishedAt: '2026-12-07T15:30:00.000Z',
    author: 'Investor Suitability Committee',
    readTime: '5 min read',
    keyTakeaways: [
      'Pair a liquid core (30d–90d) with satellite thematic sleeves (180d–365d).',
      'Fixed-rate funds specify lockup payout formulas upfront; variable funds fluctuate by asset dispatch.',
      'Early exit eligibility applies only to short-duration USD reserve & mobility fixed notes.',
    ],
    relatedFundSlug: 'usd-treasury-liquidity-fund',
  },
  {
    id: 'news-double-entry-security',
    slug: 'immutable-ledger-and-maker-checker-controls',
    title: 'Inside Our Immutable Double-Entry Ledger & Maker-Checker Controls',
    excerpt:
      'How deferred PostgreSQL constraint triggers, 24-hour security cooldowns, and dual-admin approvals protect portfolio balances.',
    content: `# Institutional Accounting & Security Controls\n\nRetail wealth apps too often store balances as mutable decimal columns prone to race conditions and rounding bugs. Tesla Invest models every cent, penny, or kobo inside append-only double-entry ledger entries.\n\n## Core Guardrails\n- **Integer Minor Units (BigInt):** Zero floating-point drift on deposits, pro-rata yields, fees, and FX conversions.\n- **24-Hour Withdrawal Hold:** Password resets, password changes, or disabling TOTP 2FA automatically trigger a 24-hour withdrawal freeze.\n- **Maker-Checker Dual Approval:** Withdrawals equal to or exceeding $50,000 USD equivalent require sign-off from two separate administrator accounts.\n- **Private KYC Document Links:** Government ID files sit outside web roots and expire in 15 minutes via HMAC signatures.`,
    category: 'Security & Architecture',
    imageKey: '/images/elon_musk_hero.png',
    publishedAt: '2026-12-02T10:00:00.000Z',
    author: 'Platform Security Engineering',
    readTime: '5 min read',
    keyTakeaways: [
      'PostgreSQL deferred triggers reject any ledger transaction where DEBIT != CREDIT.',
      'KYC Tier 1 caps daily withdrawals at $5,000; Tier 2 expands capacity to $250,000/day.',
      'Real-time SSE alerts notify users immediately on payouts, approvals, and security events.',
    ],
    relatedFundSlug: 'tesla-mobility-fixed-income',
  },
  {
    id: 'news-euro-ppa-corridor',
    slug: 'european-clean-grid-corridor-outlook',
    title: 'European Clean Grid PPAs: Euro Yield Opportunities Without USD FX Drag',
    excerpt:
      'Examining how native EUR fixed-income notes align industrial Gigafactory energy demand with cross-border charging expansion.',
    content: `# Euro-Denominated Clean Grid Financing\n\nEuropean industrial electrification continues accelerating commercial fleet transition along major freight corridors. For EUR-based investors, converting Euros into USD purely to access yield introduces unnecessary foreign exchange risk.\n\n## Native EUR Note Structure\n- **120-Day Tenor:** Balances near-term liquidity with steady 7.80% annualized coupon potential.\n- **Quarterly Coupons:** Credits EUR returns directly to your EUR Returns/Wallet ledger.\n- **FX Flexibility:** Investors holding USD or GBP can swap into EUR inside the Wallet Desk at 25–30 bps transparent spreads.`,
    category: 'Markets',
    imageKey: '/images/model_s.png',
    publishedAt: '2026-11-28T11:00:00.000Z',
    author: 'EMEA Fixed Income Desk',
    readTime: '4 min read',
    keyTakeaways: [
      'Avoid unhedged USD/EUR currency fluctuations by allocating directly from your EUR wallet.',
      'Minimum subscription is €250 with a transparent 0.50% platform fee.',
      'Backfilled by renewable PPA receivables across European charging corridors.',
    ],
    relatedFundSlug: 'euro-clean-grid-bond',
  },
  {
    id: 'news-dca-auto-reinvest',
    slug: 'compounding-disciplined-dca-and-auto-reinvest',
    title: 'Compounding Discipline: Combining Recurring DCA with Maturity Auto-Reinvest',
    excerpt:
      'Why systematic allocation schedules reduce timing risk and eliminate uninvested cash drag between short-term fund maturities.',
    content: `# Eliminating Cash Drag with Automation\n\nIdle cash between investment maturities silently erodes annualized portfolio productivity. Enabling Maturity Auto-Reinvest rolls settled principal and yield seamlessly into the next active tranche.\n\n## Pairing Recurring DCA Schedules\n- Configure weekly, bi-weekly, or monthly debit schedules from any funded currency wallet.\n- Track expected upcoming allocations directly inside your Investor Portal.\n- Maintain a 20–30% baseline allocation inside 30-day USD Treasury Liquidity to cover near-term liquidity needs without breaking longer lockups.`,
    category: 'Education',
    imageKey: '/images/cybertruck.png',
    publishedAt: '2026-11-24T08:15:00.000Z',
    author: 'Portfolio Strategy Desk',
    readTime: '3 min read',
    keyTakeaways: [
      'Auto-reinvest eliminates settlement downtime between 30-day and 90-day fund cycles.',
      'Recurring DCA normalizes entry timing into higher-volatility thematic mandates.',
      'Model both strategies side-by-side inside the Yield Calculator.',
    ],
    relatedFundSlug: 'autonomous-ai-robotics-fund',
  },
];

export const KYC_TIER_SPECS = [
  {
    tier: 'Tier 0 — Registered',
    requirement: 'Email verified + Basic profile details',
    dailyWithdrawLimit: 'Blocked ($0)',
    fundAccess: 'Read-only catalog & simulator access',
    badge: 'PENDING',
  },
  {
    tier: 'Tier 1 — Standard Verified',
    requirement: 'Government ID + Proof of Address approved by Compliance',
    dailyWithdrawLimit: '$5,000 USD eq. / day',
    fundAccess: 'All public Low & Medium risk curated funds + FX swaps',
    badge: 'APPROVED',
  },
  {
    tier: 'Tier 2 — Enhanced Institutional',
    requirement: 'Full KYC + Suitability Questionnaire + Beneficiary + 2FA recommended',
    dailyWithdrawLimit: '$250,000 USD eq. / day',
    fundAccess: 'Full multi-currency allocation + High-conviction mandates',
    badge: 'ACTIVE',
  },
];

export const LEDGER_FLOW_STAGES = [
  {
    event: '01 · Wallet Deposit',
    reference: 'DEPOSIT',
    debitAccount: 'PLATFORM_CASH_{CURR} (Asset)',
    creditAccount: 'INVESTOR_WALLET_{CURR} (Liability)',
    note: 'Triggered on Sandbox confirmation or Paystack HMAC-SHA512 verified webhook.',
  },
  {
    event: '02 · Curated Fund Subscription',
    reference: 'INVESTMENT + FEE',
    debitAccount: 'INVESTOR_WALLET_{CURR} (Principal + Fee)',
    creditAccount: 'INVESTMENT_POOL_{CURR} & PLATFORM_REVENUE_{CURR}',
    note: 'Captures accepted Offering Terms version inside a Serializable transaction.',
  },
  {
    event: '03 · Atomic Multi-Currency FX Swap',
    reference: 'FX_CONVERSION',
    debitAccount: 'INVESTOR_WALLET_{BASE} -> FX_CLEARING',
    creditAccount: 'INVESTOR_WALLET_{QUOTE} (Quote - Spread)',
    note: 'Applies configured mid-market rate minus spreadBps in integer minor units.',
  },
  {
    event: '04 · Yield Payout & Dual-Approval Withdrawal',
    reference: 'RETURN_PAYOUT / WITHDRAWAL',
    debitAccount: 'INVESTMENT_POOL / INVESTOR_WALLET',
    creditAccount: 'INVESTOR_RETURNS / PLATFORM_CASH',
    note: 'Withdrawals >= $50,000 USD eq. require 2 distinct Admin approvals (Maker-Checker).',
  },
];

export const FAQ_ITEMS = [
  {
    category: 'Funds & Yield',
    q: 'What is the Curated Funds investment model?',
    a: 'Rather than exposing retail users to noisy margin brokerage order books, Tesla Invest offers vetted fixed-income, money-market, clean-energy, and AI innovation mandates. Each fund discloses its currency, target annualized rate, lockup horizon, fee rate, early redemption terms, and offering memorandum version upfront.',
  },
  {
    category: 'Funds & Yield',
    q: 'Are the advertised yields guaranteed?',
    a: 'No. Tesla Invest is a Portfolio Demonstration Platform. Fixed-rate notes model deterministic coupon targets based on duration, while Variable mandates (such as Clean Energy and Autonomous AI) fluctuate with simulated performance. Always review each fund’s Risk Disclosure before subscribing.',
  },
  {
    category: 'Funds & Yield',
    q: 'Can I redeem an investment before maturity?',
    a: 'Early redemption depends on the specific mandate. The USD Liquidity & Treasury Reserve (1.00% early exit fee) and Tesla Mobility Fixed Income Fund (2.00% early exit fee) support early exit. Long-horizon thematic funds (120d–365d) are locked until maturity.',
  },
  {
    category: 'Funds & Yield',
    q: 'How do Maturity Auto-Reinvest and Recurring DCA work?',
    a: 'When subscribing, you can toggle Auto-Reinvest so principal and return roll over automatically at maturity. Inside the Investor Portal, you can also configure weekly, bi-weekly, or monthly Recurring Investment (DCA) plans debited automatically from your currency wallet.',
  },
  {
    category: 'Multi-Currency & FX',
    q: 'Which currencies are supported?',
    a: 'USD (primary reporting currency), EUR, GBP, and NGN. Every registered user receives isolated ledger accounts per currency and can fund deposits, inspect FX quotes, swap currencies atomically, and withdraw in supported corridors.',
  },
  {
    category: 'Multi-Currency & FX',
    q: 'How are currency conversions priced and settled?',
    a: 'FX swaps use admin-configured ExchangeRate pairs in PostgreSQL with transparent spreads of 25 bps (0.25%) to 40 bps (0.40%). Swaps execute atomically in integer minor units via our double-entry FX clearing accounts—never rounded floats.',
  },
  {
    category: 'Security, KYC & Withdrawals',
    q: 'What are the KYC tiers and daily withdrawal limits?',
    a: 'Tier 1 Verified investors can withdraw up to $5,000 USD equivalent per day, while Tier 2 Enhanced KYC accounts support up to $250,000 USD equivalent per day. Unverified accounts cannot invest or withdraw until KYC is approved.',
  },
  {
    category: 'Security, KYC & Withdrawals',
    q: 'Why is there a 24-hour withdrawal cooldown after security changes?',
    a: 'Resetting your password, changing your password, or disabling TOTP Two-Factor Authentication automatically sets a 24-hour `withdrawalHoldUntil` timestamp on your account to prevent unauthorized fund drains following credential recovery.',
  },
  {
    category: 'Security, KYC & Withdrawals',
    q: 'How are high-value withdrawals approved?',
    a: 'Any withdrawal request at or above the dual-approval threshold ($50,000 USD equivalent) enters Maker-Checker review: two separate administrators must independently sign off before funds settle.',
  },
  {
    category: 'Security, KYC & Withdrawals',
    q: 'How are KYC identity uploads and 2FA secrets protected?',
    a: 'TOTP 2FA secrets are encrypted at rest with AES-256-GCM. KYC documents are validated by magic-byte file inspection, stored outside the public web root, and served exclusively via HMAC-signed URLs that expire after 15 minutes.',
  },
  {
    category: 'Ledger & Platform Architecture',
    q: 'How does the double-entry ledger guarantee zero balance drift?',
    a: 'Every financial mutation inserts balanced DEBIT and CREDIT rows inside a Serializable PostgreSQL transaction. Deferred SQL constraint triggers enforce `SUM(DEBIT) = SUM(CREDIT)` on commit and block `UPDATE` or `DELETE` on posted ledger entries.',
  },
  {
    category: 'Ledger & Platform Architecture',
    q: 'How can I test the platform as a portfolio reviewer?',
    a: 'You can sign in immediately on /login after seeding the database using the demo Investor account (`investor@teslainvest.local` / `Investor@123!`) or the Super Admin account (`admin@teslainvest.local` / `Admin@123456!`). Sandbox deposits let you test instant wallet funding without real money.',
  },
];

