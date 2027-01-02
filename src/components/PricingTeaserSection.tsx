/**
 * PricingTeaserSection — 4-tier self-serve Razorpay value ladder
 *
 * Ladder:
 *   Free Audit ($0) → Full Fix Plan + PDF ($9) → Weekly Shield + Agency ($29/mo) → Site Optimization ($499)
 */

import { motion, type Variants } from 'motion/react';
import {
  Zap, ArrowRight, Star, Shield,
  Wrench, TrendingUp, Sparkles,
  BarChart3, FileText, Globe, Code2,
  Lock, Rocket,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';

// ─── Animation variants ───────────────────────────────────────────────────────
const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.52, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } },
};

// ─── Plan definitions ─────────────────────────────────────────────────────────
const PLANS = [
  {
    id: 'free',
    name: 'Free Audit',
    price: '$0',
    priceSub: 'forever free · no card',
    badge: 'Free Forever',
    badgeGradient: 'linear-gradient(135deg, #6366F1, #a763f1)',
    accent: '#6366F1',
    accentBorder: 'rgba(99,102,241,0.38)',
    Icon: Zap,
    tagline: 'Lighthouse score, median of up to 5 runs & Top 3 Fixes',
    features: [
      { icon: BarChart3, text: 'PSI performance score, median of up to 5 runs', highlight: false },
      { icon: Globe, text: '4 category gauges (SEO, Perf, UX, Design)', highlight: false },
      { icon: TrendingUp, text: 'Top 3 Recommended Fixes with AI code', highlight: true },
      { icon: Code2, text: '18 verified signals (10 APIs + 5 parsers + 3 probes)', highlight: false },
      { icon: Sparkles, text: 'Shareable audit report link', highlight: false },
    ],
    cta: 'Run Free Audit Now',
    isFree: true,
  },
  {
    id: 'pro-fix-pdf',
    name: 'Full Fix Plan + PDF',
    price: '$9',
    priceSub: 'one-time · ₹699',
    badge: 'POPULAR',
    badgeGradient: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)',
    accent: '#00e5ff',
    accentBorder: 'rgba(0,229,255,0.45)',
    Icon: FileText,
    tagline: 'All issues unlocked + client-ready PDF',
    features: [
      { icon: Zap, text: 'Everything in Free Audit', highlight: false },
      { icon: Code2, text: 'Full prioritized issue action plan with code fixes', highlight: true },
      { icon: FileText, text: 'Client-ready PDF report export', highlight: true },
      { icon: BarChart3, text: 'Raw JSON & PSI diagnostic payloads', highlight: false },
      { icon: Sparkles, text: 'Instant checkout — no password needed', highlight: false },
    ],
    cta: 'Unlock Full Fix Plan ($9)',
    isFree: false,
    highlight: true,
    productId: 'pro-fix-pdf',
  },
  {
    id: 'weekly-agency-shield',
    name: 'Weekly Shield',
    price: '$29',
    priceSub: '/month · ₹2,499/mo',
    badge: 'Agency Pass',
    badgeGradient: 'linear-gradient(135deg, #a763f1, #c084fc)',
    accent: '#c084fc',
    accentBorder: 'rgba(192,132,252,0.4)',
    Icon: Sparkles,
    tagline: 'Automated weekly audits & PDF reports',
    features: [
      { icon: Zap, text: 'Everything in Full Fix Plan + PDF', highlight: false },
      { icon: Rocket, text: 'Automated weekly audits & regression alerts', highlight: true },
      { icon: FileText, text: 'Unlimited client-ready PDF reports', highlight: true },
      { icon: Globe, text: 'Client audit dashboard & historical diffs', highlight: false },
      { icon: Shield, text: 'Priority developer chat support', highlight: false },
    ],
    cta: 'Start Weekly Shield ($29)',
    isFree: false,
    productId: 'weekly-agency-shield',
  },
  {
    id: 'starter',
    name: 'Site Optimization',
    price: '$499',
    priceSub: 'one-time · Done For You',
    badge: 'Done For You',
    badgeGradient: 'linear-gradient(135deg, #10b981, #34d399)',
    accent: '#10b981',
    accentBorder: 'rgba(16,185,129,0.35)',
    Icon: Wrench,
    tagline: 'We fix top 10 issues on your existing site',
    features: [
      { icon: Zap, text: 'Everything in Full Fix Plan + PDF', highlight: false },
      { icon: Wrench, text: 'Top 10 issues fixed directly on your site', highlight: true },
      { icon: Rocket, text: 'Performance & Core Web Vitals speed tuning', highlight: false },
      { icon: Globe, text: 'Delivered in 5 business days', highlight: false },
      { icon: Shield, text: '1 round of revisions + verification report', highlight: false },
    ],
    cta: 'Get Started ($499)',
    isFree: false,
    productId: 'starter-rebuild',
  },
];

