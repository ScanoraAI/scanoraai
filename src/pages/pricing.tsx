import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircle2, Minus, Zap, ArrowRight, Shield,
  Sparkles, BarChart2, Wrench, ChevronDown,
  FileText,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { trackPricingCTA } from '@/lib/analytics';
import { siteClaims } from '@/lib/site-claims';
import { CART_PRODUCTS, PRICING } from '@/lib/evidence-labels';

// ── Plans ─────────────────────────────────────────────────────────────────────

interface Plan {
  name: string;
  price: string;
  priceNote: string;
  description: string;
  color: string;
  cardBg: string;
  border: string;
  badge?: string;
  highlight?: boolean;
  cta: string;
  ctaAction: 'audit' | 'cart';
  productId?: string;
  icon: React.ElementType;
  features: string[];
}

const plans: Plan[] = [
  {
    name: 'Free Audit',
    price: '$0',
    priceNote: 'forever free',
    description: 'Instant diagnostic audit with Lighthouse scores taken as the median of up to 5 runs, Core Web Vitals, and your top 3 highest-priority fixes.',
    color: '#60a5fa',
    cardBg: 'linear-gradient(160deg, rgba(37,99,235,0.18) 0%, rgba(29,78,216,0.10) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(96,165,250,0.35)',
    cta: 'Run Free Audit',
    ctaAction: 'audit',
    icon: BarChart2,
    features: [
      '5-run PSI median score',
      '4 category gauges (SEO, Perf, UX, Design)',
      'Top 3 Recommended Fixes with AI code',
      'Core Web Vitals diagnostic (LCP, CLS, TBT; INP when CrUX field data exists)',
      '18 verified signals (10 APIs + 5 parsers + 3 probes)',
      'Shareable web report link',
    ],
  },
  {
    name: 'Full Fix Plan + PDF',
    price: '$9',
    priceNote: `one-time · ${PRICING.proFixPdf.labelINR}`,
    description: 'Instant self-serve unlock for developers and site owners who want the complete fix plan and client-ready export.',
    color: '#22d3ee',
    cardBg: 'linear-gradient(160deg, rgba(0,229,255,0.18) 0%, rgba(99,102,241,0.14) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(34,211,238,0.55)',
    badge: 'POPULAR',
    highlight: true,
    cta: 'Unlock Full Fix Plan — $9',
    ctaAction: 'cart',
    productId: 'pro-fix-pdf',
    icon: FileText,
    features: [
      'Everything in Free Audit',
      'Full issue action plan unlocked',
      'Client-ready PDF report export',
      'Raw JSON & PageSpeed diagnostic payloads',
      'Copy-paste code fixes with selector targets',
      'Instant access — no password needed',
    ],
  },
  {
    name: 'Weekly Shield + Agency Pass',
    price: '$29',
    priceNote: `/month · ${PRICING.weeklyAgencyShield.labelINR}/mo`,
    description: 'Automated weekly health audits, score regression alerts, and unlimited client-ready PDF reports for freelancers & agencies.',
    color: '#a78bfa',
    cardBg: 'linear-gradient(160deg, rgba(167,99,241,0.22) 0%, rgba(126,34,206,0.12) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(167,139,250,0.42)',
    badge: 'Agency Pass',
    cta: 'Start Weekly Shield — $29/mo',
    ctaAction: 'cart',
    productId: 'weekly-agency-shield',
    icon: Sparkles,
    features: [
      'Everything in Full Fix Plan + PDF',
      'Automated weekly audits & regression alerts',
      'Unlimited client-ready PDF reports',
      'Shareable audit report link',
      'Priority email & developer chat support',
    ],
  },
  {
    name: 'Site Optimization (one-time)',
    price: '$499',
    priceNote: 'one-time project · not a monthly retainer · INR equiv. at checkout',
    description: 'Done-for-you optimization on your existing site — fixing the top SEO, performance, and UX issues from your audit.',
    color: '#34d399',
    cardBg: 'linear-gradient(160deg, rgba(16,185,129,0.20) 0%, rgba(5,150,105,0.10) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(52,211,153,0.38)',
    badge: 'Done For You',
    cta: 'Get Started — $499',
    ctaAction: 'cart',
    productId: 'starter-rebuild',
    icon: Wrench,
    features: [
      'Everything in Full Fix Plan + PDF',
      'Top 10 issues fixed directly on your existing site',
      'Core Web Vitals tuning & on-page SEO tuning',
      'Mobile responsiveness fixes',
      `Delivered in ${siteClaims.speed.deliveryWindowOptimization}`,
      'One round of revisions + post-fix audit report',
    ],
  },
];

