import { useState } from 'react';
import { motion, type Variants } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircle2, Minus, Zap, ArrowRight, Shield,
  Sparkles, BarChart2, Wrench, ChevronDown,
  Globe, FileText, Lock, RefreshCw,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { trackPricingCTA } from '@/lib/analytics';
import { siteClaims } from '@/lib/site-claims';
import { CART_PRODUCTS, PRICING, type CartProduct } from '@/lib/evidence-labels';

// ── Animation variants ────────────────────────────────────────────────────────

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};

const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } },
};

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
    description: 'Instant diagnostic audit with 5-run median Lighthouse scores, Core Web Vitals, and your top 3 highest-priority fixes.',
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
      'Core Web Vitals diagnostic (LCP, CLS, INP)',
      '23 verified signals (10 APIs + 5 parsers + 8 probes)',
      'Shareable web report link',
    ],
  },
  {
    name: 'Full Fix Plan + PDF',
    price: '$9',
    priceNote: `one-time · ${PRICING.proFixPdf.labelINR}`,
    description: 'Instant self-serve unlock for developers and site owners who want the complete fix plan and client-ready export.',
    color: '#00e5ff',
    cardBg: 'linear-gradient(160deg, rgba(0,229,255,0.18) 0%, rgba(99,102,241,0.14) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(0,229,255,0.45)',
    badge: 'POPULAR',
    highlight: true,
    cta: 'Unlock Full Fix Plan — $9',
    ctaAction: 'cart',
    productId: 'pro-fix-pdf',
    icon: FileText,
    features: [
      'Everything in Free Audit',
      'Full issue action plan unlocked',
      'White-label client-ready PDF report export',
      'Raw JSON & PageSpeed diagnostic payloads',
      'Copy-paste code fixes with selector targets',
      'Instant access — no password needed',
    ],
  },
  {
    name: 'Weekly Shield + Agency Pass',
    price: '$29',
    priceNote: `/month · ${PRICING.weeklyAgencyShield.labelINR}/mo`,
    description: 'Automated weekly health audits, score regression alerts, and unlimited white-label PDF passes for freelancers & agencies.',
    color: '#c084fc',
    cardBg: 'linear-gradient(160deg, rgba(167,99,241,0.22) 0%, rgba(126,34,206,0.12) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(192,132,252,0.42)',
    badge: 'Agency Pass',
    cta: 'Start Weekly Shield — $29/mo',
    ctaAction: 'cart',
    productId: 'weekly-agency-shield',
    icon: Sparkles,
    features: [
      'Everything in Full Fix Plan + PDF',
      'Automated weekly audits & regression alerts',
      'Unlimited white-label PDF reports with custom logo',
      'Client audit sharing dashboard & history diffs',
      'Priority email & developer chat support',
    ],
  },
  {
    name: 'Site Optimization',
    price: '$499',
    priceNote: 'one-time · Done For You · INR equiv. at checkout',
    description: 'We optimize your existing site — fixing the top SEO, performance, and UX issues from your audit. Handled end-to-end by our team.',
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
  { feature: '5-run median PSI performance score', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: '4 Category score gauges (SEO/Perf/UX/Design)', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: 'Top 3 Recommended Fixes with AI code', free: true, fixPlan: true, shield: true, optimization: true },
  { feature: 'Full issue action plan unlocked', free: false, fixPlan: true, shield: true, optimization: true },
  { feature: 'White-label PDF report export', free: false, fixPlan: '1 Report', shield: 'Unlimited', optimization: true },
  { feature: 'Raw JSON & PSI diagnostic payloads', free: false, fixPlan: true, shield: true, optimization: true },
  { feature: 'Weekly monitoring & score regression alerts', free: false, fixPlan: false, shield: true, optimization: false },
  { feature: 'Issues fixed directly on your site by our team', free: false, fixPlan: false, shield: false, optimization: 'Top 10' },
  { feature: 'Turnaround time', free: 'Instant', fixPlan: 'Instant', shield: 'Instant', optimization: '5 days' },
  { feature: 'Post-fix verification audit', free: false, fixPlan: false, shield: true, optimization: true },
];

// ── FAQ ───────────────────────────────────────────────────────────────────────

