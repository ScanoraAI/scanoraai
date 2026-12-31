/**
 * TrustLogosStrip — Dual-track infinite marquee of 18 verified signals
 * plus privacy/compliance commitment pills.
 * Zero external assets; pauses on hover; wraps cleanly under reduced motion.
 */
import {
  Lock, ShieldCheck, EyeOff, Database,
  Accessibility, ShieldAlert, Wifi, Code2, Leaf,
  Layers, Globe, Clock, FileJson, Map, Image as ImageIcon, Network,
  Terminal, FileCode, KeyRound, Cookie, Link2Off, FileWarning, ShieldX,
} from 'lucide-react';
import { Link } from 'react-router-dom';

interface LogoItem {
  name: string;
  detail: string;
  svg: React.ReactNode;
  group: 'source' | 'compliance';
}

const LOGOS: LogoItem[] = [
  {
    name: 'Google PageSpeed',
    detail: 'Lighthouse + CrUX',
    group: 'source',
    svg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="currentColor" />
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor" opacity="0.72" />
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="currentColor" opacity="0.52" />
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="currentColor" opacity="0.88" />
      </svg>
    ),
  },
  {
    name: 'Lighthouse',
    detail: 'Perf · SEO · A11y · BP',
    group: 'source',
    svg: (
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 2 L8 6 L8 8 L16 8 L16 6 Z" />
        <path d="M9 8 L9 14 L15 14 L15 8" />
        <path d="M7 14 L17 14 L18 22 L6 22 Z" />
        <line x1="12" y1="2" x2="12" y2="0" opacity="0.6" />
      </svg>
    ),
  },
  { name: 'axe-core', detail: 'WCAG 2.1 AA', group: 'source', svg: <Accessibility size={18} strokeWidth={1.9} /> },
  { name: 'Mozilla Observatory', detail: 'Security headers', group: 'source', svg: <ShieldAlert size={18} strokeWidth={1.9} /> },
  { name: 'SSL Labs', detail: 'TLS / cert grade', group: 'source', svg: <Lock size={18} strokeWidth={1.9} /> },
  { name: 'Safe Browsing', detail: 'Malware screen', group: 'source', svg: <Wifi size={18} strokeWidth={1.9} /> },
  { name: 'W3C Validator', detail: 'HTML standards', group: 'source', svg: <Code2 size={18} strokeWidth={1.9} /> },
  { name: 'Website Carbon', detail: 'Sustainability', group: 'source', svg: <Leaf size={18} strokeWidth={1.9} /> },
  { name: 'Wappalyzer', detail: 'Tech stack', group: 'source', svg: <Layers size={18} strokeWidth={1.9} /> },
  { name: 'DNS Health', detail: 'SPF · DMARC · MX', group: 'source', svg: <Globe size={18} strokeWidth={1.9} /> },
  { name: 'Wayback Machine', detail: 'Domain age', group: 'source', svg: <Clock size={18} strokeWidth={1.9} /> },
  { name: 'Schema.org', detail: 'JSON-LD validator', group: 'source', svg: <FileJson size={18} strokeWidth={1.9} /> },
  { name: 'Robots + Sitemap', detail: 'Crawl rules', group: 'source', svg: <Map size={18} strokeWidth={1.9} /> },
  { name: 'Image Audit', detail: 'Format · CLS risk', group: 'source', svg: <ImageIcon size={18} strokeWidth={1.9} /> },
  { name: 'Internal Link Graph', detail: 'Orphans · depth', group: 'source', svg: <Network size={18} strokeWidth={1.9} /> },
  { name: 'JS-Shell Detection', detail: 'SPA hydration', group: 'source', svg: <Terminal size={18} strokeWidth={1.9} /> },
  { name: 'Rendered Meta', detail: 'Post-JS head check', group: 'source', svg: <FileCode size={18} strokeWidth={1.9} /> },
  { name: 'TLS Cert Chain', detail: 'Expiry · OCSP', group: 'source', svg: <KeyRound size={18} strokeWidth={1.9} /> },
  { name: 'CDN Detection', detail: 'Cache headers', group: 'source', svg: <Network size={18} strokeWidth={1.9} /> },
  { name: 'Cookie Security', detail: 'Secure · HttpOnly', group: 'source', svg: <Cookie size={18} strokeWidth={1.9} /> },
  { name: 'Broken Links', detail: 'Top 10 sampled', group: 'source', svg: <Link2Off size={18} strokeWidth={1.9} /> },
  { name: 'Exposed Files', detail: '.env · .git probe', group: 'source', svg: <FileWarning size={18} strokeWidth={1.9} /> },
  { name: 'Mixed Content', detail: 'HTTP on HTTPS', group: 'source', svg: <ShieldX size={18} strokeWidth={1.9} /> },

  // Compliance
  { name: 'Consent-first analytics', detail: 'EU data privacy', group: 'compliance', svg: <ShieldCheck size={17} strokeWidth={1.9} /> },
  { name: 'Public URL audits', detail: 'See our privacy policy', group: 'compliance', svg: <EyeOff size={17} strokeWidth={1.9} /> },
  { name: 'No tracking before consent', detail: 'Optional analytics only', group: 'compliance', svg: <Database size={17} strokeWidth={1.9} /> },
];

