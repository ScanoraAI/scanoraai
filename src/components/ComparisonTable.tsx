/**
 * ComparisonTable — "Why ScanoraAI?" competitive comparison
 *
 * Compares ScanoraAI vs Generic Scanners vs Hiring an Agency across
 * 12 criteria. Premium cyber-futuristic design:
 *  - Sticky header row with neon column highlights
 *  - Scanora column glows in indigo/cyan
 *  - Check / X / Partial icons with per-column neon colors
 *  - Row hover: subtle left accent line + background lift
 *  - Mobile: horizontal scroll with sticky first column
 *  - Bottom CTA strip
 */

import { useState } from 'react';
import { motion } from 'motion/react';
import { Check, X, Minus, Zap, ArrowRight } from 'lucide-react';
import { siteClaims } from '@/lib/site-claims';

// ─── Types ────────────────────────────────────────────────────────────────────
type CellValue = 'yes' | 'no' | 'partial' | string;

interface Row {
  feature: string;
  category: string;
  scanora: CellValue;
  generic: CellValue;   // GTmetrix, Pingdom, PageSpeed Insights
  semrush: CellValue;   // Semrush / Ahrefs
  screaming: CellValue; // Screaming Frog
  agency: CellValue;
  highlight?: boolean;
}

// ─── Table data ───────────────────────────────────────────────────────────────
const ROWS: Row[] = [
  {
    feature: 'Real Lighthouse / Core Web Vitals scores',
    category: 'Data Quality',
    scanora: 'yes',
    generic: 'partial',
    semrush: 'partial',
    screaming: 'yes',
    agency: 'yes',
    highlight: true,
  },
  {
    feature: 'median of up to 5 runs (stable, not a lucky outlier)',
    category: 'Data Quality',
    scanora: 'yes',
    generic: 'no',
    semrush: 'no',
    screaming: 'no',
    agency: 'no',
    highlight: true,
  },
  {
    feature: 'AI-ranked fix priority',
    category: 'Intelligence',
    scanora: 'yes',
    generic: 'no',
    semrush: 'partial',
    screaming: 'no',
    agency: 'partial',
    highlight: true,
  },
  {
    feature: 'Copy-paste code fix snippets',
    category: 'Actionability',
    scanora: 'yes',
    generic: 'no',
    semrush: 'no',
    screaming: 'no',
    agency: 'no',
  },
  {
    feature: 'Audit time',
    category: 'Speed',
    scanora: '30s – 5 min',
    generic: '1–3 min',
    semrush: '5–30 min',
    screaming: '10 min – hrs',
    agency: '1–2 weeks',
    highlight: true,
  },
  {
    feature: 'Cost',
    category: 'Pricing',
    scanora: 'Free',
    generic: '$0–$50/mo',
    semrush: '$129–$499/mo',
    screaming: '£259/yr',
    agency: '$2k–$10k+',
    highlight: true,
  },
  {
    feature: 'No account required',
    category: 'Friction',
    scanora: 'yes',
    generic: 'partial',
    semrush: 'no',
    screaming: 'no',
    agency: 'no',
  },
  {
    feature: 'Security headers + TLS chain audit',
    category: 'Coverage',
    scanora: 'yes',
    generic: 'no',
    semrush: 'partial',
    screaming: 'no',
    agency: 'partial',
  },
  {
    feature: 'Accessibility (axe-core WCAG 2.1 AA)',
    category: 'Coverage',
    scanora: 'yes',
    generic: 'no',
    semrush: 'no',
    screaming: 'partial',
    agency: 'partial',
  },
  {
    feature: 'Carbon footprint estimate',
    category: 'Coverage',
    scanora: 'yes',
    generic: 'no',
    semrush: 'no',
    screaming: 'no',
    agency: 'no',
  },
  {
    feature: 'Shareable report link (90-day)',
    category: 'Reporting',
    scanora: 'yes',
    generic: 'partial',
    semrush: 'yes',
    screaming: 'no',
    agency: 'yes',
  },
  {
    feature: 'Privacy-first (URL only, reports kept 90 days)',
    category: 'Privacy',
    scanora: 'yes',
    generic: 'no',
    semrush: 'no',
    screaming: 'partial',
    agency: 'partial',
  },
  {
    feature: 'Score improvement guarantee',
    category: 'Guarantee',
    scanora: `+${siteClaims.guarantee.scoreImprovementPoints} pts (capped at ${siteClaims.guarantee.scoreCap}) or one free second pass`,
    generic: 'no',
    semrush: 'no',
    screaming: 'no',
    agency: 'Rarely',
    highlight: true,
  },
];

