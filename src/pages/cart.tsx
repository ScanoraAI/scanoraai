/**
 * Cart Page — ScanoraAI
 *
 * Flow:
 *   1. Express Mode (?express=1 or self-serve cart items):
 *      - Bypasses multi-step password registration wall
 *      - Collects only the customer's email on a single screen
 *      - Opens Razorpay checkout modal directly
 *      - Upon payment success, marks report ID as unlocked in localStorage and
 *        redirects back to /report/<id>?unlocked=1
 *   2. Standard Rebuild Mode ($499+ done-for-you):
 *      - Step 1: Cart review
 *      - Step 2: Account creation/sign-in
 *      - Step 3: Project intake (site URL, notes) + Razorpay checkout
 *      - Redirects to /credentials?order=...
 */
import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  ShoppingCart, ArrowLeft, Trash2, Shield, Lock, User, Mail,
  Phone, Globe, ChevronRight, Loader2, CheckCircle2, LogIn, MapPin,
  Zap, FileText, Sparkles,
} from 'lucide-react';
import { useCart } from '@/contexts/use-cart';
import { openRazorpayCheckout } from '@/lib/razorpay/checkout';
import { trackCheckoutStart } from '@/lib/analytics';
import { useSession } from '@/lib/auth/auth-client';
import { COUNTRIES, DEFAULT_COUNTRY, convertCurrency, formatConvertedMinor, type CountryOption } from '@/lib/razorpay/countries';
import { CART_PRODUCTS } from '@/lib/evidence-labels';

type Step = 'cart' | 'account' | 'details' | 'paying';

interface CreateOrderResponse {
  success: boolean;
  orderId?: string;
  amount?: number;
  currency?: string;
  keyId?: string;
  error?: string;
}

interface VerifyResponse {
  success: boolean;
  orderId?: number;
  razorpayOrderId?: string;
  error?: string;
}

