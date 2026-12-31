/**
 * /methodology — How ScanoraAI audits a website
 *
 * This page documents the engine's behaviour in detail, so technical
 * readers can verify our claim of honesty for themselves. It is the
 * human-readable counterpart to /.well-known/audit-methodology.json.
 *
 * Style note: every section below corresponds to a real engine behaviour.
 * If a section here describes something the engine doesn't actually do,
 * the page is a lie. Update this page in lockstep with engine changes.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Code2,
  Clock,
  Database,
  Globe,
  History,
  Layers,
  Lock,
  Microscope,
  Shield,
  Target,
  XCircle,
  Zap,
} from 'lucide-react';
import { EvidenceLabel } from '@/components/EvidenceLabel';
import { EVIDENCE_LABELS, type EvidenceLabel as EvidenceLabelType } from '@/lib/evidence-labels';
import { engineConfig, ISSUE_CATEGORY_LABEL } from '@/lib/engine-config';

const SECTIONS = [
  { id: 'principles', label: 'Principles' },
  { id: 'evidence-labels', label: 'Evidence labels (v8.1)' },
  { id: 'pipeline', label: 'Audit pipeline' },
  { id: 'lighthouse', label: 'Lighthouse / Core Web Vitals' },
  { id: 'crux', label: 'CrUX field data' },
  { id: 'structural', label: 'Structural signals' },
  { id: 'rule-set', label: `Full rule set (${ISSUE_CATEGORY_LABEL})` },
  { id: 'new-signals', label: 'New signals (v6)' },
  { id: 'third-party', label: 'Third-party sources (v7)' },
  { id: 'device-weighting', label: 'Device weighting (v7)' },
  { id: 'ai-explanations', label: 'AI explanations (v7)' },
  { id: 'multi-page', label: 'Multi-page audit' },
  { id: 'scoring', label: 'Scoring & ranking' },
  { id: 'reliability', label: 'Reliability' },
  { id: 'security', label: 'Security & abuse controls' },
  { id: 'verification', label: 'Verifying our numbers' },
  { id: 'benchmarks', label: 'Benchmarks & accuracy (roadmap)' },
  { id: 'limits', label: 'Known limits' },
  { id: 'changelog', label: 'Engine changelog' },
];

export default function MethodologyPage() {
  return (
    <div className="bx-scope bx-page bx-page--methodology min-h-screen" style={{ background: 'var(--bx-bg)', color: '#e2e8f0' }}>
      <Helmet>
        <title>Website Audit Methodology: 18 Signals & Scoring Math — ScanoraAI</title>
        <meta
          name="description"
          content="Exactly how ScanoraAI audits a website: 18 verified signals (10 third-party APIs + 5 in-house parsers + 3 in-process probes). Scoring math, AI explanations, reliability layer, and how to verify our numbers."
        />
        <link rel="canonical" href="https://scanoraai.com/methodology" />
        <meta property="og:title" content="Audit methodology — ScanoraAI" />
        <meta property="og:description" content="18 verified signals: 10 third-party APIs + 5 in-house parsers + 3 in-process probes. Scoring math, AI explanations, reliability layer, and how to verify our numbers — no black boxes." />
        <meta property="og:url" content="https://scanoraai.com/methodology" />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content="Audit methodology — ScanoraAI" />
        <meta name="twitter:description" content="18 verified signals: 10 third-party APIs + 5 in-house parsers + 3 in-process probes. Scoring math, AI explanations, and how to verify our numbers." />
      </Helmet>

      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        {/* Hero */}
        <div className="bx-page-hero bx-page-hero-grid mb-12 rounded-3xl px-5 sm:px-8 border border-indigo-400/15">
          <div className="bx-eyebrow bx-eyebrow-cyan mb-5">
            <Shield size={12} /> Audit methodology v11.0
          </div>
          <h1 className="bx-display bx-hero-title mb-4">
            How we audit a website
          </h1>
          <p className="bx-hero-sub">
            This page documents what the ScanoraAI engine actually does, signal-by-signal.
            Every audit draws <strong style={{ color: '#e2e8f0' }}>18 verified signals</strong> —
            broken down as <strong style={{ color: '#e2e8f0' }}>10 third-party APIs + 5 in-house parsers + 3 in-process probes</strong>.
            That math (10 + 5 + 3 = 18) is the canonical &ldquo;18 verified signals&rdquo; count
            referenced everywhere on this site, and the breakdown below lets you count it yourself.
            The 10 third-party APIs plus 5 in-house parsers are our <strong style={{ color: '#e2e8f0' }}>15 verified data sources</strong>;
            the 3 in-process probes are computed live while we inspect your page.
            AI translates every finding into plain-language explanations, but never produces a score.
            Every claim here corresponds to code you can read or output you can verify yourself.
            If you find a discrepancy, that&apos;s a bug &mdash; please tell us.
          </p>

          {/*
            V-5 verification box — enumerates all 18 signals so a reader can
            count them. Written 18 = 10 + 5 + 3 (NOT 23, the
            old phrasing that conflated in-process probes with parseable data
            sources). The numbered list is the math the headline claims; if
            we ever change the engine surface area, this list and the count
            must move together. See the evidence-label vocabulary for the
            canonical phrase constants.
          */}
          <div
            id="signal-inventory"
            className="mt-6 p-5 rounded-xl border max-w-2xl"
            style={{ borderColor: 'rgba(99,102,241,0.25)', background: 'rgba(99,102,241,0.05)' }}>
            <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: '#a5b4fc' }}>
              The 18 signals — count them yourself
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm" style={{ color: '#cbd5e1' }}>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-1.5" style={{ color: '#94a3b8' }}>
                  10 third-party APIs
                </p>
                <ol className="list-decimal list-inside space-y-0.5 marker:text-slate-500">
                  <li>Google PageSpeed Insights / Lighthouse</li>
                  <li>axe-core (WCAG 2.1 AA)</li>
                  <li>SSL Labs</li>
                  <li>Mozilla Observatory</li>
                  <li>Google Safe Browsing</li>
                  <li>W3C HTML Validator</li>
                  <li>Website Carbon</li>
                  <li>Wappalyzer tech-stack detection</li>
                  <li>DNS health (Cloudflare / Google DoH)</li>
                  <li>Wayback Machine (domain age)</li>
                </ol>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 mt-3 sm:mt-0" style={{ color: '#94a3b8' }}>
                  5 in-house parsers
                </p>
                <ol start={11} className="list-decimal list-inside space-y-0.5 marker:text-slate-500">
                  <li>Content-SEO parser</li>
                  <li>schema.org JSON-LD validator</li>
                  <li>robots.txt + sitemap.xml deep audit</li>
                  <li>Image weight / format audit</li>
                  <li>Internal-link graph + orphan detector</li>
                </ol>
                <p className="text-[11px] font-semibold uppercase tracking-wider mb-1.5 mt-3" style={{ color: '#94a3b8' }}>
                  3 in-process probes
                </p>
                <ol start={16} className="list-decimal list-inside space-y-0.5 marker:text-slate-500">
                  <li>JS-shell detection</li>
                  <li>Rendered-meta extraction</li>
                  <li>TLS certificate-chain inspection</li>
                </ol>
                <p className="text-[11px] mt-3 leading-relaxed" style={{ color: '#64748b' }}>
                  Also runs on every scan — CDN detection, cookie-security audit,
                  broken-link sampling, exposed-file detection, and mixed-content
                  detection. These ship in your report but fold into the relevant
                  security/quality signals; we don&apos;t count them toward the
                  headline 18 because they&apos;re derived from data we already
                  fetched, not independent evidence sources.
                </p>
              </div>
            </div>
            <p className="text-[12px] mt-4 leading-relaxed" style={{ color: '#94a3b8' }}>
              Items 1–10 are <strong style={{ color: '#cbd5e1' }}>third-party APIs</strong> —
              independent public services. Items 11–15 are <strong style={{ color: '#cbd5e1' }}>in-house parsers</strong> —
              checks we run on the page bytes we already fetched. Items 16–18 are
              <strong style={{ color: '#cbd5e1' }}> in-process probes</strong> — checks we
              compute by inspecting the live page during the scan. All 18 together = the
              canonical "18 verified signals" count used throughout the site
              (the 15 third-party APIs + in-house parsers are our "15 verified data sources").
            </p>
          </div>
          <p className="text-sm mt-3 leading-relaxed max-w-2xl" style={{ color: '#94a3b8' }}>
            <strong style={{ color: '#cbd5e1' }}>Scope note:</strong> Wappalyzer tech-stack detection runs via HTTP probe (server-side fetch).
            Technologies that are only loaded or revealed by a browser executing JavaScript — such as
            client-side analytics tags, dynamically injected frameworks, or SPA hydration signals — may
            not appear in results. Browser-based Wappalyzer will always detect more than a server-side probe.
          </p>
        </div>

        {/* TOC */}
        <nav className="mb-12 p-5 rounded-xl border" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
          <p className="text-[11px] font-semibold uppercase tracking-wider mb-3" style={{ color: '#94a3b8' }}>On this page</p>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {SECTIONS.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="hover:underline" style={{ color: '#a5b4fc' }}>
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        {/* Principles */}
        <Section id="principles" icon={Target} title="Three principles">
          <ul className="space-y-3 text-sm leading-relaxed">
            <li className="flex gap-3">
              <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
              <span><strong className="text-foreground">Only show numbers we measured.</strong> If we didn&apos;t crawl every page on the site, we don&apos;t print &ldquo;7 pages are missing meta descriptions.&rdquo; We say what we observed on the homepage and recommend a fuller crawl with a tool that actually does one.</span>
            </li>
            <li className="flex gap-3">
              <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
              <span><strong className="text-foreground">Lab data and field data are different things.</strong> Lighthouse runs an automated test from one machine. CrUX (Chrome User Experience Report) is what real Chrome users actually experienced over the last 28 days. We label both clearly and never mix them.</span>
            </li>
            <li className="flex gap-3">
              <CheckCircle2 size={16} className="flex-shrink-0 mt-0.5" style={{ color: '#10b981' }} />
              <span><strong className="text-foreground">Verifiable, not just trustworthy.</strong> Every audit links you to Google&apos;s own PageSpeed Insights tool with the same URL pre-filled, plus a download of the raw PSI response we received. You don&apos;t have to take our word for any of it.</span>
            </li>
          </ul>
        </Section>

        {/* Evidence labels — v8.1 credibility hardening */}
        <Section id="evidence-labels" icon={Layers} title="Evidence labels — how we describe confidence">
          <p className="text-sm leading-relaxed mb-3">
            Every finding, score, and source claim in ScanoraAI maps to one of seven canonical
            evidence labels. The label answers a single question: <em>how was this number produced?</em>
          </p>
          <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(148,163,184,0.85)' }}>
            We adopted this vocabulary in v8.1 (May 2026) after an audit review flagged that
            phrases like &ldquo;verified&rdquo;, &ldquo;estimated&rdquo;, &ldquo;AI-generated&rdquo;, and
            &ldquo;never estimated&rdquo; had drifted in meaning across the product. The labels are now
            shared across the report UI, the methodology page, and the engine&apos;s typed contracts.
          </p>
          <div className="space-y-2">
            {(Object.keys(EVIDENCE_LABELS) as EvidenceLabelType[]).map((label) => {
              const meta = EVIDENCE_LABELS[label];
              return (
                <div key={label} className="flex items-start gap-3 p-3 rounded-lg"
                  style={{ background: 'rgba(255,255,255,0.02)', border: `1px solid ${meta.color}22` }}>
                  <EvidenceLabel label={label} />
                  <p className="text-xs leading-relaxed flex-1" style={{ color: 'rgba(203,213,225,0.85)' }}>
                    {meta.description}
                  </p>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] mt-4 leading-relaxed" style={{ color: '#64748b' }}>
            Implementation: <code className="text-[11px]" style={{ color: '#a5b4fc' }}>the shared evidence-label module</code>
            {' '}(shared module) and{' '}
            <code className="text-[11px]" style={{ color: '#a5b4fc' }}>the evidence-label UI</code>
            {' '}(UI chip). See <Link to="/self-audit" style={{ color: '#a5b4fc' }} className="underline hover:opacity-80">/self-audit</Link>
            {' '}for the labels applied to a real audit run.
          </p>
        </Section>

        {/* Pipeline */}
        <Section id="pipeline" icon={Zap} title="The audit pipeline">
          <p className="text-sm leading-relaxed mb-4">
            Every audit goes through these stages, in order. Each stage has a kill-switch — if a stage fails clearly (DNS doesn&apos;t resolve, the URL serves a parking page, etc.), we stop and tell you instead of producing a bogus score.
          </p>
          <ol className="space-y-3 text-sm leading-relaxed list-decimal ml-5">
            <li><strong className="text-foreground">Pre-scan gate.</strong> 11 named checks: DNS resolution, TCP reachability, TLS validity, redirect loops, parked-domain detection, soft 404s, placeholder/under-construction pages (including unconfigured WordPress / Ghost / Drupal / Joomla installs), and empty shells. Failures emit <code className="text-[11px]" style={{ color: '#a5b4fc' }}>audit.gate.reject</code> with the named reason.</li>
            <li><strong className="text-foreground">HTTP probe.</strong> A single GET request to the homepage with a real user-agent. We extract: response time, content length, charset, response headers, the parsed DOM (heading hierarchy, image/link/form counts, schema.org JSON-LD, Open Graph tags, viewport meta, canonical, hreflang, robots), and security headers.</li>
            <li><strong className="text-foreground">PageSpeed Insights (Lighthouse + CrUX).</strong> Up to 5 independent runs per strategy (desktop + mobile) from Google&rsquo;s public PSI REST endpoint. An initial run checks for an explicit verification interstitial; remaining runs are parallel, and challenged runs are excluded. We take the median performance score across runs and flag high variance (&gt;15 points) explicitly. Desktop scores drive the main category scoring formula; the mobile performance score is surfaced separately as <code className="text-[11px]" style={{ color: '#a5b4fc' }}>mobilePerfScore</code> and used for the <code className="text-[11px]" style={{ color: '#a5b4fc' }}>mobileScore</code> metric. CrUX field data is extracted separately when Google has enough Chrome traffic for your site.</li>
            <li><strong className="text-foreground">Signal evaluation.</strong> Each signal is a pure function over the probe + Lighthouse data. Penalties are deterministic — same inputs always produce the same penalty.</li>
            <li><strong className="text-foreground">Recommendation ranking.</strong> Issues are ranked by a transparent formula (see the Scoring section below). No language model is involved in the ranking.</li>
            <li><strong className="text-foreground">Persistent storage.</strong> The full report and raw PSI response are saved to a database with a 90-day retention. Every report has a SHA-256 fingerprint of (URL, timestamp, scores, signal IDs) — if anyone edits the data, the fingerprint changes.</li>
          </ol>
        </Section>

        {/* Lighthouse */}
        <Section id="lighthouse" icon={Globe} title="Lighthouse and Core Web Vitals">
          <p className="text-sm leading-relaxed mb-4">
            Performance scores come from Google&apos;s <strong>PageSpeed Insights API v5</strong>, which runs the same Lighthouse engine you can run yourself at <a href="https://pagespeed.web.dev" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>pagespeed.web.dev</a>. We do not use a custom Lighthouse fork or modified scoring.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Box label="Run count">5 runs per strategy</Box>
            <Box label="Aggregation">Median score</Box>
            <Box label="High-variance flag">Triggers if max − min &gt; 15</Box>
            <Box label="Strategies tested">Desktop + Mobile (both)</Box>
            <Box label="Per-run timeout">120 seconds</Box>
            <Box label="Verbatim response">Stored and downloadable</Box>
          </div>
          <p className="text-sm leading-relaxed mb-3">
            Lighthouse is non-deterministic — even Google&apos;s own tool returns scores that vary by ±5 points between runs on the same URL. That&apos;s why we run it 5 times and use the median, and why our scores will sometimes differ slightly from a single re-run on pagespeed.web.dev.
          </p>
          <div className="p-4 rounded-xl border" style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#a5b4fc' }}>
              <strong>Desktop vs mobile scores:</strong> the main category scores (SEO, Performance, UX, Design) are driven by the desktop Lighthouse run. The mobile performance score is surfaced separately as <code className="text-[10px]">mobilePerfScore</code> in the report payload and shown in the audit results as your &ldquo;Mobile Performance&rdquo; score. Google&rsquo;s ranking algorithm uses mobile Core Web Vitals — if your mobile score differs significantly from your desktop score, that gap is worth prioritising.
            </p>
          </div>
        </Section>

        {/* CrUX */}
        <Section id="crux" icon={Database} title="CrUX field data — when it&rsquo;s available">
          <p className="text-sm leading-relaxed mb-4">
            The Chrome User Experience Report (CrUX) is real-user data Google publishes for sites with enough Chrome traffic. When CrUX data exists for a URL we show it explicitly and label it &ldquo;p75 real users&rdquo; — that&apos;s the 75th-percentile experience over the last 28 days, the standard Web Vitals threshold.
          </p>
          <p className="text-sm leading-relaxed mb-4">
            CrUX requires a minimum traffic threshold. Roughly 1 in 4 sites we audit don&apos;t meet it. When CrUX data is unavailable we show a clear &ldquo;Not enough real-world traffic&rdquo; panel — we never invent placeholder field values.
          </p>
          <p className="text-sm leading-relaxed">
            We also flag <strong>lab/field divergence</strong>: if Lighthouse&apos;s lab measurement is more than 20 points off the CrUX field measurement, that&apos;s a signal worth knowing about (typically the homepage was tested on a fast pipe but real users hit slower mobile networks).
          </p>
        </Section>

        {/* Structural */}
        <Section id="structural" icon={Code2} title="Structural signals">
          <p className="text-sm leading-relaxed mb-4">
            These come from the HTTP probe — we evaluate the homepage HTML directly:
          </p>
          <ul className="space-y-2 text-sm leading-relaxed">
            <li><strong className="text-foreground">SEO basics:</strong> title length and uniqueness, meta description presence and length, canonical, hreflang, Open Graph, schema.org JSON-LD, robots directives.</li>
            <li><strong className="text-foreground">Accessibility (homepage scope):</strong> language attribute, viewport meta, image alt count vs missing-alt count (real numbers — we count what&apos;s in the DOM we received).</li>
            <li><strong className="text-foreground">Security headers:</strong> HSTS, CSP, X-Frame-Options, Referrer-Policy, Permissions-Policy. Graded the same way <a href="https://securityheaders.com" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>securityheaders.com</a> does.</li>
            <li><strong className="text-foreground">Performance hints:</strong> resource counts and sizes from Lighthouse, missing width/height on images, render-blocking resources, unused CSS/JS opportunities.</li>
          </ul>
          <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#fbbf24' }}>
              <strong>What we actually crawl, and what we don&apos;t:</strong> every audit deeply analyses the homepage,
              then up to 9 more inner pages — discovered from the most-linked internal anchors on the homepage, with a
              sitemap.xml fallback when the homepage is link-sparse (SPAs, hero-only landing pages). Hard cap: 10 pages
              total, server-enforced. The actual page count varies — content-rich sites usually hit 10, single-page apps
              with no sitemap audit just the one. Every result page shows the live <em>&ldquo;Audited N pages&rdquo;</em>
              count from your specific run. The robots/sitemap source additionally HEAD-samples up to 10 evenly-spaced
              URLs from the sitemap to spot broken links — a sample, not an exhaustive check. Signals that say
              &ldquo;may be missing on inner pages&rdquo; reflect this bounded scope honestly. We do <em>not</em> crawl
              every URL on a 5,000-page site. For an exhaustive full-site crawl, use Screaming Frog or Sitebulb — they
              do that job properly.
            </p>
          </div>
        </Section>

        {/* Full rule set */}
        <Section id="rule-set" icon={Database} title={`Full rule set — all ${ISSUE_CATEGORY_LABEL}`}>
          <p className="text-sm leading-relaxed mb-6">
            Every check the engine runs, its source, the maximum penalty it can apply, and its confidence level.
            <strong className="text-foreground"> Verified</strong> = measured directly by Lighthouse or a third-party provider.
            <strong className="text-foreground"> Estimated</strong> = derived from structural HTML analysis.
          </p>

          {/* SEO */}
          <RuleGroup title="SEO" color="#10b981">
            {[
              { rule: 'title-missing',          source: 'Probe',       penalty: 20, conf: 'Verified',  desc: 'No <title> tag on the page.' },
              { rule: 'title-too-long',          source: 'Probe',       penalty: 8,  conf: 'Verified',  desc: 'Title exceeds 60 characters — truncated in SERPs.' },
              { rule: 'title-too-short',         source: 'Probe',       penalty: 5,  conf: 'Verified',  desc: 'Title under 10 characters — not descriptive.' },
              { rule: 'meta-description-missing',source: 'Probe',       penalty: 15, conf: 'Verified',  desc: 'No meta description tag.' },
              { rule: 'meta-description-long',   source: 'Probe',       penalty: 5,  conf: 'Verified',  desc: 'Meta description over 160 characters.' },
              { rule: 'h1-missing',              source: 'Probe',       penalty: 12, conf: 'Verified',  desc: 'No H1 tag on the page.' },
              { rule: 'multiple-h1',             source: 'Probe',       penalty: 6,  conf: 'Verified',  desc: 'More than one H1 — dilutes primary keyword signal.' },
              { rule: 'canonical-missing',       source: 'Probe',       penalty: 8,  conf: 'Verified',  desc: 'No canonical link tag — risk of duplicate content.' },
              { rule: 'canonical-self-mismatch', source: 'Probe',       penalty: 6,  conf: 'Verified',  desc: 'Canonical points to a different URL than the page.' },
              { rule: 'robots-noindex',          source: 'Probe',       penalty: 25, conf: 'Verified',  desc: 'Page has noindex directive — excluded from search.' },
              { rule: 'sitemap-missing',         source: 'Probe',       penalty: 8,  conf: 'Verified',  desc: 'No sitemap.xml found at /sitemap.xml or in robots.txt.' },
              { rule: 'robots-txt-missing',      source: 'Probe',       penalty: 5,  conf: 'Verified',  desc: 'No robots.txt found.' },
              { rule: 'og-tags-missing',         source: 'Probe',       penalty: 6,  conf: 'Verified',  desc: 'No Open Graph tags — poor social sharing previews.' },
              { rule: 'schema-missing',          source: 'Probe',       penalty: 5,  conf: 'Estimated', desc: 'No JSON-LD structured data detected.' },
              { rule: 'lh-seo-score',            source: 'Lighthouse',  penalty: 20, conf: 'Verified',  desc: 'Lighthouse SEO category score below threshold.' },
            ].map(r => <RuleRow key={r.rule} {...r} />)}
          </RuleGroup>

          {/* Performance */}
          <RuleGroup title="Performance" color="#f59e0b">
            {[
              { rule: 'lcp-slow',                source: 'Lighthouse',  penalty: 20, conf: 'Verified',  desc: 'LCP > 4s (poor). Largest Contentful Paint.' },
              { rule: 'lcp-needs-work',          source: 'Lighthouse',  penalty: 10, conf: 'Verified',  desc: 'LCP 2.5–4s (needs improvement).' },
              { rule: 'fcp-slow',                source: 'Lighthouse',  penalty: 12, conf: 'Verified',  desc: 'FCP > 3s. First Contentful Paint.' },
              { rule: 'tbt-high',                source: 'Lighthouse',  penalty: 15, conf: 'Verified',  desc: 'TBT > 600ms. Total Blocking Time.' },
              { rule: 'cls-high',                source: 'Lighthouse',  penalty: 12, conf: 'Verified',  desc: 'CLS > 0.25. Cumulative Layout Shift.' },
              { rule: 'ttfb-slow',               source: 'Probe',       penalty: 10, conf: 'Verified',  desc: 'Server response time > 800ms.' },
              { rule: 'no-response-compression', source: 'Probe',       penalty: 9,  conf: 'Verified',  desc: 'No gzip/brotli Content-Encoding header.' },
              { rule: 'no-cache-headers',        source: 'Probe',       penalty: 5,  conf: 'Verified',  desc: 'No Cache-Control, ETag, or Last-Modified.' },
              { rule: 'blocking-scripts-in-head',source: 'Probe',       penalty: 10, conf: 'Verified',  desc: '3+ non-async/defer scripts in <head>.' },
              { rule: 'render-blocking-resources',source:'Lighthouse',  penalty: 8,  conf: 'Verified',  desc: 'Lighthouse detected render-blocking resources.' },
              { rule: 'unused-css',              source: 'Lighthouse',  penalty: 6,  conf: 'Verified',  desc: 'Significant unused CSS bytes.' },
              { rule: 'unused-javascript',       source: 'Lighthouse',  penalty: 6,  conf: 'Verified',  desc: 'Significant unused JavaScript bytes.' },
              { rule: 'unoptimised-images',      source: 'Lighthouse',  penalty: 8,  conf: 'Verified',  desc: 'Images not in modern format (WebP/AVIF) or oversized.' },
              { rule: 'missing-image-dimensions',source: 'Probe',       penalty: 5,  conf: 'Estimated', desc: 'Images missing width/height — causes layout shift.' },
              { rule: 'lh-performance-score',    source: 'Lighthouse',  penalty: 20, conf: 'Verified',  desc: 'Lighthouse performance score below threshold.' },
            ].map(r => <RuleRow key={r.rule} {...r} />)}
          </RuleGroup>

          {/* UX / Accessibility */}
          <RuleGroup title="UX & Accessibility" color="#818cf8">
            {[
              { rule: 'missing-html-lang',       source: 'Probe',       penalty: 6,  conf: 'Verified',  desc: 'No lang attribute on <html>. WCAG 3.1.1 Level A.' },
              { rule: 'missing-viewport-meta',   source: 'Probe',       penalty: 10, conf: 'Verified',  desc: 'No viewport meta tag — broken mobile layout.' },
              { rule: 'images-missing-alt',      source: 'Probe',       penalty: 8,  conf: 'Verified',  desc: 'Images without alt text (count-weighted).' },
              { rule: 'lh-accessibility-score',  source: 'Lighthouse',  penalty: 20, conf: 'Verified',  desc: 'Lighthouse accessibility score below threshold.' },
              { rule: 'axe-violations',          source: 'axe-core',    penalty: 15, conf: 'Verified',  desc: 'WCAG 2.1 AA violations detected by axe-core.' },
              { rule: 'color-contrast',          source: 'Lighthouse',  penalty: 8,  conf: 'Verified',  desc: 'Text/background contrast ratio below 4.5:1.' },
              { rule: 'tap-targets-small',       source: 'Lighthouse',  penalty: 5,  conf: 'Verified',  desc: 'Touch targets smaller than 48×48px.' },
              { rule: 'form-labels-missing',     source: 'Lighthouse',  penalty: 6,  conf: 'Verified',  desc: 'Form inputs without associated labels.' },
              { rule: 'focus-visible-missing',   source: 'Lighthouse',  penalty: 5,  conf: 'Verified',  desc: 'Interactive elements lack visible focus indicator.' },
              { rule: 'heading-order-broken',    source: 'Probe',       penalty: 5,  conf: 'Estimated', desc: 'Heading hierarchy skips levels (H1→H3).' },
              { rule: 'no-https',                source: 'Probe',       penalty: 20, conf: 'Verified',  desc: 'Site not served over HTTPS.' },
              { rule: 'mixed-content',           source: 'Probe',       penalty: 8,  conf: 'Verified',  desc: 'HTTPS page loads HTTP sub-resources.' },
            ].map(r => <RuleRow key={r.rule} {...r} />)}
          </RuleGroup>

          {/* Security */}
          <RuleGroup title="Security" color="#ef4444">
            {[
              { rule: 'ssl-grade-low',           source: 'SSL Labs',    penalty: 15, conf: 'Verified',  desc: 'TLS grade below A (deprecated protocols, weak ciphers).' },
              { rule: 'ssl-expired',             source: 'SSL Labs',    penalty: 25, conf: 'Verified',  desc: 'TLS certificate expired or expiring within 14 days.' },
              { rule: 'hsts-missing',            source: 'Probe / Mozilla', penalty: 8, conf: 'Verified', desc: 'No Strict-Transport-Security header.' },
              { rule: 'csp-missing',             source: 'Mozilla',     penalty: 6,  conf: 'Verified',  desc: 'No Content-Security-Policy header.' },
              { rule: 'x-frame-missing',         source: 'Mozilla',     penalty: 5,  conf: 'Verified',  desc: 'No X-Frame-Options header — clickjacking risk.' },
              { rule: 'safe-browsing-threat',    source: 'Safe Browsing', penalty: 25, conf: 'Verified', desc: 'URL flagged in Google Safe Browsing threat lists.' },
              { rule: 'mozilla-obs-grade-low',   source: 'Mozilla',     penalty: 10, conf: 'Verified',  desc: 'Mozilla Observatory grade below B.' },
            ].map(r => <RuleRow key={r.rule} {...r} />)}
          </RuleGroup>

          {/* Design / Best Practices */}
          <RuleGroup title="Design & Best Practices" color="#c084fc">
            {[
              { rule: 'lh-best-practices-score', source: 'Lighthouse',  penalty: 15, conf: 'Verified',  desc: 'Lighthouse best practices score below threshold.' },
              { rule: 'console-errors',          source: 'Lighthouse',  penalty: 8,  conf: 'Verified',  desc: 'JavaScript errors logged to console.' },
              { rule: 'deprecated-apis',         source: 'Lighthouse',  penalty: 5,  conf: 'Verified',  desc: 'Deprecated browser APIs in use.' },
              { rule: 'doctype-missing',         source: 'Probe',       penalty: 5,  conf: 'Verified',  desc: 'No <!DOCTYPE html> declaration.' },
              { rule: 'w3c-errors',              source: 'W3C',         penalty: 8,  conf: 'Verified',  desc: 'HTML spec violations (duplicate IDs, unclosed tags).' },
              { rule: 'carbon-high',             source: 'Website Carbon', penalty: 4, conf: 'Verified', desc: 'Page CO₂ per view above 1g (not on green hosting).' },
              { rule: 'favicon-missing',         source: 'Probe',       penalty: 3,  conf: 'Verified',  desc: 'No favicon detected.' },
              { rule: 'tech-outdated',           source: 'Tech Detector', penalty: 5, conf: 'Estimated', desc: 'Detected CMS/framework version with known CVEs.' },
            ].map(r => <RuleRow key={r.rule} {...r} />)}
          </RuleGroup>

          <p className="text-xs mt-4 leading-relaxed" style={{ color: '#475569' }}>
            Penalties are additive within a category and capped at the category floor (8 points minimum).
            The exact penalty applied to any signal depends on severity multipliers — see the Scoring section below.
            This table reflects engine v11.0. Rule IDs are stable across versions; penalties may be tuned.
          </p>
        </Section>

        {/* New signals — v6 */}
        <Section id="new-signals" icon={Zap} title="New signals added in engine v6.0">
          <p className="text-sm leading-relaxed mb-4">
            Engine 6.0.0 added four probe-derived signals that fire only when the probe field is explicitly populated.
            An <code className="text-[11px]" style={{ color: '#a5b4fc' }}>undefined</code> field means &ldquo;unknown&rdquo; — it never fires a false negative.
            All four carry <code className="text-[11px]" style={{ color: '#a5b4fc' }}>confidence: 'verified'</code> and appear in structural-only mode.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Box label="no-response-compression">Perf −9. Fires when the <code className="text-[10px]">Content-Encoding</code> response header is absent — the server is not gzip/brotli compressing HTML.</Box>
            <Box label="blocking-scripts-in-head">Perf −6 (or −10 at 6+ scripts). Fires when 3 or more non-async/non-defer <code className="text-[10px]">&lt;script&gt;</code> tags appear in <code className="text-[10px]">&lt;head&gt;</code>, blocking the parser before first paint.</Box>
            <Box label="missing-html-lang">UX −6. Fires when the <code className="text-[10px]">&lt;html&gt;</code> element has no <code className="text-[10px]">lang</code> attribute. Required by WCAG 3.1.1 Level A — screen readers need this to select the correct language engine.</Box>
            <Box label="no-cache-headers">Perf −5. Fires when the response has neither <code className="text-[10px]">Cache-Control</code> nor a validator (<code className="text-[10px]">ETag</code> / <code className="text-[10px]">Last-Modified</code>). Browsers cannot reuse the response without re-fetching.</Box>
          </div>
          <p className="text-sm leading-relaxed">
            These signals were added because they are directly observable from a single HTTP response — no Lighthouse run required — and they represent real, fixable problems that affect a large fraction of audited sites.
          </p>
        </Section>

        {/* Third-party sources — v7 */}
        <Section id="third-party" icon={Shield} title="Third-party verified sources (engine v11.0)">
          <p className="text-sm leading-relaxed mb-4">
            Engine 7.0 adds seven independent third-party sources that run in parallel alongside the Lighthouse probe.
            Each source is free, has no API key requirement (except Safe Browsing which reuses your existing PSI key),
            and produces results you can independently verify by pasting your domain into the provider&apos;s own UI.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Box label="Mozilla Observatory">
              Security headers graded A+&ndash;F by Mozilla&apos;s own engine. Tests HSTS, CSP, X-Frame-Options,
              Referrer-Policy, Subresource Integrity, and more. Verify at{' '}
              <a href="https://developer.mozilla.org/en-US/observatory" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                developer.mozilla.org/en-US/observatory
              </a>.
            </Box>
            <Box label="W3C Nu HTML Checker">
              The canonical HTML5 validator. Reports spec violations (duplicate IDs, unclosed tags, invalid nesting)
              that break screen readers and crawlers. Verify at{' '}
              <a href="https://validator.w3.org/nu/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                validator.w3.org/nu
              </a>.
            </Box>
            <Box label="Qualys SSL Labs">
              TLS configuration graded A+&ndash;F. Checks certificate expiry, deprecated protocol versions (TLS 1.0/1.1),
              Heartbleed, POODLE, and HSTS preload status.{' '}
              <strong className="text-foreground">Cache behaviour:</strong> we always request a cached result
              (<code className="text-[10px]">fromCache=on, maxAge=24h</code>) — a fresh SSL Labs scan takes 60&ndash;180 seconds
              and would block the audit. If no cached result exists, we trigger a background scan and return null for this
              provider in the current audit (you&apos;ll see &ldquo;TLS depth check pending — re-run in a few minutes&rdquo;).
              This is distinct from our in-process TLS cert check (see below), which runs on every audit regardless.
              Verify at{' '}
              <a href="https://www.ssllabs.com/ssltest/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                ssllabs.com/ssltest
              </a>.
            </Box>
            <Box label="Google Safe Browsing">
              Checks the URL against Google&apos;s malware, phishing, and unwanted-software threat lists.
              Uses the same database Chrome uses for interstitial warnings. Reuses your PSI API key.
              <span className="block mt-2 text-[12px]" style={{ color: '#94a3b8' }}>
                <strong style={{ color: '#fbbf24' }}>Conditional source:</strong> the Safe Browsing API is a separate
                Google Cloud service that must be enabled on the same project as your PageSpeed key. If it&apos;s not
                enabled, every audit will show this provider as unavailable with the error
                {' '}<code className="px-1 rounded" style={{ background: 'rgba(255,255,255,0.05)' }}>HTTP 403</code>
                {' '}— and the report will display a one-click enable link.
                It&apos;s a free API (10,000 queries/day on the free tier) and takes about two minutes to enable.
              </span>
              Verify at{' '}
              <a href="https://transparencyreport.google.com/safe-browsing/search" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                Google Transparency Report
              </a>.
            </Box>
            <Box label="Website Carbon">
              Estimates CO₂ per page view and checks whether the host is in The Green Web Foundation&apos;s
              renewable-energy database. Verify at{' '}
              <a href="https://www.websitecarbon.com/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                websitecarbon.com
              </a>.
            </Box>
            <Box label="axe-core (Deque)">
              The automated WCAG 2.1 AA rule engine used by Microsoft, BBC, IBM, and Salesforce. Runs on the static DOM
              via jsdom and surfaces issues automation can catch — by Deque&apos;s own published numbers, that&apos;s
              roughly 57% of WCAG violation types. <strong className="text-foreground">Important limitations of the jsdom context:</strong>{' '}
              CSS is not computed, so colour-contrast violations are not detected; JavaScript-rendered content and
              dynamic state changes are not evaluated; focus management and keyboard navigation cannot be tested.
              The Lighthouse accessibility audit (which runs in a real Chrome headless context) catches contrast
              and some dynamic issues — both results are combined in your report.{' '}
              <strong className="text-foreground">Manual review is still required
              for full accessibility conformance</strong> (keyboard traversal, focus order, screen-reader semantics, and
              cognitive accessibility cannot be fully automated). Each violation cites the axe rule ID and WCAG criterion.
              Verify rules at{' '}
              <a href="https://dequeuniversity.com/rules/axe/4.9/" target="_blank" rel="noopener noreferrer" className="underline" style={{ color: '#a5b4fc' }}>
                dequeuniversity.com/rules/axe
              </a>.
            </Box>
          </div>

          <p className="text-sm leading-relaxed mb-3 mt-4" style={{ color: '#94a3b8' }}>
            Engine v8.0 added eight more in-process and lightweight sources that run on every audit:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Box label="TLS Cert Health (in-process)">
              Fast in-process TLS handshake — checks certificate expiry (warns if &lt;30 days), self-signed certs,
              hostname mismatch, and mixed-content signals. Runs on every HTTPS site regardless of SSL Labs cache status.
              Distinct from SSL Labs: this check is fast (&lt;2s) and always present; SSL Labs provides the deeper
              cipher-suite and protocol-version grade when cached.
            </Box>
            <Box label="DNS Health (Cloudflare DoH)">
              SPF, DMARC, CAA, AAAA, and MX record checks via Cloudflare&apos;s DNS-over-HTTPS resolver. Flags missing
              SPF/DMARC (email spoofing risk), absent CAA (certificate issuance not restricted), and IPv6 readiness.
              No API key required.
            </Box>
            <Box label="Image Audit (in-process)">
              Pure HTML analysis — flags images missing <code className="text-[10px]">width</code>/<code className="text-[10px]">height</code>{' '}
              attributes (CLS risk), lazy-load coverage, modern-format opportunity (WebP/AVIF vs JPEG/PNG), and
              <code className="text-[10px]">fetchpriority</code> misuse on LCP images. No network request — runs on the
              HTML we already fetched.
            </Box>
            <Box label="Wayback Machine (domain age)">
              Queries the Internet Archive CDX API for the first-seen date of the domain. Used as a trust signal —
              a domain first seen last week is treated differently from one with a 10-year history. Silent no-op for
              un-archived hosts.
            </Box>
            <Box label="Content SEO (in-process)">
              Regex-based analysis of the fetched HTML — title length, meta description, heading hierarchy, keyword
              density signals, and internal link structure. Under 50ms, no network request.
            </Box>
            <Box label="Schema.org Validator (in-process)">
              Parses JSON-LD blocks and checks required properties for the detected schema type. Flags missing <code className="text-[10px]">@type</code>, empty required fields,
              and malformed JSON. Under 50ms, no network request.
              <div className="mt-3 pt-3 border-t" style={{ borderColor: 'rgba(99,102,241,0.15)' }}>
                <p className="text-[11px] font-semibold mb-2" style={{ color: '#a5b4fc' }}>18 schema types with full required-property validation:</p>
                <div className="flex flex-wrap gap-1.5">
                  {['Article','AggregateRating','BlogPosting','BreadcrumbList','Event','FAQPage','HowTo','LocalBusiness','NewsArticle','Offer','Organization','Person','Product','Question','Recipe','Review','VideoObject','WebSite'].map(t => (
                    <span key={t} className="text-[10px] px-2 py-0.5 rounded font-mono" style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.2)', color: '#c7d2fe' }}>{t}</span>
                  ))}
                </div>
                <p className="text-[10px] mt-2" style={{ color: 'rgba(148,163,184,0.5)' }}>
                  Schema types not in this list produce an informational signal with zero score deduction and a link to Google Rich Results Test — we never silently skip or claim full coverage.
                </p>
              </div>
            </Box>
            <Box label="Robots / Sitemap Deep Audit">
              Fetches and parses <code className="text-[10px]">robots.txt</code> and <code className="text-[10px]">sitemap.xml</code>.
              HEAD-samples up to 10 evenly-spaced sitemap URLs to spot broken links. Flags disallow-all, missing sitemap,
              and sitemap/robots mismatches. ~2&ndash;5s with sampling.
            </Box>
            <Box label="WordPress Stack Health">
              WordPress-only (silent no-op on non-WP sites). Detects WordPress core version, public plugin slugs,
              and theme slugs from the served HTML, then queries the official wordpress.org APIs to check whether each
              is current. Only reports on what is provably detectable from the HTML — inactive plugins, premium plugins
              not listed on wordpress.org, and security-obscured installs will not appear. Confidence is &ldquo;verified&rdquo;
              when both a detected version and a wordpress.org response are available; &ldquo;inferred&rdquo; when the slug
              is known but the version could not be confirmed.
            </Box>
          </div>

          <p className="text-sm leading-relaxed mb-3 mt-6" style={{ color: '#94a3b8' }}>
            The engine also runs in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection, CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) that produce findings the
            sources above cannot. Three of them — JS-shell detection, rendered-meta
            extraction, and TLS certificate-chain inspection — are counted as the 3
            in-process probes in the canonical 18-signal total; the rest fold into the
            security and quality signals they inform. Each surfaces failures the 15
            verified data sources (10 third-party + 5 in-house parsers, listed above) miss.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
            <Box label="JS-Shell Detection (in-process)">
              <strong>What it measures:</strong> the gap between what a
              non-JS HTTP crawler sees and what a full-browser renderer sees.
              We fetch the raw HTML with no JavaScript execution and measure
              indexable text density, structural elements, and heading
              presence in the un-rendered response. We then compare against
              the post-hydration DOM Lighthouse already inspected.
              <br /><br />
              <strong>Distinct from Lighthouse:</strong> Lighthouse executes
              JavaScript in headless Chrome and scores the rendered DOM —
              so a single-page app that hydrates to rich content will score
              well on Lighthouse SEO. The shell problem is exactly what
              Lighthouse <em>resolves</em>; it&apos;s not a signal Lighthouse
              surfaces. The signal we surface is the divergence: a site that
              scores 95 on Lighthouse SEO can still ship 2 KB of empty
              <code className="text-[10px]"> &lt;div id=&quot;app&quot;&gt;</code>{' '}
              to crawlers. That matters because Google&apos;s initial crawl,
              most LLM training crawlers, social-preview generators, and
              many SEO tools index the raw response — not the rendered DOM —
              especially for new pages that haven&apos;t entered the
              rendering queue yet.
              <br /><br />
              <strong>Example finding:</strong> &ldquo;Raw HTML contains 47
              chars of indexable text and zero &lt;h1&gt;. Lighthouse SEO
              score is 95 because the rendered DOM is rich. Crawlers that
              don&apos;t execute JS will index this page as empty until
              Google&apos;s render queue catches up — which can take days
              to weeks for low-priority URLs.&rdquo;
            </Box>
            <Box label="Rendered Meta Extraction (in-process)">
              <strong>What it measures:</strong> meta tags injected by
              client-side head managers (react-helmet, next/head, vue-meta)
              that exist in the rendered DOM but not in the SSR response
              HTML. We diff the &lt;head&gt; of the raw HTTP response
              against the &lt;head&gt; of the post-hydration DOM and flag
              divergences in <code className="text-[10px]">title</code>,{' '}
              <code className="text-[10px]">meta[name=description]</code>,{' '}
              <code className="text-[10px]">link[rel=canonical]</code>, and
              Open Graph tags.
              <br /><br />
              <strong>Distinct from Lighthouse + content-SEO:</strong>{' '}
              Lighthouse reports only the rendered <code className="text-[10px]">&lt;head&gt;</code>{' '}
              — it sees a populated title and gives you a green check. Our
              in-process content-SEO source reads only the raw HTML — it
              sees a default <code className="text-[10px]">&lt;title&gt;React App&lt;/title&gt;</code>{' '}
              and flags a missing title. Neither one alone tells you the
              real story: that the title <em>exists</em>, just not in the
              SSR payload Googlebot may or may not re-render depending on
              crawl budget. This source is the only one that surfaces the
              gap explicitly.
              <br /><br />
              <strong>Example finding:</strong> &ldquo;Rendered DOM title
              is &apos;About — Acme&apos; (set by react-helmet). Raw SSR
              response title is &apos;React App&apos; (default Vite
              template). Social-preview crawlers, LLM training crawlers,
              and Google&apos;s initial crawl pass will see the wrong
              title.&rdquo;
            </Box>
            <Box label="TLS Cert Chain (in-process)">
              <strong>What it measures:</strong> the full certificate chain returned
              during the TLS handshake — leaf cert SAN coverage, intermediate cert
              presence and order, exact expiry date, and OCSP staple status. Surfaces
              chain-incomplete and intermediate-misconfigured cases that produce
              &ldquo;works in Chrome but fails in curl/Java/Android&rdquo; bug
              reports.
              <br /><br />
              <strong>Distinct from SSL Labs and TLS Cert Health:</strong> SSL Labs
              returns a letter grade and is API-rate-limited (one scan per few hours
              per host). TLS Cert Health (above) is a fast handshake that checks
              expiry and self-signed status but does not parse intermediate certs.
              This source parses the full DER-encoded chain Node&apos;s TLS
              <code className="text-[10px]"> getPeerCertificate(detailed)</code>{' '}
              returns and runs chain-completeness rules SSL Labs grades but
              doesn&apos;t expose as machine-readable signals.
              <br /><br />
              <strong>Example finding:</strong> &ldquo;Leaf cert valid, but
              intermediate cert is missing from the chain. Browsers with cached
              intermediates accept the connection; clients without (curl,
              older Java, some mobile webviews) reject with UNABLE_TO_VERIFY_LEAF
              _SIGNATURE.&rdquo;
            </Box>
          </div>

          <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: 'rgba(167,99,241,0.2)', background: 'rgba(167,99,241,0.04)' }}>
            <p className="text-xs leading-relaxed mb-2" style={{ color: '#c7a5f1' }}>
              <strong>Source-count breakdown (18 total):</strong>
            </p>
            <ul className="text-xs leading-relaxed space-y-1" style={{ color: '#94a3b8' }}>
              <li>• <strong>10 third-party providers</strong> — PageSpeed Insights, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C Validator, Carbon API, Wappalyzer, Cloudflare DoH (DNS Health), Wayback Machine</li>
              <li>• <strong>5 in-house parsers on fetched HTML</strong> — Content SEO, Schema.org Validator, Robots/Sitemap, Image Audit, Internal Link Graph</li>
              <li>• <strong>3 in-process probes</strong> — JS-Shell Detection, Rendered Meta Extraction, TLS Cert Chain (the three documented above), plus 5 supplementary probes that report inside the counted signals</li>
            </ul>
            <p className="text-[11px] leading-relaxed mt-3" style={{ color: 'rgba(148,163,184,0.7)' }}>
              We use &ldquo;source&rdquo; to mean any check that produces findings no
              other check on this list produces. By that definition every entry above
              is a source. If you prefer the stricter framing &ldquo;independent API
              call to an external provider,&rdquo; the count is 10 — and the
              other 8 are documented in-house parsers and probes that run on every
              audit. Both framings are honest; we picked the broader one because the
              evidence behaviour is what actually drives the report.
            </p>
          </div>

          <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#a5b4fc' }}>
              <strong>Honesty contract:</strong> if a provider call fails (network error, rate limit, cache miss),
              we return <code className="text-[10px]">null</code> for that provider — never &ldquo;passed&rdquo;.
              The report shows which providers ran and which were unavailable. Provider signals carry
              <code className="text-[10px]"> confidence: &apos;verified&apos;</code> only when the upstream
              call succeeded and returned a populated field.
            </p>
          </div>
        </Section>

        {/* Device weighting — v7 */}
        <Section id="device-weighting" icon={Target} title="Desktop vs mobile Lighthouse (engine v8.2)">
          <p className="text-sm leading-relaxed mb-4">
            Both desktop and mobile Lighthouse strategies run on every audit (5 runs each, in parallel).
            The <strong className="text-foreground">desktop run</strong> drives the main category scores
            (SEO, Performance, UX, Design) and the overall score. The{' '}
            <strong className="text-foreground">mobile performance score</strong> is surfaced separately
            as <code className="text-[11px]" style={{ color: '#a5b4fc' }}>mobilePerfScore</code> in the report
            and shown in the audit results UI.
          </p>
          <pre className="text-xs p-4 rounded-xl border overflow-x-auto mb-4" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.4)', color: '#a5b4fc' }}>
{`Overall = mean(SEO, Design, UX, Performance)   ← all from desktop Lighthouse

Mobile Performance score = separate field (mobilePerfScore)
                         ← from mobile Lighthouse 5-run median`}
          </pre>
          <p className="text-sm leading-relaxed mb-4">
            Rationale: desktop scores are more stable (lower variance) and are what most site owners compare
            against their own PageSpeed Insights runs. The mobile score is surfaced prominently because
            Google&apos;s ranking algorithm uses mobile Core Web Vitals — a large gap between your desktop
            and mobile scores is a high-priority finding.
          </p>
          <div className="p-4 rounded-xl border" style={{ borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#fbbf24' }}>
              <strong>Why not weight mobile ×1.6 in the overall?</strong> The previous methodology documented a
              1.6× mobile weighting. This was removed in v8.2 because it produced an overall score that diverged
              from what users see when they run PageSpeed Insights themselves (which shows desktop and mobile
              separately). Showing both scores explicitly is more honest than blending them into a single
              weighted number that neither matches.
            </p>
          </div>
        </Section>

        {/* AI explanations — v7 */}
        <Section id="ai-explanations" icon={Zap} title="AI per-issue explanations (engine v8.3)">
          <p className="text-sm leading-relaxed mb-4">
            For each Critical and Medium finding, the engine generates a 2&ndash;4 sentence explanation that:
          </p>
          <ul className="space-y-2 text-sm leading-relaxed mb-4">
            <li><strong className="text-foreground">References your actual numbers.</strong> The prompt receives the Lighthouse JSON for that specific finding — LCP element, image size, blocking time. The model is forbidden from inventing metrics.</li>
            <li><strong className="text-foreground">Names the specific element.</strong> &ldquo;Your hero image <code className="text-[11px]" style={{ color: '#a5b4fc' }}>banner.jpg</code> is 3.8 MB and is your LCP element&rdquo; — not &ldquo;large images slow your page.&rdquo;</li>
            <li><strong className="text-foreground">Gives the stack-specific fix.</strong> The tech detector identifies your CMS/framework first. The explanation then gives the exact fix for your stack: WordPress plugin, Shopify theme setting, Next.js component, etc.</li>
            <li><strong className="text-foreground">Labeled as AI-generated.</strong> Every explanation carries an <code className="text-[11px]" style={{ color: '#a5b4fc' }}>aiGenerated: true</code> flag and cites the model used. It is an enhancement to the verified finding — it never replaces the score deduction or the upstream source citation.</li>
          </ul>
          <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#fbbf24' }}>
              <strong>Grounding check:</strong> before storing an explanation, we verify it references at least one
              number or technology name from the input context. Generic explanations that don&apos;t reference
              your specific data are discarded and the original finding is kept unchanged.
            </p>
          </div>
        </Section>

        {/* Multi-page audit */}
        <Section id="multi-page" icon={Globe} title="Multi-page site audit">          <p className="text-sm leading-relaxed mb-4">
            The multi-page audit runs the full single-page pipeline on up to <strong className="text-foreground">10 pages</strong> of a site and aggregates the results.
            It does not replace a full-site crawler — it is a bounded, honest sample.
          </p>
          <ul className="space-y-2 text-sm leading-relaxed mb-4">
            <li><strong className="text-foreground">Page discovery.</strong> We first audit the homepage, then extract up to 9 additional URLs from the homepage&apos;s internal links (most-linked = most important). If the homepage has fewer than 3 internal links (SPA shell, hero-only landing page), we fall back to <code className="text-[11px]" style={{ color: '#a5b4fc' }}>sitemap.xml</code>.</li>
            <li><strong className="text-foreground">Sequential, not parallel.</strong> Pages are audited one at a time with a 3-second politeness delay between requests. Parallel audits would exhaust the PSI key pool (4 keys × 5 runs × 10 pages = 200 simultaneous calls).</li>
            <li><strong className="text-foreground">Failure tolerance.</strong> If a page fails (timeout, blocked, error), we record the failure and continue. We never silently drop a page or pretend it succeeded.</li>
            <li><strong className="text-foreground">Aggregation.</strong> We report the arithmetic mean of per-page scores, the worst page (priority fix target), the best page (template to replicate), and signals that appear on 3+ pages (template/CMS issues — fix once, fix everywhere).</li>
          </ul>
          <div className="mt-4 p-4 rounded-xl border" style={{ borderColor: 'rgba(245,158,11,0.2)', background: 'rgba(245,158,11,0.04)' }}>
            <p className="text-xs leading-relaxed" style={{ color: '#fbbf24' }}>
              <strong>Honesty contract:</strong> we report exactly how many pages were audited, not &ldquo;the whole site.&rdquo; We never extrapolate from 10 pages to 10,000. The UI shows a discovery note explaining which pages were found and how.
            </p>
          </div>
        </Section>

        {/* Scoring */}
        <Section id="scoring" icon={Target} title="Scoring and recommendation ranking">
          <p className="text-sm leading-relaxed mb-4">
            Each signal carries a penalty (0&ndash;25 points) and lands in a category: SEO, Performance, UX/Accessibility, or Design. Each category starts at 100. The probe and Lighthouse layers populate real findings on top, deducting points per active signal. The final per-category score blends Lighthouse (when available) with the structural signals at the rates below, then clamps to [8, 96]:
          </p>
          <pre className="text-xs p-4 rounded-xl border overflow-x-auto" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.4)', color: '#a5b4fc' }}>
{`Performance       = 70% Lighthouse perf      + 30% structural
SEO               = 70% Lighthouse SEO       + 30% structural
UX/Accessibility  = 70% Lighthouse a11y      + 30% structural
Design            = 50% Lighthouse practices + 50% structural

Overall           = mean(perf, SEO, UX, design)   ← desktop Lighthouse
Mobile perf score = separate field (mobilePerfScore) ← mobile Lighthouse

Quick-win bonus   = +2 priority for fixes ≤ 5 min`}
          </pre>
          <p className="text-sm leading-relaxed mt-4 mb-4">
            When Lighthouse fails or is unavailable for the audit, the affected categories carry an &ldquo;unverified&rdquo; flag in the report payload (<code className="text-xs">dataSources.&lt;cat&gt;.verified = false</code>) and the UI shows a clearly-labelled notice in place of fabricated numbers. We do not synthesise category scores from a URL hash &mdash; that was removed in engine&nbsp;6.0.0.
          </p>
          <p className="text-sm leading-relaxed mb-4">
            Recommendations are ranked by:
          </p>
          <pre className="text-xs p-4 rounded-xl border overflow-x-auto" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.4)', color: '#a5b4fc' }}>
{`priority = penalty × severityMultiplier × confidenceBoost ÷ effortMultiplier`}
          </pre>
          <p className="text-sm leading-relaxed mt-4 mb-2">
            The multiplier values are fixed constants — not tuned per-run or per-model:
          </p>
          <pre className="text-xs p-4 rounded-xl border overflow-x-auto" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.4)', color: '#a5b4fc' }}>
{`severityMultiplier
  critical  → 2.0
  high      → 1.5
  medium    → 1.0
  low       → 0.6
  info      → 0.3

confidenceBoost
  verified  (Lighthouse / axe-core measured)  → 1.2
  estimated (structural inference)            → 1.0
  inferred  (heuristic / single-source)       → 0.8

effortMultiplier
  trivial   (< 5 min,  e.g. add alt text)    → 0.5   ← quick-win boost
  low       (< 30 min, e.g. add meta tag)    → 0.8
  medium    (< 2 h,   e.g. compress images)  → 1.0
  high      (< 1 day, e.g. lazy-load JS)     → 1.4
  complex   (> 1 day, e.g. CLS layout fix)   → 2.0`}
          </pre>
          <p className="text-sm leading-relaxed mt-4">
            All four factors are deterministic — same inputs always produce the same priority order. We do not use an LLM to rank issues; the AI chat is purely an explanatory layer over the deterministic findings.
          </p>
          <p className="text-sm leading-relaxed mt-4 mb-2">
            <strong className="text-foreground">Worked example — &ldquo;Missing alt text on 14 images&rdquo;:</strong>
          </p>
          <pre className="text-xs p-4 rounded-xl border overflow-x-auto" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(0,0,0,0.4)', color: '#a5b4fc' }}>
{`Signal:   missing-alt-text
Penalty:  12 points
Severity: high      → severityMultiplier = 1.5
Source:   axe-core  → confidenceBoost    = 1.2  (verified)
Effort:   trivial   → effortMultiplier   = 0.5  (< 5 min)

priority = 12 × 1.5 × 1.2 ÷ 0.5
         = 12 × 1.5 = 18
         = 18 × 1.2 = 21.6
         = 21.6 ÷ 0.5 = 43.2  ← ranked #1 in most audits

Compare: "Render-blocking JS" (penalty 18, high, verified, high effort)
priority = 18 × 1.5 × 1.2 ÷ 1.4 = 23.1  ← ranked lower despite higher penalty`}
          </pre>
          <p className="text-sm leading-relaxed mt-3" style={{ color: 'rgba(148,163,184,0.7)' }}>
            The trivial effort divisor (0.5) intentionally surfaces quick wins above harder fixes of equal impact — because a fix you can ship in 5 minutes delivers value faster than one that takes a day.
          </p>
        </Section>

        {/* Reliability */}
        <Section id="reliability" icon={Clock} title="Reliability layer">
          <p className="text-sm leading-relaxed mb-4">
            PSI sometimes blips. We handle it without lying about the data:
          </p>
          <ul className="space-y-2 text-sm leading-relaxed">
            <li><strong className="text-foreground">Multi-key pool</strong> with round-robin rotation across up to 4 PSI keys. Per-key cooldown after 429/403.</li>
            <li><strong className="text-foreground">Circuit breaker</strong> opens after 5 consecutive PSI failures, with a 30s cooldown and a single half-open probe before fully closing.</li>
            <li><strong className="text-foreground">Targeted retry</strong> on 429 / 5xx / ECONNRESET / ETIMEDOUT only. Three attempts with exponential backoff and full jitter. Never retries on AbortError or 4xx (other than 429).</li>
            <li><strong className="text-foreground">Honest fallback:</strong> when Lighthouse is unavailable for a URL, we show a clear panel explaining why and never fabricate Core Web Vitals numbers. Structural signals still apply.</li>
          </ul>
        </Section>

        {/* Security & abuse controls */}
        <Section id="security" icon={Shield} title="Security &amp; abuse controls">
          <p className="text-sm leading-relaxed mb-4">
            ScanoraAI is a public URL scanner. That means we must prevent it from being used as a
            proxy for SSRF attacks, internal network probing, or denial-of-service amplification.
            Here is what we enforce:
          </p>
          <ul className="space-y-3 text-sm leading-relaxed">
            <li>
              <strong className="text-foreground">Private IP blocking.</strong> Before any outbound
              HTTP request, the target hostname is resolved and the resulting IP is checked against
              RFC 1918 / RFC 4193 private ranges (10.x, 172.16–31.x, 192.168.x, fc00::/7, ::1,
              127.x, 169.254.x). Requests to private IPs are rejected with a 400 before any
              connection is made.
            </li>
            <li>
              <strong className="text-foreground">DNS rebinding protection.</strong> The IP check
              is performed after DNS resolution, not on the hostname string, so a domain that
              resolves to a private IP is blocked even if the hostname looks public.
            </li>
            <li>
              <strong className="text-foreground">Protocol allowlist.</strong> Only <code className="text-[11px]" style={{ color: '#a5b4fc' }}>https://</code> and <code className="text-[11px]" style={{ color: '#a5b4fc' }}>http://</code> URLs are accepted. File, FTP, data, and other schemes are rejected at input validation.
            </li>
            <li>
              <strong className="text-foreground">Rate limiting.</strong> Single-page audits are
              limited to 5 per IP per 10 minutes. Site audits (multi-page crawl) are limited to
              2 per IP per 10 minutes. Limits are enforced server-side before any external
              requests are made.
            </li>
            <li>
              <strong className="text-foreground">Timeout caps.</strong> Each outbound source has
              a hard timeout (PSI: 120 s, SSL Labs: 150 s, all others: 30 s). The overall audit
              has a 12-minute watchdog that terminates any hanging job and returns partial results.
            </li>
            <li>
              <strong className="text-foreground">Redirect following.</strong> HTTP redirects are
              followed up to a maximum of 5 hops. Each hop is re-validated against the private IP
              blocklist so a redirect chain cannot escape to an internal address.
            </li>
            <li>
              <strong className="text-foreground">No JavaScript execution.</strong> Our probe
              fetches raw HTTP responses — it does not execute JavaScript, render a DOM, or run
              any user-supplied code. This eliminates the XSS-via-audit-target attack surface.
            </li>
            <li>
              <strong className="text-foreground">Responsible disclosure.</strong> If you find a
              security issue, use our <a href="/contact" className="underline" style={{ color: '#818cf8' }}>contact page</a> with subject line
              &ldquo;Security disclosure&rdquo;. We aim to respond within 48 hours.
            </li>
          </ul>
        </Section>

        {/* Verification */}
        <Section id="verification" icon={CheckCircle2} title="How to verify our numbers">
          <p className="text-sm leading-relaxed mb-4">
            Three independent ways:
          </p>
          <ol className="space-y-3 text-sm leading-relaxed list-decimal ml-5">
            <li>
              <strong className="text-foreground">Re-run on Google directly.</strong> Every audit page has a button that opens <code className="text-[11px]" style={{ color: '#a5b4fc' }}>pagespeed.web.dev</code> with your URL pre-filled. Compare the scores. They will be highly similar (accounting for normal run-to-run variance).
            </li>
            <li>
              <strong className="text-foreground">Download the raw PSI response.</strong> Each audit links to the verbatim JSON Google returned to us, unmodified. You can run <code className="text-[11px]" style={{ color: '#a5b4fc' }}>curl</code> against the same endpoint with your own API key and diff the responses.
            </li>
            <li>
              <strong className="text-foreground">Check the audit fingerprint.</strong> Every report displays a 16-character SHA-256 prefix at the top. If any data in the report changes after the audit was generated, the fingerprint won&apos;t match. We compute it from <code className="text-[11px]" style={{ color: '#a5b4fc' }}>(url, scannedAt, category scores, signal IDs)</code>.
            </li>
            <li>
              <strong className="text-foreground">Read our self-audit.</strong> We run the engine on <code className="text-[11px]" style={{ color: '#a5b4fc' }}>scanoraai.com</code> itself and publish the full output — scores, source timestamps, findings, and AI explanations — at{' '}
              <Link to="/self-audit" style={{ color: '#a5b4fc' }} className="underline hover:opacity-80">/self-audit</Link>.
              We don&apos;t hide our own issues. The homepage currently scores 72 on mobile performance due to a large JS bundle — that&apos;s a known issue we are actively fixing.
            </li>
          </ol>
        </Section>

        {/* Benchmarks & accuracy — published commitment */}
        <Section id="benchmarks" icon={Microscope} title="Benchmarks &amp; accuracy (roadmap)">
          <p className="text-sm leading-relaxed mb-3">
            Saying we are accurate is not the same as proving it. We are committing in public to
            publishing measurable accuracy data — false-positive and false-negative rates against
            a fixed corpus of test sites — on a quarterly cadence.
          </p>
          <p className="text-sm leading-relaxed mb-4" style={{ color: 'rgba(148,163,184,0.85)' }}>
            What that means in practice:
          </p>
          <ul className="space-y-3 text-sm leading-relaxed list-disc ml-5">
            <li>
              <strong className="text-foreground">A fixed benchmark corpus.</strong> We are assembling a
              public set of test sites with known, deliberately-injected issues — broken canonicals,
              missing alt text, mixed-content warnings, slow LCP, low-contrast text, malformed JSON-LD —
              plus a control set of clean sites. Every release we run the engine against the corpus and
              record which signals fired correctly, which were missed, and which fired in error.
            </li>
            <li>
              <strong className="text-foreground">Published metrics.</strong> For each major signal, we
              will publish precision (no false positives), recall (no false negatives), and the corpus
              version it was tested against. Numbers will appear on this page and on{' '}
              <Link to="/transparency" style={{ color: '#a5b4fc' }} className="underline hover:opacity-80">/transparency</Link>.
            </li>
            <li>
              <strong className="text-foreground">Quarterly cadence.</strong> The first benchmark report
              is targeted for Q3 2026. After that, every quarter, alongside the engine changelog.
              We will publish regressions as well as improvements — if a new release worsens recall on
              a signal, that will be visible.
            </li>
            <li>
              <strong className="text-foreground">External corroboration.</strong> Where a signal is
              measured by an external tool (Lighthouse, axe-core, SSL Labs, W3C Validator), we already
              link out to the provider so anyone can cross-check us. Benchmarks add the missing piece:
              statistically validated agreement, not just spot checks.
            </li>
          </ul>
          <p className="text-[11px] mt-4 leading-relaxed" style={{ color: '#64748b' }}>
            This section is intentionally a roadmap commitment, not a finished number. The audit engine
            currently passes a 644-test internal suite covering signal detection, scoring math, and
            provider failure handling. The benchmark corpus is the next layer up — testing the engine
            as a black box against ground-truth issues. We&apos;d rather under-promise here than publish
            cherry-picked numbers.
          </p>
        </Section>

        {/* Limits */}
        <Section id="limits" icon={XCircle} title="Known limits">
          <ul className="space-y-2 text-sm leading-relaxed">
            <li>The single-page audit covers the homepage only. Inner-page issues are inferred from homepage signals where appropriate. The multi-page audit extends this to up to 10 pages — see the Multi-page audit section above.</li>
            <li>We don&apos;t test logged-in or paywalled pages.</li>
            <li>CrUX data has a ~28-day publication lag and a minimum traffic threshold; for low-traffic sites it&apos;s unavailable.</li>
            <li>Lighthouse runs from Google&apos;s test infrastructure. Sites that block Googlebot or restrict by IP will fail PSI but may still be audited via structural signals only.</li>
            <li>We do not (and cannot) audit JavaScript-rendered content the way a real Chromium-based crawler would. PSI does, which is one reason we lean on it for performance.</li>
            <li><strong className="text-foreground">SSL Labs latency:</strong> SSL Labs&apos; API performs a full TLS handshake analysis and can take 60–120 seconds for a domain it hasn&apos;t recently cached. It runs in parallel with other sources, but on a fresh domain it is typically the last source to complete and is the most common reason an audit approaches the 5-minute ceiling. Cached results (domains scanned within ~24 hours) return in under 5 seconds.</li>
          </ul>
        </Section>

        {/* Engine changelog */}
        <Section id="changelog" icon={History} title="Engine changelog">
          <p className="text-sm leading-relaxed mb-6">
            Every material change to scoring, signals, data sources, or honesty
            disclosures is recorded here. We don&apos;t silently retune weights —
            if a check changes how it deducts points, or a new data source goes
            live, it shows up in this list. Versions follow the audit engine
            (separate from the marketing-site version).
          </p>
          <div className="space-y-4">
            {ENGINE_CHANGELOG.map((entry) => (
              <ChangelogEntry key={entry.version} entry={entry} />
            ))}
          </div>
          <p className="text-xs mt-6" style={{ color: '#64748b' }}>
            Earlier internal iterations (pre-v6) are not listed because they
            predate the public commitment to a stable signal contract. v6.0 is
            the first version whose signal IDs and penalty caps match what runs
            in production today.
          </p>
        </Section>

        {/* Footer CTA */}
        <div className="mt-16 p-6 rounded-xl border text-center" style={{ borderColor: 'rgba(99,102,241,0.2)', background: 'rgba(99,102,241,0.04)' }}>
          <Lock size={20} className="mx-auto mb-3" style={{ color: '#818cf8' }} />
          <h2 className="text-lg font-bold text-foreground mb-2">Machine-readable methodology</h2>
          <p className="text-sm text-muted-foreground mb-4 max-w-md mx-auto">
            The full audit methodology is also published as JSON at{' '}
            <a href="/.well-known/audit-methodology.json" className="underline" style={{ color: '#a5b4fc' }}>
              /.well-known/audit-methodology.json
            </a>
            {' '}for tools that want to verify our claims programmatically.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white"
            style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
          >
            Run an audit
          </Link>
        </div>
      </div>
    </div>
  );
}

