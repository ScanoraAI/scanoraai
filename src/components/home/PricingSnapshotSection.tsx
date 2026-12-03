/**
 * PricingSnapshotSection — 4-tier self-serve Razorpay pricing ladder.
 *
 * Tier 1: Free Audit ($0)
 * Tier 2: Full Fix Plan + PDF ($9 / ₹699 one-time, POPULAR)
 * Tier 3: Weekly Shield + Agency White-Label ($29/mo / ₹2,499/mo)
 * Tier 4: Site Optimization ($499 one-time, Done For You)
 */
import { motion } from 'motion/react';
import { CheckCircle2, Shield, Zap, ArrowRight, Star, FileText, Sparkles, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';

interface PricingSnapshotSectionProps {
  onAuditClick: () => void;
}

export default function PricingSnapshotSection({
  onAuditClick,
}: PricingSnapshotSectionProps) {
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
      aria-labelledby="pricing-snapshot-heading"
      className="relative py-20 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #080B11 0%, #03040e 100%)' }}
    >
      {/* Grid overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          backgroundImage:
            'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }}
      />
      {/* Ambient glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 60% at 50% 50%, rgba(99,102,241,0.07) 0%, transparent 70%)',
        }}
      />
      {/* Top divider */}
      <div
        className="absolute top-0 inset-x-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent, rgba(0,242,254,0.5), rgba(99,102,241,0.5), rgba(168,85,247,0.4), transparent)',
        }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-14"
        >
          <div
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#818cf8',
              boxShadow: '0 0 20px rgba(99,102,241,0.12)',
            }}
          >
            <Star size={11} fill="currentColor" /> Simple, Self-Serve Pricing
          </div>
          <h2
            id="pricing-snapshot-heading"
            className="font-black text-white mb-4"
            style={{
              fontSize: 'clamp(1.9rem, 3.5vw, 2.8rem)',
              letterSpacing: '-0.04em',
              lineHeight: 1.1,
            }}
          >
            Start free.{' '}
            <span
              style={{
                background: 'linear-gradient(135deg, #00F2FE, #6366f1, #A855F7)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
              }}
            >
              Unlock when you need.
            </span>
          </h2>
          <p
            className="text-sm leading-relaxed"
            style={{ color: 'rgba(148,163,184,0.72)', maxWidth: '52ch', margin: '0 auto' }}
          >
            Free instant audit with 5-run PSI score and Top 3 fixes. Unlock full code fixes and PDF for $9, automate weekly scans, or hire us to optimize everything.
          </p>
        </motion.div>

        {/* 4 Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
          {/* ── 1. Free tier ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.05 }}
            whileHover={{ y: -4 }}
            className="relative flex flex-col gap-5 p-6 rounded-2xl overflow-hidden"
            style={{
              background: 'rgba(255,255,255,0.025)',
              border: '1px solid rgba(255,255,255,0.1)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            }}
          >
            <div>
              <div
                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full"
                style={{
                  background: 'rgba(0,229,255,0.08)',
                  border: '1px solid rgba(0,229,255,0.22)',
                  color: '#67e8f9',
                }}
              >
                <Zap size={9} fill="currentColor" /> Free Audit
              </div>
              <div className="text-4xl font-black text-white mb-1 flex items-baseline gap-1.5">
                <span style={{ letterSpacing: '-0.05em' }}>$0</span>
              </div>
              <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
                No card. No signup. Forever free.
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                { text: '5-run median PSI performance score', highlight: true },
                { text: '4 category gauges (SEO, Perf, UX, Design)', highlight: true },
                { text: 'Top 3 Recommended Fixes with AI code', highlight: true },
                { text: '18 verified signals (10 APIs + 5 parsers + 3 probes)', highlight: false },
                { text: 'Shareable audit report link', highlight: false },
              ].map((f) => (
                <li
                  key={f.text}
                  className="flex items-start gap-2 text-xs"
                  style={{ color: f.highlight ? '#e2e8f0' : 'rgba(148,163,184,0.75)' }}
                >
                  <CheckCircle2 size={13} style={{ color: '#22c55e', flexShrink: 0, marginTop: 2 }} />
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={onAuditClick}
              className="mt-auto w-full py-3.5 rounded-xl text-xs font-black flex items-center justify-center gap-2"
              style={{
                background: 'rgba(0,229,255,0.08)',
                border: '1px solid rgba(0,229,255,0.3)',
                color: '#67e8f9',
              }}
            >
              <Zap size={13} fill="currentColor" />
              Run Free Audit
              <ArrowRight size={13} />
            </button>
          </motion.div>

          {/* ── 2. Full Fix Plan + PDF ($9) ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.1 }}
            whileHover={{ y: -4 }}
            className="relative flex flex-col gap-5 p-6 rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(160deg, rgba(0,229,255,0.12) 0%, rgba(99,102,241,0.08) 60%, rgba(8,11,17,0.98) 100%)',
              border: '1.5px solid rgba(0,229,255,0.45)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 0 50px rgba(0,229,255,0.18), 0 8px 40px rgba(0,0,0,0.5)',
            }}
          >
            {/* Popular badge */}
            <div
              className="absolute top-4 right-4 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest text-white"
              style={{
                background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)',
                boxShadow: '0 0 20px rgba(0,242,254,0.4)',
              }}
            >
              POPULAR
            </div>

            <div>
              <div
                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full"
                style={{
                  background: 'rgba(0,229,255,0.1)',
                  border: '1px solid rgba(0,229,255,0.3)',
                  color: '#67e8f9',
                }}
              >
                <FileText size={9} /> Full Fix Plan + PDF
              </div>
              <div className="text-4xl font-black text-white mb-1 flex items-baseline gap-1.5">
                <span style={{ letterSpacing: '-0.05em' }}>$9</span>
                <span className="text-xs font-normal" style={{ color: '#94a3b8' }}>
                  one-time · ₹699
                </span>
              </div>
              <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
                Instant unlock · No password required
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                { text: 'Everything in Free Audit', highlight: false },
                { text: 'Full 20+ issue action plan with code fixes', highlight: true },
                { text: 'White-label client-ready PDF report export', highlight: true },
                { text: 'Raw JSON & PSI diagnostic payloads', highlight: false },
                { text: 'Copy-paste code fixes with selectors', highlight: false },
              ].map((f) => (
                <li
                  key={f.text}
                  className="flex items-start gap-2 text-xs"
                  style={{ color: f.highlight ? '#e2e8f0' : 'rgba(148,163,184,0.75)' }}
                >
                  <CheckCircle2 size={13} style={{ color: '#00e5ff', flexShrink: 0, marginTop: 2 }} />
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('pro-fix-pdf')}
              className="mt-auto w-full py-3.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)',
                boxShadow: '0 0 30px rgba(0,242,254,0.4)',
              }}
            >
              Unlock Fix Plan ($9)
              <ArrowRight size={13} />
            </button>
          </motion.div>

          {/* ── 3. Weekly Agency Shield ($29/mo) ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.15 }}
            whileHover={{ y: -4 }}
            className="relative flex flex-col gap-5 p-6 rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(160deg, rgba(167,99,241,0.12) 0%, rgba(4,5,16,0.98) 100%)',
              border: '1px solid rgba(167,99,241,0.35)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            }}
          >
            <div>
              <div
                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full"
                style={{
                  background: 'rgba(167,99,241,0.1)',
                  border: '1px solid rgba(167,99,241,0.3)',
                  color: '#c084fc',
                }}
              >
                <Sparkles size={9} /> Weekly Shield
              </div>
              <div className="text-4xl font-black text-white mb-1 flex items-baseline gap-1.5">
                <span style={{ letterSpacing: '-0.05em' }}>$29</span>
                <span className="text-xs font-normal" style={{ color: '#94a3b8' }}>
                  /mo · ₹2,499/mo
                </span>
              </div>
              <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
                Agency white-label monitoring
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                { text: 'Everything in Full Fix Plan + PDF', highlight: false },
                { text: 'Automated weekly audits & regression alerts', highlight: true },
                { text: 'Unlimited white-label PDF reports with your logo', highlight: true },
                { text: 'Client audit sharing dashboard', highlight: false },
                { text: 'Priority email & chat support', highlight: false },
              ].map((f) => (
                <li
                  key={f.text}
                  className="flex items-start gap-2 text-xs"
                  style={{ color: f.highlight ? '#e2e8f0' : 'rgba(148,163,184,0.75)' }}
                >
                  <CheckCircle2 size={13} style={{ color: '#c084fc', flexShrink: 0, marginTop: 2 }} />
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('weekly-agency-shield')}
              className="mt-auto w-full py-3.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2"
              style={{
                background: 'rgba(167,99,241,0.2)',
                border: '1px solid rgba(167,99,241,0.4)',
                color: '#c084fc',
              }}
            >
              Start Weekly Shield ($29)
              <ArrowRight size={13} />
            </button>
          </motion.div>

          {/* ── 4. Site Optimization ($499) ── */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.45, delay: 0.2 }}
            whileHover={{ y: -4 }}
            className="relative flex flex-col gap-5 p-6 rounded-2xl overflow-hidden"
            style={{
              background: 'linear-gradient(160deg, rgba(16,185,129,0.12) 0%, rgba(4,5,16,0.98) 100%)',
              border: '1px solid rgba(16,185,129,0.35)',
              backdropFilter: 'blur(20px)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
            }}
          >
            <div>
              <div
                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full"
                style={{
                  background: 'rgba(16,185,129,0.1)',
                  border: '1px solid rgba(16,185,129,0.3)',
                  color: '#6ee7b7',
                }}
              >
                <Wrench size={9} /> Done For You
              </div>
              <div className="text-4xl font-black text-white mb-1 flex items-baseline gap-1.5">
                <span style={{ letterSpacing: '-0.05em' }}>$499</span>
                <span className="text-xs font-normal" style={{ color: '#94a3b8' }}>
                  one-time
                </span>
              </div>
              <div className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
                We fix it on your existing site
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                { text: 'Everything in Full Fix Plan + PDF', highlight: false },
                { text: 'Top 10 issues fixed directly by our team', highlight: true },
                { text: 'Speed & Core Web Vitals optimization', highlight: false },
                { text: 'Delivered in 5 business days', highlight: false },
                { text: '1 round revisions + post-fix audit report', highlight: false },
              ].map((f) => (
                <li
                  key={f.text}
                  className="flex items-start gap-2 text-xs"
                  style={{ color: f.highlight ? '#e2e8f0' : 'rgba(148,163,184,0.75)' }}
                >
                  <CheckCircle2 size={13} style={{ color: '#10b981', flexShrink: 0, marginTop: 2 }} />
                  <span>{f.text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('starter-rebuild')}
              className="mt-auto w-full py-3.5 rounded-xl text-xs font-black text-white flex items-center justify-center gap-2"
              style={{
                background: 'linear-gradient(135deg, #10b981, #059669)',
                boxShadow: '0 0 25px rgba(16,185,129,0.3)',
              }}
            >
              Get Started ($499)
              <ArrowRight size={13} />
            </button>
          </motion.div>
        </div>

        {/* Guarantee strip */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.45, delay: 0.25 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 py-5 px-6 rounded-2xl"
          style={{
            background: 'rgba(16,185,129,0.04)',
            border: '1px solid rgba(16,185,129,0.18)',
          }}
        >
          {[
            { icon: <Shield size={14} />, text: 'Free audit always available', color: '#10b981' },
            { icon: <CheckCircle2 size={14} />, text: 'No credit card required for $0 audit', color: '#10b981' },
            { icon: <Zap size={14} fill="currentColor" />, text: 'Self-serve $9 unlock via Razorpay', color: '#00F2FE' },
            { text: '+30pt lift guaranteed on managed rebuilds', color: '#A855F7' },
          ].map((item) => (
            <div
              key={item.text}
              className="flex items-center gap-2 text-xs font-semibold"
              style={{ color: item.color }}
            >
              {item.icon}
              {item.text}
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
