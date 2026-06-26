import { bA as deriveEvidenceLabel } from "../server.bundle.mjs";
import fs, { readFileSync } from "fs";
import path from "path";
import require$$0 from "crypto";
import { createRequire } from "module";
import * as tls from "node:tls";
import "tty";
import "util";
import "buffer";
import "string_decoder";
import "node:zlib";
import "node:events";
import "url";
import "node:path";
import "node:fs";
import "node:http";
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
async function fetchWithProviderTimeout(input, init, timeoutMs, outerSignal) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error("provider-timeout")), timeoutMs);
  const onOuterAbort = () => ac.abort(outerSignal.reason);
  outerSignal.addEventListener("abort", onOuterAbort, { once: true });
  try {
    return await fetch(input, { ...init, signal: ac.signal });
  } finally {
    clearTimeout(timer);
    outerSignal.removeEventListener("abort", onOuterAbort);
  }
}
const OBSERVATORY_API = "https://observatory-api.mdn.mozilla.net/api/v2/scan";
const OBSERVATORY_PUBLIC = "https://developer.mozilla.org/en-US/observatory/analyze";
const OBSERVATORY_HOMEPAGE = "https://developer.mozilla.org/en-US/observatory";
const TEST_LABELS = {
  "content-security-policy": "Content-Security-Policy",
  "strict-transport-security": "Strict-Transport-Security (HSTS)",
  "x-content-type-options": "X-Content-Type-Options",
  "x-frame-options": "X-Frame-Options",
  "referrer-policy": "Referrer-Policy",
  "cross-origin-resource-policy": "Cross-Origin-Resource-Policy",
  "subresource-integrity": "Subresource Integrity (SRI)",
  cookies: "Cookies (Secure / HttpOnly / SameSite)",
  redirection: "HTTPS redirection"
};
function parseObservatory(raw) {
  if (typeof raw.grade !== "string") return null;
  if (typeof raw.score !== "number" || !Number.isFinite(raw.score)) return null;
  const tests = [];
  if (raw.tests && typeof raw.tests === "object") {
    for (const [id, entry] of Object.entries(raw.tests)) {
      if (!entry || typeof entry !== "object") continue;
      const e = entry;
      const pass = e.pass === true || e.result === "passed" || e.score_modifier === 0;
      const modifier = typeof e.score_modifier === "number" && Number.isFinite(e.score_modifier) ? e.score_modifier : 0;
      tests.push({
        id,
        label: TEST_LABELS[id] ?? id,
        pass,
        modifier
      });
    }
  }
  return {
    grade: raw.grade,
    score: raw.score,
    passed: typeof raw.tests_passed === "number" ? raw.tests_passed : 0,
    failed: typeof raw.tests_failed === "number" ? raw.tests_failed : 0,
    total: typeof raw.tests_quantity === "number" ? raw.tests_quantity : tests.length,
    tests
  };
}
function severityForFailure(modifier) {
  const m = Math.abs(modifier);
  if (m >= 20) return "Critical";
  if (m >= 10) return "Medium";
  return "Low";
}
const mozillaObservatoryProvider = {
  id: "mozilla-observatory",
  name: "Mozilla Observatory",
  defaultTimeoutMs: 12e3,
  async run(url, _probe, signal) {
    const start = Date.now();
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      return null;
    }
    const apiUrl = `${OBSERVATORY_API}?host=${encodeURIComponent(host)}`;
    let raw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        {
          method: "POST",
          headers: { "accept": "application/json" }
        },
        12e3,
        signal
      );
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || typeof json !== "object") return null;
      raw = json;
    } catch {
      return null;
    }
    const parsed = parseObservatory(raw);
    if (!parsed) return null;
    const signals = [];
    const citationUrl = `${OBSERVATORY_PUBLIC}?host=${encodeURIComponent(host)}`;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    for (const t of parsed.tests) {
      if (t.pass) continue;
      const sev = severityForFailure(t.modifier);
      const penalty = Math.min(12, Math.max(2, Math.round(Math.abs(t.modifier) / 3)));
      signals.push({
        id: `mozilla-observatory:${t.id}`,
        category: "security",
        title: `${t.label} not configured`,
        description: `Mozilla Observatory flagged "${t.label}" as failing.`,
        severity: sev,
        impact: "Reduces your security posture against header-based attacks (clickjacking, MIME sniffing, XSS).",
        detail: `Mozilla Observatory grade: ${parsed.grade} (score ${parsed.score}/135). This specific test failed and contributed ${t.modifier} to your score. Verify independently at ${citationUrl}.`,
        fixTime: "15-30 min",
        scoreDeduction: penalty,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Score reported directly by Mozilla Observatory. Reproducible at observatory.mozilla.org.",
        impactScore: sev === "Critical" ? 8 : sev === "Medium" ? 5 : 3,
        effortScore: 3,
        // most header fixes are low-effort web-server config
        priorityScore: 0,
        // orchestrator computes this consistently
        sourceUrl: citationUrl,
        sourceLabel: "Mozilla Observatory"
      });
    }
    const headlineSev = parsed.grade.startsWith("A") ? "Pass" : parsed.grade.startsWith("B") ? "Low" : parsed.grade.startsWith("C") ? "Medium" : "Critical";
    signals.push({
      id: "mozilla-observatory:grade",
      category: "security",
      title: `Mozilla Observatory: ${parsed.grade}`,
      description: `${parsed.passed}/${parsed.total} security-header tests passed.`,
      severity: headlineSev,
      impact: headlineSev === "Pass" ? "No action needed — your headers meet Mozilla's recommended baseline." : "Improving the failing headers below will lift this grade.",
      detail: `Score ${parsed.score}/135 from Mozilla Observatory. This is the same engine that powers MDN's web-security audits. Verify at ${citationUrl}.`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Direct API response from Mozilla Observatory v2.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: "Mozilla Observatory"
    });
    return {
      signals,
      facts: [
        { label: "Mozilla Observatory grade", value: parsed.grade, observedAt },
        { label: "Mozilla Observatory score", value: parsed.score, observedAt },
        { label: "Header tests passed", value: `${parsed.passed}/${parsed.total}`, observedAt }
      ],
      grade: {
        letter: parsed.grade,
        numeric: parsed.score,
        summary: `${parsed.passed}/${parsed.total} security-header tests passed`
      },
      raw,
      category: "security",
      source: {
        name: "Mozilla Observatory",
        homepage: OBSERVATORY_HOMEPAGE,
        citationUrl,
        licenseNote: "Free · No API key"
      },
      durationMs: Date.now() - start
    };
  }
};
const W3C_API = "https://validator.w3.org/nu/";
const MAX_SIGNALS = 12;
function parseW3C(raw) {
  if (!Array.isArray(raw.messages)) return null;
  const errors = raw.messages.filter(
    (m) => !!m && typeof m === "object" && m.type === "error"
  );
  const warnings = raw.messages.filter(
    (m) => !!m && typeof m === "object" && (m.type === "info" && m.subType === "warning")
  );
  const topErrors = errors.slice(0, MAX_SIGNALS).map((m) => {
    const message = typeof m.message === "string" ? m.message : "HTML validation error";
    const extract = typeof m.extract === "string" ? m.extract : "";
    const line = typeof m.lastLine === "number" ? m.lastLine : typeof m.firstLine === "number" ? m.firstLine : null;
    return {
      message,
      extract,
      line,
      isDuplicateId: /duplicate id/i.test(message)
    };
  });
  return {
    errorCount: errors.length,
    warningCount: warnings.length,
    topErrors
  };
}
const w3cValidatorProvider = {
  id: "w3c-validator",
  name: "W3C Nu HTML Checker",
  defaultTimeoutMs: 15e3,
  async run(url, _probe, signal) {
    const start = Date.now();
    const apiUrl = `${W3C_API}?doc=${encodeURIComponent(url)}&out=json`;
    const citationUrl = `${W3C_API}?doc=${encodeURIComponent(url)}`;
    let raw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        {
          method: "GET",
          headers: {
            // The Nu checker is courteous about UAs — identify ourselves so they can rate-limit if needed.
            "user-agent": "ScanoraAI-Audit-Bot/7.0 (+https://scanoraai.com/methodology)",
            accept: "application/json"
          }
        },
        15e3,
        signal
      );
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || typeof json !== "object") return null;
      raw = json;
    } catch {
      return null;
    }
    const parsed = parseW3C(raw);
    if (!parsed) return null;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    for (const err of parsed.topErrors) {
      const sev = err.isDuplicateId ? "Critical" : "Medium";
      const penalty = err.isDuplicateId ? 6 : 3;
      signals.push({
        id: `w3c:${err.line ?? "noline"}:${err.message.slice(0, 40).replace(/\W+/g, "_")}`,
        // We attach W3C errors to 'seo' since invalid HTML directly affects how
        // crawlers parse the page. design and ux secondary; security irrelevant.
        category: "seo",
        title: err.isDuplicateId ? "Duplicate id attribute" : "HTML validation error",
        description: err.message,
        severity: sev,
        impact: err.isDuplicateId ? "Duplicate IDs break form-label associations, ARIA references, and in-page anchor links. Crawlers and screen readers misattribute content." : "Invalid HTML can cause rendering inconsistencies across browsers and crawlers.",
        detail: (err.line ? `Line ${err.line}. ` : "") + (err.extract ? `Code: ${err.extract.slice(0, 160)}` : "") + ` Verify independently at ${citationUrl}.`,
        fixTime: "5-15 min",
        scoreDeduction: penalty,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Reported directly by the W3C Nu HTML Checker — the canonical HTML5 validator.",
        impactScore: err.isDuplicateId ? 7 : 4,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "W3C Validator"
      });
    }
    const headlineSev = parsed.errorCount === 0 ? "Pass" : parsed.errorCount <= 3 ? "Low" : parsed.errorCount <= 10 ? "Medium" : "Critical";
    signals.push({
      id: "w3c:summary",
      category: "seo",
      title: parsed.errorCount === 0 ? "HTML passes W3C validation" : `${parsed.errorCount} HTML validation errors`,
      description: parsed.errorCount === 0 ? `Your page passes the W3C Nu HTML Checker with ${parsed.warningCount} warning${parsed.warningCount === 1 ? "" : "s"}.` : `The W3C Nu HTML Checker reports ${parsed.errorCount} error${parsed.errorCount === 1 ? "" : "s"} and ${parsed.warningCount} warning${parsed.warningCount === 1 ? "" : "s"}.`,
      severity: headlineSev,
      impact: parsed.errorCount === 0 ? "Search engines and assistive tech parse your HTML reliably." : "Crawlers and screen readers may misinterpret malformed markup.",
      detail: `Verify at ${citationUrl}`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Aggregated count from the W3C Nu HTML Checker JSON response.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: "W3C Validator"
    });
    return {
      signals,
      facts: [
        { label: "HTML validation errors", value: parsed.errorCount, observedAt },
        { label: "HTML validation warnings", value: parsed.warningCount, observedAt }
      ],
      grade: {
        letter: parsed.errorCount === 0 ? "PASS" : "FAIL",
        numeric: Math.max(0, 100 - parsed.errorCount * 5 - parsed.warningCount),
        summary: parsed.errorCount === 0 ? `Passes W3C validation (${parsed.warningCount} warning${parsed.warningCount === 1 ? "" : "s"})` : `${parsed.errorCount} error${parsed.errorCount === 1 ? "" : "s"}, ${parsed.warningCount} warning${parsed.warningCount === 1 ? "" : "s"}`
      },
      raw,
      category: "html",
      source: {
        name: "W3C Nu HTML Checker",
        homepage: "https://validator.w3.org/nu/about.html",
        citationUrl,
        licenseNote: "Free · No API key · W3C / WHATWG canonical"
      },
      durationMs: Date.now() - start
    };
  }
};
const SSL_LABS_API = "https://api.ssllabs.com/api/v3/analyze";
const SSL_LABS_PUBLIC = "https://www.ssllabs.com/ssltest/analyze.html";
function gradeRank(g) {
  if (!g) return -1;
  const order = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D+", "D", "D-", "E", "F", "M", "T"];
  const idx = order.indexOf(g);
  return idx === -1 ? -1 : order.length - idx;
}
function parseSsl(raw) {
  var _a, _b, _c, _d, _e, _f;
  const status = typeof raw.status === "string" ? raw.status : "unknown";
  const testTimeMs = typeof raw.testTime === "number" && Number.isFinite(raw.testTime) ? raw.testTime : null;
  if (status !== "READY") {
    return {
      status,
      bestGrade: null,
      worstGrade: null,
      daysToExpiry: null,
      hasDeprecatedTls: false,
      deprecatedTlsVersions: [],
      hasHstsPreload: false,
      vulnerabilities: { heartbleed: false, poodle: false },
      endpointCount: 0,
      testTimeMs
    };
  }
  if (!Array.isArray(raw.endpoints) || raw.endpoints.length === 0) return null;
  const endpoints = raw.endpoints;
  let bestGrade = null;
  let worstGrade = null;
  let minDaysToExpiry = null;
  const deprecatedSet = /* @__PURE__ */ new Set();
  let hasHstsPreload = false;
  let heartbleed = false;
  let poodle = false;
  for (const ep of endpoints) {
    const g = typeof ep.grade === "string" ? ep.grade : null;
    if (g) {
      if (bestGrade === null || gradeRank(g) > gradeRank(bestGrade)) bestGrade = g;
      if (worstGrade === null || gradeRank(g) < gradeRank(worstGrade)) worstGrade = g;
    }
    const cert = (_a = ep.details) == null ? void 0 : _a.cert;
    if (cert && typeof cert.notAfter === "number" && Number.isFinite(cert.notAfter)) {
      const days = Math.floor((cert.notAfter - Date.now()) / 864e5);
      if (minDaysToExpiry === null || days < minDaysToExpiry) minDaysToExpiry = days;
    }
    if (Array.isArray((_b = ep.details) == null ? void 0 : _b.protocols)) {
      for (const p of ep.details.protocols) {
        const name = typeof p.name === "string" ? p.name : "";
        const version = typeof p.version === "string" ? p.version : "";
        if (name === "TLS" && (version === "1.0" || version === "1.1")) {
          deprecatedSet.add(`TLS ${version}`);
        }
        if (name === "SSL") deprecatedSet.add(`SSL ${version}`);
      }
    }
    if (Array.isArray((_c = ep.details) == null ? void 0 : _c.hstsPreloads)) {
      for (const p of ep.details.hstsPreloads) {
        if (p.status === "present") hasHstsPreload = true;
      }
    }
    if (((_d = ep.details) == null ? void 0 : _d.heartbleed) === true) heartbleed = true;
    if (((_e = ep.details) == null ? void 0 : _e.poodleTls) === 2 || ((_f = ep.details) == null ? void 0 : _f.poodleTls) === 3) poodle = true;
  }
  return {
    status,
    bestGrade,
    worstGrade,
    daysToExpiry: minDaysToExpiry,
    hasDeprecatedTls: deprecatedSet.size > 0,
    deprecatedTlsVersions: Array.from(deprecatedSet),
    hasHstsPreload,
    vulnerabilities: { heartbleed, poodle },
    endpointCount: endpoints.length,
    testTimeMs
  };
}
const sslLabsProvider = {
  id: "ssl-labs",
  name: "Qualys SSL Labs",
  defaultTimeoutMs: 15e3,
  async run(url, _probe, signal) {
    const start = Date.now();
    let host;
    try {
      const u = new URL(url);
      if (u.protocol !== "https:") return null;
      host = u.hostname;
    } catch {
      return null;
    }
    const apiUrl = `${SSL_LABS_API}?host=${encodeURIComponent(host)}&fromCache=on&maxAge=24&all=done`;
    const citationUrl = `${SSL_LABS_PUBLIC}?d=${encodeURIComponent(host)}`;
    let raw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        { method: "GET", headers: { accept: "application/json" } },
        15e3,
        signal
      );
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || typeof json !== "object") return null;
      raw = json;
    } catch {
      return null;
    }
    const parsed = parseSsl(raw);
    if (!parsed) return null;
    if (parsed.status !== "READY" || !parsed.bestGrade) {
      void fetch(`${SSL_LABS_API}?host=${encodeURIComponent(host)}&startNew=on&all=done`, {
        method: "GET",
        keepalive: true
      }).catch(() => {
      });
      return null;
    }
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    if (parsed.vulnerabilities.heartbleed) {
      signals.push({
        id: "ssl-labs:heartbleed",
        category: "security",
        title: "Server vulnerable to Heartbleed (CVE-2014-0160)",
        description: "SSL Labs detected the Heartbleed vulnerability on at least one endpoint.",
        severity: "Critical",
        impact: "Attackers can read 64KB of server memory per request, including private keys, passwords, and session tokens.",
        detail: `Patch OpenSSL immediately. Verify at ${citationUrl}.`,
        fixTime: "Urgent",
        scoreDeduction: 30,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Detected by Qualys SSL Labs scan.",
        impactScore: 10,
        effortScore: 4,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "SSL Labs"
      });
    }
    if (parsed.vulnerabilities.poodle) {
      signals.push({
        id: "ssl-labs:poodle",
        category: "security",
        title: "Server vulnerable to POODLE (CVE-2014-3566)",
        description: "SSL Labs detected the POODLE vulnerability on at least one endpoint.",
        severity: "Critical",
        impact: "Attackers can decrypt session cookies via padding-oracle attacks against legacy TLS.",
        detail: `Disable SSL 3.0 and CBC ciphers in TLS 1.0. Verify at ${citationUrl}.`,
        fixTime: "1-2 hours",
        scoreDeduction: 25,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Detected by Qualys SSL Labs scan.",
        impactScore: 9,
        effortScore: 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "SSL Labs"
      });
    }
    if (parsed.hasDeprecatedTls) {
      signals.push({
        id: "ssl-labs:deprecated-tls",
        category: "security",
        title: `Deprecated TLS protocols enabled: ${parsed.deprecatedTlsVersions.join(", ")}`,
        description: "TLS 1.0 and 1.1 were deprecated by all major browsers in 2020.",
        severity: "Medium",
        impact: "Modern browsers warn users on TLS 1.0/1.1 and PCI-DSS compliance forbids them.",
        detail: `Disable in your web server config. Verify at ${citationUrl}.`,
        fixTime: "15 min",
        scoreDeduction: 8,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Protocol negotiation observed by Qualys SSL Labs.",
        impactScore: 6,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "SSL Labs"
      });
    }
    if (parsed.daysToExpiry !== null && parsed.daysToExpiry < 30) {
      const sev = parsed.daysToExpiry < 7 ? "Critical" : parsed.daysToExpiry < 14 ? "Medium" : "Low";
      signals.push({
        id: "ssl-labs:cert-expiry",
        category: "security",
        title: `Certificate expires in ${parsed.daysToExpiry} day${parsed.daysToExpiry === 1 ? "" : "s"}`,
        description: "TLS certificate is approaching expiration.",
        severity: sev,
        impact: "Browsers will block the site once the certificate expires, breaking all traffic.",
        detail: `Renew now. Most ACME/Let's Encrypt setups auto-renew at 30 days. Verify at ${citationUrl}.`,
        fixTime: "15 min",
        scoreDeduction: sev === "Critical" ? 20 : sev === "Medium" ? 10 : 4,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Certificate notAfter field reported by Qualys SSL Labs.",
        impactScore: sev === "Critical" ? 10 : 6,
        effortScore: 2,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "SSL Labs"
      });
    }
    const headlineSev = parsed.bestGrade.startsWith("A") ? "Pass" : parsed.bestGrade.startsWith("B") ? "Low" : parsed.bestGrade.startsWith("C") ? "Medium" : "Critical";
    signals.push({
      id: "ssl-labs:grade",
      category: "security",
      title: `SSL Labs grade: ${parsed.bestGrade}`,
      description: parsed.endpointCount === 1 ? "Qualys SSL Labs assessment complete." : `Best grade across ${parsed.endpointCount} endpoints. Worst: ${parsed.worstGrade ?? "n/a"}.`,
      severity: headlineSev,
      impact: headlineSev === "Pass" ? "Your TLS configuration meets industry best practice." : "TLS configuration has weaknesses Qualys flagged.",
      detail: `Verify at ${citationUrl}`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Direct API response from Qualys SSL Labs (cached, ≤24h old).",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: "SSL Labs"
    });
    let cacheAgeFact;
    if (parsed.testTimeMs !== null) {
      const ageMs = Date.now() - parsed.testTimeMs;
      const ageHours = Math.max(0, Math.floor(ageMs / 36e5));
      cacheAgeFact = {
        label: "SSL Labs scan age",
        value: ageHours === 0 ? "just now" : `${ageHours}h ago`,
        observedAt
      };
    } else {
      cacheAgeFact = { label: "SSL Labs scan age", value: "unknown", observedAt };
    }
    return {
      signals,
      facts: [
        { label: "SSL Labs grade", value: parsed.bestGrade, observedAt },
        { label: "Cert expires in (days)", value: parsed.daysToExpiry ?? "unknown", observedAt },
        { label: "HSTS preload", value: parsed.hasHstsPreload, observedAt },
        { label: "Endpoints scanned", value: parsed.endpointCount, observedAt },
        cacheAgeFact
      ],
      grade: {
        letter: parsed.bestGrade,
        summary: parsed.worstGrade && parsed.worstGrade !== parsed.bestGrade ? `Best ${parsed.bestGrade} / worst ${parsed.worstGrade} across ${parsed.endpointCount} endpoints` : `${parsed.bestGrade} across ${parsed.endpointCount} endpoint${parsed.endpointCount === 1 ? "" : "s"}`
      },
      raw,
      category: "security",
      source: {
        name: "Qualys SSL Labs",
        homepage: "https://www.ssllabs.com/ssltest/",
        citationUrl,
        licenseNote: "Free for non-commercial use · No API key"
      },
      durationMs: Date.now() - start
    };
  }
};
const SAFE_BROWSING_API = "https://safebrowsing.googleapis.com/v4/threatMatches:find";
const VERIFY_URL = "https://transparencyreport.google.com/safe-browsing/search";
async function getSafeBrowsingKey() {
  try {
    const { getSecret } = await import("../server.bundle.mjs").then((n) => n.bG);
    return getSecret("SAFE_BROWSING_API_KEY") ?? getSecret("PAGESPEED_API_KEY") ?? null;
  } catch {
    return null;
  }
}
const safeBrowsingProvider = {
  id: "safe-browsing",
  name: "Google Safe Browsing",
  defaultTimeoutMs: 8e3,
  async run(url, _probe, signal) {
    const start = Date.now();
    const key = await getSafeBrowsingKey();
    if (!key) return null;
    const body = {
      client: { clientId: "scanoraai", clientVersion: "7.0.0" },
      threatInfo: {
        threatTypes: [
          "MALWARE",
          "SOCIAL_ENGINEERING",
          // = phishing
          "UNWANTED_SOFTWARE",
          "POTENTIALLY_HARMFUL_APPLICATION"
        ],
        platformTypes: ["ANY_PLATFORM"],
        threatEntryTypes: ["URL"],
        threatEntries: [{ url }]
      }
    };
    let raw;
    try {
      const res = await fetchWithProviderTimeout(
        `${SAFE_BROWSING_API}?key=${encodeURIComponent(key)}`,
        {
          method: "POST",
          headers: { "content-type": "application/json", accept: "application/json" },
          body: JSON.stringify(body)
        },
        8e3,
        signal
      );
      if (!res.ok) {
        throw new Error(`Safe Browsing HTTP ${res.status}`);
      }
      const json = await res.json();
      if (!json || typeof json !== "object") {
        throw new Error("Safe Browsing returned non-JSON response");
      }
      raw = json;
    } catch (err) {
      if (err instanceof Error) throw err;
      throw new Error("Safe Browsing fetch failed");
    }
    const matches = Array.isArray(raw.matches) ? raw.matches : [];
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const citationUrl = `${VERIFY_URL}?url=${encodeURIComponent(url)}`;
    const signals = [];
    if (matches.length === 0) {
      signals.push({
        id: "safe-browsing:clean",
        category: "security",
        title: "Google Safe Browsing: clean",
        description: "No malware, phishing, or unwanted-software signatures match this URL.",
        severity: "Pass",
        impact: "Browsers (Chrome, Firefox, Safari) will not show interstitial warnings for this URL.",
        detail: `Verify at ${citationUrl}.`,
        fixTime: "N/A",
        scoreDeduction: 0,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Empty matches[] from Google Safe Browsing v4 = no listed threats.",
        impactScore: 0,
        effortScore: 0,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "Google Safe Browsing"
      });
    } else {
      for (const m of matches) {
        const tt = typeof m.threatType === "string" ? m.threatType : "UNKNOWN";
        const label = tt === "MALWARE" ? "Malware" : tt === "SOCIAL_ENGINEERING" ? "Phishing / social engineering" : tt === "UNWANTED_SOFTWARE" ? "Unwanted software" : tt === "POTENTIALLY_HARMFUL_APPLICATION" ? "Potentially harmful application" : `Threat: ${tt}`;
        signals.push({
          id: `safe-browsing:${tt.toLowerCase()}`,
          category: "security",
          title: `${label} flagged by Google Safe Browsing`,
          description: "This URL is on Google Safe Browsing's threat list.",
          severity: "Critical",
          impact: "Chrome, Firefox, and Safari will show a full-page red warning to every visitor. Search rankings collapse. Email clients will block links to the domain.",
          detail: `Threat type: ${tt}. Once cleaned, request a review at https://search.google.com/search-console/security-issues. Verify at ${citationUrl}.`,
          fixTime: "Urgent — see Search Console",
          scoreDeduction: 50,
          // dominates the score
          confidence: "verified",
          confidenceLabel: "VERIFIED",
          confidenceReason: "Direct match in Google Safe Browsing v4 threat list.",
          impactScore: 10,
          effortScore: 7,
          priorityScore: 0,
          sourceUrl: citationUrl,
          sourceLabel: "Google Safe Browsing"
        });
      }
    }
    return {
      signals,
      facts: [
        {
          label: "Google Safe Browsing",
          value: matches.length === 0 ? "Clean" : `${matches.length} threat${matches.length === 1 ? "" : "s"} matched`,
          observedAt
        }
      ],
      raw,
      category: "security",
      source: {
        name: "Google Safe Browsing",
        homepage: "https://safebrowsing.google.com/",
        citationUrl,
        licenseNote: "Free · 10k req/day · Uses your PSI API key"
      },
      durationMs: Date.now() - start
    };
  }
};
const WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS = 0.36;
const CARBON_HISTORY_DIR = "/private/carbon-history";
const MAX_CARBON_HISTORY_PER_URL = 20;
function urlHash(url) {
  return require$$0.createHash("sha256").update(url.toLowerCase().trim()).digest("hex").slice(0, 16);
}
function carbonHistoryPath(hash) {
  return path.join(CARBON_HISTORY_DIR, `${hash}.json`);
}
function ensureDir() {
  try {
    if (!fs.existsSync(CARBON_HISTORY_DIR)) {
      fs.mkdirSync(CARBON_HISTORY_DIR, { recursive: true });
    }
  } catch {
  }
}
function loadCarbonHistory(url) {
  try {
    ensureDir();
    const filePath = carbonHistoryPath(urlHash(url));
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, "utf-8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}
function saveCarbonHistory(url, grams, scannedAt) {
  if (!Number.isFinite(grams) || grams < 0) return;
  try {
    ensureDir();
    const hash = urlHash(url);
    const filePath = carbonHistoryPath(hash);
    let record = { urlHash: hash, url, entries: [] };
    if (fs.existsSync(filePath)) {
      try {
        record = JSON.parse(fs.readFileSync(filePath, "utf-8"));
      } catch {
      }
    }
    record.entries.push({ grams, scannedAt });
    if (record.entries.length > MAX_CARBON_HISTORY_PER_URL) {
      record.entries = record.entries.slice(-MAX_CARBON_HISTORY_PER_URL);
    }
    fs.writeFileSync(filePath, JSON.stringify(record, null, 2), "utf-8");
  } catch {
  }
}
function fmt(grams) {
  return Number(grams.toFixed(2)).toString();
}
function buildCarbonContext(input) {
  const { co2GramsGrid, cleanerThanPercent, green, priorReadings } = input;
  let globalContext;
  if (co2GramsGrid === null) {
    globalContext = `Website Carbon could not estimate page-view emissions for this URL. The global average across the ~50M sites Website Carbon has tested is ${WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS}g of CO₂ per view.`;
  } else {
    const ratio = co2GramsGrid / WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS;
    let comparison;
    if (ratio < 0.5) {
      const factor = (1 / ratio).toFixed(1);
      comparison = `~${factor}× lower than the global average`;
    } else if (ratio < 0.85) {
      const pct = Math.round((1 - ratio) * 100);
      comparison = `${pct}% below the global average`;
    } else if (ratio <= 1.15) {
      comparison = `roughly the global average`;
    } else if (ratio <= 2) {
      const pct = Math.round((ratio - 1) * 100);
      comparison = `${pct}% above the global average`;
    } else {
      const factor = ratio.toFixed(1);
      comparison = `~${factor}× the global average`;
    }
    const percentileNote = cleanerThanPercent !== null ? ` Website Carbon ranks it cleaner than ${cleanerThanPercent}% of the ~50M sites in their dataset.` : "";
    globalContext = `${fmt(co2GramsGrid)}g CO₂ per page view — ${comparison} (${WEBSITE_CARBON_GLOBAL_AVERAGE_GRAMS}g, Website Carbon).${percentileNote}`;
  }
  let historyContext = null;
  if (co2GramsGrid !== null && priorReadings && priorReadings.length > 0) {
    const last = priorReadings[priorReadings.length - 1];
    const deltaGrams = co2GramsGrid - last.grams;
    const deltaPctRaw = last.grams > 0 ? deltaGrams / last.grams * 100 : 0;
    const deltaPct = Math.abs(Math.round(deltaPctRaw));
    let trend;
    if (Math.abs(deltaGrams) < 5e-3) {
      trend = `unchanged from your previous audit (${fmt(last.grams)}g)`;
    } else if (deltaGrams < 0) {
      trend = `down ${deltaPct}% from your previous audit (${fmt(last.grams)}g → ${fmt(co2GramsGrid)}g)`;
    } else {
      trend = `up ${deltaPct}% from your previous audit (${fmt(last.grams)}g → ${fmt(co2GramsGrid)}g)`;
    }
    const auditWord = priorReadings.length === 1 ? "audit" : "audits";
    historyContext = `Your site over time: ${trend}. Based on ${priorReadings.length} prior ${auditWord} we've stored for this URL.`;
  }
  let recommendation;
  if (cleanerThanPercent === null) {
    recommendation = `No percentile available — Website Carbon could not score this URL. Reducing page weight (images, fonts, JS) is the most reliable lever and also improves performance.`;
  } else if (cleanerThanPercent >= 80) {
    recommendation = green ? `Already in the top 20% globally and on a verified green host. No action needed for sustainability — focus on other categories.` : `Top 20% globally for page-view emissions. Hosting with a Green Web Foundation–listed provider would push grid-mix figures further down.`;
  } else if (cleanerThanPercent >= 50) {
    recommendation = `Above-median for emissions. The single biggest lever is reducing transferred bytes — compress and lazy-load images, drop unused JS bundles, and cache aggressively. These same fixes lift Performance scores.`;
  } else if (cleanerThanPercent >= 20) {
    recommendation = `Below-median for emissions. Audit images first (largest typical contributor), then defer or split JavaScript bundles. ${green ? "Your green host already cuts emissions vs. grid mix." : "Switching to a Green Web Foundation–listed host would cut grid-mix emissions further."}`;
  } else {
    recommendation = `Bottom 20% globally — heavy page weight is the dominant factor. Compress images to modern formats (AVIF/WebP), serve responsive sizes, defer non-critical JS, and remove unused CSS. ${green ? "" : "A green-energy host would also help."}`.trim();
  }
  return { globalContext, historyContext, recommendation };
}
const CARBON_API = "https://api.websitecarbon.com/site";
const CARBON_PUBLIC = "https://www.websitecarbon.com/website/";
function parseCarbon(raw) {
  var _a, _b, _c, _d, _e, _f, _g;
  if (typeof raw.green !== "boolean") return null;
  const bytes = typeof raw.bytes === "number" ? raw.bytes : null;
  const cleanerThan = typeof raw.cleanerThan === "number" ? Math.round(raw.cleanerThan * 100) : null;
  const co2Grid = typeof ((_c = (_b = (_a = raw.statistics) == null ? void 0 : _a.co2) == null ? void 0 : _b.grid) == null ? void 0 : _c.grams) === "number" ? raw.statistics.co2.grid.grams : null;
  const co2Renew = typeof ((_f = (_e = (_d = raw.statistics) == null ? void 0 : _d.co2) == null ? void 0 : _e.renewable) == null ? void 0 : _f.grams) === "number" ? raw.statistics.co2.renewable.grams : null;
  const energy = typeof ((_g = raw.statistics) == null ? void 0 : _g.energy) === "number" ? raw.statistics.energy : null;
  return {
    green: raw.green,
    bytes,
    cleanerThanPercent: cleanerThan,
    co2GramsGrid: co2Grid,
    co2GramsRenewable: co2Renew,
    energyKwh: energy
  };
}
const websiteCarbonProvider = {
  id: "website-carbon",
  name: "Website Carbon",
  defaultTimeoutMs: 12e3,
  async run(url, _probe, signal) {
    const start = Date.now();
    const apiUrl = `${CARBON_API}?url=${encodeURIComponent(url)}`;
    const citationUrl = `${CARBON_PUBLIC}?url=${encodeURIComponent(url)}`;
    let raw;
    try {
      const res = await fetchWithProviderTimeout(
        apiUrl,
        { method: "GET", headers: { accept: "application/json" } },
        12e3,
        signal
      );
      if (!res.ok) return null;
      const json = await res.json();
      if (!json || typeof json !== "object") return null;
      raw = json;
    } catch {
      return null;
    }
    const parsed = parseCarbon(raw);
    if (!parsed) return null;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    const priorHistory = loadCarbonHistory(url);
    const priorReadings = (priorHistory == null ? void 0 : priorHistory.entries) ?? [];
    const carbonCtx = buildCarbonContext({
      co2GramsGrid: parsed.co2GramsGrid,
      cleanerThanPercent: parsed.cleanerThanPercent,
      green: parsed.green,
      priorReadings
    });
    if (parsed.co2GramsGrid !== null) {
      saveCarbonHistory(url, parsed.co2GramsGrid, observedAt);
    }
    if (parsed.cleanerThanPercent !== null) {
      const sev = parsed.cleanerThanPercent >= 80 ? "Pass" : parsed.cleanerThanPercent >= 50 ? "Low" : parsed.cleanerThanPercent >= 20 ? "Medium" : "Critical";
      const contextLines = [
        carbonCtx.globalContext,
        carbonCtx.historyContext,
        `Recommendation: ${carbonCtx.recommendation}`
      ].filter((s) => typeof s === "string" && s.length > 0);
      signals.push({
        id: "website-carbon:cleaner-than",
        category: "performance",
        title: `Cleaner than ${parsed.cleanerThanPercent}% of websites tested`,
        description: contextLines.join("\n\n"),
        severity: sev,
        impact: sev === "Pass" ? "Your page is in the top 20% for environmental efficiency." : "Heavier pages mean higher CO₂ per view. Same fixes that improve performance also reduce carbon.",
        detail: `Verify at ${citationUrl}`,
        fixTime: "Varies",
        scoreDeduction: 0,
        // sustainability is informational — never deducts perf score
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: "Computed by Website Carbon using The Green Web Foundation methodology.",
        impactScore: 0,
        effortScore: 0,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "Website Carbon"
      });
    }
    signals.push({
      id: "website-carbon:green-host",
      category: "performance",
      title: parsed.green ? "Hosted on a verified green host" : "Host not in The Green Web Foundation database",
      description: parsed.green ? "Your hosting provider is listed in The Green Web Foundation's green-energy database." : "Your host is not in The Green Web Foundation's green-energy database.",
      severity: "Pass",
      // we don't penalise — many great hosts simply aren't enrolled
      impact: parsed.green ? "Page view emissions are likely lower than calculated grid-mix figures." : "CO₂ figures shown use grid-average energy mix.",
      detail: `Verify at ${citationUrl}`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Lookup against the open Green Web Foundation database.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: citationUrl,
      sourceLabel: "Website Carbon"
    });
    return {
      signals,
      facts: [
        ...parsed.co2GramsGrid !== null ? [{ label: "CO₂ per page view (grid)", value: `${parsed.co2GramsGrid.toFixed(2)} g`, observedAt }] : [],
        ...parsed.cleanerThanPercent !== null ? [{ label: "Cleaner than", value: `${parsed.cleanerThanPercent}% of sites`, observedAt }] : [],
        // Reference-class anchor + per-URL trend + recommendation. These are
        // pure-function outputs of buildCarbonContext, so they're auditable
        // and tested independently of the HTTP fetch.
        { label: "Global context", value: carbonCtx.globalContext, observedAt },
        ...carbonCtx.historyContext !== null ? [{ label: "Vs. your past audits", value: carbonCtx.historyContext, observedAt }] : [],
        { label: "Recommendation", value: carbonCtx.recommendation, observedAt },
        { label: "Green host", value: parsed.green, observedAt },
        ...parsed.bytes !== null ? [{ label: "Page bytes (carbon estimate)", value: parsed.bytes, observedAt }] : [],
        ...parsed.energyKwh !== null ? [{ label: "Energy per view", value: `${parsed.energyKwh.toFixed(5)} kWh`, observedAt }] : []
      ],
      ...parsed.cleanerThanPercent !== null ? {
        grade: {
          letter: parsed.cleanerThanPercent >= 80 ? "A" : parsed.cleanerThanPercent >= 60 ? "B" : parsed.cleanerThanPercent >= 40 ? "C" : parsed.cleanerThanPercent >= 20 ? "D" : "F",
          numeric: parsed.cleanerThanPercent,
          summary: `Cleaner than ${parsed.cleanerThanPercent}% of websites`
        }
      } : {},
      raw,
      category: "sustainability",
      source: {
        name: "Website Carbon",
        homepage: "https://www.websitecarbon.com/",
        citationUrl,
        licenseNote: "Free · No API key · Open methodology"
      },
      durationMs: Date.now() - start
    };
  }
};
const DEQUE_RULE_BASE = "https://dequeuniversity.com/rules/axe/4.9/";
const MAX_VIOLATIONS = 15;
const IMPACT_MAP = {
  critical: "Critical",
  serious: "Critical",
  moderate: "Medium",
  minor: "Low"
};
const DEDUCTION_MAP = {
  critical: 12,
  serious: 8,
  moderate: 4,
  minor: 2
};
const IMPACT_SCORE_MAP = {
  critical: 9,
  serious: 7,
  moderate: 5,
  minor: 3
};
function extractWcagCriteria(tags) {
  const criteria = [];
  for (const tag of tags) {
    const m = tag.match(/^wcag(\d)(\d)(\d+)$/);
    if (m) criteria.push(`WCAG ${m[1]}.${m[2]}.${m[3]}`);
  }
  return criteria.length > 0 ? criteria.join(", ") : "";
}
const axeAccessibilityProvider = {
  id: "axe-core",
  name: "axe-core (Deque)",
  defaultTimeoutMs: 2e4,
  async run(url, probe, signal) {
    var _a;
    const start = Date.now();
    const rawHtml = probe == null ? void 0 : probe.rawHtml;
    if (!rawHtml || rawHtml.length < 100) return null;
    if (signal.aborted) return null;
    let axeResults;
    try {
      const { JSDOM } = await import("jsdom");
      const _require = createRequire(import.meta.url);
      const axePath = _require.resolve("axe-core");
      const axeSource = readFileSync(axePath, "utf8");
      const dom = new JSDOM(rawHtml, {
        url,
        runScripts: "dangerously",
        pretendToBeVisual: true
      });
      if (signal.aborted) return null;
      const { window } = dom;
      const scriptEl = window.document.createElement("script");
      scriptEl.textContent = axeSource;
      window.document.head.appendChild(scriptEl);
      const axeWindow = window;
      const results = await axeWindow.axe.run(
        window.document,
        {
          runOnly: {
            type: "tag",
            values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]
          },
          // Exclude rules that require real browser interaction
          rules: {
            "scrollable-region-focusable": { enabled: false }
            // needs real scroll
          },
          resultTypes: ["violations", "passes", "incomplete"]
        }
      );
      axeResults = results;
      window.close();
    } catch {
      return null;
    }
    if (signal.aborted) return null;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    const citationBase = DEQUE_RULE_BASE;
    const topViolations = axeResults.violations.slice(0, MAX_VIOLATIONS);
    for (const v of topViolations) {
      const impact = v.impact ?? "moderate";
      const sev = IMPACT_MAP[impact] ?? "Medium";
      const deduction = DEDUCTION_MAP[impact] ?? 4;
      const impactScore = IMPACT_SCORE_MAP[impact] ?? 5;
      const wcag = extractWcagCriteria(v.tags);
      const citationUrl = `${citationBase}${encodeURIComponent(v.id)}`;
      const firstNode = v.nodes[0];
      const nodeHtml = (firstNode == null ? void 0 : firstNode.html) ? firstNode.html.slice(0, 200) : null;
      const nodeTarget = ((_a = firstNode == null ? void 0 : firstNode.target) == null ? void 0 : _a.join(", ")) ?? null;
      const failureSummary = (firstNode == null ? void 0 : firstNode.failureSummary) ?? null;
      signals.push({
        id: `axe:${v.id}`,
        category: "accessibility",
        title: v.help,
        description: v.description + (wcag ? ` (${wcag})` : ""),
        severity: sev,
        impact: sev === "Critical" ? "Screen readers, keyboard users, and assistive technology users cannot access this content." : sev === "Medium" ? "Assistive technology users may have difficulty with this content." : "Minor accessibility barrier for some users.",
        detail: [
          wcag ? `WCAG criterion: ${wcag}.` : null,
          nodeTarget ? `Affected element: ${nodeTarget}.` : null,
          nodeHtml ? `HTML: ${nodeHtml}` : null,
          failureSummary ? `Fix: ${failureSummary}` : null,
          `axe rule: ${v.id}. Verify at ${citationUrl}.`,
          "Note: static DOM analysis — dynamic interactions not tested."
        ].filter(Boolean).join(" "),
        fixTime: sev === "Critical" ? "15-30 min" : sev === "Medium" ? "10-20 min" : "5-10 min",
        scoreDeduction: deduction,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: `Detected by axe-core ${v.id} rule on static DOM. axe-core is the WCAG engine used by Microsoft, BBC, and Deque.`,
        impactScore,
        effortScore: sev === "Critical" ? 4 : 3,
        priorityScore: 0,
        sourceUrl: citationUrl,
        sourceLabel: "axe-core (Deque)"
      });
    }
    const totalViolations = axeResults.violations.length;
    const totalPasses = axeResults.passes.length;
    const headlineSev = totalViolations === 0 ? "Pass" : totalViolations <= 3 ? "Low" : totalViolations <= 8 ? "Medium" : "Critical";
    signals.push({
      id: "axe:summary",
      category: "accessibility",
      title: totalViolations === 0 ? "Passes axe-core WCAG 2.1 AA checks" : `${totalViolations} WCAG 2.1 violation${totalViolations === 1 ? "" : "s"} (axe-core)`,
      description: totalViolations === 0 ? `All ${totalPasses} axe-core WCAG 2.1 AA rules passed on static DOM.` : `axe-core found ${totalViolations} violation${totalViolations === 1 ? "" : "s"} across WCAG 2.1 AA rules. ${totalPasses} rules passed.`,
      severity: headlineSev,
      impact: totalViolations === 0 ? "Your page meets the WCAG 2.1 AA baseline on static DOM." : "Real users with assistive technology are affected by these violations.",
      detail: `axe-core covers ~57% of WCAG violations automatically (vs Lighthouse's ~30%). Dynamic interactions (keyboard traps, focus management) require manual testing. Verify rules at ${DEQUE_RULE_BASE}.`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "axe-core WCAG 2.1 AA scan on static DOM.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: "https://www.deque.com/axe/",
      sourceLabel: "axe-core (Deque)"
    });
    return {
      signals,
      facts: [
        { label: "axe-core WCAG violations", value: totalViolations, observedAt },
        { label: "axe-core rules passed", value: totalPasses, observedAt },
        { label: "Incomplete (needs manual check)", value: axeResults.incomplete.length, observedAt }
      ],
      grade: {
        letter: totalViolations === 0 ? "PASS" : totalViolations <= 3 ? "B" : totalViolations <= 8 ? "C" : totalViolations <= 15 ? "D" : "F",
        numeric: Math.max(0, 100 - totalViolations * 5),
        summary: totalViolations === 0 ? `Passes all ${totalPasses} WCAG 2.1 AA checks` : `${totalViolations} violation${totalViolations === 1 ? "" : "s"}, ${totalPasses} passed`
      },
      raw: {
        violationCount: totalViolations,
        passCount: totalPasses,
        incompleteCount: axeResults.incomplete.length,
        violations: axeResults.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          tags: v.tags,
          nodeCount: v.nodes.length
        }))
      },
      category: "accessibility",
      source: {
        name: "axe-core (Deque)",
        homepage: "https://www.deque.com/axe/",
        citationUrl: DEQUE_RULE_BASE,
        licenseNote: "Free · MIT license · Used by Microsoft, BBC, IBM"
      },
      durationMs: Date.now() - start
    };
  }
};
const FINGERPRINTS = [
  // ── CMS ──────────────────────────────────────────────────────────────
  {
    name: "WordPress",
    category: "cms",
    confidence: "high",
    html: /\/wp-content\/|\/wp-includes\/|<meta[^>]+generator[^>]+WordPress/i
  },
  {
    name: "WordPress",
    category: "cms",
    confidence: "high",
    html: /WordPress (\d+\.\d+)/i,
    versionGroup: 1
  },
  {
    name: "Shopify",
    category: "ecommerce",
    confidence: "high",
    html: /cdn\.shopify\.com|Shopify\.theme|shopify-section/i
  },
  {
    name: "Shopify",
    category: "ecommerce",
    confidence: "high",
    header: { name: "x-shopify-stage", pattern: /./ }
  },
  {
    name: "Wix",
    category: "cms",
    confidence: "high",
    html: /static\.parastorage\.com|wix-warmup-data|wixSite/i
  },
  {
    name: "Squarespace",
    category: "cms",
    confidence: "high",
    html: /squarespace\.com\/s\/|static1\.squarespace\.com|squarespace-cdn/i
  },
  {
    name: "Webflow",
    category: "cms",
    confidence: "high",
    html: /webflow\.com\/css|data-wf-page|webflow-badge/i
  },
  {
    name: "Ghost",
    category: "cms",
    confidence: "high",
    html: /ghost\.io|content="Ghost (\d+\.\d+)/i,
    versionGroup: 1
  },
  {
    name: "Drupal",
    category: "cms",
    confidence: "high",
    html: /Drupal\.settings|\/sites\/default\/files\/|drupal\.js/i
  },
  {
    name: "Joomla",
    category: "cms",
    confidence: "high",
    html: /\/components\/com_|Joomla! - Open Source Content Management/i
  },
  {
    name: "Magento",
    category: "ecommerce",
    confidence: "high",
    html: /Mage\.Cookies|\/skin\/frontend\/|Magento_/i
  },
  {
    name: "WooCommerce",
    category: "ecommerce",
    confidence: "high",
    html: /woocommerce|wc-cart|wc_add_to_cart/i
  },
  {
    name: "PrestaShop",
    category: "ecommerce",
    confidence: "high",
    html: /prestashop|\/modules\/prestashop/i
  },
  {
    name: "BigCommerce",
    category: "ecommerce",
    confidence: "high",
    html: /bigcommerce\.com|cdn11\.bigcommerce\.com/i
  },
  // ── JS Frameworks ─────────────────────────────────────────────────────
  {
    name: "Next.js",
    category: "framework",
    confidence: "high",
    html: /__NEXT_DATA__|_next\/static|next\/dist/i
  },
  {
    name: "Nuxt.js",
    category: "framework",
    confidence: "high",
    html: /__NUXT__|_nuxt\/|nuxt-link/i
  },
  {
    name: "Gatsby",
    category: "framework",
    confidence: "high",
    html: /___gatsby|gatsby-image|gatsby-plugin/i
  },
  {
    name: "Remix",
    category: "framework",
    confidence: "high",
    html: /__remixContext|remix-run/i
  },
  {
    name: "Astro",
    category: "framework",
    confidence: "high",
    html: /astro-island|astro:page-load/i
  },
  {
    name: "SvelteKit",
    category: "framework",
    confidence: "high",
    html: /__sveltekit|sveltekit:nonce/i
  },
  {
    name: "React",
    category: "framework",
    confidence: "medium",
    html: /react\.development\.js|react\.production\.min\.js|data-reactroot|__reactFiber/i
  },
  {
    name: "Vue.js",
    category: "framework",
    confidence: "medium",
    html: /vue\.runtime|__vue__|v-bind:|v-if=/i
  },
  {
    name: "Angular",
    category: "framework",
    confidence: "medium",
    html: /ng-version=|angular\.min\.js|ng-app=/i
  },
  {
    name: "Svelte",
    category: "framework",
    confidence: "medium",
    html: /svelte-[a-z0-9]{7}|__svelte/i
  },
  // ── Backend frameworks ────────────────────────────────────────────────
  {
    name: "Laravel",
    category: "framework",
    confidence: "high",
    html: /laravel_session|csrf-token.*laravel|Laravel/i
  },
  {
    name: "Django",
    category: "framework",
    confidence: "high",
    html: /csrfmiddlewaretoken|django-admin|__django/i
  },
  {
    name: "Ruby on Rails",
    category: "framework",
    confidence: "high",
    html: /rails-ujs|data-remote="true"|csrf-param/i
  },
  {
    name: "ASP.NET",
    category: "framework",
    confidence: "high",
    header: { name: "x-powered-by", pattern: /ASP\.NET/i }
  },
  {
    name: "Express.js",
    category: "framework",
    confidence: "medium",
    header: { name: "x-powered-by", pattern: /Express/i }
  },
  // ── Hosting / CDN ─────────────────────────────────────────────────────
  {
    name: "Cloudflare",
    category: "cdn",
    confidence: "high",
    header: { name: "cf-ray", pattern: /./ }
  },
  {
    name: "Vercel",
    category: "hosting",
    confidence: "high",
    header: { name: "x-vercel-id", pattern: /./ }
  },
  {
    name: "Netlify",
    category: "hosting",
    confidence: "high",
    header: { name: "x-nf-request-id", pattern: /./ }
  },
  {
    name: "AWS CloudFront",
    category: "cdn",
    confidence: "high",
    header: { name: "x-amz-cf-id", pattern: /./ }
  },
  {
    name: "Fastly",
    category: "cdn",
    confidence: "high",
    header: { name: "x-served-by", pattern: /cache-/ }
  },
  {
    name: "Akamai",
    category: "cdn",
    confidence: "high",
    header: { name: "x-check-cacheable", pattern: /./ }
  },
  {
    name: "GitHub Pages",
    category: "hosting",
    confidence: "high",
    header: { name: "server", pattern: /GitHub\.com/i }
  },
  // ── Web servers ───────────────────────────────────────────────────────
  {
    name: "Nginx",
    category: "server",
    confidence: "high",
    header: { name: "server", pattern: /nginx/i }
  },
  {
    name: "Apache",
    category: "server",
    confidence: "high",
    header: { name: "server", pattern: /Apache/i }
  },
  {
    name: "Caddy",
    category: "server",
    confidence: "high",
    header: { name: "server", pattern: /Caddy/i }
  },
  {
    name: "IIS",
    category: "server",
    confidence: "high",
    header: { name: "server", pattern: /Microsoft-IIS/i }
  },
  {
    name: "LiteSpeed",
    category: "server",
    confidence: "high",
    header: { name: "server", pattern: /LiteSpeed/i }
  },
  // ── Analytics ─────────────────────────────────────────────────────────
  {
    name: "Google Analytics 4",
    category: "analytics",
    confidence: "high",
    html: /gtag\(|G-[A-Z0-9]{8,}|google-analytics\.com\/g\/collect/i
  },
  {
    name: "Google Tag Manager",
    category: "analytics",
    confidence: "high",
    html: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]+/i
  },
  {
    name: "Hotjar",
    category: "analytics",
    confidence: "high",
    html: /hotjar\.com\/c\/hotjar|hjid:/i
  },
  {
    name: "Mixpanel",
    category: "analytics",
    confidence: "high",
    html: /mixpanel\.com\/lib|mixpanel\.init/i
  },
  {
    name: "Segment",
    category: "analytics",
    confidence: "high",
    html: /cdn\.segment\.com|analytics\.load\(/i
  },
  {
    name: "Plausible",
    category: "analytics",
    confidence: "high",
    html: /plausible\.io\/js/i
  },
  {
    name: "Fathom",
    category: "analytics",
    confidence: "high",
    html: /usefathom\.com\/script\.js/i
  },
  {
    name: "Intercom",
    category: "marketing",
    confidence: "high",
    html: /intercomcdn\.com|window\.Intercom/i
  },
  {
    name: "HubSpot",
    category: "marketing",
    confidence: "high",
    html: /js\.hs-scripts\.com|HubSpot/i
  },
  {
    name: "Zendesk",
    category: "marketing",
    confidence: "high",
    html: /static\.zdassets\.com|zESettings/i
  },
  // ── Security ──────────────────────────────────────────────────────────
  {
    name: "reCAPTCHA",
    category: "security",
    confidence: "high",
    html: /google\.com\/recaptcha|grecaptcha/i
  },
  {
    name: "hCaptcha",
    category: "security",
    confidence: "high",
    html: /hcaptcha\.com\/1\/api\.js/i
  }
];
function detectTechnologies(html, headers, url) {
  const byName = /* @__PURE__ */ new Map();
  for (const fp of FINGERPRINTS) {
    let matched = false;
    let evidence = "";
    let version;
    if (fp.html) {
      const m = html.match(fp.html);
      if (m) {
        matched = true;
        evidence = `HTML pattern: ${fp.html.source.slice(0, 60)}`;
        if (fp.versionGroup && m[fp.versionGroup]) {
          version = m[fp.versionGroup];
        }
      }
    }
    if (!matched && fp.header) {
      const headerVal = headers[fp.header.name.toLowerCase()];
      if (headerVal && fp.header.pattern.test(headerVal)) {
        matched = true;
        evidence = `${fp.header.name}: ${headerVal.slice(0, 60)}`;
      }
    }
    if (!matched && fp.url) {
      if (fp.url.test(url)) {
        matched = true;
        evidence = `URL pattern: ${fp.url.source.slice(0, 60)}`;
      }
    }
    if (!matched) continue;
    const existing = byName.get(fp.name);
    const confidenceRank = { high: 3, medium: 2, low: 1 };
    if (!existing || confidenceRank[fp.confidence] > confidenceRank[existing.confidence]) {
      byName.set(fp.name, {
        name: fp.name,
        category: fp.category,
        confidence: fp.confidence,
        evidence,
        ...version ? { version } : {}
      });
    }
  }
  return Array.from(byName.values());
}
const techDetectorProvider = {
  id: "tech-detector",
  name: "Technology Stack Detector",
  defaultTimeoutMs: 2e3,
  // pure in-process, should be <50ms
  async run(url, probe, _signal) {
    const start = Date.now();
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    const headers = (extProbe == null ? void 0 : extProbe.responseHeaders) ?? {};
    if (!html && Object.keys(headers).length === 0) return null;
    const detected = detectTechnologies(html, headers, url);
    if (detected.length === 0) return null;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    const cms = detected.find((t) => t.category === "cms" || t.category === "ecommerce");
    const frameworks = detected.filter((t) => t.category === "framework");
    const hosting = detected.find((t) => t.category === "hosting" || t.category === "cdn");
    const stackSummary = [
      cms ? cms.name : null,
      frameworks.length > 0 ? frameworks.map((f) => f.name).join(" + ") : null,
      hosting ? hosting.name : null
    ].filter(Boolean).join(" · ");
    signals.push({
      id: "tech-detector:stack",
      category: "seo",
      title: `Stack detected: ${stackSummary || detected.map((d) => d.name).slice(0, 3).join(", ")}`,
      description: `${detected.length} technologies identified. AI fix recommendations are tailored to your specific stack.`,
      severity: "Pass",
      impact: "Stack detection enables stack-specific fix instructions in AI explanations.",
      detail: detected.map((d) => `${d.name} (${d.confidence} confidence)`).join(", "),
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Detected from HTML fingerprints and HTTP response headers.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceLabel: "ScanoraAI Tech Detector"
    });
    return {
      signals,
      facts: detected.map((d) => ({
        label: d.category.charAt(0).toUpperCase() + d.category.slice(1),
        value: d.name + (d.version ? ` ${d.version}` : ""),
        observedAt
      })),
      raw: { detected },
      category: "seo",
      source: {
        name: "ScanoraAI Tech Detector",
        homepage: "https://scanoraai.com/methodology",
        citationUrl: "https://scanoraai.com/methodology",
        licenseNote: "Built-in · No API key"
      },
      durationMs: Date.now() - start
    };
  }
};
const MIN_CONFIDENCE = 50;
const MAX_TECH_SIGNALS = 20;
const CATEGORY_MAP = {
  cms: "cms",
  blogs: "cms",
  "e-commerce": "ecommerce",
  ecommerce: "ecommerce",
  "online-shop": "ecommerce",
  "shopping-cart": "ecommerce",
  framework: "framework",
  "javascript-frameworks": "framework",
  "web-frameworks": "framework",
  "mobile-frameworks": "framework",
  "static-site-generator": "framework",
  paas: "hosting",
  hosting: "hosting",
  cdn: "cdn",
  "web-servers": "server",
  "reverse-proxies": "server",
  analytics: "analytics",
  "tag-managers": "analytics",
  "marketing-automation": "marketing",
  crm: "marketing",
  "live-chat": "marketing",
  "customer-support": "marketing",
  "programming-languages": "language",
  databases: "language",
  "operating-systems": "language",
  security: "security",
  captchas: "security",
  "ddos-protection": "security",
  "ssl-tls-certificate-authorities": "security"
};
function mapCategory(cats) {
  for (const cat of cats) {
    const slug = (cat.slug ?? "").toLowerCase();
    if (CATEGORY_MAP[slug]) return CATEGORY_MAP[slug];
    for (const [key, val] of Object.entries(CATEGORY_MAP)) {
      if (slug.includes(key) || key.includes(slug)) return val;
    }
  }
  return "framework";
}
async function runWappalyzer(url, html, headers, statusCode) {
  if (!html && Object.keys(headers).length === 0) return null;
  try {
    const _require = createRequire(import.meta.url);
    const wappalyzer = _require("simple-wappalyzer");
    const raw = await wappalyzer({ url, html, statusCode, headers });
    const apps = Array.isArray(raw) ? raw : Object.values(raw);
    if (!apps || apps.length === 0) return null;
    const detected = apps.filter((app) => (app.confidence ?? 0) >= MIN_CONFIDENCE).slice(0, MAX_TECH_SIGNALS).map((app) => {
      var _a;
      return {
        name: app.name,
        category: mapCategory(app.categories ?? []),
        confidence: app.confidence >= 90 ? "high" : app.confidence >= 70 ? "medium" : "low",
        ...app.version && app.version.trim() ? { version: app.version.trim() } : {},
        evidence: `Wappalyzer: ${((_a = app.categories) == null ? void 0 : _a.map((c) => c.name ?? c.slug).filter(Boolean).join(", ")) || "detected"}`
      };
    });
    return detected.length > 0 ? detected : null;
  } catch {
    return null;
  }
}
const wappalyzerProvider = {
  id: "wappalyzer",
  name: "Wappalyzer",
  defaultTimeoutMs: 1e4,
  // in-process but database is large; 10s is generous
  async run(url, probe, signal) {
    const start = Date.now();
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    const headers = (extProbe == null ? void 0 : extProbe.responseHeaders) ?? {};
    const statusCode = (extProbe == null ? void 0 : extProbe.statusCode) ?? 200;
    if (!html && Object.keys(headers).length === 0) return null;
    if (signal.aborted) return null;
    const detected = await runWappalyzer(url, html, headers, statusCode);
    if (!detected || detected.length === 0) return null;
    if (signal.aborted) return null;
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const signals = [];
    const cms = detected.find((t) => t.category === "cms" || t.category === "ecommerce");
    const frameworks = detected.filter((t) => t.category === "framework");
    const hosting = detected.find((t) => t.category === "hosting" || t.category === "cdn");
    const analytics = detected.filter((t) => t.category === "analytics");
    const stackParts = [
      cms ? `${cms.name}${cms.version ? ` ${cms.version}` : ""}` : null,
      frameworks.length > 0 ? frameworks.slice(0, 2).map((f) => f.name).join(" + ") : null,
      hosting ? hosting.name : null
    ].filter(Boolean);
    const stackSummary = stackParts.length > 0 ? stackParts.join(" · ") : detected.slice(0, 3).map((d) => d.name).join(", ");
    signals.push({
      id: "wappalyzer:stack",
      category: "seo",
      title: `Stack: ${stackSummary}`,
      description: `Wappalyzer identified ${detected.length} technolog${detected.length === 1 ? "y" : "ies"} from ${detected.filter((d) => d.confidence === "high").length} high-confidence fingerprints.` + (analytics.length > 0 ? ` Analytics: ${analytics.map((a) => a.name).join(", ")}.` : ""),
      severity: "Pass",
      impact: "Stack detection enables stack-specific fix instructions in AI explanations.",
      detail: detected.map((d) => `${d.name}${d.version ? ` ${d.version}` : ""} (${d.confidence})`).join(", ") + ". Wappalyzer database: 3,000+ technologies. Verify at wappalyzer.com/technologies/",
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Detected by Wappalyzer fingerprint database from HTML and HTTP headers.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: "https://www.wappalyzer.com/technologies/",
      sourceLabel: "Wappalyzer"
    });
    const cmsWithVersion = detected.find(
      (t) => (t.category === "cms" || t.category === "ecommerce") && t.version
    );
    if (cmsWithVersion) {
      signals.push({
        id: `wappalyzer:cms-version:${cmsWithVersion.name.toLowerCase().replace(/\s+/g, "-")}`,
        category: "seo",
        title: `${cmsWithVersion.name} ${cmsWithVersion.version} detected`,
        description: `Running ${cmsWithVersion.name} ${cmsWithVersion.version}. Verify this is the latest stable release — outdated CMS versions are a common attack vector and may miss performance improvements.`,
        severity: "Low",
        impact: "Outdated CMS versions expose known vulnerabilities and miss performance patches.",
        detail: `Detected via Wappalyzer fingerprint. Check ${cmsWithVersion.name} release notes for your version. Verify at wappalyzer.com/technologies/`,
        fixTime: "10-30 min",
        scoreDeduction: 2,
        confidence: "verified",
        confidenceLabel: "VERIFIED",
        confidenceReason: `Wappalyzer extracted version from HTML/headers fingerprint.`,
        impactScore: 4,
        effortScore: 3,
        priorityScore: 0,
        sourceUrl: "https://www.wappalyzer.com/technologies/",
        sourceLabel: "Wappalyzer"
      });
    }
    return {
      signals,
      facts: [
        { label: "Technologies detected", value: detected.length, observedAt },
        { label: "High-confidence detections", value: detected.filter((d) => d.confidence === "high").length, observedAt },
        ...detected.slice(0, 10).map((d) => ({
          label: d.category.charAt(0).toUpperCase() + d.category.slice(1),
          value: d.name + (d.version ? ` ${d.version}` : ""),
          observedAt
        }))
      ],
      raw: { detected },
      category: "seo",
      source: {
        name: "Wappalyzer",
        homepage: "https://www.wappalyzer.com",
        citationUrl: "https://www.wappalyzer.com/technologies/",
        licenseNote: "Open-source core (GPL-3.0) · 3,000+ technologies · No API key"
      },
      durationMs: Date.now() - start
    };
  }
};
function detectWordPressCore(html) {
  if (!html) return { isWordPress: false, version: null };
  const isWordPress = /\/wp-content\//i.test(html) || /\/wp-includes\//i.test(html) || /<meta[^>]+generator[^>]+WordPress/i.test(html);
  if (!isWordPress) return { isWordPress: false, version: null };
  const gen = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']WordPress\s+([0-9]+\.[0-9]+(?:\.[0-9]+)?)["']/i);
  if (gen == null ? void 0 : gen[1]) return { isWordPress: true, version: gen[1] };
  const emoji = html.match(/wp-(?:emoji-release|embed)\.min\.js\?ver=([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i);
  if (emoji == null ? void 0 : emoji[1]) return { isWordPress: true, version: emoji[1] };
  const generic = html.match(/\/wp-includes\/[^"']+\?ver=([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i);
  if (generic == null ? void 0 : generic[1]) return { isWordPress: true, version: generic[1] };
  return { isWordPress: true, version: null };
}
function detectWordPressPlugins(html) {
  if (!html) return [];
  const found = /* @__PURE__ */ new Map();
  const re = /\/wp-content\/plugins\/([a-z0-9][a-z0-9-_]*)\/[^"'\s>]*?(?:\?ver=([0-9]+(?:\.[0-9]+)*(?:[-+][a-z0-9.-]+)?))?["'\s>]/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1].toLowerCase();
    if (found.has(slug)) {
      const existing = found.get(slug);
      if (!existing.version && m[2]) found.set(slug, { slug, version: m[2] });
      continue;
    }
    found.set(slug, { slug, version: m[2] ?? null });
  }
  return Array.from(found.values());
}
function detectWordPressThemes(html) {
  if (!html) return [];
  const found = /* @__PURE__ */ new Map();
  const re = /\/wp-content\/themes\/([a-z0-9][a-z0-9-_]*)\/[^"'\s>]*?(?:\?ver=([0-9]+(?:\.[0-9]+)*(?:[-+][a-z0-9.-]+)?))?["'\s>]/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1].toLowerCase();
    if (found.has(slug)) {
      const existing = found.get(slug);
      if (!existing.version && m[2]) found.set(slug, { slug, version: m[2] });
      continue;
    }
    found.set(slug, { slug, version: m[2] ?? null });
  }
  return Array.from(found.values());
}
function compareVersions(a, b) {
  const pa = (a.split(/[-+]/)[0] ?? "").split(".").map((n) => parseInt(n, 10));
  const pb = (b.split(/[-+]/)[0] ?? "").split(".").map((n) => parseInt(n, 10));
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return null;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const ai = pa[i] ?? 0;
    const bi = pb[i] ?? 0;
    if (ai < bi) return -1;
    if (ai > bi) return 1;
  }
  return 0;
}
function majorVersionsBehind(detected, latest) {
  const d = parseInt(detected.split(".")[0] ?? "0", 10);
  const l = parseInt(latest.split(".")[0] ?? "0", 10);
  if (Number.isNaN(d) || Number.isNaN(l)) return 0;
  return Math.max(0, l - d);
}
async function fetchLatestWpCore(signal) {
  var _a, _b, _c, _d;
  try {
    const res = await fetchWithProviderTimeout(
      "https://api.wordpress.org/core/version-check/1.7/",
      { headers: { "User-Agent": "ScanoraAI-Audit/1.0 (+https://scanoraai.com)" } },
      4e3,
      signal
    );
    if (!res.ok) return null;
    const json = await res.json();
    const v = ((_b = (_a = json.offers) == null ? void 0 : _a[0]) == null ? void 0 : _b.version) ?? ((_d = (_c = json.offers) == null ? void 0 : _c[0]) == null ? void 0 : _d.current) ?? null;
    return v ?? null;
  } catch {
    return null;
  }
}
async function fetchLatestPluginVersion(slug, signal) {
  try {
    const res = await fetchWithProviderTimeout(
      `https://api.wordpress.org/plugins/info/1.0/${encodeURIComponent(slug)}.json`,
      { headers: { "User-Agent": "ScanoraAI-Audit/1.0 (+https://scanoraai.com)" } },
      3e3,
      signal
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.error) return null;
    return typeof json.version === "string" ? json.version : null;
  } catch {
    return null;
  }
}
async function fetchLatestThemeVersion(slug, signal) {
  try {
    const url = `https://api.wordpress.org/themes/info/1.2/?action=theme_information&request[slug]=${encodeURIComponent(slug)}`;
    const res = await fetchWithProviderTimeout(
      url,
      { headers: { "User-Agent": "ScanoraAI-Audit/1.0 (+https://scanoraai.com)" } },
      3e3,
      signal
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.error) return null;
    return typeof json.version === "string" ? json.version : null;
  } catch {
    return null;
  }
}
function buildStackRows(core, plugins, themes) {
  const rows = [];
  if (core.isWordPress) {
    let status = "unknown";
    let majorBehind = 0;
    if (core.version && core.latest) {
      const cmp = compareVersions(core.version, core.latest);
      if (cmp === null) {
        status = "unverifiable";
      } else if (cmp < 0) {
        status = "outdated";
        majorBehind = majorVersionsBehind(core.version, core.latest);
      } else {
        status = "up-to-date";
      }
    } else if (!core.version) {
      status = "unverifiable";
    }
    rows.push({
      type: "core",
      slug: "wordpress",
      detectedVersion: core.version,
      latestVersion: core.latest,
      status,
      majorBehind
    });
  }
  for (const p of plugins) {
    let status = "unknown";
    let majorBehind = 0;
    if (p.detected && p.latest) {
      const cmp = compareVersions(p.detected, p.latest);
      if (cmp === null) status = "unverifiable";
      else if (cmp < 0) {
        status = "outdated";
        majorBehind = majorVersionsBehind(p.detected, p.latest);
      } else status = "up-to-date";
    } else if (!p.latest) {
      status = "unverifiable";
    } else {
      status = "unknown";
    }
    rows.push({
      type: "plugin",
      slug: p.slug,
      detectedVersion: p.detected,
      latestVersion: p.latest,
      status,
      majorBehind
    });
  }
  for (const t of themes) {
    let status = "unknown";
    let majorBehind = 0;
    if (t.detected && t.latest) {
      const cmp = compareVersions(t.detected, t.latest);
      if (cmp === null) status = "unverifiable";
      else if (cmp < 0) {
        status = "outdated";
        majorBehind = majorVersionsBehind(t.detected, t.latest);
      } else status = "up-to-date";
    } else if (!t.latest) {
      status = "unverifiable";
    } else {
      status = "unknown";
    }
    rows.push({
      type: "theme",
      slug: t.slug,
      detectedVersion: t.detected,
      latestVersion: t.latest,
      status,
      majorBehind
    });
  }
  return rows;
}
function rowsToSignals$1(rows) {
  const signals = [];
  const core = rows.find((r) => r.type === "core");
  if ((core == null ? void 0 : core.status) === "outdated" && core.detectedVersion && core.latestVersion) {
    const severe = core.majorBehind >= 2;
    signals.push({
      id: `wp-stack:core-outdated`,
      category: "seo",
      title: severe ? `WordPress core is ${core.majorBehind} major versions behind (${core.detectedVersion} → ${core.latestVersion})` : `WordPress core is outdated (${core.detectedVersion} → ${core.latestVersion})`,
      description: severe ? "Running multiple major versions behind exposes the site to known security issues that have been patched in newer releases. Search engines also penalize sites with stale technology stacks in their crawl budget allocation." : "A newer WordPress release is available. Update to receive the latest security patches and performance improvements.",
      severity: severe ? "Critical" : "Warning",
      impact: severe ? "High security risk + reduced crawl trust. Older cores have publicly disclosed vulnerabilities." : "Moderate security risk. Newer core releases include security and performance fixes.",
      detail: `Detected core version: ${core.detectedVersion}. Latest stable on wordpress.org: ${core.latestVersion}.`,
      fixTime: "15-30 min",
      scoreDeduction: severe ? 12 : 6,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: `Core version captured from served HTML (generator meta or wp-includes asset query string); latest version fetched from api.wordpress.org/core/version-check/1.7/.`,
      impactScore: severe ? 9 : 6,
      effortScore: 3,
      priorityScore: severe ? 9 : 6,
      sourceLabel: "WordPress.org Core API",
      sourceUrl: "https://api.wordpress.org/core/version-check/1.7/"
    });
  }
  const outdatedPlugins = rows.filter((r) => r.type === "plugin" && r.status === "outdated");
  const outdatedThemes = rows.filter((r) => r.type === "theme" && r.status === "outdated");
  if (outdatedPlugins.length > 0) {
    const severelyBehind = outdatedPlugins.filter((p) => p.majorBehind >= 2);
    const deduction = Math.min(
      12,
      severelyBehind.length * 4 + (outdatedPlugins.length - severelyBehind.length) * 2
    );
    const list = outdatedPlugins.slice(0, 8).map((p) => `${p.slug} (${p.detectedVersion} → ${p.latestVersion})`).join("; ");
    signals.push({
      id: `wp-stack:plugins-outdated`,
      category: "seo",
      title: `${outdatedPlugins.length} outdated WordPress plugin${outdatedPlugins.length === 1 ? "" : "s"} detected`,
      description: "Plugins are the most common WordPress attack vector. Each outdated plugin is a potential entry point for malware, defacement, and SEO spam injection. Update all plugins from the WordPress dashboard, then enable auto-updates where safe.",
      severity: severelyBehind.length > 0 ? "Critical" : "Warning",
      impact: "Direct security risk. Outdated plugins routinely appear in WPScan and CVE databases.",
      detail: list + (outdatedPlugins.length > 8 ? ` …and ${outdatedPlugins.length - 8} more` : ""),
      fixTime: outdatedPlugins.length <= 3 ? "10 min" : "20-30 min",
      scoreDeduction: deduction,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Plugin slugs detected from /wp-content/plugins/<slug>/ asset URLs in served HTML; versions cross-checked against api.wordpress.org/plugins/info/1.0/.",
      impactScore: severelyBehind.length > 0 ? 8 : 6,
      effortScore: 2,
      priorityScore: 8,
      sourceLabel: "WordPress.org Plugin Directory",
      sourceUrl: "https://wordpress.org/plugins/"
    });
  }
  if (outdatedThemes.length > 0) {
    const deduction = Math.min(8, outdatedThemes.length * 2);
    const list = outdatedThemes.map((t) => `${t.slug} (${t.detectedVersion} → ${t.latestVersion})`).join("; ");
    signals.push({
      id: `wp-stack:themes-outdated`,
      category: "seo",
      title: `${outdatedThemes.length} outdated WordPress theme${outdatedThemes.length === 1 ? "" : "s"} detected`,
      description: "Outdated themes ship with stale jQuery, deprecated PHP calls, and missing security headers. Update from Appearance → Themes, or switch to a maintained theme.",
      severity: "Warning",
      impact: "Moderate security risk + accumulating tech debt that hurts performance scores.",
      detail: list,
      fixTime: "10-15 min",
      scoreDeduction: deduction,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Theme slugs detected from /wp-content/themes/<slug>/ asset URLs; versions cross-checked against api.wordpress.org/themes/info/1.2/.",
      impactScore: 5,
      effortScore: 2,
      priorityScore: 6,
      sourceLabel: "WordPress.org Theme Directory",
      sourceUrl: "https://wordpress.org/themes/"
    });
  }
  if (signals.length === 0 && (core == null ? void 0 : core.status) === "up-to-date") {
    signals.push({
      id: "wp-stack:healthy",
      category: "seo",
      title: "WordPress stack is up to date",
      description: "Core, plugins, and themes are at the latest published versions on wordpress.org. Keep auto-updates enabled to maintain this.",
      severity: "Pass",
      impact: "Up-to-date stacks have measurably fewer security incidents and faster page loads.",
      detail: `Core ${core.detectedVersion} (latest: ${core.latestVersion}). All detected plugins/themes current.`,
      fixTime: "N/A",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Cross-checked against api.wordpress.org for core, plugins, and themes.",
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceLabel: "WordPress.org APIs"
    });
  }
  return signals;
}
const wpStackHealthProvider = {
  id: "wp-stack-health",
  name: "WordPress Stack Health",
  defaultTimeoutMs: 1e4,
  async run(url, probe, signal) {
    const start = Date.now();
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    if (!html) return null;
    const core = detectWordPressCore(html);
    if (!core.isWordPress) return null;
    const detectedPlugins = detectWordPressPlugins(html);
    const detectedThemes = detectWordPressThemes(html);
    const [latestCore, pluginLatest, themeLatest] = await Promise.all([
      fetchLatestWpCore(signal),
      Promise.all(
        detectedPlugins.map(async (p) => ({ slug: p.slug, latest: await fetchLatestPluginVersion(p.slug, signal) }))
      ),
      Promise.all(
        detectedThemes.map(async (t) => ({ slug: t.slug, latest: await fetchLatestThemeVersion(t.slug, signal) }))
      )
    ]);
    const pluginRows = detectedPlugins.map((p) => {
      var _a;
      return {
        slug: p.slug,
        detected: p.version,
        latest: ((_a = pluginLatest.find((x) => x.slug === p.slug)) == null ? void 0 : _a.latest) ?? null
      };
    });
    const themeRows = detectedThemes.map((t) => {
      var _a;
      return {
        slug: t.slug,
        detected: t.version,
        latest: ((_a = themeLatest.find((x) => x.slug === t.slug)) == null ? void 0 : _a.latest) ?? null
      };
    });
    const rows = buildStackRows(
      { isWordPress: core.isWordPress, version: core.version, latest: latestCore },
      pluginRows,
      themeRows
    );
    const signals = rowsToSignals$1(rows);
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const facts = rows.map((r) => ({
      label: `${r.type === "core" ? "WordPress core" : `${r.type} · ${r.slug}`}`,
      value: r.detectedVersion ? `${r.detectedVersion}${r.latestVersion ? ` (latest ${r.latestVersion}, ${r.status})` : ""}` : `(version not exposed) — ${r.status}`,
      observedAt
    }));
    return {
      signals,
      facts,
      raw: { rows, detectedPlugins, detectedThemes, core: { ...core, latest: latestCore } },
      category: "seo",
      source: {
        name: "WordPress.org Public APIs",
        homepage: "https://wordpress.org/",
        citationUrl: "https://api.wordpress.org/core/version-check/1.7/",
        licenseNote: "Free · No API key"
      },
      durationMs: Date.now() - start
    };
  }
};
const CWV_THRESHOLDS = {
  lcp: { good: 2500, poor: 4e3 },
  inp: { good: 200, poor: 500 },
  cls: { good: 0.1, poor: 0.25 },
  fcp: { good: 1800, poor: 3e3 }
};
function classify(metric, value) {
  const t = CWV_THRESHOLDS[metric];
  if (value <= t.good) return "good";
  if (value <= t.poor) return "needs-improvement";
  return "poor";
}
function fmtMs(v) {
  return `${Math.round(v).toLocaleString("en-US")}ms`;
}
function fmtCls(v) {
  return v.toFixed(3);
}
function buildCruxRows(crux) {
  if (!crux.available) return [];
  const rows = [];
  if (crux.lcpMs != null) {
    rows.push({
      metric: "LCP",
      display: fmtMs(crux.lcpMs),
      verdict: classify("lcp", crux.lcpMs),
      goodThreshold: "≤ 2.5s",
      poorThreshold: "> 4.0s"
    });
  }
  if (crux.inpMs != null) {
    rows.push({
      metric: "INP",
      display: fmtMs(crux.inpMs),
      verdict: classify("inp", crux.inpMs),
      goodThreshold: "≤ 200ms",
      poorThreshold: "> 500ms"
    });
  }
  if (crux.clsScore != null) {
    rows.push({
      metric: "CLS",
      display: fmtCls(crux.clsScore),
      verdict: classify("cls", crux.clsScore),
      goodThreshold: "≤ 0.10",
      poorThreshold: "> 0.25"
    });
  }
  if (crux.fcpMs != null) {
    rows.push({
      metric: "FCP",
      display: fmtMs(crux.fcpMs),
      verdict: classify("fcp", crux.fcpMs),
      goodThreshold: "≤ 1.8s",
      poorThreshold: "> 3.0s"
    });
  }
  return rows;
}
function rowsToSignals(rows, crux) {
  const signals = [];
  if (rows.length === 0) return signals;
  const allGood = rows.every((r) => r.verdict === "good");
  if (allGood) {
    signals.push({
      id: "crux:all-good",
      category: "performance",
      title: 'Real-user Core Web Vitals are all in the "good" range',
      description: "Real visitors on Chrome are experiencing fast loads, snappy interactions, and stable layouts — measured at the 75th percentile over the past 28 days. This is the field data Google uses to rank Core Web Vitals.",
      severity: "Pass",
      impact: "Strong signal for Search ranking and user satisfaction.",
      detail: rows.map((r) => `${r.metric}: ${r.display}`).join(" · "),
      fixTime: "0 min",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Metrics traced to populated percentile values in PageSpeed Insights `loadingExperience` (Chrome UX Report 28-day p75 over real user traffic).",
      impactScore: 8,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: "Chrome UX Report (28-day p75)",
      sourceUrl: `https://pagespeed.web.dev/`
    });
    return signals;
  }
  let totalDeduction = 0;
  const DEDUCTION_CAP = 20;
  for (const row of rows) {
    if (row.verdict === "good") continue;
    const isCwv = row.metric !== "FCP";
    let deduction;
    let severity;
    if (row.verdict === "poor") {
      deduction = isCwv ? 8 : 3;
      severity = isCwv ? "Critical" : "Warning";
    } else {
      deduction = isCwv ? 4 : 2;
      severity = "Warning";
    }
    const remaining = Math.max(0, DEDUCTION_CAP - totalDeduction);
    deduction = Math.min(deduction, remaining);
    totalDeduction += deduction;
    const fixGuides = {
      LCP: 'Optimize the LCP element: serve hero images as WebP/AVIF, use width/height attributes, preload above-fold images with `<link rel="preload">`, and reduce server response time via caching/CDN.',
      INP: "Reduce main-thread blocking: code-split heavy JS, defer third-party scripts, replace expensive event handlers with debounced or passive variants, and break up long tasks with requestIdleCallback.",
      CLS: "Reserve space for images and embeds with explicit width/height, avoid injecting content above existing content, and load fonts with font-display: optional or swap (with size-adjust).",
      FCP: "Reduce render-blocking resources: inline critical CSS, defer non-critical JS, preconnect to the most important origins, and serve compressed (br/gzip) HTML."
    };
    signals.push({
      id: `crux:${row.metric.toLowerCase()}-${row.verdict}`,
      category: "performance",
      title: row.verdict === "poor" ? `${row.metric} is poor for real users (${row.display})` : `${row.metric} needs improvement for real users (${row.display})`,
      description: fixGuides[row.metric] ?? "",
      severity,
      impact: row.verdict === "poor" ? `Real visitors experience this metric in the slowest tier. ${isCwv ? "Hurts Core Web Vitals ranking signals directly." : "Hurts perceived speed."}` : `Real visitors experience this metric below the "good" threshold. ${isCwv ? 'Failing to clear "good" caps your CWV pass rate.' : ""}`,
      detail: `Field p75 from Chrome UX Report (28 days): ${row.display}. Good: ${row.goodThreshold}. Poor: ${row.poorThreshold}.`,
      fixTime: row.metric === "CLS" ? "20-60 min" : row.metric === "INP" ? "1-3 hours" : "30-90 min",
      scoreDeduction: deduction,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Value taken directly from `loadingExperience.metrics.<metric>.percentile` in the PageSpeed Insights API response, which mirrors the public Chrome UX Report.",
      impactScore: row.verdict === "poor" ? isCwv ? 9 : 5 : isCwv ? 6 : 4,
      effortScore: row.metric === "INP" ? 6 : row.metric === "LCP" ? 5 : 3,
      priorityScore: row.verdict === "poor" ? 9 : 6,
      sourceLabel: "Chrome UX Report (28-day p75)",
      sourceUrl: "https://pagespeed.web.dev/"
    });
  }
  return signals;
}
function buildFacts(rows) {
  const observedAt = (/* @__PURE__ */ new Date()).toISOString();
  return rows.map((r) => ({
    label: `${r.metric} (p75, real users)`,
    value: r.display,
    observedAt
  }));
}
const cruxFieldProvider = {
  id: "crux-field",
  name: "Chrome UX Report (Field)",
  defaultTimeoutMs: 1e3,
  // pure-CPU, no network — generous timeout
  async run(_url, probe, _signal) {
    var _a;
    const started = Date.now();
    const crux = (_a = probe == null ? void 0 : probe.lighthouse) == null ? void 0 : _a.crux;
    if (!crux || !crux.available) return null;
    const rows = buildCruxRows(crux);
    if (rows.length === 0) return null;
    const signals = rowsToSignals(rows);
    const facts = buildFacts(rows);
    const goodCount = rows.filter((r) => r.verdict === "good").length;
    const totalCount = rows.length;
    const summary = `${goodCount}/${totalCount} metrics in the "good" range`;
    const ratio = totalCount > 0 ? goodCount / totalCount : 0;
    const letter = ratio >= 1 ? "A" : ratio >= 0.75 ? "B" : ratio >= 0.5 ? "C" : ratio >= 0.25 ? "D" : "F";
    return {
      signals,
      facts,
      grade: { letter, summary },
      raw: { crux, rows },
      category: "performance",
      source: {
        name: "Chrome UX Report",
        homepage: "https://developer.chrome.com/docs/crux",
        citationUrl: "https://pagespeed.web.dev/",
        licenseNote: "Free · Public dataset · No API key"
      },
      durationMs: Date.now() - started
    };
  }
};
function daysUntil(notAfter) {
  const expiry = notAfter instanceof Date ? notAfter : new Date(notAfter);
  if (Number.isNaN(expiry.getTime())) return Infinity;
  const now = Date.now();
  return Math.floor((expiry.getTime() - now) / 864e5);
}
function detectMixedContent(html, maxExamples = 5) {
  if (!html) return [];
  const examples = /* @__PURE__ */ new Set();
  const re = /(?:src|href)\s*=\s*["'](http:\/\/(?!localhost|127\.0\.0\.1)[^"']+)["']/gi;
  let m;
  while ((m = re.exec(html)) !== null && examples.size < maxExamples) {
    examples.add(m[1]);
  }
  return [...examples];
}
async function probeTlsCert(host, port = 443, timeoutMs = 5e3) {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (v) => {
      if (settled) return;
      settled = true;
      resolve(v);
    };
    const socket = tls.connect(
      {
        host,
        port,
        servername: host,
        // We DON'T set rejectUnauthorized: false — we *want* to know whether
        // the cert is trusted. But we also handle the error path manually.
        rejectUnauthorized: false,
        timeout: timeoutMs
      },
      () => {
        var _a, _b;
        try {
          const cert = socket.getPeerCertificate(false);
          if (!cert || Object.keys(cert).length === 0) {
            finish(null);
            socket.destroy();
            return;
          }
          const subject = ((_a = cert.subject) == null ? void 0 : _a.CN) ?? "";
          const issuer = cert.issuer;
          const issuerName = (issuer == null ? void 0 : issuer.O) ?? (issuer == null ? void 0 : issuer.CN) ?? "Unknown";
          const selfSigned = JSON.stringify(cert.subject) === JSON.stringify(cert.issuer);
          const validTo = cert.valid_to ?? "";
          const validFrom = cert.valid_from ?? "";
          const daysRemaining = validTo ? daysUntil(validTo) : Infinity;
          const authError = socket.authorizationError;
          const hostnameMatches = socket.authorized || ((_b = authError == null ? void 0 : authError.message) == null ? void 0 : _b.toUpperCase()) !== "ERR_TLS_CERT_ALTNAME_INVALID";
          finish({
            subject,
            issuer: issuerName,
            validTo,
            validFrom,
            daysRemaining,
            selfSigned,
            hostnameMatches
          });
        } catch {
          finish(null);
        } finally {
          socket.destroy();
        }
      }
    );
    socket.on("error", () => finish(null));
    socket.on("timeout", () => {
      finish(null);
      socket.destroy();
    });
  });
}
function certToSignals(cert, mixedContent) {
  const signals = [];
  if (cert.daysRemaining < 0) {
    signals.push({
      id: "tls:cert-expired",
      category: "seo",
      title: `TLS certificate has expired (${Math.abs(cert.daysRemaining)} days ago)`,
      description: "The site is serving an expired certificate. Modern browsers block visitors entirely with a full-page interstitial, and search engines drop expired-cert sites from indexes. Renew immediately via your hosting/CDN provider.",
      severity: "Critical",
      impact: "Site is effectively offline for most users and will be deindexed.",
      detail: `Issued by ${cert.issuer}. Expired ${cert.validTo}.`,
      fixTime: "15-30 min",
      scoreDeduction: 20,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: `Read directly from the peer certificate's valid_to field via Node's tls.connect().`,
      impactScore: 10,
      effortScore: 3,
      priorityScore: 10,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`
    });
  } else if (cert.daysRemaining <= 7) {
    signals.push({
      id: "tls:cert-expiring-urgent",
      category: "seo",
      title: `TLS certificate expires in ${cert.daysRemaining} day${cert.daysRemaining === 1 ? "" : "s"}`,
      description: "Renewal is overdue. Most CAs (Let's Encrypt, ZeroSSL) require 1-3 days of lead time. Configure auto-renewal or renew manually now.",
      severity: "Critical",
      impact: "Imminent site outage when cert expires.",
      detail: `Issued by ${cert.issuer}. Expires ${cert.validTo}.`,
      fixTime: "15 min",
      scoreDeduction: 12,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Cert expiry from peer certificate.",
      impactScore: 10,
      effortScore: 2,
      priorityScore: 10,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`
    });
  } else if (cert.daysRemaining <= 30) {
    signals.push({
      id: "tls:cert-expiring-soon",
      category: "seo",
      title: `TLS certificate expires in ${cert.daysRemaining} days`,
      description: "Plan renewal now to avoid an emergency in the final week. Most production sites use 90-day Let's Encrypt certs with cron-driven renewal.",
      severity: "Warning",
      impact: "Risk of unplanned outage if renewal slips.",
      detail: `Issued by ${cert.issuer}. Expires ${cert.validTo}.`,
      fixTime: "15 min",
      scoreDeduction: 4,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Cert expiry from peer certificate.",
      impactScore: 5,
      effortScore: 2,
      priorityScore: 5,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`
    });
  }
  if (cert.selfSigned) {
    signals.push({
      id: "tls:self-signed",
      category: "seo",
      title: "TLS certificate is self-signed",
      description: "Self-signed certs trigger full-page browser warnings. They are appropriate for internal/staging hosts but never for production. Issue a free certificate from Let's Encrypt or your CDN.",
      severity: "Critical",
      impact: "Browsers block visitors with security warnings; deindexed by search engines.",
      detail: `Issuer == Subject ("${cert.subject}").`,
      fixTime: "20 min",
      scoreDeduction: 15,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Subject equals Issuer in the peer certificate.",
      impactScore: 10,
      effortScore: 3,
      priorityScore: 10,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: `https://letsencrypt.org/getting-started/`
    });
  }
  if (!cert.hostnameMatches && !cert.selfSigned) {
    signals.push({
      id: "tls:hostname-mismatch",
      category: "seo",
      title: "TLS certificate does not cover this hostname",
      description: `The certificate is valid but its Subject/SAN doesn't list the audited hostname. Browsers will show a "your connection is not private" warning. Reissue with the correct SAN entries.`,
      severity: "Critical",
      impact: "Browser warnings; deindexed by search engines.",
      detail: `Cert subject CN: "${cert.subject}".`,
      fixTime: "15-30 min",
      scoreDeduction: 12,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Node TLS verifier returned ERR_TLS_CERT_ALTNAME_INVALID.",
      impactScore: 9,
      effortScore: 3,
      priorityScore: 9,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(cert.subject)}`
    });
  }
  if (mixedContent.length > 0) {
    const sample = mixedContent.slice(0, 3).join(", ");
    signals.push({
      id: "tls:mixed-content",
      category: "seo",
      title: `${mixedContent.length} mixed-content reference${mixedContent.length === 1 ? "" : "s"} on an https:// page`,
      description: "The page is served over HTTPS but loads resources over plain HTTP. Browsers block active mixed content (scripts, stylesheets, iframes) and downgrade the lock icon. Replace http:// with https:// or protocol-relative // for all asset URLs.",
      severity: "Warning",
      impact: "Broken layout/behavior in modern browsers + reduced SEO trust signal.",
      detail: `Examples: ${sample}${mixedContent.length > 3 ? "…" : ""}`,
      fixTime: "15-45 min",
      scoreDeduction: 6,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Detected via regex over served HTML — every example is a literal http:// URL in src= or href=.",
      impactScore: 6,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: "In-process HTML scan",
      sourceUrl: "https://web.dev/articles/what-is-mixed-content"
    });
  }
  if (signals.length === 0) {
    signals.push({
      id: "tls:healthy",
      category: "seo",
      title: "TLS certificate is healthy",
      description: `Certificate from ${cert.issuer} is valid for ${cert.daysRemaining} more days, covers the audited hostname, and the page contains no mixed-content references.`,
      severity: "Pass",
      impact: "Strong security trust signal.",
      detail: `Issuer: ${cert.issuer}. Valid until: ${cert.validTo}.`,
      fixTime: "0 min",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "TLS handshake succeeded; cert valid; no http:// resources in HTML.",
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: "TLS handshake (in-process)",
      sourceUrl: "https://web.dev/articles/why-https-matters"
    });
  }
  return signals;
}
const tlsCertHealthProvider = {
  id: "tls-cert-health",
  name: "TLS Certificate Health",
  defaultTimeoutMs: 6e3,
  async run(url, probe, signal) {
    const started = Date.now();
    if ((probe == null ? void 0 : probe.hasHttps) === false) return null;
    let host;
    try {
      host = new URL(url).hostname;
    } catch {
      return null;
    }
    if (!host) return null;
    if (signal.aborted) return null;
    const cert = await probeTlsCert(host, 443, 5e3);
    if (!cert) return null;
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    const mixed = detectMixedContent(html);
    const signals = certToSignals(cert, mixed);
    const facts = [
      { label: "Cert issuer", value: cert.issuer, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
      { label: "Days until expiry", value: Number.isFinite(cert.daysRemaining) ? cert.daysRemaining : "unknown", observedAt: (/* @__PURE__ */ new Date()).toISOString() },
      { label: "Mixed-content references", value: mixed.length, observedAt: (/* @__PURE__ */ new Date()).toISOString() }
    ];
    return {
      signals,
      facts,
      raw: { cert, mixedContent: mixed },
      category: "security",
      source: {
        name: "TLS Certificate Health",
        homepage: "https://nodejs.org/api/tls.html",
        citationUrl: `https://www.ssllabs.com/ssltest/analyze.html?d=${encodeURIComponent(host)}`,
        licenseNote: "Free · In-process · No API key"
      },
      durationMs: Date.now() - started
    };
  }
};
const DOH_ENDPOINT = "https://cloudflare-dns.com/dns-query";
async function dohQuery(name, type, outerSignal, timeoutMs = 4e3) {
  try {
    const url = `${DOH_ENDPOINT}?name=${encodeURIComponent(name)}&type=${type}`;
    const res = await fetchWithProviderTimeout(
      url,
      { headers: { Accept: "application/dns-json" } },
      timeoutMs,
      outerSignal
    );
    if (!res.ok) return null;
    const json = await res.json();
    if (json.Status !== 0) return json.Answer ?? [];
    return json.Answer ?? [];
  } catch {
    return null;
  }
}
function analyzeSpf(txtRecords) {
  const stripped = txtRecords.map((r) => r.data.replace(/^"|"$/g, "").replace(/""/g, ""));
  const spfLine = stripped.find((s) => /^v=spf1\b/i.test(s));
  if (!spfLine) return { present: false, policy: "unknown", rawRecord: null };
  let policy = "unknown";
  if (/-all\b/.test(spfLine)) policy = "fail";
  else if (/~all\b/.test(spfLine)) policy = "softfail";
  else if (/\?all\b/.test(spfLine)) policy = "neutral";
  else if (/\+all\b/.test(spfLine)) policy = "pass";
  return { present: true, policy, rawRecord: spfLine };
}
function analyzeDmarc(txtRecords) {
  const stripped = txtRecords.map((r) => r.data.replace(/^"|"$/g, "").replace(/""/g, ""));
  const dmarcLine = stripped.find((s) => /^v=DMARC1\b/i.test(s));
  if (!dmarcLine) return { present: false, policy: "unknown", pct: 0, rawRecord: null };
  const pMatch = dmarcLine.match(/\bp=(none|quarantine|reject)\b/i);
  const pctMatch = dmarcLine.match(/\bpct=(\d{1,3})\b/i);
  return {
    present: true,
    policy: ((pMatch == null ? void 0 : pMatch[1]) ?? "unknown").toLowerCase(),
    pct: pctMatch ? Math.min(100, Number(pctMatch[1])) : 100,
    rawRecord: dmarcLine
  };
}
function bundleToSignals(b) {
  const signals = [];
  if (!b.spf.present) {
    signals.push({
      id: "dns:spf-missing",
      category: "seo",
      title: "SPF record is missing",
      description: "Without SPF, mail you send from this domain can be spoofed by anyone, and Gmail/Yahoo (post-Feb 2024) will reject or junk bulk mail. Add a TXT record at the apex with `v=spf1 include:<your-mail-host> -all`.",
      severity: "Warning",
      impact: "Reduced email deliverability; spoofing risk.",
      detail: `No TXT record starting with "v=spf1" found at ${b.hostname}.`,
      fixTime: "10 min",
      scoreDeduction: 6,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: `TXT lookup at ${b.hostname} returned no v=spf1 record (Cloudflare DoH).`,
      impactScore: 7,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`
    });
  } else if (b.spf.policy === "pass") {
    signals.push({
      id: "dns:spf-open-relay",
      category: "seo",
      title: "SPF record ends with `+all` — anyone can send mail as your domain",
      description: "Your SPF allows ALL senders to claim your domain. This is functionally worse than no SPF at all. Replace `+all` with `-all` (hard fail) or `~all` (soft fail).",
      severity: "Critical",
      impact: "Severe spoofing risk; bulk-sender authentication failures.",
      detail: b.spf.rawRecord ?? "",
      fixTime: "5 min",
      scoreDeduction: 10,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: 'Final mechanism in v=spf1 record literally reads "+all".',
      impactScore: 9,
      effortScore: 1,
      priorityScore: 10,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=spf%3a${encodeURIComponent(b.hostname)}`
    });
  }
  if (!b.dmarc.present) {
    signals.push({
      id: "dns:dmarc-missing",
      category: "seo",
      title: "DMARC record is missing",
      description: "DMARC tells receiving servers what to do with mail that fails SPF/DKIM checks. Without it you get no spoofing protection AND no aggregate reports. Add a TXT record at `_dmarc.<your-domain>` starting with `v=DMARC1; p=none; rua=mailto:dmarc@<your-domain>;` to begin in monitoring mode.",
      severity: "Warning",
      impact: "No spoofing enforcement; bulk senders may reject mail.",
      detail: `No TXT record starting with "v=DMARC1" found at _dmarc.${b.hostname}.`,
      fixTime: "15 min",
      scoreDeduction: 4,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: `TXT lookup at _dmarc.${b.hostname} returned no v=DMARC1 record.`,
      impactScore: 6,
      effortScore: 2,
      priorityScore: 6,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3a${encodeURIComponent(b.hostname)}`
    });
  } else if (b.dmarc.policy === "none" && b.hasMx) {
    signals.push({
      id: "dns:dmarc-monitor-only",
      category: "seo",
      title: "DMARC policy is `p=none` — monitoring only, no enforcement",
      description: "You have a DMARC record but it doesn't reject or quarantine spoofed mail. Once you've reviewed your aggregate reports for legitimate senders, escalate to `p=quarantine` then `p=reject`.",
      severity: "Warning",
      impact: "Spoofed mail is not actually being blocked.",
      detail: b.dmarc.rawRecord ?? "",
      fixTime: "10 min (after report review)",
      scoreDeduction: 2,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: 'DMARC policy tag p= literally reads "none".',
      impactScore: 4,
      effortScore: 3,
      priorityScore: 4,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: `https://mxtoolbox.com/SuperTool.aspx?action=dmarc%3a${encodeURIComponent(b.hostname)}`
    });
  }
  if (!b.hasCaa) {
    signals.push({
      id: "dns:caa-missing",
      category: "seo",
      title: "No CAA records found",
      description: 'CAA records pin which certificate authorities can issue certs for your domain. Without them, ANY public CA will issue. Add a CAA record like `0 issue "letsencrypt.org"` to lock issuance to your real CA.',
      severity: "Warning",
      impact: "Reduced defense against unauthorized cert issuance attacks.",
      detail: `No CAA records returned for ${b.hostname}.`,
      fixTime: "5 min",
      scoreDeduction: 1,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "CAA lookup returned no records.",
      impactScore: 3,
      effortScore: 1,
      priorityScore: 4,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: `https://sslmate.com/caa/?domain=${encodeURIComponent(b.hostname)}`
    });
  }
  if (!b.hasIpv6) {
    signals.push({
      id: "dns:ipv6-missing",
      category: "seo",
      title: "No IPv6 (AAAA) record",
      description: "IPv6 is now ~45% of global traffic. AAAA-less domains add a small but measurable latency hit for IPv6-first users (mobile carriers, parts of APAC) and are a minor modernization signal. Most CDNs (Cloudflare, Fastly, CloudFront) provide AAAA at no cost.",
      severity: "Warning",
      impact: "Minor latency for IPv6 visitors; small modernization gap.",
      detail: `No AAAA records for ${b.hostname}.`,
      fixTime: "CDN-dependent",
      scoreDeduction: 1,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "AAAA lookup returned no records.",
      impactScore: 2,
      effortScore: 4,
      priorityScore: 2,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: "https://web.dev/articles/ipv6"
    });
  }
  if (signals.length === 0) {
    signals.push({
      id: "dns:healthy",
      category: "seo",
      title: "DNS hygiene is in good shape",
      description: `SPF (${b.spf.policy}), DMARC (p=${b.dmarc.policy}), CAA, and AAAA records are all present.`,
      severity: "Pass",
      impact: "Strong deliverability + security posture.",
      detail: `IPv4: ${b.ipv4Count}, IPv6: ${b.hasIpv6 ? "yes" : "no"}, MX: ${b.hasMx ? "yes" : "no"}, CAA: yes, SPF: ${b.spf.policy}, DMARC: ${b.dmarc.policy}.`,
      fixTime: "0 min",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "All checked DNS records present and well-formed.",
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: "Cloudflare DoH",
      sourceUrl: "https://1.1.1.1/dns/"
    });
  }
  return signals;
}
const dnsHealthProvider = {
  id: "dns-health",
  name: "DNS Health",
  defaultTimeoutMs: 8e3,
  async run(url, _probe, signal) {
    const started = Date.now();
    let hostname;
    try {
      hostname = new URL(url).hostname;
    } catch {
      return null;
    }
    if (!hostname) return null;
    if (signal.aborted) return null;
    const [aRecs, aaaaRecs, mxRecs, txtApex, txtDmarc, caaRecs] = await Promise.all([
      dohQuery(hostname, "A", signal),
      dohQuery(hostname, "AAAA", signal),
      dohQuery(hostname, "MX", signal),
      dohQuery(hostname, "TXT", signal),
      dohQuery(`_dmarc.${hostname}`, "TXT", signal),
      dohQuery(hostname, "CAA", signal)
    ]);
    if (aRecs === null) return null;
    const bundle = {
      hostname,
      hasIpv4: aRecs.length > 0,
      hasIpv6: ((aaaaRecs == null ? void 0 : aaaaRecs.length) ?? 0) > 0,
      hasMx: ((mxRecs == null ? void 0 : mxRecs.length) ?? 0) > 0,
      hasCaa: ((caaRecs == null ? void 0 : caaRecs.length) ?? 0) > 0,
      spf: analyzeSpf(txtApex ?? []),
      dmarc: analyzeDmarc(txtDmarc ?? []),
      ipv4Count: aRecs.length,
      mxRecords: (mxRecs ?? []).map((r) => r.data)
    };
    const signals = bundleToSignals(bundle);
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const facts = [
      { label: "IPv4 records", value: bundle.ipv4Count, observedAt },
      { label: "IPv6 (AAAA)", value: bundle.hasIpv6, observedAt },
      { label: "MX records", value: bundle.hasMx ? bundle.mxRecords.length : 0, observedAt },
      { label: "SPF policy", value: bundle.spf.present ? bundle.spf.policy : "missing", observedAt },
      { label: "DMARC policy", value: bundle.dmarc.present ? bundle.dmarc.policy : "missing", observedAt },
      { label: "CAA pinned", value: bundle.hasCaa, observedAt }
    ];
    return {
      signals,
      facts,
      raw: bundle,
      category: "seo",
      source: {
        name: "Cloudflare DNS-over-HTTPS",
        homepage: "https://1.1.1.1/dns/",
        citationUrl: `https://mxtoolbox.com/SuperTool.aspx?action=mx%3a${encodeURIComponent(hostname)}`,
        licenseNote: "Free · Public DoH · No API key"
      },
      durationMs: Date.now() - started
    };
  }
};
function extractImgTags(html) {
  if (!html || typeof html !== "string") return [];
  const tags = [];
  const tagRe = /<img\b([^>]*)>/gi;
  let m;
  while ((m = tagRe.exec(html)) !== null) {
    const inner = m[1] ?? "";
    const src = readAttr(inner, "src") ?? readAttr(inner, "data-src") ?? "";
    const widthAttr = readAttr(inner, "width");
    const heightAttr = readAttr(inner, "height");
    const styleAttr = readAttr(inner, "style") ?? "";
    const hasStyleWidth = /\bwidth\s*:/i.test(styleAttr);
    const hasStyleHeight = /\bheight\s*:/i.test(styleAttr);
    const loadingValue = readAttr(inner, "loading");
    const fetchpriorityValue = readAttr(inner, "fetchpriority");
    tags.push({
      raw: m[0],
      src,
      hasWidth: !!widthAttr || hasStyleWidth,
      hasHeight: !!heightAttr || hasStyleHeight,
      hasLoading: loadingValue !== null,
      loadingValue,
      hasFetchpriority: fetchpriorityValue !== null,
      fetchpriorityValue,
      extension: detectExtension(src)
    });
  }
  return tags;
}
function readAttr(inner, name) {
  const re = new RegExp(
    `\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`,
    "i"
  );
  const m = inner.match(re);
  if (m) return (m[1] ?? m[2] ?? m[3] ?? "").trim();
  const bare = new RegExp(`\\b${name}\\b(?!\\s*=)`, "i");
  return bare.test(inner) ? "" : null;
}
function detectExtension(src) {
  if (!src) return null;
  const cleaned = src.split("#")[0].split("?")[0];
  const lastDot = cleaned.lastIndexOf(".");
  const lastSlash = cleaned.lastIndexOf("/");
  if (lastDot <= lastSlash) return null;
  return cleaned.slice(lastDot + 1).toLowerCase();
}
const LEGACY_FORMATS = /* @__PURE__ */ new Set(["jpg", "jpeg", "png", "gif"]);
const MODERN_FORMATS = /* @__PURE__ */ new Set(["webp", "avif"]);
function analyzeImages(tags) {
  const result = {
    total: tags.length,
    missingDimensions: 0,
    missingLazy: 0,
    legacyCount: 0,
    modernCount: 0,
    svgCount: 0,
    unknownCount: 0,
    highPriorityCount: 0,
    missingDimensionsExamples: [],
    legacyFormatExamples: []
  };
  for (let i = 0; i < tags.length; i++) {
    const t = tags[i];
    if (!t.hasWidth || !t.hasHeight) {
      result.missingDimensions++;
      if (result.missingDimensionsExamples.length < 5 && t.src) {
        result.missingDimensionsExamples.push(t.src);
      }
    }
    if (i >= 3) {
      const lv = (t.loadingValue ?? "").toLowerCase();
      if (lv !== "lazy") {
        result.missingLazy++;
      }
    }
    const ext = t.extension;
    if (!ext) {
      result.unknownCount++;
    } else if (ext === "svg") {
      result.svgCount++;
    } else if (LEGACY_FORMATS.has(ext)) {
      result.legacyCount++;
      if (result.legacyFormatExamples.length < 5 && t.src) {
        result.legacyFormatExamples.push(t.src);
      }
    } else if (MODERN_FORMATS.has(ext)) {
      result.modernCount++;
    } else {
      result.unknownCount++;
    }
    if ((t.fetchpriorityValue ?? "").toLowerCase() === "high") {
      result.highPriorityCount++;
    }
  }
  return result;
}
function imagesToSignals(analysis) {
  const signals = [];
  if (analysis.total === 0) return signals;
  if (analysis.missingDimensions > 0) {
    const perImage = 1;
    const deduction = Math.min(10, analysis.missingDimensions * perImage);
    const sample = analysis.missingDimensionsExamples.join("; ");
    signals.push({
      id: "image-audit:missing-dimensions",
      category: "performance",
      title: `${analysis.missingDimensions} of ${analysis.total} images missing width/height attributes`,
      description: `Images without explicit width and height (or CSS aspect-ratio) cause Cumulative Layout Shift — the browser cannot reserve layout space, so content jumps when the image loads. CLS is a Core Web Vitals ranking signal. Add width="..." and height="..." attributes set to the image's intrinsic pixel dimensions; CSS can still resize them.`,
      severity: "Warning",
      impact: "Cumulative Layout Shift increases, which directly degrades the CLS Core Web Vital and search ranking signal.",
      detail: sample ? `Examples: ${sample}${analysis.missingDimensions > 5 ? ` …and ${analysis.missingDimensions - 5} more` : ""}` : `${analysis.missingDimensions} images affected.`,
      fixTime: "1-2 min per image",
      scoreDeduction: deduction,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Counted directly from the served HTML — every <img> tag was scanned for width/height attributes and inline-style equivalents.",
      impactScore: 6,
      effortScore: 2,
      priorityScore: 7,
      sourceLabel: "Image audit (HTML)",
      sourceUrl: "https://web.dev/articles/optimize-cls"
    });
  }
  if (analysis.total >= 4 && analysis.missingLazy > 0) {
    const perImage = 1;
    const deduction = Math.min(6, analysis.missingLazy * perImage);
    signals.push({
      id: "image-audit:missing-lazy-load",
      category: "performance",
      title: `${analysis.missingLazy} below-the-fold image${analysis.missingLazy === 1 ? "" : "s"} not lazy-loaded`,
      description: 'Native lazy-loading defers off-screen images until the user scrolls toward them, saving bandwidth and improving LCP. Add loading="lazy" to every <img> below the fold. Keep the first 1-3 images (the LCP candidate and any hero images) without it — lazy-loading those would slow the perceived-load time.',
      severity: "Warning",
      impact: "Wasted bandwidth on initial page load and slower Largest Contentful Paint, especially on mobile networks.",
      detail: `${analysis.missingLazy} of ${analysis.total} images (positions 4+) are missing loading="lazy". Native lazy-loading is supported in every modern browser since 2022.`,
      fixTime: "< 1 min per image",
      scoreDeduction: deduction,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: 'Each <img> after the third was scanned for the loading="lazy" attribute. The first three are intentionally exempted as likely above-the-fold.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 6,
      sourceLabel: "Image audit (HTML)",
      sourceUrl: "https://web.dev/articles/browser-level-image-lazy-loading"
    });
  }
  if (analysis.legacyCount >= 3 && analysis.legacyCount >= analysis.total / 2) {
    const sample = analysis.legacyFormatExamples.join("; ");
    signals.push({
      id: "image-audit:legacy-formats",
      category: "performance",
      title: `${analysis.legacyCount} of ${analysis.total} images served as legacy formats (JPG/PNG/GIF)`,
      description: "Modern image formats compress better at the same visual quality: WebP saves ~25-35%, AVIF ~50% versus JPG/PNG. Serve modern formats with a <picture> fallback so older browsers still get JPG/PNG. We do not estimate exact byte savings here — Lighthouse measures real bytes — but converting bulk legacy images is one of the highest-leverage performance wins.",
      severity: "Warning",
      impact: "Slower page loads, higher bandwidth costs, and reduced LCP — especially on image-heavy pages.",
      detail: sample ? `Legacy examples: ${sample}${analysis.legacyCount > 5 ? ` …and ${analysis.legacyCount - 5} more` : ""}` : `${analysis.legacyCount} legacy-format images detected.`,
      fixTime: "15-30 min batch (CDN auto-conversion) or 1-2 min per image manually",
      scoreDeduction: 5,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Format counted from the file extension in each <img src>. SVGs and modern formats (webp/avif) are excluded from this count.",
      impactScore: 6,
      effortScore: 3,
      priorityScore: 6,
      sourceLabel: "Image audit (HTML)",
      sourceUrl: "https://web.dev/articles/serve-images-webp"
    });
  }
  if (analysis.highPriorityCount > 1) {
    signals.push({
      id: "image-audit:multiple-fetchpriority-high",
      category: "performance",
      title: `${analysis.highPriorityCount} images marked fetchpriority="high"`,
      description: 'fetchpriority="high" tells the browser to prioritize an image — typically the LCP candidate. When multiple images carry the same hint, the browser cannot tell which one is the real LCP, and the priority signal is effectively wasted. Keep fetchpriority="high" on at most one image (your LCP candidate).',
      severity: "Warning",
      impact: "Wasted priority hint reduces effectiveness of LCP optimization.",
      detail: `${analysis.highPriorityCount} images carry fetchpriority="high". Only one image (the LCP candidate) should carry this hint.`,
      fixTime: "2-5 min",
      scoreDeduction: 3,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Counted directly from fetchpriority attributes in the served HTML.",
      impactScore: 4,
      effortScore: 1,
      priorityScore: 5,
      sourceLabel: "Image audit (HTML)",
      sourceUrl: "https://web.dev/articles/fetch-priority"
    });
  }
  if (signals.length === 0 && analysis.total >= 5 && analysis.missingDimensions === 0 && analysis.missingLazy === 0 && analysis.legacyCount < analysis.total / 2 && analysis.highPriorityCount <= 1) {
    signals.push({
      id: "image-audit:healthy",
      category: "performance",
      title: `All ${analysis.total} images use modern best practices`,
      description: `Every image carries width/height attributes, below-the-fold images use native lazy-loading, modern formats (WebP/AVIF) outweigh legacy formats, and fetchpriority is used sparingly. This combination keeps CLS low and LCP fast.`,
      severity: "Pass",
      impact: "Good Core Web Vitals contribution from image delivery.",
      detail: `${analysis.modernCount} modern · ${analysis.legacyCount} legacy · ${analysis.svgCount} SVG`,
      fixTime: "0 min",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "All <img> tags pass the four image-hygiene checks: dimensions, lazy-load, format, fetchpriority.",
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: "Image audit (HTML)",
      sourceUrl: "https://web.dev/articles/optimize-cls"
    });
  }
  return signals;
}
const imageAuditProvider = {
  id: "image-audit",
  name: "Image Audit",
  defaultTimeoutMs: 1e3,
  // pure CPU on already-fetched HTML
  async run(_url, probe, _signal) {
    const started = Date.now();
    const html = probe == null ? void 0 : probe.rawHtml;
    if (!html || typeof html !== "string" || html.length === 0) {
      return null;
    }
    const tags = extractImgTags(html);
    if (tags.length === 0) {
      return null;
    }
    const analysis = analyzeImages(tags);
    const signals = imagesToSignals(analysis);
    return {
      signals,
      facts: [
        { label: "Images on page", value: analysis.total, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: "Missing width/height", value: analysis.missingDimensions, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: "Below-fold without lazy-load", value: analysis.missingLazy, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: "Legacy format (jpg/png/gif)", value: analysis.legacyCount, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: "Modern format (webp/avif)", value: analysis.modernCount, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: "SVG images", value: analysis.svgCount, observedAt: (/* @__PURE__ */ new Date()).toISOString() },
        { label: 'fetchpriority="high" count', value: analysis.highPriorityCount, observedAt: (/* @__PURE__ */ new Date()).toISOString() }
      ],
      raw: analysis,
      category: "performance",
      source: {
        name: "Image Audit",
        homepage: "https://web.dev/articles/optimize-cls",
        citationUrl: "https://web.dev/articles/optimize-cls",
        licenseNote: "Free · Pure HTML analysis · No API key"
      },
      durationMs: Date.now() - started
    };
  }
};
function parseCdxResponse(raw, now = /* @__PURE__ */ new Date()) {
  const empty = {
    firstSeen: null,
    lastSeen: null,
    snapshotCount: 0,
    domainAgeDays: null,
    daysSinceLastSnapshot: null
  };
  if (!Array.isArray(raw) || raw.length < 2) return empty;
  const header = raw[0];
  if (!Array.isArray(header)) return empty;
  const tsIdx = header.findIndex(
    (col) => typeof col === "string" && col.toLowerCase() === "timestamp"
  );
  if (tsIdx < 0) return empty;
  const timestamps = [];
  for (let i = 1; i < raw.length; i++) {
    const row = raw[i];
    if (!Array.isArray(row)) continue;
    const ts = row[tsIdx];
    if (typeof ts !== "string") continue;
    const epoch = waybackTsToEpoch(ts);
    if (epoch !== null) timestamps.push(epoch);
  }
  if (timestamps.length === 0) return empty;
  timestamps.sort((a, b) => a - b);
  const firstEpoch = timestamps[0];
  const lastEpoch = timestamps[timestamps.length - 1];
  const nowMs = now.getTime();
  const dayMs = 864e5;
  return {
    firstSeen: new Date(firstEpoch).toISOString(),
    lastSeen: new Date(lastEpoch).toISOString(),
    snapshotCount: timestamps.length,
    domainAgeDays: Math.floor((nowMs - firstEpoch) / dayMs),
    daysSinceLastSnapshot: Math.floor((nowMs - lastEpoch) / dayMs)
  };
}
function waybackTsToEpoch(ts) {
  if (typeof ts !== "string" || !/^\d{14}$/.test(ts)) return null;
  const y = Number(ts.slice(0, 4));
  const mo = Number(ts.slice(4, 6)) - 1;
  const d = Number(ts.slice(6, 8));
  const h = Number(ts.slice(8, 10));
  const mi = Number(ts.slice(10, 12));
  const s = Number(ts.slice(12, 14));
  if (mo < 0 || mo > 11 || d < 1 || d > 31) return null;
  const epoch = Date.UTC(y, mo, d, h, mi, s);
  return Number.isNaN(epoch) ? null : epoch;
}
function urlToWaybackQuery(url) {
  try {
    const u = new URL(url);
    return u.hostname.toLowerCase();
  } catch {
    return null;
  }
}
function summaryToSignals(s) {
  var _a, _b, _c, _d;
  const signals = [];
  if (s.snapshotCount === 0 || s.domainAgeDays === null) return signals;
  const years = Math.floor(s.domainAgeDays / 365);
  const months = Math.floor(s.domainAgeDays / 30);
  const ageLabel = years >= 1 ? `${years} year${years === 1 ? "" : "s"}` : months >= 1 ? `${months} month${months === 1 ? "" : "s"}` : `${s.domainAgeDays} day${s.domainAgeDays === 1 ? "" : "s"}`;
  if (s.domainAgeDays < 180) {
    signals.push({
      id: "wayback:new-domain",
      category: "seo",
      title: `Domain first archived ${ageLabel} ago — newly-public site`,
      description: 'The Internet Archive first crawled this hostname under 6 months ago. New domains do not yet have the link history, content depth, or crawl trust that older sites accumulate. Search engines apply a "sandbox-like" caution to fresh domains for the first 6-12 months. This is a temporary signal — it improves automatically with time as you publish content and earn backlinks. Focus your effort on E-E-A-T signals (author bylines, schema, real expertise) to compensate.',
      severity: "Warning",
      impact: "Reduced topical authority and slower ranking trajectory until the domain establishes a track record.",
      detail: `Wayback Machine first-seen: ${s.firstSeen ?? "unknown"} · ${s.snapshotCount} snapshot${s.snapshotCount === 1 ? "" : "s"} on record.`,
      fixTime: "No direct fix — improves with time + content + backlinks",
      scoreDeduction: 4,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "First-seen date comes directly from archive.org CDX — every Wayback snapshot is independently verifiable on web.archive.org.",
      impactScore: 4,
      effortScore: 5,
      priorityScore: 3,
      sourceLabel: "Wayback Machine (archive.org)",
      sourceUrl: "https://web.archive.org/"
    });
  } else if (s.domainAgeDays < 365) {
    signals.push({
      id: "wayback:young-domain",
      category: "seo",
      title: `Domain first archived ${ageLabel} ago — building trust`,
      description: 'The Internet Archive first crawled this hostname between 6 and 12 months ago. The domain is past the riskiest "new site" window but has not yet accumulated the multi-year history that earns full trust signals. Continue publishing consistent, original content and earning backlinks — by the 12-month mark, this signal flips to Pass automatically.',
      severity: "Warning",
      impact: "Marginally reduced topical authority compared to long-established domains.",
      detail: `Wayback Machine first-seen: ${s.firstSeen ?? "unknown"} · ${s.snapshotCount} snapshot${s.snapshotCount === 1 ? "" : "s"} on record.`,
      fixTime: "No direct fix — improves with time",
      scoreDeduction: 2,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "First-seen date comes directly from archive.org CDX.",
      impactScore: 3,
      effortScore: 5,
      priorityScore: 2,
      sourceLabel: "Wayback Machine (archive.org)",
      sourceUrl: "https://web.archive.org/"
    });
  } else {
    signals.push({
      id: "wayback:established-domain",
      category: "seo",
      title: `Domain has ${ageLabel} of public history (${s.snapshotCount} snapshots)`,
      description: `The Internet Archive's earliest snapshot of this hostname is from ${((_a = s.firstSeen) == null ? void 0 : _a.slice(0, 10)) ?? "unknown"}, with ${s.snapshotCount} successful crawls on record. Long, continuous archive history is a positive trust signal — search engines treat established domains with a track record more favourably than fresh ones.`,
      severity: "Pass",
      impact: "Positive contribution to domain trust and topical authority.",
      detail: `First-seen: ${((_b = s.firstSeen) == null ? void 0 : _b.slice(0, 10)) ?? "unknown"} · last-seen: ${((_c = s.lastSeen) == null ? void 0 : _c.slice(0, 10)) ?? "unknown"} · ${s.snapshotCount} snapshots`,
      fixTime: "0 min",
      scoreDeduction: 0,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "First-seen date and snapshot count come directly from archive.org CDX.",
      impactScore: 3,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: "Wayback Machine (archive.org)",
      sourceUrl: "https://web.archive.org/"
    });
  }
  if (s.daysSinceLastSnapshot !== null && s.daysSinceLastSnapshot > 365 && s.domainAgeDays >= 365) {
    const lastYears = Math.floor(s.daysSinceLastSnapshot / 365);
    const lastMonths = Math.floor(s.daysSinceLastSnapshot / 30);
    const gapLabel = lastYears >= 1 ? `${lastYears} year${lastYears === 1 ? "" : "s"}` : `${lastMonths} months`;
    signals.push({
      id: "wayback:stale-archive",
      category: "seo",
      title: `No Wayback snapshot in ${gapLabel}`,
      description: "Archive.org has not successfully crawled this hostname in over a year. Common causes: the site went down for an extended period, robots.txt is blocking the ia_archiver user-agent, or the site is behind authentication. None of these directly hurt rankings, but the gap is unusual for an active site and worth investigating. Check your robots.txt and verify the site has been continuously reachable.",
      severity: "Warning",
      impact: "A multi-year gap in public archive history can suggest site instability or robots blocking — worth verifying.",
      detail: `Last successful snapshot: ${((_d = s.lastSeen) == null ? void 0 : _d.slice(0, 10)) ?? "unknown"} (${s.daysSinceLastSnapshot} days ago)`,
      fixTime: "5 min — review robots.txt and uptime",
      scoreDeduction: 2,
      confidence: "verified",
      confidenceLabel: "VERIFIED",
      confidenceReason: "Last-seen date comes directly from archive.org CDX.",
      impactScore: 3,
      effortScore: 1,
      priorityScore: 3,
      sourceLabel: "Wayback Machine (archive.org)",
      sourceUrl: "https://web.archive.org/"
    });
  }
  return signals;
}
const CDX_ENDPOINT = "https://web.archive.org/cdx/search/cdx";
const waybackProvider = {
  id: "wayback",
  name: "Wayback Machine",
  // CDX is fast on cache hits but can take 5-10s on cold lookups. Give it
  // enough time but not so much we hold up the audit if it's down.
  defaultTimeoutMs: 8e3,
  async run(url, _probe, signal) {
    const started = Date.now();
    const host = urlToWaybackQuery(url);
    if (!host) return null;
    const params = (extras) => {
      const p = new URLSearchParams({
        url: `${host}/*`,
        output: "json",
        fl: "timestamp,statuscode",
        filter: "statuscode:200",
        ...extras
      });
      return `${CDX_ENDPOINT}?${p.toString()}`;
    };
    let firstRaw = null;
    let lastRaw = null;
    try {
      const earliest = await fetchWithProviderTimeout(
        params({ limit: "1" }),
        { headers: { Accept: "application/json" } },
        this.defaultTimeoutMs,
        signal
      );
      if (!earliest.ok) return null;
      firstRaw = await earliest.json();
      const latest = await fetchWithProviderTimeout(
        params({ limit: "-1" }),
        { headers: { Accept: "application/json" } },
        this.defaultTimeoutMs,
        signal
      );
      if (!latest.ok) {
        lastRaw = null;
      } else {
        lastRaw = await latest.json();
      }
    } catch {
      return null;
    }
    const combined = combineCdxResponses(firstRaw, lastRaw);
    const summary = parseCdxResponse(combined);
    if (summary.snapshotCount === 0) return null;
    const signals = summaryToSignals(summary);
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    return {
      signals,
      facts: [
        { label: "Wayback host queried", value: host, observedAt },
        { label: "First archived", value: summary.firstSeen ?? "unknown", observedAt },
        { label: "Last archived", value: summary.lastSeen ?? "unknown", observedAt },
        { label: "Domain age (days)", value: summary.domainAgeDays ?? 0, observedAt },
        { label: "Days since last snapshot", value: summary.daysSinceLastSnapshot ?? 0, observedAt }
      ],
      raw: { host, firstRaw, lastRaw, summary },
      category: "seo",
      source: {
        name: "Wayback Machine",
        homepage: "https://web.archive.org/",
        // Calendar view for this exact host — the user can verify our dates
        // by clicking through and seeing the same earliest/latest entries.
        citationUrl: `https://web.archive.org/web/*/${host}`,
        licenseNote: "Free · No API key · CDX search API"
      },
      durationMs: Date.now() - started
    };
  }
};
function combineCdxResponses(first, last) {
  const firstOk = Array.isArray(first) && first.length >= 2 && Array.isArray(first[0]);
  const lastOk = Array.isArray(last) && last.length >= 2 && Array.isArray(last[0]);
  if (!firstOk && !lastOk) return [];
  if (firstOk && !lastOk) return first;
  if (!firstOk && lastOk) return last;
  const f = first;
  const l = last;
  const dataF = f.slice(1);
  const dataL = l.slice(1);
  return [f[0], ...dataF, ...dataL];
}
const GENERIC_ANCHOR_PHRASES = [
  "click here",
  "read more",
  "learn more",
  "here",
  "this",
  "more",
  "link",
  "this link",
  "click",
  "find out more"
];
const STOPWORDS = /* @__PURE__ */ new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "for",
  "from",
  "has",
  "he",
  "in",
  "is",
  "it",
  "its",
  "of",
  "on",
  "that",
  "the",
  "to",
  "was",
  "were",
  "will",
  "with",
  "this",
  "or",
  "but",
  "home",
  "about",
  "us",
  "our",
  "we",
  "you",
  "your",
  "page",
  "site",
  "website"
]);
function stripHtml(html) {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ").replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<[^>]+>/g, " ").replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&").replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&quot;/gi, '"').replace(/&#39;/gi, "'").replace(/\s+/g, " ").trim();
}
function countWords(text) {
  if (!text) return 0;
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}
function extractHeadings(html, level) {
  const re = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, "gi");
  const out = [];
  let m;
  while ((m = re.exec(html)) !== null) {
    out.push(stripHtml(m[1] ?? "").toLowerCase());
  }
  return out;
}
function detectHeadingSkips(html) {
  const re = /<h([1-6])\b[^>]*>/gi;
  let m;
  let prevLevel = 0;
  while ((m = re.exec(html)) !== null) {
    const level = parseInt(m[1] ?? "0", 10);
    if (prevLevel > 0 && level > prevLevel + 1) return true;
    prevLevel = level;
  }
  return false;
}
function extractPrimaryKeyword(title) {
  if (!title) return "";
  const head = title.split(/[|/–—]/)[0] ?? "";
  const tokens = head.toLowerCase().replace(/[^\p{L}\p{N}\s-]/gu, " ").split(/\s+/).filter((t) => t.length > 1);
  let bestRun = [];
  let currentRun = [];
  for (const t of tokens) {
    if (STOPWORDS.has(t)) {
      if (currentRun.length > bestRun.length) bestRun = currentRun;
      currentRun = [];
    } else {
      currentRun.push(t);
    }
  }
  if (currentRun.length > bestRun.length) bestRun = currentRun;
  return bestRun.join(" ");
}
function analyzeAnchors(html) {
  const re = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;
  let m;
  let total = 0;
  let generic = 0;
  while ((m = re.exec(html)) !== null) {
    const text = stripHtml(m[1] ?? "").toLowerCase();
    if (!text) continue;
    total += 1;
    if (GENERIC_ANCHOR_PHRASES.includes(text)) generic += 1;
  }
  return { generic, total };
}
function analyzeContentSeo(html, pageTitle) {
  const text = stripHtml(html);
  const wordCount = countWords(text);
  const h1s = extractHeadings(html, 1);
  const h2s = extractHeadings(html, 2);
  const keyword = extractPrimaryKeyword(pageTitle);
  const keywordLower = keyword.toLowerCase();
  const keywordInH1 = !!keyword && h1s.some((h) => h.includes(keywordLower));
  const keywordInH2 = !!keyword && h2s.some((h) => h.includes(keywordLower));
  const skips = detectHeadingSkips(html);
  const anchors = analyzeAnchors(html);
  return {
    wordCount,
    h1Count: h1s.length,
    h2Count: h2s.length,
    headingsSkipLevels: skips,
    keywordInH1,
    keywordInH2,
    genericAnchorCount: anchors.generic,
    totalAnchorCount: anchors.total,
    primaryKeyword: keyword
  };
}
function contentSeoSignals(result) {
  const out = [];
  if (result.wordCount > 50 && result.wordCount < 300) {
    out.push({
      id: "thin-content",
      title: "Page content is below 300 words",
      description: `This page has ${result.wordCount} words of body text. Pages under 300 words rarely rank for non-trivial queries — Google's algorithms heavily favour pages that comprehensively cover a topic.`,
      detail: `Word count is measured after stripping HTML tags but before removing header/footer/nav boilerplate, so the real content figure may be slightly lower.`,
      scoreDeduction: 8,
      severity: "Medium",
      category: "seo",
      fixTime: "30-60 min",
      impactScore: 6,
      effortScore: 4
    });
  }
  if (result.h1Count > 1) {
    out.push({
      id: "multiple-h1",
      title: `Page has ${result.h1Count} H1 tags`,
      description: `Best practice is exactly one <h1> per page — it's the page's primary heading and the strongest on-page SEO signal. Multiple H1s split the signal and confuse screen readers.`,
      detail: `Verified by counting <h1> tags in the rendered HTML.`,
      scoreDeduction: 5,
      severity: "Medium",
      category: "seo",
      fixTime: "5-10 min",
      impactScore: 5,
      effortScore: 2
    });
  }
  if (result.headingsSkipLevels) {
    out.push({
      id: "heading-hierarchy-skip",
      title: "Heading levels skip in document order",
      description: `The page jumps heading levels (e.g. <h1> directly to <h3> with no <h2> in between). This breaks screen-reader navigation and weakens the topic-hierarchy signal search engines extract.`,
      detail: `Detected by walking the document in order and finding an adjacent pair where level B > level A + 1.`,
      scoreDeduction: 4,
      severity: "Low",
      category: "seo",
      fixTime: "10-20 min",
      impactScore: 4,
      effortScore: 2
    });
  }
  if (result.primaryKeyword && result.h1Count > 0 && !result.keywordInH1 && !result.keywordInH2) {
    out.push({
      id: "keyword-not-in-headings",
      title: "Primary keyword absent from H1 and H2",
      description: `The phrase "${result.primaryKeyword}" (extracted from the <title> tag) does not appear in any H1 or H2 on the page. Including the primary keyword in headings is one of the oldest, most reliable on-page SEO levers.`,
      detail: `Keyword is heuristically extracted from the page title — if our keyword guess is wrong, this signal can be safely ignored.`,
      scoreDeduction: 5,
      severity: "Medium",
      category: "seo",
      fixTime: "5-10 min",
      impactScore: 6,
      effortScore: 2
    });
  }
  if (result.totalAnchorCount >= 10 && result.genericAnchorCount >= 3) {
    out.push({
      id: "generic-anchor-text",
      title: `${result.genericAnchorCount} link${result.genericAnchorCount === 1 ? " uses" : "s use"} generic anchor text`,
      description: `${result.genericAnchorCount} of ${result.totalAnchorCount} links use phrases like "click here", "read more", or "learn more" as their visible text. Generic anchor text gives search engines no context about the destination, and is a known accessibility failure (screen readers announce it out of context).`,
      detail: `Counted by matching each <a> tag's stripped text against a list of generic phrases.`,
      scoreDeduction: 4,
      severity: "Low",
      category: "seo",
      fixTime: "15-30 min",
      impactScore: 4,
      effortScore: 3
    });
  }
  return out;
}
function toSignal$1(p) {
  return {
    id: p.id,
    category: "seo",
    title: p.title,
    description: p.description,
    severity: p.severity,
    impact: p.severity === "Critical" ? "High" : p.severity === "Medium" ? "Medium" : "Low",
    detail: p.detail,
    fixTime: p.fixTime,
    scoreDeduction: p.scoreDeduction,
    confidence: "verified",
    confidenceLabel: "VERIFIED",
    confidenceReason: "Computed from the rendered HTML the probe fetched.",
    impactScore: p.impactScore,
    effortScore: p.effortScore,
    priorityScore: (p.impactScore * 3 + (10 - p.effortScore) * 2) / 5,
    sourceUrl: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
    sourceLabel: "On-page SEO checks"
  };
}
const contentSeoProvider = {
  id: "content-seo",
  name: "Content-level SEO checks",
  defaultTimeoutMs: 2e3,
  // pure regex — should always finish in <50ms
  async run(_url, probe) {
    const start = Date.now();
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    const pageTitle = (probe == null ? void 0 : probe.pageTitle) ?? null;
    if (!html || html.length < 100) return null;
    let result;
    try {
      result = analyzeContentSeo(html, pageTitle);
    } catch {
      return null;
    }
    const payloads = contentSeoSignals(result);
    const signals = payloads.map(toSignal$1);
    return {
      signals,
      facts: [
        { label: "Word count", value: result.wordCount, observedAt },
        { label: "H1 count", value: result.h1Count, observedAt },
        { label: "H2 count", value: result.h2Count, observedAt },
        { label: "Total links", value: result.totalAnchorCount, observedAt },
        { label: "Generic-text links", value: result.genericAnchorCount, observedAt },
        { label: "Primary keyword (heuristic)", value: result.primaryKeyword || "(none extracted)", observedAt }
      ],
      raw: result,
      category: "seo",
      source: {
        name: "On-page SEO checks",
        homepage: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
        citationUrl: "https://developers.google.com/search/docs/fundamentals/seo-starter-guide",
        licenseNote: "In-process · Pure HTML inspection"
      },
      durationMs: Date.now() - start
    };
  }
};
const REQUIRED_PROPS = {
  Article: {
    required: ["headline"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/article"
  },
  NewsArticle: {
    required: ["headline"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/article"
  },
  BlogPosting: {
    required: ["headline"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/article"
  },
  Product: {
    // Product itself only needs "name". Offers + reviews have their own
    // sub-validations below.
    required: ["name"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/product"
  },
  Offer: {
    required: ["price", "priceCurrency"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/product"
  },
  AggregateRating: {
    required: ["ratingValue", "reviewCount"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/review-snippet"
  },
  Review: {
    required: ["author", "reviewRating"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/review-snippet"
  },
  Recipe: {
    required: ["name", "image", "recipeIngredient", "recipeInstructions"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/recipe"
  },
  Event: {
    required: ["name", "startDate", "location"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/event"
  },
  FAQPage: {
    required: ["mainEntity"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/faqpage"
  },
  Question: {
    required: ["name", "acceptedAnswer"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/faqpage"
  },
  HowTo: {
    required: ["name", "step"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/how-to"
  },
  BreadcrumbList: {
    required: ["itemListElement"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/breadcrumb"
  },
  Organization: {
    required: ["name"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/logo"
  },
  LocalBusiness: {
    required: ["name", "address"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/local-business"
  },
  WebSite: {
    required: ["name", "url"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/sitelinks-searchbox"
  },
  VideoObject: {
    required: ["name", "description", "thumbnailUrl", "uploadDate"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/video"
  },
  Person: {
    required: ["name"],
    docs: "https://developers.google.com/search/docs/appearance/structured-data/profile-page"
  }
};
const KNOWN_TYPES = new Set(Object.keys(REQUIRED_PROPS));
const SUPPORTED_SCHEMA_TYPES = Object.keys(REQUIRED_PROPS).sort();
function extractJsonLdBlocks(html) {
  const blocks = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] ?? "";
    if (!/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
    const body = (m[2] ?? "").trim();
    if (!body) continue;
    try {
      const parsed = JSON.parse(body);
      blocks.push({ raw: body, parsed, valid: true, parseError: null });
    } catch (err) {
      blocks.push({
        raw: body,
        parsed: null,
        valid: false,
        parseError: err instanceof Error ? err.message : String(err)
      });
    }
  }
  return blocks;
}
function* walkTypedNodes(value, seen = /* @__PURE__ */ new WeakSet()) {
  if (value === null || typeof value !== "object") return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const item of value) yield* walkTypedNodes(item, seen);
    return;
  }
  const obj = value;
  if ("@type" in obj) yield obj;
  if (Array.isArray(obj["@graph"])) {
    for (const item of obj["@graph"]) yield* walkTypedNodes(item, seen);
  }
  for (const [key, child] of Object.entries(obj)) {
    if (key === "@type" || key === "@graph") continue;
    if (child !== null && typeof child === "object") {
      yield* walkTypedNodes(child, seen);
    }
  }
}
function readType(node) {
  const raw = node["@type"];
  if (typeof raw === "string") return { primary: raw, all: [raw] };
  if (Array.isArray(raw)) {
    const all = raw.filter((t) => typeof t === "string");
    return { primary: all[0] ?? null, all };
  }
  return { primary: null, all: [] };
}
function validateNode(node) {
  const { primary, all } = readType(node);
  const findings = [];
  if (!primary) {
    findings.push({
      type: null,
      property: "@type",
      kind: "missing",
      message: "JSON-LD node has no @type — Google cannot infer what kind of entity this describes.",
      severity: "Medium"
    });
    return findings;
  }
  const matchedType = all.find((t) => KNOWN_TYPES.has(t));
  if (!matchedType) {
    findings.push({
      type: primary,
      property: null,
      kind: "unknown-type",
      message: `@type "${primary}" is not in our validation table — we observed the node but did not validate it.`,
      severity: "Info"
    });
    return findings;
  }
  const rules = REQUIRED_PROPS[matchedType];
  for (const prop of rules.required) {
    const v = node[prop];
    const isMissing = v === void 0 || v === null || typeof v === "string" && v.trim() === "" || Array.isArray(v) && v.length === 0;
    if (isMissing) {
      findings.push({
        type: matchedType,
        property: prop,
        kind: "missing",
        message: `${matchedType} is missing required property "${prop}". See ${rules.docs}`,
        severity: "Critical"
      });
    }
  }
  return findings;
}
function validateSchema(html) {
  const blocks = extractJsonLdBlocks(html);
  const findings = [];
  const detectedTypes = /* @__PURE__ */ new Set();
  let invalidJsonCount = 0;
  if (blocks.length === 0) {
    return {
      blocks,
      detectedTypes: [],
      unsupportedTypes: [],
      findings: [
        {
          type: null,
          property: null,
          kind: "no-jsonld",
          message: "No JSON-LD structured data found on the page. Pages with valid schema.org markup are eligible for rich results in Google Search (review stars, FAQ accordions, breadcrumbs, etc.).",
          severity: "Low"
        }
      ],
      invalidJsonCount: 0
    };
  }
  for (const block of blocks) {
    if (!block.valid) {
      invalidJsonCount += 1;
      findings.push({
        type: null,
        property: null,
        kind: "parse-error",
        message: `JSON-LD block failed to parse: ${block.parseError ?? "unknown error"}. Search engines will silently skip this block.`,
        severity: "Critical"
      });
      continue;
    }
    for (const node of walkTypedNodes(block.parsed)) {
      const { primary } = readType(node);
      if (primary) detectedTypes.add(primary);
      findings.push(...validateNode(node));
    }
  }
  return {
    blocks,
    detectedTypes: Array.from(detectedTypes).sort(),
    unsupportedTypes: Array.from(detectedTypes).filter((t) => !KNOWN_TYPES.has(t)).sort(),
    findings,
    invalidJsonCount
  };
}
function schemaSignals(result) {
  const out = [];
  if (result.findings.some((f) => f.kind === "no-jsonld")) {
    out.push({
      id: "schema-no-jsonld",
      title: "No structured data on this page",
      description: "No JSON-LD blocks were found in the HTML. Pages with valid schema.org markup can earn rich-result placements in Google Search (review stars, FAQ accordions, breadcrumbs, recipe cards). Without any structured data, the page is silently ineligible for these enhanced SERP features.",
      detail: 'Detected by scanning the rendered HTML for <script type="application/ld+json"> blocks.',
      scoreDeduction: 3,
      severity: "Low",
      category: "seo",
      fixTime: "30-60 min",
      impactScore: 5,
      effortScore: 4
    });
    return out;
  }
  if (result.invalidJsonCount > 0) {
    out.push({
      id: "schema-invalid-json",
      title: `${result.invalidJsonCount} structured-data block${result.invalidJsonCount === 1 ? "" : "s"} failed to parse`,
      description: 'One or more <script type="application/ld+json"> blocks contain invalid JSON. Search engines silently skip blocks that fail to parse — the markup is invisible to Google, and the page loses its rich-result eligibility from those nodes.',
      detail: "JSON.parse() rejected the block contents — typically a trailing comma, unescaped quote, or comment.",
      scoreDeduction: 8,
      severity: "Critical",
      category: "seo",
      fixTime: "5-15 min",
      impactScore: 7,
      effortScore: 2
    });
  }
  const missingByType = /* @__PURE__ */ new Map();
  for (const f of result.findings) {
    if (f.kind !== "missing" || !f.type || !f.property) continue;
    const list = missingByType.get(f.type) ?? [];
    if (!list.includes(f.property)) list.push(f.property);
    missingByType.set(f.type, list);
  }
  for (const [type, props] of missingByType.entries()) {
    out.push({
      id: `schema-missing-${type.toLowerCase()}-props`,
      title: `${type} schema is missing required field${props.length === 1 ? "" : "s"}`,
      description: `Your ${type} structured data is missing ${props.map((p) => `"${p}"`).join(", ")}. Google's rich-results validators require ${props.length === 1 ? "this field" : "these fields"} for the page to be eligible for ${type}-specific SERP enhancements.`,
      detail: `Each property is required by Google's Rich Results documentation for @type=${type}. Schema.org itself marks fewer fields as strictly required, but Google's bar is the one that affects SERP placement.`,
      scoreDeduction: 6,
      severity: "Medium",
      category: "seo",
      fixTime: "10-20 min",
      impactScore: 6,
      effortScore: 3
    });
  }
  if (result.unsupportedTypes.length > 0) {
    const sample = result.unsupportedTypes.slice(0, 8);
    const more = result.unsupportedTypes.length - sample.length;
    const suffix = more > 0 ? ` and ${more} more` : "";
    out.push({
      id: "schema-unsupported-types",
      title: `${result.unsupportedTypes.length} schema type${result.unsupportedTypes.length === 1 ? "" : "s"} observed but not validated`,
      description: `We detected ${sample.map((t) => `"${t}"`).join(", ")}${suffix} in your structured data, but our validator only enforces required-property rules for the ${SUPPORTED_SCHEMA_TYPES.length} schema types that drive Google rich results today (Article, Product, Recipe, Event, FAQPage, LocalBusiness, etc.). These types were observed and parsed cleanly — they just weren't checked against a required-fields rule. To validate them yourself, paste the page URL into Google's Rich Results Test.`,
      detail: `Supported types (${SUPPORTED_SCHEMA_TYPES.length}): ${SUPPORTED_SCHEMA_TYPES.join(", ")}. Observed-only types on this page: ${result.unsupportedTypes.join(", ")}.`,
      scoreDeduction: 0,
      severity: "Info",
      category: "seo",
      fixTime: "0 min",
      impactScore: 0,
      effortScore: 0
    });
  }
  return out;
}
function toSignal(p) {
  const engineSeverity = p.severity === "Info" ? "Low" : p.severity;
  return {
    id: p.id,
    category: "seo",
    title: p.title,
    description: p.description,
    severity: engineSeverity,
    impact: p.severity === "Critical" ? "High" : p.severity === "Medium" ? "Medium" : "Low",
    detail: p.detail,
    fixTime: p.fixTime,
    scoreDeduction: p.scoreDeduction,
    confidence: "verified",
    confidenceLabel: "VERIFIED",
    confidenceReason: "Computed from JSON-LD blocks in the rendered HTML.",
    impactScore: p.impactScore,
    effortScore: p.effortScore,
    priorityScore: (p.impactScore * 3 + (10 - p.effortScore) * 2) / 5,
    sourceUrl: "https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data",
    sourceLabel: "Schema.org / Google Rich Results"
  };
}
const schemaValidatorProvider = {
  id: "schema-validator",
  name: "Schema.org JSON-LD validation",
  defaultTimeoutMs: 2e3,
  // pure regex + JSON.parse — milliseconds in practice
  async run(_url, probe) {
    const start = Date.now();
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    const extProbe = probe;
    const html = (extProbe == null ? void 0 : extProbe.rawHtml) ?? "";
    if (!html || html.length < 100) return null;
    let result;
    try {
      result = validateSchema(html);
    } catch {
      return null;
    }
    const signals = schemaSignals(result).map(toSignal);
    return {
      signals,
      facts: [
        { label: "JSON-LD blocks found", value: result.blocks.length, observedAt },
        { label: "Blocks with parse errors", value: result.invalidJsonCount, observedAt },
        {
          label: "Detected schema types",
          value: result.detectedTypes.length > 0 ? result.detectedTypes.join(", ") : "(none)",
          observedAt
        },
        {
          // Honesty fact: list every @type we have hand-coded required-property
          // rules for. Pairs with the schema-unsupported-types signal so users
          // can see scope at a glance, not just by reading our methodology page.
          label: `Schema types validated (${SUPPORTED_SCHEMA_TYPES.length})`,
          value: SUPPORTED_SCHEMA_TYPES.join(", "),
          observedAt
        },
        {
          label: "Detected types not in our validation table",
          value: result.unsupportedTypes.length > 0 ? result.unsupportedTypes.join(", ") : "(none)",
          observedAt
        },
        { label: "Validation findings", value: result.findings.length, observedAt }
      ],
      raw: {
        blockCount: result.blocks.length,
        invalidJsonCount: result.invalidJsonCount,
        detectedTypes: result.detectedTypes,
        unsupportedTypes: result.unsupportedTypes,
        supportedTypes: SUPPORTED_SCHEMA_TYPES,
        findings: result.findings
      },
      category: "seo",
      source: {
        name: "Schema.org / Google Rich Results",
        homepage: "https://schema.org/",
        citationUrl: "https://search.google.com/test/rich-results",
        licenseNote: `In-process · Validates ${SUPPORTED_SCHEMA_TYPES.length} schema types against Google Rich Results required-property rules`
      },
      durationMs: Date.now() - start
    };
  }
};
const SITEMAP_URL_SAMPLE_SIZE = 10;
const HEAD_POLITENESS_DELAY_MS = 150;
const HEAD_TIMEOUT_MS = 4e3;
const SITEMAP_HARD_CAP_URLS = 5e4;
const LASTMOD_STALE_THRESHOLD_MS = 365 * 24 * 60 * 60 * 1e3;
const CRAWL_DELAY_HIGH_THRESHOLD_S = 10;
const SEARCH_CONSOLE_VERIFY = "https://search.google.com/search-console/sitemaps";
function parseRobots(text) {
  const lines = [];
  const sitemapUrls = [];
  const groups = /* @__PURE__ */ new Map();
  let currentAgents = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const noComment = rawLine.replace(/#.*$/, "");
    const trimmed = noComment.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx < 0) continue;
    const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();
    if (!key || !value) continue;
    lines.push({ key, value });
    if (key === "user-agent") {
      const lc = value.toLowerCase();
      const prev = lines[lines.length - 2];
      if (prev && prev.key !== "user-agent") {
        currentAgents = [lc];
      } else {
        currentAgents.push(lc);
      }
      if (!groups.has(lc)) groups.set(lc, { disallows: [], allows: [], crawlDelaySec: null });
    } else if (key === "sitemap") {
      sitemapUrls.push(value);
    } else if (currentAgents.length > 0) {
      for (const ua of currentAgents) {
        const g = groups.get(ua) ?? { disallows: [], allows: [], crawlDelaySec: null };
        if (key === "disallow") g.disallows.push(value);
        else if (key === "allow") g.allows.push(value);
        else if (key === "crawl-delay") {
          const n = Number(value);
          if (Number.isFinite(n) && n > 0) g.crawlDelaySec = n;
        }
        groups.set(ua, g);
      }
    }
  }
  return { lines, sitemapUrls, groups };
}
function parseSitemap(xml) {
  const isIndex = /<sitemapindex[\s>]/i.test(xml);
  const hasStandardNamespace = xml.includes("http://www.sitemaps.org/schemas/sitemap/0.9");
  const urls = [];
  const lastmodTimestamps = [];
  let urlsWithoutLastmod = 0;
  const blockRegex = isIndex ? /<sitemap\b[\s\S]*?<\/sitemap>/gi : /<url\b[\s\S]*?<\/url>/gi;
  for (const match of xml.matchAll(blockRegex)) {
    const block = match[0];
    const locMatch = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i);
    if (!locMatch) continue;
    const loc = decodeXmlEntities(locMatch[1].trim());
    if (!loc) continue;
    urls.push(loc);
    const lastmodMatch = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i);
    if (lastmodMatch) {
      const t = Date.parse(lastmodMatch[1].trim());
      if (Number.isFinite(t)) lastmodTimestamps.push(t);
      else urlsWithoutLastmod++;
    } else {
      urlsWithoutLastmod++;
    }
  }
  return { isIndex, urls, lastmodTimestamps, urlsWithoutLastmod, hasStandardNamespace };
}
function decodeXmlEntities(s) {
  return s.replace(/&amp;/g, "&").replace(/&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
}
function pickEvenlySpaced(items, n) {
  if (items.length <= n) return items.slice();
  const step = items.length / n;
  const out = [];
  for (let i = 0; i < n; i++) out.push(items[Math.floor(i * step)]);
  return out;
}
async function headWithStatus(url, signal) {
  try {
    const res = await fetchWithProviderTimeout(
      url,
      { method: "HEAD", redirect: "follow" },
      HEAD_TIMEOUT_MS,
      signal
    );
    return { ok: res.ok, status: res.status };
  } catch {
    return { ok: false, status: null };
  }
}
const PROVIDER_TIMEOUT_MS = 18e3;
const robotsSitemapProvider = {
  id: "robots-sitemap",
  name: "Robots.txt + Sitemap.xml deep audit",
  defaultTimeoutMs: PROVIDER_TIMEOUT_MS,
  async run(url, _probe, signal) {
    const start = Date.now();
    const observedAt = (/* @__PURE__ */ new Date()).toISOString();
    let parsedUrl;
    try {
      parsedUrl = new URL(url);
    } catch {
      return null;
    }
    const origin = parsedUrl.origin;
    const isHttps = parsedUrl.protocol === "https:";
    const robotsResult = await fetchTextSafely(`${origin}/robots.txt`, signal);
    const parsedRobots = robotsResult.text ? parseRobots(robotsResult.text) : null;
    const sitemapCandidates = [];
    if (parsedRobots) {
      for (const sm of parsedRobots.sitemapUrls) sitemapCandidates.push(sm);
    }
    sitemapCandidates.push(`${origin}/sitemap.xml`);
    sitemapCandidates.push(`${origin}/sitemap_index.xml`);
    let sitemapText = null;
    let sitemapUrlUsed = null;
    for (const candidate of dedupe(sitemapCandidates)) {
      const r = await fetchTextSafely(candidate, signal);
      if (r.text) {
        sitemapText = r.text;
        sitemapUrlUsed = candidate;
        break;
      }
    }
    const parsedSitemap = sitemapText ? parseSitemap(sitemapText) : null;
    let childSitemap = null;
    if ((parsedSitemap == null ? void 0 : parsedSitemap.isIndex) && parsedSitemap.urls.length > 0) {
      const firstChildUrl = parsedSitemap.urls[0];
      const childResp = await fetchTextSafely(firstChildUrl, signal);
      if (childResp.text) childSitemap = parseSitemap(childResp.text);
    }
    const leaf = (parsedSitemap == null ? void 0 : parsedSitemap.isIndex) ? childSitemap : parsedSitemap;
    const signals = [];
    const facts = [];
    if (parsedRobots) {
      const wildcard = parsedRobots.groups.get("*");
      if ((wildcard == null ? void 0 : wildcard.crawlDelaySec) && wildcard.crawlDelaySec > CRAWL_DELAY_HIGH_THRESHOLD_S) {
        signals.push(buildSignal({
          id: "robots:high-crawl-delay",
          title: `robots.txt sets Crawl-delay: ${wildcard.crawlDelaySec}s`,
          description: `The wildcard user-agent has Crawl-delay: ${wildcard.crawlDelaySec}s. Googlebot ignores Crawl-delay entirely, but Bing and Yandex respect it. A delay above ${CRAWL_DELAY_HIGH_THRESHOLD_S}s effectively throttles those crawlers to a few dozen pages per day — for any site with more than a few hundred URLs, that means most pages are never re-crawled. Common cause: a WordPress security plugin set this without telling you.`,
          severity: "Medium",
          impact: "Bing/Yandex re-crawl rate drops to a trickle; new pages take weeks to index there.",
          detail: `User-agent: *
Crawl-delay: ${wildcard.crawlDelaySec}`,
          fixTime: "~5 min",
          scoreDeduction: 8
        }));
      }
      if (parsedRobots.sitemapUrls.length === 0 && sitemapUrlUsed) {
        signals.push(buildSignal({
          id: "robots:sitemap-not-declared",
          title: "Sitemap exists but is not declared in robots.txt",
          description: "A sitemap was found at " + sitemapUrlUsed + ` but robots.txt does not include a "Sitemap:" directive. Crawlers that arrive via robots.txt first (most do) won't see the sitemap, splitting your crawl signal between two discovery paths. Add a single line "Sitemap: ` + sitemapUrlUsed + '" at the top of robots.txt.',
          severity: "Low",
          impact: "Crawl coverage is narrower than it should be; new pages take longer to index.",
          detail: `Found: ${sitemapUrlUsed}
Missing in /robots.txt: Sitemap directive`,
          fixTime: "~2 min",
          scoreDeduction: 3
        }));
      }
      for (const sm of parsedRobots.sitemapUrls) {
        if (sitemapUrlUsed && sm === sitemapUrlUsed) continue;
        const head = await headWithStatus(sm, signal);
        if (!head.ok) {
          signals.push(buildSignal({
            id: `robots:dead-sitemap-directive:${hashShort(sm)}`,
            title: "robots.txt declares a sitemap that returns " + (head.status ?? "no response"),
            description: `robots.txt contains "Sitemap: ${sm}" but that URL returned ${head.status ?? "no response"}. This is one of the most common Search Console warnings: the directive is wrong, the sitemap was deleted, or it moved when the CMS upgraded and nobody updated robots.txt.`,
            severity: "Medium",
            impact: "Crawlers waste budget hitting a 404 instead of finding the real sitemap.",
            detail: `Sitemap: ${sm}
HTTP status: ${head.status ?? "unreachable"}`,
            fixTime: "~3 min",
            scoreDeduction: 6
          }));
        }
      }
      facts.push({ label: "robots.txt size (bytes)", value: robotsResult.text.length, observedAt });
      facts.push({ label: "robots.txt user-agent groups", value: parsedRobots.groups.size, observedAt });
      facts.push({ label: "robots.txt Sitemap directives", value: parsedRobots.sitemapUrls.length, observedAt });
    }
    if (leaf && !leaf.isIndex) {
      if (leaf.urls.length > SITEMAP_HARD_CAP_URLS) {
        signals.push(buildSignal({
          id: "sitemap:over-cap",
          title: `Sitemap contains ${leaf.urls.length.toLocaleString()} URLs — over the 50,000 cap`,
          description: "Sitemap.org caps each sitemap file at 50,000 URLs and 50 MB uncompressed. Crawlers silently truncate beyond this — Google indexes only the first 50,000 entries and ignores the rest. Split the sitemap into multiple files and reference them from a sitemapindex (sitemap_index.xml).",
          severity: "High",
          impact: `${(leaf.urls.length - SITEMAP_HARD_CAP_URLS).toLocaleString()} URLs are silently ignored by Google.`,
          detail: `URL count: ${leaf.urls.length.toLocaleString()}
Cap: ${SITEMAP_HARD_CAP_URLS.toLocaleString()}`,
          fixTime: "~2 hours (CMS plugin or static generator change)",
          scoreDeduction: 15
        }));
      }
      const missingLastmodPct = leaf.urls.length > 0 ? Math.round(leaf.urlsWithoutLastmod / leaf.urls.length * 100) : 0;
      if (leaf.urls.length >= 5 && missingLastmodPct >= 50) {
        signals.push(buildSignal({
          id: "sitemap:missing-lastmod",
          title: `<lastmod> missing on ${missingLastmodPct}% of sitemap entries`,
          description: `${leaf.urlsWithoutLastmod} of ${leaf.urls.length} <url> entries have no <lastmod>. Google uses lastmod to prioritise re-crawl — entries without it are treated as "unknown freshness" and crawled less often. Most CMS sitemap generators (Yoast, RankMath, Next.js next-sitemap) emit lastmod by default; missing it usually indicates a hand-rolled or misconfigured generator.`,
          severity: "Low",
          impact: "Re-crawl frequency degrades; content updates take longer to reflect in search results.",
          detail: `Missing: ${leaf.urlsWithoutLastmod}/${leaf.urls.length}`,
          fixTime: "~30 min (config change)",
          scoreDeduction: 4
        }));
      }
      if (leaf.lastmodTimestamps.length >= 5) {
        const newest = Math.max(...leaf.lastmodTimestamps);
        const ageMs = Date.now() - newest;
        if (ageMs > LASTMOD_STALE_THRESHOLD_MS) {
          const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1e3));
          signals.push(buildSignal({
            id: "sitemap:stale-lastmod",
            title: `Newest <lastmod> in sitemap is ${ageDays} days old`,
            description: `The most recent <lastmod> in the sitemap is ${ageDays} days old. Google's John Mueller has stated that lastmod values older than ~6 months are essentially treated as noise. A sitemap that hasn't been regenerated in over a year either points to a dead site, or — more commonly — to a static-export pipeline that stopped running.`,
            severity: "Low",
            impact: "Search engines stop trusting the sitemap as a freshness signal.",
            detail: `Newest lastmod: ${new Date(newest).toISOString().slice(0, 10)}`,
            fixTime: "~30 min (re-run generator)",
            scoreDeduction: 3
          }));
        }
      }
      if (isHttps) {
        const httpUrls = leaf.urls.filter((u) => u.startsWith("http://")).length;
        if (httpUrls > 0) {
          signals.push(buildSignal({
            id: "sitemap:mixed-protocol",
            title: `${httpUrls} sitemap URLs use http:// on an https:// site`,
            description: `The site is served over https://, but ${httpUrls} of ${leaf.urls.length} URLs in the sitemap use http://. Google treats http:// and https:// as different sites for indexing — the http:// versions either get indexed as duplicates or, more often, redirect into the canonical https:// version with crawl budget wasted on every redirect.`,
            severity: "Medium",
            impact: "Crawl budget is wasted; duplicate-content signals confuse the indexer.",
            detail: `${httpUrls} of ${leaf.urls.length} URLs are http://`,
            fixTime: "~30 min (regenerate sitemap with https://)",
            scoreDeduction: 8
          }));
        }
      }
      if (!leaf.hasStandardNamespace) {
        signals.push(buildSignal({
          id: "sitemap:missing-namespace",
          title: "Sitemap missing the sitemap.org XML namespace",
          description: 'The <urlset> element does not declare the standard sitemap.org namespace (xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"). Search Console treats sitemaps without this namespace as malformed and may refuse to parse them. This usually indicates a hand-rolled sitemap; CMS plugins always include the namespace.',
          severity: "Medium",
          impact: "Search Console may refuse to import the sitemap.",
          detail: 'Expected: xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
          fixTime: "~5 min",
          scoreDeduction: 6
        }));
      }
      const sample = pickEvenlySpaced(leaf.urls, SITEMAP_URL_SAMPLE_SIZE);
      const sampleResults = [];
      for (const u of sample) {
        sampleResults.push({ url: u, ...await headWithStatus(u, signal) });
        await sleep(HEAD_POLITENESS_DELAY_MS);
      }
      const broken = sampleResults.filter((r) => r.status !== null && r.status >= 400);
      if (broken.length > 0) {
        const brokenPct = Math.round(broken.length / sample.length * 100);
        signals.push(buildSignal({
          id: "sitemap:broken-urls-sampled",
          title: `${broken.length} of ${sample.length} sampled sitemap URLs return 4xx/5xx`,
          description: `We HEAD-tested ${sample.length} URLs evenly distributed across the sitemap. ${broken.length} returned error codes (${broken.slice(0, 3).map((b) => `${b.status}`).join(", ")}${broken.length > 3 ? ", ..." : ""}). A sitemap pointing to dead URLs actively hurts rankings — Google interprets it as "site cannot keep its own index up to date". Common cause: posts/products were deleted but the sitemap generator wasn't re-run.

Note: this is a sample of ` + sample.length + " URLs, not an exhaustive check. The actual broken-URL count may be higher or lower across the full sitemap.",
          // Don't flag a single-URL outlier as Critical; require ≥30% sample failure.
          severity: brokenPct >= 30 ? "High" : "Medium",
          impact: `~${brokenPct}% of indexed pages may be 404s — ranking penalty.`,
          detail: broken.slice(0, 5).map((b) => `${b.status} ${b.url}`).join("\n"),
          fixTime: "~1 hour (regenerate sitemap)",
          scoreDeduction: brokenPct >= 30 ? 12 : 6
        }));
      }
      facts.push({ label: "Sitemap URL count", value: leaf.urls.length, observedAt });
      facts.push({ label: "Sitemap URLs sampled (HEAD)", value: sample.length, observedAt });
      facts.push({ label: "Sample reachable", value: `${sample.length - broken.length}/${sample.length}`, observedAt });
    }
    if (signals.length === 0 && (parsedRobots || parsedSitemap)) {
      signals.push(buildSignal({
        id: "robots-sitemap:clean",
        title: "robots.txt and sitemap.xml look healthy",
        description: "Both files were fetched and parsed successfully, no high-impact issues found. Sitemap entries are within spec limits, lastmod values are fresh, and sampled URLs were reachable.",
        severity: "Pass",
        impact: "Crawlers can discover and prioritise pages reliably.",
        detail: sitemapUrlUsed ? `Sitemap analysed: ${sitemapUrlUsed}` : "robots.txt parsed OK",
        fixTime: "N/A",
        scoreDeduction: 0
      }));
    }
    if (signals.length === 0) {
      return null;
    }
    return {
      signals,
      facts,
      raw: {
        robotsTxt: robotsResult.text ?? null,
        sitemapUrlUsed,
        sitemapWasIndex: (parsedSitemap == null ? void 0 : parsedSitemap.isIndex) ?? false,
        childSitemapAnalysed: (parsedSitemap == null ? void 0 : parsedSitemap.isIndex) && childSitemap ? true : false
      },
      category: "seo",
      source: {
        name: "Robots.txt + Sitemap.xml",
        homepage: "https://www.sitemaps.org/protocol.html",
        // Search Console is where users can independently verify every
        // signal we emit — broken sitemap URLs, lastmod warnings, etc.
        // are all surfaced there too.
        citationUrl: SEARCH_CONSOLE_VERIFY,
        licenseNote: "No API · Direct fetch of public files"
      },
      durationMs: Date.now() - start
    };
  }
};
async function fetchTextSafely(url, signal) {
  try {
    const res = await fetchWithProviderTimeout(
      url,
      {
        // Some hosts (Cloudflare, AWS WAF) gate text/plain fetches with
        // strict default-deny rules. Sending a normal browser-ish UA
        // gets us through the bot-mitigation layer without misrepresenting
        // ourselves as a real browser. The actual UA is a Googlebot-
        // alternative used by validators and is the lowest-friction
        // choice for this kind of public-file fetch.
        headers: { "user-agent": "ScanoraAI-Auditor/1.0 (+https://scanoraai.com/methodology)", accept: "*/*" },
        redirect: "follow"
      },
      8e3,
      signal
    );
    if (!res.ok) return { text: null };
    const ct = res.headers.get("content-type") ?? "";
    if (ct.includes("text/html")) return { text: null };
    return { text: await res.text() };
  } catch {
    return { text: null };
  }
}
function dedupe(items) {
  return Array.from(new Set(items));
}
function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
function hashShort(s) {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = (h << 5) + h + s.charCodeAt(i) | 0;
  return Math.abs(h).toString(36).slice(0, 6);
}
function buildSignal(partial) {
  const impactScore = partial.severity === "Critical" ? 9 : partial.severity === "High" ? 7 : partial.severity === "Medium" ? 5 : partial.severity === "Low" ? 3 : 1;
  const effortScore = 2;
  return {
    id: partial.id,
    category: "seo",
    title: partial.title,
    description: partial.description,
    severity: partial.severity,
    impact: partial.impact,
    detail: partial.detail,
    fixTime: partial.fixTime,
    scoreDeduction: partial.scoreDeduction,
    confidence: "verified",
    confidenceLabel: "VERIFIED",
    confidenceReason: "Direct fetch of /robots.txt and /sitemap.xml; parsing verified against sitemap.org spec.",
    impactScore,
    effortScore,
    priorityScore: Math.round((impactScore * 3 + (10 - effortScore) * 2) / 5),
    sourceUrl: SEARCH_CONSOLE_VERIFY,
    sourceLabel: "Robots.txt + Sitemap.xml"
  };
}
const MAX_FIELD_CHARS = 500;
function parseConstrainedExplanation(raw, contextJson, detectedTech, signalCategory) {
  if (!raw || typeof raw !== "string") {
    return { ok: false, reason: "empty response" };
  }
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.slice("```json".length);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.slice("```".length);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.slice(0, -3);
  }
  cleaned = cleaned.trim();
  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return { ok: false, reason: "no JSON object found" };
  }
  cleaned = cleaned.slice(firstBrace, lastBrace + 1);
  let parsed;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return { ok: false, reason: "JSON parse error" };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, reason: "not an object" };
  }
  const obj = parsed;
  const whatChanged = typeof obj["whatChanged"] === "string" ? obj["whatChanged"].trim() : "";
  const whyItMatters = typeof obj["whyItMatters"] === "string" ? obj["whyItMatters"].trim() : "";
  const citation = typeof obj["citation"] === "string" ? obj["citation"].trim() : "";
  if (!whatChanged) return { ok: false, reason: "missing whatChanged" };
  if (!whyItMatters) return { ok: false, reason: "missing whyItMatters" };
  if (!citation) return { ok: false, reason: "missing citation" };
  if (whatChanged.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `whatChanged exceeds ${MAX_FIELD_CHARS} chars` };
  }
  if (whyItMatters.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `whyItMatters exceeds ${MAX_FIELD_CHARS} chars` };
  }
  if (citation.length > MAX_FIELD_CHARS) {
    return { ok: false, reason: `citation exceeds ${MAX_FIELD_CHARS} chars` };
  }
  const lastSegment = citation.split(".").pop() ?? citation;
  const citationFound = contextJson.includes(citation) || contextJson.includes(`"${lastSegment}"`) || contextJson.includes(lastSegment);
  if (!citationFound) {
    return { ok: false, reason: `citation "${citation}" not found in input` };
  }
  const hasNumber = /\b\d{1,}(?:\.\d+)?\b/.test(whatChanged);
  const hasTech = detectedTech.some((t) => whatChanged.includes(t.name));
  const hasCategory = whatChanged.toLowerCase().includes(signalCategory.toLowerCase());
  if (!hasNumber && !hasTech && !hasCategory) {
    return { ok: false, reason: "whatChanged not grounded" };
  }
  return { ok: true, value: { whatChanged, whyItMatters, citation } };
}
const CONSTRAINED_SYSTEM_PROMPT = `You are a technical web performance and SEO expert.
You will receive a JSON object with audit data and one specific finding.
Return ONLY a JSON object — no prose, no markdown, no code fences — with this exact shape:

{
  "whatChanged": "<1 sentence stating the specific finding using a real number or element name from the input>",
  "whyItMatters": "<1-2 sentences on the user-impact (rankings, conversions, accessibility, security)>",
  "citation": "<the JSON path of the input field your whatChanged is based on, e.g. lighthouse.lcpMs or site.imagesWithoutAlt>"
}

RULES (strictly enforced; output is rejected if violated):
1. ONLY reference numbers that appear in the input JSON. NEVER invent metrics.
2. whatChanged MUST contain a number, an element name, or a tech name from the input.
3. whyItMatters MUST be 1-2 sentences on real-world impact, not advice.
4. citation MUST be a key path that appears in the input JSON.
5. Do NOT include code, commands, or fix instructions in any field — those are owned by a separate verified-fix library.
6. Each field MUST be under 500 characters.
7. Return ONLY the JSON object. No preamble, no commentary, no markdown.`;
const CONSTRAINED_SYSTEM_PROMPT_WITH_SNIPPET = `You are a technical web performance and SEO expert.
You will receive a JSON object with audit data and one specific finding.
Return ONLY a JSON object — no prose, no markdown, no code fences — with this exact shape:

{
  "whatChanged": "<1 sentence stating the specific finding using a real number or element name from the input>",
  "whyItMatters": "<1-2 sentences on the user-impact (rankings, conversions, accessibility, security)>",
  "citation": "<the JSON path of the input field your whatChanged is based on, e.g. lighthouse.lcpMs or site.imagesWithoutAlt>",
  "codeSnippet": "<optional: a short, paste-ready code fix — ONLY include if you can write a concrete, correct snippet under 400 chars. Omit this field entirely if unsure.>",
  "codeLanguage": "<optional: language hint for the snippet, e.g. html, nginx, json, apache — only include if codeSnippet is present>"
}

RULES (strictly enforced; output is rejected if violated):
1. ONLY reference numbers that appear in the input JSON. NEVER invent metrics.
2. whatChanged MUST contain a number, an element name, or a tech name from the input.
3. whyItMatters MUST be 1-2 sentences on real-world impact, not advice.
4. citation MUST be a key path that appears in the input JSON.
5. codeSnippet: ONLY include if you can write a concrete, correct, paste-ready snippet. If in doubt, omit it entirely. Never write vague pseudo-code.
6. Each text field MUST be under 500 characters. codeSnippet must be under 400 characters.
7. Return ONLY the JSON object. No preamble, no commentary, no markdown.`;
const STACK_KEY_MAP = {
  "wordpress": "wordpress",
  "shopify": "shopify",
  "next.js": "nextjs",
  "nextjs": "nextjs",
  "react": "react",
  "gatsby": "nextjs",
  // Gatsby's fix is closer to Next.js than to plain HTML
  "webflow": "webflow",
  "squarespace": "squarespace",
  "wix": "wix"
};
function pickFixVariant(template, detectedTech) {
  if (template.byStack) {
    const ranked = [...detectedTech].sort((a, b) => {
      const rank = (cat) => {
        if (cat === "framework") return 0;
        if (cat === "cms" || cat === "ecommerce") return 1;
        return 2;
      };
      return rank(a.category) - rank(b.category);
    });
    for (const tech of ranked) {
      const key = STACK_KEY_MAP[tech.name.toLowerCase()];
      if (key && template.byStack[key]) {
        return { variant: template.byStack[key], stackUsed: tech.name };
      }
    }
  }
  return { variant: template.generic, stackUsed: "Generic" };
}
function fillPlaceholders(text, values) {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const v = values[key];
    return typeof v === "string" && v.length > 0 ? v : match;
  });
}
function getFixTemplate(signalId) {
  return FIX_LIBRARY[signalId] ?? null;
}
const FIX_LIBRARY = {
  // ── SEO ────────────────────────────────────────────────────────────────
  "missing-meta-desc": {
    signalId: "missing-meta-desc",
    badgeLabel: "Verified fix",
    placeholders: ["domain", "pageTitle"],
    generic: {
      headline: "Add a meta description tag",
      steps: [
        "Open the HTML for {{domain}} (typically the page template or layout).",
        'Inside the <head>, add a <meta name="description"> tag with 140–160 characters of summary text describing what the page offers.',
        "Make sure each page has its own unique description, not a site-wide one."
      ],
      code: '<meta name="description" content="A 140–160 character summary of {{pageTitle}} that describes what the page offers and includes one primary keyword.">',
      location: "<head> of every page"
    },
    byStack: {
      wordpress: {
        headline: "Add a meta description via Yoast SEO or All in One SEO",
        steps: [
          "Install Yoast SEO (or All in One SEO) from Plugins → Add New.",
          "Edit each page/post — scroll to the SEO panel below the editor.",
          'Fill in the "Meta description" field (140–160 characters).',
          "Update the page. Yoast injects the <meta> tag into the rendered <head>."
        ],
        code: '<!-- Yoast renders this automatically — no manual code edit needed. -->\n<meta name="description" content="…filled by the SEO plugin…">',
        location: "Yoast SEO / AIOSEO panel inside each page editor"
      },
      nextjs: {
        headline: "Set the description in the page metadata export",
        steps: [
          "Open the page file (app/page.tsx or pages/index.tsx).",
          "Export a metadata object (App Router) or use next/head (Pages Router).",
          "Provide a 140–160 character description."
        ],
        code: '// app/page.tsx\nexport const metadata = {\n  title: "{{pageTitle}}",\n  description: "A 140–160 character summary of {{pageTitle}} for {{domain}}.",\n};',
        location: "app/page.tsx (App Router) or pages/<file>.tsx with next/head"
      },
      shopify: {
        headline: "Set the meta description in the theme.liquid SEO settings",
        steps: [
          "In Shopify admin, go to Online Store → Preferences.",
          'Enter a description in "Homepage meta description".',
          "For per-product pages, edit each product → Search engine listing → Description."
        ],
        code: '{%- if page_description -%}\n  <meta name="description" content="{{ page_description | escape }}">\n{%- endif -%}',
        location: "layout/theme.liquid <head> — check it already includes the snippet above"
      }
    }
  },
  "missing-og-tags": {
    signalId: "missing-og-tags",
    badgeLabel: "Verified fix",
    placeholders: ["domain", "pageTitle"],
    generic: {
      headline: "Add Open Graph tags for social previews",
      steps: [
        "Inside <head>, add the four core Open Graph tags: og:title, og:description, og:image, og:url.",
        "Use an absolute https:// URL for og:image — not a relative path.",
        "Image should be 1200×630 px for best LinkedIn / Facebook / X rendering."
      ],
      code: '<meta property="og:title" content="{{pageTitle}}">\n<meta property="og:description" content="A 140–160 character summary.">\n<meta property="og:image" content="https://{{domain}}/og-image.jpg">\n<meta property="og:url" content="https://{{domain}}/">\n<meta property="og:type" content="website">',
      location: "<head> of every page"
    },
    byStack: {
      nextjs: {
        headline: "Set openGraph in the metadata export",
        steps: [
          "Add openGraph fields to your page metadata.",
          "Place a 1200×630 og-image.jpg in your /public folder."
        ],
        code: 'export const metadata = {\n  title: "{{pageTitle}}",\n  openGraph: {\n    title: "{{pageTitle}}",\n    description: "A 140–160 character summary.",\n    url: "https://{{domain}}/",\n    images: ["https://{{domain}}/og-image.jpg"],\n    type: "website",\n  },\n};',
        location: "app/page.tsx metadata export"
      }
    }
  },
  "no-canonical": {
    signalId: "no-canonical",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add a canonical link tag",
      steps: [
        'For every page, add a <link rel="canonical"> in the <head> pointing to the preferred URL.',
        "Use absolute URLs, not relative.",
        "For paginated archives, point each page to itself (not page 1)."
      ],
      code: '<link rel="canonical" href="https://{{domain}}/">',
      location: "<head> of every page"
    },
    byStack: {
      nextjs: {
        headline: "Set alternates.canonical in metadata",
        steps: [
          "Set alternates.canonical in the page-level metadata export.",
          "For dynamic routes, build the URL from the route params."
        ],
        code: 'export const metadata = {\n  alternates: { canonical: "https://{{domain}}/" },\n};',
        location: "app/page.tsx"
      },
      wordpress: {
        headline: "Yoast SEO / RankMath inserts canonical tags automatically",
        steps: [
          "If Yoast or RankMath is installed, canonical tags are emitted automatically.",
          "If neither plugin is installed, add one (Plugins → Add New → Yoast SEO)."
        ],
        code: '<!-- Yoast renders this automatically -->\n<link rel="canonical" href="https://{{domain}}/">',
        location: "Yoast SEO plugin handles this — verify by viewing page source"
      }
    }
  },
  "no-schema": {
    signalId: "no-schema",
    badgeLabel: "Verified fix",
    placeholders: ["domain", "pageTitle"],
    generic: {
      headline: "Add JSON-LD structured data",
      steps: [
        'Inside <head> (or just before </body>), add a <script type="application/ld+json"> block.',
        "Use the type that matches the page: WebSite for the homepage, Organization for the about page, Article for blog posts, Product for shop pages.",
        "Validate the result with Google Rich Results Test before deploying."
      ],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebSite",\n  "name": "{{pageTitle}}",\n  "url": "https://{{domain}}/"\n}\n<\/script>',
      location: "<head> or just before </body>"
    }
  },
  "missing-title": {
    signalId: "missing-title",
    badgeLabel: "Verified fix",
    placeholders: ["domain", "pageTitle"],
    generic: {
      headline: "Add a unique <title> tag to every page",
      steps: [
        "Inside <head>, add a <title> tag.",
        "Keep it under 60 characters — Google truncates after that.",
        "Each page should have its own unique title."
      ],
      code: "<title>{{pageTitle}} — {{domain}}</title>",
      location: "<head>"
    }
  },
  "title-too-long": {
    signalId: "title-too-long",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle"],
    generic: {
      headline: "Shorten the <title> to under 60 characters",
      steps: [
        "Open the page template / metadata for {{pageTitle}}.",
        "Trim the title to ≤60 characters — front-load the most important words.",
        "Move secondary words (brand suffix, location) to the end."
      ],
      code: "<title>{{pageTitle}}</title>",
      location: "<head>"
    }
  },
  "no-sitemap": {
    signalId: "no-sitemap",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Generate sitemap.xml at the site root",
      steps: [
        "Generate a sitemap listing every public URL.",
        "Place it at https://{{domain}}/sitemap.xml.",
        "Add a Sitemap: line to robots.txt so crawlers find it.",
        "Submit it in Google Search Console → Sitemaps."
      ],
      code: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://{{domain}}/</loc>\n    <lastmod>2024-01-01</lastmod>\n  </url>\n</urlset>',
      location: "https://{{domain}}/sitemap.xml"
    },
    byStack: {
      wordpress: {
        headline: "Yoast SEO generates sitemap.xml automatically",
        steps: [
          "Install Yoast SEO (or RankMath).",
          "Visit https://{{domain}}/sitemap.xml — Yoast generates it on the fly.",
          "Submit the URL in Google Search Console."
        ],
        code: "<!-- Generated automatically at /sitemap_index.xml by Yoast -->",
        location: "Yoast SEO plugin → Features → XML sitemaps"
      },
      nextjs: {
        headline: "Add app/sitemap.ts",
        steps: [
          "Create app/sitemap.ts (App Router).",
          "Export a default function returning an array of URL entries.",
          "Next.js serves it at /sitemap.xml automatically."
        ],
        code: 'import type { MetadataRoute } from "next";\n\nexport default function sitemap(): MetadataRoute.Sitemap {\n  return [\n    { url: "https://{{domain}}/", lastModified: new Date() },\n  ];\n}',
        location: "app/sitemap.ts"
      }
    }
  },
  "no-robots-txt": {
    signalId: "no-robots-txt",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add a robots.txt file",
      steps: [
        "Create a plain-text file named robots.txt.",
        "Put it at https://{{domain}}/robots.txt.",
        "Reference your sitemap so crawlers can find it."
      ],
      code: "User-agent: *\nAllow: /\n\nSitemap: https://{{domain}}/sitemap.xml",
      location: "https://{{domain}}/robots.txt"
    }
  },
  "missing-html-lang": {
    signalId: "missing-html-lang",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add lang attribute to <html>",
      steps: [
        "Open your root layout / index.html.",
        'Set the lang attribute on <html> to your primary language (e.g. "en", "en-GB", "es").',
        "This helps screen readers pick the right pronunciation engine."
      ],
      code: '<html lang="en">',
      location: "Root layout or index.html"
    }
  },
  "no-viewport-meta": {
    signalId: "no-viewport-meta",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add the responsive viewport meta tag",
      steps: [
        "Inside <head>, add the standard responsive viewport meta tag.",
        "Without it, mobile browsers render the page at 980px wide and zoom out — destroying mobile usability."
      ],
      code: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      location: "<head>"
    }
  },
  // ── Performance ────────────────────────────────────────────────────────
  "no-image-compression": {
    signalId: "no-image-compression",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Compress images and serve modern formats",
      steps: [
        "Run images through a tool like Squoosh.app or Sharp on your build server.",
        "Convert JPEG/PNG to WebP (40–70% smaller) or AVIF (50–90% smaller).",
        "Serve modern formats with <picture> + <source> for browser fallback."
      ],
      code: '<picture>\n  <source srcset="hero.avif" type="image/avif">\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600" loading="lazy">\n</picture>',
      location: "Wherever <img> tags are emitted"
    },
    byStack: {
      nextjs: {
        headline: "Use next/image — automatic format conversion",
        steps: [
          "Replace <img> with <Image> from next/image.",
          "Next.js converts to WebP/AVIF automatically and serves the right size per device."
        ],
        code: 'import Image from "next/image";\n\n<Image src="/hero.jpg" alt="…" width={1200} height={600} priority />',
        location: "Anywhere you currently use <img>"
      },
      wordpress: {
        headline: "Install ShortPixel or Smush, enable WebP delivery",
        steps: [
          "Install ShortPixel Image Optimizer (or Smush).",
          'In settings, enable "Create WebP versions" and "Deliver WebP via .htaccess".',
          'Click "Bulk Optimize" to process the existing media library.'
        ],
        code: "<!-- ShortPixel handles this automatically — no manual edits. -->",
        location: "WordPress admin → ShortPixel settings"
      }
    }
  },
  "no-webp": {
    signalId: "no-webp",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Serve WebP / AVIF images with <picture> fallback",
      steps: [
        "Generate a .webp version of every JPEG/PNG (Squoosh, Sharp, ImageMagick).",
        'Use <picture> with <source type="image/webp"> so browsers that support WebP fetch it; old browsers fall back to the JPEG.'
      ],
      code: '<picture>\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600">\n</picture>',
      location: "Image markup"
    }
  },
  "no-webp-verified": {
    signalId: "no-webp-verified",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Lighthouse confirms images can be served as WebP/AVIF",
      steps: [
        "Lighthouse identified specific images that would shrink dramatically as WebP/AVIF.",
        "Convert them with Squoosh / Sharp / ImageMagick.",
        "Serve modern formats with <picture> for browser fallback."
      ],
      code: '<picture>\n  <source srcset="hero.avif" type="image/avif">\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600" loading="lazy">\n</picture>',
      location: "Wherever the flagged <img> tags appear"
    }
  },
  "no-gzip": {
    signalId: "no-gzip",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Enable gzip or brotli compression at the server level",
      steps: [
        "Enable compression in your web server config (nginx: gzip on; / brotli on; — Apache: mod_deflate).",
        "Compress text/html, text/css, application/javascript, application/json, image/svg+xml.",
        'Verify with curl -H "Accept-Encoding: gzip" -I https://{{domain}}/ — look for "content-encoding: gzip" in the response headers.'
      ],
      code: "# nginx.conf\ngzip on;\ngzip_types text/css application/javascript application/json image/svg+xml;\ngzip_min_length 256;",
      location: "Web server config (nginx.conf, .htaccess, Cloudflare dashboard)"
    }
  },
  "no-response-compression": {
    signalId: "no-response-compression",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Enable gzip or brotli compression on the origin",
      steps: [
        "Enable compression in your web server config or via Cloudflare/CDN dashboard.",
        "Brotli compresses ~15% better than gzip — prefer it if available.",
        'Verify with curl -H "Accept-Encoding: br, gzip" -I — look for content-encoding header.'
      ],
      code: "# nginx with brotli module\nbrotli on;\nbrotli_types text/css application/javascript application/json image/svg+xml;",
      location: "nginx.conf or Cloudflare → Speed → Optimization → Brotli"
    }
  },
  "render-blocking-resources": {
    signalId: "render-blocking-resources",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Defer or async non-critical scripts; inline critical CSS",
      steps: [
        "Add the defer attribute to every <script> in <head> that doesn't need to run before parsing finishes.",
        `For external CSS that isn't above-the-fold, use the rel="preload" + onload swap pattern.`,
        "Inline the critical above-the-fold CSS in <style> in <head>."
      ],
      code: `<!-- Defer non-critical scripts -->
<script src="/app.js" defer><\/script>

<!-- Async-load non-critical CSS -->
<link rel="preload" href="/non-critical.css" as="style" onload="this.rel='stylesheet'">
<noscript><link rel="stylesheet" href="/non-critical.css"></noscript>`,
      location: "<head>"
    }
  },
  "blocking-scripts-in-head": {
    signalId: "blocking-scripts-in-head",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add defer or async to <script> tags in <head>",
      steps: [
        "For scripts that don't modify above-the-fold content, add defer.",
        "For scripts that are independent of DOM order (analytics), use async.",
        "For scripts you can move to the bottom of <body>, do that instead."
      ],
      code: '<script src="/app.js" defer><\/script>\n<script src="/analytics.js" async><\/script>',
      location: "<head>"
    }
  },
  "no-font-display": {
    signalId: "no-font-display",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add font-display: swap to @font-face rules",
      steps: [
        "Find every @font-face declaration in your CSS (or your Google Fonts <link>).",
        "Add font-display: swap; — this tells the browser to render text in a fallback font immediately and swap to the custom font once it loads.",
        "For Google Fonts, append &display=swap to the <link> URL."
      ],
      code: '@font-face {\n  font-family: "Inter";\n  src: url("/fonts/inter.woff2") format("woff2");\n  font-display: swap;\n}\n\n<!-- Google Fonts: append &display=swap -->\n<link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet">',
      location: "CSS file with @font-face / Google Fonts <link>"
    }
  },
  "lcp-image-preload": {
    signalId: "lcp-image-preload",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Preload the LCP (hero) image",
      steps: [
        "Identify the largest above-the-fold image (your LCP element).",
        'Add a <link rel="preload" as="image"> to <head> with the image URL.',
        "For responsive images, include imagesrcset and imagesizes so the right resolution preloads."
      ],
      code: '<link rel="preload" as="image" href="/hero.jpg" imagesrcset="/hero-800.jpg 800w, /hero-1600.jpg 1600w" imagesizes="100vw">',
      location: "<head>"
    },
    byStack: {
      nextjs: {
        headline: "Use next/image with priority on the LCP image",
        steps: [
          "On the hero <Image>, set priority.",
          "Next.js emits the preload <link> automatically."
        ],
        code: '<Image src="/hero.jpg" alt="…" width={1600} height={800} priority />',
        location: "Hero image component"
      }
    }
  },
  "no-caching": {
    signalId: "no-caching",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Set long-lived Cache-Control headers on static assets",
      steps: [
        "Configure your web server / CDN to send Cache-Control: public, max-age=31536000, immutable on hashed static files (CSS, JS, images, fonts).",
        "For HTML, use a short cache (Cache-Control: public, max-age=0, must-revalidate) so updates roll out instantly."
      ],
      code: '# nginx — long cache for hashed assets\nlocation ~* \\.(?:css|js|woff2|jpg|png|webp|svg)$ {\n  add_header Cache-Control "public, max-age=31536000, immutable";\n}\n\n# Short cache for HTML\nlocation / {\n  add_header Cache-Control "public, max-age=0, must-revalidate";\n}',
      location: "nginx.conf / Cloudflare Page Rules / vercel.json"
    }
  },
  // ── Security ───────────────────────────────────────────────────────────
  "no-https": {
    signalId: "no-https",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Move the entire site to HTTPS",
      steps: [
        "Issue a free TLS cert via Let's Encrypt (most hosts have one-click). Cloudflare also issues a free edge cert.",
        "Configure the server to redirect every http:// request to https:// with a 301.",
        "Update internal links / canonical URLs / sitemap to use https://."
      ],
      code: "# nginx — force HTTPS\nserver {\n  listen 80;\n  server_name {{domain}};\n  return 301 https://$host$request_uri;\n}",
      location: `nginx.conf or your host's "Force HTTPS" toggle`
    }
  },
  "no-hsts": {
    signalId: "no-hsts",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Send the Strict-Transport-Security header",
      steps: [
        "Add the HSTS header to your origin / CDN config.",
        "Start with a small max-age (e.g. 300) for one day to verify nothing breaks.",
        "After verifying, raise max-age to 31536000 (1 year) and add includeSubDomains.",
        "Only enable preload after you're fully confident — it's irreversible."
      ],
      code: "Strict-Transport-Security: max-age=31536000; includeSubDomains",
      location: "Web server / CDN response headers"
    }
  },
  "no-security-headers": {
    signalId: "no-security-headers",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add the core security response headers",
      steps: [
        "Add X-Content-Type-Options to stop MIME sniffing.",
        "Add X-Frame-Options or a frame-ancestors CSP directive to stop clickjacking.",
        "Add Referrer-Policy to limit information leaks in the Referer header.",
        "Add a baseline Content-Security-Policy (start in Report-Only mode)."
      ],
      code: "X-Content-Type-Options: nosniff\nX-Frame-Options: DENY\nReferrer-Policy: strict-origin-when-cross-origin\nContent-Security-Policy: default-src 'self'; img-src 'self' data: https:; script-src 'self'",
      location: "Web server / CDN response headers"
    }
  },
  // ── Accessibility / UX ────────────────────────────────────────────────
  "missing-alt-text": {
    signalId: "missing-alt-text",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add alt text to every <img> tag",
      steps: [
        "For informational images, write 1-sentence alt describing the content.",
        'For decorative images (background patterns, dividers), use alt="" — empty alt tells screen readers to skip.',
        "NEVER omit the attribute entirely."
      ],
      code: '<!-- Informational image -->\n<img src="hero.jpg" alt="A team meeting in a sunlit office.">\n\n<!-- Decorative image -->\n<img src="divider.svg" alt="" role="presentation">',
      location: "Every <img> tag"
    }
  },
  "low-contrast": {
    signalId: "low-contrast",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Raise text/background contrast to ≥4.5:1 (WCAG AA)",
      steps: [
        "Open the page in browser DevTools and toggle the accessibility panel — it flags every contrast failure.",
        "For each failure, darken the foreground or lighten the background until the panel shows ≥4.5:1.",
        "Large text (≥18pt or ≥14pt bold) needs only 3:1, but match 4.5:1 site-wide for simplicity."
      ],
      code: "/* Bad — 3.2:1 */\ncolor: #888;  background: #fff;\n\n/* Good — 4.6:1 */\ncolor: #595959;  background: #fff;",
      location: "CSS rules for affected text"
    }
  },
  "small-touch-targets": {
    signalId: "small-touch-targets",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Make tappable elements at least 44×44 px",
      steps: [
        "Find buttons, links, icons that are smaller than 44×44 px on mobile.",
        "Bump min-width / min-height to 44px, or add padding so the hit area expands without changing the visual size."
      ],
      code: "button, a.button, .icon-btn {\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0.5rem 0.75rem;\n}",
      location: "CSS for buttons / interactive elements"
    }
  },
  // ── Content / SEO ──────────────────────────────────────────────────────
  "thin-content": {
    signalId: "thin-content",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle"],
    generic: {
      headline: "Expand thin pages past 300 words of unique content",
      steps: [
        "Aim for ≥300 words on landing pages, ≥600 on blog posts.",
        "Cover the core question, related sub-questions, and one concrete example.",
        "Avoid duplicating the meta description — search engines weight on-page text more."
      ],
      code: "<!-- No code change — this is a content task. -->\n<!-- Target: 300+ words for {{pageTitle}}. -->",
      location: "Page body content"
    }
  },
  "low-content": {
    signalId: "low-content",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle"],
    generic: {
      headline: "Expand the main content of {{pageTitle}}",
      steps: [
        "Add at least 300–500 words of unique copy that answers the user's question.",
        "Use H2 and H3 subheadings to break up sections — each subheading is a discoverability hook.",
        "Include one concrete example, statistic, or quote so the page is more than placeholder text."
      ],
      code: "<!-- No code change — this is a content task. -->",
      location: "Page body"
    }
  },
  // ── Performance (additional) ───────────────────────────────────────────
  "slow-lcp": {
    signalId: "slow-lcp",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Reduce Largest Contentful Paint (LCP)",
      steps: [
        "Identify the LCP element (usually the hero image or largest heading) using Chrome DevTools → Performance.",
        'Preload the LCP image with <link rel="preload" as="image"> in <head>.',
        "Ensure the LCP image is served in WebP/AVIF and compressed.",
        "Remove render-blocking scripts and stylesheets above the LCP element.",
        "Use a CDN so the asset is served from a node close to the user."
      ],
      code: '<!-- Preload the LCP image -->\n<link rel="preload" as="image" href="/hero.webp" fetchpriority="high">\n\n<!-- Ensure the image has explicit dimensions -->\n<img src="/hero.webp" alt="…" width="1200" height="600" fetchpriority="high">',
      location: "<head> and hero image markup"
    },
    byStack: {
      nextjs: {
        headline: "Use next/image with priority on the hero image",
        steps: [
          "Replace the hero <img> with <Image> from next/image.",
          "Add the priority prop — Next.js emits a preload <link> automatically.",
          "Set explicit width and height to prevent CLS."
        ],
        code: 'import Image from "next/image";\n\n<Image src="/hero.webp" alt="…" width={1200} height={600} priority />',
        location: "Hero section component"
      }
    }
  },
  "unused-javascript": {
    signalId: "unused-javascript",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Remove or defer unused JavaScript",
      steps: [
        "Open Chrome DevTools → Coverage tab, reload the page, and identify JS files with >50% unused bytes.",
        "For third-party scripts (analytics, chat widgets), load them with async or defer.",
        "For your own bundles, use code-splitting so only the code needed for the current page loads.",
        "Remove any libraries you no longer use entirely."
      ],
      code: '<!-- Defer third-party scripts -->\n<script src="https://analytics.example.com/script.js" defer><\/script>\n\n// Webpack / Vite dynamic import for code splitting\nconst HeavyComponent = React.lazy(() => import("./HeavyComponent"));',
      location: "<head> scripts and JS bundle config"
    },
    byStack: {
      nextjs: {
        headline: "Use dynamic imports and next/script for third-party scripts",
        steps: [
          "Replace heavy imports with dynamic(() => import(...)) for components not needed on first render.",
          'Use <Script strategy="lazyOnload"> for analytics and chat widgets.'
        ],
        code: 'import dynamic from "next/dynamic";\nimport Script from "next/script";\n\nconst HeavyChart = dynamic(() => import("./HeavyChart"), { ssr: false });\n\n// In layout:\n<Script src="https://analytics.example.com/script.js" strategy="lazyOnload" />',
        location: "app/layout.tsx and component files"
      }
    }
  },
  "third-party-blocking": {
    signalId: "third-party-blocking",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Defer or self-host blocking third-party scripts",
      steps: [
        "Add async or defer to every third-party <script> tag.",
        "Move non-critical scripts (chat, heatmaps, A/B testing) to load after the page is interactive.",
        "For analytics, consider self-hosting or using a privacy-first alternative that loads asynchronously.",
        "Use Resource Hints (dns-prefetch, preconnect) for domains you can't defer."
      ],
      code: '<!-- Async third-party scripts -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXX"><\/script>\n\n<!-- Preconnect to critical third-party origins -->\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="dns-prefetch" href="https://analytics.example.com">',
      location: "<head>"
    }
  },
  "large-dom": {
    signalId: "large-dom",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Reduce DOM size below 1,500 nodes",
      steps: [
        "Open Chrome DevTools → Performance → DOM size to see the current count.",
        "Virtualise long lists — only render the rows visible in the viewport (react-window, TanStack Virtual).",
        "Remove hidden elements that are always in the DOM but never shown (use conditional rendering instead of CSS display:none).",
        "Flatten deeply nested wrapper divs — each extra level adds nodes."
      ],
      code: '// React: virtualise a long list\nimport { FixedSizeList } from "react-window";\n\n<FixedSizeList height={600} itemCount={items.length} itemSize={50} width="100%">\n  {({ index, style }) => <div style={style}>{items[index]}</div>}\n</FixedSizeList>',
      location: "Components that render large lists or deeply nested markup"
    }
  },
  "no-lazy-loading": {
    signalId: "no-lazy-loading",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: 'Add loading="lazy" to below-the-fold images',
      steps: [
        'Add loading="lazy" to every <img> that is not visible on first load (below the fold).',
        "Do NOT add it to the LCP (hero) image — that should load eagerly.",
        "Also add width and height attributes to prevent CLS while images load."
      ],
      code: '<!-- Below-the-fold images -->\n<img src="product.webp" alt="…" width="400" height="300" loading="lazy">\n\n<!-- Hero image — eager (no lazy) -->\n<img src="hero.webp" alt="…" width="1200" height="600" fetchpriority="high">',
      location: "All <img> tags below the fold"
    },
    byStack: {
      nextjs: {
        headline: "next/image lazy-loads by default — just set priority on the hero",
        steps: [
          "next/image lazy-loads all images by default.",
          "Add priority to the hero/LCP image only — this disables lazy loading for that one image and emits a preload."
        ],
        code: '// Hero — eager\n<Image src="/hero.webp" alt="…" width={1200} height={600} priority />\n\n// All other images — lazy by default\n<Image src="/product.webp" alt="…" width={400} height={300} />',
        location: "Image components"
      }
    }
  },
  "no-preconnect": {
    signalId: "no-preconnect",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add preconnect hints for critical third-party origins",
      steps: [
        "Identify the third-party origins your page fetches on load (fonts, analytics, CDN).",
        'Add <link rel="preconnect"> for each critical origin in <head>.',
        `Add <link rel="dns-prefetch"> as a fallback for browsers that don't support preconnect.`,
        "Limit to 3–5 origins — too many preconnects waste connections."
      ],
      code: '<!-- Google Fonts -->\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n\n<!-- Analytics -->\n<link rel="dns-prefetch" href="https://www.google-analytics.com">',
      location: "<head>"
    }
  },
  "no-cache-headers": {
    signalId: "no-cache-headers",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add Cache-Control and ETag headers to static assets",
      steps: [
        "Configure your web server to send Cache-Control: public, max-age=31536000, immutable on hashed static files.",
        "For HTML documents, use Cache-Control: public, max-age=0, must-revalidate.",
        "Add ETag or Last-Modified so browsers can revalidate efficiently."
      ],
      code: '# nginx\nlocation ~* \\.(css|js|woff2|jpg|png|webp|svg|ico)$ {\n  add_header Cache-Control "public, max-age=31536000, immutable";\n  etag on;\n}\nlocation / {\n  add_header Cache-Control "public, max-age=0, must-revalidate";\n  etag on;\n}',
      location: "nginx.conf / .htaccess / CDN cache rules"
    }
  },
  "no-hreflang": {
    signalId: "no-hreflang",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add hreflang tags for multi-language / multi-region pages",
      steps: [
        'For each language/region variant of a page, add a <link rel="alternate" hreflang="…"> in <head>.',
        "Always include an x-default fallback pointing to the default language version.",
        "Use BCP 47 language codes (e.g. en, en-GB, fr, de).",
        "Each page must link to ALL its variants, including itself."
      ],
      code: '<link rel="alternate" hreflang="en" href="https://{{domain}}/en/">\n<link rel="alternate" hreflang="fr" href="https://{{domain}}/fr/">\n<link rel="alternate" hreflang="x-default" href="https://{{domain}}/">',
      location: "<head> of every page that has language variants"
    }
  },
  "no-favicon": {
    signalId: "no-favicon",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add a favicon",
      steps: [
        "Create a 32×32 px favicon.ico and a 180×180 px apple-touch-icon.png.",
        "Place them in the site root (https://{{domain}}/favicon.ico).",
        "Add the <link> tags to <head>.",
        "Use realfavicongenerator.net to generate all required sizes at once."
      ],
      code: '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" href="/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      location: "<head>"
    }
  },
  "no-mobile-layout": {
    signalId: "no-mobile-layout",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Make the layout responsive for mobile screens",
      steps: [
        'Add the viewport meta tag if missing: <meta name="viewport" content="width=device-width, initial-scale=1">.',
        "Use CSS media queries or a CSS framework (Tailwind, Bootstrap) to adjust layout at small breakpoints.",
        "Test at 375px width (iPhone SE) — the most common small viewport.",
        "Avoid fixed pixel widths on containers — use max-width with 100% width instead."
      ],
      code: "/* Responsive container */\n.container {\n  width: 100%;\n  max-width: 1200px;\n  padding: 0 1rem;\n  margin: 0 auto;\n}\n\n/* Stack columns on mobile */\n@media (max-width: 768px) {\n  .columns {\n    flex-direction: column;\n  }\n}",
      location: "Main CSS file / layout component"
    }
  },
  "no-aria-labels": {
    signalId: "no-aria-labels",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add ARIA labels to interactive elements without visible text",
      steps: [
        "Find icon buttons, close buttons, and form controls that have no visible label.",
        'Add aria-label="Descriptive action" to each one.',
        "For elements that label another element, use aria-labelledby pointing to the label's id.",
        "Verify with a screen reader (NVDA, VoiceOver) or the axe browser extension."
      ],
      code: '<!-- Icon button -->\n<button aria-label="Close dialog">\n  <svg aria-hidden="true">…</svg>\n</button>\n\n<!-- Search input -->\n<input type="search" aria-label="Search products" placeholder="Search…">',
      location: "Interactive elements without visible text labels"
    }
  },
  "no-skip-nav": {
    signalId: "no-skip-nav",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add a skip-to-main-content link for keyboard users",
      steps: [
        "Add a visually-hidden link as the very first element in <body>.",
        "Make it visible on focus (keyboard Tab) so sighted keyboard users can use it.",
        "The link should point to the id of the main content area."
      ],
      code: '<!-- HTML -->\n<a href="#main-content" class="skip-link">Skip to main content</a>\n<main id="main-content">…</main>\n\n/* CSS */\n.skip-link {\n  position: absolute;\n  top: -40px;\n  left: 0;\n  background: #000;\n  color: #fff;\n  padding: 8px;\n  z-index: 100;\n}\n.skip-link:focus {\n  top: 0;\n}',
      location: "First element in <body> + CSS"
    }
  },
  // ── SEO (additional) ───────────────────────────────────────────────────
  "missing-h1": {
    signalId: "missing-h1",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle"],
    generic: {
      headline: "Add exactly one <h1> tag per page",
      steps: [
        "Every page should have exactly one <h1> — the primary topic of the page.",
        "The <h1> should contain the main keyword for the page.",
        "It does not have to match the <title> tag exactly, but should be closely related."
      ],
      code: "<h1>{{pageTitle}}</h1>",
      location: "Top of the main content area"
    }
  },
  "multiple-h1": {
    signalId: "multiple-h1",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Reduce to exactly one <h1> per page",
      steps: [
        "Search the page HTML for all <h1> tags.",
        "Keep the most important one (usually the page title or hero heading).",
        "Demote the others to <h2> or <h3> as appropriate."
      ],
      code: "<!-- Before: two h1s -->\n<h1>Welcome to Our Site</h1>\n<h1>Our Services</h1>\n\n<!-- After: one h1, one h2 -->\n<h1>Welcome to Our Site</h1>\n<h2>Our Services</h2>",
      location: "Page HTML"
    }
  },
  "title-too-short": {
    signalId: "title-too-short",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle", "domain"],
    generic: {
      headline: "Expand the <title> to 30–60 characters",
      steps: [
        "Titles under 30 characters miss keyword opportunities and look thin in SERPs.",
        'Add the primary keyword and brand name: "Primary Keyword — Brand Name".',
        "Keep it under 60 characters to avoid truncation."
      ],
      code: "<title>{{pageTitle}} — {{domain}}</title>",
      location: "<head>"
    }
  },
  "thin-meta-desc": {
    signalId: "thin-meta-desc",
    badgeLabel: "Verified fix",
    placeholders: ["pageTitle"],
    generic: {
      headline: "Expand the meta description to 140–160 characters",
      steps: [
        "The current description is too short to be compelling in search results.",
        "Write 140–160 characters that summarise the page value and include the primary keyword.",
        'End with a soft call to action ("Learn more", "Get started free").'
      ],
      code: '<meta name="description" content="A 140–160 character summary of {{pageTitle}} that describes the value, includes the primary keyword, and ends with a soft call to action.">',
      location: "<head>"
    }
  },
  "robots-noindex": {
    signalId: "robots-noindex",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Remove the noindex directive from pages you want indexed",
      steps: [
        'Search for <meta name="robots" content="noindex"> in the page template.',
        'Remove or change it to <meta name="robots" content="index, follow">.',
        "Also check the X-Robots-Tag response header — it can set noindex at the server level.",
        "After fixing, request re-indexing in Google Search Console."
      ],
      code: '<!-- Remove this if you want the page indexed -->\n<!-- <meta name="robots" content="noindex"> -->\n\n<!-- Replace with -->\n<meta name="robots" content="index, follow">',
      location: "<head> and/or server response headers"
    }
  },
  "robots-disallow-all": {
    signalId: "robots-disallow-all",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Remove Disallow: / from robots.txt",
      steps: [
        "Open https://{{domain}}/robots.txt.",
        'Find the "Disallow: /" line under "User-agent: *".',
        'Remove it or change it to "Allow: /".',
        "This was likely left from a staging/development configuration."
      ],
      code: "User-agent: *\nAllow: /\n\nSitemap: https://{{domain}}/sitemap.xml",
      location: "https://{{domain}}/robots.txt"
    }
  },
  "sitemap-sparse": {
    signalId: "sitemap-sparse",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add all public pages to sitemap.xml",
      steps: [
        "Audit your sitemap — it appears to be missing pages.",
        "Regenerate it to include all public URLs.",
        "For large sites, use a sitemap index file pointing to multiple sitemaps.",
        "Re-submit in Google Search Console after updating."
      ],
      code: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://{{domain}}/</loc>\n    <lastmod>2024-01-01</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <!-- Add all public pages -->\n</urlset>',
      location: "https://{{domain}}/sitemap.xml"
    }
  },
  "low-internal-links": {
    signalId: "low-internal-links",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add more internal links to distribute PageRank",
      steps: [
        "Link from high-traffic pages to important but less-linked pages.",
        "Add contextual links in body copy — not just navigation.",
        "Use descriptive anchor text that includes the target page's keyword.",
        "Aim for at least 3–5 internal links per page."
      ],
      code: '<!-- Contextual internal link -->\n<p>Learn more about our <a href="/services/seo-audit">SEO audit process</a> and how it works.</p>',
      location: "Body copy of pages with few inbound internal links"
    }
  },
  "redirect-chain": {
    signalId: "redirect-chain",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Collapse redirect chains to a single hop",
      steps: [
        "Identify the chain: A → B → C. Update A to point directly to C.",
        "Each redirect adds ~100–300ms of latency and dilutes link equity.",
        "Update all internal links, sitemaps, and canonical tags to point to the final URL.",
        "Check for http → https → www chains — configure the server to do this in one 301."
      ],
      code: "# nginx — single redirect from http to https\nserver {\n  listen 80;\n  server_name {{domain}} www.{{domain}};\n  return 301 https://{{domain}}$request_uri;\n}",
      location: "Web server config / CDN redirect rules"
    }
  },
  "no-images": {
    signalId: "no-images",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add relevant images to improve engagement and SEO",
      steps: [
        "Add at least one relevant image above the fold.",
        "Use descriptive alt text for every image.",
        "Images increase dwell time and can rank in Google Image Search.",
        "Compress images and serve in WebP format."
      ],
      code: '<img src="/hero.webp" alt="Descriptive text about the image content" width="1200" height="600" loading="lazy">',
      location: "Main content area"
    }
  },
  "no-cta-above-fold": {
    signalId: "no-cta-above-fold",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add a clear call-to-action above the fold",
      steps: [
        "Place a primary CTA button in the hero section, visible without scrolling.",
        'Use action-oriented text: "Get Started Free", "Book a Demo", "Try It Now".',
        "Make the button visually prominent — high contrast, large enough to tap on mobile.",
        "The CTA should link to the most valuable next step for a new visitor."
      ],
      code: '<section class="hero">\n  <h1>Your value proposition here</h1>\n  <p>Supporting copy that explains the benefit.</p>\n  <a href="/signup" class="btn-primary">Get Started Free →</a>\n</section>',
      location: "Hero / above-the-fold section"
    }
  },
  // ── DNS / Security (provider signals) ─────────────────────────────────
  "dns:spf-missing": {
    signalId: "dns:spf-missing",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add an SPF record to your DNS",
      steps: [
        "Log in to your DNS provider (Cloudflare, GoDaddy, Route 53, etc.).",
        "Add a TXT record for the root domain (@) with the SPF policy.",
        "List all servers authorised to send email for {{domain}}.",
        "Verify with: dig TXT {{domain}} | grep spf"
      ],
      code: "# DNS TXT record\nName: @\nType: TXT\nValue: v=spf1 include:_spf.google.com include:sendgrid.net ~all\n\n# Replace the include: values with your actual mail providers.",
      location: "DNS TXT record for {{domain}}"
    }
  },
  "dns:dmarc-missing": {
    signalId: "dns:dmarc-missing",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Add a DMARC record to your DNS",
      steps: [
        "Add a TXT record at _dmarc.{{domain}}.",
        "Start with p=none (monitor mode) to collect reports without blocking email.",
        "After reviewing reports for 2–4 weeks, move to p=quarantine, then p=reject.",
        "Verify with: dig TXT _dmarc.{{domain}}"
      ],
      code: "# DNS TXT record\nName: _dmarc\nType: TXT\nValue: v=DMARC1; p=none; rua=mailto:dmarc-reports@{{domain}}; ruf=mailto:dmarc-failures@{{domain}}; fo=1",
      location: "DNS TXT record at _dmarc.{{domain}}"
    }
  },
  "tls:cert-expiring-soon": {
    signalId: "tls:cert-expiring-soon",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Renew the TLS certificate before it expires",
      steps: [
        "Check the expiry date: echo | openssl s_client -connect {{domain}}:443 2>/dev/null | openssl x509 -noout -dates",
        "If using Let's Encrypt, run: certbot renew",
        "If using a managed cert (Cloudflare, AWS ACM), it auto-renews — check the dashboard for errors.",
        "Set up a monitoring alert (e.g. UptimeRobot) to warn 30 days before expiry."
      ],
      code: "# Let's Encrypt renewal\ncertbot renew --dry-run  # test first\ncertbot renew            # then renew\n\n# Add to cron for automatic renewal\n0 0,12 * * * certbot renew --quiet",
      location: "Server / hosting control panel"
    }
  },
  "tls:mixed-content": {
    signalId: "tls:mixed-content",
    badgeLabel: "Verified fix",
    placeholders: ["domain"],
    generic: {
      headline: "Fix mixed content — load all resources over HTTPS",
      steps: [
        "Open Chrome DevTools → Console — mixed content warnings show the exact URLs.",
        "Update every http:// resource URL to https://.",
        "For images and scripts loaded from your own domain, use protocol-relative URLs (//{{domain}}/…) or absolute https:// URLs.",
        `Enable Cloudflare's "Automatic HTTPS Rewrites" as a safety net.`
      ],
      code: '<!-- Before -->\n<img src="http://{{domain}}/image.jpg">\n<script src="http://cdn.example.com/lib.js"><\/script>\n\n<!-- After -->\n<img src="https://{{domain}}/image.jpg">\n<script src="https://cdn.example.com/lib.js"><\/script>',
      location: "All resource URLs in HTML, CSS, and JS"
    }
  },
  // ── Image audit (provider signals) ────────────────────────────────────
  "image-audit:missing-dimensions": {
    signalId: "image-audit:missing-dimensions",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Add explicit width and height to every <img> tag",
      steps: [
        "Add width and height attributes matching the image's natural dimensions.",
        "This lets the browser reserve space before the image loads, preventing Cumulative Layout Shift (CLS).",
        "Use CSS to make images responsive: img { max-width: 100%; height: auto; }"
      ],
      code: '<!-- Before -->\n<img src="hero.jpg" alt="…">\n\n<!-- After -->\n<img src="hero.jpg" alt="…" width="1200" height="600">\n\n/* CSS to keep it responsive */\nimg { max-width: 100%; height: auto; }',
      location: "All <img> tags"
    }
  },
  "image-audit:missing-lazy-load": {
    signalId: "image-audit:missing-lazy-load",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: 'Add loading="lazy" to below-the-fold images',
      steps: [
        'Add loading="lazy" to images that are not visible on first load.',
        "Do NOT add it to the hero/LCP image — that should load eagerly.",
        "This defers off-screen image downloads, improving initial page load time."
      ],
      code: '<img src="product.webp" alt="…" width="400" height="300" loading="lazy">',
      location: "Below-the-fold <img> tags"
    }
  },
  "image-audit:legacy-formats": {
    signalId: "image-audit:legacy-formats",
    badgeLabel: "Verified fix",
    placeholders: [],
    generic: {
      headline: "Convert JPEG/PNG images to WebP or AVIF",
      steps: [
        "Convert images using Squoosh.app (browser-based) or Sharp (Node.js build step).",
        "WebP is ~30% smaller than JPEG at the same quality; AVIF is ~50% smaller.",
        "Use <picture> with <source> for browser fallback."
      ],
      code: '<picture>\n  <source srcset="image.avif" type="image/avif">\n  <source srcset="image.webp" type="image/webp">\n  <img src="image.jpg" alt="…" width="800" height="600" loading="lazy">\n</picture>',
      location: "All <img> tags using JPEG or PNG"
    }
  }
};
Object.keys(FIX_LIBRARY).length;
const MAX_SIGNALS_TO_EXPLAIN = 8;
const EXPLANATION_TIMEOUT_MS = 25e3;
function buildSignalContext(signal, probe, lhData, detectedTech) {
  const ctx = {
    signal: {
      id: signal.id,
      title: signal.title,
      description: signal.description,
      severity: signal.severity,
      category: signal.category,
      scoreDeduction: signal.scoreDeduction,
      detail: signal.detail
    },
    site: {
      url: (probe == null ? void 0 : probe.finalUrl) ?? "unknown",
      responseTimeMs: probe == null ? void 0 : probe.responseTimeMs,
      hasHttps: probe == null ? void 0 : probe.hasHttps,
      htmlBytes: probe == null ? void 0 : probe.htmlBytes,
      htmlLang: probe == null ? void 0 : probe.htmlLang,
      imagesWithoutAlt: probe == null ? void 0 : probe.imagesWithoutAlt,
      isCompressed: probe == null ? void 0 : probe.isCompressed,
      blockingScriptsInHead: probe == null ? void 0 : probe.blockingScriptsInHead,
      renderBlockingStylesheets: probe == null ? void 0 : probe.renderBlockingStylesheets
    },
    detectedStack: detectedTech.map((t) => `${t.name} (${t.category})`)
  };
  if (lhData) {
    ctx.lighthouse = lhData;
  }
  return JSON.stringify(ctx, null, 2);
}
function buildVerifiedFix(signal, probe, detectedTech) {
  const template = getFixTemplate(signal.id);
  if (!template) return null;
  const { variant, stackUsed } = pickFixVariant(template, detectedTech);
  let domain = "";
  try {
    if (probe == null ? void 0 : probe.finalUrl) {
      domain = new URL(probe.finalUrl).hostname;
    }
  } catch {
    domain = "";
  }
  const placeholderValues = {
    domain: domain || "your-site.com",
    pageTitle: signal.title.slice(0, 60)
  };
  return {
    headline: fillPlaceholders(variant.headline, placeholderValues),
    steps: variant.steps.map((s) => fillPlaceholders(s, placeholderValues)),
    code: fillPlaceholders(variant.code, placeholderValues),
    location: fillPlaceholders(variant.location, placeholderValues),
    stackUsed,
    badgeLabel: template.badgeLabel
  };
}
function selectSignalsToExplain(signals) {
  return signals.filter((s) => s.severity === "Critical" || s.severity === "Medium").sort((a, b) => b.scoreDeduction - a.scoreDeduction).slice(0, MAX_SIGNALS_TO_EXPLAIN);
}
async function generateAiExplanations(signals, probe, detectedTech) {
  var _a, _b;
  const results = /* @__PURE__ */ new Map();
  const toExplain = selectSignalsToExplain(signals);
  if (toExplain.length === 0) return results;
  const lhData = (probe == null ? void 0 : probe.lighthouse) ? {
    performanceScore: probe.lighthouse.performanceScore,
    lcpMs: probe.lighthouse.lcpMs,
    fcpMs: probe.lighthouse.fcpMs,
    tbtMs: probe.lighthouse.tbtMs,
    clsScore: probe.lighthouse.clsScore,
    lcpElement: (_a = probe.lighthouse) == null ? void 0 : _a.lcpElement,
    opportunities: (_b = probe.lighthouse) == null ? void 0 : _b.opportunities
  } : null;
  let modelUsed = "gemini-2.5-flash";
  let generateFn = null;
  try {
    const { getSecret } = await import("../server.bundle.mjs").then((n) => n.bG);
    const geminiKey = getSecret("GOOGLE_GENERATIVE_AI_API_KEY");
    const openaiKey = getSecret("OPENAI_API_KEY");
    if (geminiKey) {
      const { createGoogleGenerativeAI } = await import("../server.bundle.mjs").then((n) => n.bH);
      const { generateText } = await import("../server.bundle.mjs").then((n) => n.bI);
      const google = createGoogleGenerativeAI({ apiKey: geminiKey });
      const model = google("gemini-2.5-flash");
      generateFn = async (prompt, systemPrompt) => {
        try {
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), EXPLANATION_TIMEOUT_MS);
          try {
            const { text } = await generateText({
              model,
              system: systemPrompt,
              prompt,
              maxOutputTokens: 450,
              temperature: 0.2,
              abortSignal: ac.signal
            });
            return (text == null ? void 0 : text.trim()) ?? null;
          } finally {
            clearTimeout(timer);
          }
        } catch {
          return null;
        }
      };
    } else if (openaiKey) {
      modelUsed = "gpt-4o-mini";
      const { createOpenAI } = await import("../server.bundle.mjs").then((n) => n.bJ);
      const { generateText } = await import("../server.bundle.mjs").then((n) => n.bI);
      const openai = createOpenAI({ apiKey: openaiKey });
      const model = openai("gpt-4o-mini");
      generateFn = async (prompt, systemPrompt) => {
        try {
          const ac = new AbortController();
          const timer = setTimeout(() => ac.abort(), EXPLANATION_TIMEOUT_MS);
          try {
            const { text } = await generateText({
              model,
              system: systemPrompt,
              prompt,
              maxOutputTokens: 450,
              temperature: 0.2,
              abortSignal: ac.signal
            });
            return (text == null ? void 0 : text.trim()) ?? null;
          } finally {
            clearTimeout(timer);
          }
        } catch {
          return null;
        }
      };
    }
  } catch {
    return results;
  }
  if (!generateFn) return results;
  const CONCURRENCY = 4;
  for (let i = 0; i < toExplain.length; i += CONCURRENCY) {
    const batch = toExplain.slice(i, i + CONCURRENCY);
    await Promise.all(
      batch.map(async (signal) => {
        try {
          const context = buildSignalContext(signal, probe, lhData, detectedTech);
          const hasLibraryFix = !!getFixTemplate(signal.id);
          const systemPrompt = hasLibraryFix ? CONSTRAINED_SYSTEM_PROMPT : CONSTRAINED_SYSTEM_PROMPT_WITH_SNIPPET;
          const prompt = `Audit data + one finding (return ONLY the JSON shape from the system message):

${context}`;
          const raw = await generateFn(prompt, systemPrompt);
          if (!raw) return;
          const parsed = parseConstrainedExplanation(
            raw,
            context,
            detectedTech,
            signal.category
          );
          if (!parsed.ok) {
            return;
          }
          const prose = `${parsed.value.whatChanged} ${parsed.value.whyItMatters}`.trim();
          results.set(signal.id, {
            signalId: signal.id,
            prose,
            structured: parsed.value,
            modelUsed
          });
        } catch {
        }
      })
    );
  }
  return results;
}
const ALL_PROVIDERS = [
  techDetectorProvider,
  // fast, in-process — run first so AI explanations have stack info
  wappalyzerProvider,
  // 3,000-tech Wappalyzer database — augments tech-detector
  wpStackHealthProvider,
  // WordPress core/plugin/theme version freshness vs wordpress.org (silent no-op on non-WP sites)
  cruxFieldProvider,
  // Chrome UX Report field data — promotes performance evidence from `lab` to `field` (silent no-op on low-traffic sites)
  tlsCertHealthProvider,
  // Fast in-process TLS handshake — cert expiry, self-signed, hostname mismatch, mixed content (silent no-op on http:// sites)
  dnsHealthProvider,
  // SPF/DMARC/CAA/AAAA/MX via Cloudflare DoH — closes the SPF/DKIM verification todo as a side effect
  imageAuditProvider,
  // Pure rawHtml analyzer — CLS risk (missing dims), lazy-load coverage, modern-format opportunity, fetchpriority misuse
  waybackProvider,
  // archive.org CDX — domain age (first-seen) + change cadence trust signal; silent no-op for un-archived hosts
  contentSeoProvider,
  // pure regex on rawHtml — <50ms, no network
  schemaValidatorProvider,
  // JSON-LD parse + required-prop check — <50ms, no network
  robotsSitemapProvider,
  // robots.txt + sitemap.xml deep audit — ~2-5s with HEAD samples
  safeBrowsingProvider,
  // fast API call
  mozillaObservatoryProvider,
  // ~3-8s
  w3cValidatorProvider,
  // ~5-10s
  sslLabsProvider,
  // ~5-10s (cache hit) or null (cache miss)
  websiteCarbonProvider,
  // ~5-10s
  axeAccessibilityProvider
  // ~300-800ms (jsdom)
];
const ORCHESTRATOR_TIMEOUT_MS = 3e4;
async function runProviders(url, probe, report) {
  const outerAc = new AbortController();
  const outerTimer = setTimeout(() => outerAc.abort(new Error("orchestrator-timeout")), ORCHESTRATOR_TIMEOUT_MS);
  try {
    const providerPromises = ALL_PROVIDERS.map(async (provider) => {
      const providerAc = new AbortController();
      const providerStarted = Date.now();
      const providerTimer = setTimeout(
        () => providerAc.abort(new Error(`${provider.id}-timeout`)),
        provider.defaultTimeoutMs
      );
      const onOuterAbort = () => providerAc.abort(outerAc.signal.reason);
      outerAc.signal.addEventListener("abort", onOuterAbort, { once: true });
      try {
        const result = await provider.run(url, probe, providerAc.signal);
        const durationMs = Date.now() - providerStarted;
        const failureReason = result === null ? "no-data" : void 0;
        return { provider, result, durationMs, failureReason, errorMessage: void 0 };
      } catch (err) {
        const durationMs = Date.now() - providerStarted;
        const errorMessage = err instanceof Error ? err.message : String(err);
        const reason = providerAc.signal.aborted ? "timeout" : "error";
        return { provider, result: null, durationMs, failureReason: reason, errorMessage };
      } finally {
        clearTimeout(providerTimer);
        outerAc.signal.removeEventListener("abort", onOuterAbort);
      }
    });
    const settled = await Promise.allSettled(providerPromises);
    const thirdPartyResults = [];
    const allNewSignals = [];
    let techDetectorResults = [];
    let wappalyzerResults = [];
    for (const s of settled) {
      if (s.status === "rejected") continue;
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
            homepage: "",
            citationUrl: "",
            licenseNote: ""
          },
          ...failureReason ? { failureReason } : {},
          ...errorMessage ? { error: errorMessage } : {}
        });
        continue;
      }
      if (provider.id === "tech-detector") {
        const raw = result.raw;
        techDetectorResults = (raw == null ? void 0 : raw.detected) ?? [];
      }
      if (provider.id === "wappalyzer") {
        const raw = result.raw;
        wappalyzerResults = (raw == null ? void 0 : raw.detected) ?? [];
      }
      const enrichedSignals = result.signals.map((sig) => {
        const base = calcPriorityScore(sig.impactScore, sig.effortScore);
        const quickWinBonus = isQuickWin(sig.fixTime) ? 2 : 0;
        return {
          ...sig,
          priorityScore: base + quickWinBonus,
          // Assign evidence label if not already set by the provider
          evidenceLabel: sig.evidenceLabel ?? deriveEvidenceLabel(sig.id, sig.confidence, sig.sourceLabel)
        };
      });
      allNewSignals.push(...enrichedSignals);
      thirdPartyResults.push({
        providerId: provider.id,
        providerName: provider.name,
        available: true,
        durationMs: result.durationMs,
        signalCount: result.signals.length,
        ...result.grade ? { grade: result.grade } : {},
        facts: result.facts,
        source: result.source
      });
    }
    const detectedTech = mergeTechDetections(wappalyzerResults, techDetectorResults);
    const existingIds = new Set(report.signals.map((s) => s.id));
    const deduped = allNewSignals.filter((s) => !existingIds.has(s.id));
    report.signals = [...report.signals, ...deduped];
    const lh = probe == null ? void 0 : probe.lighthouse;
    if (lh && lh.strategy === "mobile") {
      const { seo, design, ux, performance } = report.scores;
      const weightedOverall = Math.round(
        (seo + design + ux + performance * 1.6) / 4.6
      );
      if (Math.abs(weightedOverall - report.scores.overall) > 1) {
        report.scores.overall = Math.max(0, Math.min(100, weightedOverall));
        report.grades.overall = gradeFromScore(report.scores.overall);
      }
    }
    if (report.recommendations) {
      report.recommendations = report.recommendations.sort((a, b) => b.priority - a.priority);
    }
    const availableProviders = thirdPartyResults.filter((r) => r.available);
    report.metadata.signalsAnalyzed += deduped.length;
    report.metadata.dataPoints = [
      ...report.metadata.dataPoints,
      ...availableProviders.length > 0 ? [`${availableProviders.length} third-party sources verified (${availableProviders.map((r) => r.providerName).join(", ")})`] : [],
      ...detectedTech.length > 0 ? [`Stack detected: ${detectedTech.slice(0, 3).map((t) => t.name).join(", ")}`] : [],
      ...(lh == null ? void 0 : lh.strategy) === "mobile" ? ["Mobile-weighted overall score (×1.6 for mobile performance)"] : []
    ];
    report.thirdPartyResults = thirdPartyResults;
    try {
      const explanations = await generateAiExplanations(report.signals, probe, detectedTech);
      let modelLabel = "";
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
          ...explanation ? {
            aiExplanation: explanation.prose,
            aiExplanationModel: explanation.modelUsed,
            aiExplanationStructured: explanation.structured
          } : {},
          ...fix ? { verifiedFix: fix } : {}
        };
      });
      if (explainedCount > 0) {
        report.metadata.dataPoints.push(
          `AI explanations generated for ${explainedCount} issues (${modelLabel || "AI"}, constrained schema)`
        );
      }
      if (verifiedFixCount > 0) {
        report.metadata.dataPoints.push(
          `Verified fix library matched ${verifiedFixCount} of ${report.signals.length} signals`
        );
      }
    } catch {
    }
    report.metadata.engineVersion = "8.3.0";
    return report;
  } finally {
    clearTimeout(outerTimer);
  }
}
function calcPriorityScore(impactScore, effortScore) {
  const i = Number.isFinite(impactScore) ? Math.max(0, Math.min(10, impactScore)) : 0;
  const e = Number.isFinite(effortScore) ? Math.max(0, Math.min(10, effortScore)) : 5;
  return Math.round((i * 3 + (10 - e) * 2) / 5 * 10) / 10;
}
function isQuickWin(fixTime) {
  if (!fixTime) return false;
  const m = fixTime.match(/(\d+)/);
  if (!m || !m[1]) return false;
  const mins = parseInt(m[1], 10);
  return mins <= 5;
}
function gradeFromScore(score) {
  if (score >= 90) return "A";
  if (score >= 75) return "B";
  if (score >= 60) return "C";
  if (score >= 45) return "D";
  return "F";
}
function mergeTechDetections(wappalyzer, inHouse) {
  const byName = /* @__PURE__ */ new Map();
  for (const tech of wappalyzer) {
    byName.set(tech.name.toLowerCase(), tech);
  }
  for (const tech of inHouse) {
    const key = tech.name.toLowerCase();
    if (!byName.has(key)) {
      byName.set(key, tech);
    }
  }
  return Array.from(byName.values());
}
export {
  runProviders
};
