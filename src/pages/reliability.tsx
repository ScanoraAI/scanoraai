/**
 * /reliability — Public reliability and quota documentation.
 *
 * Why this page exists:
 *   The audit engine pulls from 10 third-party providers (PSI, Mozilla
 *   Observatory, W3C, SSL Labs, Safe Browsing, Website Carbon, axe-core,
 *   tech detection, DNS health, Wayback Machine) plus 5 in-house parsers
 *   (content-SEO, schema.org, robots/sitemap, image audit, link graph).
 *   Each has its own quota, throttling
 *   policy, and failure mode. When something is throttled or rate-limited,
 *   the audit silently falls back to "data unavailable" rather than
 *   inventing a fake score — but until now we've never publicly said
 *   what those limits are or what users should expect when they hit them.
 *
 *   This page closes that gap. It's the honesty receipt for our
 *   "fail-silent" contract: the table below tells users exactly which
 *   provider can fail, why, and what the audit looks like when it does.
 *
 *   Linked from the footer and from the methodology page; surfaced in
 *   the audit-results "data sources" panel as a "What if a source is
 *   unavailable?" link.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { Shield, Activity, AlertTriangle, CheckCircle2, ExternalLink, Clock, Database } from 'lucide-react';

interface ProviderRow {
  name: string;
  category: string;
  quota: string;
  throttling: string;
  /** What the audit looks like when this provider fails or is throttled. */
  degradedMode: string;
  /** Public verification URL. */
  citation: string;
  /** Average wall-clock duration. */
  typicalDuration: string;
}

