/**
 * EvidenceVocabularySection — homepage credibility section that teaches
 * the seven canonical evidence labels in place.
 *
 * Why this exists: visitors land on the homepage, see "AI-powered website
 * audit", and assume we're another PageSpeed-Insights wrapper. The 7-label
 * evidence vocabulary (measured / field / lab / observed / inferred /
 * ai_explained / unavailable) is the actual moat — every score and
 * finding in our reports is tagged with one of these labels so the buyer
 * can tell "Lighthouse measured this" from "an LLM wrote this prose."
 *
 * Burying that vocabulary on /self-audit and /methodology means most
 * visitors never see what makes us different. This section surfaces it
 * above the FAQ, immediately after the comparison table.
 *
 * One concrete example per label, drawn from real audit output, so the
 * vocabulary is not abstract.
 */

import { motion } from 'motion/react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { EvidenceLabel } from './EvidenceLabel';
import type { EvidenceLabel as EvidenceLabelType } from '@/lib/evidence-labels';
import { EVIDENCE_LABELS } from '@/lib/evidence-labels';

interface Row {
  label: EvidenceLabelType;
  example: string;
  source: string;
}

// One concrete example per label — drawn from real audit output so the
// vocabulary feels tangible, not abstract.
const ROWS: Row[] = [
  {
    label: 'measured',
    example: 'Largest Contentful Paint = 2.4s',
    source: 'Lighthouse run, lab throttling',
  },
  {
    label: 'field',
    example: 'CWV "good" rate = 78% over 28 days',
    source: 'Chrome UX Report, real users',
  },
  {
    label: 'lab',
    example: 'Mobile performance score median = 64',
    source: 'Lighthouse, median of up to 5 runs + variance',
  },
  {
    label: 'observed',
    example: 'Missing canonical <link> tag',
    source: 'In-house HTML parser, deterministic',
  },
  {
    label: 'inferred',
    example: 'Likely indexability risk',
    source: 'Heuristic from observed: missing canonical → de-dup risk',
  },
  {
    label: 'ai_explained',
    example: '"Add a canonical to consolidate ranking signals"',
    source: 'LLM prose for a finding measured upstream — never the score itself',
  },
  {
    label: 'unavailable',
    example: 'CrUX origin summary not returned',
    source: 'Provider had insufficient traffic — shown explicitly, never silently dropped',
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.04, ease: 'easeOut' as const },
  }),
} as const;

export default function EvidenceVocabularySection() {
  return (
    <section
      aria-labelledby="evidence-vocab-heading"
      className="relative px-4 py-20 md:py-28"
      style={{
        background:
          'linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.025) 50%, transparent 100%)',
      }}
    >
      <div className="mx-auto max-w-5xl">
        {/* ── Header ──────────────────────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-80px' }}
          transition={{ duration: 0.5, ease: 'easeOut' as const }}
          className="text-center mb-10 md:mb-14"
        >
          <span
            className="inline-block text-[11px] font-semibold tracking-wider uppercase mb-3 px-2.5 py-1 rounded-full"
            style={{
              background: 'rgba(99,102,241,0.10)',
              color: '#a5b4fc',
              border: '1px solid rgba(99,102,241,0.25)',
            }}
          >
            How every number is labeled
          </span>
          <h2
            id="evidence-vocab-heading"
            className="text-3xl md:text-4xl font-bold tracking-tight"
            style={{ color: '#f1f5f9' }}
          >
            We tag every finding with how we got it
          </h2>
          <p
            className="mt-4 text-base md:text-lg max-w-2xl mx-auto leading-relaxed"
            style={{ color: '#94a3b8' }}
          >
            Most audit tools mix lab measurements, parsed HTML, and AI-generated prose
            into one number and call it a "score." We don't. Every score, every finding,
            and every source claim in a ScanoraAI report carries one of these seven labels —
            so you always know whether a number was{' '}
            <strong style={{ color: '#cbd5e1' }}>measured</strong>,{' '}
            <strong style={{ color: '#cbd5e1' }}>observed</strong>, or{' '}
            <strong style={{ color: '#cbd5e1' }}>inferred</strong>.
          </p>
        </motion.div>

        {/* ── Grid of 7 labels ────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {ROWS.map((row, i) => {
            const meta = EVIDENCE_LABELS[row.label];
            return (
              <motion.div
                key={row.label}
                custom={i}
                variants={fadeUp}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, margin: '-40px' }}
                className="rounded-xl p-4 md:p-5"
                style={{
                  background: 'rgba(15,23,42,0.4)',
                  border: '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <EvidenceLabel label={row.label} size="sm" />
                  <span
                    className="text-[10px] uppercase tracking-wider font-semibold"
                    style={{ color: meta.color, opacity: 0.7 }}
                  >
                    {meta.symbol}
                  </span>
                </div>
                <p className="text-[13px] leading-snug font-medium mb-1.5" style={{ color: '#e2e8f0' }}>
                  {row.example}
                </p>
                <p className="text-[11.5px] leading-relaxed" style={{ color: '#94a3b8' }}>
                  {meta.description}
                </p>
                <p
                  className="mt-2 text-[11px] leading-relaxed pt-2 border-t"
                  // #94a3b8 hits ~6:1 against the dark card background, comfortably
                  // above WCAG AA 4.5:1 for normal text. The previous #64748b was
                  // ~3.7:1 — a real axe-core contrast failure.
                  style={{ color: '#94a3b8', borderColor: 'rgba(255,255,255,0.05)' }}
                >
                  <span style={{ color: '#cbd5e1' }}>Source:</span> {row.source}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* ── Honest footnote + CTA ───────────────────────────────────── */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.5, ease: 'easeOut' as const, delay: 0.1 }}
          className="mt-8 md:mt-10 rounded-xl p-5 md:p-6"
          style={{
            background: 'rgba(245,158,11,0.04)',
            border: '1px solid rgba(245,158,11,0.18)',
          }}
        >
          <p className="text-[13px] leading-relaxed" style={{ color: '#cbd5e1' }}>
            <strong style={{ color: '#fbbf24' }}>Why this matters.</strong>{' '}
            Lighthouse scores are <em>diagnostic</em>, not a Google ranking signal —
            CrUX field data and Core Web Vitals are. Mixing the two in one number
            without labels is the most common credibility hole in audit reports.
            We label them separately. axe-core catches automated WCAG 2.1 AA checks
            only — never claim full accessibility conformance from any automated
            scanner. The labels make those distinctions visible instead of hiding them.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-3 text-[13px]">
            <Link
              to="/self-audit"
              className="inline-flex items-center gap-1.5 font-semibold transition-opacity hover:opacity-80"
              style={{ color: '#a5b4fc' }}
            >
              See the labels on a real report
              <ArrowRight size={14} />
            </Link>
            {/*
              aria-hidden because the · is a purely decorative separator;
              screen readers should jump from one link straight to the next.
              Color also bumped to #94a3b8 (~6:1) so axe-core's contrast rule
              doesn't flag the glyph as failing text content.
            */}
            <span aria-hidden="true" style={{ color: '#94a3b8' }}>·</span>
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 font-medium transition-opacity hover:opacity-80"
              style={{ color: '#94a3b8' }}
            >
              Full methodology
              <ArrowRight size={14} />
            </Link>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