const SOURCE_ROW_A = LOGOS.filter((l) => l.group === 'source').slice(0, 12);
const SOURCE_ROW_B = LOGOS.filter((l) => l.group === 'source').slice(12);
const COMPLIANCE_LOGOS = LOGOS.filter((l) => l.group === 'compliance');

function SignalChip({ logo }: { logo: LogoItem }) {
  return (
    <div
      className="bx-ticker-item px-4 py-2.5 rounded-2xl transition-colors"
      style={{
        background: 'rgba(13, 19, 38, 0.85)',
        border: '1px solid rgba(124, 140, 255, 0.2)',
      }}
    >
      <span className="flex-shrink-0" style={{ color: '#22d3ee' }}>
        {logo.svg}
      </span>
      <span className="flex flex-col leading-tight">
        <span className="text-xs font-bold" style={{ color: '#f1f5ff' }}>
          {logo.name}
        </span>
        <span className="text-[11px]" style={{ color: '#94a3b8' }}>
          {logo.detail}
        </span>
      </span>
    </div>
  );
}

export default function TrustLogosStrip() {
  return (
    <section
      aria-labelledby="audit-sources-heading"
      className="relative py-12 sm:py-16 overflow-hidden"
      style={{
        background: 'linear-gradient(180deg, #05070f 0%, #080d1c 50%, #05070f 100%)',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 mb-7 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] mb-1.5" style={{ color: '#22d3ee' }}>
            Powered by 18 Verified Signals
          </p>
          <h2
            id="audit-sources-heading"
            className="bx-display"
            style={{ fontSize: 'clamp(2.2rem, 4.4vw, 3.6rem)', color: '#f8fafc' }}
          >
            Measured Signals. <span className="bx-grad-electric">Clear Limits.</span>
          </h2>
        </div>
        <p className="text-sm max-w-sm" style={{ color: '#94a3b8' }}>
          10 third-party sources, 5 HTML parsers and 3 counted runtime probes, plus 5 supplementary checks. Availability varies; unavailable data is labelled.
        </p>
      </div>

      {/* Marquee Row A */}
      <div className="bx-marquee mb-3.5" style={{ '--bx-marquee-dur': '42s' } as React.CSSProperties}>
        <div className="bx-marquee-track">
          {SOURCE_ROW_A.map((logo) => (
            <SignalChip key={logo.name} logo={logo} />
          ))}
          {SOURCE_ROW_A.map((logo) => (
            <div key={`dup-${logo.name}`} aria-hidden="true" className="bx-marquee-dup">
              <SignalChip logo={logo} />
            </div>
          ))}
        </div>
      </div>

      {/* Marquee Row B (reverse) */}
      <div className="bx-marquee bx-marquee-reverse" style={{ '--bx-marquee-dur': '46s' } as React.CSSProperties}>
        <div className="bx-marquee-track">
          {SOURCE_ROW_B.map((logo) => (
            <SignalChip key={logo.name} logo={logo} />
          ))}
          {SOURCE_ROW_B.map((logo) => (
            <div key={`dup-${logo.name}`} aria-hidden="true" className="bx-marquee-dup">
              <SignalChip logo={logo} />
            </div>
          ))}
        </div>
      </div>

      {/* Real verification destinations already documented by the engine. */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 flex flex-wrap gap-3 sm:gap-5 text-sm">
        <Link to="/methodology#third-party" className="font-semibold underline underline-offset-4 hover:text-cyan-300" style={{ color: '#a5b4fc' }}>Explore the audit data sources</Link>
        <Link to="/methodology#verification" className="font-semibold underline underline-offset-4 hover:text-cyan-300" style={{ color: '#a5b4fc' }}>How to verify results</Link>
        <Link to="/methodology#limits" className="font-semibold underline underline-offset-4 hover:text-cyan-300" style={{ color: '#a5b4fc' }}>What automated audits cannot check</Link>
      </div>

      {/* Compliance pills */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 mt-9 pt-7 border-t flex flex-wrap items-center justify-center gap-3" style={{ borderColor: 'rgba(124,140,255,0.16)' }}>
        <span className="text-xs font-bold uppercase tracking-[0.16em] mr-2" style={{ color: '#94a3b8' }}>
          Privacy posture:
        </span>
        {COMPLIANCE_LOGOS.map((logo) => (
          <div
            key={logo.name}
            className="inline-flex items-center gap-2.5 px-4 py-2 rounded-full"
            style={{
              background: 'rgba(16, 185, 129, 0.08)',
              border: '1px solid rgba(52, 211, 153, 0.28)',
              color: '#a7f3d0',
            }}
          >
            {logo.svg}
            <span className="text-xs font-bold" style={{ color: '#ecfdf5' }}>{logo.name}</span>
            <span className="text-[11px] hidden sm:inline" style={{ color: '#94d5bd' }}>· {logo.detail}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
