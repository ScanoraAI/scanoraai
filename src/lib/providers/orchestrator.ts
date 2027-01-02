/**
 * Provider Orchestrator — Engine 7.0
 *
 * Runs all third-party providers in parallel, enforces per-provider timeouts,
 * merges their signals/facts/grades into the AuditReport, applies device
 * weighting to the scoring formula, and triggers AI explanations.
 *
 * Architecture:
 *   runner.ts calls runProviders(url, probe, report) AFTER generateAuditReport().
 *   The orchestrator mutates the report in-place (signals, scores, metadata,
 *   thirdPartyResults) and returns it. This keeps the engine synchronous and
 *   the providers asynchronous — no changes to the engine's internal contract.
 *
 * Device weighting (per external audit recommendation):
 *   Mobile Lighthouse scores get ×1.6 weight vs desktop in the overall score.
 *   Rationale: 60%+ of web traffic is mobile; a slow mobile LCP affects more
 *   real users than the same issue on desktop. We surface this transparently
 *   in the report metadata.
 *
 * Quick-win bonus:
 *   Signals with fixTime ≤ 5 min get a +2 priorityScore boost so they sort
 *   to the top of the recommendations list. Users who see a quick win, apply
 *   it, and come back are the retention loop.
 *
 * Honesty contract:
 *   - Provider failures are silent (null result = provider unavailable).
 *   - We never infer "passed" from a failed provider call.
 *   - Each provider result is stored in report.thirdPartyResults for the
 *     transparency UI and /api/audit/:id/raw endpoint.
 *   - Device weighting is documented in the report metadata.
 *   - AI explanations are labeled aiGenerated: true and cite their model.
 */
import type { AuditReport, AuditSignal, RealProbeData } from '../ai-engine.js';
import { deriveEvidenceLabel } from '../ai-engine.js';
import { REVISION_MARKERS } from '../report-revision.js';
import type { Provider } from './types.js';
import { mozillaObservatoryProvider } from './mozilla-observatory.js';
import { w3cValidatorProvider } from './w3c-validator.js';
import { sslLabsProvider } from './ssl-labs.js';
import { safeBrowsingProvider } from './safe-browsing.js';
import { websiteCarbonProvider } from './website-carbon.js';
import { axeAccessibilityProvider } from './axe-accessibility.js';
import { techDetectorProvider } from './tech-detector.js';
import type { DetectedTech } from './tech-detector.js';
import { wappalyzerProvider } from './wappalyzer-provider.js';
import { wpStackHealthProvider } from './wp-stack-health.js';
import { cruxFieldProvider } from './crux-field.js';
import { tlsCertHealthProvider } from './tls-cert-health.js';
import { dnsHealthProvider } from './dns-health.js';
import { imageAuditProvider } from './image-audit.js';
import { waybackProvider } from './wayback.js';
import { contentSeoProvider } from './content-seo-provider.js';
import { schemaValidatorProvider } from './schema-validator-provider.js';
import { robotsSitemapProvider } from './robots-sitemap.js';
import { generateAiExplanations, buildVerifiedFix } from './ai-explanations.js';
import type { VerifiedFix } from './ai-explanations.js';
import type { ConstrainedExplanation } from './ai-explanations-schema.js';

/** All registered providers, in priority order. */
const ALL_PROVIDERS: Provider[] = [
  techDetectorProvider,       // fast, in-process — run first so AI explanations have stack info
  wappalyzerProvider,         // 3,000-tech Wappalyzer database — augments tech-detector
  wpStackHealthProvider,      // WordPress core/plugin/theme version freshness vs wordpress.org (silent no-op on non-WP sites)
  cruxFieldProvider,          // Chrome UX Report field data — promotes performance evidence from `lab` to `field` (silent no-op on low-traffic sites)
  tlsCertHealthProvider,      // Fast in-process TLS handshake — cert expiry, self-signed, hostname mismatch, mixed content (silent no-op on http:// sites)
  dnsHealthProvider,          // SPF/DMARC/CAA/AAAA/MX via Cloudflare DoH — closes the SPF/DKIM verification todo as a side effect
  imageAuditProvider,         // Pure rawHtml analyzer — CLS risk (missing dims), lazy-load coverage, modern-format opportunity, fetchpriority misuse
  waybackProvider,            // archive.org CDX — domain age (first-seen) + change cadence trust signal; silent no-op for un-archived hosts
  contentSeoProvider,         // pure regex on rawHtml — <50ms, no network
  schemaValidatorProvider,    // JSON-LD parse + required-prop check — <50ms, no network
  robotsSitemapProvider,      // robots.txt + sitemap.xml deep audit — ~2-5s with HEAD samples
  safeBrowsingProvider,       // fast API call
  mozillaObservatoryProvider, // ~3-8s
  w3cValidatorProvider,       // ~5-10s
  sslLabsProvider,            // ~5-10s (cache hit) or null (cache miss)
  websiteCarbonProvider,      // ~5-10s
  axeAccessibilityProvider,   // ~300-800ms (jsdom)
];

