export type PlanGroup = 'ELITE' | 'DIAMOND';

export interface StarterRewardTier {
  id: string;
  group: PlanGroup;
  tierLabel: string;
  bracketLabel: string;
  presetAmountMinor: number;
  minAmountMinor: number;
  maxAmountMinor: number;
  welcomeBonusMinor: number;
  fundSlug: string;
  fundName: string;
  targetRatePct: number;
  durationDays: number;
  riskLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  highlight: string;
}

/**
 * Fallback starter and priority allocation tiers when API catalog is offline.
 * All yields represent illustrative annualized mandate rates paired with transparent
 * one-time USD wallet welcome bonuses funded via PLATFORM_FLOAT on qualifying first subscriptions.
 */
export const STARTER_REWARD_TIERS: StarterRewardTier[] = [
  {
    id: 'elite-100',
    group: 'ELITE',
    tierLabel: 'Elite 100',
    bracketLabel: '$100 – $199',
    presetAmountMinor: 100_00,
    minAmountMinor: 100_00,
    maxAmountMinor: 199_99,
    welcomeBonusMinor: 10_00,
    fundSlug: 'tesla-mobility-fixed-income',
    fundName: 'Tesla Mobility Fixed Income Fund',
    targetRatePct: 8.5,
    durationDays: 90,
    riskLevel: 'LOW',
    highlight: 'Entry fixed-income bracket with optional early exit and +$10 first-investment credit.',
  },
  {
    id: 'elite-200',
    group: 'ELITE',
    tierLabel: 'Elite 200',
    bracketLabel: '$200 – $299',
    presetAmountMinor: 200_00,
    minAmountMinor: 200_00,
    maxAmountMinor: 299_99,
    welcomeBonusMinor: 15_00,
    fundSlug: 'tesla-mobility-fixed-income',
    fundName: 'Tesla Mobility Fixed Income Fund',
    targetRatePct: 8.5,
    durationDays: 90,
    riskLevel: 'LOW',
    highlight: 'Steady 90-day Supercharger corridor notes with +$15 USD welcome credit.',
  },
  {
    id: 'elite-300',
    group: 'ELITE',
    tierLabel: 'Elite 300',
    bracketLabel: '$300 – $499',
    presetAmountMinor: 300_00,
    minAmountMinor: 300_00,
    maxAmountMinor: 499_99,
    welcomeBonusMinor: 20_00,
    fundSlug: 'tesla-mobility-fixed-income',
    fundName: 'Tesla Mobility Fixed Income Fund',
    targetRatePct: 8.5,
    durationDays: 90,
    riskLevel: 'LOW',
    highlight: 'Core starter fixed income allocation plus +$20 USD onboarding bonus.',
  },
  {
    id: 'elite-500',
    group: 'ELITE',
    tierLabel: 'Elite 500',
    bracketLabel: '$500 – $999',
    presetAmountMinor: 500_00,
    minAmountMinor: 500_00,
    maxAmountMinor: 999_99,
    welcomeBonusMinor: 35_00,
    fundSlug: 'gigafactory-clean-energy-fund',
    fundName: 'Gigafactory Clean Energy Growth Fund',
    targetRatePct: 11.75,
    durationDays: 180,
    riskLevel: 'MEDIUM',
    highlight: 'Clean-energy Megapack storage sleeve unlocking a +$35 USD starter reward.',
  },
  {
    id: 'elite-1000',
    group: 'ELITE',
    tierLabel: 'Elite 1,000',
    bracketLabel: '$1,000 – $1,499',
    presetAmountMinor: 1000_00,
    minAmountMinor: 1000_00,
    maxAmountMinor: 1499_99,
    welcomeBonusMinor: 75_00,
    fundSlug: 'autonomous-ai-robotics-fund',
    fundName: 'Autonomous & AI Innovation Fund',
    targetRatePct: 14.5,
    durationDays: 365,
    riskLevel: 'HIGH',
    highlight: 'Top Elite threshold entering high-conviction AI compute with +$75 USD bonus.',
  },
  {
    id: 'diamond-1500',
    group: 'DIAMOND',
    tierLabel: 'Diamond 1,500',
    bracketLabel: '$1,500 – $1,999',
    presetAmountMinor: 1500_00,
    minAmountMinor: 1500_00,
    maxAmountMinor: 1999_99,
    welcomeBonusMinor: 100_00,
    fundSlug: 'gigafactory-clean-energy-fund',
    fundName: 'Gigafactory Clean Energy Growth Fund',
    targetRatePct: 11.75,
    durationDays: 180,
    riskLevel: 'MEDIUM',
    highlight: 'Diamond tier entry with +$100 USD wallet reward and quarterly distributions.',
  },
  {
    id: 'diamond-2000',
    group: 'DIAMOND',
    tierLabel: 'Diamond 2,000',
    bracketLabel: '$2,000 – $2,499',
    presetAmountMinor: 2000_00,
    minAmountMinor: 2000_00,
    maxAmountMinor: 2499_99,
    welcomeBonusMinor: 125_00,
    fundSlug: 'gigafactory-clean-energy-fund',
    fundName: 'Gigafactory Clean Energy Growth Fund',
    targetRatePct: 11.75,
    durationDays: 180,
    riskLevel: 'MEDIUM',
    highlight: 'Clean energy infrastructure bracket qualifying for +$125 USD bonus.',
  },
  {
    id: 'diamond-2500',
    group: 'DIAMOND',
    tierLabel: 'Diamond 2,500',
    bracketLabel: '$2,500 – $4,999',
    presetAmountMinor: 2500_00,
    minAmountMinor: 2500_00,
    maxAmountMinor: 4999_99,
    welcomeBonusMinor: 150_00,
    fundSlug: 'gigafactory-clean-energy-fund',
    fundName: 'Gigafactory Clean Energy Growth Fund',
    targetRatePct: 11.75,
    durationDays: 180,
    riskLevel: 'MEDIUM',
    highlight: 'Scaled grid storage allocation paired with +$150 USD welcome credit.',
  },
  {
    id: 'diamond-5000',
    group: 'DIAMOND',
    tierLabel: 'Diamond 5,000',
    bracketLabel: '$5,000 – $5,999',
    presetAmountMinor: 5000_00,
    minAmountMinor: 5000_00,
    maxAmountMinor: 5999_99,
    welcomeBonusMinor: 250_00,
    fundSlug: 'autonomous-ai-robotics-fund',
    fundName: 'Autonomous & AI Innovation Fund',
    targetRatePct: 14.5,
    durationDays: 365,
    riskLevel: 'HIGH',
    highlight: 'High-conviction AI & robotics sleeve with +$250 USD priority reward.',
  },
  {
    id: 'diamond-6000',
    group: 'DIAMOND',
    tierLabel: 'Diamond 6,000',
    bracketLabel: '$6,000 – $7,999',
    presetAmountMinor: 6000_00,
    minAmountMinor: 6000_00,
    maxAmountMinor: 7999_99,
    welcomeBonusMinor: 300_00,
    fundSlug: 'autonomous-ai-robotics-fund',
    fundName: 'Autonomous & AI Innovation Fund',
    targetRatePct: 14.5,
    durationDays: 365,
    riskLevel: 'HIGH',
    highlight: 'Long-horizon Dojo compute allocation qualifying for +$300 USD credit.',
  },
  {
    id: 'diamond-8000',
    group: 'DIAMOND',
    tierLabel: 'Diamond 8,000',
    bracketLabel: '$8,000 – $9,999',
    presetAmountMinor: 8000_00,
    minAmountMinor: 8000_00,
    maxAmountMinor: 9999_99,
    welcomeBonusMinor: 400_00,
    fundSlug: 'autonomous-ai-robotics-fund',
    fundName: 'Autonomous & AI Innovation Fund',
    targetRatePct: 14.5,
    durationDays: 365,
    riskLevel: 'HIGH',
    highlight: 'Executive portfolio sleeve with +$400 USD first-allocation reward.',
  },
  {
    id: 'diamond-10000',
    group: 'DIAMOND',
    tierLabel: 'Diamond 10,000+',
    bracketLabel: '$10,000 – $100,000',
    presetAmountMinor: 10000_00,
    minAmountMinor: 10000_00,
    maxAmountMinor: 100000_00,
    welcomeBonusMinor: 500_00,
    fundSlug: 'autonomous-ai-robotics-fund',
    fundName: 'Autonomous & AI Innovation Fund',
    targetRatePct: 14.5,
    durationDays: 365,
    riskLevel: 'HIGH',
    highlight: 'Flagship Diamond allocation earning the maximum +$500 USD welcome reward.',
  },
];

export function resolveStarterRewardTier(
  amountMinor: number,
  currency = 'USD',
  tiers: StarterRewardTier[] = STARTER_REWARD_TIERS,
): StarterRewardTier | null {
  if (currency.toUpperCase() !== 'USD' || amountMinor < 100_00) {
    return null;
  }
  const matched = tiers.find(
    (t) => amountMinor >= t.minAmountMinor && amountMinor <= t.maxAmountMinor,
  );
  if (matched) return matched;
  return tiers[tiers.length - 1] ?? null;
}

