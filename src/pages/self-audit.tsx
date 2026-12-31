/**
 * Persisted self-audit report, separate from the legacy May 2026 archive.
 * A report's scores/facts/date/target come from that report only.
 */
import { Helmet } from 'react-helmet-async';
import { Link, useLoaderData } from 'react-router-dom';
import { EvidenceLabel } from '@/components/EvidenceLabel';
import type { EvidenceLabel as EvidenceLabelType } from '@/lib/evidence-labels';
import type { PublishedSelfAudit } from '@/lib/self-audit-provenance';
import { ExternalLink, Zap } from 'lucide-react';

interface Source {
  name: string;
  score: string | number;
  grade?: string;
  timestamp: string | null;
  verifyUrl: string;
  status: 'pass' | 'warn' | 'fail' | 'info';
  evidence: EvidenceLabelType;
  note?: string;
}

// The historic staging run and the earlier apex provider observations were
// previously displayed together. They are distinct targets and dates; do not
// treat the May 27 records as evidence of the May 29 staging score.
const AUDIT_META = {
  url: 'https://test.scanoraai.com/',
  scannedAt: '2026-05-29T06:46:00.000Z',
  engineVersion: '10.0',
  fingerprint: '94fd0cf52772d25f',
  pagesScanned: 1,
  checksRun: 63,
};

const SCORES = {
  overall: 89,
  seo: 69,
  performance: 96,
  ux: 96,
  design: 94,
};

