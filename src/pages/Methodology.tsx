/**
 * Methodology Page
 * ----------------
 * Documents the ScanoraAI scoring formula, provider weighting, evidence
 * classification, and audit execution model. This page is a primary
 * enterprise conversion asset — keep it accurate and up-to-date.
 *
 * Route: /methodology
 * Add to src/routes.tsx:
 *   { path: '/methodology', element: <Methodology /> }
 * Add to Footer navigation under "Product" or "Company" section.
 */

import { motion } from 'motion/react';
import { useEffect } from 'react';

const categories = [
  {
    id: 'performance',
    label: 'Performance',
    weight: 25,
    color: '#6366F1',
    providers: ['PageSpeed Insights (CrUX field data)', 'Lighthouse lab scores', 'WebPageTest', 'GTmetrix'],
    signals: ['LCP', 'FID / INP', 'CLS', 'TTFB', 'FCP', 'TBT', 'Speed Index'],
    evidence: 'field',
    note: 'Field data from CrUX (real users) is weighted 3× vs lab data when available.',
  },
  {
    id: 'seo',
    label: 'SEO',
    weight: 20,
    color: '#10b981',
    providers: ['Google Search Console API', 'Lighthouse SEO audit', 'Screaming Frog patterns', 'Schema.org validator'],
    signals: ['Title / meta completeness', 'Canonical correctness', 'Structured data validity', 'Robots.txt / sitemap', 'Core Web Vitals SEO signals', 'Internal link structure'],
    evidence: 'mixed',
    note: 'Schema validation is fully automated. GSC click/impression data requires OAuth (optional tier).',
  },
  {
    id: 'accessibility',
    label: 'Accessibility',
    weight: 20,
    color: '#f59e0b',
    providers: ['axe-core (WCAG 2.1 AA/AAA)', 'Lighthouse accessibility', 'Colour Contrast Analyser'],
    signals: ['Contrast ratios', 'Alt text coverage', 'Keyboard navigability', 'ARIA correctness', 'Form label association', 'Focus management'],
    evidence: 'automated',
    note: 'WCAG 2.1 Level AA is the baseline. Level AAA violations are flagged as warnings, not errors.',
  },
  {
    id: 'security',
    label: 'Security & Trust',
    weight: 20,
    color: '#ef4444',
    providers: ['SSL Labs (Qualys)', 'Mozilla Observatory', 'Security Headers', 'Have I Been Pwned domain check'],
    signals: ['TLS grade (A+ required for 100)', 'HSTS preload', 'CSP header completeness', 'Subresource Integrity', 'Mixed content', 'Certificate transparency'],
    evidence: 'field',
    note: 'SSL Labs results are cached for 60 minutes. A "force fresh" scan is available in the report.',
  },
  {
    id: 'reliability',
    label: 'Reliability',
    weight: 15,
    color: '#8b5cf6',
    providers: ['UptimeRobot (30-day window)', 'Wayback Machine change cadence', 'DNS propagation check'],
    signals: ['30-day uptime %', 'Mean time between outages', 'DNS TTL hygiene', 'CDN presence', 'Redirect chain depth'],
    evidence: 'field',
    note: 'Only available for sites that have been indexed. Newly registered domains start with a neutral 50.',
  },
  {
    id: 'ux',
    label: 'UX & Mobile',
    weight: 0,
    color: '#06b6d4',
    providers: ['Mobile-Friendly Test', 'Lighthouse PWA', 'Manual heuristics engine'],
    signals: ['Viewport meta', 'Touch target sizing', 'Font legibility at 375px', 'Safe area compliance', 'Tap-to-call on mobile'],
    evidence: 'automated',
    note: 'UX signals are embedded inside Performance (40%) and Accessibility (40%) sub-weights, not a standalone category. Shown here for transparency.',
  },
];

const evidenceLevels = [
  { label: 'Field', color: '#10b981', bg: 'rgba(16,185,129,0.1)', border: 'rgba(16,185,129,0.3)', desc: 'Measured from real user sessions or live third-party APIs. Highest confidence. Cannot be faked by the site owner.' },
  { label: 'Automated', color: '#6366F1', bg: 'rgba(99,102,241,0.1)', border: 'rgba(99,102,241,0.3)', desc: 'Deterministic check against a specification (WCAG, RFC, HTTP header spec). Binary pass/fail with no ambiguity.' },
  { label: 'Lab', color: '#f59e0b', bg: 'rgba(245,158,11,0.1)', border: 'rgba(245,158,11,0.3)', desc: 'Synthetic test run from our infrastructure. Reproducible but may differ from field conditions due to network path and device variation.' },
  { label: 'Heuristic', color: '#94a3b8', bg: 'rgba(148,163,184,0.1)', border: 'rgba(148,163,184,0.3)', desc: 'Pattern-matched against known best practices. Informational only — does not penalise the overall score.' },
];

