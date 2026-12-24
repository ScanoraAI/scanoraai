/**
 * /sample-audit — a real ScanoraAI audit, published as-is.
 *
 * Every number on this page comes from one audit run against dev.scanoraai.com
 * (our own services site) on 24 Dec 2026, 16:04 UTC, probe region Ashburn, US,
 * audit fingerprint bd3468919f9c26c9. Nothing here is illustrative, and no
 * client data is used. If a future run scores differently, this page should be
 * updated with the new run rather than edited to look better.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, FileText, Gauge, Info, Shield, XCircle } from 'lucide-react';

const SCAN = {
  url: 'dev.scanoraai.com',
  scannedAt: '24 Dec 2026, 16:04 UTC',
  region: 'Ashburn, United States',
  fingerprint: 'bd3468919f9c26c9',
  overall: 76,
  grade: 'B',
  categories: [
    { label: 'SEO', score: 85 },
    { label: 'Performance', score: 74 },
    { label: 'UX', score: 79 },
    { label: 'Design', score: 65 },
  ],
  vitals: [
    { label: 'LCP', value: '1.0 s', note: 'Largest Contentful Paint' },
    { label: 'FCP', value: '1.0 s', note: 'First Contentful Paint' },
    { label: 'TBT', value: '253 ms', note: 'Total Blocking Time' },
    { label: 'CLS', value: '0.031', note: 'Cumulative Layout Shift' },
  ],
  counts: { critical: 0, medium: 2, low: 3, total: 10 },
  stability: 'Stable (±8 pts), five Lighthouse runs, range 74–97',
  topFixes: [
    { title: 'No images detected on page', impact: '+12–16 pts', severity: 'High' },
    { title: 'No CDN detected', impact: '+8–12 pts', severity: 'High' },
    { title: 'Page has 2 H1 tags', impact: 'Medium', severity: 'Medium' },
  ],
  trust: [
    { label: 'CDN', value: 'None detected', ok: false },
    { label: 'Contact info', value: 'Found', ok: true },
    { label: 'Privacy policy', value: 'Found', ok: true },
    { label: 'Lang attribute', value: 'Set', ok: true },
  ],
};

function scoreColor(score: number): string {
  if (score >= 90) return '#10b981';
  if (score >= 75) return '#f59e0b';
  return '#ef4444';
}

export default function SampleAuditPage() {
  return (
    <div className="min-h-screen" style={{ background: '#0d0f1a', color: '#e2e8f0' }}>
      <Helmet>
        <title>Sample audit report: a real ScanoraAI audit of our own site</title>
        <meta
          name="description"
          content="A real, unedited ScanoraAI audit report. This is our own services site, dev.scanoraai.com, scanned on 24 Dec 2026: 76/100 overall, 85 SEO, 74 performance, 79 UX, 65 design, LCP 1.0s. Every number is from the run, including the weak ones."
        />
        <link rel="canonical" href="https://scanoraai.com/sample-audit" />
        <meta property="og:title" content="Sample audit report — a real ScanoraAI audit" />
        <meta property="og:description" content="Not a mock-up. A real audit of our own services site, published with its weak scores intact: 76/100 overall, design 65." />
        <meta property="og:url" content="https://scanoraai.com/sample-audit" />
        <meta property="og:type" content="article" />
        <meta name="twitter:title" content="Sample audit report — a real ScanoraAI audit" />
        <meta name="twitter:description" content="A real audit of our own services site, published as-is: 76/100 overall, design 65, LCP 1.0s." />
      </Helmet>

      <div className="max-w-4xl mx-auto px-5 py-12 sm:py-16">
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold mb-4"
            style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.3)', color: '#34d399' }}
          >
            <FileText size={11} /> Real audit · our own domain · published as-is
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3 leading-tight">
            What a ScanoraAI report actually looks like
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
            This is a real audit of <strong style={{ color: '#e2e8f0' }}>dev.scanoraai.com</strong>, our own services
            site, run through the same public audit anyone can use. It is published here unedited, including the score
            that needs work. No client data, no illustrative numbers, nothing simulated.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[12px]" style={{ color: '#94a3b8' }}>
            <span>Scanned {SCAN.scannedAt}</span>
            <span>Probe region: {SCAN.region}</span>
            <span>Lighthouse + 23 sources</span>
            <span className="font-mono">fingerprint {SCAN.fingerprint}</span>
          </div>
        </div>

        {/* Score panel */}
        <section
          className="rounded-2xl border p-6 mb-8"
          style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}
        >
          <div className="flex flex-wrap items-end gap-8">
            <div>
              <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>Overall</p>
              <p className="text-5xl font-bold leading-none" style={{ color: scoreColor(SCAN.overall) }}>
                {SCAN.overall}
                <span className="text-lg font-medium" style={{ color: '#64748b' }}>/100</span>
              </p>
              <p className="text-sm mt-2" style={{ color: '#94a3b8' }}>Grade {SCAN.grade} · Needs work</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 flex-1 min-w-[260px]">
              {SCAN.categories.map((c) => (
                <div key={c.label}>
                  <p className="text-[11px] uppercase tracking-wider mb-1" style={{ color: '#94a3b8' }}>{c.label}</p>
                  <p className="text-2xl font-bold" style={{ color: scoreColor(c.score) }}>{c.score}</p>
                </div>
              ))}
            </div>
          </div>
          <p className="text-[12px] mt-5 leading-relaxed" style={{ color: '#64748b' }}>
            Categories start at 100 and lose points per verified finding. Design is the weakest at 65, and the report
            says so on its own summary line rather than burying it.
          </p>
        </section>

        {/* Vitals */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <Gauge size={18} style={{ color: '#818cf8' }} /> Core Web Vitals, as measured
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {SCAN.vitals.map((v) => (
              <div
                key={v.label}
                className="rounded-xl border p-4"
                style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.015)' }}
              >
                <p className="text-[11px] uppercase tracking-wider" style={{ color: '#94a3b8' }}>{v.label}</p>
                <p className="text-xl font-bold mt-1" style={{ color: '#e2e8f0' }}>{v.value}</p>
                <p className="text-[11px] mt-1 leading-snug" style={{ color: '#64748b' }}>{v.note}</p>
              </div>
            ))}
          </div>
          <div
            className="mt-3 flex gap-3 rounded-xl border p-4 text-[12px] leading-relaxed"
            style={{ borderColor: 'rgba(99,102,241,0.25)', background: 'rgba(99,102,241,0.05)', color: '#cbd5e1' }}
          >
            <Info size={15} className="flex-shrink-0 mt-0.5" style={{ color: '#818cf8' }} />
            <p>
              These are lab numbers. CrUX field data was unavailable for this URL because it does not have the roughly
              1,000 monthly Chrome visits CrUX requires, and the report says that instead of substituting a number.
              {` ${SCAN.stability}.`}
            </p>
          </div>
        </section>

        {/* Findings */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <AlertTriangle size={18} style={{ color: '#f59e0b' }} /> What the run found
          </h2>
          <p className="text-sm mb-4" style={{ color: '#94a3b8' }}>
            {SCAN.counts.total} findings: {SCAN.counts.critical} critical, {SCAN.counts.medium} medium,{' '}
            {SCAN.counts.low} low. The report ranks them by points recoverable, highest first.
          </p>
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
            {SCAN.topFixes.map((f, i) => (
              <div
                key={f.title}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
                style={{ borderTop: i === 0 ? 'none' : '1px solid rgba(255,255,255,0.06)' }}
              >
                <span className="text-[11px] font-mono w-5" style={{ color: '#64748b' }}>{i + 1}</span>
                <span className="text-sm flex-1 min-w-[200px]">{f.title}</span>
                <span
                  className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded"
                  style={
                    f.severity === 'High'
                      ? { background: 'rgba(239,68,68,0.12)', color: '#f87171' }
                      : { background: 'rgba(245,158,11,0.12)', color: '#fbbf24' }
                  }
                >
                  {f.impact}
                </span>
              </div>
            ))}
          </div>
          <p className="text-[12px] mt-3 leading-relaxed" style={{ color: '#64748b' }}>
            Read the first finding with your own judgment: this page is text-only on purpose, so "no images detected"
            costs it very little. The engine reports what it measured; deciding what matters is still your call, and
            the fix plan ranks by expected gain, not by how alarming a line sounds.
          </p>
        </section>

        {/* Trust panel */}
        <section className="mb-8">
          <h2 className="text-xl font-semibold mb-3 flex items-center gap-2">
            <Shield size={18} style={{ color: '#34d399' }} /> Trust and infrastructure checks
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {SCAN.trust.map((t) => (
              <div
                key={t.label}
                className="flex items-center gap-3 rounded-lg border px-4 py-3"
                style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.015)' }}
              >
                {t.ok ? (
                  <CheckCircle2 size={15} style={{ color: '#10b981' }} />
                ) : (
                  <XCircle size={15} style={{ color: '#ef4444' }} />
                )}
                <span className="text-sm flex-1">{t.label}</span>
                <span className="text-[12px]" style={{ color: '#94a3b8' }}>{t.value}</span>
              </div>
            ))}
          </div>
        </section>

        {/* What this means */}
        <section
          className="rounded-2xl border p-6 mb-8"
          style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}
        >
          <h2 className="text-lg font-semibold mb-3">What the paid report adds</h2>
          <ul className="space-y-2 text-sm" style={{ color: '#cbd5e1' }}>
            <li>Every finding, not just the top three, with the signal that produced it.</li>
            <li>Copy-paste fixes for the issues we can write code for, ranked by points recoverable.</li>
            <li>The raw Lighthouse and PageSpeed JSON behind each score, so you can check our arithmetic.</li>
            <li>A white-label PDF export for client work.</li>
          </ul>
          <p className="text-[12px] mt-4" style={{ color: '#64748b' }}>
            The free report above is the same engine and the same data sources. Paying unlocks depth and export, not a
            different score.
          </p>
        </section>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold"
            style={{ background: '#6366f1', color: '#fff' }}
          >
            Run this on your own site <ArrowRight size={15} />
          </Link>
          <Link
            to="/methodology"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border"
            style={{ borderColor: 'rgba(255,255,255,0.12)', color: '#cbd5e1' }}
          >
            How the scores are computed
          </Link>
          <Link
            to="/transparency"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold border"
            style={{ borderColor: 'rgba(255,255,255,0.12)', color: '#cbd5e1' }}
          >
            Our own scores and limits
          </Link>
        </div>

        <p className="text-[11px] mt-8 leading-relaxed" style={{ color: '#475569' }}>
          Source: a single ScanoraAI audit of {SCAN.url}, {SCAN.scannedAt}, probe region {SCAN.region}, fingerprint{' '}
          {SCAN.fingerprint}. If the site changes, a later run will score differently and this page will be replaced
          with the newer run rather than edited.
        </p>
      </div>
    </div>
  );
}
