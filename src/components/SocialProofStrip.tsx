/**
 * SocialProofStrip
 *
 * High-impact trust strip placed directly below the hero.
 * Single row of honest feature pills — no fake claims.
 *
 * Note: Earlier iterations included an animated stat-counter row and a
 * "Powered by" API attribution row (Google Lighthouse, PageSpeed Insights,
 * etc.). Both were removed as part of the honesty pass — duplicate "Powered
 * by" content already lives in the hero strip, and stat counters were
 * fabricated. This component now renders only the feature-pills row.
 *
 * Design: dark glass card, indigo top-line, staggered entrance animations.
 */

import { motion } from 'motion/react';
import {
  Zap, Shield, Clock, Globe, CheckCircle2, Sparkles, BarChart2,
} from 'lucide-react';

/* ─── Data ────────────────────────────────────────────────────────────────── */
const PROOF_PILLS = [
  { icon: <CheckCircle2 size={11} />, text: 'Free audit, forever', color: '#10b981', border: 'rgba(16,185,129,0.28)', bg: 'rgba(16,185,129,0.07)' },
  { icon: <Shield size={11} />, text: 'No signup required', color: '#10b981', border: 'rgba(16,185,129,0.22)', bg: 'rgba(16,185,129,0.05)' },
  { icon: <Clock size={11} />, text: 'Fast audits', color: '#fbbf24', border: 'rgba(251,191,36,0.28)', bg: 'rgba(251,191,36,0.06)' },
  { icon: <Zap size={11} />, text: '18 verified signals', color: '#67e8f9', border: 'rgba(0,229,255,0.28)', bg: 'rgba(0,229,255,0.06)' },
  { icon: <Globe size={11} />, text: 'Any public URL', color: '#a5b4fc', border: 'rgba(99,102,241,0.28)', bg: 'rgba(99,102,241,0.07)' },
  { icon: <BarChart2 size={11} />, text: 'WCAG · TLS · headers · carbon', color: '#c084fc', border: 'rgba(192,132,252,0.28)', bg: 'rgba(192,132,252,0.06)' },
  { icon: <Sparkles size={11} />, text: 'AI-explained fixes', color: '#f1ee63', border: 'rgba(241,238,99,0.28)', bg: 'rgba(241,238,99,0.05)' },
] as const;

/* ─── Component ───────────────────────────────────────────────────────────── */
export default function SocialProofStrip() {
  return (
    <section
      className="relative overflow-hidden"
      style={{ background: '#020308' }}
      aria-label="Social proof and trusted technology"
    >
      {/* Top separator */}
      <div className="absolute inset-x-0 top-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.4) 30%, rgba(0,229,255,0.3) 50%, rgba(99,102,241,0.4) 70%, transparent 100%)' }} />

      <div className="container mx-auto max-w-6xl px-6 py-8">

        {/* ── Feature pills ── */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-30px' }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="flex flex-wrap items-center justify-center gap-2"
        >
          {PROOF_PILLS.map((pill, i) => (
            <motion.span
              key={pill.text}
              initial={{ opacity: 0, scale: 0.92 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: 0.15 + i * 0.05, duration: 0.3 }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold"
              style={{ color: pill.color, background: pill.bg, border: `1px solid ${pill.border}` }}
            >
              {pill.icon}
              {pill.text}
            </motion.span>
          ))}
        </motion.div>

      </div>

      {/* Bottom separator */}
      <div className="absolute inset-x-0 bottom-0 h-px"
        style={{ background: 'linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.2) 50%, transparent 100%)' }} />
    </section>
  );
}
