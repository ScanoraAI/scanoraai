/**
 * PrintableReport
 *
 * A fully self-contained, print-optimised audit report.
 * Rendered off-screen (position:fixed, left:-9999px) at all times.
 * window.print() + the print-report.css media query make it the only
 * visible element on the printed page.
 *
 * Design rules:
 *  - White background, black/grey text only — no dark UI
 *  - No animations, no shadows that won't print, no Tailwind dark-mode classes
 *  - All styles are inline so the component is fully portable
 *  - Colour accents use -webkit-print-color-adjust: exact
 */

import type { AuditReport } from '@/lib/ai-engine';

// ─── Colour helpers ───────────────────────────────────────────────────────────
function scoreColor(n: number) {
  if (n >= 80) return '#16a34a';   // green-600
  if (n >= 60) return '#d97706';   // amber-600
  return '#dc2626';                // red-600
}
function scoreBg(n: number) {
  if (n >= 80) return '#f0fdf4';
  if (n >= 60) return '#fffbeb';
  return '#fef2f2';
}
function scoreBorder(n: number) {
  if (n >= 80) return '#bbf7d0';
  if (n >= 60) return '#fde68a';
  return '#fecaca';
}
function gradeColor(g: string) {
  if (g === 'A') return '#16a34a';
  if (g === 'B') return '#2563eb';
  if (g === 'C') return '#d97706';
  if (g === 'D') return '#ea580c';
  return '#dc2626';
}
function severityColor(s: string) {
  if (s === 'Critical') return '#dc2626';
  if (s === 'Medium')   return '#d97706';
  return '#6366f1';
}
function severityBg(s: string) {
  if (s === 'Critical') return '#fef2f2';
  if (s === 'Medium')   return '#fffbeb';
  return '#eef2ff';
}
function severityBorder(s: string) {
  if (s === 'Critical') return '#fecaca';
  if (s === 'Medium')   return '#fde68a';
  return '#c7d2fe';
}
function effortColor(e: string) {
  if (e === 'Low')  return '#16a34a';
  if (e === 'High') return '#dc2626';
  return '#d97706';
}
function vitalStatus(raw: number, good: number, poor: number, higherIsBetter = false) {
  if (higherIsBetter) {
    if (raw >= good) return { label: 'Good',       color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' };
    if (raw >= poor) return { label: 'Needs Work', color: '#d97706', bg: '#fffbeb', border: '#fde68a' };
    return             { label: 'Poor',       color: '#dc2626', bg: '#fef2f2', border: '#fecaca' };
  }
  if (raw <= good) return { label: 'Good',       color: '#16a34a', bg: '#f0fdf4', border: '#bbf7d0' };
  if (raw <= poor) return { label: 'Needs Work', color: '#d97706', bg: '#fffbeb', border: '#fde68a' };
  return             { label: 'Poor',       color: '#dc2626', bg: '#fef2f2', border: '#fecaca' };
}

// ─── Fix suggestion lookup (duplicated from audit-results to keep component self-contained) ──
function deriveFix(id: string): string {
  const fixes: Record<string, string> = {
    // SEO
    'missing-meta-desc':        'Write a unique 150–160 character meta description for each page. Include your primary keyword and a clear call-to-action.',
    'thin-meta-desc':           'Expand your meta description to 120–160 characters. Include your primary keyword and a value proposition.',
    'missing-og-tags':          'Add og:title, og:description, og:image, and og:url tags to every page. Use a 1200×630px image for og:image.',
    'no-schema':                'Add JSON-LD structured data (Organization, LocalBusiness, or Article schema) and validate with Google\'s Rich Results Test.',
    'no-canonical':             'Add <link rel="canonical"> to every page to prevent duplicate content penalties and consolidate link equity.',
    'missing-alt-text':         'Add descriptive alt attributes to all meaningful images. Use empty alt="" for decorative images.',
    'no-sitemap':               'Create an XML sitemap and submit it to Google Search Console. Most CMS platforms generate this automatically.',
    'sitemap-sparse':           'Expand your sitemap to include all indexable pages — products, blog posts, category pages, and landing pages.',
    'title-too-long':           'Shorten your page title to under 60 characters. Keep the primary keyword near the start and brand name at the end.',
    'title-too-short':          'Write a descriptive 50–60 character title tag with your primary keyword near the beginning.',
    'missing-title':            'Add a <title> tag to every page. 50–60 characters, primary keyword first, brand name last.',
    'missing-h1':               'Add exactly one H1 tag per page containing your primary keyword near the top of the page.',
    'multiple-h1':              'Reduce to exactly one H1 per page. Demote secondary headings to H2 or H3.',
    'no-https':                 'Install an SSL certificate and redirect all HTTP traffic to HTTPS. Use Let\'s Encrypt for a free certificate.',
    'robots-noindex':           'Remove the noindex directive from your robots meta tag. Check for <meta name="robots" content="noindex"> and delete it.',
    'robots-disallow-all':      'Edit robots.txt and change "Disallow: /" to "Disallow:" (empty) under User-agent: *. Test with Google Search Console.',
    'robots-disallow-crawlers': 'Remove Disallow directives for Googlebot, Bingbot, and other major crawlers from your robots.txt.',
    'no-robots-txt':            'Create a robots.txt file at your domain root and include a Sitemap: directive pointing to your XML sitemap.',
    'thin-content':             'Add substantial, relevant content — aim for at least 500–800 words covering the topic thoroughly.',
    'low-content':              'Expand the page content to at least 800–1,200 words with supporting sections, FAQs, or case studies.',
    'no-images':                'Add at least one high-quality, relevant image. Images increase engagement by up to 94%.',
    'low-internal-links':       'Add internal links to related content using descriptive anchor text. Aim for at least 5–10 internal links per page.',
    'hreflang':                 'Add hreflang attributes for language/regional targeting: <link rel="alternate" hreflang="en-US" href="...">.',
    'no-structured-reviews':    'Add AggregateRating or Review schema to enable star ratings in search results.',
    // Performance
    'slow-lcp':                 'Optimize server response time with caching, CDN, and image compression. Preload critical resources.',
    'no-image-compression':     'Convert images to WebP format and apply lossless compression. Use srcset for responsive images.',
    'render-blocking-resources':'Add defer/async to non-critical scripts. Inline critical CSS and defer non-critical stylesheets.',
    'no-caching':               'Configure Cache-Control headers. Set max-age=31536000 for static assets and use versioned filenames.',
    'large-dom':                'Reduce DOM size by removing unused elements and implementing virtual scrolling for long lists.',
    'no-gzip':                  'Enable Gzip or Brotli compression on your web server to reduce file sizes by 60–80%.',
    'excessive-images':         'Implement lazy loading with loading="lazy" on below-fold images. Use a CDN for image delivery.',
    'no-preconnect':            'Add <link rel="preconnect"> hints for third-party origins (fonts, analytics, CDNs) in your HTML head.',
    'no-lazy-loading':          'Add loading="lazy" to all images below the fold to reduce initial page weight by 30–50%.',
    'no-font-display':          'Add font-display: swap to @font-face declarations or append &display=swap to Google Fonts URLs.',
    'no-webp':                  'Convert images to WebP format. WebP provides 25–35% smaller file sizes than JPEG at equivalent quality.',
    'redirect-chain':           'Update links and canonical URLs to point directly to the final destination, eliminating redirect hops.',
    // UX
    'small-touch-targets':      'Increase buttons and interactive elements to at least 44×44px. Add padding rather than increasing font size.',
    'no-404-page':              'Create a custom 404 page with navigation links and a search box to retain users who hit broken links.',
    'no-cta-above-fold':        'Move your primary CTA button above the fold. Use high contrast colors and action-oriented text.',
    'no-breadcrumbs':           'Add breadcrumb navigation with schema.org BreadcrumbList markup to inner pages.',
    'no-search':                'Add site search functionality. Search users convert at 2–3× the rate of browsers.',
    'no-viewport-meta':         'Add <meta name="viewport" content="width=device-width, initial-scale=1"> to your HTML head.',
    'no-security-headers':      'Add X-Frame-Options: SAMEORIGIN and Content-Security-Policy headers to your server configuration.',
    'no-hsts':                  'Add Strict-Transport-Security: max-age=31536000; includeSubDomains to your server response headers.',
    'no-skip-nav':              'Add a visually hidden "Skip to main content" link as the first element in your body.',
    'no-aria-labels':           'Add aria-label attributes to icon buttons, image links, and form inputs without visible labels.',
    // Design
    'low-contrast':             'Increase text contrast to at least 4.5:1 against its background (WCAG AA). Use a contrast checker tool.',
    'no-favicon':               'Create a favicon.ico and add <link rel="icon" href="/favicon.ico"> to your HTML head.',
    'inconsistent-fonts':       'Establish a typography system with 2 font families maximum — one for headings, one for body text.',
    'no-mobile-layout':         'Implement responsive CSS using media queries. Test at 320px, 375px, 768px, and 1024px breakpoints.',
    'missing-cta-design':       'Make your primary CTA visually distinct with your brand\'s primary color and at least 4.5:1 contrast ratio.',
  };
  return fixes[id] ?? 'Review and fix this issue by following web best practices. Use Google Lighthouse for detailed guidance.';
}

// ─── Shared style tokens ──────────────────────────────────────────────────────
const S = {
  // Typography
  h1:      { fontSize: 22, fontWeight: 700, color: '#111827', margin: 0 } as React.CSSProperties,
  h2:      { fontSize: 14, fontWeight: 700, color: '#111827', margin: '0 0 10px 0', letterSpacing: '-0.01em' } as React.CSSProperties,
  h3:      { fontSize: 12, fontWeight: 600, color: '#374151', margin: 0 } as React.CSSProperties,
  body:    { fontSize: 10, color: '#374151', lineHeight: 1.6, margin: 0 } as React.CSSProperties,
  small:   { fontSize: 9,  color: '#6b7280', lineHeight: 1.5, margin: 0 } as React.CSSProperties,
  mono:    { fontFamily: 'ui-monospace, "Courier New", monospace' } as React.CSSProperties,
  label:   { fontSize: 8, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' as const, color: '#9ca3af' },
  // Layout
  card:    { background: '#ffffff', border: '1px solid #e5e7eb', borderRadius: 8, padding: '14px 16px', pageBreakInside: 'avoid' as const } as React.CSSProperties,
  row:     { display: 'flex', alignItems: 'center', gap: 8 } as React.CSSProperties,
  divider: { borderTop: '1px solid #f3f4f6', margin: '12px 0' } as React.CSSProperties,
};

// ─── Score circle (SVG, no animation) ────────────────────────────────────────
function ScoreCircle({ score, size = 72 }: { score: number; size?: number }) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (score / 100) * circ;
  const color = scoreColor(score);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)', flexShrink: 0 }}>
      <circle cx={size/2} cy={size/2} r={r} fill="none" stroke="#f3f4f6" strokeWidth={6} />
      <circle cx={size/2} cy={size/2} r={r} fill="none"
        stroke={color} strokeWidth={6}
        strokeDasharray={circ} strokeDashoffset={offset}
        strokeLinecap="round" />
    </svg>
  );
}

