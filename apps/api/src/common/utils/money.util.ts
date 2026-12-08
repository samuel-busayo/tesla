export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

/**
 * USD reference exchange rates relative to 1 USD (used for consolidated multi-currency valuation).
 */
export const USD_PER_UNIT: Record<SupportedCurrency, number> = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  NGN: 0.00065,
};

export function assertSupportedCurrency(currency: string): SupportedCurrency {
  const upper = currency.toUpperCase();
  if (!(SUPPORTED_CURRENCIES as readonly string[]).includes(upper)) {
    throw new Error(`Unsupported currency: ${currency}`);
  }
  return upper as SupportedCurrency;
}

/**
 * Convert percentage rate (e.g. 0.50 -> 50 bps, 11.75 -> 1175 bps) into integer basis points
 * and multiply by minor-unit amount without floating-point money drift.
 */
export function calculateFeeMinor(amountMinor: bigint, feeRatePercent: number | string): bigint {
  const rateNum = typeof feeRatePercent === 'string' ? Number(feeRatePercent) : feeRatePercent;
  if (!Number.isFinite(rateNum) || rateNum <= 0) return BigInt(0);
  // 100 bps = 1% -> multiply by 10000 for 2 decimal precision in bps (1e6 scale)
  const scaled = BigInt(Math.round(rateNum * 10000));
  return (amountMinor * scaled) / BigInt(1000000);
}

/**
 * Calculate basis points fee directly (e.g. 50 bps = 0.50%).
 */
export function calculateBpsMinor(amountMinor: bigint, bps: number): bigint {
  if (!Number.isFinite(bps) || bps <= 0) return BigInt(0);
  return (amountMinor * BigInt(Math.round(bps))) / BigInt(10000);
}

/**
 * Calculate pro-rata annualized return in integer minor units:
 * principal * (annualRatePct / 100) * (durationDays / 365)
 */
export function calculateProRataReturnMinor(
  principalMinor: bigint,
  annualRatePercent: number | string,
  durationDays: number,
): bigint {
  const rateNum = typeof annualRatePercent === 'string' ? Number(annualRatePercent) : annualRatePercent;
  if (!Number.isFinite(rateNum) || rateNum <= 0 || durationDays <= 0) return BigInt(0);
  const scaledRate = BigInt(Math.round(rateNum * 10000)); // 100% = 1,000,000
  return (principalMinor * scaledRate * BigInt(durationDays)) / (BigInt(1000000) * BigInt(365));
}

export function convertToUsdMinor(amountMinor: bigint, currency: string): number {
  const code = (SUPPORTED_CURRENCIES as readonly string[]).includes(currency)
    ? (currency as SupportedCurrency)
    : 'USD';
  return Math.round(Number(amountMinor) * USD_PER_UNIT[code]);
}

export function convertCurrencyMinor(
  amountMinor: bigint,
  fromCurrency: SupportedCurrency,
  toCurrency: SupportedCurrency,
): bigint {
  if (fromCurrency === toCurrency) return amountMinor;
  const fromUsd = USD_PER_UNIT[fromCurrency];
  const toUsd = USD_PER_UNIT[toCurrency];
  // Scale by 1e8 for clean integer ratio conversion
  const ratioScaled = BigInt(Math.round((fromUsd / toUsd) * 100_000_000));
  return (amountMinor * ratioScaled) / BigInt(100_000_000);
}

export function bigIntToNumber(val: bigint | null | undefined): number {
  if (val === null || val === undefined) return 0;
  return Number(val);
}