const PROVIDERS: ProviderRow[] = [
  {
    name: 'Google PageSpeed Insights (PSI)',
    category: 'Performance + Core Web Vitals',
    quota: '25,000 requests/day per API key. We rotate across 4 keys (100,000/day combined).',
    throttling:
      'Google enforces a soft per-second limit (~5/s/key). Our circuit breaker opens after 3 consecutive 429/5xx responses on a key, then routes to the next key in the pool. Competitor benchmarking (POST /api/competitor-benchmark) is rate-limited to 1 request per IP per 10 minutes because each call burns 10 PSI requests (2 URLs × 5 runs).',
    degradedMode:
      'When all 4 keys are exhausted or returning errors, the audit completes WITHOUT a Lighthouse score. The Performance category reverts to structural-only signals (probe-derived). The audit shows a banner: "PSI temporarily unavailable — Lighthouse measurements skipped this run."',
    citation: 'https://developers.google.com/speed/docs/insights/v5/get-started',
    typicalDuration: '15-90s (5 runs × 2 devices × ~3-9s each, parallelised)',
  },
  {
    name: 'Chrome UX Report (CrUX)',
    category: 'Real-user field data',
    quota:
      'Pulled from PSI as a sub-feed; same 25,000/day quota applies. CrUX has no separate limit.',
    throttling: 'Inherits PSI throttling.',
    degradedMode:
      'CrUX is only available for sites with sufficient real-user traffic. When CrUX has no data for a URL (small sites, new sites, intranets), we say so explicitly: "CrUX field data unavailable for this URL — only Lighthouse lab data shown." We never substitute lab numbers for field numbers.',
    citation: 'https://developer.chrome.com/docs/crux/',
    typicalDuration: 'Free with PSI call',
  },
  {
    name: 'Mozilla Observatory',
    category: 'Security headers',
    quota: 'Free, no API key. Mozilla rate-limits to ~5 fresh scans/minute/IP.',
    throttling:
      'On rate-limit (429), Observatory returns a cached result if available, otherwise null. We respect the rate limit and queue requests when needed.',
    degradedMode:
      'When Observatory is unavailable, the Security category reverts to header-presence checks performed by our own probe. The grade letter (A/B/C) is omitted; users see "Mozilla Observatory: temporarily unavailable" in the data-sources panel.',
    citation: 'https://observatory.mozilla.org/',
    typicalDuration: '3-8s',
  },
  {
    name: 'W3C HTML Validator',
    category: 'HTML standards compliance',
    quota: 'Free, no API key. W3C asks for one request per second per IP.',
    throttling:
      'We hold to that limit by serialising W3C calls within a single audit. On 503/timeout, we silently skip and note it.',
    degradedMode:
      'When W3C is unavailable, the HTML-validation panel is omitted. We never claim a page passes HTML validation without seeing the W3C response.',
    citation: 'https://validator.w3.org/docs/api.html',
    typicalDuration: '5-10s',
  },
  {
    name: 'SSL Labs',
    category: 'TLS configuration grade',
    quota:
      'Free, no API key. SSL Labs caches results for ~24 hours and rate-limits fresh scans aggressively (one scan per IP per host every ~10 minutes).',
    throttling:
      'On a rate-limit response, we return null. SSL Labs scans are slow (1-3 minutes for a fresh run); we ONLY use cached results to keep audits fast.',
    degradedMode:
      'When no cached SSL Labs result exists, the TLS grade panel is omitted. Users see "SSL Labs: cache miss — re-run in a few minutes for a fresh grade." No invented grade.',
    citation: 'https://www.ssllabs.com/projects/ssllabs-apis/',
    typicalDuration: '~1s on cache hit, null on miss',
  },
  {
    name: 'Google Safe Browsing',
    category: 'Malware / phishing',
    quota: '10,000 requests/day per API key. Free tier.',
    throttling: 'Negligible — we use one lookup per audit.',
    degradedMode:
      'When the API is unavailable, the Safe Browsing badge is omitted from the report. We never claim a site is "safe" without a positive Google response.',
    citation: 'https://developers.google.com/safe-browsing/v4/lookup-api',
    typicalDuration: '<1s',
  },
  {
    name: 'Website Carbon',
    category: 'Sustainability',
    quota: 'Free, no API key. Website Carbon does not publish a public rate limit.',
    throttling:
      'We treat 429/5xx as null and move on. Empirically we see <0.1% failure rate.',
    degradedMode:
      'When unavailable, the Sustainability panel is omitted. The overall score is unaffected — sustainability is informational and does not feed the score formula.',
    citation: 'https://www.websitecarbon.com/',
    typicalDuration: '5-10s',
  },
  {
    name: 'axe-core (Deque)',
    category: 'Accessibility (WCAG 2.1 AA)',
    quota:
      'In-process — runs locally inside our server via jsdom. No external quota.',
    throttling:
      'Latency is bounded by the size of the rendered HTML. We cap analysis at 15 violation entries per page to keep payloads small.',
    degradedMode:
      'axe runs on the static DOM only — dynamic interactions (focus traps, ARIA-state changes triggered by JS) are not tested. We say so explicitly in the violation list. If jsdom fails to parse the HTML, the Accessibility category reverts to probe-derived structural signals.',
    citation: 'https://www.deque.com/axe/',
    typicalDuration: '300-800ms',
  },
  {
    name: 'On-page SEO checks',
    category: 'Content / SEO (NEW in v8.0)',
    quota: 'In-process — pure regex on the rendered HTML. No external quota.',
    throttling: 'Always finishes in <50ms.',
    degradedMode:
      'When the probe failed to capture rawHtml (network timeout during probe), the content-SEO provider returns null and the on-page checks panel is omitted. No invented findings.',
    citation: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
    typicalDuration: '<50ms',
  },
  {
    name: 'Schema.org / JSON-LD validation',
    category: 'Structured data / Rich Results (NEW in v8.0)',
    quota: 'In-process — extracts and parses <script type="application/ld+json"> blocks. No external quota.',
    throttling: 'Always finishes in <50ms.',
    degradedMode:
      'When rawHtml is missing the provider returns null. We validate against a hard-coded table of ~17 types that drive 95%+ of real Google Rich Results eligibility (Article, Product, Recipe, FAQPage, Event, Organization, etc.). For @types outside this table we emit "type not validated" rather than inventing pass/fail.',
    citation: 'https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data',
    typicalDuration: '<50ms',
  },
];

interface SlaCard {
  metric: string;
  target: string;
  description: string;
  icon: typeof Shield;
}