const SOURCES: Source[] = [
  {
    name: 'Google Lighthouse (desktop)',
    score: 78,
    timestamp: '2026-05-27T00:01:14Z',
    verifyUrl: 'https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fscanoraai.com%2F&form_factor=desktop',
    status: 'warn',
    evidence: 'lab',
    note: 'Performance 78 (median of 5 runs, range 74–81) — large JS bundle and render-blocking resources identified',
  },
  {
    name: 'Google Lighthouse (mobile)',
    score: 61,
    timestamp: '2026-05-27T00:01:44Z',
    verifyUrl: 'https://pagespeed.web.dev/analysis?url=https%3A%2F%2Fscanoraai.com%2F&form_factor=mobile',
    status: 'warn',
    evidence: 'lab',
    note: 'Performance 61 (median of 5 runs, range 54–68, confidence: medium) — mobile lower due to large JS payload + LCP image',
  },
  {
    name: 'CrUX (real-user data)',
    score: 'Insufficient traffic',
    timestamp: '2026-05-27T00:01:14Z',
    verifyUrl: 'https://developer.chrome.com/docs/crux',
    status: 'info',
    evidence: 'unavailable',
    note: 'Site does not yet meet CrUX origin sample threshold; relying on lab data only',
  },
  {
    name: 'axe-core (WCAG 2.1 AA)',
    score: '3 violations',
    timestamp: '2026-05-27T00:00:52Z',
    verifyUrl: 'https://dequeuniversity.com/rules/axe/',
    status: 'warn',
    evidence: 'measured',
    note: 'Color contrast on muted text, missing aria-label on icon buttons. Manual review still required.',
  },
  {
    name: 'Mozilla Observatory',
    score: 'A+',
    grade: 'A+',
    timestamp: null,
    verifyUrl: 'https://observatory.mozilla.org/analyze/scanoraai.com',
    status: 'info',
    evidence: 'unavailable',
    note: 'Archived A+ claim; original observation timestamp is not recorded. Not a verified current grade.',
  },
  {
    name: 'SSL Labs (Qualys)',
    score: 'A',
    grade: 'A',
    timestamp: '2026-05-27T00:02:38Z',
    verifyUrl: 'https://www.ssllabs.com/ssltest/analyze.html?d=scanoraai.com',
    status: 'pass',
    evidence: 'measured',
    note: 'TLS 1.3, valid certificate, HSTS enabled',
  },
  {
    name: 'Google Safe Browsing',
    score: 'Clean',
    timestamp: '2026-05-27T00:00:48Z',
    verifyUrl: 'https://transparencyreport.google.com/safe-browsing/search?url=scanoraai.com',
    status: 'pass',
    evidence: 'measured',
    note: 'No malware or phishing signals',
  },
  {
    name: 'W3C HTML Validator',
    score: '2 warnings',
    timestamp: '2026-05-27T00:01:08Z',
    verifyUrl: 'https://validator.w3.org/nu/?doc=https%3A%2F%2Fscanoraai.com%2F',
    status: 'warn',
    evidence: 'measured',
    note: 'Duplicate id attributes in SSR output',
  },
  {
    name: 'Website Carbon',
    score: '0.41 g CO₂',
    timestamp: '2026-05-27T00:01:22Z',
    verifyUrl: 'https://www.websitecarbon.com/website/scanoraai-com/',
    status: 'warn',
    evidence: 'inferred',
    note: 'Slightly above the 0.36 g global average — large JS bundle is the main driver. Hosted on renewable infrastructure (partial offset).',
  },
  {
    name: 'Wappalyzer (tech stack)',
    score: 'Detected',
    timestamp: '2026-05-27T00:00:44Z',
    verifyUrl: 'https://www.wappalyzer.com/lookup/scanoraai.com/',
    status: 'info',
    evidence: 'observed',
    note: 'React 19, Vite, Tailwind CSS, Node.js/Express — server-side probe only (no JS execution)',
  },
  {
    name: 'Content-SEO (in-house)',
    score: 'Pass',
    timestamp: '2026-05-27T00:00:46Z',
    verifyUrl: 'https://scanoraai.com/methodology#structural',
    status: 'pass',
    evidence: 'observed',
    note: 'Single H1, meta description present, canonical set, no thin content',
  },
  {
    name: 'Schema.org validator (in-house)',
    score: 'Pass',
    timestamp: '2026-05-27T00:00:47Z',
    verifyUrl: 'https://validator.schema.org/#url=https%3A%2F%2Fscanoraai.com%2F',
    status: 'pass',
    evidence: 'observed',
    note: 'WebApplication, HowTo, FAQPage, Organization — all required properties present',
  },
  {
    name: 'Robots/Sitemap (in-house)',
    score: 'Pass',
    timestamp: '2026-05-27T00:00:49Z',
    verifyUrl: 'https://scanoraai.com/robots.txt',
    status: 'pass',
    evidence: 'observed',
    note: 'robots.txt valid, sitemap.xml reachable, no crawl-delay issues',
  },
  {
    name: 'DNS Health (DoH)',
    score: 'Pass',
    timestamp: '2026-05-27T00:00:51Z',
    verifyUrl: 'https://mxtoolbox.com/SuperTool.aspx?action=mx%3ascanoraai.com',
    status: 'pass',
    evidence: 'measured',
    note: 'SPF, DMARC, MX, CAA, AAAA all resolve via Cloudflare/Google DoH — sending-domain verifiability OK',
  },
  {
    name: 'Wayback Machine (domain age)',
    score: 'First archived 2025-06',
    timestamp: '2026-05-27T00:00:53Z',
    verifyUrl: 'https://web.archive.org/web/*/scanoraai.com',
    status: 'info',
    evidence: 'observed',
    note: 'archive.org CDX — domain age and change cadence; not a brand-new or stale-archive domain',
  },
  {
    name: 'Image Audit (in-house)',
    score: '2 issues',
    timestamp: '2026-05-27T00:00:55Z',
    verifyUrl: 'https://scanoraai.com/methodology#structural',
    status: 'warn',
    evidence: 'observed',
    note: 'Hero image missing fetchpriority="high"; 3 below-fold images missing loading="lazy"',
  },
  {
    name: 'Internal Link Graph (in-house)',
    score: 'Pass',
    timestamp: '2026-05-27T00:00:57Z',
    verifyUrl: 'https://scanoraai.com/methodology#structural',
    status: 'pass',
    evidence: 'observed',
    note: 'No orphan pages on the homepage crawl sample; hub-page identified (/methodology, 14 inbound links)',
  },
];


const SCORE_NAMES = [
  ['overall', 'Overall'],
  ['seo', 'SEO'],
  ['performance', 'Performance'],
  ['ux', 'UX / Accessibility'],
  ['design', 'Design'],
] as const;