const inputCls =
  'w-full px-4 py-3 rounded-xl text-sm text-white placeholder-gray-500 outline-none transition-all ' +
  'bg-white/5 border border-white/10 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20';

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, clearCart, cartCount, addItem, addToCart } = useCart();
  const { isAuthenticated, session } = useSession();
  const [searchParams] = useSearchParams();

  const hasExpressParam = searchParams.get('express') === '1';
  const reportParam = searchParams.get('report') || (typeof window !== 'undefined' ? sessionStorage.getItem('current_report_id') : null);
  const hasSelfServeItem = cart.some((i) => i.id === 'pro-fix-pdf' || i.id === 'weekly-agency-shield');
  const hasManagedItem = cart.some((i) => i.id === 'starter-rebuild' || i.id === 'growth-rebuild' || i.id === 'agency-rebuild');
  const isExpress = (hasExpressParam || hasSelfServeItem) && !hasManagedItem;

  const [step, setStep] = useState<Step>('cart');
  const [error, setError] = useState<string | null>(null);
  const [authMode, setAuthMode] = useState<'signup' | 'signin'>('signup');

  // Account / Express fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  // Details fields
  const [phone, setPhone] = useState('');
  const [siteUrl, setSiteUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [checkingOut, setCheckingOut] = useState(false);

  // Country / currency selection — defaults to US/USD (cart's base currency)
  const [country, setCountry] = useState<CountryOption>(DEFAULT_COUNTRY);

  // Auto-populate cart in express mode if empty
  useEffect(() => {
    if (cart.length === 0 && hasExpressParam) {
      const defaultItem = CART_PRODUCTS['pro-fix-pdf'];
      if (defaultItem) {
        (addItem || addToCart)({
          id: defaultItem.id,
          name: defaultItem.name,
          price: defaultItem.price,
          currency: defaultItem.currency,
          priceId: defaultItem.priceId,
        });
      }
    }
  }, [cart.length, hasExpressParam, addItem, addToCart]);

  // Pre-fill email from session if logged in
  useEffect(() => {
    if (session?.user?.email && !email) {
      setEmail(session.user.email);
    }
    if (session?.user?.name && !fullName) {
      setFullName(session.user.name);
    }
  }, [session, email, fullName]);

  // Cart prices are USD minor units (cents). Convert per line item for
  // display + Razorpay so INR fixed-price tiers (CART_PRODUCTS.priceINR,
  // e.g. $9 = ₹699) charge the advertised INR amount at any quantity or
  // combination; tiers without a fixed INR price convert at the FX rate.
  const lineMinor = (item: { id: string; price: number; quantity: number }, quantity = item.quantity): number => {
    if (country.currency === 'INR') {
      const fixedINR = CART_PRODUCTS[item.id]?.priceINR;
      if (fixedINR !== undefined) return fixedINR * quantity;
    }
    return convertCurrency(item.price * quantity, country);
  };
  const formatLine = (item: { id: string; price: number; quantity: number }, quantity?: number): string =>
    formatConvertedMinor(lineMinor(item, quantity), country);
  const convertedTotal = cart.reduce((sum, item) => sum + lineMinor(item), 0);
  const formatTotal = (): string => formatConvertedMinor(convertedTotal, country);
  const currency = country.currency;

  // ── EXPRESS CHECKOUT (Single-screen, email only, no password) ─────────────
  const handleExpressCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address to receive your receipt and unlocked access.');
      return;
    }

    setCheckingOut(true);
    setStep('paying');

    const tier = cart.map((i) => i.name).join(' + ') || 'Full Fix Plan + White-Label PDF Export';

    try {
      const checkoutAmount = convertedTotal; // charge exactly the displayed total

      const createRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: checkoutAmount,
          currency,
          receipt: `express_${Date.now()}`,
          notes: {
            customerEmail: email.trim(),
            customerName: fullName.trim() || email.split('@')[0],
            tier,
            reportId: reportParam || '',
            country: country.code,
            countryName: country.name,
            isExpress: 'true',
          },
        }),
      });

      const order = (await createRes.json()) as CreateOrderResponse;
      if (!order.success || !order.orderId || !order.keyId || !order.amount || !order.currency) {
        throw new Error(order.error || 'Failed to initialize payment.');
      }

      trackCheckoutStart(tier);
      const success = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'ScanoraAI',
        description: tier,
        prefill: {
          name: fullName.trim() || undefined,
          email: email.trim(),
          contact: phone.trim() || undefined,
        },
      });

      const verifyRes = await fetch('/api/razorpay/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: success.razorpay_order_id,
          razorpay_payment_id: success.razorpay_payment_id,
          razorpay_signature: success.razorpay_signature,
          customerEmail: email.trim(),
          customerName: fullName.trim() || email.split('@')[0],
          siteUrl: reportParam || email.trim(),
          tier,
          amount: convertedTotal,
          currency,
          country: country.code,
        }),
      });

      const verified = (await verifyRes.json()) as VerifyResponse;
      if (!verified.success) throw new Error(verified.error || 'Payment verification failed.');

      // Mark report as unlocked
      clearCart();
      const targetReport = reportParam || (typeof window !== 'undefined' ? sessionStorage.getItem('last_audit_id') : null);
      if (targetReport) {
        try {
          localStorage.setItem(`unlocked_report_${targetReport}`, 'true');
          sessionStorage.setItem('scanora_last_unlocked', 'true');
        } catch {
          // ignore
        }
        window.location.href = `/report/${encodeURIComponent(targetReport)}?unlocked=1`;
      } else {
        window.location.href = '/dashboard?unlocked=1';
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed.';
      setError(msg === 'cancelled' ? 'Checkout was cancelled.' : msg);
      setCheckingOut(false);
      setStep('cart');
    }
  };

  // ── STANDARD REBUILD FLOW ────────────────────────────────────────────────
  const handleProceedToAccount = () => {
    if (cart.length === 0) return;
    setError(null);
    if (isAuthenticated) {
      if (!email && session?.user?.email) setEmail(session.user.email);
      if (!fullName && session?.user?.name) setFullName(session.user.name);
      setStep('details');
    } else {
      setStep('account');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (authMode === 'signup' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !password.trim()) {
      setError('Email and password are required.');
      return;
    }

    setAuthLoading(true);
    try {
      const endpoint = authMode === 'signup' ? '/api/auth/sign-up/email' : '/api/auth/sign-in/email';
      const body =
        authMode === 'signup'
          ? { name: fullName.trim(), email: email.trim(), password }
          : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { message?: string };
        throw new Error(data.message || (authMode === 'signup' ? 'Sign-up failed.' : 'Sign-in failed. Check your credentials.'));
      }

      setStep('details');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!siteUrl.trim()) {
      setError('Please enter your website URL.');
      return;
    }

    setCheckingOut(true);
    setStep('paying');

    const tier = cart.map((i) => i.name).join(' + ');

    try {
      const checkoutAmount = convertedTotal; // charge exactly the displayed total

      const createRes = await fetch('/api/razorpay/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: checkoutAmount,
          currency,
          receipt: `cart_${Date.now()}`,
          notes: {
            customerEmail: email.trim(),
            customerName: fullName.trim(),
            customerPhone: phone.trim(),
            siteUrl: siteUrl.trim(),
            tier,
            intakeNotes: notes.trim(),
            country: country.code,
            countryName: country.name,
          },
        }),
      });
      const order = (await createRes.json()) as CreateOrderResponse;
      if (!order.success || !order.orderId || !order.keyId || !order.amount || !order.currency) {
        throw new Error(order.error || 'Failed to create order.');
      }

      trackCheckoutStart(tier);
      const success = await openRazorpayCheckout({
        keyId: order.keyId,
        orderId: order.orderId,
        amount: order.amount,
        currency: order.currency,
        name: 'ScanoraAI',
        description: tier,
        prefill: {
          name: fullName.trim(),
          email: email.trim(),
          contact: phone.trim(),
        },
      });

      const verifyRes = await fetch('/api/razorpay/verify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: success.razorpay_order_id,
          razorpay_payment_id: success.razorpay_payment_id,
          razorpay_signature: success.razorpay_signature,
          customerEmail: email.trim(),
          customerName: fullName.trim(),
          customerPhone: phone.trim(),
          siteUrl: siteUrl.trim(),
          tier,
          amount: convertedTotal,
          currency,
          intakeNotes: notes.trim(),
          country: country.code,
        }),
      });
      const verified = (await verifyRes.json()) as VerifyResponse;
      if (!verified.success) throw new Error(verified.error || 'Payment verification failed.');

      clearCart();
      if (reportParam) {
        try {
          localStorage.setItem(`unlocked_report_${reportParam}`, 'true');
        } catch {
          // ignore
        }
      }
      window.location.href = `/credentials?order=${success.razorpay_order_id}`;
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Checkout failed.';
      setError(msg === 'cancelled' ? 'Checkout cancelled. Your cart has been kept.' : msg);
      setCheckingOut(false);
      setStep('details');
    }
  };

  const steps = [
    { id: 'cart', label: 'Cart' },
    { id: 'account', label: 'Account' },
    { id: 'details', label: 'Details' },
  ];
  const stepIndex = steps.findIndex((s) => s.id === step);

  return (
    <div
      className="bx-scope bx-page bx-page--cart min-h-screen py-10 sm:py-12 px-4"
    >
      <Helmet>
        <title>Checkout — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div className="max-w-2xl mx-auto">

        {/* Back link */}
        <Link
          to="/pricing"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-indigo-400 transition-colors mb-8"
        >
          <ArrowLeft size={15} />
          Back to pricing
        </Link>

        {/* Error banner */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mb-6 px-4 py-3 rounded-xl text-sm text-red-300 border border-red-500/30"
              style={{ background: 'rgba(239,68,68,0.08)' }}
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── EXPRESS CHECKOUT VIEW (Bypasses password wall) ── */}
        {isExpress && step !== 'paying' ? (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl p-6 sm:p-8 border border-white/10"
            style={{
              background: 'linear-gradient(160deg, rgba(0,229,255,0.06) 0%, rgba(99,102,241,0.06) 50%, rgba(8,11,17,0.98) 100%)',
              boxShadow: '0 0 50px rgba(0,242,254,0.12), 0 20px 60px rgba(0,0,0,0.6)',
            }}
          >
            {/* Header Badge */}
            <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white"
                style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
              >
                <Zap size={11} fill="white" /> Express Razorpay Checkout
              </span>
              <span className="text-xs text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 size={12} /> Instant Report Unlock
              </span>
            </div>

            <h1 className="bx-display text-3xl sm:text-4xl text-white mb-2">
              {cart[0]?.name || 'Unlock Full Fix Plan + White-Label PDF Export'}
            </h1>
            <p className="text-xs text-gray-400 mb-6 leading-relaxed">
              No password or account creation required. Simply provide your email to receive your receipt and instant access.
            </p>

            {/* Target report pill if present */}
            {reportParam && (
              <div
                className="mb-6 px-3.5 py-2.5 rounded-xl border flex items-center justify-between text-xs"
                style={{ background: 'rgba(0,229,255,0.05)', borderColor: 'rgba(0,229,255,0.2)' }}
              >
                <span className="text-gray-400">Target Audit Report:</span>
                <span className="font-mono text-cyan-300 font-bold truncate max-w-[240px]">{reportParam}</span>
              </div>
            )}

            {/* Cart summary list */}
            <div className="space-y-3 mb-6">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between p-4 rounded-xl border border-white/8"
                  style={{ background: 'rgba(255,255,255,0.02)' }}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.3)' }}
                    >
                      <FileText size={18} className="text-cyan-400" />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{item.name}</p>
                      <p className="text-xs text-gray-400">Instant unlock via Razorpay</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-base font-black text-white">{formatLine(item)}</span>
                  </div>
                </div>
              ))}
            </div>

            {/* Express form */}
            <form onSubmit={handleExpressCheckout} className="space-y-4">
              {/* Country selector */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <MapPin size={12} className="text-cyan-400" />
                  Billing country &amp; currency
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base pointer-events-none">
                    {country.flag}
                  </span>
                  <select
                    value={country.code}
                    onChange={(e) => {
                      const next = COUNTRIES.find((c) => c.code === e.target.value);
                      if (next) setCountry(next);
                    }}
                    className={inputCls + ' pl-11 pr-10 appearance-none cursor-pointer'}
                  >
                    {COUNTRIES.map((c) => (
                      <option key={c.code} value={c.code} style={{ background: '#080B11', color: '#fff' }}>
                        {c.name} — {c.currency} ({c.symbol})
                      </option>
                    ))}
                  </select>
                  <ChevronRight
                    size={14}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 rotate-90 pointer-events-none"
                  />
                </div>
              </div>

              {/* Email only */}
              <div>
                <label className="block text-xs font-medium text-gray-400 mb-1.5 flex items-center gap-1.5">
                  <Mail size={12} className="text-cyan-400" />
                  Your email address (for receipt &amp; report access)
                </label>
                <div className="relative">
                  <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                  <input
                    type="email"
                    placeholder="you@company.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className={inputCls + ' pl-10'}
                    required
                  />
                </div>
              </div>

              {/* Total Due */}
              <div
                className="flex items-center justify-between p-4 rounded-xl border border-white/10"
                style={{ background: 'rgba(255,255,255,0.03)' }}
              >
                <div>
                  <span className="text-xs text-gray-400 block">Total Due</span>
                  <span className="text-xs text-gray-500">Includes the full fix plan &amp; PDF</span>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-black text-white">{formatTotal()}</span>
                </div>
              </div>

              {/* Submit Razorpay */}
              <button
                type="submit"
                disabled={checkingOut}
                className="w-full py-4 rounded-xl font-black text-sm text-white flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                style={{
                  background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)',
                  boxShadow: '0 0 30px rgba(0,242,254,0.4)',
                }}
              >
                {checkingOut ? (
                  <><Loader2 size={16} className="animate-spin" /> Connecting to Razorpay…</>
                ) : (
                  <><Lock size={15} /> Pay {formatTotal()} with Razorpay →</>
                )}
              </button>

              <div className="flex items-center justify-center gap-4 pt-2 text-[11px] text-gray-500">
                <span className="flex items-center gap-1"><Shield size={11} className="text-emerald-400" /> Razorpay 256-bit Secure</span>
                <span>•</span>
                <span>Instant PDF Download</span>
              </div>
            </form>
          </motion.div>
        ) : (
          <>
            {/* Step progress for standard rebuild plans */}
            {step !== 'paying' && (
              <div className="flex items-center gap-2 mb-10">
                {steps.map((s, i) => (
                  <div key={s.id} className="flex items-center gap-2">
                    <div
                      className="flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold transition-all"
                      style={{
                        background: i <= stepIndex ? '#6366f1' : 'rgba(255,255,255,0.06)',
                        color: i <= stepIndex ? '#fff' : '#6b7280',
                      }}
                    >
                      {i < stepIndex ? <CheckCircle2 size={14} /> : i + 1}
                    </div>
                    <span
                      className="text-sm font-medium transition-colors"
                      style={{ color: i <= stepIndex ? '#e2e8f0' : '#6b7280' }}
                    >
                      {s.label}
                    </span>
                    {i < steps.length - 1 && (
                      <div
                        className="w-8 h-px mx-1 transition-all"
                        style={{ background: i < stepIndex ? '#6366f1' : 'rgba(255,255,255,0.1)' }}
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <AnimatePresence mode="wait">
              {/* ── STEP 1: CART ── */}
              {step === 'cart' && (
                <motion.div key="cart" initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }}>
                  <div className="flex items-center gap-3 mb-6">
                    <ShoppingCart size={22} className="text-indigo-400" />
                    <h1 className="bx-display text-3xl sm:text-4xl text-white">Your cart</h1>
                    <span className="ml-auto text-sm text-gray-400">{cartCount} {cartCount === 1 ? 'item' : 'items'}</span>
                  </div>

                  {cart.length === 0 ? (
                    <div
                      className="rounded-2xl p-16 text-center border border-white/8"
                      style={{ background: 'rgba(255,255,255,0.03)' }}
                    >
                      <ShoppingCart size={48} className="text-gray-600 mx-auto mb-4" />
                      <h2 className="text-lg font-semibold text-white mb-2">Your cart is empty</h2>
                      <p className="text-gray-400 mb-6 text-sm">Choose a plan to get started.</p>
                      <Link
                        to="/pricing"
                        className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold text-white"
                        style={{ background: '#6366f1' }}
                      >
                        View plans <ChevronRight size={14} />
                      </Link>
                    </div>
                  ) : (
                    <>
                      <div
                        className="rounded-2xl overflow-hidden border border-white/8 mb-4"
                        style={{ background: 'rgba(255,255,255,0.03)' }}
                      >
                        {cart.map((item, i) => (
                          <div
                            key={item.id}
                            className="flex items-center gap-4 px-6 py-5"
                            style={{ borderTop: i > 0 ? '1px solid rgba(255,255,255,0.06)' : 'none' }}
                          >
                            <div
                              className="w-14 h-14 rounded-xl flex items-center justify-center shrink-0"
                              style={{ background: 'rgba(99,102,241,0.15)' }}
                            >
                              <Shield size={22} className="text-indigo-400" />
                            </div>

                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-white">{item.name}</p>
                              <p className="text-sm text-gray-400">{formatLine(item, 1)} one-time</p>
                            </div>

                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-colors border border-white/10 hover:border-white/20"
                              >
                                −
                              </button>
                              <span className="w-6 text-center text-white font-semibold text-sm">{item.quantity}</span>
                              <button
                                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white transition-colors border border-white/10 hover:border-white/20"
                              >
                                +
                              </button>
                            </div>

                            <p className="font-bold text-white min-w-[80px] text-right">
                              {formatLine(item)}
                            </p>

                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="p-2 text-gray-600 hover:text-red-400 transition-colors"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div
                        className="rounded-2xl p-6 border border-white/8 mb-4"
                        style={{ background: 'rgba(255,255,255,0.03)' }}
                      >
                        <div className="flex justify-between text-sm text-gray-400 mb-3">
                          <span>Subtotal ({cartCount} {cartCount === 1 ? 'item' : 'items'})</span>
                          <span>{formatTotal()}</span>
                        </div>
                        <div
                          className="flex justify-between text-lg font-bold text-white pt-3"
                          style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }}
                        >
                          <span>Total</span>
                          <span>{formatTotal()}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-6 mb-6 text-xs text-gray-500">
                        <span className="flex items-center gap-1.5"><Lock size={12} className="text-indigo-400" /> Secure checkout</span>
                        <span className="flex items-center gap-1.5"><Shield size={12} className="text-indigo-400" /> 30-day rebuild guarantee</span>
                      </div>

                      <button
                        onClick={handleProceedToAccount}
                        className="w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        Proceed to checkout <ChevronRight size={16} />
                      </button>

                      <button
                        onClick={clearCart}
                        className="w-full mt-3 py-2 text-xs text-gray-600 hover:text-red-400 transition-colors"
                      >
                        Clear cart
                      </button>
                    </>
                  )}
                </motion.div>
              )}

              {/* ── STEP 2: ACCOUNT ── */}
              {step === 'account' && (
                <motion.div key="account" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div
                    className="rounded-2xl p-8 border border-white/8"
                    style={{ background: 'rgba(255,255,255,0.03)' }}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <User size={20} className="text-indigo-400" />
                      <h2 className="text-xl font-bold text-white">
                        {authMode === 'signup' ? 'Create your account' : 'Sign in to your account'}
                      </h2>
                    </div>
                    <p className="text-sm text-gray-400 mb-8">
                      {authMode === 'signup'
                        ? 'You will use this account to track your rebuild progress.'
                        : 'Welcome back. Sign in to continue with your purchase.'}
                    </p>

                    <form onSubmit={handleAuth} className="space-y-4">
                      {authMode === 'signup' && (
                        <div className="relative">
                          <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                          <input
                            type="text"
                            placeholder="Full name"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                            className={inputCls + ' pl-10'}
                            required
                          />
                        </div>
                      )}

                      <div className="relative">
                        <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input
                          type="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          className={inputCls + ' pl-10'}
                          required
                        />
                      </div>

                      <div className="relative">
                        <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input
                          type="password"
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          className={inputCls + ' pl-10'}
                          required
                          minLength={8}
                        />
                      </div>

                      <button
                        type="submit"
                        disabled={authLoading}
                        className="w-full py-3.5 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        {authLoading ? (
                          <><Loader2 size={16} className="animate-spin" /> {authMode === 'signup' ? 'Creating account…' : 'Signing in…'}</>
                        ) : authMode === 'signup' ? (
                          <><User size={16} /> Create account &amp; continue</>
                        ) : (
                          <><LogIn size={16} /> Sign in &amp; continue</>
                        )}
                      </button>
                    </form>

                    <p className="text-center text-sm text-gray-500 mt-6">
                      {authMode === 'signup' ? (
                        <>Already have an account?{' '}
                          <button onClick={() => { setAuthMode('signin'); setError(null); }} className="text-indigo-400 hover:text-indigo-300 font-medium">
                            Sign in
                          </button>
                        </>
                      ) : (
                        <>Don't have an account?{' '}
                          <button onClick={() => { setAuthMode('signup'); setError(null); }} className="text-indigo-400 hover:text-indigo-300 font-medium">
                            Create one
                          </button>
                        </>
                      )}
                    </p>

                    <button
                      onClick={() => { setStep('cart'); setError(null); }}
                      className="w-full mt-4 py-2 text-xs text-gray-600 hover:text-gray-400 transition-colors flex items-center justify-center gap-1"
                    >
                      <ArrowLeft size={12} /> Back to cart
                    </button>
                  </div>
                </motion.div>
              )}

              {/* ── STEP 3: DETAILS ── */}
              {step === 'details' && (
                <motion.div key="details" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
                  <div
                    className="rounded-2xl p-8 border border-white/8"
                    style={{ background: 'rgba(255,255,255,0.03)' }}
                  >
                    <div className="flex items-center gap-3 mb-2">
                      <Globe size={20} className="text-indigo-400" />
                      <h2 className="text-xl font-bold text-white">Your project details</h2>
                    </div>
                    <p className="text-sm text-gray-400 mb-8">
                      Tell us about the site you want us to optimize.
                    </p>

                    <form onSubmit={handleCheckout} className="space-y-4">
                      <div>
                        <label className="block text-xs font-medium text-gray-400 mb-2 ml-1 flex items-center gap-1.5">
                          <MapPin size={12} className="text-indigo-400" />
                          Billing country &amp; currency
                        </label>
                        <div className="relative">
                          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-base pointer-events-none">
                            {country.flag}
                          </span>
                          <select
                            value={country.code}
                            onChange={(e) => {
                              const next = COUNTRIES.find((c) => c.code === e.target.value);
                              if (next) setCountry(next);
                            }}
                            className={inputCls + ' pl-11 pr-10 appearance-none cursor-pointer'}
                          >
                            {COUNTRIES.map((c) => (
                              <option key={c.code} value={c.code} style={{ background: '#080B11', color: '#fff' }}>
                                {c.name} — {c.currency} ({c.symbol})
                              </option>
                            ))}
                          </select>
                          <ChevronRight
                            size={14}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-gray-500 rotate-90 pointer-events-none"
                          />
                        </div>
                      </div>

                      <div className="relative">
                        <Globe size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input
                          type="url"
                          placeholder="Your website URL (e.g. https://example.com)"
                          value={siteUrl}
                          onChange={(e) => setSiteUrl(e.target.value)}
                          className={inputCls + ' pl-10'}
                          required
                        />
                      </div>

                      <div className="relative">
                        <Phone size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-500 pointer-events-none" />
                        <input
                          type="tel"
                          placeholder="Phone number (optional)"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          className={inputCls + ' pl-10'}
                        />
                      </div>

                      <textarea
                        placeholder="Any notes for us? (optional)"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        rows={3}
                        className={inputCls}
                        style={{ resize: 'none' }}
                      />

                      <button
                        type="submit"
                        disabled={checkingOut}
                        className="w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-all hover:opacity-90 disabled:opacity-50"
                        style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
                      >
                        {checkingOut ? (
                          <><Loader2 size={16} className="animate-spin" /> Opening payment…</>
                        ) : (
                          <><Lock size={15} /> Pay {formatTotal()} securely</>
                        )}
                      </button>
                    </form>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}

        {/* ── PAYING SPINNER ── */}
        {step === 'paying' && (
          <motion.div
            key="paying"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center py-24"
          >
            <Loader2 size={48} className="text-cyan-400 animate-spin mx-auto mb-6" />
            <h2 className="text-xl font-bold text-white mb-2">Opening secure Razorpay window…</h2>
            <p className="text-sm text-gray-400">Complete payment in the Razorpay modal to unlock your report.</p>
          </motion.div>
        )}

      </div>
    </div>
  );
}