const SLA_CARDS: SlaCard[] = [
  {
    metric: 'Audit completion',
    target: '99.5% / 30 days',
    description:
      'Percentage of audit jobs that finish within their 12-minute outer watchdog. Tracked via the engine\'s own `processingTimeMs` field; published weekly on the /transparency page.',
    icon: Activity,
  },
  {
    metric: 'AI explanation grounding',
    target: '100%',
    description:
      'Every AI-written explanation we ship is post-validated against the input JSON via the constrained schema parser (whatChanged contains a real number/tech/category, citation key exists in the data). Anything that fails validation is silently discarded — the audit shows the verified-fix block alone, with no AI prose.',
    icon: Shield,
  },
  {
    metric: 'Verified fix coverage',
    target: '> 90% of common findings',
    description:
      'Our fix library currently covers 25 signal IDs that account for >90% of real audit findings. Long-tail signals fall through to AI-prose-only mode, clearly labelled. We add new fixes as we see them in production.',
    icon: CheckCircle2,
  },
  {
    metric: 'Provider-failure recovery',
    target: 'Fail-silent on 100% of provider errors',
    description:
      'Every provider returns null on any failure (rate-limit, timeout, malformed response, network error). The orchestrator never blocks the audit on a single provider, never invents data to fill a gap, and surfaces "unavailable" status in the data-sources panel.',
    icon: AlertTriangle,
  },
];

