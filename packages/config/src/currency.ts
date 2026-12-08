export const SUPPORTED_CURRENCIES = ['USD', 'EUR', 'GBP', 'NGN'] as const;
export type SupportedCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export const DEFAULT_CURRENCY: SupportedCurrency = 'USD';

export interface CurrencyMeta {
  code: SupportedCurrency;
  symbol: string;
  name: string;
  minorUnitName: string;
  decimals: number;
  locale: string;
  /** Approximate reference USD per 1 unit of currency for consolidated reporting */
  usdRate: number;
}

export const CURRENCY_META: Record<SupportedCurrency, CurrencyMeta> = {
  USD: {
    code: 'USD',
    symbol: '$',
    name: 'US Dollar',
    minorUnitName: 'cents',
    decimals: 2,
    locale: 'en-US',
    usdRate: 1,
  },
  EUR: {
    code: 'EUR',
    symbol: '€',
    name: 'Euro',
    minorUnitName: 'cents',
    decimals: 2,
    locale: 'en-IE',
    usdRate: 1.08,
  },
  GBP: {
    code: 'GBP',
    symbol: '£',
    name: 'British Pound',
    minorUnitName: 'pence',
    decimals: 2,
    locale: 'en-GB',
    usdRate: 1.27,
  },
  NGN: {
    code: 'NGN',
    symbol: '₦',
    name: 'Nigerian Naira',
    minorUnitName: 'kobo',
    decimals: 2,
    locale: 'en-NG',
    usdRate: 0.00065,
  },
};

export function isSupportedCurrency(value: string): value is SupportedCurrency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/**
 * Format an integer minor-unit amount (e.g. cents/kobo) for display.
 * Accepts bigint, number, or numeric string.
 */
export function formatMinorUnits(
  amountMinor: bigint | number | string,
  currency: SupportedCurrency | string = DEFAULT_CURRENCY,
): string {
  const code = isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY;
  const meta = CURRENCY_META[code];
  const numeric = typeof amountMinor === 'bigint' ? Number(amountMinor) : Number(amountMinor || 0);
  const major = numeric / 10 ** meta.decimals;

  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency: meta.code,
    minimumFractionDigits: meta.decimals,
    maximumFractionDigits: meta.decimals,
  }).format(major);
}

export function convertToUsdMinor(
  amountMinor: bigint | number | string,
  currency: SupportedCurrency | string,
): number {
  const code = isSupportedCurrency(currency) ? currency : DEFAULT_CURRENCY;
  const numeric = typeof amountMinor === 'bigint' ? Number(amountMinor) : Number(amountMinor || 0);
  return Math.round(numeric * CURRENCY_META[code].usdRate);
}

