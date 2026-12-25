/**
 * PricingSnapshotSection — 4-tier self-serve Razorpay pricing ladder.
 * All prices ($0/$9/$29/$499), productIds, and cart handlers preserved identically.
 */
import { CheckCircle2, Shield, Zap, FileText, Sparkles, Wrench, ArrowRight } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';
import { RevealSection } from '@/components/ui/motion-primitives';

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
      className="bx-section-rule relative py-20 sm:py-24 overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #080d1e 0%, #05070f 100%)' }}
    >
      <div
        aria-hidden="true"
        className="bx-mega-ghost bx-mega-ghost-cyan"
        style={{
          fontSize: 'clamp(6rem, 19vw, 16rem)',
          top: '0.12em',
          left: '-2%',
        }}
      >
        PRICING
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6">
        {/* Header */}
        <RevealSection className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-12">
          <div className="max-w-2xl">
            <span className="bx-eyebrow bx-eyebrow-cyan mb-4">
              <Sparkles size={12} /> Transparent Pricing
            </span>
            <h2
              id="pricing-snapshot-heading"
              className="bx-display"
              style={{ fontSize: 'clamp(3rem, 7vw, 5.8rem)', color: '#f8fafc' }}
            >
              Start free.{' '}
              <span className="bx-grad-shimmer">Unlock anytime.</span>
            </h2>
          </div>
          <div className="flex flex-col items-start lg:items-end gap-2">
            <p className="text-sm sm:text-base leading-relaxed max-w-md lg:text-right" style={{ color: '#a5b4cf' }}>
              Run a full 23-signal audit for $0. Pay $9 once for the full fix plan + PDF, $29/mo for weekly monitoring, or $499 Done For You.
            </p>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-1.5 text-sm font-bold transition-colors hover:text-cyan-300"
              style={{ color: '#a5b4fc' }}
            >
              Full comparison table <ArrowRight size={14} />
            </Link>
          </div>
        </RevealSection>

        {/* 4-Tier Dramatic Grid — $9 highlighted card surfaces first on mobile */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch mb-8">
          {/* 1. Free Audit ($0) */}
          <div className="bx-tier p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: '#93c5fd' }}>
                <Zap size={14} /> Free Audit
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="bx-tier-price" style={{ color: '#f8fafc' }}>$0</span>
              <span className="text-sm font-medium" style={{ color: '#94a3b8' }}>forever</span>
            </div>
            <p className="text-xs mb-6" style={{ color: '#94a3b8' }}>
              No card. No signup. Instant start.
            </p>

            <ul className="flex flex-col gap-3 flex-1 mb-7">
              {[
                '5-run median PSI performance score',
                '4 category gauges (SEO, Perf, UX, Design)',
                'Top 3 Recommended Fixes with AI code',
                '23 verified signals (10 APIs + 5 parsers + 8 probes)',
                'Shareable audit report link',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm" style={{ color: '#cbd5e1' }}>
                  <CheckCircle2 size={15} style={{ color: '#60a5fa', flexShrink: 0, marginTop: 2 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={onAuditClick}
              className="bx-btn-ghost w-full min-h-[48px] mt-auto"
            >
              Run Free Audit
            </button>
          </div>

          {/* 2. Full Fix Plan + PDF ($9) — Featured */}
          <div className="bx-tier bx-tier-featured p-6 order-first xl:order-none">
            <div
              className="absolute top-0 left-0 right-0 h-[3px]"
              style={{ background: 'linear-gradient(90deg, #5b73ff, #22d3ee, #5b73ff)' }}
            />
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: '#67e8f9' }}>
                <FileText size={14} /> Full Fix Plan + PDF
              </span>
              <span className="bx-badge-glow">Popular</span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="bx-tier-price bx-grad-electric">$9</span>
              <span className="text-sm font-medium" style={{ color: '#cbd5e1' }}>one-time (₹699)</span>
            </div>
            <p className="text-xs mb-6" style={{ color: '#a5b4cf' }}>
              Instant unlock, no password required
            </p>

            <ul className="flex flex-col gap-3 flex-1 mb-7">
              {[
                'Everything in Free Audit',
                'Full prioritized issue action plan with code fixes',
                'White-label client-ready PDF report export',
                'Raw JSON and PSI diagnostic payloads',
                'Copy-paste code fixes with selectors',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm font-medium" style={{ color: '#f1f5ff' }}>
                  <CheckCircle2 size={15} style={{ color: '#22d3ee', flexShrink: 0, marginTop: 2 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('pro-fix-pdf')}
              className="bx-btn-primary w-full min-h-[52px] mt-auto"
            >
              Unlock Fix Plan ($9)
            </button>
          </div>

          {/* 3. Weekly Shield ($29/mo) */}
          <div className="bx-tier p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: '#c4b5fd' }}>
                <Sparkles size={14} /> Weekly Shield
              </span>
              <span
                className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full"
                style={{ background: 'rgba(167,139,250,0.14)', border: '1px solid rgba(167,139,250,0.35)', color: '#ddd6fe' }}
              >
                Agency
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="bx-tier-price" style={{ color: '#f8fafc' }}>$29</span>
              <span className="text-sm font-medium" style={{ color: '#94a3b8' }}>/mo (₹2,499/mo)</span>
            </div>
            <p className="text-xs mb-6" style={{ color: '#94a3b8' }}>
              Agency white-label monitoring
            </p>

            <ul className="flex flex-col gap-3 flex-1 mb-7">
              {[
                'Everything in Full Fix Plan + PDF',
                'Automated weekly audits and regression alerts',
                'Unlimited white-label PDF reports with your logo',
                'Client audit sharing dashboard',
                'Priority email and chat support',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm" style={{ color: '#cbd5e1' }}>
                  <CheckCircle2 size={15} style={{ color: '#a78bfa', flexShrink: 0, marginTop: 2 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('weekly-agency-shield')}
              className="bx-btn-ghost w-full min-h-[48px] mt-auto"
            >
              Start Weekly Shield ($29)
            </button>
          </div>

          {/* 4. Site Optimization ($499) */}
          <div className="bx-tier p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em]" style={{ color: '#6ee7b7' }}>
                <Wrench size={14} /> Done For You
              </span>
            </div>
            <div className="flex items-baseline gap-2 mb-1">
              <span className="bx-tier-price" style={{ color: '#f8fafc' }}>$499</span>
              <span className="text-sm font-medium" style={{ color: '#94a3b8' }}>one-time</span>
            </div>
            <p className="text-xs mb-6" style={{ color: '#94a3b8' }}>
              Top issues fixed on your live site
            </p>

            <ul className="flex flex-col gap-3 flex-1 mb-7">
              {[
                'Everything in Full Fix Plan + PDF',
                'Top 10 issues fixed directly for you',
                'Speed and Core Web Vitals optimization',
                'Delivered in 5 business days',
                '1 round revisions plus post-fix audit report',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2.5 text-sm" style={{ color: '#cbd5e1' }}>
                  <CheckCircle2 size={15} style={{ color: '#34d399', flexShrink: 0, marginTop: 2 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('starter-rebuild')}
              className="bx-btn-ghost w-full min-h-[48px] mt-auto"
            >
              Get Started ($499)
            </button>
          </div>
        </div>

        {/* Honest Assurance Strip */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {[
            { icon: <Shield size={15} style={{ color: '#22d3ee' }} />, text: 'Free audit always available' },
            { icon: <CheckCircle2 size={15} style={{ color: '#34d399' }} />, text: 'No card required for $0 audit' },
            { icon: <Zap size={15} style={{ color: '#818cf8' }} />, text: 'Instant $9 unlock via Razorpay' },
            { icon: <CheckCircle2 size={15} style={{ color: '#fbbf24' }} />, text: 'Fixes ranked by impact · no fluff' },
          ].map((item) => (
            <div
              key={item.text}
              className="flex items-center gap-3 px-4 py-3.5 rounded-2xl text-sm font-medium"
              style={{
                background: 'rgba(13, 19, 38, 0.72)',
                border: '1px solid rgba(124, 140, 255, 0.16)',
                color: '#cbd5e1',
              }}
            >
              {item.icon}
              <span>{item.text}</span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
