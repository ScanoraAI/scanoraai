import { useState } from 'react';
import { motion, type Variants } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  CheckCircle2, Minus, Zap, ArrowRight, Shield,
  Sparkles, BarChart2, Wrench, HeartHandshake, ChevronDown,
  Globe,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { trackPricingCTA } from '@/lib/analytics';

// Map pricing-page tier name → cart product (must match PRODUCTS array in src/pages/Products.tsx).
const REBUILD_PRODUCTS: Record<string, { id: string; name: string; price: number; currency: string; priceId: string }> = {
  'Site Optimization': { id: 'starter-rebuild', name: 'Site Optimization', price: 49900, currency: 'USD', priceId: 'starter-rebuild' },
  'Full Rebuild':      { id: 'full-rebuild',    name: 'Full Rebuild',      price: 149900, currency: 'USD', priceId: 'full-rebuild' },
};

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
  ctaAction: 'audit' | 'rebuild' | 'contact';
  icon: React.ElementType;
  features: string[];
}

const plans: Plan[] = [
  {
    name: 'Free Audit',
    price: 'Free',
    priceNote: 'forever',
    description: 'Get a complete AI-powered audit of your site — SEO, performance, Core Web Vitals, and UX — instantly, no signup required.',
    color: '#60a5fa',
    cardBg: 'linear-gradient(160deg, rgba(37,99,235,0.18) 0%, rgba(29,78,216,0.10) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(96,165,250,0.35)',
    cta: 'Run Free Audit',
    ctaAction: 'audit',
    icon: BarChart2,
    features: [
      'Full AI website audit',
      'SEO analysis & scoring',
      'Core Web Vitals (LCP, CLS, FID)',
      'Performance scoring',
      'UX & accessibility insights',
      'AI-ranked fix recommendations',
      'PDF report export',
      'Shareable audit link',
    ],
  },
  {
    name: 'Site Optimization',
    price: '$499',
    priceNote: 'one-time',
    description: 'We optimize your existing site — fixing the top SEO, performance, and UX issues from your audit. No rebuild — your site stays as it is, just faster, cleaner, and better-ranked.',
    color: '#818cf8',
    cardBg: 'linear-gradient(160deg, rgba(99,102,241,0.22) 0%, rgba(79,70,229,0.12) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(129,140,248,0.38)',
    badge: 'Popular',
    cta: 'Get Started',
    ctaAction: 'rebuild',
    icon: Wrench,
    features: [
      'Everything in Free Audit',
      'Top 10 issues fixed on your existing site',
      'SEO on-page optimisation',
      'Performance & speed tuning',
      'Mobile responsiveness fixes',
      'Delivered in 5 business days',
      'One round of revisions',
      'Post-fix audit report',
    ],
  },
  {
    name: 'Full Rebuild',
    price: '$1,499',
    priceNote: 'one-time',
    description: 'Complete site rebuild from scratch — every issue resolved, Core Web Vitals optimised, accessibility improved, modern design, and launched for you.',
    color: '#c084fc',
    cardBg: 'linear-gradient(160deg, rgba(126,34,206,0.28) 0%, rgba(107,33,168,0.16) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(192,132,252,0.45)',
    badge: 'Best Value',
    highlight: true,
    cta: 'Start Full Rebuild',
    ctaAction: 'rebuild',
    icon: Sparkles,
    features: [
      'Everything in Site Optimization',
      'Full site rebuild — all issues fixed',
      'Advanced SEO setup & schema markup',
      'Core Web Vitals fully optimised',
      'Accessibility (WCAG 2.1 AA)',
      'AI-assisted content refinement',
      'Mobile-first responsive design',
      'Launch assistance & handover',
      'Two rounds of revisions',
      '30-day post-launch support',
    ],
  },
  {
    name: 'Growth Partner',
    price: 'Custom',
    priceNote: 'monthly retainer',
    description: 'Ongoing optimisation, management, and priority support — we become your dedicated web performance team.',
    color: '#34d399',
    cardBg: 'linear-gradient(160deg, rgba(5,150,105,0.20) 0%, rgba(4,120,87,0.10) 60%, rgba(15,23,42,0.95) 100%)',
    border: 'rgba(52,211,153,0.35)',
    cta: 'Book Strategy Call',
    ctaAction: 'contact',
    icon: HeartHandshake,
    features: [
      'Everything in Full Rebuild',
      'Monthly performance reviews',
      'Ongoing SEO enhancements',
      'Conversion rate optimisation',
      'Content update assistance',
      'Priority support (24h response)',
      'Quarterly competitor benchmarking',
      'Dedicated account manager',
    ],
  },
];

