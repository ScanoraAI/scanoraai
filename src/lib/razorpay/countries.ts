/**
 * Country → currency mapping + USD-base FX rates for Razorpay.
 *
 * Razorpay International accepts ~100 currencies; we expose the most common
 * ones used by ScanoraAI customers. Rates are static approximations refreshed
 * manually — we charge in the customer's chosen currency so they never get a
 * "currency not supported" error from Razorpay.
 *
 * USD is the base. Amounts in PRODUCTS are stored in USD minor units (cents),
 * convertCurrency() multiplies by the rate and re-rounds to the destination
 * currency's minor unit.
 */

export interface CountryOption {
  /** ISO 3166-1 alpha-2 */
  code: string;
  name: string;
  /** ISO 4217 currency code Razorpay accepts */
  currency: string;
  /** Symbol shown next to the converted price */
  symbol: string;
  /** Multiplier from USD → this currency (1 USD = rate units) */
  usdRate: number;
  /** flag emoji for the picker */
  flag: string;
}

/**
 * Curated list — covers the top markets Razorpay International serves.
 * Sorted by popularity for ScanoraAI's customer base (US + India first).
 */
export const COUNTRIES: CountryOption[] = [
  { code: 'US', name: 'United States',     currency: 'USD', symbol: '$',    usdRate: 1,      flag: '🇺🇸' },
  { code: 'IN', name: 'India',             currency: 'INR', symbol: '₹',    usdRate: 83,     flag: '🇮🇳' },
  { code: 'GB', name: 'United Kingdom',    currency: 'GBP', symbol: '£',    usdRate: 0.79,   flag: '🇬🇧' },
  { code: 'CA', name: 'Canada',            currency: 'CAD', symbol: 'CA$',  usdRate: 1.36,   flag: '🇨🇦' },
  { code: 'AU', name: 'Australia',         currency: 'AUD', symbol: 'A$',   usdRate: 1.52,   flag: '🇦🇺' },
  { code: 'EU', name: 'European Union',    currency: 'EUR', symbol: '€',    usdRate: 0.92,   flag: '🇪🇺' },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', symbol: 'د.إ', usdRate: 3.67, flag: '🇦🇪' },
  { code: 'SG', name: 'Singapore',         currency: 'SGD', symbol: 'S$',   usdRate: 1.34,   flag: '🇸🇬' },
  { code: 'NZ', name: 'New Zealand',       currency: 'NZD', symbol: 'NZ$',  usdRate: 1.64,   flag: '🇳🇿' },
  { code: 'CH', name: 'Switzerland',       currency: 'CHF', symbol: 'CHF',  usdRate: 0.88,   flag: '🇨🇭' },
  { code: 'JP', name: 'Japan',             currency: 'JPY', symbol: '¥',    usdRate: 156,    flag: '🇯🇵' },
  { code: 'HK', name: 'Hong Kong',         currency: 'HKD', symbol: 'HK$',  usdRate: 7.81,   flag: '🇭🇰' },
  { code: 'MY', name: 'Malaysia',          currency: 'MYR', symbol: 'RM',   usdRate: 4.7,    flag: '🇲🇾' },
  { code: 'ZA', name: 'South Africa',      currency: 'ZAR', symbol: 'R',    usdRate: 18.5,   flag: '🇿🇦' },
  { code: 'SA', name: 'Saudi Arabia',      currency: 'SAR', symbol: 'ر.س',  usdRate: 3.75,   flag: '🇸🇦' },
];

export const DEFAULT_COUNTRY: CountryOption = COUNTRIES[0]!;

/** Currencies where the "minor unit" is the same as the major (no cents) */
const ZERO_DECIMAL = new Set(['JPY']);

/**
 * Convert an amount in USD minor units (cents) → target currency's minor units.
 * Rounded to whole minor units so Razorpay never sees fractional paise.
 */
export function convertCurrency(usdMinor: number, target: CountryOption): number {
  const usdMajor = usdMinor / 100;
  const targetMajor = usdMajor * target.usdRate;
  const targetMinor = ZERO_DECIMAL.has(target.currency)
    ? Math.round(targetMajor)            // JPY: amount IS the minor unit
    : Math.round(targetMajor * 100);     // everything else: ×100 for cents/paise
  return targetMinor;
}

/** Pretty display for a converted amount, e.g. "₹41,500" or "€460.50" */
export function formatConverted(usdMinor: number, target: CountryOption): string {
  const minor = convertCurrency(usdMinor, target);
  const major = ZERO_DECIMAL.has(target.currency) ? minor : minor / 100;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: ZERO_DECIMAL.has(target.currency) ? 0 : 2,
    maximumFractionDigits: ZERO_DECIMAL.has(target.currency) ? 0 : 2,
  }).format(major);
  return `${target.symbol}${formatted}`;
}