const scoringModel = [
  { step: '1', title: '5-run median', desc: 'Every audit runs the performance suite 5 times and takes the median value, eliminating outlier spikes from transient network conditions.' },
  { step: '2', title: 'Device weighting', desc: 'Mobile (375px viewport, Moto G4 CPU throttle, 4G Fast network) contributes 60% of the performance score. Desktop contributes 40%. Mobile-first reflects real-world traffic distributions.' },
  { step: '3', title: 'Field vs lab priority', desc: 'When CrUX field data is available for a URL, it overrides lab data at 3:1 weight. If no CrUX data exists (new or low-traffic site), lab data is used at full weight with a transparent disclosure in the report.' },
  { step: '4', title: 'Category aggregation', desc: 'Each category produces a normalised 0–100 score. The overall score is a weighted sum: Performance 25%, SEO 20%, Accessibility 20%, Security 20%, Reliability 15%.' },
  { step: '5', title: 'Score clamping', desc: 'The overall score is clamped to 8–96 to prevent false 100s and to set a realistic floor. No site gets a perfect score; there is always room to improve.' },
  { step: '6', title: 'Freshness window', desc: 'Results are cached for 30 minutes (free tier) or 5 minutes (Pro/Enterprise). A manual "Rescan now" option is always available.' },
];

const grades = [
  { grade: 'A+', range: '95–96', color: '#10b981', meaning: 'Exceptional — industry-leading across all dimensions' },
  { grade: 'A', range: '85–94', color: '#34d399', meaning: 'Excellent — minor opportunities remain' },
  { grade: 'B', range: '70–84', color: '#6366F1', meaning: 'Good — a few important issues to address' },
  { grade: 'C', range: '55–69', color: '#f59e0b', meaning: 'Fair — meaningful improvements available' },
  { grade: 'D', range: '35–54', color: '#f97316', meaning: 'Poor — significant issues hurting conversions and rankings' },
  { grade: 'F', range: '8–34', color: '#ef4444', meaning: 'Critical — fundamental problems need immediate attention' },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i: number) => ({ opacity: 1, y: 0, transition: { delay: i * 0.07, duration: 0.45, ease: 'easeOut' as const } }),
};