function Section({ id, icon: Icon, title, children }: { id: string; icon: typeof Target; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mb-12 scroll-mt-20">
      <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4 flex items-center gap-2">
        <Icon size={18} style={{ color: '#818cf8' }} />
        {title}
      </h2>
      <div className="text-muted-foreground">{children}</div>
    </section>
  );
}

function Box({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="p-3 rounded-lg border" style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}>
      <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: '#64748b' }}>{label}</div>
      <div className="text-sm font-mono text-foreground">{children}</div>
    </div>
  );
}

function RuleGroup({ title, color, children }: { title: string; color: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-2 mb-2">
        <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: color }} />
        <span className="text-xs font-bold uppercase tracking-wider" style={{ color }}>{title}</span>
      </div>
      <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
        <div className="grid grid-cols-[1fr_auto_auto_auto] text-[10px] font-semibold uppercase tracking-wider px-3 py-2"
          style={{ background: 'rgba(255,255,255,0.03)', color: '#475569', borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
          <span>Rule / Description</span>
          <span className="text-right pr-4">Source</span>
          <span className="text-right pr-4">Max penalty</span>
          <span className="text-right">Confidence</span>
        </div>
        {children}
      </div>
    </div>
  );
}

function RuleRow({ rule, source, penalty, conf, desc }: { rule: string; source: string; penalty: number; conf: string; desc: string }) {
  const confColor = conf === 'Verified' ? '#10b981' : '#f59e0b';
  return (
    <div className="grid grid-cols-[1fr_auto_auto_auto] items-start px-3 py-2.5 text-xs border-b last:border-b-0"
      style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
      <div>
        <code className="text-[10px] font-mono" style={{ color: '#818cf8' }}>{rule}</code>
        <p className="text-[11px] mt-0.5 leading-snug" style={{ color: '#64748b' }}>{desc}</p>
      </div>
      <span className="text-[10px] font-mono text-right pr-4 pt-0.5 whitespace-nowrap" style={{ color: '#94a3b8' }}>{source}</span>
      <span className="text-[10px] font-mono font-bold text-right pr-4 pt-0.5" style={{ color: '#e2e8f0' }}>−{penalty}</span>
      <span className="text-[10px] font-semibold text-right pt-0.5 whitespace-nowrap" style={{ color: confColor }}>{conf}</span>
    </div>
  );
}

