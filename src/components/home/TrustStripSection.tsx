/**
 * TrustStripSection — "18 verified data sources" proof band.
 *
 * Upgraded from a simple text strip to a scannable source grid with
 * category grouping, verified badges, and a CTA. Sits between the
 * Before/After slider and the Testimonials grid.
 */
import { Zap, CheckCircle2 } from 'lucide-react';

interface TrustStripSectionProps {
  onAuditClick: () => void;
}

const SOURCE_GROUPS = [
  {
    label: 'Performance',
    color: '#4285F4',
    sources: ['Google Lighthouse', 'PageSpeed Insights', 'CrUX Field Data', 'Core Web Vitals'],
  },
  {
    label: 'SEO & Crawl',
    color: '#34A853',
    sources: ['W3C HTML Validator', 'Robots.txt Parser', 'Sitemap Probe', 'Canonical Checker'],
  },
  {
    label: 'Security',
    color: '#10b981',
    sources: ['SSL Labs (TLS)', 'Mozilla Observatory', 'Google Safe Browsing', 'HSTS Probe'],
  },
  {
    label: 'Accessibility & UX',
    color: '#ec4899',
    sources: ['axe-core WCAG 2.1', 'Viewport Probe', 'Touch Target Probe'],
  },
  {
    label: 'Intelligence',
    color: '#a763f1',
    sources: ['Wappalyzer (Tech Stack)', 'Website Carbon', 'Wayback Domain Age'],
  },
];

export default function TrustStripSection({ onAuditClick }: TrustStripSectionProps) {
  return (
    <section
      className="py-14 relative overflow-hidden"
      style={{
        background: '#080a18',
        borderTop: '1px solid rgba(255,255,255,0.04)',
        borderBottom: '1px solid rgba(255,255,255,0.04)',
      }}
    >
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 70% 80% at 50% 50%, rgba(99,102,241,0.05) 0%, transparent 70%)',
        }}
      />

      <div className="container mx-auto max-w-5xl px-4 relative z-10">
        {/* Header */}
        <div className="text-center mb-8">
          <p
            className="text-[11px] font-black uppercase tracking-widest mb-2"
            style={{ color: 'rgba(0,229,255,0.5)', letterSpacing: '0.18em' }}
          >
            Engine transparency
          </p>
          <h2
            className="text-xl font-black mb-2"
            style={{ color: '#e2e8f0', letterSpacing: '-0.02em' }}
          >
            18 verified data sources. Every audit.
          </h2>
          <p className="text-sm" style={{ color: 'rgba(148,163,184,0.55)' }}>
            Not estimates. Not cached data. Live checks from 18 independent sources on every scan.
          </p>
        </div>

        {/* Source grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {SOURCE_GROUPS.map((group) => (
            <div
              key={group.label}
              className="rounded-2xl p-4"
              style={{
                background: `${group.color}08`,
                border: `1px solid ${group.color}22`,
              }}
            >
              <div className="flex items-center gap-2 mb-3">
                <div
                  className="w-1.5 h-4 rounded-full"
                  style={{ background: group.color, boxShadow: `0 0 8px ${group.color}60` }}
                />
                <span
                  className="text-[10px] font-black uppercase tracking-widest"
                  style={{ color: group.color }}
                >
                  {group.label}
                </span>
              </div>
              <ul className="space-y-1.5">
                {group.sources.map((src) => (
                  <li key={src} className="flex items-center gap-2">
                    <CheckCircle2
                      size={10}
                      style={{ color: group.color, flexShrink: 0, opacity: 0.8 }}
                    />
                    <span className="text-[11px] font-medium" style={{ color: 'rgba(203,213,225,0.75)' }}>
                      {src}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Total count card */}
          <div
            className="rounded-2xl p-4 flex flex-col items-center justify-center text-center"
            style={{
              background: 'rgba(99,102,241,0.06)',
              border: '1px solid rgba(99,102,241,0.2)',
            }}
          >
            <div
              className="text-5xl font-black mb-1 tabular-nums"
              style={{
                background: 'linear-gradient(135deg, #00e5ff, #6366F1, #a763f1)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text',
                lineHeight: 1,
              }}
            >
              18
            </div>
            <div className="text-xs font-black uppercase tracking-widest mb-1" style={{ color: '#818cf8' }}>
              Verified Sources
            </div>
            <div className="text-[10px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
              10 third-party APIs<br />5 in-house parsers<br />3 in-process probes
            </div>
          </div>
        </div>

        {/* CTA row */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            onClick={onAuditClick}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold transition-all"
            style={{
              background: 'rgba(99,102,241,0.12)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#a5b4fc',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.22)';
              e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.12)';
              e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)';
            }}
          >
            <Zap size={13} style={{ color: '#818cf8' }} /> Run Free Audit →
          </button>
          <a
            href="/methodology"
            className="text-xs font-semibold transition-colors"
            style={{ color: 'rgba(148,163,184,0.45)' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'rgba(148,163,184,0.8)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'rgba(148,163,184,0.45)'; }}
          >
            Read the full methodology →
          </a>
        </div>

        <div
          className="mt-8 h-px mx-auto max-w-xs"
          style={{
            background:
              'linear-gradient(90deg, transparent, rgba(99,102,241,0.2), transparent)',
          }}
        />
      </div>
    </section>
  );
}