// ─── Props ────────────────────────────────────────────────────────────────────
interface PricingTeaserSectionProps {
  onAuditClick: (e: React.MouseEvent) => void;
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function PricingTeaserSection({ onAuditClick }: PricingTeaserSectionProps) {
  const navigate = useNavigate();
  const { clearCart, addItem, addToCart } = useCart();

  const handlePaidTier = (productId: string) => {
    clearCart();
    const product = CART_PRODUCTS[productId];
    if (product) {
      (addItem || addToCart)({
        id: product.id,
        name: product.name,
        price: product.price,
        currency: product.currency,
        priceId: product.priceId,
      });
    }
    navigate('/cart?express=1');
  };

  return (
    <section
      id="pricing-teaser"
      className="relative"
      style={{ background: 'linear-gradient(180deg, #020308 0%, #080B11 60%, #020308 100%)', overflow: 'clip' }}
      aria-label="Pricing plans"
    >
      {/* Atmosphere */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div style={{
          position: 'absolute', top: '10%', left: '50%', transform: 'translateX(-50%)',
          width: 1200, height: 700,
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.13) 0%, rgba(167,99,241,0.06) 40%, transparent 70%)',
          filter: 'blur(40px)',
        }} />
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: 1,
          background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.7), rgba(168,85,247,0.4), transparent)',
        }} />
      </div>

      <div className="container mx-auto max-w-7xl px-4 py-16 relative z-10">
        <motion.div
          variants={stagger}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, margin: '-80px' }}
        >
          {/* Header */}
          <motion.div variants={fadeUp} className="text-center mb-16">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-6"
              style={{
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)',
                color: '#818cf8',
              }}>
              <Rocket size={10} />
              4-Tier Value Ladder: $0 Free Audit to Done-For-You Rebuild
            </span>

            <h2
              className="font-black tracking-tight leading-none mb-5 text-white"
              style={{ fontSize: 'clamp(2rem, 4.5vw, 3.4rem)', letterSpacing: '-0.048em' }}
            >
              Audit free.{' '}
              <span style={{
                background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 45%, #A855F7 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
              }}>
                Self-serve or hire us.
              </span>
            </h2>

            <p className="text-base max-w-2xl mx-auto mb-8" style={{ color: '#94a3b8', lineHeight: 1.8 }}>
              Start with our <strong style={{ color: '#e2e8f0' }}>free audit with a median of up to 5 runs</strong>. Unlock the full fix plan + client-ready PDF export for just $9, set up weekly monitoring, or have us optimize everything.
            </p>
          </motion.div>

          {/* 4 Cards Grid */}
          <motion.div variants={stagger} className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-12">
            {PLANS.map((plan) => {
              const PlanIcon = plan.Icon;
              const isHighlight = plan.highlight;

              return (
                <motion.div
                  key={plan.id}
                  variants={fadeUp}
                  whileHover={{ y: -8 }}
                  className="relative rounded-2xl flex flex-col p-6 overflow-hidden"
                  style={{
                    background: isHighlight
                      ? 'linear-gradient(160deg, rgba(0,229,255,0.14) 0%, rgba(99,102,241,0.12) 60%, rgba(8,11,17,0.98) 100%)'
                      : 'linear-gradient(160deg, rgba(255,255,255,0.03) 0%, rgba(8,11,17,0.98) 100%)',
                    border: isHighlight
                      ? '1.5px solid rgba(0,229,255,0.45)'
                      : `1px solid ${plan.accentBorder}`,
                    boxShadow: isHighlight
                      ? '0 0 50px rgba(0,229,255,0.22), 0 20px 60px rgba(0,0,0,0.6)'
                      : '0 12px 40px rgba(0,0,0,0.5)',
                  }}
                >
                  {/* Badge */}
                  <div className="absolute top-4 right-4">
                    <span
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider text-white"
                      style={{ background: plan.badgeGradient }}
                    >
                      {plan.badge}
                    </span>
                  </div>

                  {/* Header */}
                  <div className="flex items-center gap-3 mb-4 mt-1">
                    <div
                      className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0"
                      style={{ background: `${plan.accent}18`, border: `1px solid ${plan.accent}38` }}
                    >
                      <PlanIcon size={18} style={{ color: plan.accent }} />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">{plan.name}</h3>
                      <p className="text-[11px]" style={{ color: plan.accent }}>{plan.tagline}</p>
                    </div>
                  </div>

                  {/* Price */}
                  <div className="mb-4">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-black text-white" style={{ letterSpacing: '-0.04em' }}>{plan.price}</span>
                      <span className="text-xs" style={{ color: '#94a3b8' }}>{plan.priceSub}</span>
                    </div>
                  </div>

                  <div className="h-px w-full my-3" style={{ background: 'rgba(255,255,255,0.08)' }} />

                  {/* Features */}
                  <ul className="space-y-2.5 mb-6 flex-1">
                    {plan.features.map((f, i) => (
                      <li key={i} className="flex items-start gap-2 text-xs" style={{ color: f.highlight ? '#f1f5f9' : '#94a3b8' }}>
                        <f.icon size={12} className="flex-shrink-0 mt-0.5" style={{ color: plan.accent }} />
                        <span>{f.text}</span>
                      </li>
                    ))}
                  </ul>

                  {/* CTA */}
                  {plan.isFree ? (
                    <motion.a
                      href="#hero-input"
                      onClick={onAuditClick}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-3.5 rounded-xl text-xs font-black text-white"
                      style={{
                        background: 'linear-gradient(135deg, #00b4d8, #6366F1, #a763f1)',
                        boxShadow: '0 0 25px rgba(99,102,241,0.4)',
                      }}
                    >
                      <Zap size={13} fill="white" />
                      {plan.cta}
                      <ArrowRight size={13} />
                    </motion.a>
                  ) : (
                    <motion.button
                      onClick={() => handlePaidTier(plan.productId!)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className="inline-flex items-center justify-center gap-1.5 w-full py-3.5 rounded-xl text-xs font-black text-white"
                      style={{
                        background: isHighlight
                          ? 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)'
                          : 'rgba(255,255,255,0.06)',
                        border: isHighlight ? 'none' : `1px solid ${plan.accent}40`,
                        boxShadow: isHighlight ? '0 0 25px rgba(0,242,254,0.35)' : 'none',
                      }}
                    >
                      {plan.cta}
                      <ArrowRight size={13} />
                    </motion.button>
                  )}
                </motion.div>
              );
            })}
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}
