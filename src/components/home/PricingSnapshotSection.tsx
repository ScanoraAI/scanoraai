/**
 * PricingSnapshotSection — 4-tier self-serve Razorpay pricing ladder (Hallmark Darkroom).
 *
 * Tier 1: Free Audit ($0)
 * Tier 2: Full Fix Plan + PDF ($9 / ₹699 one-time, Popular)
 * Tier 3: Weekly Shield + Agency White-Label ($29/mo / ₹2,499/mo)
 * Tier 4: Site Optimization ($499 one-time, Done For You)
 */
import { CheckCircle2, Shield, Zap, FileText, Sparkles, Wrench } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '@/contexts/use-cart';
import { CART_PRODUCTS } from '@/lib/evidence-labels';
import { RevealSection, SpotlightCard } from '@/components/ui/motion-primitives';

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
      className="hm-well relative py-20"
    >
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
        {/* Header */}
        <RevealSection className="mb-12 max-w-2xl">
          <p className="text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
            Simple, self-serve pricing
          </p>
          <h2
            id="pricing-snapshot-heading"
            className="hm-display text-5xl sm:text-6xl mb-4"
            style={{ color: 'var(--color-ink)' }}
          >
            Start free. Unlock when you need.
          </h2>
          <p className="text-base leading-relaxed" style={{ color: 'var(--color-ink-2)' }}>
            Free instant audit with 5-run PSI score and Top 3 fixes. Unlock full code fixes and PDF for $9, automate weekly scans, or hire us to optimize everything.
          </p>
        </RevealSection>

        {/* 4-Column Pricing Grid — 1px rules, zero radius */}
        <div
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 border mb-8"
          style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper)' }}
        >
          {/* 1. Free Audit ($0) */}
          <SpotlightCard
            className="flex flex-col gap-5 p-6 border-b lg:border-b-0 md:border-r"
            style={{ borderColor: 'var(--color-rule)' }}
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
                <Zap size={13} style={{ color: 'var(--color-accent)' }} />
                Free Audit
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="hm-display text-5xl" style={{ color: 'var(--color-ink)' }}>$0</span>
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>forever</span>
              </div>
              <div className="text-sm" style={{ color: 'var(--color-muted)' }}>
                No card. No signup.
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                '5-run median PSI performance score',
                '4 category gauges (SEO, Perf, UX, Design)',
                'Top 3 Recommended Fixes with AI code',
                '23 verified signals (10 APIs + 5 parsers + 8 probes)',
                'Shareable audit report link',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm" style={{ color: 'var(--color-ink-2)' }}>
                  <CheckCircle2 size={14} style={{ color: 'var(--color-muted)', flexShrink: 0, marginTop: 3 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={onAuditClick}
              className="hm-btn w-full mt-auto"
            >
              Run Free Audit
            </button>
          </SpotlightCard>

          {/* 2. Full Fix Plan + PDF ($9) — Safelight featured */}
          <SpotlightCard
            spotlightColor="color-mix(in srgb, var(--color-accent) 18%, transparent)"
            className="flex flex-col gap-5 p-6 border-b lg:border-b-0 lg:border-r relative"
            style={{
              borderColor: 'var(--color-rule)',
              background: 'color-mix(in srgb, var(--color-accent) 12%, transparent)',
              borderTop: '2px solid var(--color-accent)',
            }}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="inline-flex items-center gap-1.5 text-sm" style={{ color: 'var(--color-accent)' }}>
                  <FileText size={13} />
                  Full Fix Plan + PDF
                </span>
                <span className="text-xs px-2 py-0.5 border" style={{ borderColor: 'var(--color-accent)', color: 'var(--color-accent)' }}>
                  Popular
                </span>
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="hm-display text-5xl" style={{ color: 'var(--color-ink)' }}>$9</span>
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>one-time (₹699)</span>
              </div>
              <div className="text-sm" style={{ color: 'var(--color-muted)' }}>
                Instant unlock, no password required
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                'Everything in Free Audit',
                'Full prioritized issue action plan with code fixes',
                'White-label client-ready PDF report export',
                'Raw JSON and PSI diagnostic payloads',
                'Copy-paste code fixes with selectors',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm" style={{ color: 'var(--color-ink)' }}>
                  <CheckCircle2 size={14} style={{ color: 'var(--color-accent)', flexShrink: 0, marginTop: 3 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('pro-fix-pdf')}
              className="hm-btn hm-btn-primary w-full mt-auto"
            >
              Unlock Fix Plan ($9)
            </button>
          </SpotlightCard>

          {/* 3. Weekly Shield ($29/mo) */}
          <SpotlightCard
            className="flex flex-col gap-5 p-6 border-b md:border-b-0 md:border-r"
            style={{ borderColor: 'var(--color-rule)' }}
          >
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
                <Sparkles size={13} style={{ color: 'var(--color-accent)' }} />
                Weekly Shield
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="hm-display text-5xl" style={{ color: 'var(--color-ink)' }}>$29</span>
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>per month (₹2,499/mo)</span>
              </div>
              <div className="text-sm" style={{ color: 'var(--color-muted)' }}>
                Agency white-label monitoring
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                'Everything in Full Fix Plan + PDF',
                'Automated weekly audits and regression alerts',
                'Unlimited white-label PDF reports with your logo',
                'Client audit sharing dashboard',
                'Priority email and chat support',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm" style={{ color: 'var(--color-ink-2)' }}>
                  <CheckCircle2 size={14} style={{ color: 'var(--color-muted)', flexShrink: 0, marginTop: 3 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('weekly-agency-shield')}
              className="hm-btn w-full mt-auto"
            >
              Start Weekly Shield ($29)
            </button>
          </SpotlightCard>

          {/* 4. Site Optimization ($499) */}
          <SpotlightCard className="flex flex-col gap-5 p-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-sm mb-3" style={{ color: 'var(--color-muted)' }}>
                <Wrench size={13} style={{ color: 'var(--color-accent)' }} />
                Done For You
              </div>
              <div className="flex items-baseline gap-2 mb-1">
                <span className="hm-display text-5xl" style={{ color: 'var(--color-ink)' }}>$499</span>
                <span className="text-sm" style={{ color: 'var(--color-muted)' }}>one-time</span>
              </div>
              <div className="text-sm" style={{ color: 'var(--color-muted)' }}>
                We fix it on your existing site
              </div>
            </div>

            <ul className="flex flex-col gap-2.5 flex-1">
              {[
                'Everything in Full Fix Plan + PDF',
                'Top 10 issues fixed directly for you',
                'Speed and Core Web Vitals optimization',
                'Delivered in 5 business days',
                '1 round revisions plus post-fix audit report',
              ].map((text) => (
                <li key={text} className="flex items-start gap-2 text-sm" style={{ color: 'var(--color-ink-2)' }}>
                  <CheckCircle2 size={14} style={{ color: 'var(--color-muted)', flexShrink: 0, marginTop: 3 }} />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <button
              onClick={() => handlePaidTier('starter-rebuild')}
              className="hm-btn w-full mt-auto"
            >
              Get Started ($499)
            </button>
          </SpotlightCard>
        </div>

        {/* Guarantee strip */}
        <div
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border"
          style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper)' }}
        >
          {[
            { icon: <Shield size={14} style={{ color: 'var(--color-accent)' }} />, text: 'Free audit always available' },
            { icon: <CheckCircle2 size={14} style={{ color: 'var(--color-accent)' }} />, text: 'No credit card required for $0 audit' },
            { icon: <Zap size={14} style={{ color: 'var(--color-accent)' }} />, text: 'Self-serve $9 unlock via Razorpay' },
            { icon: <CheckCircle2 size={14} style={{ color: 'var(--color-accent)' }} />, text: '+30pt lift guaranteed on managed rebuilds' },
          ].map((item, i) => (
            <div
              key={item.text}
              className={`flex items-center gap-2.5 px-4 py-3.5 text-sm ${i < 3 ? 'border-b lg:border-b-0 lg:border-r' : ''}`}
              style={{ borderColor: 'var(--color-rule)', color: 'var(--color-ink-2)' }}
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