// ─── Engine Changelog ─────────────────────────────────────────────────────────

type ChangelogKind = 'new-signal' | 'penalty-change' | 'source-added' | 'honesty' | 'fix' | 'removed';

interface ChangelogItem {
  kind: ChangelogKind;
  text: string;
}

interface EngineChangelogEntry {
  version: string;
  date: string;
  summary: string;
  items: ChangelogItem[];
}

const KIND_META: Record<ChangelogKind, { label: string; bg: string; color: string }> = {
  'new-signal':     { label: 'New signal',      bg: 'rgba(99,102,241,0.15)',  color: '#a5b4fc' },
  'penalty-change': { label: 'Penalty change',  bg: 'rgba(245,158,11,0.12)', color: '#fcd34d' },
  'source-added':   { label: 'Source added',    bg: 'rgba(34,197,94,0.12)',  color: '#86efac' },
  'honesty':        { label: 'Honesty fix',     bg: 'rgba(167,99,241,0.15)', color: '#d8b4fe' },
  'fix':            { label: 'Bug fix',         bg: 'rgba(148,163,184,0.1)', color: '#cbd5e1' },
  'removed':        { label: 'Removed',         bg: 'rgba(239,68,68,0.10)',  color: '#fca5a5' },
};

/**
 * Every entry here must correspond to a real engine change that can be
 * corroborated from the codebase or the methodology page copy. No invented
 * dates — month-level granularity is used where the exact day is not recorded.
 * Pre-v6 iterations are excluded because they predate the stable signal-ID
 * contract (see note at the bottom of the changelog section).
 */