// ── Comparison table ──────────────────────────────────────────────────────────

type CellVal = boolean | string;

interface CompareRow {
  feature: string;
  free: CellVal;
  fixPlan: CellVal;
  shield: CellVal;
  optimization: CellVal;
}

const compareRows: CompareRow[] = [
  { feature: 'PSI performance score, median of up to 5 runs', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: '4 Category score gauges (SEO/Perf/UX/Design)', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: 'Top 3 Recommended Fixes with AI code', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: 'Full issue action plan unlocked', free: false, fixPlan: true, shield: true, optimization: true },
  { feature: 'Client-ready PDF report export', free: false, fixPlan: '1 Report', shield: 'Unlimited', optimization: true },
  { feature: 'Raw JSON & PSI diagnostic payloads', free: false, fixPlan: true, shield: true, optimization: true },
  { feature: 'Weekly monitoring & score regression alerts', free: false, fixPlan: false, shield: true, optimization: false },
  { feature: 'Issues fixed directly on your site for you', free: false, fixPlan: false, shield: false, optimization: 'Top 10' },
  { feature: 'Turnaround time', free: 'Instant', fixPlan: 'Instant', shield: 'Instant', optimization: '5 days' },
  { feature: 'Post-fix verification audit', free: false, fixPlan: false, shield: true, optimization: true },
];

// ── FAQ ───────────────────────────────────────────────────────────────────────

