/**
 * runner.ts — Shared single-page audit runner.
 *
 * Exports runSinglePageAudit(url) → AuditReport.
 *
 * Used by:
 *   - POST /api/audit (single-page handler, via runAuditJob)
 *   - POST /api/site-audit (multi-page handler, calls this per discovered page)
 *
 * This module exists to avoid duplicating the probe + Lighthouse + engine
 * pipeline. The original POST.ts handler is NOT refactored — it continues
 * to work as before. This module re-exports the same logic in a callable
 * form that doesn't require an AuditJob context.
 *
 * HONESTY CONTRACT:
 *   - If Lighthouse is unavailable (PSI rate-limited, key exhausted, site
 *     blocks Google), we still return a structural-only report rather than
 *     throwing. The caller (site-audit runner) decides whether to count it.
 *   - Pre-scan gate failures throw — the caller logs them as page errors.
 */

import { generateAuditReport } from '../../../lib/ai-engine.js';
import type { RealProbeData } from '../../../lib/ai-engine.js';
import type { AuditReport } from '../../../lib/ai-engine.js';
import { evaluatePreScanGate } from '../../../lib/pre-scan-gate.js';
import { generateAuditId, saveAudit } from '../../audit-store.js';
import { probeUrl } from './POST.js';
import { fetchLighthouseWithRetry } from './lighthouse-retry.js';
import { fetchLighthouse } from '../../../lib/pagespeed.js';
import { runProviders } from '../../../lib/providers/orchestrator.js';

/**
 * Run a full single-page audit and return the AuditReport.
 *
 * Throws on:
 *   - Pre-scan gate rejection (parked, unreachable, for-sale, etc.)
 *   - Probe failure (network error)
 *
 * Returns a structural-only report (lighthouseAvailable=false) when PSI
 * is unavailable — does NOT throw in that case.
 */
export async function runSinglePageAudit(url: string): Promise<AuditReport> {
  const result = await runSinglePageAuditWithProbe(url);
  return result.report;
}

/**
 * Same as runSinglePageAudit but also returns the raw probe data so
 * callers (e.g. the multi-page site-audit runner) can use the homepage's
 * internal-link map and sitemap.xml for page discovery.
 */