function displayTime(value: string | null): string {
  return value === null ? 'Timestamp unavailable' : value.replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC').replace(/Z$/, ' UTC');
}
const sectionClass = 'rounded-2xl border border-indigo-400/20 bg-white/[0.025] p-5 sm:p-6 mb-6';
const mutedClass = 'text-xs leading-relaxed text-slate-300';

function ScoreGrid({ report }: { report: PublishedSelfAudit }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
      {SCORE_NAMES.map(([key, label]) => {
        const { value, provenance } = report.scores[key];
        return (
          <div key={key} className="rounded-xl border border-white/10 bg-slate-950/50 p-3">
            <h3 className="text-xs font-semibold text-slate-300">{label}</h3>
            <div className="my-2 text-xl font-bold text-white">{value === null ? 'Unavailable' : `${value}/100`}</div>
            <p className={mutedClass}>{provenance}</p>
          </div>
        );
      })}
    </div>
  );
}

function ScoreBand({ title, band }: { title: string; band: PublishedSelfAudit['stability'] }) {
  return (
    <div className="rounded-xl border border-white/10 p-3">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {band ? <p className="mt-2 text-sm text-slate-200">Median {band.median}/100 · range {band.min}–{band.max} · {band.runCount} recorded run{band.runCount === 1 ? '' : 's'}</p>
        : <p className={mutedClass}>Run distribution unavailable.</p>}
    </div>
  );
}