/** Overall orchestrator timeout — all providers must finish within this. */
const ORCHESTRATOR_TIMEOUT_MS = 30_000;

/**
 * ThirdPartyResult stored in the report for the transparency UI.
 * Kept lean — raw upstream responses are in /api/audit/:id/raw.
 */
export interface ThirdPartyResult {
  providerId: string;
  providerName: string;
  available: boolean;
  durationMs: number;
  signalCount: number;
  grade?: { letter: string; numeric?: number; summary: string };
  facts: Array<{ label: string; value: string | number | boolean | null; observedAt: string }>;
  source: {
    name: string;
    homepage: string;
    citationUrl: string;
    licenseNote: string;
  };
  error?: string;
  /**
   * Why the provider didn't return data. `no-data` = ran cleanly but
   * had nothing to report (e.g. low-traffic CrUX, no Wayback snapshots,
   * missing optional API key). `timeout` = aborted by our timer.
   * `error` = threw an exception. Lets the UI tell apart "expected
   * unavailable" from "infrastructure broken" without exposing internal
   * error strings.
   */
  failureReason?: 'no-data' | 'timeout' | 'error';
}

/**
 * Run all providers against the URL and probe data, then merge results
 * into the report. Mutates and returns the report.
 *
 * @param url    The audited URL
 * @param probe  The full probe object (includes rawHtml, responseHeaders)
 * @param report The report produced by generateAuditReport()
 */
