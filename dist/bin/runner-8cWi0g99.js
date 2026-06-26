import { aZ as fetchLighthouse, a_ as probeUrl, a$ as fetchLighthouseWithRetry, b0 as evaluatePreScanGate, b1 as generateAuditReport, b2 as generateAuditId, b3 as saveAudit } from "../server.bundle.mjs";
import { runProviders } from "./orchestrator-DXW3SKlt.js";
import "tty";
import "util";
import "path";
import "buffer";
import "string_decoder";
import "node:zlib";
import "node:events";
import "url";
import "node:path";
import "node:fs";
import "node:http";
import "crypto";
import "fs";
import "node:querystring";
import "node:buffer";
import "node:net";
import "stream";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "node:fs/promises";
import "node:os";
import "os";
import "http";
import "https";
import "assert";
import "http2";
import "module";
import "node:tls";
async function runSinglePageAudit(url) {
  const result = await runSinglePageAuditWithProbe(url);
  return result.report;
}
async function runSinglePageAuditWithProbe(url, sessionContext) {
  const startTime = Date.now();
  const mobileDelayedRun = new Promise(
    (resolve) => setTimeout(
      () => fetchLighthouse(url, "mobile", void 0).catch(() => null).then(resolve),
      3e3
    )
  );
  const [probe, lh, lhMobile] = await Promise.all([
    probeUrl(url),
    fetchLighthouseWithRetry(url, void 0).catch(() => null),
    mobileDelayedRun
  ]);
  const host = (() => {
    try {
      return new URL(url).hostname;
    } catch {
      return url;
    }
  })();
  const gate = evaluatePreScanGate({
    originalHost: host,
    finalUrl: probe.finalUrl,
    statusCode: probe.statusCode,
    failureReason: probe.failureReason,
    pageTitle: probe.pageTitle,
    html: probe.rawHtml ?? "",
    contentLength: probe.contentLength
  });
  if (!gate.go) {
    throw new Error(gate.message);
  }
  const processingTimeMs = Date.now() - startTime;
  const extendedProbe = {
    reachable: probe.reachable,
    responseTimeMs: probe.responseTimeMs,
    statusCode: probe.statusCode,
    pageTitle: probe.pageTitle,
    metaDescription: probe.metaDescription,
    hasHttps: probe.hasHttps,
    redirected: probe.redirected,
    finalUrl: probe.finalUrl,
    h1Count: probe.h1Count,
    imageCount: probe.imageCount,
    contentLength: probe.contentLength,
    hasCanonical: probe.hasCanonical,
    hasOgTags: probe.hasOgTags,
    hasSchema: probe.hasSchema,
    hasViewportMeta: probe.hasViewportMeta,
    robotsNoindex: probe.robotsNoindex,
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
    ...probe.topInternalPaths !== void 0 ? { topInternalPaths: probe.topInternalPaths } : {},
    sitemapXml: probe.sitemapXml ?? null,
    hasAltTextOnAllImages: probe.hasAltTextOnAllImages,
    imagesWithoutAlt: probe.imagesWithoutAlt,
    ...probe.wwwFallbackUsed !== void 0 ? { wwwFallbackUsed: probe.wwwFallbackUsed } : {},
    ...probe.httpFallbackUsed !== void 0 ? { httpFallbackUsed: probe.httpFallbackUsed } : {},
    ...probe.serverSignature !== void 0 ? { serverSignature: probe.serverSignature } : {},
    ...probe.poweredBy !== void 0 ? { poweredBy: probe.poweredBy } : {},
    ...probe.contentEncoding !== void 0 ? { contentEncoding: probe.contentEncoding } : {},
    ...probe.isCompressed !== void 0 ? { isCompressed: probe.isCompressed } : {},
    ...probe.cacheControl !== void 0 ? { cacheControl: probe.cacheControl } : {},
    ...probe.hasCacheValidator !== void 0 ? { hasCacheValidator: probe.hasCacheValidator } : {},
    ...probe.htmlBytes !== void 0 ? { htmlBytes: probe.htmlBytes } : {},
    ...probe.htmlLang !== void 0 ? { htmlLang: probe.htmlLang } : {},
    ...probe.hasThemeColor !== void 0 ? { hasThemeColor: probe.hasThemeColor } : {},
    ...probe.hasManifest !== void 0 ? { hasManifest: probe.hasManifest } : {},
    ...probe.hasFavicon !== void 0 ? { hasFavicon: probe.hasFavicon } : {},
    ...probe.resourceHintCount !== void 0 ? { resourceHintCount: probe.resourceHintCount } : {},
    ...probe.preloadHintCount !== void 0 ? { preloadHintCount: probe.preloadHintCount } : {},
    ...probe.renderBlockingStylesheets !== void 0 ? { renderBlockingStylesheets: probe.renderBlockingStylesheets } : {},
    ...probe.blockingScriptsInHead !== void 0 ? { blockingScriptsInHead: probe.blockingScriptsInHead } : {},
    ...probe.inlineScriptCount !== void 0 ? { inlineScriptCount: probe.inlineScriptCount } : {},
    ...probe.inlineScriptBytes !== void 0 ? { inlineScriptBytes: probe.inlineScriptBytes } : {},
    ...probe.externalStylesheetCount !== void 0 ? { externalStylesheetCount: probe.externalStylesheetCount } : {},
    ...probe.externalScriptCount !== void 0 ? { externalScriptCount: probe.externalScriptCount } : {},
    ...probe.imageFormats !== void 0 ? { imageFormats: probe.imageFormats } : {},
    // Engine v9 fields
    ...probe.hasMixedContent !== void 0 ? { hasMixedContent: probe.hasMixedContent } : {},
    ...probe.mixedContentCount !== void 0 ? { mixedContentCount: probe.mixedContentCount } : {},
    ...probe.thirdPartyScriptCount !== void 0 ? { thirdPartyScriptCount: probe.thirdPartyScriptCount } : {},
    ...probe.hasCdn !== void 0 ? { hasCdn: probe.hasCdn } : {},
    ...probe.cdnProvider !== void 0 ? { cdnProvider: probe.cdnProvider } : {},
    ...probe.imagesWithoutLazyLoad !== void 0 ? { imagesWithoutLazyLoad: probe.imagesWithoutLazyLoad } : {},
    ...probe.hasLazyLoadedImages !== void 0 ? { hasLazyLoadedImages: probe.hasLazyLoadedImages } : {},
    ...probe.modernImageRatio !== void 0 ? { modernImageRatio: probe.modernImageRatio } : {},
    ...probe.hasModernImageFormats !== void 0 ? { hasModernImageFormats: probe.hasModernImageFormats } : {},
    ...probe.hasInsecureCookies !== void 0 ? { hasInsecureCookies: probe.hasInsecureCookies } : {},
    ...probe.cookieMissingSecure !== void 0 ? { cookieMissingSecure: probe.cookieMissingSecure } : {},
    ...probe.cookieMissingHttpOnly !== void 0 ? { cookieMissingHttpOnly: probe.cookieMissingHttpOnly } : {},
    ...probe.cookieMissingSameSite !== void 0 ? { cookieMissingSameSite: probe.cookieMissingSameSite } : {},
    ...probe.serverVersionDisclosed !== void 0 ? { serverVersionDisclosed: probe.serverVersionDisclosed } : {},
    ...probe.hasContactInfo !== void 0 ? { hasContactInfo: probe.hasContactInfo } : {},
    ...probe.hasPrivacyPolicy !== void 0 ? { hasPrivacyPolicy: probe.hasPrivacyPolicy } : {},
    ...probe.hasFontDisplayIssue !== void 0 ? { hasFontDisplayIssue: probe.hasFontDisplayIssue } : {},
    ...probe.hasPrintStylesheet !== void 0 ? { hasPrintStylesheet: probe.hasPrintStylesheet } : {},
    ...probe.hasLangAttribute !== void 0 ? { hasLangAttribute: probe.hasLangAttribute } : {},
    ...probe.hasExposedFiles !== void 0 ? { hasExposedFiles: probe.hasExposedFiles } : {},
    ...probe.exposedFiles !== void 0 ? { exposedFiles: probe.exposedFiles } : {},
    ...probe.hasBrokenLinks !== void 0 ? { hasBrokenLinks: probe.hasBrokenLinks } : {},
    ...probe.brokenLinkCount !== void 0 ? { brokenLinkCount: probe.brokenLinkCount } : {},
    ...probe.brokenLinks !== void 0 ? { brokenLinks: probe.brokenLinks } : {},
    ...probe.hasRedirectChains !== void 0 ? { hasRedirectChains: probe.hasRedirectChains } : {},
    ...probe.redirectedLinkCount !== void 0 ? { redirectedLinkCount: probe.redirectedLinkCount } : {},
    // Engine 7.0: pass raw HTML and headers to providers (axe-core, tech detector)
    ...probe.rawHtml !== void 0 ? { rawHtml: probe.rawHtml } : {},
    ...probe.responseHeaders !== void 0 ? { responseHeaders: probe.responseHeaders } : {},
    // Engine v8.2: mobile Lighthouse run
    ...lhMobile ? {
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
        clsScore: lhMobile.clsScore
      }
    } : {},
    ...lh ? {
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
        ...lh.lcpElement ? { lcpElement: lh.lcpElement } : {},
        ...lh.clsElements ? { clsElements: lh.clsElements } : {},
        ...lh.thirdParties ? { thirdParties: lh.thirdParties } : {},
        ...lh.opportunities !== void 0 ? { opportunities: lh.opportunities } : {}
      }
    } : {}
  };
  const report = generateAuditReport(url, processingTimeMs, extendedProbe);
  try {
    await runProviders(url, extendedProbe, report);
  } catch {
  }
  {
    const headers = [
      { key: "hasStrictTransportSecurity", label: "Strict-Transport-Security" },
      { key: "hasContentSecurityPolicy", label: "Content-Security-Policy" },
      { key: "hasXFrameOptions", label: "X-Frame-Options" },
      { key: "hasXContentTypeOptions", label: "X-Content-Type-Options" },
      { key: "hasReferrerPolicy", label: "Referrer-Policy" },
      { key: "hasPermissionsPolicy", label: "Permissions-Policy" },
      { key: "hasCrossOriginOpenerPolicy", label: "Cross-Origin-Opener-Policy" }
    ];
    const detected = [];
    const missing = [];
    for (const h of headers) {
      const present = probe[h.key] === true;
      if (present) detected.push(h.label);
      else missing.push(h.label);
    }
    const score = Math.round(detected.length / headers.length * 100);
    const grade = score >= 90 ? "A" : score >= 75 ? "B" : score >= 55 ? "C" : score >= 30 ? "D" : "F";
    report.securityGrade = { grade, score, detected, missing };
  }
  try {
    const { createHash } = await import("node:crypto");
    const payload = JSON.stringify({
      url,
      scannedAt: report.scannedAt,
      scores: report.scores,
      signalCount: report.signals.length
    });
    report.auditFingerprint = createHash("sha256").update(payload).digest("hex").slice(0, 16);
  } catch {
  }
  try {
    const auditId = generateAuditId();
    report.auditId = auditId;
    void saveAudit({
      id: auditId,
      url,
      userId: (sessionContext == null ? void 0 : sessionContext.userId) ?? null,
      report,
      rawPsiResponse: (lh == null ? void 0 : lh.rawPsiResponse) ?? null,
      overallScore: report.scores.overall,
      scannedAt: report.scannedAt ?? (/* @__PURE__ */ new Date()).toISOString(),
      isPaid: (sessionContext == null ? void 0 : sessionContext.isPaid) === true
    }).catch(() => {
    });
  } catch {
  }
  return {
    report,
    topInternalPaths: probe.topInternalPaths,
    sitemapXml: probe.sitemapXml ?? null
  };
}
export {
  runSinglePageAudit,
  runSinglePageAuditWithProbe
};
