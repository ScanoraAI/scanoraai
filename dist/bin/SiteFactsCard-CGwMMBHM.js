import { k as createLucideIcon, r as reactExports, j as jsxRuntimeExports, ac as Server, Z as Zap, a9 as Database, _ as Smartphone, $ as Image, a4 as Wifi, af as WifiOff, a3 as ShieldAlert, G as Globe, a0 as Eye, a8 as ShieldCheck, ag as Phone, S as Shield, D as ChevronUp, f as ChevronDown, A as AnimatePresence, m as motion } from "./entry-server-Dl-4KIDk.js";
import { L as Link2 } from "./link-2-CT9cCf7A.js";
import "../server.bundle.mjs";
import "tty";
import "util";
import "os";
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
import "http";
import "https";
import "assert";
import "http2";
import "async_hooks";
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Cookie = createLucideIcon("Cookie", [
  ["path", { d: "M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5", key: "laymnq" }],
  ["path", { d: "M8.5 8.5v.01", key: "ue8clq" }],
  ["path", { d: "M16 15.5v.01", key: "14dtrp" }],
  ["path", { d: "M12 12v.01", key: "u5ubse" }],
  ["path", { d: "M11 17v.01", key: "1hyl5a" }],
  ["path", { d: "M7 14v.01", key: "uct60s" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const FileCode = createLucideIcon("FileCode", [
  ["path", { d: "M10 12.5 8 15l2 2.5", key: "1tg20x" }],
  ["path", { d: "m14 12.5 2 2.5-2 2.5", key: "yinavb" }],
  ["path", { d: "M14 2v4a2 2 0 0 0 2 2h4", key: "tnqrlb" }],
  ["path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7z", key: "1mlx9k" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const FileWarning = createLucideIcon("FileWarning", [
  ["path", { d: "M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z", key: "1rqfz7" }],
  ["path", { d: "M12 9v4", key: "juzpu7" }],
  ["path", { d: "M12 17h.01", key: "p32p05" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Hash = createLucideIcon("Hash", [
  ["line", { x1: "4", x2: "20", y1: "9", y2: "9", key: "4lhtct" }],
  ["line", { x1: "4", x2: "20", y1: "15", y2: "15", key: "vyu0kd" }],
  ["line", { x1: "10", x2: "8", y1: "3", y2: "21", key: "1ggp8o" }],
  ["line", { x1: "16", x2: "14", y1: "3", y2: "21", key: "weycgp" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Languages = createLucideIcon("Languages", [
  ["path", { d: "m5 8 6 6", key: "1wu5hv" }],
  ["path", { d: "m4 14 6-6 2-3", key: "1k1g8d" }],
  ["path", { d: "M2 5h12", key: "or177f" }],
  ["path", { d: "M7 2h1", key: "1t2jsx" }],
  ["path", { d: "m22 22-5-10-5 10", key: "don7ne" }],
  ["path", { d: "M14 18h6", key: "1m8k6r" }]
]);
function fmtBytes(bytes) {
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  if (bytes >= 1e3) return `${(bytes / 1e3).toFixed(1)} KB`;
  return `${bytes} B`;
}
function FactRow({ icon, label, value, tone = "neutral", hint }) {
  const toneColor = tone === "good" ? "#34d399" : tone === "warn" ? "#fbbf24" : tone === "bad" ? "#f87171" : "#e2e8f0";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex items-start justify-between gap-3 py-2.5 px-3 rounded-lg",
      style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "shrink-0", style: { color: "#818cf8" }, children: icon }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] uppercase tracking-wide font-semibold", style: { color: "rgba(203,213,225,0.7)" }, children: label }),
            hint && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10.5px] mt-0.5", style: { color: "rgba(148,163,184,0.65)" }, children: hint })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-mono font-semibold text-right break-all", style: { color: toneColor, maxWidth: "60%" }, children: value })
      ]
    }
  );
}
function SiteFactsCard({ facts }) {
  const [open, setOpen] = reactExports.useState(true);
  const totalImages = facts.imageFormats ? Object.values(facts.imageFormats).reduce((a, b) => a + b, 0) : 0;
  const modernImages = facts.imageFormats ? facts.imageFormats.webp + facts.imageFormats.avif + facts.imageFormats.svg : 0;
  const modernPct = totalImages > 0 ? Math.round(modernImages / totalImages * 100) : null;
  const renderBlockingTotal = facts.renderBlocking ? facts.renderBlocking.stylesheets + facts.renderBlocking.blockingScripts : 0;
  const rows = [];
  if (facts.server || facts.poweredBy) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Server, { size: 13 }),
          label: "Tech stack",
          value: [facts.server, facts.poweredBy].filter(Boolean).join(" · ") || "—",
          hint: "Detected from response headers."
        },
        "stack"
      )
    );
  }
  if (facts.compressed !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13 }),
          label: "Compression",
          value: facts.compressed ? facts.compression ?? "enabled" : "none",
          tone: facts.compressed ? "good" : "bad",
          hint: facts.compressed ? "Response is compressed — saves bandwidth." : "No compression — wasted bandwidth on every request."
        },
        "compression"
      )
    );
  }
  if (facts.htmlBytes !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { size: 13 }),
          label: "HTML payload",
          value: fmtBytes(facts.htmlBytes),
          tone: facts.htmlBytes > 25e4 ? "warn" : "neutral",
          hint: facts.htmlBytes > 25e4 ? "Heavier than typical — worth trimming for faster TTFB." : void 0
        },
        "htmlBytes"
      )
    );
  }
  if (facts.cacheControl !== void 0 || facts.cacheValidator !== void 0) {
    const hasCache = !!(facts.cacheControl || facts.cacheValidator);
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Database, { size: 13 }),
          label: "Caching",
          value: facts.cacheControl ? facts.cacheControl : facts.cacheValidator ? "ETag/Last-Modified" : "none",
          tone: hasCache ? "good" : "warn"
        },
        "cache"
      )
    );
  }
  if (facts.htmlLang) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Languages, { size: 13 }),
          label: "Language",
          value: facts.htmlLang,
          hint: "Declared in <html lang>. Affects accessibility + i18n."
        },
        "lang"
      )
    );
  }
  if (facts.pwa) {
    const passes = [
      facts.pwa.favicon && "favicon",
      facts.pwa.themeColor && "theme-color",
      facts.pwa.manifest && "manifest"
    ].filter(Boolean);
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Smartphone, { size: 13 }),
          label: "App-readiness",
          value: passes.length > 0 ? passes.join(" · ") : "none",
          tone: facts.pwa.manifest && facts.pwa.themeColor ? "good" : facts.pwa.favicon ? "neutral" : "warn",
          hint: facts.pwa.manifest ? "Installable PWA signals present." : "Add a web app manifest to make the site installable on mobile."
        },
        "pwa"
      )
    );
  }
  if (facts.renderBlocking && renderBlockingTotal > 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Hash, { size: 13 }),
          label: "Render-blocking",
          value: `${facts.renderBlocking.stylesheets} CSS · ${facts.renderBlocking.blockingScripts} JS`,
          tone: renderBlockingTotal > 5 ? "bad" : renderBlockingTotal > 2 ? "warn" : "good",
          hint: "Resources in <head> that delay first paint. Lower is better."
        },
        "blocking"
      )
    );
  }
  if (facts.hints && (facts.hints.preconnect > 0 || facts.hints.preload > 0)) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 13 }),
          label: "Resource hints",
          value: `${facts.hints.preconnect} preconnect · ${facts.hints.preload} preload`,
          tone: "good",
          hint: "Browser hints that warm critical connections early."
        },
        "hints"
      )
    );
  }
  if (facts.inlineScripts && facts.inlineScripts.count > 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { size: 13 }),
          label: "Inline JavaScript",
          value: `${facts.inlineScripts.count} blocks · ${fmtBytes(facts.inlineScripts.bytes)}`,
          tone: facts.inlineScripts.bytes > 5e4 ? "warn" : "neutral"
        },
        "inlineJs"
      )
    );
  }
  if (facts.externalResources && (facts.externalResources.stylesheets > 0 || facts.externalResources.scripts > 0)) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Hash, { size: 13 }),
          label: "External resources",
          value: `${facts.externalResources.stylesheets} CSS · ${facts.externalResources.scripts} JS`
        },
        "external"
      )
    );
  }
  if (facts.imageFormats && totalImages > 0) {
    const fmt = facts.imageFormats;
    const parts = [];
    if (fmt.avif) parts.push(`${fmt.avif} avif`);
    if (fmt.webp) parts.push(`${fmt.webp} webp`);
    if (fmt.jpg) parts.push(`${fmt.jpg} jpg`);
    if (fmt.png) parts.push(`${fmt.png} png`);
    if (fmt.svg) parts.push(`${fmt.svg} svg`);
    if (fmt.gif) parts.push(`${fmt.gif} gif`);
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 13 }),
          label: `Image formats${modernPct !== null ? ` (${modernPct}% modern)` : ""}`,
          value: parts.join(" · ") || `${totalImages} images`,
          tone: modernPct !== null ? modernPct >= 70 ? "good" : modernPct >= 30 ? "warn" : "bad" : "neutral",
          hint: modernPct !== null && modernPct < 70 ? "Convert legacy jpg/png to webp/avif to cut image weight ~30%." : void 0
        },
        "images"
      )
    );
  }
  if (facts.wwwFallbackUsed || facts.httpFallbackUsed) {
    const notes = [];
    if (facts.wwwFallbackUsed) notes.push("only responded on www.<host>");
    if (facts.httpFallbackUsed) notes.push("only responded on http:// (no HTTPS)");
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13 }),
          label: "Liveness note",
          value: notes.join(" · "),
          tone: "warn",
          hint: "The audit had to fall back to reach your site. Consider adding redirects from the canonical URL."
        },
        "fallback"
      )
    );
  }
  if (facts.hasCdn !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: facts.hasCdn ? /* @__PURE__ */ jsxRuntimeExports.jsx(Wifi, { size: 13 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(WifiOff, { size: 13 }),
          label: "CDN",
          value: facts.hasCdn ? facts.cdnProvider ?? "Detected" : "None detected",
          tone: facts.hasCdn ? "good" : "warn",
          hint: facts.hasCdn ? `Served via ${facts.cdnProvider ?? "a CDN"} — global latency is reduced.` : "No CDN detected. A CDN reduces latency by 40–60% for global visitors. Cloudflare has a free tier."
        },
        "cdn"
      )
    );
  }
  if (facts.hasMixedContent !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldAlert, { size: 13 }),
          label: "Mixed content",
          value: facts.hasMixedContent ? `${facts.mixedContentCount ?? 1} HTTP resource${(facts.mixedContentCount ?? 1) !== 1 ? "s" : ""} on HTTPS page` : "None detected",
          tone: facts.hasMixedContent ? "bad" : "good",
          hint: facts.hasMixedContent ? "HTTP resources on an HTTPS page break the secure connection and trigger browser warnings." : void 0
        },
        "mixedContent"
      )
    );
  }
  if (facts.thirdPartyScriptCount !== void 0) {
    const count = facts.thirdPartyScriptCount;
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 13 }),
          label: "3rd-party script domains",
          value: `${count} domain${count !== 1 ? "s" : ""}`,
          tone: count > 10 ? "bad" : count > 5 ? "warn" : "good",
          hint: count > 5 ? `${count} external script domains adds significant DNS lookup time and latency. Audit and remove unused third-party scripts.` : count > 0 ? `${count} external script domain${count !== 1 ? "s" : ""} — within acceptable range.` : void 0
        },
        "thirdPartyScripts"
      )
    );
  }
  if (facts.imagesWithoutLazyLoad !== void 0 && (facts.imageFormats ? Object.values(facts.imageFormats).reduce((a, b) => a + b, 0) : 0) > 0) {
    const missing = facts.imagesWithoutLazyLoad;
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 13 }),
          label: "Lazy loading",
          value: missing === 0 ? "All images lazy-loaded" : `${missing} image${missing !== 1 ? "s" : ""} missing lazy load`,
          tone: missing === 0 ? "good" : missing > 3 ? "bad" : "warn",
          hint: missing > 0 ? 'Add loading="lazy" to off-screen images to defer their download and improve LCP.' : void 0
        },
        "lazyLoad"
      )
    );
  }
  if (facts.hasInsecureCookies !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Cookie, { size: 13 }),
          label: "Cookie security",
          value: facts.hasInsecureCookies ? "Missing security flags" : "Secure",
          tone: facts.hasInsecureCookies ? "bad" : "good",
          hint: facts.hasInsecureCookies ? "Cookies are missing Secure, HttpOnly, or SameSite flags — an OWASP Top 10 vulnerability." : "Cookies include Secure, HttpOnly, and SameSite flags."
        },
        "cookieSecurity"
      )
    );
  }
  if (facts.serverVersionDisclosed !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: facts.serverVersionDisclosed ? /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 13 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { size: 13 }),
          label: "Server version",
          value: facts.serverVersionDisclosed ? "Version exposed in headers" : "Not disclosed",
          tone: facts.serverVersionDisclosed ? "warn" : "good",
          hint: facts.serverVersionDisclosed ? "Server or X-Powered-By header reveals software version — gives attackers a precise CVE target." : void 0
        },
        "serverDisclosure"
      )
    );
  }
  if (facts.hasContactInfo !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Phone, { size: 13 }),
          label: "Contact information",
          value: facts.hasContactInfo ? "Detected" : "Not found",
          tone: facts.hasContactInfo ? "good" : "warn",
          hint: facts.hasContactInfo ? "Phone, email, or address found — good for trust and local SEO." : "No contact info detected. This weakens E-E-A-T trust signals and local SEO."
        },
        "contactInfo"
      )
    );
  }
  if (facts.hasPrivacyPolicy !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 13 }),
          label: "Privacy policy",
          value: facts.hasPrivacyPolicy ? "Detected" : "Not found",
          tone: facts.hasPrivacyPolicy ? "good" : "warn",
          hint: facts.hasPrivacyPolicy ? "Privacy policy link found — required in most jurisdictions." : "No privacy policy detected. Required by GDPR, CCPA, and PIPEDA if you collect any user data."
        },
        "privacyPolicy"
      )
    );
  }
  if (facts.hasFontDisplayIssue !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(FileCode, { size: 13 }),
          label: "Font display",
          value: facts.hasFontDisplayIssue ? "font-display missing" : "Configured",
          tone: facts.hasFontDisplayIssue ? "warn" : "good",
          hint: facts.hasFontDisplayIssue ? "Custom fonts lack font-display: swap — causes invisible text (FOIT) during load." : void 0
        },
        "fontDisplay"
      )
    );
  }
  if (!facts.htmlLang && facts.hasLangAttribute === false) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Languages, { size: 13 }),
          label: "Language",
          value: "lang attribute missing",
          tone: "warn",
          hint: 'Add lang="en" (or the correct language code) to the <html> element for accessibility and SEO.'
        },
        "langAttr"
      )
    );
  }
  if (facts.hasExposedFiles && facts.exposedFiles && facts.exposedFiles.length > 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(FileWarning, { size: 13 }),
          label: "Exposed files",
          value: `CRITICAL: ${facts.exposedFiles.length} file${facts.exposedFiles.length !== 1 ? "s" : ""} publicly accessible`,
          tone: "bad",
          hint: `Publicly accessible: ${facts.exposedFiles.join(", ")}. Block these immediately via server config or .htaccess.`
        },
        "exposedFiles"
      )
    );
  }
  if (facts.hasBrokenLinks !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 13 }),
          label: "Broken internal links",
          value: facts.hasBrokenLinks ? `${facts.brokenLinkCount ?? 0} broken link${(facts.brokenLinkCount ?? 0) !== 1 ? "s" : ""}` : "None detected",
          tone: facts.hasBrokenLinks ? "bad" : "good",
          hint: facts.hasBrokenLinks ? `Broken: ${(facts.brokenLinks ?? []).map((l) => l.path).join(", ")}. Broken links damage search indexing and UX.` : "All checked internal links are healthy."
        },
        "brokenLinks"
      )
    );
  }
  if (facts.hasRedirectChains !== void 0) {
    rows.push(
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        FactRow,
        {
          icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13 }),
          label: "Internal link redirects",
          value: facts.hasRedirectChains ? `${facts.redirectedLinkCount ?? 0} links redirect` : "Direct links",
          tone: facts.hasRedirectChains ? "warn" : "good",
          hint: facts.hasRedirectChains ? `${facts.redirectedLinkCount ?? 0} links point to redirecting URLs instead of direct final destinations.` : "Internal links point directly to their final destination."
        },
        "redirectChains"
      )
    );
  }
  if (rows.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl overflow-hidden", style: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)"
  }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        onClick: () => setOpen((o) => !o),
        className: "w-full flex items-center justify-between px-4 py-3 text-left transition-colors hover:bg-white/[0.02]",
        "aria-expanded": open,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "w-7 h-7 rounded-lg flex items-center justify-center",
                style: {
                  background: "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))",
                  border: "1px solid rgba(99,102,241,0.3)"
                },
                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Server, { size: 13, style: { color: "#a5b4fc" } })
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-semibold", style: { color: "#e2e8f0" }, children: "Site Facts" }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px]", style: { color: "rgba(148,163,184,0.7)" }, children: [
                rows.length,
                " signal",
                rows.length === 1 ? "" : "s",
                " captured from the live probe"
              ] })
            ] })
          ] }),
          open ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, style: { color: "#94a3b8" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, style: { color: "#94a3b8" } })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.18, ease: "easeOut" },
        style: { overflow: "hidden" },
        children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-3 pb-3 pt-1 grid grid-cols-1 sm:grid-cols-2 gap-2", children: rows })
      }
    ) })
  ] });
}
export {
  SiteFactsCard as default
};