// ── Comparison table ──────────────────────────────────────────────────────────

type CellVal = boolean | string;

interface CompareRow {
  feature: string;
  free: CellVal;
  starter: CellVal;
  full: CellVal;
  growth: CellVal;
}

const compareRows: CompareRow[] = [
  { feature: 'AI website audit',           free: true,        starter: true,       full: true,       growth: true       },
  { feature: 'AI fix recommendations',     free: true,        starter: true,       full: true,       growth: true       },
  { feature: 'Issues fixed for you',       free: false,       starter: 'Top 10',   full: 'All',      growth: 'All'      },
  { feature: 'SEO optimisation',           free: 'Report',    starter: 'On-page',  full: 'Advanced', growth: 'Ongoing'  },
  { feature: 'Core Web Vitals tuning',     free: false,       starter: 'Partial',  full: true,       growth: true       },
  { feature: 'Accessibility fixes',        free: false,       starter: false,      full: true,       growth: true       },
  { feature: 'Launch assistance',          free: false,       starter: false,      full: true,       growth: true       },
  { feature: 'Revisions',                  free: false,       starter: '1 round',  full: '2 rounds', growth: 'Unlimited'},
  { feature: 'Ongoing management',         free: false,       starter: false,      full: false,      growth: true       },
  { feature: 'Dedicated account manager',  free: false,       starter: false,      full: false,      growth: true       },
];

// ── FAQ ───────────────────────────────────────────────────────────────────────