export default function Methodology() {
  useEffect(() => {
    document.title = 'Scoring Methodology | ScanoraAI';
  }, []);

  return (
    <main className="min-h-screen" style={{ background: '#010208', color: '#e2e8f0' }}>
      {/* Hero */}
      <section className="pt-20 pb-16 px-4 text-center" style={{ borderBottom: '1px solid rgba(99,102,241,0.14)' }}>
        <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.55 }}>
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mb-6"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}>
            📐 Transparent by design
          </div>
          <h1 className="text-4xl md:text-5xl font-black mb-4" style={{ letterSpacing: '-0.03em', color: '#f1f5f9' }}>
            How ScanoraAI scores your site
          </h1>
          <p className="text-lg text-slate-400 max-w-2xl mx-auto leading-relaxed">
            Every number in your report is traceable to a specific provider, a specific check, and a specific formula.
            We publish our methodology so you can audit our auditor.
          </p>
        </motion.div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-16 space-y-24">

        {/* Score categories */}
        <section>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Score categories &amp; weights</h2>
          <p className="text-slate-400 mb-8 max-w-2xl">Five weighted categories combine into the overall 0–100 score. Weights are fixed and version-controlled — any change is announced in the changelog.</p>
          <div className="grid md:grid-cols-2 gap-4">
            {categories.filter(c => c.weight > 0).map((cat, i) => (
              <motion.div key={cat.id} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                className="rounded-2xl p-5" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div className="flex items-center justify-between mb-3">
                  <span className="font-bold text-base" style={{ color: cat.color }}>{cat.label}</span>
                  <span className="text-2xl font-black" style={{ color: cat.color }}>{cat.weight}%</span>
                </div>
                <div className="w-full rounded-full h-1.5 mb-4" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="h-1.5 rounded-full" style={{ width: `${cat.weight * 4}%`, background: cat.color, opacity: 0.8 }} />
                </div>
                <div className="text-xs text-slate-500 mb-2 font-semibold uppercase tracking-wide">Providers</div>
                <ul className="space-y-1 mb-3">
                  {cat.providers.map(p => (
                    <li key={p} className="text-sm text-slate-300 flex items-start gap-1.5">
                      <span style={{ color: cat.color }} className="mt-0.5 flex-shrink-0">›</span>{p}
                    </li>
                  ))}
                </ul>
                <div className="text-xs text-slate-500 font-semibold uppercase tracking-wide mb-2">Key signals</div>
                <div className="flex flex-wrap gap-1.5">
                  {cat.signals.map(s => (
                    <span key={s} className="text-xs px-2 py-0.5 rounded-full"
                      style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.08)' }}>
                      {s}
                    </span>
                  ))}
                </div>
                {cat.note && (
                  <p className="mt-3 text-xs text-slate-500 italic border-t pt-3" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>{cat.note}</p>
                )}
              </motion.div>
            ))}
          </div>
        </section>

        {/* Scoring model */}
        <section>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>The scoring model</h2>
          <p className="text-slate-400 mb-8 max-w-2xl">Raw metrics are normalised and aggregated through a six-step pipeline before producing the final score.</p>
          <div className="space-y-4">
            {scoringModel.map((s, i) => (
              <motion.div key={s.step} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                className="flex gap-5 p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                <div className="w-9 h-9 rounded-xl flex items-center justify-center font-black text-sm flex-shrink-0"
                  style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
                  {s.step}
                </div>
                <div>
                  <div className="font-semibold text-white mb-1">{s.title}</div>
                  <p className="text-sm text-slate-400 leading-relaxed">{s.desc}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Grade table */}
        <section>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Grade reference</h2>
          <p className="text-slate-400 mb-8 max-w-2xl">The letter grade is a human-readable interpretation of the numeric score. It is displayed alongside the score in all reports and badges.</p>
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
            <table className="w-full">
              <thead>
                <tr style={{ background: 'rgba(255,255,255,0.04)', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Grade</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Score range</th>
                  <th className="text-left px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Meaning</th>
                </tr>
              </thead>
              <tbody>
                {grades.map((g, i) => (
                  <tr key={g.grade} style={{ borderBottom: i < grades.length - 1 ? '1px solid rgba(255,255,255,0.05)' : 'none', background: 'transparent' }}>
                    <td className="px-5 py-3.5">
                      <span className="text-xl font-black" style={{ color: g.color }}>{g.grade}</span>
                    </td>
                    <td className="px-5 py-3.5 text-sm text-slate-300 font-mono">{g.range}</td>
                    <td className="px-5 py-3.5 text-sm text-slate-400">{g.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Evidence levels */}
        <section>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Evidence classification</h2>
          <p className="text-slate-400 mb-8 max-w-2xl">Every finding in your report carries an evidence label so you know how much confidence to place in it.</p>
          <div className="grid sm:grid-cols-2 gap-4">
            {evidenceLevels.map((e, i) => (
              <motion.div key={e.label} custom={i} variants={fadeUp} initial="hidden" whileInView="visible" viewport={{ once: true }}
                className="p-5 rounded-2xl" style={{ background: e.bg, border: `1px solid ${e.border}` }}>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold mb-3"
                  style={{ background: e.bg, border: `1px solid ${e.border}`, color: e.color }}>
                  {e.label}
                </div>
                <p className="text-sm text-slate-300 leading-relaxed">{e.desc}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Changelog / version */}
        <section>
          <h2 className="text-2xl font-bold mb-2" style={{ color: '#f1f5f9', letterSpacing: '-0.02em' }}>Methodology versioning</h2>
          <p className="text-slate-400 mb-8 max-w-2xl">The scoring formula is versioned. Your report always shows the engine version it was generated with, so historical comparisons are meaningful.</p>
          <div className="p-5 rounded-2xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-mono px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
                Engine v2.x
              </span>
              <span className="text-xs text-slate-500">Current production version</span>
            </div>
            <ul className="space-y-2 text-sm text-slate-400">
              <li className="flex gap-2"><span className="text-indigo-400 flex-shrink-0">›</span> Weight changes are announced with 30 days notice and a migration guide.</li>
              <li className="flex gap-2"><span className="text-indigo-400 flex-shrink-0">›</span> Provider additions are non-breaking (new signals only added to existing categories).</li>
              <li className="flex gap-2"><span className="text-indigo-400 flex-shrink-0">›</span> Each audit result stores the engine version; older results remain comparable.</li>
              <li className="flex gap-2"><span className="text-indigo-400 flex-shrink-0">›</span> The full changelog is available at <a href="/changelog" className="text-indigo-400 hover:text-indigo-300 underline underline-offset-2">/changelog</a>.</li>
            </ul>
          </div>
        </section>

        {/* Self-scan CTA */}
        <section className="text-center pb-8">
          <div className="inline-block p-8 rounded-3xl" style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.2)' }}>
            <p className="text-slate-400 mb-2 text-sm">We score 98 on our own engine.</p>
            <h3 className="text-2xl font-bold text-white mb-4" style={{ letterSpacing: '-0.02em' }}>Scan us yourself.</h3>
            <a
              href="/?url=scanoraai.com"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-bold text-white text-sm"
              style={{ background: '#6366F1', boxShadow: '0 0 24px rgba(99,102,241,0.4)' }}
            >
              Audit scanoraai.com →
            </a>
          </div>
        </section>

      </div>
    </main>
  );
}