export async function runSinglePageAuditWithProbe(url: string, sessionContext?: { userId?: string | null; isPaid?: boolean }): Promise<{
  report: AuditReport;
  topInternalPaths: Array<{ path: string; count: number }> | undefined;
  sitemapXml: string | null;
}> {
  const startTime = Date.now();

  // ── Probe + Lighthouse in parallel ────────────────────────────────────────
  // Desktop: 5-run median — used for all category scores
  // Mobile: 5-run median — staggered 3s to reduce simultaneous key pressure (engine v8.2)
  const mobileDelayedRun = new Promise<Awaited<ReturnType<typeof fetchLighthouse>> | null>(
    resolve => setTimeout(
      () => fetchLighthouse(url, 'mobile', undefined).catch(() => null).then(resolve),
      3_000,
    )
  );

  const [probe, lh, lhMobile] = await Promise.all([
    probeUrl(url),
    fetchLighthouseWithRetry(url, undefined).catch(() => null),
    mobileDelayedRun,
  ]);

  // ── Pre-scan gate ──────────────────────────────────────────────────────────
  const host = (() => { try { return new URL(url).hostname; } catch { return url; } })();
  const gate = evaluatePreScanGate({
    originalHost: host,
    finalUrl: probe.finalUrl,
    statusCode: probe.statusCode,
    failureReason: probe.failureReason,
    pageTitle: probe.pageTitle,
    html: probe.rawHtml ?? '',
    contentLength: probe.contentLength,
  });

  if (!gate.go) {
    throw new Error(gate.message);
  }

  const processingTimeMs = Date.now() - startTime;

  // ── Engine v8.3: JS-rendered override ────────────────────────────────────
  const rm = lh?.renderedMeta;
  const jsRendered = probe.jsRendered ?? false;
  const useRendered = jsRendered && rm != null;

  // ── Build extended probe for engine ───────────────────────────────────────
  const extendedProbe: RealProbeData & { rawHtml?: string; responseHeaders?: Record<string, string> } = {
    reachable: probe.reachable,
    responseTimeMs: probe.responseTimeMs,
    statusCode: probe.statusCode,
    pageTitle: useRendered && rm?.pageTitle !== undefined ? rm.pageTitle : probe.pageTitle,
    metaDescription: useRendered && rm?.metaDescription !== undefined ? rm.metaDescription : probe.metaDescription,
    hasHttps: probe.hasHttps,
    redirected: probe.redirected,
    finalUrl: probe.finalUrl,
    h1Count: probe.h1Count,
    imageCount: probe.imageCount,
    contentLength: probe.contentLength,
    hasCanonical: useRendered && rm?.hasCanonical !== undefined ? rm.hasCanonical : probe.hasCanonical,
    hasOgTags: useRendered && rm?.hasOgTags !== undefined ? rm.hasOgTags : probe.hasOgTags,
    hasSchema: useRendered && rm?.hasSchema !== undefined ? rm.hasSchema : probe.hasSchema,
    hasViewportMeta: useRendered && rm?.hasViewportMeta !== undefined ? rm.hasViewportMeta : probe.hasViewportMeta,
    robotsNoindex: useRendered && rm?.robotsNoindex !== undefined ? rm.robotsNoindex : probe.robotsNoindex,
    blockedByRobots: probe.blockedByRobots,
    hasRobotsTxt: probe.hasRobotsTxt,
    robotsDisallowsAll: probe.robotsDisallowsAll,
    robotsDisallowsCrawlers: probe.robotsDisallowsCrawlers,
    hasSitemap: probe.hasSitemap,
    sitemapFoundViaRobots: probe.sitemapFoundViaRobots,
    sitemapUrlCount: probe.sitemapUrlCount,
    hasXFrameOptions: probe.hasXFrameOptions,
    hasContentSecurityPolicy: probe.hasContentSecurityPolicy,
    hasStrictTransportSecurity: probe.hasStrictTransportSecurity,
    hasReferrerPolicy: probe.hasReferrerPolicy,
    hasPermissionsPolicy: probe.hasPermissionsPolicy,
    hasXContentTypeOptions: probe.hasXContentTypeOptions,
    hasCrossOriginOpenerPolicy: probe.hasCrossOriginOpenerPolicy,
    redirectChainLength: probe.redirectChainLength,
    internalLinkCount: probe.internalLinkCount,
    externalLinkCount: probe.externalLinkCount,
    ...(probe.topInternalPaths !== undefined ? { topInternalPaths: probe.topInternalPaths } : {}),
    sitemapXml: probe.sitemapXml ?? null,
    hasAltTextOnAllImages: useRendered && rm?.hasImagesWithoutAlt !== undefined
      ? !rm.hasImagesWithoutAlt
      : probe.hasAltTextOnAllImages,
    imagesWithoutAlt: probe.imagesWithoutAlt,
    jsRendered,
    ...(useRendered ? { renderedMeta: rm } : {}),
    ...(probe.wwwFallbackUsed !== undefined ? { wwwFallbackUsed: probe.wwwFallbackUsed } : {}),
    ...(probe.httpFallbackUsed !== undefined ? { httpFallbackUsed: probe.httpFallbackUsed } : {}),
    ...(probe.serverSignature !== undefined ? { serverSignature: probe.serverSignature } : {}),
    ...(probe.poweredBy !== undefined ? { poweredBy: probe.poweredBy } : {}),
    ...(probe.contentEncoding !== undefined ? { contentEncoding: probe.contentEncoding } : {}),
    ...(probe.isCompressed !== undefined ? { isCompressed: probe.isCompressed } : {}),
    ...(probe.cacheControl !== undefined ? { cacheControl: probe.cacheControl } : {}),
    ...(probe.hasCacheValidator !== undefined ? { hasCacheValidator: probe.hasCacheValidator } : {}),
    ...(probe.htmlBytes !== undefined ? { htmlBytes: probe.htmlBytes } : {}),
    ...(probe.htmlLang !== undefined ? { htmlLang: probe.htmlLang } : {}),
    ...(probe.hasThemeColor !== undefined ? { hasThemeColor: probe.hasThemeColor } : {}),
    ...(probe.hasManifest !== undefined ? { hasManifest: probe.hasManifest } : {}),
    ...(probe.hasFavicon !== undefined ? { hasFavicon: probe.hasFavicon } : {}),
    ...(probe.resourceHintCount !== undefined ? { resourceHintCount: probe.resourceHintCount } : {}),
    ...(probe.preloadHintCount !== undefined ? { preloadHintCount: probe.preloadHintCount } : {}),
    ...(probe.renderBlockingStylesheets !== undefined ? { renderBlockingStylesheets: probe.renderBlockingStylesheets } : {}),
    ...(probe.blockingScriptsInHead !== undefined ? { blockingScriptsInHead: probe.blockingScriptsInHead } : {}),
    ...(probe.inlineScriptCount !== undefined ? { inlineScriptCount: probe.inlineScriptCount } : {}),
    ...(probe.inlineScriptBytes !== undefined ? { inlineScriptBytes: probe.inlineScriptBytes } : {}),
    ...(probe.externalStylesheetCount !== undefined ? { externalStylesheetCount: probe.externalStylesheetCount } : {}),
    ...(probe.externalScriptCount !== undefined ? { externalScriptCount: probe.externalScriptCount } : {}),
    ...(probe.imageFormats !== undefined ? { imageFormats: probe.imageFormats } : {}),
    // Engine v9 fields
    ...(probe.hasMixedContent !== undefined ? { hasMixedContent: probe.hasMixedContent } : {}),
    ...(probe.mixedContentCount !== undefined ? { mixedContentCount: probe.mixedContentCount } : {}),
    ...(probe.thirdPartyScriptCount !== undefined ? { thirdPartyScriptCount: probe.thirdPartyScriptCount } : {}),
    ...(probe.hasCdn !== undefined ? { hasCdn: probe.hasCdn } : {}),
    ...(probe.cdnProvider !== undefined ? { cdnProvider: probe.cdnProvider } : {}),
    ...(probe.imagesWithoutLazyLoad !== undefined ? { imagesWithoutLazyLoad: probe.imagesWithoutLazyLoad } : {}),
    ...(probe.hasLazyLoadedImages !== undefined ? { hasLazyLoadedImages: probe.hasLazyLoadedImages } : {}),
    ...(probe.modernImageRatio !== undefined ? { modernImageRatio: probe.modernImageRatio } : {}),
    ...(probe.hasModernImageFormats !== undefined ? { hasModernImageFormats: probe.hasModernImageFormats } : {}),
    ...(probe.hasInsecureCookies !== undefined ? { hasInsecureCookies: probe.hasInsecureCookies } : {}),
    ...(probe.cookieMissingSecure !== undefined ? { cookieMissingSecure: probe.cookieMissingSecure } : {}),
    ...(probe.cookieMissingHttpOnly !== undefined ? { cookieMissingHttpOnly: probe.cookieMissingHttpOnly } : {}),
    ...(probe.cookieMissingSameSite !== undefined ? { cookieMissingSameSite: probe.cookieMissingSameSite } : {}),
    ...(probe.serverVersionDisclosed !== undefined ? { serverVersionDisclosed: probe.serverVersionDisclosed } : {}),
    ...(probe.hasContactInfo !== undefined ? { hasContactInfo: probe.hasContactInfo } : {}),
    ...(probe.hasPrivacyPolicy !== undefined ? { hasPrivacyPolicy: probe.hasPrivacyPolicy } : {}),
    ...(probe.hasFontDisplayIssue !== undefined ? { hasFontDisplayIssue: probe.hasFontDisplayIssue } : {}),
    ...(probe.hasPrintStylesheet !== undefined ? { hasPrintStylesheet: probe.hasPrintStylesheet } : {}),
    ...(probe.hasLangAttribute !== undefined ? { hasLangAttribute: probe.hasLangAttribute } : {}),
    ...(probe.hasExposedFiles !== undefined ? { hasExposedFiles: probe.hasExposedFiles } : {}),
    ...(probe.exposedFiles !== undefined ? { exposedFiles: probe.exposedFiles } : {}),
    ...(probe.hasBrokenLinks !== undefined ? { hasBrokenLinks: probe.hasBrokenLinks } : {}),
    ...(probe.brokenLinkCount !== undefined ? { brokenLinkCount: probe.brokenLinkCount } : {}),
    ...(probe.brokenLinks !== undefined ? { brokenLinks: probe.brokenLinks } : {}),
    ...(probe.hasRedirectChains !== undefined ? { hasRedirectChains: probe.hasRedirectChains } : {}),
    ...(probe.redirectedLinkCount !== undefined ? { redirectedLinkCount: probe.redirectedLinkCount } : {}),
    // Engine 7.0: pass raw HTML and headers to providers (axe-core, tech detector)
    ...(probe.rawHtml !== undefined ? { rawHtml: probe.rawHtml } : {}),
    ...(probe.responseHeaders !== undefined ? { responseHeaders: probe.responseHeaders } : {}),
    // Engine v8.2: mobile Lighthouse run
    ...(lhMobile ? {
      lighthouseMobile: {
        performanceScore: lhMobile.performanceScore,
        runCount: lhMobile.runCount,
        allPerformanceScores: lhMobile.allPerformanceScores,
        scoreMedian: lhMobile.scoreMedian,
        scoreMin: lhMobile.scoreMin,
        scoreMax: lhMobile.scoreMax,
        scoreVariance: lhMobile.scoreVariance,
        highVariance: lhMobile.highVariance,
        lcpMs: lhMobile.lcpMs,
        fcpMs: lhMobile.fcpMs,
        tbtMs: lhMobile.tbtMs,
        clsScore: lhMobile.clsScore,
      },
    } : {}),
    ...(lh ? {
      lighthouse: {
        performanceScore: lh.performanceScore,
        accessibilityScore: lh.accessibilityScore,
        seoScore: lh.seoScore,
        bestPracticesScore: lh.bestPracticesScore,
        lcpMs: lh.lcpMs,
        fcpMs: lh.fcpMs,
        tbtMs: lh.tbtMs,
        clsScore: lh.clsScore,
        speedIndex: lh.speedIndex,
        strategy: lh.strategy,
        runCount: lh.runCount,
        allPerformanceScores: lh.allPerformanceScores,
        scoreMedian: lh.scoreMedian,
        scoreMin: lh.scoreMin,
        scoreMax: lh.scoreMax,
        scoreVariance: lh.scoreVariance,
        highVariance: lh.highVariance,
        crux: lh.crux,
        ...(lh.lcpElement ? { lcpElement: lh.lcpElement } : {}),
        ...(lh.clsElements ? { clsElements: lh.clsElements } : {}),
        ...(lh.thirdParties ? { thirdParties: lh.thirdParties } : {}),
        ...(lh.opportunities !== undefined ? { opportunities: lh.opportunities } : {}),
      },
    } : {}),
  };

  const report = generateAuditReport(url, processingTimeMs, extendedProbe);

  // ── Engine 7.0: Third-party providers + device weighting ──────────────────
  // Run all providers in parallel (Mozilla Observatory, W3C, SSL Labs,
  // Safe Browsing, Website Carbon, axe-core, tech detector, AI explanations).
  // runProviders() mutates the report in-place and returns it.
  // It never throws — provider failures are silently null.
  // We pass the full probe object (including rawHtml + responseHeaders) so
  // providers can access the HTML and headers without an extra HTTP request.
  try {
    await runProviders(url, extendedProbe, report);
  } catch {
    // Non-fatal — if the orchestrator itself throws (shouldn't happen),
    // we continue with the base report.
  }

  // ── Security grade ─────────────────────────────────────────────────────────
  {
    const headers: Array<{ key: string; label: string }> = [
      { key: 'hasStrictTransportSecurity', label: 'Strict-Transport-Security' },
      { key: 'hasContentSecurityPolicy',   label: 'Content-Security-Policy' },
      { key: 'hasXFrameOptions',           label: 'X-Frame-Options' },
      { key: 'hasXContentTypeOptions',     label: 'X-Content-Type-Options' },
      { key: 'hasReferrerPolicy',          label: 'Referrer-Policy' },
      { key: 'hasPermissionsPolicy',       label: 'Permissions-Policy' },
      { key: 'hasCrossOriginOpenerPolicy', label: 'Cross-Origin-Opener-Policy' },
    ];
    const detected: string[] = [];
    const missing: string[] = [];
    for (const h of headers) {
      const present = (probe as unknown as Record<string, boolean | undefined>)[h.key] === true;
      if (present) detected.push(h.label); else missing.push(h.label);
    }
    const score = Math.round((detected.length / headers.length) * 100);
    const grade: 'A'|'B'|'C'|'D'|'F' =
      score >= 90 ? 'A' : score >= 75 ? 'B' : score >= 55 ? 'C' : score >= 30 ? 'D' : 'F';
    report.securityGrade = { grade, score, detected, missing };
  }

  // ── Fingerprint ────────────────────────────────────────────────────────────
  try {
    const { createHash } = await import('node:crypto');
    const payload = JSON.stringify({
      url,
      scannedAt: report.scannedAt,
      scores: report.scores,
      signalCount: report.signals.length,
    });
    report.auditFingerprint = createHash('sha256').update(payload).digest('hex').slice(0, 16);
  } catch { /* non-fatal */ }

  // ── Persist ────────────────────────────────────────────────────────────────
  try {
    const auditId = generateAuditId();
    report.auditId = auditId;
    void saveAudit({
      id: auditId,
      url,
      userId: sessionContext?.userId ?? null,
      report,
      rawPsiResponse: lh?.rawPsiResponse ?? null,
      overallScore: report.scores.overall,
      scannedAt: report.scannedAt ?? new Date().toISOString(),
      isPaid: sessionContext?.isPaid === true,
    }).catch(() => { /* non-fatal */ });
  } catch { /* non-fatal */ }

  return {
    report,
    topInternalPaths: probe.topInternalPaths,
    sitemapXml: probe.sitemapXml ?? null,
  };
}