export async function runProviders(
  url: string,
  probe: RealProbeData | undefined,
  report: AuditReport,
): Promise<AuditReport> {
  const outerAc = new AbortController();
  const outerTimer = setTimeout(() => outerAc.abort(new Error('orchestrator-timeout')), ORCHESTRATOR_TIMEOUT_MS);

  try {
    const DOM_DEPENDENT_IDS = new Set(['content-seo', 'schema-validator', 'image-audit', 'wappalyzer']);
    const isJsRendered = probe?.jsRendered === true;
    let resolveAxe!: () => void;
    const axeSettledPromise = new Promise<void>((r) => { resolveAxe = r; });

    // ── Run all providers in parallel ─────────────────────────────────
    const providerPromises = ALL_PROVIDERS.map(async (provider) => {
      // For CSR/SPA sites, wait briefly for axe-core's Playwright render so
      // in-house HTML parsers inspect the hydrated DOM instead of an empty shell.
      if (isJsRendered && DOM_DEPENDENT_IDS.has(provider.id)) {
        await Promise.race([
          axeSettledPromise,
          new Promise<void>((r) => setTimeout(r, 16_000)),
        ]);
      }

      const effectiveProbe =
        DOM_DEPENDENT_IDS.has(provider.id) && (probe as { renderedHtml?: string } | undefined)?.renderedHtml
          ? { ...probe, rawHtml: (probe as { renderedHtml?: string }).renderedHtml }
          : probe;

      const providerAc = new AbortController();
      const providerStarted = Date.now();
      const providerTimer = setTimeout(
        () => providerAc.abort(new Error(`${provider.id}-timeout`)),
        provider.defaultTimeoutMs,
      );
      // Also abort if the outer orchestrator times out
      const onOuterAbort = () => providerAc.abort(outerAc.signal.reason);
      outerAc.signal.addEventListener('abort', onOuterAbort, { once: true });

      try {
        const abortPromise = new Promise<never>((_, reject) => {
          if (providerAc.signal.aborted) {
            reject(providerAc.signal.reason ?? new Error(`${provider.id}-timeout`));
            return;
          }
          providerAc.signal.addEventListener(
            'abort',
            () => reject(providerAc.signal.reason ?? new Error(`${provider.id}-timeout`)),
            { once: true },
          );
        });
        const result = await Promise.race([
          provider.run(url, effectiveProbe, providerAc.signal),
          abortPromise,
        ]);
        // Distinguish between a provider that ran cleanly but had no data
        // to report (graceful null — e.g. low-traffic CrUX, no Wayback
        // snapshots, missing API key) vs a provider that crashed. Both
        // surface as `available: false` to the UI but the failure reason
        // helps operators tell apart "expected" vs "broken".
        const durationMs = Date.now() - providerStarted;
        const failureReason = result === null ? 'no-data' as const : undefined;
        return { provider, result, durationMs, failureReason, errorMessage: undefined };
      } catch (err) {
        const durationMs = Date.now() - providerStarted;
        const errorMessage = err instanceof Error ? err.message : String(err);
        // Aborted via timeout? Mark it as 'timeout', else 'error'.
        const reason = providerAc.signal.aborted ? 'timeout' as const : 'error' as const;
        return { provider, result: null, durationMs, failureReason: reason, errorMessage };
      } finally {
        if (provider.id === 'axe-core') resolveAxe();
        clearTimeout(providerTimer);
        outerAc.signal.removeEventListener('abort', onOuterAbort);
      }
    });

    const settled = await Promise.allSettled(providerPromises);

    // ── Collect results ────────────────────────────────────────────────
    const thirdPartyResults: ThirdPartyResult[] = [];
    const allNewSignals: AuditSignal[] = [];
    // Tech from both detectors — merged with Wappalyzer taking precedence
    let techDetectorResults: DetectedTech[] = [];
    let wappalyzerResults: DetectedTech[] = [];

    for (const s of settled) {
      if (s.status === 'rejected') continue;
      const { provider, result, durationMs: pDuration, failureReason, errorMessage } = s.value;

      if (!result) {
        thirdPartyResults.push({
          providerId: provider.id,
          providerName: provider.name,
          available: false,
          durationMs: pDuration,
          signalCount: 0,
          facts: [],
          source: {
            name: provider.name,
            homepage: '',
            citationUrl: '',
            licenseNote: '',
          },
          ...(failureReason ? { failureReason } : {}),
          ...(errorMessage ? { error: errorMessage } : {}),
        });
        continue;
      }

      // Capture detected tech from both detectors for AI explanations
      if (provider.id === 'tech-detector') {
        const raw = result.raw as { detected?: DetectedTech[] };
        techDetectorResults = raw?.detected ?? [];
      }
      if (provider.id === 'wappalyzer') {
        const raw = result.raw as { detected?: DetectedTech[] };
        wappalyzerResults = raw?.detected ?? [];
      }

      // Enrich signals: compute priorityScore, apply quick-win bonus, assign evidence label
      const enrichedSignals = result.signals.map((sig) => {
        const base = calcPriorityScore(sig.impactScore, sig.effortScore);
        const quickWinBonus = isQuickWin(sig.fixTime) ? 2 : 0;
        return {
          ...sig,
          priorityScore: base + quickWinBonus,
          // Assign evidence label if not already set by the provider
          evidenceLabel: sig.evidenceLabel ?? deriveEvidenceLabel(sig.id, sig.confidence, sig.sourceLabel),
        };
      });

      allNewSignals.push(...enrichedSignals);

      thirdPartyResults.push({
        providerId: provider.id,
        providerName: provider.name,
        available: true,
        durationMs: result.durationMs,
        signalCount: result.signals.length,
        ...(result.grade ? { grade: result.grade } : {}),
        facts: result.facts,
        source: result.source,
      });
    }

    // ── Merge tech detections ──────────────────────────────────────────
    // Wappalyzer (3,000-tech database) takes precedence on name collisions.
    // In-house tech-detector fills in anything Wappalyzer missed.
    const detectedTech = mergeTechDetections(wappalyzerResults, techDetectorResults);

    // Wappalyzer raw-signature mapping
    if (probe) {
      const wappalyzerServers = detectedTech.filter(t => t.category === 'server' || t.category === 'cdn').map(t => t.name).join(', ');
      if (wappalyzerServers && !probe.serverSignature) {
        probe.serverSignature = wappalyzerServers;
      }
      
      const wappalyzerBackends = detectedTech.filter(t => t.category === 'framework' || t.category === 'language').map(t => t.name).join(', ');
      if (wappalyzerBackends && !probe.poweredBy) {
        probe.poweredBy = wappalyzerBackends;
      }
    }

    // ── Merge new signals into report ──────────────────────────────────
    // Provider signals are additive — they never replace engine signals.
    // We deduplicate by id (engine signals win on collision).
    const existingIds = new Set(report.signals.map((s) => s.id));
    const deduped = allNewSignals.filter((s) => !existingIds.has(s.id));
    report.signals = [...report.signals, ...deduped];

    // Recompute signal summary counts so metrics match report.signals
    if (report.metrics) {
      report.metrics.issueCount = report.signals.filter((s) => s.severity !== 'Pass').length;
      report.metrics.criticalCount = report.signals.filter((s) => s.severity === 'Critical').length;
      report.metrics.passCount = report.signals.filter((s) => s.severity === 'Pass').length;
    }

    // ── Apply device weighting to overall score ────────────────────────
    // If mobile Lighthouse ran (either as primary or via lighthouseMobile),
    // weight perf ×1.6 vs other pillars to reflect 60%+ mobile traffic.
    const lh = probe?.lighthouse;
    const hasMobilePerf = Boolean(probe?.lighthouseMobile) || lh?.strategy === 'mobile';
    if (lh && hasMobilePerf) {
      const { seo, design, ux, performance } = report.scores;
      // Weighted average: mobile perf counts 1.6× vs other categories
      // Formula: (seo + design + ux + perf×1.6) / (3 + 1.6)
      const weightedOverall = Math.round(
        (seo + design + ux + performance * 1.6) / 4.6,
      );
      // Only apply if it changes the score by more than 1 point (avoid noise)
      if (Math.abs(weightedOverall - report.scores.overall) > 1) {
        report.scores.overall = Math.max(0, Math.min(100, weightedOverall));
        // Update overall grade
        report.grades.overall = gradeFromScore(report.scores.overall);
      }
    }

    // ── Merge top provider findings into recommendations ───────────────
    // Previously recommendations were built before runProviders() ran, so
    // DNS, TLS, axe-core, Observatory, and content-SEO findings never made
    // it into report.recommendations. Merge non-Pass provider signals here.
    if (report.recommendations && deduped.length > 0) {
      const existingTitles = new Set(report.recommendations.map((r) => r.title.toLowerCase()));
      const providerRecs = deduped
        .filter((s) => s.severity !== 'Pass' && !existingTitles.has(s.title.toLowerCase()))
        .sort((a, b) => (b.priorityScore ?? 0) - (a.priorityScore ?? 0))
        .slice(0, 6)
        .map((s, idx) => ({
          priority: Math.max(1, Math.round(10 - (s.priorityScore ?? 5))) + idx * 0.01,
          title: s.title,
          description: s.description,
          estimatedImpact: s.impact,
          effort: (s.effortScore <= 3 ? 'Low' : s.effortScore <= 6 ? 'Medium' : 'High') as 'Low' | 'Medium' | 'High',
          ...(s.sourceUrl ? { sourceUrl: s.sourceUrl } : {}),
          ...(s.sourceLabel ? { sourceLabel: s.sourceLabel } : {}),
        }));
      report.recommendations = [...report.recommendations, ...providerRecs]
        .sort((a, b) => a.priority - b.priority)
        .map((rec, idx) => ({ ...rec, priority: idx + 1 }));
    }

    // ── Update metadata ────────────────────────────────────────────────
    const availableProviders = thirdPartyResults.filter((r) => r.available);
    report.metadata.signalsAnalyzed += deduped.length;
    report.metadata.dataPoints = [
      ...report.metadata.dataPoints,
      ...(availableProviders.length > 0
        ? [`${availableProviders.length} third-party sources verified (${availableProviders.map((r) => r.providerName).join(', ')})`]
        : []),
      ...(detectedTech.length > 0
        ? [`Stack detected: ${detectedTech.slice(0, 3).map((t) => t.name).join(', ')}`]
        : []),
      ...(lh?.strategy === 'mobile' ? ['Mobile-weighted overall score (×1.6 for mobile performance)'] : []),
    ];

    // ── Attach third-party results to report ───────────────────────────
    (report as AuditReport & { thirdPartyResults?: ThirdPartyResult[] }).thirdPartyResults = thirdPartyResults;

    // ── AI per-issue explanations ──────────────────────────────────────
    // Run after all provider signals are merged so the AI sees the full
    // signal list including axe-core and Observatory findings.
    //
    // The new contract (v8.0): explanations are constrained-schema JSON
    // (whatChanged / whyItMatters / citation) — code fixes come from the
    // verified fix library, not the model. We attach BOTH the AI prose
    // and the matched library fix to each signal.
    try {
      const explanations = await generateAiExplanations(report.signals, probe, detectedTech);
      let modelLabel = '';
      let explainedCount = 0;
      let verifiedFixCount = 0;
      report.signals = report.signals.map((sig) => {
        const explanation = explanations.get(sig.id);
        const fix = buildVerifiedFix(sig, probe, detectedTech);
        if (fix) verifiedFixCount += 1;
        if (!explanation && !fix) return sig;
        if (explanation && !modelLabel) modelLabel = explanation.modelUsed;
        if (explanation) explainedCount += 1;
        return {
          ...sig,
          ...(explanation
            ? {
                aiExplanation: explanation.prose,
                aiExplanationModel: explanation.modelUsed,
                aiExplanationStructured: explanation.structured,
              }
            : {}),
          ...(fix ? { verifiedFix: fix } : {}),
        } as AuditSignal & {
          aiExplanation?: string;
          aiExplanationModel?: string;
          aiExplanationStructured?: ConstrainedExplanation;
          verifiedFix?: VerifiedFix;
        };
      });
      if (explainedCount > 0) {
        report.metadata.dataPoints.push(
          `AI explanations generated for ${explainedCount} issues (${modelLabel || 'AI'}, constrained schema)`,
        );
      }
      if (verifiedFixCount > 0) {
        report.metadata.dataPoints.push(
          `Verified fix library matched ${verifiedFixCount} of ${report.signals.length} signals`,
        );
      }
    } catch {
      // Non-fatal — explanations are enhancement only
    }

    // ── Update engine version ──────────────────────────────────────────
    report.metadata.engineVersion = '10.0';
    // The persisted revision: what produced this report, written into the
    // report itself so a later reader can classify it without a date guess.
    report.metadata.measurementRevision = REVISION_MARKERS.post;

    return report;
  } finally {
    clearTimeout(outerTimer);
  }
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function calcPriorityScore(impactScore: number, effortScore: number): number {
  const i = Number.isFinite(impactScore) ? Math.max(0, Math.min(10, impactScore)) : 0;
  const e = Number.isFinite(effortScore) ? Math.max(0, Math.min(10, effortScore)) : 5;
  return Math.round(((i * 3) + ((10 - e) * 2)) / 5 * 10) / 10;
}

function isQuickWin(fixTime: string): boolean {
  if (!fixTime) return false;
  // "5 min", "< 5 min", "2-5 min", "5-10 min" → only ≤5 min counts
  const m = fixTime.match(/(\d+)/);
  if (!m || !m[1]) return false;
  const mins = parseInt(m[1], 10);
  return mins <= 5;
}

function gradeFromScore(score: number): 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 90) return 'A';
  if (score >= 75) return 'B';
  if (score >= 60) return 'C';
  if (score >= 45) return 'D';
  return 'F';
}

/**
 * Merge Wappalyzer and in-house tech-detector results.
 * Wappalyzer takes precedence on name collisions (larger database, better
 * version extraction). In-house detector fills in anything Wappalyzer missed.
 */
function mergeTechDetections(
  wappalyzer: DetectedTech[],
  inHouse: DetectedTech[],
): DetectedTech[] {
  const byName = new Map<string, DetectedTech>();

  // Wappalyzer first — it wins on collisions
  for (const tech of wappalyzer) {
    byName.set(tech.name.toLowerCase(), tech);
  }

  // In-house detector fills gaps
  for (const tech of inHouse) {
    const key = tech.name.toLowerCase();
    if (!byName.has(key)) {
      byName.set(key, tech);
    }
  }

  return Array.from(byName.values());
}
