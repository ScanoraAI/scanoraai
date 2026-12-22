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
 *
 * Exception — INR fixed pricing: tiers with an advertised fixed INR price
 * (CART_PRODUCTS.priceINR in evidence-labels, the single source of truth,
 * e.g. $9 = ₹699, $29 = ₹2,499) are charged exactly that amount in INR,
 * never the FX conversion ($9 × 83 = ₹747). Tiers without a fixed INR
 * price (e.g. $499 "INR equiv. at checkout") still convert at the rate.
 * All other currencies always convert at their rate.
 */

import { CART_PRODUCTS } from '../evidence-labels';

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
 * Fixed INR prices (paise) keyed by USD minor units, derived from
 * CART_PRODUCTS so the advertised INR price and the charged INR amount
 * can never drift apart. Only exact single-tier amounts match here;
 * cart.tsx prices line items individually (quantity/combinations) via
 * each product's priceINR.
 */
const FIXED_INR_MINOR_BY_USD_MINOR: ReadonlyMap<number, number> = new Map(
  Object.values(CART_PRODUCTS)
    .filter((p) => p.priceINR !== undefined)
    .map((p) => [p.price, p.priceINR!] as const),
);

/**
 * Convert an amount in USD minor units (cents) → target currency's minor units.
 * Rounded to whole minor units so Razorpay never sees fractional paise.
 * INR amounts matching a fixed-price tier return the advertised fixed
 * INR price instead of the FX conversion.
 */
export function convertCurrency(usdMinor: number, target: CountryOption): number {
  if (target.currency === 'INR') {
    const fixed = FIXED_INR_MINOR_BY_USD_MINOR.get(usdMinor);
    if (fixed !== undefined) return fixed;
  }
  const usdMajor = usdMinor / 100;
  const targetMajor = usdMajor * target.usdRate;
  const targetMinor = ZERO_DECIMAL.has(target.currency)
    ? Math.round(targetMajor)            // JPY: amount IS the minor unit
    : Math.round(targetMajor * 100);     // everything else: ×100 for cents/paise
  return targetMinor;
}

/** Pretty display for an amount already in the target currency's minor units. */
export function formatConvertedMinor(minor: number, target: CountryOption): string {
  const major = ZERO_DECIMAL.has(target.currency) ? minor : minor / 100;
  // Whole-rupee INR amounts display as advertised ("₹699", not "₹699.00").
  const fractionDigits =
    ZERO_DECIMAL.has(target.currency) || (target.currency === 'INR' && minor % 100 === 0) ? 0 : 2;
  const formatted = new Intl.NumberFormat('en-US', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(major);
  return `${target.symbol}${formatted}`;
}

/** Pretty display for a converted amount, e.g. "₹41,417" or "€460.50" */
export function formatConverted(usdMinor: number, target: CountryOption): string {
  return formatConvertedMinor(convertCurrency(usdMinor, target), target);
}
