/**
 * LeadCaptureSection — final-CTA band on the homepage.
 *
 * Previously this was a waitlist email form ("Early access — first 500 spots"),
 * but the managed rebuild service is fully live ($499 Starter / $1,499 Full
 * via Razorpay checkout), so the waitlist framing was actively misleading
 * prospects into thinking they couldn't buy yet. Now this section presents
 * the two real conversion paths:
 *   1. Run a free audit (anchor → #audit-tool)
 *   2. See rebuild pricing & buy (route → /products)
 *
 * The trust row stays (free audit, no card, fast results, consent-first).
 */
import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { siteClaims } from '@/lib/site-claims';
import { CheckCircle2, ArrowRight, Sparkles, Users, Zap, Shield, Wrench } from 'lucide-react';

const TRUST_ITEMS = [
  { Icon: CheckCircle2, text: 'Free audit, forever', color: '#22c55e' },
  { Icon: Shield, text: 'No Credit Card', color: '#6366F1' },
  { Icon: Zap, text: 'Results in 30s to a few min', color: '#00e5ff' },
  { Icon: Users, text: 'Consent-First', color: '#a763f1' },
] as const;

export default function LeadCaptureSection() {
  return (
    <section
      id="get-started"
      aria-labelledby="lead-capture-heading"
      className="relative py-24 overflow-hidden"
      style={{ background: 'rgba(2,3,10,0.99)' }}
    >
      {/* Background glow */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
        style={{
          background: 'radial-gradient(ellipse 80% 60% at 50% 50%, rgba(99,102,241,0.08) 0%, transparent 70%)',
        }} />

      {/* Grid lines */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
        style={{
          backgroundImage: 'linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
        }} />

      <div className="container mx-auto max-w-2xl px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center"
        >
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-6"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8' }}>
            <Sparkles size={11} />
            Audit free · Managed rebuild from $499
          </div>

          {/* Headline */}
          <h2 id="lead-capture-heading" className="font-black tracking-tight mb-4"
            style={{ fontSize: 'clamp(1.8rem, 4vw, 2.6rem)', letterSpacing: '-0.05em', color: '#f1f5f9' }}>
            See what's broken,{' '}
            <span style={{
              background: 'linear-gradient(135deg, #6366F1, #a763f1)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              then ship the fix.
            </span>
          </h2>

          {/* Body copy */}
          <p className="text-base leading-relaxed mb-8 mx-auto"
            style={{ color: 'rgba(148,163,184,0.7)', maxWidth: '52ch' }}>
            Run a free audit in under a minute — no signup, no card. If you'd rather
            we fix it for you, our done-for-you service is{' '}
            <strong style={{ color: '#e2e8f0', fontWeight: 700 }}>live now</strong>:
            optimize your existing site for $499 or rebuild from scratch for $1,499 — both backed by a 30-point score-lift guarantee.
          </p>

          {/* Two-button CTA row */}
          <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 max-w-md mx-auto">
            {/* Primary: run audit (anchor scroll) */}
            <motion.a
              href="#audit-tool"
              whileHover={{ scale: 1.03, boxShadow: '0 0 32px rgba(99,102,241,0.55)' }}
              whileTap={{ scale: 0.97 }}
              className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-black text-white whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                boxShadow: '0 0 20px rgba(99,102,241,0.4)',
              }}
            >
              Run free audit <ArrowRight size={14} />
            </motion.a>

            {/* Secondary: pricing page */}
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              className="flex-1"
            >
              <Link
                to="/products"
                className="flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-black text-white whitespace-nowrap"
                style={{
                  background: 'rgba(255,255,255,0.04)',
                  border: '1px solid rgba(99,102,241,0.35)',
                }}
              >
                <Wrench size={14} /> See rebuild pricing
              </Link>
            </motion.div>
          </div>

          <p className="mt-4 text-xs" style={{ color: 'rgba(100,116,139,0.5)' }}>
            Site Optimization $499 · Full Rebuild $1,499 · Delivered in {siteClaims.speed.deliveryWindowOptimization}
          </p>

          {/* Trust row */}
          <div className="flex items-center justify-center gap-4 mt-8 flex-wrap">
            {TRUST_ITEMS.map(({ Icon, text, color }) => (
              <div key={text} className="flex items-center gap-1.5 text-xs font-medium"
                style={{ color: 'rgba(148,163,184,0.5)' }}>
                <Icon size={11} style={{ color }} />
                {text}
              </div>
            ))}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