const ENGINE_CHANGELOG: EngineChangelogEntry[] = [
  {
    version: 'v11',
    date: 'June 2026',
    summary: 'Pre-launch credibility hardening: single source of truth for engine config, site-wide count unification to 18 verified signals, FID→INP, server-rendered /transparency self-audit, and honest PSI-comparison wording.',
    items: [
      {
        kind: 'honesty',
        text: 'Single source of truth: engine version, signal/source counts, Core Web Vitals, audit timing, PSI-comparison wording, and pricing now live in one module (the shared evidence-label module) that every page imports. A guard test fails CI if banned literals or the deprecated FID metric drift back in.',
      },
      {
        kind: 'fix',
        text: 'Source-count unification: the site previously drifted across "23 sources", "11 evidence sources", "8 in-process probes" and "28 checks". Everything now uses one framing — 18 verified signals = 15 verified data sources (10 third-party APIs + 5 in-house parsers) + 3 in-process probes. Nothing was removed: the additional security/quality probes (CDN, cookie-security, broken-link, exposed-file, mixed-content) still run and report, but fold into the signals they inform rather than being counted as independent evidence sources.',
      },
      {
        kind: 'honesty',
        text: 'Core Web Vitals corrected to INP: the deprecated FID metric (replaced by INP in March 2024) was removed from all marketing and demo surfaces. Accurate historical references to the FID→INP change are kept.',
      },
      {
        kind: 'honesty',
        text: '/transparency now renders its self-audit scores server-side, so a direct or JS-disabled load shows real scores — or an honest "first self-audit pending" / "last run failed, retrying" state — instead of an infinite loading spinner. The public /api/transparency JSON is unchanged.',
      },
      {
        kind: 'honesty',
        text: 'Honest PSI comparison: replaced "your score will match pagespeed.web.dev within ±5 points" with the truthful median-of-5 framing — a single PSI run can differ due to device profile, CrUX field-data availability, and run-to-run variance. A benchmark harness was added to measure the real variance window before any numeric bound is published.',
      },
    ],
  },
  {
    version: 'v8.3',
    date: 'May 2026',
    summary: 'JS-framework rendering gap closed: engine now detects React/Next.js/Nuxt/Vue/Gatsby/Remix/SvelteKit shells and overrides raw-HTML-derived signals with Lighthouse-rendered values.',
    items: [
      {
        kind: 'new-signal',
        text: 'JS-shell detection (engine v8.3): the probe now identifies JS-framework sites (Next.js, Nuxt, Gatsby, Remix, SvelteKit, Create React App, Angular) by inspecting the raw HTML for framework-specific markers. When a shell is detected, jsRendered=true is set on the probe.',
      },
      {
        kind: 'new-signal',
        text: 'Rendered meta extraction (engine v8.3): Lighthouse/PSI runs a full Chromium render and exposes post-JS-execution signals via its SEO and accessibility audits (document-title, meta-description, canonical, viewport, is-crawlable, hreflang, structured-data, image-alt, html-has-lang, tap-targets). These are now extracted as renderedMeta on the LighthouseMetrics object.',
      },
      {
        kind: 'new-signal',
        text: 'Rendered override (engine v8.3): when jsRendered=true and PSI renderedMeta is available, the engine overrides raw-HTML-derived signals (pageTitle, metaDescription, hasCanonical, hasOgTags, hasSchema, hasViewportMeta, robotsNoindex, hasAltTextOnAllImages) with the Lighthouse-rendered values. This closes the gap where React/Next.js/Nuxt sites were incorrectly flagged for missing meta tags that were actually present after JS execution.',
      },
      {
        kind: 'honesty',
        text: 'No new dependencies required: the rendered signals come from the PSI/Lighthouse API that already runs on every audit. Zero additional latency. The jsRendered flag is surfaced in the audit report so users can see when their site was detected as a JS framework.',
      },
    ],
  },
  {
    version: 'v8.3',
    date: 'May 2026',
    summary: 'Mobile Lighthouse run added; source count corrected to 18; axe-core jsdom limitations disclosed; SSL Labs cache behaviour documented; WP Stack Health scope clarified.',
    items: [
      {
        kind: 'new-signal',
        text: 'Mobile Lighthouse run (engine v8.2): both desktop and mobile strategies now run on every audit (5 runs each, in parallel). Desktop drives the main category scores for consistency with what users see in PageSpeed Insights. Mobile performance score is surfaced separately as mobilePerfScore in the report payload and shown in the audit results UI. Closes the gap where a user could get a high desktop score but a poor mobile score without being told.',
      },
      {
        kind: 'honesty',
        text: 'Source count corrected from 15 to 18: the orchestrator runs 17 providers (techDetector, Wappalyzer, WP Stack Health, CrUX, TLS cert, DNS health, image audit, Wayback, content-SEO, schema validator, robots/sitemap, Safe Browsing, Mozilla Observatory, W3C, SSL Labs, Website Carbon, axe-core) plus PSI/Lighthouse = 18 total. All marketing copy updated site-wide.',
      },
      {
        kind: 'honesty',
        text: 'axe-core jsdom limitations disclosed on methodology page: CSS not computed (colour-contrast violations not detected), JavaScript-rendered content not evaluated, focus management not testable. Lighthouse accessibility audit (real Chrome headless) noted as the complement that catches contrast and dynamic issues.',
      },
      {
        kind: 'honesty',
        text: 'SSL Labs cache behaviour documented: always uses fromCache=on&maxAge=24h. Cache miss triggers a background scan and returns null for this provider in the current audit. Distinct from in-process TLS cert health check (which always runs).',
      },
      {
        kind: 'honesty',
        text: 'WordPress Stack Health scope clarified: only reports on what is provably detectable from served HTML. Inactive plugins, premium plugins not on wordpress.org, and security-obscured installs will not appear. Confidence levels (verified vs inferred) documented.',
      },
    ],
  },
  {
    version: 'v8.1',
    date: 'May 2026',
    summary: 'Credibility hardening: 7-label evidence vocabulary, Lighthouse run-variance display, root-cause grouping, ranking/privacy/WCAG wording cleanup.',
    items: [
      {
        kind: 'honesty',
        text: 'Evidence-label vocabulary: every finding, score, and source claim now maps to one of 7 canonical categories — measured / field / lab / observed / inferred / ai_explained / unavailable. Replaces ad-hoc phrases like "verified" / "estimated" / "AI-generated" / "never estimated" that the v8.1 audit review flagged as overclaim-prone. Shared module at the shared evidence-label module; reusable EvidenceLabel UI chip; visible on /sample-report and across audit results.',
      },
      {
        kind: 'new-signal',
        text: 'Lighthouse run-variance display: median scores now ship with a 5-run distribution band (min, max, spread, confidence: high / medium / low). A 14-point spread on mobile = medium confidence; the report tells you to re-run on PageSpeed before optimising. Hides nothing — synthetic noise is real and now visible.',
      },
      {
        kind: 'new-signal',
        text: 'Root-cause grouping: shared upstream issues are linked across findings. The "oversized JavaScript" group, for example, drives LCP, TBT, mobile performance, transfer size, and carbon. Lead finding contributes full penalty; followers contribute reduced share to avoid double-counting. Surfaced in /sample-report and in audit results.',
      },
      {
        kind: 'honesty',
        text: 'Ranking-claim cleanup: removed the "same Lighthouse engine Google uses for ranking" phrasing. New canonical wording: "Lighthouse scores are diagnostic; Core Web Vitals from CrUX field data are the actual ranking signal — page experience can influence search performance." Lighthouse is a tool, not a ranking signal.',
      },
      {
        kind: 'honesty',
        text: 'axe-core / WCAG cleanup: every reference to automated accessibility checks now states "Manual review is still required for full accessibility conformance." axe-core catches roughly 57% of WCAG violation types automatically (Deque\'s published number); the rest require human review of keyboard traversal, focus order, screen-reader semantics, and cognitive accessibility.',
      },
      {
        kind: 'honesty',
        text: 'Privacy-wording cleanup: "Zero data retention" / "URL never stored" removed. New canonical statement: "No account required for public scans. Reports retained 90 days if you create one. Raw provider payloads stored only for verification then deleted. No PII collected, no tracking cookies, no data sold or shared." Resolves the contradiction between zero-retention claims and 90-day report storage.',
      },
      {
        kind: 'honesty',
        text: 'Source-count unification: every page now uses the canonical phrase "18 evidence sources: 10 external providers + 5 in-house parsers." Replaces drift across "7 verified sources", "8 sources", "10 third-party providers", and "18 verified signals" that the audit review flagged.',
      },
      {
        kind: 'fix',
        text: 'Source-count drift sweep: site-wide audit found four UI components still hard-coding stale counts after the canonical phrase was introduced — TrustLogosStrip, WhyScanoraSection, the audit-results header, and the sample-report SOURCES table. All four now read from a single SOURCE_COUNT_PHRASE constant in the shared evidence-label module so future count changes happen in one place. Verified by grep across pages/ and components/ and a final smoke test against ma.tt + news.ycombinator.com (17 providers wired, 30 + 35 signals, dataSources.verified across all 5 categories).',
      },
    ],
  },
  {
    version: 'v8.0',
    date: 'May 2026',
    summary: 'Stack-aware fix library, carbon context layer, /transparency honesty fix, CrUX absence visibility.',
    items: [
      {
        kind: 'honesty',
        text: 'Stack-aware fix badges: verified-fix blocks now show "WordPress-specific" / "Next.js-specific" (indigo) or "Generic HTML" (slate) badges with hover tooltips explaining which variant was selected and why. Previously a tiny "Stack: X" chip was too quiet to signal tailoring.',
      },
      {
        kind: 'honesty',
        text: 'Carbon context layer: raw grams of CO₂ per page view are now paired with (1) Website Carbon\'s global-average anchor (0.36 g/view, ~50 M-site dataset), (2) a per-URL trend vs. stored history (null when no prior reading exists — no fabricated context), and (3) a deterministic severity-graded one-line recommendation keyed off cleanerThan percentile and green-host status.',
      },
      {
        kind: 'honesty',
        text: '/transparency 0/0/0/0/0 bug: when no self-audit file existed, the page rendered literal zero ScoreBars that read as "we scored 0/100 across the board." Fixed via a pending: true discriminator — the API now returns pending when no real data exists, and the page renders an explicit "First self-audit pending" panel instead.',
      },
      {
        kind: 'honesty',
        text: 'CrUX absence: FieldLabToggle now always renders an explicit notice when loadingExperience.available === false, explaining the 28-day Chrome opted-in traffic threshold. Previously the toggle silently showed nothing.',
      },
      {
        kind: 'new-signal',
        text: 'carbon-context: new /private/carbon-history/ store (per-URL, capped at 20 entries) feeds the "vs. your past audits" trend line. Isolated from the existing score-history store so the audit-history API is unaffected.',
      },
    ],
  },
  {
    version: 'v7.0',
    date: 'Early 2026',
    summary: 'Third-party source expansion to 11 data sources, AI honesty stack, pre-verified fix library, schema validator honesty.',
    items: [
      {
        kind: 'source-added',
        text: 'Expanded from 8 to 18 data sources: PSI/Lighthouse (4-key rotation + circuit breaker + 5-run parallel median/variance), axe-core, Mozilla Observatory v2, SSL Labs, Safe Browsing, W3C Validator, Website Carbon, Wappalyzer, plus 3 in-house providers: content-SEO, schema validator, robots/sitemap deep audit.',
      },
      {
        kind: 'new-signal',
        text: 'Pre-verified fix library: 25 top signals × 4 stacks (WordPress, Next.js, Shopify, generic) → canonical exactFix blocks. UI shows verified-fix block below AI prose. Fixes are human-curated, not LLM-generated.',
      },
      {
        kind: 'honesty',
        text: 'AI honesty stack: constrained JSON output schema rejects empty fields and ungrounded citations. Gemini 2.5 Flash primary, GPT-4o Mini fallback. AI prose is clearly labelled as AI-generated; verified-fix blocks are labelled as human-curated.',
      },
      {
        kind: 'honesty',
        text: 'Schema validator honesty: exports SUPPORTED_SCHEMA_TYPES (18 types). Unsupported schema types produce a single grouped schema-unsupported-types Info signal with scoreDeduction: 0 and a pointer to Google Rich Results Test, rather than silently failing or claiming full coverage.',
      },
      {
        kind: 'new-signal',
        text: 'Trust UI: ScoreDriversPanel, ScoreStabilityPanel, FieldLabToggle, ThirdPartySourcesPanel, raw PSI route, /methodology v8.3 badge. Per-category dataSources provenance surfaced in every audit result.',
      },
      {
        kind: 'new-signal',
        text: 'ConfidenceLabel gains UNVERIFIED tier. Providers map internal Info severity to Low at the boundary so the Severity union stays clean: Critical | Medium | Low | Pass.',
      },
    ],
  },
  {
    version: 'v6.5',
    date: 'Late 2025',
    summary: 'Site-audit mode, robots/sitemap deep audit, content-SEO provider, two-mode architecture.',
    items: [
      {
        kind: 'new-signal',
        text: 'Site-audit mode (/api/site-audit): bounded crawl ≤10 pages, 3 s politeness delay, 12-min watchdog, 2 audits/IP/10 min rate limit. Separate from single-page mode (/api/audit).',
      },
      {
        kind: 'new-signal',
        text: 'Robots/sitemap deep audit: hand-rolled XML parser (<50 ms on 50 k URLs), auto-descends sitemapindex, HEAD-samples up to 10 URLs to verify reachability.',
      },
      {
        kind: 'new-signal',
        text: 'Content-SEO provider: thin content detection, keyword-in-H1/H2, heading hierarchy, anchor-text quality, multiple-H1 check.',
      },
      {
        kind: 'new-signal',
        text: 'Schema.org validator: @graph descent, multi-type arrays, required-property table for 18 schema types.',
      },
    ],
  },
  {
    version: 'v6.0',
    date: 'Mid 2025',
    summary: 'First public engine version with stable signal IDs, PSI key rotation, and the honesty-first scoring contract.',
    items: [
      {
        kind: 'new-signal',
        text: 'Stable signal-ID contract established. Signal IDs are now permanent public identifiers — changes to an existing signal\'s behaviour are recorded in this changelog rather than silently applied.',
      },
      {
        kind: 'source-added',
        text: 'PSI/Lighthouse integration with 4-key rotation and circuit breaker. Mobile performance weighted higher than desktop to reflect real-world user distribution.',
      },
      {
        kind: 'source-added',
        text: 'Mozilla Observatory v2, SSL Labs, Google Safe Browsing, W3C Validator, Website Carbon, Wappalyzer added as third-party sources. All results attributed to their source in the UI.',
      },
      {
        kind: 'honesty',
        text: 'scoreDeduction: 0 allowed for Info-level signals. Transparency signals (e.g. carbon footprint, schema coverage) can appear in results without affecting the score, so users see the full picture without being penalised for things outside their control.',
      },
      {
        kind: 'honesty',
        text: 'Auth rate-limiting (5/min/IP per action) and audit rate-limiting established. Sign-out exempted from rate limits.',
      },
    ],
  },
];

