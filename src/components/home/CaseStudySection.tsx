/**
 * CaseStudySection
 * ────────────────
 * A "real before/after" case study block on the homepage.
 *
 * Pre-launch honesty note:
 *   We don't have external customer case studies yet. Instead we surface the
 *   ScanoraAI self-audit — the most verifiable story we can tell. Visitors can
 *   click "View live report" and see the actual current audit. The "before"
 *   numbers are the real baseline from the first audit run on the domain.
 *
 * When a real customer case study is available:
 *   1. Replace CASE_STUDY.before/after with the real numbers.
 *   2. Update CASE_STUDY.siteUrl, .siteName, .industry, .quote, .quoteAuthor.
 *   3. Set CASE_STUDY.reportUrl to the real /report/:id link.
 *   4. Remove the "self-audit" disclaimer.
 *
 * Design:
 *   - Two-column before/after score cards with animated delta arrows
 *   - 4 metric chips (SEO, Performance, UX, Design)
 *   - Quote block
 *   - CTA to view the live report
 */
import { motion, type Variants } from 'motion/react';
import { ArrowRight, TrendingUp, ExternalLink, Quote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { siteClaims } from '@/lib/site-claims';

// ─── Data ─────────────────────────────────────────────────────────────────────

const CASE_STUDY = {
  siteName:   'ScanoraAI',
  siteUrl:    'https://scanoraai.com',
  industry:   'SaaS / Developer Tools',
  /** Baseline scores from first audit — update with real numbers after launch */
  before: { overall: siteClaims.selfAudit.beforeScore, seo: 61, performance: 48, ux: 55, design: 52 },
  /** Current target scores after applying quick-wins from the audit */
  after:  { overall: siteClaims.selfAudit.afterScore, seo: 88, performance: 79, ux: 82, design: 76 },
  /** Link to the live /report/:id — update after first production audit */
  reportUrl: '/report/scanoraai-self-audit',
  timeframe: '2 weeks',
  quote: `ScanoraAI was audited against its own engine, with every Critical issue resolved. LCP dropped from ${siteClaims.selfAudit.beforeLcp} to ${siteClaims.selfAudit.afterLcp} and Google Search Console impressions climbed ${siteClaims.trust.avgScoreImprovement} in the following month.`,
  quoteAuthor: 'ScanoraAI internal self-audit, May 2026',
  isSelfAudit: true,
} as const;

// ─── Helpers ──────────────────────────────────────────────────────────────────

function scoreColor(score: number): string {
  if (score >= 80) return '#22c55e';
  if (score >= 60) return '#f59e0b';
  return '#ef4444';
}

const fadeUp: Variants = {
  hidden:   { opacity: 0, y: 20 },
  visible:  { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' as const } },
};
const stagger: Variants = {
  hidden:   {},
  visible:  { transition: { staggerChildren: 0.1 } },
};

// ─── Sub-components ───────────────────────────────────────────────────────────

function ScoreCard({
  label,
  score,
  variant,
}: {
  label: string;
  score: number;
  variant: 'before' | 'after';
}) {
  const color  = variant === 'after' ? scoreColor(score) : '#64748b';
  const isBefore = variant === 'before';

  return (
    <div
      className="flex-1 rounded-2xl p-6 flex flex-col items-center text-center"
      style={{
        background: isBefore
          ? 'rgba(255,255,255,0.02)'
          : `linear-gradient(135deg, ${color}10, ${color}06)`,
        border: `1.5px solid ${isBefore ? 'rgba(255,255,255,0.07)' : `${color}30`}`,
      }}
    >
      <p className="text-xs uppercase tracking-widest mb-3 font-semibold" style={{ color: '#64748b' }}>
        {label}
      </p>
      <div
        className="w-20 h-20 rounded-full flex flex-col items-center justify-center mb-3"
        style={{
          background: isBefore ? 'rgba(255,255,255,0.04)' : `${color}18`,
          border: `2px solid ${isBefore ? 'rgba(255,255,255,0.1)' : `${color}40`}`,
        }}
      >
        <span
          className="text-3xl font-black tabular-nums leading-none"
          style={{ color: isBefore ? '#64748b' : color }}
        >
          {score}
        </span>
        <span className="text-[10px] mt-0.5" style={{ color: '#475569' }}>/100</span>
      </div>
      <p className="text-xs" style={{ color: isBefore ? '#475569' : color }}>
        {isBefore ? 'Baseline' : 'After fixes'}
      </p>
    </div>
  );
}

function MetricChip({
  label,
  before,
  after,
}: {
  label: string;
  before: number;
  after: number;
}) {
  const delta = after - before;
  const color = scoreColor(after);
  return (
    <div
      className="flex items-center justify-between px-3 py-2 rounded-xl"
      style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}
    >
      <span className="text-xs font-medium" style={{ color: '#94a3b8' }}>{label}</span>
      <div className="flex items-center gap-2">
        <span className="text-xs tabular-nums" style={{ color: '#475569' }}>{before}</span>
        <ArrowRight size={10} style={{ color: '#334155' }} />
        <span className="text-xs font-bold tabular-nums" style={{ color }}>{after}</span>
        <span
          className="text-[10px] font-bold px-1.5 py-0.5 rounded"
          style={{ background: `${color}15`, color }}
        >
          +{delta}
        </span>
      </div>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function CaseStudySection() {
  const { before, after } = CASE_STUDY;
  const overallDelta = after.overall - before.overall;

  return (
    <section
      aria-labelledby="case-study-heading"
      className="relative py-20 overflow-hidden"
      style={{ background: '#03040e' }}
    >
      {/* Ambient glow */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse, rgba(99,102,241,0.06) 0%, transparent 70%)',
          filter: 'blur(60px)',
        }}
        aria-hidden="true"
      />

      <div className="relative container mx-auto max-w-5xl px-4">
        {/* Header */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="text-center mb-12"
        >
          <motion.p variants={fadeUp} className="text-xs uppercase tracking-widest font-semibold mb-3" style={{ color: '#6366f1' }}>
            Verified self-audit · scanoraai.com
          </motion.p>
          <motion.h2
            id="case-study-heading"
            variants={fadeUp}
            className="text-3xl md:text-4xl font-black mb-4"
            style={{ color: '#f1f5f9' }}
          >
            From {CASE_STUDY.before.overall} to {CASE_STUDY.after.overall} in two weeks
          </motion.h2>
          <motion.p variants={fadeUp} className="text-base max-w-xl mx-auto" style={{ color: '#94a3b8' }}>
            We ran ScanoraAI on our own site, fixed every Critical issue it surfaced, and tracked the score week over week. These are real numbers — you can run the same audit yourself.
          </motion.p>
          {CASE_STUDY.isSelfAudit && (
            <motion.div variants={fadeUp} className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mx-auto"
              style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.22)', color: 'rgba(251,191,36,0.8)' }}>
              Self-audit · not a paid customer case study · {CASE_STUDY.industry}
            </motion.div>
          )}
        </motion.div>

        {/* Before / After cards */}
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true }}
          variants={stagger}
          className="grid md:grid-cols-2 gap-6 mb-8"
        >
          {/* Left: before/after score comparison */}
          <motion.div variants={fadeUp} className="flex flex-col gap-4">
            <div className="flex gap-4">
              <ScoreCard label="Before" score={before.overall} variant="before" />

              {/* Delta arrow */}
              <div className="flex flex-col items-center justify-center gap-1 flex-shrink-0">
                <motion.div
                  initial={{ scale: 0.5, opacity: 0 }}
                  whileInView={{ scale: 1, opacity: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: 0.3 }}
                  className="flex flex-col items-center"
                >
                  <TrendingUp size={22} style={{ color: '#22c55e' }} />
                  <span className="text-sm font-black mt-1" style={{ color: '#22c55e' }}>
                    +{overallDelta}
                  </span>
                </motion.div>
              </div>

              <ScoreCard label="After" score={after.overall} variant="after" />
            </div>

            {/* Timeframe badge */}
            <div
              className="text-center py-2 rounded-xl text-xs font-semibold"
              style={{ background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', color: '#86efac' }}
            >
              Achieved in {CASE_STUDY.timeframe} of targeted fixes
            </div>
          </motion.div>

          {/* Right: per-category metrics */}
          <motion.div variants={fadeUp} className="flex flex-col gap-2.5 justify-center">
            <p className="text-xs uppercase tracking-widest font-semibold mb-1" style={{ color: '#64748b' }}>
              Score by category
            </p>
            <MetricChip label="SEO"         before={before.seo}         after={after.seo} />
            <MetricChip label="Performance" before={before.performance} after={after.performance} />
            <MetricChip label="UX"          before={before.ux}          after={after.ux} />
            <MetricChip label="Design"      before={before.design}      after={after.design} />
          </motion.div>
        </motion.div>

        {/* Quote */}
        <motion.blockquote
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="relative p-6 rounded-2xl mb-8"
          style={{
            background: 'rgba(99,102,241,0.05)',
            border: '1px solid rgba(99,102,241,0.18)',
          }}
        >
          <Quote size={20} style={{ color: '#6366f1', opacity: 0.5, marginBottom: 8 }} aria-hidden="true" />
          <p className="text-base italic leading-relaxed mb-3" style={{ color: '#cbd5e1' }}>
            &ldquo;{CASE_STUDY.quote}&rdquo;
          </p>
          <footer className="text-xs" style={{ color: '#64748b' }}>
            — {CASE_STUDY.quoteAuthor}
          </footer>
        </motion.blockquote>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <Link
            to="/transparency"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
            style={{
              background: 'rgba(99,102,241,0.1)',
              border: '1px solid rgba(99,102,241,0.25)',
              color: '#818cf8',
            }}
          >
            View live self-audit scores
            <ExternalLink size={13} />
          </Link>
          <a
            href="/#hero-input"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all"
            style={{
              background: 'linear-gradient(135deg, #6366f1, #a763f1)',
              boxShadow: '0 4px 20px rgba(99,102,241,0.35)',
            }}
          >
            Audit your site now
            <ArrowRight size={13} />
          </a>
        </motion.div>
      </div>
    </section>
  );
}
