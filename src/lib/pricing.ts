/**
 * Server-side checkout pricing — the single source of truth for what a
 * checkout may cost.
 *
 * The client only ever names plans and a country. The amount, currency and
 * label are derived here, from CART_PRODUCTS (the same table the marketing
 * pages read) and the country FX table, so a forged request body cannot
 * change what Razorpay is asked to charge.
 */
import { CART_PRODUCTS, type CartProduct } from './evidence-labels';
import { COUNTRIES, DEFAULT_COUNTRY, convertCurrency, type CountryOption } from './razorpay/countries';

/** Plans a customer is allowed to buy. Anything else is rejected. */
export const CHECKOUT_PLAN_IDS = [
  'pro-fix-pdf',
  'weekly-agency-shield',
  'starter-rebuild',
  'full-rebuild',
] as const;

export type CheckoutPlanId = (typeof CHECKOUT_PLAN_IDS)[number];

export function isCheckoutPlanId(value: unknown): value is CheckoutPlanId {
  return typeof value === 'string' && (CHECKOUT_PLAN_IDS as readonly string[]).includes(value);
}

export function findCountry(code: unknown): CountryOption {
  const wanted = typeof code === 'string' ? code.trim().toUpperCase() : '';
  return COUNTRIES.find((c) => c.code === wanted) ?? DEFAULT_COUNTRY;
}

export interface ResolvedCheckout {
  planIds: CheckoutPlanId[];
  label: string;
  amountMinor: number;
  currency: string;
  country: CountryOption;
}

export type CheckoutResult =
  | { ok: true; value: ResolvedCheckout }
  | { ok: false; error: string };

/** Resolve a requested basket to an amount the server is willing to charge. */
export function resolveCheckout(planIdsRaw: unknown, countryCode: unknown): CheckoutResult {
  if (!Array.isArray(planIdsRaw) || planIdsRaw.length === 0) {
    return { ok: false, error: 'planIds must be a non-empty array' };
  }
  if (planIdsRaw.length > 3) {
    return { ok: false, error: 'At most 3 plans per checkout' };
  }
  const ids: CheckoutPlanId[] = [];
  for (const raw of planIdsRaw) {
    if (!isCheckoutPlanId(raw)) return { ok: false, error: 'Unknown plan' };
    if (ids.includes(raw)) return { ok: false, error: 'Duplicate plan' };
    ids.push(raw);
  }

  const country = findCountry(countryCode);
  let amountMinor = 0;
  const names: string[] = [];
  for (const id of ids) {
    const product: CartProduct | undefined = CART_PRODUCTS[id];
    if (!product) return { ok: false, error: 'Unknown plan' };
    amountMinor += convertCurrency(product.price, country);
    names.push(product.name);
  }
  if (!Number.isInteger(amountMinor) || amountMinor < 100) {
    return { ok: false, error: 'Computed amount is not a valid charge' };
  }

  return {
    ok: true,
    value: { planIds: ids, label: names.join(' + '), amountMinor, currency: country.currency, country },
  };
}