function ChangelogEntry({ entry }: { entry: EngineChangelogEntry }) {
  return (
    <div
      className="rounded-xl border overflow-hidden"
      style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.015)' }}
    >
      {/* Header */}
      <div
        className="flex flex-wrap items-center gap-3 px-4 py-3 border-b"
        style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.025)' }}
      >
        <span className="text-sm font-bold font-mono" style={{ color: '#a5b4fc' }}>
          {entry.version}
        </span>
        <span
          className="text-[10px] px-2 py-0.5 rounded-full font-semibold"
          style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}
        >
          {entry.date}
        </span>
        <span className="text-xs leading-snug" style={{ color: '#94a3b8' }}>
          {entry.summary}
        </span>
      </div>
      {/* Items */}
      <ul className="divide-y" style={{ borderColor: 'rgba(255,255,255,0.04)' }}>
        {entry.items.map((item, idx) => {
          const meta = KIND_META[item.kind];
          return (
            <li key={idx} className="flex items-start gap-3 px-4 py-3">
              <span
                className="mt-0.5 flex-shrink-0 text-[9px] font-bold uppercase tracking-wide px-1.5 py-0.5 rounded whitespace-nowrap"
                style={{ background: meta.bg, color: meta.color }}
              >
                {meta.label}
              </span>
              <p className="text-xs leading-relaxed" style={{ color: '#94a3b8' }}>
                {item.text}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