const faqs = [
  {
    q: 'What is included in the $9 Full Fix Plan + PDF?',
    a: 'You get immediate access to every issue identified by the 18-signal audit, complete with copy-paste code snippets, affected selectors, raw PageSpeed Insights diagnostics, and a client-ready PDF report.',
  },
  {
    q: 'How does the express checkout work?',
    a: 'Self-serve tiers ($9 and $29) bypass account registration walls. Simply enter your email address and complete payment via Razorpay. Your report unlocks instantly.',
  },
  {
    q: 'What is the Weekly Shield plan?',
    a: 'Built for freelancers and active site managers. ScanoraAI runs an automated audit every 7 days, alerts you if Core Web Vitals or SEO scores regress, and lets you generate unlimited client-ready PDF reports.',
  },
  {
    q: 'What is the $499 Site Optimization service?',
    a: 'A one-time, done-for-you project: the top 10 highest-impact SEO, Core Web Vitals and UX issues from your audit are fixed directly on your existing site, delivered in 5 business days, with one revision round and a post-fix audit report. It is a single project fee, not a monthly retainer, and it is separate from the monthly managed infrastructure plans on our services site.',
  },
  {
    q: 'Is the Free Audit really free?',
    a: 'Yes. The audit is free, forever, with no credit card required. You get the Lighthouse score (median of up to 5 runs), all 4 category gauges, and your Top 3 Recommended Fixes at no cost.',
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function Cell({ value, featured = false }: { value: CellVal; featured?: boolean }) {
  if (value === true) {
    return <CheckCircle2 size={16} style={{ color: featured ? '#22d3ee' : '#34d399' }} className="mx-auto" />;
  }
  if (value === false) {
    return <Minus size={14} style={{ color: 'rgba(148,163,184,0.3)' }} className="mx-auto" />;
  }
  return (
    <span className="text-xs font-bold tabular-nums" style={{ color: featured ? '#e0f2fe' : '#cbd5e1' }}>
      {value}
    </span>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const navigate = useNavigate();
  const { clearCart, addItem, addToCart } = useCart();

  function handleCta(plan: Plan) {
    trackPricingCTA(plan.name.toLowerCase().replace(/\s+/g, '-'));
    if (plan.ctaAction === 'audit') {
      window.location.href = '/#hero-input';
      return;
    }
    if (plan.productId && CART_PRODUCTS[plan.productId]) {
      clearCart();
      const product = CART_PRODUCTS[plan.productId];
      (addItem || addToCart)({
        id: product.id,
        name: product.name,
        price: product.price,
        currency: product.currency,
        priceId: product.priceId,
      });
      navigate('/cart?express=1');
      return;
    }
    navigate('/cart?express=1');
  }

  return (
    <main className="bx-scope min-h-screen" style={{ background: 'var(--bx-bg)' }}>
      <Helmet>
        <title>Pricing — ScanoraAI | Free Audit, $9 Fix Plan, $29/mo Monitoring, $499 One-Time Site Fix</title>
        <meta name="description" content="Free AI website audit ($0), instant Fix Plan + PDF ($9 one-time), Weekly Shield ($29/mo), and Site Optimization ($499 one-time project). Every card states whether it is free, one-time or monthly. Powered by Razorpay." />
        <link rel="canonical" href="https://scanoraai.com/pricing" />
        <meta property="og:title" content="Pricing — ScanoraAI" />
        <meta property="og:description" content="Free AI website audit ($0) to Full Fix Plan ($9) and Site Optimization ($499)." />
        <meta property="og:url" content="https://scanoraai.com/pricing" />
        <meta property="og:type" content="website" />
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          "serviceType": "Website audit and optimization",
          "provider": {
            "@type": "Organization",
            "name": "ScanoraAI",
            "url": "https://scanoraai.com",
          },
          "areaServed": "Worldwide",
          "url": "https://scanoraai.com/pricing",
          "offers": [
            {
              "@type": "Offer",
              "name": "Free AI website audit",
              "price": "0",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              "name": "Full Fix Plan + PDF Report",
              "price": "9",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              "name": "Weekly Score Shield",
              "price": "29",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              "name": "Site Optimization (one-time project)",
              "price": "499",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
          ],
        })}</script>
      </Helmet>

      {/* ── Hero ── */}
      <section className="relative pt-14 sm:pt-20 pb-12 sm:pb-14 px-4 sm:px-6 overflow-hidden">
        <div className="bx-aurora" aria-hidden="true">
          <div className="bx-aurora-blob bx-aurora-1" />
          <div className="bx-aurora-blob bx-aurora-2" />
        </div>
        <div className="bx-grid-bg" aria-hidden="true" />
        <div
          aria-hidden="true"
          className="bx-mega-ghost"
          style={{
            fontSize: 'clamp(7rem, 23vw, 21rem)',
            top: '0.12em',
            left: '50%',
            transform: 'translateX(-50%)',
          }}
        >
          PRICING
        </div>

        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="max-w-4xl">
            <span className="bx-eyebrow bx-eyebrow-cyan mb-5">
              <Sparkles size={12} /> Solo-Built in India · Transparent Pricing
            </span>
            <h1
              className="bx-display mb-5"
              style={{ fontSize: 'clamp(3.6rem, 8.6vw, 7.6rem)', color: '#f8fafc' }}
            >
              Audit free.{' '}
              <span className="bx-grad-shimmer">Fix at your pace.</span>
            </h1>
            <p className="text-base sm:text-xl max-w-2xl leading-relaxed mb-8" style={{ color: '#c7d2e8' }}>
              Start with a free 18-signal audit. Unlock the complete fix plan &amp; PDF for $9 once, monitor weekly for $29/mo, or book the $499 one-time Site Optimization. Each card says whether it is free, one-time or monthly — nothing here is a subscription unless it says /mo.
            </p>
          </div>

          {/* Assurance pills */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {[
              { label: 'Instant Razorpay checkout', color: '#22d3ee' },
              { label: 'No password for $9 unlock', color: '#818cf8' },
              { label: '18 verified signals', color: '#34d399' },
              { label: 'Fixes ranked by impact', color: '#fbbf24' },
            ].map((item) => (
              <span
                key={item.label}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-semibold"
                style={{
                  background: 'rgba(13, 19, 38, 0.85)',
                  border: '1px solid rgba(124, 140, 255, 0.24)',
                  color: '#e2e8f0',
                }}
              >
                <CheckCircle2 size={14} style={{ color: item.color }} />
                {item.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ── Plans grid (4-tier ladder — $9 highlighted card surfaces first on mobile) ── */}
      <section className="relative px-4 sm:px-6 pb-20">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
            {plans.map((plan) => {
              const Icon = plan.icon;
              return (
                <div
                  key={plan.name}
                  className={`bx-tier p-6 sm:p-7 ${plan.highlight ? 'bx-tier-featured order-first xl:order-none' : ''}`}
                >
                  {plan.highlight && (
                    <div
                      className="absolute top-0 left-0 right-0 h-[3px]"
                      style={{ background: 'linear-gradient(90deg, #5b73ff, #22d3ee, #5b73ff)' }}
                    />
                  )}

                  <div className="flex flex-col items-start gap-3 mb-5">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                        style={{
                          background: `${plan.color}1c`,
                          border: `1px solid ${plan.color}48`,
                          color: plan.color,
                        }}
                      >
                        <Icon size={17} />
                      </span>
                      <h2
                        className="bx-display-tight text-[1.7rem] leading-[0.98] break-normal"
                        style={{ color: '#f8fafc' }}
                      >
                        {plan.name}
                      </h2>
                    </div>
                    {plan.badge && (
                      <span
                        className={plan.highlight ? 'bx-badge-glow flex-shrink-0' : 'px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider flex-shrink-0'}
                        style={
                          plan.highlight
                            ? undefined
                            : {
                                background: `${plan.color}18`,
                                border: `1px solid ${plan.color}42`,
                                color: plan.color,
                              }
                        }
                      >
                        {plan.badge}
                      </span>
                    )}
                  </div>

                  <div className="mb-5">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                      <span
                        className={`bx-tier-price ${plan.highlight ? 'bx-grad-electric' : ''}`}
                        style={plan.highlight ? undefined : { color: '#f8fafc' }}
                      >
                        {plan.price}
                      </span>
                      <span className="text-xs sm:text-sm font-medium" style={{ color: '#94a3b8' }}>
                        {plan.priceNote}
                      </span>
                    </div>
                    <p className="text-sm mt-3 leading-relaxed" style={{ color: '#b7c5dd' }}>
                      {plan.description}
                    </p>
                  </div>

                  <div className="h-px w-full mb-5" style={{ background: 'rgba(124,140,255,0.18)' }} />

                  <ul className="space-y-3 mb-7 flex-1">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5 text-sm" style={{ color: plan.highlight ? '#f1f5ff' : '#cbd5e1' }}>
                        <CheckCircle2
                          size={15}
                          style={{ color: plan.color, flexShrink: 0, marginTop: 2 }}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>

                  <button
                    onClick={() => handleCta(plan)}
                    className={`w-full mt-auto ${plan.highlight ? 'bx-btn-primary min-h-[52px]' : 'bx-btn-ghost min-h-[48px]'}`}
                  >
                    {plan.cta}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Assurance Marquee Strip ── */}
      <div
        aria-label="Checkout and product guarantees"
        className="py-4 border-y overflow-hidden"
        style={{
          background: 'linear-gradient(90deg, #070b18 0%, #0d142b 50%, #070b18 100%)',
          borderColor: 'rgba(124,140,255,0.2)',
        }}
      >
        <div className="bx-marquee" style={{ '--bx-marquee-dur': '36s' } as React.CSSProperties}>
          <div className="bx-marquee-track items-center">
            {[
              'FREE AUDIT $0 FOREVER',
              'ONE-TIME $9 FULL FIX PLAN + PDF',
              'WEEKLY SHIELD $29/MO',
              'DONE FOR YOU $499',
              'RAZORPAY EXPRESS CHECKOUT',
              'NO ACCOUNT REQUIRED FOR $9',
              '18 VERIFIED SIGNALS',
              'SOLO-BUILT IN INDIA',
            ].map((item) => (
              <span
                key={item}
                className="bx-ticker-item px-5 font-bold uppercase tracking-[0.06em]"
                style={{
                  fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                  fontSize: 'clamp(1.25rem, 2.2vw, 1.6rem)',
                  color: '#dbeafe',
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ background: '#22d3ee', boxShadow: '0 0 8px #22d3ee' }} />
                {item}
              </span>
            ))}
            {[
              'FREE AUDIT $0 FOREVER',
              'ONE-TIME $9 FULL FIX PLAN + PDF',
              'WEEKLY SHIELD $29/MO',
              'DONE FOR YOU $499',
              'RAZORPAY EXPRESS CHECKOUT',
              'NO ACCOUNT REQUIRED FOR $9',
              '18 VERIFIED SIGNALS',
              'SOLO-BUILT IN INDIA',
            ].map((item) => (
              <span
                key={`dup-${item}`}
                aria-hidden="true"
                className="bx-ticker-item bx-marquee-dup px-5 font-bold uppercase tracking-[0.06em]"
                style={{
                  fontFamily: '"Sofia Sans Extra Condensed", ui-sans-serif, sans-serif',
                  fontSize: 'clamp(1.25rem, 2.2vw, 1.6rem)',
                  color: '#dbeafe',
                }}
              >
                <span className="w-2 h-2 rounded-full" style={{ background: '#5b73ff', boxShadow: '0 0 8px #5b73ff' }} />
                {item}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* ── Comparison table ── */}
      <section className="bx-section-rule px-4 sm:px-6 py-20 relative overflow-hidden">
        <div className="max-w-6xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45 }}
            className="text-center mb-12"
          >
            <span className="bx-eyebrow mb-4">Side-By-Side</span>
            <h2
              className="bx-display mb-3"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 4.8rem)', color: '#f8fafc' }}
            >
              Compare <span className="bx-grad-electric">every tier.</span>
            </h2>
            <p className="text-sm sm:text-base" style={{ color: '#94a3b8' }}>
              Full 4-tier breakdown at a glance.
            </p>
          </motion.div>

          <div className="bx-table-wrap">
            <table className="bx-table text-sm">
              <thead>
                <tr style={{ background: 'rgba(91,115,255,0.08)' }}>
                  <th className="text-left font-bold uppercase tracking-wider text-xs" style={{ color: '#94a3b8', width: '36%' }}>
                    Feature
                  </th>
                  <th className="text-center font-bold text-xs uppercase tracking-wider" style={{ color: '#93c5fd' }}>
                    Free ($0)
                  </th>
                  <th className="text-center font-extrabold text-xs uppercase tracking-wider bx-col-featured" style={{ color: '#22d3ee' }}>
                    Fix Plan ($9)
                  </th>
                  <th className="text-center font-bold text-xs uppercase tracking-wider" style={{ color: '#c4b5fd' }}>
                    Weekly Shield ($29/mo)
                  </th>
                  <th className="text-center font-bold text-xs uppercase tracking-wider" style={{ color: '#6ee7b7' }}>
                    Optimization ($499)
                  </th>
                </tr>
              </thead>
              <tbody>
                {compareRows.map((row) => (
                  <tr key={row.feature}>
                    <td className="text-sm font-medium" style={{ color: '#dbeafe' }}>
                      {row.feature}
                    </td>
                    <td className="text-center"><Cell value={row.free} /></td>
                    <td className="text-center bx-col-featured"><Cell value={row.fixPlan} featured /></td>
                    <td className="text-center"><Cell value={row.shield} /></td>
                    <td className="text-center"><Cell value={row.optimization} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="bx-section-rule px-4 sm:px-6 py-20 relative overflow-hidden">
        <div className="max-w-3xl mx-auto relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 'some' }}
            transition={{ duration: 0.45 }}
            className="text-center mb-12"
          >
            <span className="bx-eyebrow mb-4">Billing &amp; Delivery</span>
            <h2
              className="bx-display"
              style={{ fontSize: 'clamp(2.8rem, 6vw, 4.6rem)', color: '#f8fafc' }}
            >
              Frequently <span className="bx-grad-electric">asked.</span>
            </h2>
          </motion.div>

          <div className="flex flex-col gap-3">
            {faqs.map((faq, i) => {
              const isOpen = openFaq === i;
              return (
                <div
                  key={faq.q}
                  className="rounded-2xl overflow-hidden transition-colors"
                  style={{
                    border: `1px solid ${isOpen ? 'rgba(34,211,238,0.55)' : 'rgba(124,140,255,0.18)'}`,
                    background: isOpen
                      ? 'linear-gradient(155deg, rgba(34,211,238,0.1) 0%, rgba(8,12,26,0.98) 100%)'
                      : 'rgba(10,15,30,0.82)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 min-h-[60px] text-left cursor-pointer"
                  >
                    <span className="text-sm sm:text-base font-bold" style={{ color: isOpen ? '#f8fafc' : '#dbeafe' }}>
                      {faq.q}
                    </span>
                    <span
                      className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0"
                      style={{
                        background: isOpen ? 'rgba(34,211,238,0.18)' : 'rgba(255,255,255,0.06)',
                        color: isOpen ? '#22d3ee' : '#cbd5e1',
                        transform: isOpen ? 'rotate(180deg)' : 'none',
                        transition: 'transform 0.22s ease',
                      }}
                    >
                      <ChevronDown size={16} />
                    </span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.24 }}
                        style={{ overflow: 'hidden' }}
                      >
                        <div className="px-5 pb-5">
                          <div className="h-px mb-3" style={{ background: 'linear-gradient(90deg, rgba(34,211,238,0.55), transparent)' }} />
                          <p className="text-sm leading-relaxed" style={{ color: '#c7d2e8' }}>
                            {faq.a}
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Bottom Mega CTA ── */}
      <section className="bx-section-rule px-4 sm:px-6 py-20">
        <div className="max-w-5xl mx-auto">
          <div className="bx-final-cta px-6 py-14 sm:px-12 sm:py-20 text-center">
            <div
              aria-hidden="true"
              className="bx-mega-ghost bx-mega-ghost-cyan"
              style={{
                fontSize: 'clamp(7rem, 22vw, 18rem)',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
              }}
            >
              FREE
            </div>
            <div className="relative z-10 max-w-2xl mx-auto">
              <span className="bx-eyebrow bx-eyebrow-emerald mb-5">
                <Shield size={12} /> Self-Serve or Done For You
              </span>
              <h2
                className="bx-display mb-4"
                style={{ fontSize: 'clamp(3rem, 7.2vw, 5.8rem)', color: '#f8fafc' }}
              >
                Start with a free audit.{' '}
                <span className="bx-grad-shimmer">Unlock fixes anytime.</span>
              </h2>
              <p className="text-sm sm:text-base mb-8 leading-relaxed" style={{ color: '#c7d2e8' }}>
                No signup. No card. See your scores (median of up to 5 runs) first, then unlock the full fix plan for $9 or book $499 Site Optimization.
              </p>
              <div className="flex flex-col sm:flex-row gap-3.5 justify-center">
                <a
                  href="/#hero-input"
                  className="bx-btn-primary px-8 min-h-[54px] w-full sm:w-auto"
                >
                  <Zap size={16} fill="currentColor" />
                  Run Free Audit Now
                </a>
                <button
                  type="button"
                  onClick={() => {
                    trackPricingCTA('bottom-cta-unlock-pdf');
                    clearCart();
                    const product = CART_PRODUCTS['pro-fix-pdf'];
                    (addItem || addToCart)({
                      id: product.id,
                      name: product.name,
                      price: product.price,
                      currency: product.currency,
                      priceId: product.priceId,
                    });
                    navigate('/cart?express=1');
                  }}
                  className="bx-btn-ghost px-8 min-h-[54px] w-full sm:w-auto"
                  style={{ borderColor: 'rgba(34,211,238,0.45)', color: '#a5f3fc' }}
                >
                  Unlock Full Fix Plan + PDF ($9)
                  <ArrowRight size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