// ─── Score bar (horizontal) ───────────────────────────────────────────────────
function ScoreBar({ score, height = 5 }: { score: number; height?: number }) {
  return (
    <div style={{ background: '#f3f4f6', borderRadius: 99, height, overflow: 'hidden', flex: 1 }}>
      <div style={{ width: `${score}%`, height: '100%', background: scoreColor(score), borderRadius: 99 }} />
    </div>
  );
}

// ─── Section heading ──────────────────────────────────────────────────────────
function SectionHeading({ children, accent = '#6366f1' }: { children: React.ReactNode; accent?: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
      <div style={{ width: 3, height: 16, background: accent, borderRadius: 2, flexShrink: 0 }} />
      <h2 style={S.h2}>{children}</h2>
    </div>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
interface Props {
  report: AuditReport;
}

export default function PrintableReport({ report }: Props) {
  const displayUrl = report.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const scannedDate = new Date(report.scannedAt).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const scannedTime = new Date(report.scannedAt).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });
  // Deterministic report ID derived from URL + timestamp
  const reportId = `RVY-${Date.parse(report.scannedAt).toString(36).toUpperCase().slice(-6)}-${displayUrl.replace(/[^a-z0-9]/gi, '').slice(0, 4).toUpperCase()}`;

  // Top 5 issues: Critical first, then Medium, then Low
  const topIssues = [
    ...report.signals.filter(s => s.severity === 'Critical'),
    ...report.signals.filter(s => s.severity === 'Medium'),
    ...report.signals.filter(s => s.severity === 'Low'),
  ].slice(0, 5);

  const categories = [
    { key: 'seo',         label: 'SEO',         score: report.scores.seo,         grade: report.grades.seo,         driver: report.scoreDrivers.seo },
    { key: 'performance', label: 'Performance',  score: report.scores.performance, grade: report.grades.performance, driver: report.scoreDrivers.performance },
    { key: 'ux',          label: 'UX',           score: report.scores.ux,          grade: report.grades.ux,          driver: report.scoreDrivers.ux },
    { key: 'design',      label: 'Design',       score: report.scores.design,      grade: report.grades.design,      driver: report.scoreDrivers.design },
  ] as const;

  // Honesty contract: when Lighthouse didn't run, the metric fields are
  // empty sentinels (lcpSeconds === '', tbtMs === 0, etc.). Don't render
  // them as "0s" / "NaNs" — show a "Not measured" callout instead. The
  // dataSources block tells us whether we have anything to render here.
  const lighthouseAvailable = !!report.lighthouseAvailable;
  const vitals = lighthouseAvailable ? [
    { abbr: 'LCP',     name: 'Largest Contentful Paint', value: `${report.metrics.lcpSeconds}s`,    raw: parseFloat(report.metrics.lcpSeconds), good: 2.5, poor: 4.0 },
    { abbr: 'FCP',     name: 'First Contentful Paint',   value: `${report.metrics.fcpSeconds}s`,    raw: parseFloat(report.metrics.fcpSeconds), good: 1.8, poor: 3.0 },
    { abbr: 'TBT',     name: 'Total Blocking Time',      value: `${report.metrics.tbtMs}ms`,        raw: report.metrics.tbtMs,                  good: 200, poor: 600 },
    { abbr: 'CLS',     name: 'Cumulative Layout Shift',  value: report.metrics.clsScore,            raw: parseFloat(report.metrics.clsScore),   good: 0.1, poor: 0.25 },
    ...(report.metrics.mobileScore !== null ? [{ abbr: 'Mobile', name: 'Mobile Score', value: `${report.metrics.mobileScore}/100`, raw: report.metrics.mobileScore, good: 80, poor: 50, higherIsBetter: true }] : []),
    { abbr: 'A11y',    name: 'Accessibility',            value: `${report.metrics.accessibilityScore}/100`, raw: report.metrics.accessibilityScore, good: 80, poor: 50, higherIsBetter: true },
  ] : [];

  const overallColor  = scoreColor(report.scores.overall);
  const overallBg     = scoreBg(report.scores.overall);
  const overallBorder = scoreBorder(report.scores.overall);

  return (
    <div
      id="siteforge-print-report"
      style={{
        position: 'static',
        width: '100%',
        background: '#ffffff',
        color: '#111827',
        fontFamily: '"Inter", "Helvetica Neue", Arial, sans-serif',
        fontSize: 10,
        lineHeight: 1.5,
        padding: '32px 36px',
        boxSizing: 'border-box',
      }}
    >

      {/* ══════════════════════════════════════════════════════════════════════
          COVER / HEADER
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24, paddingBottom: 20, borderBottom: '2px solid #6366f1' }}>
        {/* Brand + title */}
        <div>
          {/* Logo mark */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <div style={{
              width: 28, height: 28, borderRadius: 7, flexShrink: 0,
              background: 'linear-gradient(135deg, #6366f1, #a763f1)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              {/* Lightning bolt SVG */}
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M8 2L4 8H7.5L6 12L10 6H6.5L8 2Z" fill="white" />
              </svg>
            </div>
            <span style={{ fontSize: 13, fontWeight: 700, color: '#111827', letterSpacing: '-0.02em' }}>ScanoraAI</span>
            <span style={{ fontSize: 9, color: '#9ca3af', fontWeight: 500, marginLeft: 2 }}>Website Audit Report</span>
          </div>

          <h1 style={{ ...S.h1, fontSize: 18, marginBottom: 4 }}>
            {report.pageTitle || displayUrl}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ ...S.body, ...S.mono, color: '#6366f1', fontWeight: 600 }}>{displayUrl}</span>
            <span style={{ ...S.small, color: '#d1d5db' }}>•</span>
            <span style={{ ...S.small }}>Scanned {scannedDate} at {scannedTime}</span>
          </div>
          <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
            {[
              { label: 'Report ID', value: reportId },
              { label: 'Engine', value: `v${report.metadata.engineVersion}` },
              { label: 'Signals', value: report.metadata.signalsAnalyzed.toLocaleString() },
              { label: 'Pages', value: String(report.metadata.pagesScanned) },
              { label: 'Scan time', value: `${(report.metadata.processingTimeMs / 1000).toFixed(1)}s` },
              ...(report.responseTimeMs > 0 ? [{ label: 'Server', value: `${report.responseTimeMs}ms` }] : []),
            ].map(m => (
              <div key={m.label} style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                <span style={S.label}>{m.label}</span>
                <span style={{ ...S.body, ...S.mono, fontWeight: 600, color: '#374151' }}>{m.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Overall score badge */}
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
          padding: '14px 20px', borderRadius: 12,
          background: overallBg, border: `1.5px solid ${overallBorder}`,
          minWidth: 110,
        }}>
          <ScoreCircle score={report.scores.overall} size={72} />
          <span style={{ fontSize: 28, fontWeight: 800, color: overallColor, lineHeight: 1, ...S.mono }}>{report.scores.overall}</span>
          <span style={{ fontSize: 9, color: '#6b7280', fontWeight: 500 }}>out of 100</span>
          <span style={{
            fontSize: 10, fontWeight: 700, color: overallColor,
            background: overallBg, border: `1px solid ${overallBorder}`,
            borderRadius: 99, padding: '2px 10px', marginTop: 2,
          }}>
            Grade {report.grades.overall}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 2 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: report.reachable ? '#16a34a' : '#dc2626' }} />
            <span style={{ ...S.small, color: report.reachable ? '#16a34a' : '#dc2626', fontWeight: 600 }}>
              {report.reachable ? 'Site reachable' : 'Site offline'}
            </span>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          AI INSIGHT
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{
        background: '#f5f3ff', border: '1px solid #c4b5fd', borderRadius: 8,
        padding: '10px 14px', marginBottom: 20,
        display: 'flex', gap: 10, alignItems: 'flex-start',
      }}>
        <div style={{
          width: 20, height: 20, borderRadius: 5, flexShrink: 0,
          background: 'linear-gradient(135deg, #6366f1, #a763f1)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="10" height="10" viewBox="0 0 14 14" fill="none">
            <path d="M8 2L4 8H7.5L6 12L10 6H6.5L8 2Z" fill="white" />
          </svg>
        </div>
        <div>
          <span style={{ ...S.label, color: '#7c3aed', display: 'block', marginBottom: 3 }}>AI Insight</span>
          <p style={{ ...S.body, color: '#4c1d95', margin: 0 }}>{report.auditSummary}</p>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 1 — CATEGORY SCORES
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: 22, pageBreakInside: 'avoid' }}>
        <SectionHeading>Category Scores</SectionHeading>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
          {categories.map(cat => (
            <div key={cat.key} style={{ ...S.card, padding: '12px 14px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                <span style={{ ...S.h3, fontSize: 11 }}>{cat.label}</span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: scoreColor(cat.score), ...S.mono }}>{cat.score}</span>
                  <span style={{
                    fontSize: 9, fontWeight: 700, width: 20, height: 20,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    borderRadius: 4, background: `${gradeColor(cat.grade)}15`, color: gradeColor(cat.grade),
                  }}>{cat.grade}</span>
                </div>
              </div>
              <ScoreBar score={cat.score} height={4} />
              <p style={{ ...S.small, marginTop: 6, color: '#6b7280' }}>{cat.driver}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 2 — TOP ISSUES
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: 22 }}>
        <SectionHeading accent="#dc2626">Top Issues Found</SectionHeading>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {topIssues.map((signal, i) => (
            <div key={signal.id} style={{
              ...S.card,
              borderLeft: `3px solid ${severityColor(signal.severity)}`,
              padding: '10px 14px',
            }}>
              {/* Issue header row */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 6 }}>
                {/* Index */}
                <div style={{
                  width: 20, height: 20, borderRadius: '50%', flexShrink: 0,
                  background: `${severityColor(signal.severity)}15`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: 9, fontWeight: 700, color: severityColor(signal.severity),
                }}>
                  {i + 1}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 3 }}>
                    <span style={{ ...S.h3, fontSize: 11 }}>{signal.title}</span>
                    {/* Severity badge */}
                    <span style={{
                      fontSize: 8, fontWeight: 700, padding: '2px 7px', borderRadius: 99,
                      background: severityBg(signal.severity),
                      color: severityColor(signal.severity),
                      border: `1px solid ${severityBorder(signal.severity)}`,
                      textTransform: 'uppercase', letterSpacing: '0.05em',
                    }}>
                      {signal.severity}
                    </span>
                    {/* Category badge */}
                    <span style={{
                      fontSize: 8, fontWeight: 600, padding: '2px 7px', borderRadius: 99,
                      background: '#f3f4f6', color: '#6b7280', border: '1px solid #e5e7eb',
                      textTransform: 'capitalize',
                    }}>
                      {signal.category}
                    </span>
                    {/* Detail chip */}
                    <span style={{
                      fontSize: 8, fontWeight: 600, padding: '2px 7px', borderRadius: 4,
                      background: `${severityColor(signal.severity)}08`,
                      color: severityColor(signal.severity),
                      border: `1px solid ${severityBorder(signal.severity)}`,
                      ...S.mono,
                    }}>
                      {signal.detail}
                    </span>
                  </div>
                </div>
                {/* Fix time */}
                <span style={{ ...S.small, flexShrink: 0, color: '#9ca3af' }}>Est. {signal.fixTime}</span>
              </div>

              {/* Three-column detail grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, marginLeft: 30 }}>
                {/* What's wrong */}
                <div style={{ background: '#f9fafb', borderRadius: 6, padding: '8px 10px', border: '1px solid #f3f4f6' }}>
                  <span style={{ ...S.label, display: 'block', marginBottom: 4 }}>What's wrong</span>
                  <p style={{ ...S.small, color: '#374151' }}>{signal.description}</p>
                </div>
                {/* Why it matters */}
                <div style={{ background: '#fffbeb', borderRadius: 6, padding: '8px 10px', border: '1px solid #fde68a' }}>
                  <span style={{ ...S.label, color: '#92400e', display: 'block', marginBottom: 4 }}>Why it matters</span>
                  <p style={{ ...S.small, color: '#78350f' }}>{signal.impact}</p>
                </div>
                {/* How to fix */}
                <div style={{ background: '#f0fdf4', borderRadius: 6, padding: '8px 10px', border: '1px solid #bbf7d0' }}>
                  <span style={{ ...S.label, color: '#166534', display: 'block', marginBottom: 4 }}>How to fix</span>
                  <p style={{ ...S.small, color: '#14532d' }}>{deriveFix(signal.id)}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 3 — RECOMMENDATIONS  (page break before)
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: 22, pageBreakBefore: 'always' }}>
        <SectionHeading accent="#6366f1">Recommendations</SectionHeading>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {report.recommendations.slice(0, 6).map((rec, i) => (
            <div key={i} style={{ ...S.card, display: 'flex', gap: 12, alignItems: 'flex-start', padding: '10px 14px' }}>
              {/* Priority circle */}
              <div style={{
                width: 24, height: 24, borderRadius: '50%', flexShrink: 0,
                background: 'linear-gradient(135deg, #eef2ff, #e0e7ff)',
                border: '1px solid #c7d2fe',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 10, fontWeight: 700, color: '#4f46e5',
              }}>
                {rec.priority}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                  <span style={{ ...S.h3, fontSize: 11 }}>{rec.title}</span>
                  <span style={{
                    fontSize: 8, fontWeight: 700, padding: '2px 7px', borderRadius: 99,
                    background: `${effortColor(rec.effort)}10`,
                    color: effortColor(rec.effort),
                    border: `1px solid ${effortColor(rec.effort)}30`,
                    textTransform: 'uppercase', letterSpacing: '0.05em',
                  }}>
                    {rec.effort} effort
                  </span>
                </div>
                <p style={{ ...S.small, color: '#374151', marginBottom: 5 }}>{rec.description}</p>
                {/* Impact row */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 6,
                  background: '#f5f3ff', borderRadius: 5, padding: '5px 8px',
                  border: '1px solid #e0e7ff',
                }}>
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
                  </svg>
                  <span style={{ ...S.small, color: '#4f46e5', fontWeight: 600 }}>Expected impact: </span>
                  <span style={{ ...S.small, color: '#4338ca' }}>{rec.estimatedImpact}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          SECTION 4 — METRICS
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{ marginBottom: 24 }}>
        <SectionHeading accent="#d97706">Performance Metrics</SectionHeading>

        {report.psiAccessChallenge && (
          <div style={{...S.card, padding:12, marginBottom:12, borderColor:'#fde68a', background:'#fffbeb'}}>
            <strong style={{color:'#92400e'}}>Verification interstitial excluded from Lighthouse data.</strong>
            <p style={S.small}>Desktop: {report.psiAccessChallenge.desktop}; Mobile: {report.psiAccessChallenge.mobile}. Only valid measurements contribute to recorded scores.
              {report.psiAccessChallenge.desktop === 'unavailable' && report.mobilePerfScore && <> Separate mobile lab median: {report.mobilePerfScore.score}/100.</>}
            </p>
          </div>
        )}
        {!lighthouseAvailable && report.psiAccessChallenge?.desktop !== 'unavailable' && (
          <div style={{
            ...S.card, padding: 14, marginBottom: 12,
            borderColor: '#fde68a', background: '#fffbeb',
          }}>
            <div style={{ ...S.body, fontWeight: 700, color: '#92400e', marginBottom: 4 }}>
              Core Web Vitals not measured for this audit
            </div>
            <div style={{ ...S.small, color: '#78350f' }}>
              Google PageSpeed Insights did not return data for this run. The vitals table is hidden because we will not display fabricated numbers. Run the audit again, or click the verify-yourself link in the online report to fetch fresh data directly from Google.
            </div>
          </div>
        )}

        {lighthouseAvailable && (
        <>
        {/* Web Vitals table */}
        <div style={{ ...S.card, padding: 0, overflow: 'hidden', marginBottom: 12 }}>
          {/* Table header */}
          <div style={{
            display: 'grid', gridTemplateColumns: '60px 1fr 80px 70px',
            background: '#f9fafb', borderBottom: '1px solid #e5e7eb',
            padding: '7px 14px', gap: 8,
          }}>
            {['Metric', 'Description', 'Value', 'Status'].map(h => (
              <span key={h} style={S.label}>{h}</span>
            ))}
          </div>
          {vitals.map((v, i) => {
            const st = vitalStatus(v.raw, v.good, v.poor, v.higherIsBetter);
            return (
              <div key={v.abbr} style={{
                display: 'grid', gridTemplateColumns: '60px 1fr 80px 70px',
                padding: '7px 14px', gap: 8, alignItems: 'center',
                borderBottom: i < vitals.length - 1 ? '1px solid #f3f4f6' : 'none',
                background: i % 2 === 0 ? '#ffffff' : '#fafafa',
              }}>
                <span style={{ ...S.body, ...S.mono, fontWeight: 700, color: '#6366f1' }}>{v.abbr}</span>
                <span style={{ ...S.small, color: '#374151' }}>{v.name}</span>
                <span style={{ ...S.body, ...S.mono, fontWeight: 700, color: st.color }}>{v.value}</span>
                <span style={{
                  fontSize: 8, fontWeight: 700, padding: '2px 7px', borderRadius: 99,
                  background: st.bg, color: st.color, border: `1px solid ${st.border}`,
                  textAlign: 'center',
                }}>
                  {st.label}
                </span>
              </div>
            );
          })}
        </div>
        </>
        )}

        {/* Additional metrics row — Load Time gated on Lighthouse, Issues Found always real */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 10 }}>
          {([
            ...(lighthouseAvailable && report.metrics.loadTime
              ? [{ label: 'Load Time', value: report.metrics.loadTime, color: report.metrics.loadTimeRaw > 3 ? '#dc2626' : '#16a34a' }]
              : []),
            ...(report.metrics.pageSize != null ? [{ label: 'Page Size', value: report.metrics.pageSize, color: parseFloat(report.metrics.pageSize) > 2 ? '#d97706' : '#16a34a' }] : []),
            ...(report.metrics.requestCount != null ? [{ label: 'HTTP Requests', value: String(report.metrics.requestCount), color: report.metrics.requestCount > 80 ? '#d97706' : '#16a34a' }] : []),
            { label: 'Issues Found', value: `${report.metrics.issueCount} (${report.metrics.criticalCount} critical)`, color: report.metrics.criticalCount > 0 ? '#dc2626' : '#16a34a' },
          ] as Array<{ label: string; value: string; color: string }>).map(m => (
            <div key={m.label} style={{ ...S.card, padding: '10px 14px', textAlign: 'center' }}>
              <span style={{ ...S.label, display: 'block', marginBottom: 4 }}>{m.label}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: m.color, ...S.mono }}>{m.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════════════════════
          FOOTER
      ══════════════════════════════════════════════════════════════════════ */}
      <div style={{
        borderTop: '1px solid #e5e7eb', paddingTop: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 18, height: 18, borderRadius: 4,
            background: 'linear-gradient(135deg, #6366f1, #a763f1)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <svg width="9" height="9" viewBox="0 0 14 14" fill="none">
              <path d="M8 2L4 8H7.5L6 12L10 6H6.5L8 2Z" fill="white" />
            </svg>
          </div>
          <span style={{ fontSize: 9, fontWeight: 700, color: '#374151' }}>ScanoraAI</span>
          <span style={{ ...S.small, color: '#d1d5db' }}>•</span>
          <span style={{ ...S.small }}>Signal-driven website audit · scanoraai.com</span>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
          <span style={{ ...S.small, ...S.mono, color: '#9ca3af' }}>ID: {reportId}</span>
          <span style={{ ...S.small, color: '#d1d5db' }}>•</span>
          <span style={{ ...S.small }}>Generated {scannedDate} at {scannedTime}</span>
          <span style={{ ...S.small, color: '#d1d5db' }}>•</span>
          <span style={{ ...S.small, ...S.mono, color: '#6366f1' }}>{displayUrl}</span>
        </div>
      </div>

    </div>
  );
}