function PublishedReport({ report }: { report: PublishedSelfAudit }) {
  return (
    <>
      <section className={sectionClass} aria-labelledby="current-report-heading">
        <div className="mb-4 flex flex-wrap gap-2 items-center">
          <h2 id="current-report-heading" className="text-lg font-bold text-white">Latest published full report</h2>
          <span className="rounded-full border border-indigo-400/30 px-2 py-1 text-xs text-indigo-200">Stored audit · not a new scan</span>
        </div>
        <dl className="mb-5 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div><dt className="text-slate-400">Audited target</dt><dd className="break-all text-white">{report.url}</dd></div>
          <div><dt className="text-slate-400">Audit time</dt><dd className="text-white">{displayTime(report.scannedAt)}</dd></div>
          <div><dt className="text-slate-400">Engine version</dt><dd className="text-white">{report.engineVersion ?? 'Unavailable'}</dd></div>
          <div><dt className="text-slate-400">Fingerprint</dt><dd className="break-all text-white">{report.fingerprint ?? 'Unavailable'}</dd></div>
          <div><dt className="text-slate-400">Pages scanned</dt><dd className="text-white">{report.pagesScanned ?? 'Unavailable'}</dd></div>
          <div><dt className="text-slate-400">Signals analyzed</dt><dd className="text-white">{report.checksRun ?? 'Unavailable'}</dd></div>
        </dl>
        <ScoreGrid report={report} />
        {report.accessChallenge && (
          <p className="mt-4 rounded border border-amber-500/30 p-3 text-xs text-amber-100">
            Verification interstitials excluded. Desktop: {report.accessChallenge.desktop} ({report.accessChallenge.desktopRunsRejected} rejected);
            {' '}mobile: {report.accessChallenge.mobile} ({report.accessChallenge.mobileRunsRejected} rejected).
            Only valid Lighthouse measurements contribute to this report.
          </p>
        )}
        <p className="mt-4 text-xs text-slate-300">Scores are displayed only when the stored report records verified input. HTTP-probe scores are structural observations, not independent Lighthouse lab results or field data. Missing scores are unavailable, not zero.</p>
      </section>

      <section className={sectionClass} aria-labelledby="current-sources-heading">
        <h2 id="current-sources-heading" className="mb-4 text-lg font-bold text-white">Evidence from this report</h2>
        <p className={mutedClass}>Provider facts and their observation timestamps belong to this stored audit. No archived provider results are substituted.</p>
        {!report.providers?.length ? <p className="mt-3 text-sm text-slate-200">Provider results unavailable in the stored report.</p> : (
          <ul className="mt-4 divide-y divide-white/10">
            {report.providers.map((provider, index) => (
              <li key={`${provider.name}-${index}`} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-white">{provider.name}</h3>
                  <span className="text-xs text-slate-300">{provider.available ? (provider.grade ? `Recorded grade: ${provider.grade}` : 'Recorded result') : 'Unavailable'}</span>
                  {provider.sourceUrl && <a href={provider.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs text-indigo-300 underline">Source <ExternalLink size={11} /></a>}
                </div>
                {provider.error && <p className="mt-1 text-xs text-slate-300">{provider.error}</p>}
                {provider.facts.length > 0 ? (
                  <dl className="mt-2 space-y-1">
                    {provider.facts.map((fact, index) => (
                      <div key={`${fact.label}-${index}`} className="flex flex-wrap justify-between gap-x-3 text-xs">
                        <dt className="text-slate-300">{fact.label}</dt>
                        <dd className="break-all text-white">{fact.value === null ? 'Unavailable' : String(fact.value)} · {displayTime(fact.observedAt)}</dd>
                      </div>
                    ))}
                  </dl>
                ) : <p className="mt-1 text-xs text-slate-300">Observation timestamps unavailable.</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={sectionClass} aria-labelledby="current-variance-heading">
        <h2 id="current-variance-heading" className="mb-4 text-lg font-bold text-white">Recorded Lighthouse run distribution</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <ScoreBand title="Desktop performance (lab)" band={report.stability} />
          <ScoreBand title="Mobile performance (lab)" band={report.mobileLighthouse} />
        </div>
      </section>

      <section className={sectionClass} aria-labelledby="current-findings-heading">
        <h2 id="current-findings-heading" className="mb-4 text-lg font-bold text-white">Recorded findings &amp; recommendations</h2>
        {report.findings === null ? <p className="text-sm text-slate-200">Findings unavailable in the stored report.</p> :
          report.findings.length === 0 ? <p className="text-sm text-slate-200">No displayable findings were recorded. This does not establish that the site has no issues.</p> : (
            <div className="space-y-2">
              {report.findings.map((finding, index) => (
                <details key={`${finding.id}-${index}`} className="rounded-lg border border-white/10 p-3">
                  <summary className="cursor-pointer rounded font-semibold text-sm text-slate-100">
                    {finding.title}
                    <span className="ml-2 text-xs font-normal text-slate-300">{finding.severity ?? 'Severity unavailable'} · {finding.category ?? 'Category unavailable'}</span>
                  </summary>
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <EvidenceLabel label={finding.evidence} />
                      <span className="text-xs text-slate-300">{finding.source ?? 'Source unavailable'}{finding.deduction !== null ? ` · Recorded deduction: ${finding.deduction} pts` : ''}</span>
                      {finding.sourceUrl && <a href={finding.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-indigo-300 underline">Source citation</a>}
                    </div>
                    {finding.description && <p className="text-sm text-slate-200">{finding.description}</p>}
                    {finding.detail && finding.detail !== finding.description && <p className={mutedClass}>{finding.detail}</p>}
                    {finding.fix && <pre className="overflow-x-auto rounded bg-slate-950/70 p-3 text-xs text-slate-100">{finding.fix}</pre>}
                  </div>
                </details>
              ))}
            </div>
          )}
      </section>
    </>
  );
}

function Archive() {
  return (
    <details className={sectionClass}>
      <summary className="cursor-pointer text-lg font-bold text-white">Historical archive — May 2026 (separate snapshots)</summary>
      <div className="mt-5 space-y-5">
        <section aria-labelledby="archive-staging-heading">
          <h3 id="archive-staging-heading" className="font-bold text-white">Archived staging score · May 29, 2026</h3>
          <p className="mt-2 text-sm text-slate-300">Target: {AUDIT_META.url} · {displayTime(AUDIT_META.scannedAt)} · Engine v{AUDIT_META.engineVersion} · Fingerprint: {AUDIT_META.fingerprint}</p>
          <p className="mt-2 text-xs text-slate-300">Legacy recorded score, not a current retest. {AUDIT_META.pagesScanned} page, {AUDIT_META.checksRun} recorded checks. Provider observations below are not evidence of this run.</p>
          <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {SCORE_NAMES.map(([key, label]) => <div key={key} className="rounded-lg border border-white/10 p-3"><span className="block text-xs text-slate-300">{label}</span><strong className="text-white">{SCORES[key]}/100</strong></div>)}
          </div>
        </section>
        <section className="border-t border-white/10 pt-4" aria-labelledby="archive-apex-heading">
          <h3 id="archive-apex-heading" className="font-bold text-white">Archived provider observations · scanoraai.com</h3>
          <p className="mt-2 text-xs text-slate-300">Legacy May 27, 2026 records on the apex domain; the original full provider payloads are not included in this archive. Links permit independent re-checks, not exact replay. The Observatory timestamp was not stored and its A+ claim is unavailable for verification.</p>
          <ul className="mt-3 divide-y divide-white/10">
            {SOURCES.map(src => (
              <li key={src.name} className="py-3">
                <div className="flex flex-wrap items-center gap-2">
                  <a href={src.verifyUrl} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-indigo-300 underline">{src.name}</a>
                  <span className="text-xs text-slate-200">{src.timestamp === null ? 'Unverified archived claim: ' : 'Archived result: '}{typeof src.score === 'number' ? `${src.score}/100` : src.score}</span>
                  <EvidenceLabel label={src.evidence} />
                </div>
                <p className="mt-1 text-xs text-slate-300">{displayTime(src.timestamp)}{src.note ? ` · ${src.note}` : ''}</p>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs text-slate-300">Historical remediation annotations and variance are withheld because their exact report linkage cannot be established from the legacy snapshot.</p>
        </section>
      </div>
    </details>
  );
}

export default function SelfAuditPage() {
  // Both route loaders normalize the public payload before rendering or hydration.
  const report = useLoaderData() as PublishedSelfAudit | null;
  return (
    <>
      <Helmet>
        <title>Self-Audit: ScanoraAI — published report and historical archive</title>
        <meta name="description" content="Inspect ScanoraAI's latest published self-audit, actual data sources, recorded findings and separately labeled historical archive." />
        <link rel="canonical" href="https://scanoraai.com/self-audit" />
        <meta property="og:title" content="ScanoraAI Self-Audit — published report and archive" />
        <meta property="og:description" content="See recorded evidence, observation timestamps and unavailable measurements without mixing audit runs." />
        <meta property="og:url" content="https://scanoraai.com/self-audit" />
        <meta property="og:type" content="article" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ScanoraAI Self-Audit" />
      </Helmet>
      <main className="bx-scope bx-page bx-page--self-audit min-h-screen" style={{ background: 'var(--bx-bg)', color: '#e2e8f0' }}>
        <div className="container mx-auto max-w-5xl px-4 sm:px-6 py-10 sm:py-12">
          <div className="mb-8">
            <Link to="/" className="inline-flex min-h-[36px] items-center text-sm text-indigo-300 hover:underline">← Home</Link>
            <h1 className="bx-display bx-hero-title mt-2 mb-3">ScanoraAI auditing itself</h1>
            <p className="text-sm text-slate-300">The latest stored self-audit and a clearly separated historical archive. A published report is not a live scan, and missing evidence is never replaced with historical measurements.</p>
          </div>
          {report ? <PublishedReport report={report} /> : (
            <section className={sectionClass} aria-labelledby="unavailable-heading">
              <h2 id="unavailable-heading" className="text-lg font-bold text-white">Latest full report unavailable</h2>
              <p className="mt-2 text-sm text-slate-300">No full audit with an identified ScanoraAI target is available. We do not substitute a summary, pending response, or archived score as a new measurement. See the historical archive below.</p>
            </section>
          )}
          <Archive />
          <Link to="/" className="inline-flex items-center gap-2 rounded-xl border border-indigo-400/30 bg-indigo-500/20 px-5 py-3 text-sm font-bold text-white"><Zap size={15} /> Audit your own URL</Link>
        </div>
      </main>
    </>
  );
}
