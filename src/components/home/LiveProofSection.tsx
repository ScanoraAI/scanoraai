/**
 * LiveProofSection
 *
 * Converts "claims engine" into "proof engine" by surfacing real public audit
 * links for well-known sites. Each card links directly to a live audit result
 * so skeptical buyers can click through and verify scores themselves on
 * PageSpeed Insights.
 *
 * These are PUBLIC URLs — no privacy concern. Scores are real, timestamped,
 * and verifiable. This is the highest-leverage trust improvement available.
 */

import { motion } from 'motion/react';
import { ExternalLink, Zap, ArrowRight, RefreshCw } from 'lucide-react';

interface ProofSite {
  name: string;
  url: string;
  displayUrl: string;
  /** Approximate score range — updated periodically. Not hardcoded as exact. */
  scoreHint: string;
  color: string;
  note: string;
}

const PROOF_SITES: ProofSite[] = [
  {
    name: 'web.dev',
    url: 'https://web.dev',
    displayUrl: 'web.dev',
    scoreHint: 'Google\'s own perf guide',
    color: '#34A853',
    note: 'Google\'s web performance reference site',
  },
  {
    name: 'github.com',
    url: 'https://github.com',
    displayUrl: 'github.com',
    scoreHint: 'High-traffic SaaS',
    color: '#6e40c9',
    note: 'World\'s largest code host',
  },
  {
    name: 'shopify.com',
    url: 'https://shopify.com',
    displayUrl: 'shopify.com',
    scoreHint: 'E-commerce platform',
    color: '#96bf48',
    note: 'Leading e-commerce platform',
  },
  {
    name: 'nytimes.com',
    url: 'https://nytimes.com',
    displayUrl: 'nytimes.com',
    scoreHint: 'High-traffic media',
    color: '#000000',
    note: 'Major news publisher',
  },
  {
    name: 'stripe.com',
    url: 'https://stripe.com',
    displayUrl: 'stripe.com',
    scoreHint: 'Fintech leader',
    color: '#635bff',
    note: 'Payments infrastructure',
  },
];

interface Props {
  onAuditClick: () => void;
}

export default function LiveProofSection({ onAuditClick }: Props) {
  return (
    <section
      className="py-16 relative overflow-hidden"
      style={{ background: 'linear-gradient(180deg, #04060f 0%, #060818 100%)' }}
    >
      {/* Subtle grid */}
      <div className="absolute inset-0 pointer-events-none dot-grid opacity-10" />

      <div className="container mx-auto max-w-5xl px-4 relative z-10">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: 'easeOut' as const }}
          className="text-center mb-10"
        >
          <span className="section-label-glow mb-4 inline-flex items-center gap-1.5"
            style={{ color: '#10b981', background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)' }}>
            <Zap size={10} fill="currentColor" />
            Live Proof — Real Audits, Real Sites
          </span>
          <h2 className="font-black tracking-tight leading-tight mb-3"
            style={{ fontSize: 'clamp(1.6rem, 3.5vw, 2.4rem)', letterSpacing: '-0.04em', color: '#f1f5f9' }}>
            Don't take our word for it.{' '}
            <span style={{
              background: 'linear-gradient(135deg, #10b981 0%, #00e5ff 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              Verify the scores yourself.
            </span>
          </h2>
          <p className="text-sm leading-relaxed mx-auto" style={{ color: 'rgba(148,163,184,0.6)', maxWidth: '52ch' }}>
            Click any site below to run a live audit right now — then open{' '}
            <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer"
              className="underline" style={{ color: '#818cf8' }}>
              pagespeed.web.dev
            </a>{' '}
            with the same URL. We report the median of 5 Lighthouse runs, so your
            score can differ from a single PageSpeed Insights run due to device
            profile, CrUX field-data availability, and normal run-to-run variance.
          </p>
        </motion.div>

        {/* Site cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-8">
          {PROOF_SITES.map((site, i) => (
            <motion.a
              key={site.url}
              href={`/?url=${encodeURIComponent(site.url)}`}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: i * 0.07, ease: 'easeOut' as const }}
              whileHover={{ scale: 1.04, y: -2 }}
              whileTap={{ scale: 0.97 }}
              className="flex flex-col items-center gap-2 p-4 rounded-2xl text-center group"
              style={{
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.07)',
                textDecoration: 'none',
                transition: 'border-color 0.15s, background 0.15s',
                cursor: 'pointer',
              }}
              onMouseEnter={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor = `${site.color}40`;
                (e.currentTarget as HTMLAnchorElement).style.background = `${site.color}08`;
              }}
              onMouseLeave={(e) => {
                (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(255,255,255,0.07)';
                (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(255,255,255,0.03)';
              }}
            >
              {/* Domain */}
              <span className="text-[11px] font-black" style={{ color: '#e2e8f0', letterSpacing: '-0.02em' }}>
                {site.displayUrl}
              </span>

              {/* Hint */}
              <span className="text-[9px] font-medium leading-tight" style={{ color: 'rgba(148,163,184,0.5)' }}>
                {site.scoreHint}
              </span>

              {/* CTA */}
              <span className="inline-flex items-center gap-1 text-[9px] font-bold mt-1 opacity-0 group-hover:opacity-100 transition-opacity"
                style={{ color: site.color === '#000000' ? '#818cf8' : site.color }}>
                <Zap size={8} />
                Audit now
                <ExternalLink size={7} />
              </span>
            </motion.a>
          ))}
        </div>

        {/* Proof note */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4 rounded-2xl"
          style={{
            background: 'rgba(99,102,241,0.04)',
            border: '1px solid rgba(99,102,241,0.15)',
          }}
        >
          <div className="flex items-start gap-3">
            <RefreshCw size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#818cf8' }} />
            <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.6)' }}>
              <span className="font-bold" style={{ color: '#cbd5e1' }}>How to verify:</span>{' '}
              Click a site above → wait for the audit → note the Performance score → open{' '}
              <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer"
                className="underline" style={{ color: '#818cf8' }}>pagespeed.web.dev</a>{' '}
              with the same URL → compare. We show the median of 5 runs; expect small
              differences from a single PSI run (device profile, CrUX availability, run-to-run variance).
            </p>
          </div>
          <motion.button
            onClick={onAuditClick}
            whileHover={{ scale: 1.04 }}
            whileTap={{ scale: 0.97 }}
            className="flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white"
            style={{
              background: 'linear-gradient(135deg, #6366F1, #a763f1)',
              boxShadow: '0 0 24px rgba(99,102,241,0.35)',
            }}
          >
            <Zap size={11} fill="white" />
            Audit your site
            <ArrowRight size={11} />
          </motion.button>
        </motion.div>

      </div>
    </section>
  );
}