const faqs = [
  {
    q: 'What exactly is a Managed Rebuild?',
    a: 'A Managed Rebuild is a done-for-you service. We take your ScanoraAI audit results and fix every issue — SEO, performance, Core Web Vitals, accessibility, and UX. You review and approve before launch. No technical work required on your end.',
  },
  {
    q: 'How long does a rebuild take?',
    a: 'Site Optimizations are delivered within 5 business days. Full Rebuilds typically take 10–15 business days depending on site complexity. Growth Partner engagements are ongoing with monthly deliverables.',
  },
  {
    q: 'Do I need to provide anything?',
    a: 'Just access to your website (CMS, hosting, or codebase). We handle everything else — audit, fixes, testing, and launch. We\'ll schedule a brief kick-off call to align on goals.',
  },
  {
    q: 'What if I\'m not happy with the result?',
    a: 'Every paid plan includes revision rounds. If the rebuild doesn\'t meet the agreed scope after revisions, we\'ll work with you until it does — no extra charge.',
  },
  {
    q: 'Can you rebuild any type of website?',
    a: 'Yes — WordPress, Shopify, Webflow, custom HTML/CSS, React, and more. We\'ll confirm compatibility during the kick-off call.',
  },
  {
    q: 'Is the Free Audit really free?',
    a: 'Yes, completely. No credit card, no signup, no time limit. Run as many audits as you like. The free audit gives you a full picture of your site\'s issues — the paid plans are for when you want us to fix them for you.',
  },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function Cell({ value }: { value: CellVal }) {
  if (value === true) return <CheckCircle2 size={15} style={{ color: '#10b981' }} className="mx-auto" />;
  if (value === false) return <Minus size={13} style={{ color: 'rgba(148,163,184,0.2)' }} className="mx-auto" />;
  return <span className="text-xs font-medium" style={{ color: '#94a3b8' }}>{value}</span>;
}

// ── Main page ─────────────────────────────────────────────────────────────────

export default function PricingPage() {
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const navigate = useNavigate();
  const { addToCart } = useCart();

  function handleCta(plan: Plan) {
    trackPricingCTA(plan.name.toLowerCase().replace(/\s+/g, '-'));
    if (plan.ctaAction === 'audit') {
      window.location.href = '/#hero-input';
      return;
    }
    if (plan.ctaAction === 'rebuild') {
      const product = REBUILD_PRODUCTS[plan.name];
      if (product) {
        addToCart(product);
        navigate('/cart');
      } else {
        // Fallback: any unmapped rebuild plan still routes to products page
        navigate('/products');
      }
      return;
    }
    window.open('https://calendly.com/admin-scanoraai/30min', '_blank');
  }

  return (
    <main className="min-h-screen" style={{ background: '#0d0f1a' }}>
      <Helmet>
        <title>Pricing — Scanora AI | Free Audit & Managed Website Rebuilds</title>
        <meta name="description" content="Free AI website audit — no card, no signup. Or let us fix everything for you with a Managed Rebuild. Clear pricing, real results." />
        {/* Robots: emitted by RootLayout (host-aware). See index.tsx for rationale. */}
        <link rel="canonical" href="https://scanoraai.com/pricing" />
        <meta property="og:title" content="Pricing — Scanora AI | Free Audit & Managed Website Rebuilds" />
        <meta property="og:description" content="Free AI website audit — no card, no signup. Or let us fix everything for you." />
        <meta property="og:url" content="https://scanoraai.com/pricing" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="ScanoraAI pricing — free audit and managed rebuild plans" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Pricing — Scanora AI" />
        <meta name="twitter:description" content="Free audit. Or let us rebuild your site for you." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:image:alt" content="ScanoraAI pricing" />
        {/*
          BreadcrumbList helps Google show /pricing under the site's
          navigation hierarchy in SERPs.
        */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com" },
            { "@type": "ListItem", "position": 2, "name": "Pricing", "item": "https://scanoraai.com/pricing" },
          ],
        })}</script>
        {/*
          Product/Offer schema for the audit service. Pricing pages with
          structured Offer data can render with price, currency, and
          availability annotations in SERPs.
          - Free audit → price 0, INR (Razorpay-billed market)
          - Managed Rebuild → priceRange because plans vary; quoted via /contact
        */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Service",
          "serviceType": "Website audit and managed rebuild",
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
              "description": "Full audit of one URL using 23 verified sources (10 third-party + 5 in-house + 8 in-process). No card, no signup.",
              "price": "0",
              "priceCurrency": "INR",
              "availability": "https://schema.org/InStock",
              "url": "https://scanoraai.com/",
            },
            {
              "@type": "Offer",
              "name": "Managed Rebuild",
              "description": "We fix every issue surfaced by the audit and rebuild the site end-to-end. Quoted per project.",
              "priceSpecification": {
                "@type": "PriceSpecification",
                "priceCurrency": "INR",
              },
              "availability": "https://schema.org/InStock",
              "url": "https://scanoraai.com/contact",
            },
          ],
        })}</script>
      </Helmet>

      {/* Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden" style={{ zIndex: 0 }}>
        <div style={{ position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)', width: 900, height: 600, background: 'radial-gradient(ellipse, rgba(99,102,241,0.12) 0%, transparent 70%)', filter: 'blur(60px)' }} />
        <div style={{ position: 'absolute', top: '60%', right: '-10%', width: 500, height: 500, background: 'radial-gradient(circle, rgba(167,99,241,0.08) 0%, transparent 70%)', filter: 'blur(50px)' }} />
      </div>

      <div className="relative" style={{ zIndex: 1 }}>

        {/* ── Hero ── */}
        <section className="pt-20 pb-16 text-center px-4">
          <motion.div variants={stagger} initial="hidden" animate="visible" className="max-w-3xl mx-auto">
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6"
              style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}>
              <Globe size={12} />
              We build it. You grow it.
            </motion.div>
            <motion.h1 variants={fadeUp} className="text-4xl md:text-6xl font-black mb-5 leading-tight" style={{ letterSpacing: '-0.04em' }}>
              Audit free.{' '}
              <span style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1, #00e5ff)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                Let us fix it.
              </span>
            </motion.h1>
            <motion.p variants={fadeUp} className="text-lg md:text-xl mb-8 max-w-2xl mx-auto leading-relaxed" style={{ color: '#94a3b8' }}>
              Run a free AI audit in seconds. When you're ready to fix the issues — we handle everything for you. No DIY required.
            </motion.p>
            <motion.div variants={fadeUp} className="flex flex-wrap items-center justify-center gap-4 text-sm" style={{ color: '#64748b' }}>
              {['No subscription traps', 'One-time project pricing', 'Real humans do the work', '30-day post-launch support'].map(t => (
                <span key={t} className="flex items-center gap-1.5">
                  <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                  {t}
                </span>
              ))}
            </motion.div>
          </motion.div>
        </section>

        {/* ── Plans grid ── */}
        <section className="px-4 pb-20">
          <div className="max-w-7xl mx-auto">
            <motion.div
              variants={stagger}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, margin: '-60px' }}
              className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"
            >
              {plans.map((plan) => {
                const Icon = plan.icon;
                return (
                  <motion.div
                    key={plan.name}
                    variants={fadeUp}
                    className="relative rounded-2xl flex flex-col overflow-hidden"
                    style={{
                      background: plan.cardBg,
                      border: `1px solid ${plan.border}`,
                      boxShadow: plan.highlight
                        ? `0 0 60px rgba(192,132,252,0.18), 0 24px 80px rgba(0,0,0,0.5)`
                        : '0 8px 40px rgba(0,0,0,0.35)',
                    }}
                  >
                    {/* Highlight top bar */}
                    {plan.highlight && (
                      <div className="absolute top-0 left-0 right-0 h-0.5"
                        style={{ background: 'linear-gradient(90deg, transparent, #c084fc, #6366F1, transparent)' }} />
                    )}

                    {/* Badge */}
                    {plan.badge && (
                      <div className="absolute top-4 right-4">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-black tracking-wider uppercase"
                          style={{
                            background: plan.highlight ? 'rgba(192,132,252,0.2)' : 'rgba(96,165,250,0.15)',
                            border: `1px solid ${plan.highlight ? 'rgba(192,132,252,0.4)' : 'rgba(96,165,250,0.3)'}`,
                            color: plan.highlight ? '#c084fc' : '#60a5fa',
                          }}>
                          {plan.badge}
                        </span>
                      </div>
                    )}

                    <div className="p-6 flex flex-col flex-1">
                      {/* Icon + name */}
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                          style={{ background: `${plan.color}18`, border: `1px solid ${plan.color}30` }}>
                          <Icon size={18} style={{ color: plan.color }} />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-white leading-tight">{plan.name}</h2>
                        </div>
                      </div>

                      {/* Price */}
                      <div className="mb-4">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-black" style={{ color: plan.color, letterSpacing: '-0.04em' }}>
                            {plan.price}
                          </span>
                          <span className="text-sm" style={{ color: '#64748b' }}>{plan.priceNote}</span>
                        </div>
                      </div>

                      {/* Description */}
                      <p className="text-sm leading-relaxed mb-6" style={{ color: '#94a3b8' }}>
                        {plan.description}
                      </p>

                      {/* Features */}
                      <ul className="flex flex-col gap-2.5 mb-8 flex-1">
                        {plan.features.map(f => (
                          <li key={f} className="flex items-start gap-2.5 text-sm" style={{ color: '#cbd5e1' }}>
                            <CheckCircle2 size={14} className="mt-0.5 flex-shrink-0" style={{ color: plan.color }} />
                            {f}
                          </li>
                        ))}
                      </ul>

                      {/* CTA */}
                      <motion.button
                        onClick={() => handleCta(plan)}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.97 }}
                        className="w-full py-3.5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 transition-all"
                        style={plan.highlight ? {
                          background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                          color: 'white',
                          boxShadow: '0 0 32px rgba(99,102,241,0.4)',
                        } : plan.ctaAction === 'audit' ? {
                          background: 'transparent',
                          color: plan.color,
                          border: `1px solid ${plan.border}`,
                        } : plan.ctaAction === 'contact' ? {
                          background: 'rgba(52,211,153,0.1)',
                          color: '#34d399',
                          border: '1px solid rgba(52,211,153,0.3)',
                        } : {
                          background: 'rgba(129,140,248,0.12)',
                          color: '#818cf8',
                          border: '1px solid rgba(129,140,248,0.3)',
                        }}
                      >
                        {plan.ctaAction === 'audit' && <Zap size={14} />}
                        {plan.cta}
                        {plan.ctaAction !== 'audit' && <ArrowRight size={14} />}
                      </motion.button>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>

            {/* ── Feature / Add-on highlights ── */}
            <motion.div
              variants={fadeUp}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="mt-12 flex items-center justify-center gap-3 flex-wrap"
            >
              <span className="text-sm font-semibold text-slate-500 mr-2">Explore Add-ons:</span>
              {[
                { icon: <Zap size={13} />, label: 'Headless CMS Integration' },
                { icon: <Shield size={13} />, label: 'Enterprise Security' },
                { icon: <Globe size={13} />, label: 'Global Edge CDN' },
                { icon: <Sparkles size={13} />, label: 'AI Content Refinement' },
              ].map((feature) => (
                <a
                  key={feature.label}
                  href="https://dev.scanoraai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all"
                  style={{
                    background: 'rgba(99,102,241,0.05)',
                    border: '1px solid rgba(99,102,241,0.15)',
                    color: '#a5b4fc',
                    textDecoration: 'none'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.1)';
                    e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(99,102,241,0.05)';
                    e.currentTarget.style.borderColor = 'rgba(99,102,241,0.15)';
                  }}
                >
                  {feature.icon}
                  {feature.label}
                </a>
              ))}
            </motion.div>
          </div>
        </section>

        {/* ── How it works ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-4xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl md:text-4xl font-black mb-4" style={{ letterSpacing: '-0.035em' }}>
                How a Managed Rebuild works
              </h2>
              <p className="text-base mb-14" style={{ color: '#64748b' }}>
                From audit to launch — we handle every step.
              </p>
            </motion.div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              {[
                { step: '01', title: 'Free Audit', desc: 'Run your free AI audit. Get a full ranked list of every issue on your site.' },
                { step: '02', title: 'Choose a Plan', desc: 'Pick Starter or Full Rebuild. We\'ll schedule a 20-min kick-off call to align on goals.' },
                { step: '03', title: 'We Fix Everything', desc: 'Our team resolves every issue — SEO, performance, UX, accessibility — and sends you previews.' },
                { step: '04', title: 'Review & Launch', desc: 'You approve the changes. We deploy and hand over a clean post-fix audit report.' },
              ].map((item, i) => (
                <motion.div
                  key={item.step}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: i * 0.1 }}
                  className="relative text-left p-6 rounded-2xl"
                  style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.12)' }}
                >
                  <div className="text-4xl font-black mb-3" style={{ color: 'rgba(99,102,241,0.25)', letterSpacing: '-0.05em' }}>{item.step}</div>
                  <h3 className="text-base font-bold text-white mb-2">{item.title}</h3>
                  <p className="text-sm leading-relaxed" style={{ color: '#64748b' }}>{item.desc}</p>
                </motion.div>
              ))}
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
              <h2 className="text-3xl md:text-4xl font-black mb-3" style={{ letterSpacing: '-0.035em' }}>
                Compare plans
              </h2>
              <p className="text-base" style={{ color: '#64748b' }}>Everything included at a glance.</p>
            </motion.div>

            <div className="overflow-x-auto rounded-2xl" style={{ border: '1px solid rgba(99,102,241,0.15)' }}>
              <table className="w-full text-sm">
                <thead>
                  <tr style={{ background: 'rgba(99,102,241,0.08)', borderBottom: '1px solid rgba(99,102,241,0.15)' }}>
                    <th className="text-left px-5 py-4 font-semibold" style={{ color: '#64748b', width: '35%' }}>Feature</th>
                    {['Free Audit', 'Starter', 'Full Rebuild', 'Growth Partner'].map(h => (
                      <th key={h} className="px-4 py-4 text-center font-bold text-xs" style={{ color: '#e2e8f0' }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {compareRows.map((row, i) => (
                    <tr key={row.feature}
                      style={{ borderBottom: i < compareRows.length - 1 ? '1px solid rgba(99,102,241,0.07)' : 'none', background: i % 2 === 0 ? 'transparent' : 'rgba(99,102,241,0.02)' }}>
                      <td className="px-5 py-3.5 text-sm" style={{ color: '#94a3b8' }}>{row.feature}</td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.free} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.starter} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.full} /></td>
                      <td className="px-4 py-3.5 text-center"><Cell value={row.growth} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* ── No testimonials. Just receipts. ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-3xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="rounded-2xl p-8 sm:p-10 text-center"
              style={{ background: 'rgba(99,102,241,0.05)', border: '1px solid rgba(99,102,241,0.15)' }}
            >
              <p className="text-xs font-bold uppercase tracking-widest mb-4" style={{ color: 'rgba(129,140,248,0.7)' }}>
                Social proof
              </p>
              <h2 className="text-3xl sm:text-4xl font-black mb-4" style={{ letterSpacing: '-0.035em' }}>
                <span style={{ color: '#f1f5f9' }}>No testimonials. </span>
                <span style={{ color: '#6366f1' }}>Just receipts.</span>
              </h2>
              <p className="text-sm leading-relaxed mb-8 max-w-xl mx-auto" style={{ color: '#94a3b8' }}>
                We&apos;re early. We don&apos;t have customer quotes yet — and we&apos;d rather show you
                verifiable data than invent them. Instead, we run a full ScanoraAI audit on our own site
                every 7 days and publish the raw scores here, including issues we haven&apos;t fixed yet.
              </p>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                <a
                  href="/self-audit"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-80"
                  style={{ background: 'rgba(99,102,241,0.15)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}
                >
                  <BarChart2 size={14} />
                  See our live audit scores
                </a>
                <a
                  href="/transparency"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-opacity hover:opacity-80"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.18)', color: '#818cf8' }}
                >
                  <Shield size={14} />
                  Read our transparency page
                </a>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ── FAQ ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-2xl mx-auto">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="text-center mb-12"
            >
              <h2 className="text-3xl font-black mb-3" style={{ letterSpacing: '-0.035em' }}>Frequently asked</h2>
            </motion.div>
            <div className="flex flex-col gap-3">
              {faqs.map((faq, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: i * 0.05 }}
                  className="rounded-xl overflow-hidden"
                  style={{ border: '1px solid rgba(99,102,241,0.15)', background: openFaq === i ? 'rgba(99,102,241,0.07)' : 'rgba(99,102,241,0.03)' }}
                >
                  <button
                    onClick={() => setOpenFaq(openFaq === i ? null : i)}
                    className="w-full flex items-center justify-between px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold" style={{ color: '#e2e8f0' }}>{faq.q}</span>
                    <ChevronDown
                      size={16}
                      style={{
                        color: '#64748b',
                        flexShrink: 0,
                        transform: openFaq === i ? 'rotate(180deg)' : 'rotate(0deg)',
                        transition: 'transform 0.2s ease',
                      }}
                    />
                  </button>
                  {openFaq === i && (
                    <div className="px-5 pb-4">
                      <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>{faq.a}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Bottom CTA ── */}
        <section className="px-4 py-20 border-t" style={{ borderColor: 'rgba(99,102,241,0.1)' }}>
          <div className="max-w-2xl mx-auto text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold mb-6"
                style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#6ee7b7' }}>
                <Shield size={12} />
                Satisfaction guaranteed (Managed Rebuild Plans Only)
              </div>
              <h2 className="text-3xl md:text-4xl font-black mb-4" style={{ letterSpacing: '-0.04em' }}>
                Start with a free audit.{' '}
                <span style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text' }}>
                  We'll take it from there.
                </span>
              </h2>
              <p className="text-base mb-8" style={{ color: '#64748b' }}>
                No signup. No credit card. See exactly what's holding your site back — then decide if you want us to fix it.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <motion.a
                  href="/#hero-input"
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-sm font-black text-white"
                  style={{
                    background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
                    boxShadow: '0 0 32px rgba(99,102,241,0.4)',
                  }}
                >
                  <Zap size={14} fill="white" />
                  Run Free Audit Now
                </motion.a>
                <motion.button
                  onClick={() => {
                    trackPricingCTA('bottom-cta-full-rebuild');
                    const product = REBUILD_PRODUCTS['Full Rebuild'];
                    if (product) addToCart(product);
                    navigate('/cart');
                  }}
                  whileHover={{ scale: 1.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-sm font-bold"
                  style={{
                    background: 'transparent',
                    border: '1px solid rgba(99,102,241,0.35)',
                    color: '#818cf8',
                  }}
                >
                  Start Full Rebuild — $1,499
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