export default function ReliabilityPage() {
  return (
    <main className="min-h-screen" style={{ background: '#0f0f1a', color: '#e2e8f0' }}>
      <Helmet>
        <title>Reliability & data sources — ScanoraAI</title>
        <meta
          name="description"
          content="Public reliability documentation: per-provider quotas, throttling, degraded-mode behavior, and SLAs for the ScanoraAI website audit engine."
        />
        <link rel="canonical" href="https://scanoraai.com/reliability" />
        <meta property="og:title" content="Reliability & data sources — ScanoraAI" />
        <meta
          property="og:description"
          content="Per-provider quotas, throttling, and what the audit looks like when a source is unavailable."
        />
      </Helmet>

      <div className="max-w-5xl mx-auto px-6 py-16">
        <motion.header
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: 'easeOut' as const }}
          className="mb-12"
        >
          <p className="text-sm font-semibold uppercase tracking-[0.2em] mb-3" style={{ color: '#a763f1' }}>
            Reliability
          </p>
          <h1 className="text-4xl md:text-5xl font-bold mb-4" style={{ color: '#f1f5f9' }}>
            What we measure, and what happens when a source fails
          </h1>
          <p className="text-lg leading-relaxed max-w-3xl" style={{ color: '#cbd5e1' }}>
            The audit engine pulls from 10 third-party APIs, 5 in-house parsers, and 3 in-process probes (18 verified signals total; the 10 APIs + 5 parsers are our 15 verified data sources). Each external provider has its own quota, throttling
            policy, and failure mode. We never invent a number to cover a gap — when a source is
            unavailable, the audit says so. This page is the public receipt for that contract.
          </p>
        </motion.header>

        {/* SLA cards */}
        <section className="mb-16" aria-labelledby="sla-heading">
          <h2 id="sla-heading" className="text-2xl font-semibold mb-6" style={{ color: '#f1f5f9' }}>
            Operational targets
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SLA_CARDS.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.metric}
                  className="p-5 rounded-xl"
                  style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <Icon size={20} style={{ color: '#a763f1' }} />
                    <h3 className="text-base font-semibold" style={{ color: '#f1f5f9' }}>
                      {card.metric}
                    </h3>
                    <span
                      className="ml-auto text-xs font-mono px-2 py-1 rounded"
                      style={{ background: 'rgba(167,99,241,0.12)', color: '#c4b5fd' }}
                    >
                      {card.target}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed" style={{ color: '#94a3b8' }}>
                    {card.description}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Provider table */}
        <section className="mb-16" aria-labelledby="providers-heading">
          <h2 id="providers-heading" className="text-2xl font-semibold mb-2" style={{ color: '#f1f5f9' }}>
            Per-provider reliability
          </h2>
          <p className="text-sm mb-6" style={{ color: '#94a3b8' }}>
            For each provider: the quota or rate limit, how we throttle our own calls, and exactly what
            the audit looks like when the source is unavailable.
          </p>

          <div className="space-y-4">
            {PROVIDERS.map((p) => (
              <article
                key={p.name}
                className="p-5 rounded-xl"
                style={{ background: '#1a1a2e', border: '1px solid #2d2d4e' }}
              >
                <header className="flex items-start justify-between flex-wrap gap-2 mb-3">
                  <div>
                    <h3 className="text-lg font-semibold" style={{ color: '#f1f5f9' }}>
                      {p.name}
                    </h3>
                    <p className="text-xs mt-0.5" style={{ color: '#94a3b8' }}>
                      {p.category}
                    </p>
                  </div>
                  <a
                    href={p.citation}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-mono px-2 py-1 rounded hover:underline"
                    style={{ background: 'rgba(99,102,241,0.12)', color: '#a5b4fc' }}
                  >
                    Public docs <ExternalLink size={11} />
                  </a>
                </header>

                <dl className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3 text-sm">
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold mb-1" style={{ color: '#a763f1' }}>
                      Quota
                    </dt>
                    <dd style={{ color: '#cbd5e1' }}>{p.quota}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold mb-1" style={{ color: '#a763f1' }}>
                      Our throttling
                    </dt>
                    <dd style={{ color: '#cbd5e1' }}>{p.throttling}</dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold mb-1" style={{ color: '#a763f1' }}>
                      Typical duration
                    </dt>
                    <dd className="font-mono text-xs" style={{ color: '#cbd5e1' }}>
                      <Clock size={11} className="inline mr-1" />
                      {p.typicalDuration}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs uppercase tracking-wide font-semibold mb-1" style={{ color: '#f59e0b' }}>
                      What the audit looks like when this fails
                    </dt>
                    <dd style={{ color: '#fef3c7' }}>{p.degradedMode}</dd>
                  </div>
                </dl>
              </article>
            ))}
          </div>
        </section>

        {/* Honesty principles */}
        <section className="mb-16 p-6 rounded-xl" aria-labelledby="principles-heading"
          style={{ background: 'rgba(34,197,94,0.05)', border: '1px solid rgba(34,197,94,0.2)' }}>
          <h2 id="principles-heading" className="text-xl font-semibold mb-4 flex items-center gap-2" style={{ color: '#86efac' }}>
            <Shield size={20} />
            The four honesty rules
          </h2>
          <ol className="list-decimal pl-6 space-y-2 text-sm leading-relaxed" style={{ color: '#cbd5e1' }}>
            <li>
              <strong style={{ color: '#f1f5f9' }}>Fail silent, not loud.</strong> A provider that fails returns null. The
              audit completes; the affected panel is omitted; the data-sources list shows "unavailable".
              We never block the whole audit on one source.
            </li>
            <li>
              <strong style={{ color: '#f1f5f9' }}>Never invent.</strong> If we don't have a real measurement, we don't ship a
              number. Cells are empty, panels are omitted, scores are recomputed without the missing
              source. The badge "UNVERIFIED" appears next to anything that didn't trace to a populated
              upstream field.
            </li>
            <li>
              <strong style={{ color: '#f1f5f9' }}>AI prose is post-validated.</strong> Every AI-generated explanation is
              parsed against a strict JSON schema; the citation must reference a real input field;
              whatChanged must contain a real number, a detected-tech name, or a category keyword.
              Anything that fails the check is silently discarded — the verified-fix block stands alone.
            </li>
            <li>
              <strong style={{ color: '#f1f5f9' }}>Verified fixes own the code.</strong> The library at <code className="font-mono" style={{ color: '#a5b4fc' }}>fix-library.ts</code> is
              human-curated. The model writes the prose; the library writes the code. We never ship an
              LLM-generated code snippet as the canonical fix.
            </li>
          </ol>
        </section>

        {/* Cross-links */}
        <footer className="pt-8 border-t" style={{ borderColor: '#2d2d4e' }}>
          <p className="text-sm mb-3" style={{ color: '#94a3b8' }}>
            Related documentation:
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/methodology"
              className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded hover:underline"
              style={{ background: '#1a1a2e', color: '#a5b4fc', border: '1px solid #2d2d4e' }}
            >
              <Database size={13} />
              Methodology — full rule set
            </Link>
            <Link
              to="/transparency"
              className="inline-flex items-center gap-1.5 text-sm px-3 py-1.5 rounded hover:underline"
              style={{ background: '#1a1a2e', color: '#a5b4fc', border: '1px solid #2d2d4e' }}
            >
              <Activity size={13} />
              Transparency — we audit ourselves
            </Link>
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-bold px-4 py-1.5 rounded text-white"
              style={{ background: 'linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)' }}
            >
              Run Free Audit →
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