// ─── Cell renderer ────────────────────────────────────────────────────────────
function Cell({ value, col }: { value: CellValue; col: 'scanora' | 'generic' | 'semrush' | 'screaming' | 'agency' }) {

  if (value === 'yes') {
    return (
      <div className="flex items-center justify-center">
        <span className="sr-only">Included</span>
        <div className="w-7 h-7 rounded-xl flex items-center justify-center"
          style={{
            background: col === 'scanora' ? 'rgba(99,102,241,0.15)' : 'rgba(16,185,129,0.1)',
            border: `1.5px solid ${col === 'scanora' ? 'rgba(99,102,241,0.4)' : 'rgba(16,185,129,0.3)'}`,
            boxShadow: col === 'scanora' ? '0 0 16px rgba(99,102,241,0.3)' : '0 0 10px rgba(16,185,129,0.2)',
          }}>
          <Check size={13} style={{ color: col === 'scanora' ? '#818cf8' : '#34d399' }} />
        </div>
      </div>
    );
  }
  if (value === 'no') {
    return (
      <div className="flex items-center justify-center">
        <span className="sr-only">Not available</span>
        <div className="w-7 h-7 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(248,113,113,0.08)', border: '1.5px solid rgba(248,113,113,0.2)' }}>
          <X size={13} style={{ color: '#f87171' }} />
        </div>
      </div>
    );
  }
  if (value === 'partial') {
    return (
      <div className="flex items-center justify-center">
        <span className="sr-only">Partial</span>
        <div className="w-7 h-7 rounded-xl flex items-center justify-center"
          style={{ background: 'rgba(245,158,11,0.08)', border: '1.5px solid rgba(245,158,11,0.2)' }}>
          <Minus size={13} style={{ color: '#f59e0b' }} />
        </div>
      </div>
    );
  }
  // Custom string value
  return (
    <div className="flex items-center justify-center">
      <span className="text-[10px] font-black text-center leading-tight px-1"
        style={{
          color: col === 'scanora' ? '#818cf8' : col === 'generic' ? '#64748b' : '#94a3b8',
          textShadow: col === 'scanora' ? '0 0 12px rgba(99,102,241,0.5)' : 'none',
        }}>
        {value}
      </span>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
interface ComparisonTableProps {
  onAuditClick: () => void;
}

export default function ComparisonTable({ onAuditClick }: ComparisonTableProps) {
  const [hoveredRow, setHoveredRow] = useState<number | null>(null);

  return (
    <section
      id="comparison"
      className="section-offscreen py-24 relative overflow-hidden"
      style={{ 
        background: 'linear-gradient(180deg, #060818 0%, #04060f 100%)',
        contentVisibility: 'auto',
        containIntrinsicSize: 'auto 1200px'
      }}
    >
      {/* Background atmosphere */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute inset-0 dot-grid opacity-15" />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(99,102,241,0.1) 0%, transparent 70%)', filter: 'blur(80px)' }} />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[300px] rounded-full"
          style={{ background: 'radial-gradient(ellipse, rgba(167,99,241,0.07) 0%, transparent 70%)', filter: 'blur(70px)' }} />
      </div>

      {/* Top divider */}
      <div className="absolute inset-x-0 top-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.6), rgba(0,229,255,0.5), transparent)', boxShadow: '0 0 20px rgba(99,102,241,0.3)' }} />

      <div className="container mx-auto max-w-5xl px-4 relative z-10">

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.55, ease: 'easeOut' as const }}
          className="text-center mb-14"
        >
          <span className="section-label-glow mb-5 inline-flex items-center gap-1.5"
            style={{ color: '#818cf8', background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.22)' }}>
            <Zap size={10} fill="currentColor" />
            Why ScanoraAI?
          </span>
          <h2 className="font-black tracking-tight leading-tight mb-5"
            style={{ fontSize: 'clamp(2rem, 4.5vw, 3.2rem)', letterSpacing: '-0.05em' }}>
            <span style={{ color: '#f1f5f9' }}>See how we stack up</span>
            <br />
            <span style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #00e5ff 50%, #a763f1 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>
              against every alternative
            </span>
          </h2>
          <p className="text-base leading-relaxed mx-auto"
            style={{ color: 'rgba(148,163,184,0.65)', maxWidth: '52ch' }}>
            Generic scanners give you noise. Agencies charge a fortune. Scanora gives you 18 verified signals — 10 third-party APIs (Lighthouse, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C, Website Carbon, Wappalyzer, DNS health, Wayback domain age), 5 in-house parsers (content-SEO, schema.org, robots/sitemap, image audit, internal-link graph), and 3 in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection), plus 5 supplementary security/quality probes (CDN, cookie-security, broken-link, exposed-file, mixed-content detection) that report inside those signals — and AI-ranked fixes with copy-paste code, free, in 30 seconds to 5 minutes depending on your site.
          </p>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.6, ease: 'easeOut' as const }}
          className="overflow-x-auto rounded-3xl"
          style={{
            border: '1.5px solid rgba(99,102,241,0.3)',
            boxShadow: '0 0 120px rgba(99,102,241,0.15), 0 32px 100px rgba(0,0,0,0.7)',
          }}
        >
          <table className="w-full min-w-[760px]" style={{ borderCollapse: 'collapse' }}>

            {/* Visually-hidden caption */}
            <caption className="sr-only">
              Comparison of ScanoraAI versus generic website scanners (GTmetrix, Pingdom),
              Semrush / Ahrefs, Screaming Frog, and hiring an agency, across data quality,
              intelligence, actionability, speed, and cost criteria.
            </caption>

            {/* Header */}
            <thead>
              <tr style={{ background: 'linear-gradient(135deg, rgba(3,4,14,0.99) 0%, rgba(6,8,22,0.99) 100%)' }}>
                {/* Feature column */}
                <th scope="col" className="text-left px-5 py-5 w-[28%]"
                  style={{ borderBottom: '1.5px solid rgba(99,102,241,0.2)' }}>
                  <span className="text-[11px] font-black uppercase tracking-widest"
                    style={{ color: 'rgba(148,163,184,0.4)' }}>
                    Feature
                  </span>
                </th>

                {/* Scanora column — highlighted */}
                <th scope="col" className="px-3 py-5 text-center relative"
                  style={{ borderBottom: '1.5px solid rgba(99,102,241,0.4)', background: 'rgba(99,102,241,0.07)' }}>
                  <div className="absolute top-0 left-0 right-0 h-0.5"
                    style={{ background: 'linear-gradient(90deg, rgba(99,102,241,0.8), rgba(0,229,255,1), rgba(99,102,241,0.8))', boxShadow: '0 0 16px rgba(99,102,241,0.6)' }} />
                  <div className="flex flex-col items-center gap-1">
                    <span className="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] font-black"
                      style={{ background: 'rgba(99,102,241,0.2)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.4)', boxShadow: '0 0 16px rgba(99,102,241,0.3)' }}>
                      ✦ ScanoraAI
                    </span>
                    <span className="text-[9px]" style={{ color: 'rgba(99,102,241,0.5)' }}>Recommended</span>
                  </div>
                </th>

                {/* Generic scanners */}
                <th scope="col" className="px-3 py-5 text-center"
                  style={{ borderBottom: '1.5px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold" style={{ color: '#64748b' }}>Generic Scanners</span>
                    <span className="text-[9px]" style={{ color: 'rgba(100,116,139,0.5)' }}>GTmetrix, Pingdom…</span>
                  </div>
                </th>

                {/* Semrush / Ahrefs */}
                <th scope="col" className="px-3 py-5 text-center"
                  style={{ borderBottom: '1.5px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold" style={{ color: '#94a3b8' }}>Semrush / Ahrefs</span>
                    <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.4)' }}>$129–$499/mo</span>
                  </div>
                </th>

                {/* Screaming Frog */}
                <th scope="col" className="px-3 py-5 text-center"
                  style={{ borderBottom: '1.5px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold" style={{ color: '#94a3b8' }}>Screaming Frog</span>
                    <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.4)' }}>£259/yr desktop</span>
                  </div>
                </th>

                {/* Agency */}
                <th scope="col" className="px-3 py-5 text-center"
                  style={{ borderBottom: '1.5px solid rgba(255,255,255,0.06)' }}>
                  <div className="flex flex-col items-center gap-1">
                    <span className="text-[10px] font-bold" style={{ color: '#94a3b8' }}>Hiring an Agency</span>
                    <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.4)' }}>$2k–$10k+ / project</span>
                  </div>
                </th>
              </tr>
            </thead>

            {/* Body */}
            <tbody>
              {ROWS.map((row, i) => (
                <tr
                  key={row.feature}
                  onMouseEnter={() => setHoveredRow(i)}
                  onMouseLeave={() => setHoveredRow(null)}
                  className="relative transition-all duration-200"
                  style={{
                    background: hoveredRow === i
                      ? 'rgba(99,102,241,0.06)'
                      : row.highlight
                        ? 'rgba(99,102,241,0.03)'
                        : 'rgba(3,4,12,0.95)',
                    borderBottom: i < ROWS.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                  }}
                >
                  <th scope="row" className="px-5 py-4 relative text-left font-normal">
                    {hoveredRow === i && (
                      <div className="absolute left-0 top-2 bottom-2 w-0.5 rounded-full"
                        style={{ background: 'linear-gradient(180deg, transparent, #6366F1, transparent)', boxShadow: '0 0 8px rgba(99,102,241,0.6)' }} />
                    )}
                    <div>
                      <span className="text-[11px] font-black leading-snug block"
                        style={{ color: hoveredRow === i ? '#f1f5f9' : '#cbd5e1', letterSpacing: '-0.01em' }}>
                        {row.feature}
                      </span>
                      <span className="text-[9px] font-semibold uppercase tracking-wider"
                        style={{ color: 'rgba(148,163,184,0.3)' }}>
                        {row.category}
                      </span>
                    </div>
                  </th>

                  {/* Scanora cell */}
                  <td className="px-3 py-4 text-center"
                    style={{ background: hoveredRow === i ? 'rgba(99,102,241,0.1)' : 'rgba(99,102,241,0.05)' }}>
                    <Cell value={row.scanora} col="scanora" />
                  </td>

                  <td className="px-3 py-4 text-center">
                    <Cell value={row.generic} col="generic" />
                  </td>

                  <td className="px-3 py-4 text-center">
                    <Cell value={row.semrush} col="semrush" />
                  </td>

                  <td className="px-3 py-4 text-center">
                    <Cell value={row.screaming} col="screaming" />
                  </td>

                  <td className="px-3 py-4 text-center">
                    <Cell value={row.agency} col="agency" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </motion.div>

        {/* Legend */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.4, duration: 0.5 }}
          className="flex items-center justify-center gap-6 mt-5"
        >
          {[
            { icon: <Check size={10} />, label: 'Included', color: '#34d399', bg: 'rgba(52,211,153,0.1)', border: 'rgba(52,211,153,0.25)' },
            { icon: <Minus size={10} />, label: 'Partial', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.25)' },
            { icon: <X size={10} />, label: 'Not available', color: '#f87171', bg: 'rgba(248,113,113,0.1)', border: 'rgba(248,113,113,0.25)' },
          ].map(item => (
            <div key={item.label} className="flex items-center gap-1.5">
              <div className="w-5 h-5 rounded-lg flex items-center justify-center"
                style={{ background: item.bg, border: `1px solid ${item.border}`, color: item.color }}>
                {item.icon}
              </div>
              <span className="text-[10px]" style={{ color: 'rgba(148,163,184,0.4)' }}>{item.label}</span>
            </div>
          ))}
        </motion.div>

        {/* CTA strip */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 0.5 }}
          className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <p className="text-sm" style={{ color: 'rgba(148,163,184,0.55)' }}>
            Ready to see what's actually wrong with your site?
          </p>
          <motion.button
            onClick={onAuditClick}
            whileHover={{ scale: 1.05, boxShadow: '0 0 80px rgba(99,102,241,0.6), 0 0 40px rgba(0,229,255,0.3)' }}
            whileTap={{ scale: 0.97 }}
            className="btn-glow-pulse btn-shimmer-sweep inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 55%, #a763f1 100%)',
              boxShadow: '0 0 50px rgba(99,102,241,0.45), inset 0 1px 0 rgba(255,255,255,0.2)',
              letterSpacing: '-0.02em',
            }}
          >
            <Zap size={13} fill="white" className="relative z-10" />
            <span className="relative z-10">Get My Free AI Audit</span>
            <ArrowRight size={13} className="relative z-10" />
          </motion.button>
        </motion.div>

      </div>

      {/* Bottom divider */}
      <div className="absolute inset-x-0 bottom-0 h-px pointer-events-none"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(99,102,241,0.4), transparent)' }} />
    </section>
  );
}