const faqs = [
  {
    q: 'What is included in the $9 Full Fix Plan + PDF?',
    a: 'You get immediate access to every issue identified by our 18-signal audit, complete with copy-paste code snippets, affected selectors, raw PageSpeed Insights diagnostics, and a white-label client-ready PDF report.',
  },
  {
    q: 'How does the express checkout work?',
    a: 'Self-serve tiers ($9 and $29) bypass account registration walls. Simply enter your email address and complete payment via Razorpay. Your report unlocks instantly.',
  },
  {
    q: 'What is the Weekly Shield plan?',
    a: 'Designed for agencies and active site managers. ScanoraAI runs an automated audit every 7 days, alerts you if Core Web Vitals or SEO scores regress, and allows you to generate unlimited white-label reports with your own brand details.',
  },
  {
    q: 'What is the $499 Site Optimization service?',
    a: 'A done-for-you service where our engineering team takes your audit results and fixes the top 10 highest-impact SEO, Core Web Vitals, and UX issues directly on your live website within 5 business days.',
  },
  {
    q: 'Is the Free Audit really free?',
    a: 'Yes, 100% free with no credit card required. You get the 5-run median Lighthouse score, all 4 category gauges, and your Top 3 Recommended Fixes forever.',
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function Cell({ value }: { value: CellVal }) {
  if (value === true) return <CheckCircle2 size={15} style={{ color: '#10b981' }} className="mx-auto" />;
  if (value === false) return <Minus size={13} style={{ color: 'rgba(148,163,184,0.2)' }} className="mx-auto" />;
  return <span className="text-xs font-semibold" style={{ color: '#94a3b8' }}>{value}</span>;
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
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
    <main className="min-h-screen" style={{ background: '#080B11' }}>
      <Helmet>
        <title>Pricing — ScanoraAI | 4-Tier Self-Serve & Managed Audit Plans</title>
        <meta name="description" content="Free AI website audit ($0), instant Fix Plan + PDF ($9), Weekly Agency Shield ($29/mo), and Site Optimization ($499). Clear self-serve pricing powered by Razorpay." />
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
              "name": "Full Fix Plan + White-Label PDF Export",
              "price": "9",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              "name": "Weekly Score Shield + Agency White-Label Pass",
              "price": "29",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
            {
              "@type": "Offer",
              "name": "Site Optimization",
              "price": "499",
              "priceCurrency": "USD",
              "availability": "https://schema.org/InStock",
            },
          ],
        })}</script>
      </Helmet>

      <div className="relative min-h-screen" style={{ background: 'var(--color-paper)', color: 'var(--color-ink)' }}>

        {/* ── Hero ── */}
        <section className="pt-16 pb-12 px-4 sm:px-6 border-b" style={{ borderColor: 'var(--color-rule)' }}>
          <div className="max-w-7xl mx-auto">
            <p className="text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
              Simple, transparent self-serve pricing
            </p>
            <h1 className="hm-display text-5xl sm:text-7xl mb-4" style={{ color: 'var(--color-ink)' }}>
              Audit free. Fix at your own pace.
            </h1>
            <p className="text-base sm:text-lg mb-6 max-w-2xl leading-relaxed" style={{ color: 'var(--color-ink-2)' }}>
              From a free instant diagnosis to our self-serve $9 fix plan and done-for-you optimization. No hidden fees.
            </p>
            <div className="flex flex-wrap items-center gap-6 text-sm" style={{ color: 'var(--color-muted)' }}>
              {['Instant Razorpay checkout', 'No password required for $9 unlock', '23 verified signals', 'Guaranteed score lift'].map(t => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 size={14} style={{ color: 'var(--color-accent)' }} />
                  {t}
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* ── Plans grid (4-tier ladder) ── */}
        <section className="px-4 sm:px-6 py-16">
          <div className="max-w-7xl mx-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 border" style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper-2)' }}>
              {plans.map((plan, idx) => {
                const Icon = plan.icon;
                return (
                  <div
                    key={plan.name}
                    className={`relative flex flex-col ${idx < 3 ? 'border-b xl:border-b-0 xl:border-r' : ''}`}
                    style={{
                      background: plan.highlight ? 'var(--color-paper-3)' : 'var(--color-paper)',
                      borderColor: 'var(--color-rule)',
                      borderTop: plan.highlight ? '2px solid var(--color-accent)' : undefined,
                    }}
                  >
                    <div className="p-6 flex-1 flex flex-col">
                      <div className="flex items-center justify-between gap-2 mb-4">
                        <div className="flex items-center gap-2">
                          <Icon size={15} style={{ color: plan.highlight ? 'var(--color-accent)' : 'var(--color-muted)' }} />
                          <h2 className="hm-title text-xl" style={{ color: 'var(--color-ink)' }}>{plan.name}</h2>
                        </div>
                        {plan.badge && (
                          <span
                            className="px-2 py-0.5 text-xs border"
                            style={{
                              borderColor: plan.highlight ? 'var(--color-accent)' : 'var(--color-rule)',
                              color: plan.highlight ? 'var(--color-accent)' : 'var(--color-muted)',
                            }}
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div className="mb-4">
                        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
                          <span className="hm-display text-4xl sm:text-5xl xl:text-4xl 2xl:text-5xl whitespace-nowrap" style={{ color: 'var(--color-ink)' }}>{plan.price}</span>
                          <span className="text-sm min-w-0" style={{ color: 'var(--color-muted)' }}>{plan.priceNote}</span>
                        </div>
                        <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--color-ink-2)' }}>{plan.description}</p>
                      </div>

                      <div className="h-px w-full my-4" style={{ background: 'var(--color-rule)' }} />

                      <ul className="space-y-2.5 mb-6 flex-1">
                        {plan.features.map((feat) => (
                          <li key={feat} className="flex items-start gap-2 text-sm" style={{ color: 'var(--color-ink-2)' }}>
                            <CheckCircle2 size={14} style={{ color: plan.highlight ? 'var(--color-accent)' : 'var(--color-muted)', flexShrink: 0, marginTop: 3 }} />
                            <span>{feat}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => handleCta(plan)}
                        className={`hm-btn w-full ${plan.highlight ? 'hm-btn-primary' : ''}`}
                      >
                        {plan.cta}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* ── Comparison table ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-5xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl md:text-4xl font-black mb-3 text-white" style={{ letterSpacing: '-0.035em' }}>
                Compare plans
              </h2>
              <p className="text-base" style={{ color: '#64748b' }}>Full 4-tier breakdown at a glance.</p>
            </motion.div>

            <div className="overflow-x-auto rounded-2xl" style={{ border: '1px solid rgba(99,102,241,0.15)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'rgba(99,102,241,0.08)', borderBottom: '1px solid rgba(99,102,241,0.15)' }}>
                    <th className="text-left px-5 py-4 font-semibold" style={{ color: '#64748b', width: '36%' }}>Feature</th>
                    <th className="px-4 py-4 text-center font-bold text-xs" style={{ color: '#60a5fa' }}>Free ($0)</th>
                    <th className="px-4 py-4 text-center font-bold text-xs" style={{ color: '#00e5ff' }}>Fix Plan ($9)</th>
                    <th className="px-4 py-4 text-center font-bold text-xs" style={{ color: '#c084fc' }}>Weekly Shield ($29/mo)</th>
                    <th className="px-4 py-4 text-center font-bold text-xs" style={{ color: '#34d399' }}>Optimization ($499)</th>
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((row, i) => (
                    <tr key={row.feature}
                      style={{ borderBottom: i < compareRows.length - 1 ? '1px solid rgba(99,102,241,0.07)' : 'none', background: i % 2 === 0 ? 'transparent' : 'rgba(99,102,241,0.02)' }}>
                      <td className="px-5 py-3.5 text-sm" style={{ color: '#94a3b8' }}>{row.feature}</td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.free} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.fixPlan} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.shield} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.optimization} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-2xl mx-auto">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }} className="text-center mb-12">
              <h2 className="text-3xl font-black mb-3 text-white" style={{ letterSpacing: '-0.035em' }}>Frequently asked</h2>
            </motion.div>
            <div className="flex flex-col gap-3">
              {faqs.map((faq, i) => (
                <div key={faq.q} className="rounded-xl overflow-hidden" style={{ border: '1px solid rgba(99,102,241,0.15)', background: openFaq === i ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.03)' }}>
                  <button onClick={() => setOpenFaq(openFaq === i ? null : i)} className="w-full flex items-center justify-between px-5 py-4 text-left">
                    <span className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>{faq.q}</span>
                    <ChevronDown size={16} style={{ color: '#64748b', transform: openFaq === i ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }} />
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-4">
                      <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{faq.a}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-2xl mx-auto text-center">
            <motion.div initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5 }}>
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6" style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#6ee7b7' }}>
                <Shield size={12} />
                Instant Self-Serve or Done-For-You
              </div>
              <h2 className="text-3xl md:text-4xl font-black mb-4 text-white" style={{ letterSpacing: '-0.04em' }}>
                Start with a free audit.{' '}
                <span style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  Unlock fixes anytime.
                </span>
              </h2>
              <p className="text-base mb-8" style={{ color: '#64748b' }}>
                No signup. No card. See your 5-run median scores, then unlock the full fix plan for $9 or hire us for $499.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.a
                  href="/#hero-input"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-sm font-black text-white"
                  style={{ background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)', boxShadow: '0 0 32px rgba(99,102,241,0.4)' }}
                >
                  <Zap size={14} fill="white" />
                  Run Free Audit Now
                </motion.a>
                <motion.button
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
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-sm font-bold"
                  style={{ background: 'transparent', border: '1px solid rgba(0,229,255,0.35)', color: '#00e5ff' }}
                >
                  Unlock Full Fix Plan + PDF ($9)
                  <ArrowRight size={14} />
                </motion.button>
              </div>
            </motion.div>
          </div>
        </section>

      </div>
    </main>
  );
}
