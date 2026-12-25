import { c as createLucideIcon, r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, M as Monitor, Z as Zap, g as ChevronDown, h as ChevronUp, X, e as Star, G as Globe, a as ArrowRight, L as LoaderCircle, C as CircleCheck, i as Sparkles, T as TrendingUp, d as Clock, k as Smartphone, S as Shield, R as Rocket, E as ExternalLink, b as CircleAlert, l as TriangleAlert } from "./entry-server-BYnt7H2K.js";
import { R as RotateCcw } from "./rotate-ccw-uMJ_jzIT.js";
import { aQ as engineConfig } from "../server.bundle.mjs";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "better-auth/react";
import "fs";
import "tty";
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
import "node:querystring";
import "node:buffer";
import "node:net";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "node:os";
import "node:dns/promises";
import "better-auth";
import "better-auth/adapters/drizzle";
import "http";
import "https";
import "assert";
import "http2";
import "child_process";
import "module";
import "node:tls";
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Brain = createLucideIcon("Brain", [
  [
    "path",
    {
      d: "M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z",
      key: "l5xja"
    }
  ],
  [
    "path",
    {
      d: "M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z",
      key: "ep3f8r"
    }
  ],
  ["path", { d: "M15 13a4.5 4.5 0 0 1-3-4 4.5 4.5 0 0 1-3 4", key: "1p4c4q" }],
  ["path", { d: "M17.599 6.5a3 3 0 0 0 .399-1.375", key: "tmeiqw" }],
  ["path", { d: "M6.003 5.125A3 3 0 0 0 6.401 6.5", key: "105sqy" }],
  ["path", { d: "M3.477 10.896a4 4 0 0 1 .585-.396", key: "ql3yin" }],
  ["path", { d: "M19.938 10.5a4 4 0 0 1 .585.396", key: "1qfode" }],
  ["path", { d: "M6 18a4 4 0 0 1-1.967-.516", key: "2e4loj" }],
  ["path", { d: "M19.967 17.484A4 4 0 0 1 18 18", key: "159ez6" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const FastForward = createLucideIcon("FastForward", [
  ["polygon", { points: "13 19 22 12 13 5 13 19", key: "587y9g" }],
  ["polygon", { points: "2 19 11 12 2 5 2 19", key: "3pweh0" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Play = createLucideIcon("Play", [
  ["polygon", { points: "6 3 20 12 6 21 6 3", key: "1oa8hb" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Settings2 = createLucideIcon("Settings2", [
  ["path", { d: "M20 7h-9", key: "3s1dr2" }],
  ["path", { d: "M14 17H5", key: "gfn3mx" }],
  ["circle", { cx: "17", cy: "17", r: "3", key: "18b49y" }],
  ["circle", { cx: "7", cy: "7", r: "3", key: "dfmy0x" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const SkipForward = createLucideIcon("SkipForward", [
  ["polygon", { points: "5 4 15 12 5 20 5 4", key: "16p6eg" }],
  ["line", { x1: "19", x2: "19", y1: "5", y2: "19", key: "futhcm" }]
]);
const STEP_ORDER$1 = ["input", "scanning", "results", "before-after", "rebuilding", "done"];
function stepIndex(s) {
  return STEP_ORDER$1.indexOf(s);
}
function TogglePill({
  label,
  icon: Icon,
  active,
  onClick,
  color = "#6366F1",
  description
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      onClick,
      title: description,
      className: "flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left transition-all",
      style: {
        background: active ? `${color}18` : "rgba(255,255,255,0.03)",
        border: `1px solid ${active ? `${color}40` : "rgba(255,255,255,0.07)"}`
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "flex-shrink-0 w-5 h-5 rounded flex items-center justify-center",
            style: { background: active ? `${color}25` : "rgba(255,255,255,0.06)" },
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 11, style: { color: active ? color : "#6b7280" } })
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium flex-1", style: { color: active ? "#e5e7eb" : "#9ca3af" }, children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "relative w-7 h-4 rounded-full flex-shrink-0 transition-colors",
            style: { background: active ? color : "rgba(255,255,255,0.1)" },
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              motion.div,
              {
                animate: { x: active ? 14 : 2 },
                transition: { type: "spring", stiffness: 500, damping: 30 },
                className: "absolute top-0.5 w-3 h-3 rounded-full bg-white"
              }
            )
          }
        )
      ]
    }
  );
}
function SkipBtn({
  label,
  onClick,
  disabled
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      onClick,
      disabled,
      className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all w-full",
      style: {
        background: disabled ? "rgba(255,255,255,0.02)" : "rgba(99,102,241,0.1)",
        border: `1px solid ${disabled ? "rgba(255,255,255,0.05)" : "rgba(99,102,241,0.25)"}`,
        color: disabled ? "#4b5563" : "#818cf8",
        cursor: disabled ? "not-allowed" : "pointer"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(SkipForward, { size: 10 }),
        label
      ]
    }
  );
}
function DemoControls({
  currentStep,
  fastMode,
  presenterMode,
  autoRun,
  onToggleFastMode,
  onTogglePresenterMode,
  onToggleAutoRun,
  onSkipToResults,
  onSkipToTransformation,
  onSkipToFinal,
  onRestart
}) {
  const [expanded, setExpanded] = reactExports.useState(false);
  const ci = stepIndex(currentStep);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "fixed bottom-5 right-5 z-[60] select-none", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: expanded && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: 12, scale: 0.95 },
        animate: { opacity: 1, y: 0, scale: 1 },
        exit: { opacity: 0, y: 8, scale: 0.95 },
        transition: { duration: 0.2, ease: "easeOut" },
        className: "mb-2 rounded-xl border overflow-hidden",
        style: {
          width: 240,
          background: "rgba(10,11,22,0.97)",
          borderColor: "rgba(99,102,241,0.25)",
          boxShadow: "0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.08)",
          backdropFilter: "blur(16px)"
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "px-3 py-2.5 border-b flex items-center gap-2",
              style: { borderColor: "rgba(99,102,241,0.12)", background: "rgba(99,102,241,0.06)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-5 h-5 rounded flex items-center justify-center",
                    style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Settings2, { size: 10, className: "text-white" })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold text-foreground", children: "Demo Controls" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "ml-auto text-xs font-mono px-1.5 py-0.5 rounded",
                    style: { background: "rgba(99,102,241,0.12)", color: "#818cf8", fontSize: "9px" },
                    children: "PRESENTER"
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 space-y-3", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "p",
                {
                  className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2",
                  style: { fontSize: "9px" },
                  children: "Modes"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  TogglePill,
                  {
                    label: "Fast Demo Mode",
                    icon: FastForward,
                    active: fastMode,
                    onClick: onToggleFastMode,
                    color: "#f59e0b",
                    description: "Speeds up all scan and rebuild animations"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  TogglePill,
                  {
                    label: "Presenter Mode",
                    icon: Monitor,
                    active: presenterMode,
                    onClick: onTogglePresenterMode,
                    color: "#6366F1",
                    description: "Clean UI optimised for screen sharing"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  TogglePill,
                  {
                    label: "Auto-Run Demo",
                    icon: Play,
                    active: autoRun,
                    onClick: onToggleAutoRun,
                    color: "#10b981",
                    description: "Automatically advances through every step"
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "p",
                {
                  className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2",
                  style: { fontSize: "9px" },
                  children: "Jump To"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  SkipBtn,
                  {
                    label: "Skip to Results",
                    onClick: onSkipToResults,
                    disabled: ci >= stepIndex("results")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  SkipBtn,
                  {
                    label: "Skip to Transformation",
                    onClick: onSkipToTransformation,
                    disabled: ci >= stepIndex("before-after")
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  SkipBtn,
                  {
                    label: "Skip to Final Output",
                    onClick: onSkipToFinal,
                    disabled: ci >= stepIndex("done")
                  }
                )
              ] })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-1 border-t", style: { borderColor: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "button",
              {
                onClick: onRestart,
                className: "flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left transition-all hover:bg-white/5",
                style: { border: "1px solid rgba(255,255,255,0.07)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 11, style: { color: "#9ca3af" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium", style: { color: "#9ca3af" }, children: "Restart Demo" })
                ]
              }
            ) }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-2 px-2 py-1.5 rounded-lg",
                style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "w-1.5 h-1.5 rounded-full flex-shrink-0",
                      style: { background: currentStep === "done" ? "#10b981" : "#6366F1" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono", style: { color: "#6b7280", fontSize: "10px" }, children: [
                    "step: ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#818cf8" }, children: currentStep })
                  ] })
                ]
              }
            )
          ] })
        ]
      },
      "panel"
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.button,
      {
        onClick: () => setExpanded((v) => !v),
        whileHover: { scale: 1.06 },
        whileTap: { scale: 0.94 },
        className: "flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-xs shadow-lg ml-auto",
        style: {
          background: expanded ? "linear-gradient(135deg,#6366F1,#a763f1)" : "rgba(10,11,22,0.95)",
          border: "1px solid rgba(99,102,241,0.35)",
          color: expanded ? "#fff" : "#818cf8",
          boxShadow: "0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1)",
          backdropFilter: "blur(12px)"
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 12, fill: expanded ? "white" : "none" }),
          "Demo Controls",
          expanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 11 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 11 }),
          (fastMode || presenterMode || autoRun) && !expanded && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1 ml-0.5", children: [
            fastMode && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-1.5 h-1.5 rounded-full", style: { background: "#f59e0b" } }),
            presenterMode && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-1.5 h-1.5 rounded-full", style: { background: "#6366F1" } }),
            autoRun && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-1.5 h-1.5 rounded-full", style: { background: "#10b981" } })
          ] })
        ]
      }
    )
  ] });
}
const SCENARIOS = {
  "small-business": {
    id: "small-business",
    label: "Small Business",
    tagline: "Local service or brick-and-mortar",
    icon: "🏪",
    sampleUrl: "mybakery.com",
    sampleLabel: "mybakery.com",
    scoreBias: { seo: -8, performance: -4, ux: 0, design: -6 },
    criticalWeights: [0, 2],
    mediumWeights: [2, 3],
    insightTemplate: (domain, scores, lcp, mobile) => `${domain} is effectively invisible to local customers. An SEO score of ${scores.seo}/100 means it won't appear in "near me" searches — and with a mobile score of ${mobile}/100, the ${Math.round((1 - mobile / 100) * 100)}% of visitors on phones see a broken layout and leave immediately. The ${lcp}s load time compounds this: Google's threshold is 2.5s, and every second over that costs ranking position.`,
    topPriorityOverride: "Top priority: Add local SEO schema and fix mobile layout",
    aiCommentaryOverride: (domain, scores, missing, _alts, lcp) => [
      `${domain} has no local business schema — Google cannot verify the address, hours, or phone number, so it won't surface in "near me" or map searches. This is the single highest-impact fix.`,
      `Page load is ${lcp}s on a 4G connection. Google's Core Web Vitals threshold is 2.5s — ${domain} is ${Math.round((parseFloat(lcp) / 2.5 - 1) * 100)}% over. Slow sites rank lower and lose mobile visitors before the page finishes loading.`,
      `${missing} pages have no meta descriptions. Search engines are writing their own — usually poorly — which reduces click-through rates from search results by an estimated 30–40%.`
    ]
  },
  "ecommerce": {
    id: "ecommerce",
    label: "E-commerce Store",
    tagline: "Online shop or product catalog",
    icon: "🛒",
    sampleUrl: "shoplocal.io",
    sampleLabel: "shoplocal.io",
    scoreBias: { seo: -12, performance: -14, ux: -4, design: 2 },
    criticalWeights: [1, 3],
    mediumWeights: [0, 4],
    insightTemplate: (domain, scores, lcp, _mobile) => `${domain} is losing revenue at every step of the funnel. A ${lcp}s load time causes an estimated ${Math.min(68, Math.round((parseFloat(lcp) - 1) * 12))}% cart abandonment before checkout even loads. With an SEO score of ${scores.seo}/100 and no product schema, product pages aren't appearing in Google Shopping — competitors with basic SEO are capturing this traffic directly.`,
    topPriorityOverride: "Top priority: Fix page speed and add product schema markup",
    aiCommentaryOverride: (domain, scores, missing, alts, lcp) => [
      `${domain}'s product pages load in ${lcp}s. Research shows every additional second of load time reduces e-commerce conversions by ~7%. At ${lcp}s, that's an estimated ${Math.round((parseFloat(lcp) - 1) * 7)}% conversion loss on every visit.`,
      `${missing} product pages have no meta descriptions and ${alts} product images are missing alt text. Google Shopping cannot index products without structured data — these products are invisible to shoppers searching by product name.`,
      `SEO score of ${scores.seo}/100 means ${domain} is not appearing in product search results. This isn't a visibility problem — it's a revenue problem. Every unranked product page is lost sales.`
    ]
  },
  "portfolio": {
    id: "portfolio",
    label: "Portfolio Site",
    tagline: "Creative work or personal brand",
    icon: "🎨",
    sampleUrl: "janedesigns.co",
    sampleLabel: "janedesigns.co",
    scoreBias: { seo: -4, performance: 2, ux: -14, design: -10 },
    criticalWeights: [0, 2],
    mediumWeights: [2, 1],
    insightTemplate: (domain, scores, _lcp, mobile) => `${domain} has a credibility problem. A UX score of ${scores.ux}/100 and mobile score of ${mobile}/100 means potential clients — especially recruiters browsing on mobile — encounter a broken, inaccessible layout. A portfolio site's design is its product. Right now, the site is undermining the work it's meant to showcase.`,
    topPriorityOverride: "Top priority: Fix accessibility and rebuild mobile UX",
    aiCommentaryOverride: (domain, scores, _missing, alts, _lcp) => [
      `${domain}'s accessibility score of ${scores.ux}/100 means it fails WCAG 2.1 AA standards. ${alts} portfolio images have no alt text — the work is literally invisible to screen readers and to Google Image Search.`,
      `Mobile score is critically low. The majority of recruiters and clients browse portfolios on mobile. A broken mobile layout signals poor attention to detail — the exact opposite of what a design portfolio should communicate.`,
      `Design score of ${scores.design}/100 indicates inconsistent typography, spacing, or visual hierarchy. On a portfolio site, design quality is the product — these issues directly undermine the credibility of the work being shown.`
    ]
  }
};
function detectScenario(url) {
  const u = url.toLowerCase();
  if (/shop|store|cart|buy|product|ecom|market|goods|merch/.test(u)) return "ecommerce";
  if (/portfolio|design|creative|art|photo|studio|folio|work|gallery/.test(u)) return "portfolio";
  return "small-business";
}
function hashUrl(url) {
  let h = 0;
  const s = url.toLowerCase().replace(/^https?:\/\//, "").replace(/\/$/, "");
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(31, h) + s.charCodeAt(i) | 0;
  }
  return Math.abs(h);
}
function seededRand(seed, min, max, offset = 0) {
  const x = Math.sin(seed + offset) * 1e4;
  const t = x - Math.floor(x);
  return Math.round(min + t * (max - min));
}
const ISSUE_REGISTRY = [
  {
    id: "missing-meta",
    title: (p) => `Missing meta descriptions on ${p.missingMetaCount} of ${p.pageCount} pages`,
    severity: "Critical",
    icon: CircleAlert,
    color: "#ef4444",
    penalises: { seo: 18, overall: 5 },
    fixDescription: (p) => `${p.missingMetaCount} meta descriptions written — all pages now indexable`
  },
  {
    id: "slow-lcp",
    title: (p) => `LCP is ${p.lcpSeconds}s — Google's threshold is 2.5s (yours is ${Math.round((parseFloat(p.lcpSeconds) / 2.5 - 1) * 100)}% over)`,
    severity: "Critical",
    icon: CircleAlert,
    color: "#ef4444",
    penalises: { performance: 22, ux: 8, overall: 8 },
    fixDescription: (p) => `Page load reduced from ${p.lcpSeconds}s → ${(parseFloat(p.lcpSeconds) * 0.27).toFixed(1)}s via asset compression and CDN`
  },
  {
    id: "no-canonical",
    title: (p) => `No canonical tags — duplicate content risk across ${p.pageCount} pages`,
    severity: "Critical",
    icon: CircleAlert,
    color: "#ef4444",
    penalises: { seo: 14, overall: 4 },
    fixDescription: (p) => `Canonical tags injected on all ${p.pageCount} pages — duplicate risk eliminated`
  },
  {
    id: "no-https-redirect",
    title: () => `HTTP→HTTPS redirect missing — browsers flag this site as insecure`,
    severity: "Critical",
    icon: CircleAlert,
    color: "#ef4444",
    penalises: { seo: 10, ux: 6, overall: 4 },
    fixDescription: () => `301 redirect enforced — all traffic now served over HTTPS`
  },
  {
    id: "missing-alt",
    title: (p) => `${p.missingAltCount} images have no alt text — invisible to search and screen readers`,
    severity: "Medium",
    icon: TriangleAlert,
    color: "#f59e0b",
    penalises: { seo: 8, ux: 10, overall: 3 },
    fixDescription: (p) => `Alt text generated for all ${p.missingAltCount} images — accessibility score raised`
  },
  {
    id: "no-schema",
    title: () => `No schema.org markup — rich snippets and Knowledge Graph unavailable`,
    severity: "Medium",
    icon: TriangleAlert,
    color: "#f59e0b",
    penalises: { seo: 12, overall: 3 },
    fixDescription: () => `schema.org structured data injected — eligible for rich snippets in search`
  },
  {
    id: "low-mobile",
    title: (p) => `Mobile score ${p.mobileScore}/100 — layout breaks on screens below 768px`,
    severity: "Medium",
    icon: TriangleAlert,
    color: "#f59e0b",
    penalises: { ux: 16, performance: 6, overall: 6 },
    fixDescription: (p) => `Mobile-first layout rebuilt — score raised from ${p.mobileScore} to 97`
  },
  {
    id: "no-og-tags",
    title: () => `Open Graph tags absent — social shares show blank previews`,
    severity: "Medium",
    icon: TriangleAlert,
    color: "#f59e0b",
    penalises: { seo: 6, design: 4, overall: 2 },
    fixDescription: () => `Open Graph and Twitter Card tags added — social previews now render correctly`
  },
  {
    id: "render-blocking",
    title: (p) => `${seededRand(hashUrl(p.lcpSeconds), 2, 5, 30)} render-blocking scripts delay first paint by ~${seededRand(hashUrl(p.lcpSeconds), 380, 920, 31)}ms`,
    severity: "Medium",
    icon: TriangleAlert,
    color: "#f59e0b",
    penalises: { performance: 14, ux: 5, overall: 4 },
    fixDescription: () => `Scripts deferred and async-loaded — render-blocking eliminated`
  },
  {
    id: "ssl-valid",
    title: () => `HTTPS enabled — SSL certificate valid and correctly configured`,
    severity: "Pass",
    icon: CircleCheck,
    color: "#10b981",
    penalises: {},
    fixDescription: () => `SSL certificate verified`
  },
  {
    id: "sitemap-present",
    title: () => `sitemap.xml detected and accessible to search crawlers`,
    severity: "Pass",
    icon: CircleCheck,
    color: "#10b981",
    penalises: {},
    fixDescription: () => `Sitemap confirmed`
  },
  {
    id: "robots-present",
    title: () => `robots.txt present and correctly configured`,
    severity: "Pass",
    icon: CircleCheck,
    color: "#10b981",
    penalises: {},
    fixDescription: () => `robots.txt verified`
  }
];
function generateAuditProfile(url, scenarioId) {
  var _a, _b, _c, _d, _e, _f, _g;
  const seed = hashUrl(url || "example.com");
  const scenario = SCENARIOS[scenarioId ?? detectScenario(url)];
  const bias = scenario.scoreBias;
  const lcpRaw = seededRand(seed, 28, 72, 5);
  const lcpSeconds = (lcpRaw / 10).toFixed(1);
  const mobileScore = Math.max(22, seededRand(seed, 24, 58, 6) + Math.round(bias.ux / 2));
  const accessibilityScore = seededRand(seed, 34, 66, 7);
  const pageCount = seededRand(seed, 4, 22, 8);
  const missingMetaCount = Math.max(1, seededRand(seed, 2, pageCount - 1, 9));
  const missingAltCount = seededRand(seed, 4, 28, 10);
  const dataPoints = 1e4 + seededRand(seed, 84, 912, 11);
  const assetCount = seededRand(seed, 28, 94, 12);
  const domain = url.replace(/^https?:\/\//, "").replace(/\/$/, "") || "this site";
  const [cw0, cw1] = scenario.criticalWeights;
  const [mw0, mw1] = scenario.mediumWeights;
  const stub = { lcpSeconds, mobileScore, pageCount, missingMetaCount, missingAltCount, assetCount };
  const criticalCandidates = ISSUE_REGISTRY.filter((i) => i.severity === "Critical");
  const mediumCandidates = ISSUE_REGISTRY.filter((i) => i.severity === "Medium");
  const passCandidates = ISSUE_REGISTRY.filter((i) => i.severity === "Pass");
  const c1 = criticalCandidates[cw0 % criticalCandidates.length];
  const c2 = criticalCandidates[cw1 % criticalCandidates.length];
  const m1 = mediumCandidates[mw0 % mediumCandidates.length];
  const m2 = mediumCandidates[mw1 % mediumCandidates.length];
  const p1 = passCandidates[seed % passCandidates.length];
  const selectedPenalties = [
    c1,
    c2.id !== c1.id ? c2 : criticalCandidates[(cw0 + 1) % criticalCandidates.length],
    m1,
    m2.id !== m1.id ? m2 : mediumCandidates[(mw0 + 2) % mediumCandidates.length],
    p1
  ];
  const baseSeo = seededRand(seed, 52, 72, 1);
  const basePerf = seededRand(seed, 54, 74, 2);
  const baseUx = seededRand(seed, 56, 74, 3);
  const baseDes = seededRand(seed, 52, 72, 4);
  let rawSeo = baseSeo + bias.seo;
  let rawPerf = basePerf + bias.performance;
  let rawUx = baseUx + bias.ux;
  let rawDes = baseDes + bias.design;
  for (const pen of selectedPenalties) {
    if (pen.severity === "Pass") continue;
    rawSeo -= pen.penalises.seo ?? 0;
    rawPerf -= pen.penalises.performance ?? 0;
    rawUx -= pen.penalises.ux ?? 0;
    rawDes -= pen.penalises.design ?? 0;
  }
  const clamp = (v, lo = 18, hi = 76) => Math.max(lo, Math.min(hi, Math.round(v)));
  const seo = clamp(rawSeo);
  const performance = clamp(rawPerf);
  const ux = clamp(rawUx);
  const design = clamp(rawDes);
  const overall = Math.round((seo + performance + ux + design) / 4);
  const biggestPenalty = (dim) => selectedPenalties.filter((p) => p.severity !== "Pass" && (p.penalises[dim] ?? 0) > 0).sort((a, b) => (b.penalises[dim] ?? 0) - (a.penalises[dim] ?? 0))[0];
  const scoreDrivers = {
    design: ((_a = biggestPenalty("design")) == null ? void 0 : _a.id) === "no-og-tags" ? "Missing social metadata" : biggestPenalty("design") ? "Layout inconsistencies detected" : "Minor visual issues",
    seo: ((_b = biggestPenalty("seo")) == null ? void 0 : _b.id) === "missing-meta" ? `${missingMetaCount} pages unindexable` : ((_c = biggestPenalty("seo")) == null ? void 0 : _c.id) === "no-canonical" ? "Duplicate content risk" : "Incomplete SEO structure",
    ux: ((_d = biggestPenalty("ux")) == null ? void 0 : _d.id) === "low-mobile" ? `Mobile score ${mobileScore}/100` : ((_e = biggestPenalty("ux")) == null ? void 0 : _e.id) === "slow-lcp" ? `${lcpSeconds}s load time` : "Accessibility gaps",
    performance: ((_f = biggestPenalty("performance")) == null ? void 0 : _f.id) === "slow-lcp" ? `LCP ${lcpSeconds}s — ${Math.round((parseFloat(lcpSeconds) / 2.5 - 1) * 100)}% over threshold` : ((_g = biggestPenalty("performance")) == null ? void 0 : _g.id) === "render-blocking" ? "Render-blocking scripts" : "Unoptimized assets"
  };
  const aiCommentary = scenario.aiCommentaryOverride(
    domain,
    { design, seo, ux, performance, overall },
    missingMetaCount,
    missingAltCount,
    lcpSeconds
  );
  const topPriority = scenario.topPriorityOverride;
  const auditSummary = scenario.insightTemplate(
    domain,
    { design, seo, ux, performance, overall },
    lcpSeconds,
    mobileScore
  );
  const contextNotes = [
    `${domain} has ${selectedPenalties.filter((p) => p.severity === "Critical").length} critical issues blocking search visibility`,
    `Core Web Vitals: LCP ${lcpSeconds}s — ${parseFloat(lcpSeconds) > 2.5 ? "fails" : "passes"} Google's threshold`
  ];
  const issues = selectedPenalties.map((pen) => ({
    title: pen.title(stub),
    severity: pen.severity,
    icon: pen.icon,
    color: pen.color
  }));
  return {
    scores: { design, seo, ux, performance, overall },
    issues,
    issuePenalties: selectedPenalties,
    contextNotes,
    aiCommentary,
    topPriority,
    auditSummary,
    scenarioId: scenario.id,
    lcpSeconds,
    mobileScore,
    accessibilityScore,
    pageCount,
    missingMetaCount,
    missingAltCount,
    dataPoints,
    assetCount,
    scoreDrivers
  };
}
function getRebuiltScores(before) {
  const recover = (v, target) => Math.min(target, Math.round(v + (target - v) * 0.91));
  const design = recover(before.design, 95);
  const seo = recover(before.seo, 97);
  const ux = recover(before.ux, 94);
  const performance = recover(before.performance, 96);
  return { design, seo, ux, performance, overall: Math.round((design + seo + ux + performance) / 4) };
}
function useCountUp(target, active, delay = 0, duration = 1.4) {
  const [count, setCount] = reactExports.useState(0);
  reactExports.useEffect(() => {
    if (!active) {
      setCount(0);
      return;
    }
    const t = setTimeout(() => {
      let v = 0;
      const step = target / (duration * 60);
      const timer = setInterval(() => {
        v += step;
        if (v >= target) {
          setCount(target);
          clearInterval(timer);
        } else setCount(Math.floor(v));
      }, 1e3 / 60);
      return () => clearInterval(timer);
    }, delay);
    return () => clearTimeout(t);
  }, [active, target, delay, duration]);
  return count;
}
function MiniGauge({ label, score, color, active, delay = 0 }) {
  const [started, setStarted] = reactExports.useState(false);
  reactExports.useEffect(() => {
    if (active) {
      const t = setTimeout(() => setStarted(true), delay);
      return () => clearTimeout(t);
    } else {
      setStarted(false);
      return void 0;
    }
  }, [active, delay]);
  const count = useCountUp(score, started, 0, 1.2);
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (started ? score / 100 * circ : 0);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-20 h-20", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { className: "w-full h-full -rotate-90", viewBox: "0 0 88 88", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "44", cy: "44", r, fill: "none", stroke: "rgba(255,255,255,0.06)", strokeWidth: "7" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: "44",
            cy: "44",
            r,
            fill: "none",
            stroke: color,
            strokeWidth: "7",
            strokeDasharray: circ,
            strokeDashoffset: offset,
            strokeLinecap: "round",
            style: {
              transition: "stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)",
              filter: `drop-shadow(0 0 8px ${color}90)`
            }
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex flex-col items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-base font-bold", style: { fontFamily: "monospace", color }, children: count }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold text-foreground", children: label })
  ] });
}
function SBadge({ level }) {
  const s = {
    Critical: { bg: "rgba(239,68,68,0.12)", color: "#ef4444", border: "rgba(239,68,68,0.25)" },
    Medium: { bg: "rgba(245,158,11,0.12)", color: "#f59e0b", border: "rgba(245,158,11,0.25)" },
    Pass: { bg: "rgba(16,185,129,0.12)", color: "#10b981", border: "rgba(16,185,129,0.25)" }
  }[level];
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: "text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap",
      style: { background: s.bg, color: s.color, borderColor: s.border },
      children: level
    }
  );
}
function Toast({ msg, icon: Icon, color }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, y: -12, scale: 0.95 },
      animate: { opacity: 1, y: 0, scale: 1 },
      exit: { opacity: 0, y: -8, scale: 0.95 },
      transition: { duration: 0.3, ease: "easeOut" },
      className: "flex items-center gap-2.5 px-4 py-2.5 rounded-xl border mb-4 mx-auto w-fit",
      style: { background: `${color}12`, borderColor: `${color}30`, color },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 13 }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", children: msg })
      ]
    }
  );
}
function TransformReveal({ before, after, lcpBefore, lcpAfter, mobileBefore, criticalFixed }) {
  const overallDelta = after.overall - before.overall;
  const lcpImprovement = Math.round((1 - parseFloat(lcpAfter) / parseFloat(lcpBefore)) * 100);
  const metrics = [
    { label: "Overall", before: before.overall, after: after.overall },
    { label: "SEO", before: before.seo, after: after.seo },
    { label: "Perf.", before: before.performance, after: after.performance },
    { label: "UX", before: before.ux, after: after.ux }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0, transition: { duration: 0.4, ease: "easeIn" } },
      transition: { duration: 0.15 },
      className: "absolute inset-0 z-50 flex flex-col items-center justify-center rounded-2xl overflow-hidden",
      style: { background: "#07091a" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { scale: 0, opacity: 0 },
            animate: { scale: 3.5, opacity: [0, 0.28, 0] },
            transition: { duration: 1, ease: "easeOut", delay: 0.04 },
            className: "absolute inset-0 pointer-events-none",
            style: {
              background: "radial-gradient(circle at 50% 50%, #6366F1 0%, transparent 65%)",
              transformOrigin: "50% 50%"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { scale: 0, opacity: 0 },
            animate: { scale: 2.6, opacity: [0, 0.18, 0] },
            transition: { duration: 1.2, ease: "easeOut", delay: 0.16 },
            className: "absolute inset-0 pointer-events-none",
            style: {
              background: "radial-gradient(circle at 50% 50%, #a763f1 0%, transparent 60%)",
              transformOrigin: "50% 50%"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { top: "-2px", opacity: 1 },
            animate: { top: "102%", opacity: 0.4 },
            transition: { duration: 0.65, ease: "easeIn", delay: 0.06 },
            className: "absolute left-0 right-0 h-px pointer-events-none",
            style: {
              background: "linear-gradient(90deg, transparent 0%, #6366F1 30%, #a763f1 70%, transparent 100%)",
              boxShadow: "0 0 14px 3px rgba(99,102,241,0.7)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 flex flex-col items-center px-8 text-center", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { scale: 0, rotate: -20 },
              animate: { scale: 1, rotate: 0 },
              transition: { type: "spring", stiffness: 300, damping: 16, delay: 0.24 },
              className: "mb-4 flex items-center justify-center rounded-full",
              style: {
                width: 68,
                height: 68,
                background: "linear-gradient(135deg, #6366F1, #a763f1)",
                boxShadow: "0 0 0 14px rgba(99,102,241,0.09), 0 0 56px rgba(99,102,241,0.5)"
              },
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 32, className: "text-white", strokeWidth: 2.5 })
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.p,
            {
              initial: { opacity: 0, y: 8 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.35, delay: 0.44 },
              className: "text-xs font-bold tracking-widest uppercase mb-1.5",
              style: { color: "#818cf8", letterSpacing: "0.14em" },
              children: "Transformation Complete"
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.h2,
            {
              initial: { opacity: 0, y: 12 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.4, delay: 0.52 },
              className: "font-bold text-white mb-1",
              style: { fontSize: "2.6rem", lineHeight: 1.1 },
              children: [
                "+",
                overallDelta,
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xl font-semibold ml-1", style: { color: "#818cf8" }, children: "pts" })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.p,
            {
              initial: { opacity: 0 },
              animate: { opacity: 1 },
              transition: { duration: 0.35, delay: 0.62 },
              className: "text-sm mb-5",
              style: { color: "#6b7280" },
              children: [
                criticalFixed,
                " critical issues resolved · ",
                lcpImprovement,
                "% faster load · mobile ",
                mobileBefore,
                " → 97"
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { opacity: 0, y: 6 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.38, delay: 0.7 },
              className: "flex items-center gap-2 flex-wrap justify-center mb-5",
              children: metrics.map((m, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, scale: 0.75 },
                  animate: { opacity: 1, scale: 1 },
                  transition: { type: "spring", stiffness: 360, damping: 18, delay: 0.76 + i * 0.06 },
                  className: "flex flex-col items-center px-3.5 py-2 rounded-xl",
                  style: {
                    background: "rgba(99,102,241,0.1)",
                    border: "1px solid rgba(99,102,241,0.22)",
                    minWidth: 66
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs mb-0.5", style: { color: "#6b7280" }, children: m.label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-baseline gap-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs line-through", style: { color: "#4b5563" }, children: m.before }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-bold text-white leading-none", children: m.after })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-bold mt-0.5", style: { color: "#10b981" }, children: [
                      "+",
                      m.after - m.before
                    ] })
                  ]
                },
                m.label
              ))
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 4 },
              animate: { opacity: 1, y: 0 },
              transition: { duration: 0.35, delay: 1.06 },
              className: "flex items-center gap-2 px-4 py-2 rounded-full",
              style: { background: "rgba(16,185,129,0.07)", border: "1px solid rgba(16,185,129,0.2)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-1.5 h-1.5 rounded-full flex-shrink-0", style: { background: "#10b981" } }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-semibold", style: { color: "#10b981" }, children: [
                  "Page load: ",
                  lcpBefore,
                  "s → ",
                  lcpAfter,
                  "s — within Google's threshold"
                ] })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            transition: { duration: 0.4, delay: 1.28 },
            className: "absolute bottom-5 flex items-center gap-1.5",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11, fill: "currentColor", style: { color: "#6366F1" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: "#4f46e5" }, children: "Optimized by ScanoraAI" })
            ]
          }
        )
      ]
    },
    "transform-reveal"
  );
}
function Confetti() {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.6,
    color: ["#6366F1", "#a763f1", "#10b981", "#f59e0b", "#818cf8"][Math.floor(Math.random() * 5)],
    size: 4 + Math.random() * 5
  }));
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 pointer-events-none overflow-hidden rounded-2xl", children: particles.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsx(
    motion.div,
    {
      initial: { opacity: 1, y: -10, x: `${p.x}%`, rotate: 0, scale: 1 },
      animate: { opacity: 0, y: 180, rotate: 360 * (Math.random() > 0.5 ? 1 : -1), scale: 0.5 },
      transition: { duration: 1.4 + Math.random() * 0.8, delay: p.delay, ease: "easeIn" },
      className: "absolute top-0 rounded-sm",
      style: { width: p.size, height: p.size, background: p.color }
    },
    p.id
  )) });
}
const STEPS = [
  { key: "input", label: "URL" },
  { key: "scanning", label: "Scan" },
  { key: "results", label: "Results" },
  { key: "before-after", label: "Compare" },
  { key: "rebuilding", label: "Rebuild" },
  { key: "done", label: "Done" }
];
const STEP_ORDER = ["input", "scanning", "results", "before-after", "rebuilding", "done"];
function StepIndicator({ current }) {
  const idx = STEP_ORDER.indexOf(current);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center gap-0.5 mb-7", children: STEPS.map((s, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-0.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        motion.div,
        {
          animate: {
            background: i < idx ? "linear-gradient(135deg,#6366F1,#a763f1)" : i === idx ? "rgba(99,102,241,0.2)" : "rgba(255,255,255,0.04)",
            boxShadow: i === idx ? "0 0 12px rgba(99,102,241,0.4)" : "none"
          },
          transition: { duration: 0.3 },
          className: "w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border",
          style: {
            borderColor: i === idx ? "#6366F1" : i < idx ? "transparent" : "rgba(255,255,255,0.08)",
            color: i <= idx ? i < idx ? "#fff" : "#818cf8" : "rgba(255,255,255,0.2)"
          },
          children: i < idx ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 13 }) : i + 1
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "span",
        {
          className: "text-xs hidden sm:block",
          style: { color: i === idx ? "#818cf8" : i < idx ? "rgba(255,255,255,0.4)" : "rgba(255,255,255,0.18)", fontSize: "10px" },
          children: s.label
        }
      )
    ] }),
    i < STEPS.length - 1 && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        animate: { background: i < idx ? "linear-gradient(90deg,#6366F1,#a763f1)" : "rgba(255,255,255,0.08)" },
        transition: { duration: 0.4 },
        className: "w-5 h-px mb-4"
      }
    )
  ] }, s.key)) });
}
function DemoModal({ open, onClose }) {
  var _a, _b, _c, _d;
  const [step, setStep] = reactExports.useState("input");
  const [demoUrl, setDemoUrl] = reactExports.useState("example.com");
  const [selectedScenario, setSelectedScenario] = reactExports.useState("auto");
  const [scanPhase, setScanPhase] = reactExports.useState(0);
  const [scanPct, setScanPct] = reactExports.useState(0);
  const [activeMicroLine, setActiveMicroLine] = reactExports.useState("");
  const [rebuildPhase, setRebuildPhase] = reactExports.useState(0);
  const [rebuildPct, setRebuildPct] = reactExports.useState(0);
  const [activeRebuildMicroLine, setActiveRebuildMicroLine] = reactExports.useState("");
  const [resultsVisible, setResultsVisible] = reactExports.useState(false);
  const [inputFocused, setInputFocused] = reactExports.useState(false);
  const [toast, setToast] = reactExports.useState(null);
  const [showConfetti, setShowConfetti] = reactExports.useState(false);
  const [showTransformReveal, setShowTransformReveal] = reactExports.useState(false);
  const [auditProfile, setAuditProfile] = reactExports.useState(null);
  const [rebuiltScores, setRebuiltScores] = reactExports.useState(null);
  const [scanDuration, setScanDuration] = reactExports.useState("");
  const [rebuildDuration, setRebuildDuration] = reactExports.useState("");
  const [scanTimestamp, setScanTimestamp] = reactExports.useState("");
  const scanStartRef = reactExports.useRef(0);
  const rebuildStartRef = reactExports.useRef(0);
  const scanRef = reactExports.useRef(null);
  const rebuildRef = reactExports.useRef(null);
  const toastRef = reactExports.useRef(null);
  const [fastMode, setFastMode] = reactExports.useState(false);
  const [presenterMode, setPresenterMode] = reactExports.useState(false);
  const [autoRun, setAutoRun] = reactExports.useState(false);
  const autoRunRef = reactExports.useRef(false);
  reactExports.useEffect(() => {
    autoRunRef.current = autoRun;
  }, [autoRun]);
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape" && step !== "scanning" && step !== "rebuilding") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, step, onClose]);
  function buildScanPhases(profile2) {
    const lcpOver = Math.round((parseFloat(profile2.lcpSeconds) / 2.5 - 1) * 100);
    const clsVal = (seededRand(hashUrl(demoUrl), 12, 38, 13) / 100).toFixed(2);
    const inpMs = seededRand(hashUrl(demoUrl), 80, 240, 14);
    return [
      {
        msg: `Connecting to ${demoUrl} — initiating deep scan`,
        sub: `Processing ${profile2.dataPoints.toLocaleString()} data points across ${profile2.pageCount} pages`,
        microLines: [
          "Establishing secure connection...",
          `Fetching ${profile2.assetCount} page resources...`,
          `${profile2.assetCount} assets received — parsing DOM structure`
        ],
        pct: 10,
        baseDuration: 480
      },
      {
        msg: `Visual structure parsed — ${profile2.pageCount} pages mapped`,
        sub: "Typography, spacing, visual hierarchy, contrast ratios",
        microLines: [
          "Parsing HTML document tree...",
          "Evaluating visual hierarchy and spacing consistency...",
          profile2.issuePenalties.some((p) => p.id === "no-og-tags") ? "Social metadata absent — Open Graph tags missing" : "Layout inconsistencies detected"
        ],
        pct: 25,
        baseDuration: 560
      },
      {
        msg: `SEO crawl complete — ${profile2.missingMetaCount} of ${profile2.pageCount} pages missing metadata`,
        sub: "Title tags, meta descriptions, schema markup, canonicals",
        microLines: [
          `Crawling ${profile2.pageCount} internal pages...`,
          `Found ${profile2.missingMetaCount} pages with no meta description`,
          profile2.issuePenalties.some((p) => p.id === "no-canonical") ? "No canonical tags detected — duplicate content risk flagged" : "Canonical tags verified across all pages"
        ],
        pct: 42,
        baseDuration: 620
      },
      {
        msg: `Core Web Vitals measured — LCP ${profile2.lcpSeconds}s (${lcpOver > 0 ? `${lcpOver}% over threshold` : "within threshold"})`,
        sub: "LCP, INP, CLS, TTFB — Google ranking signals",
        microLines: [
          "Simulating page load on 4G mobile connection...",
          `LCP: ${profile2.lcpSeconds}s  ·  CLS: ${clsVal}  ·  INP: ${inpMs}ms`,
          lcpOver > 0 ? `LCP exceeds Google's 2.5s threshold by ${lcpOver}% — ranking penalty likely` : "Core Web Vitals within acceptable range"
        ],
        pct: 58,
        baseDuration: 700
      },
      {
        msg: `UX audit — mobile score ${profile2.mobileScore}/100, ${profile2.missingAltCount} accessibility gaps`,
        sub: "WCAG 2.1 AA compliance, mobile usability, touch targets",
        microLines: [
          "Testing viewport at 320px, 768px, 1280px...",
          `${profile2.missingAltCount} images missing alt text — WCAG 2.1 AA failure`,
          `Mobile layout score: ${profile2.mobileScore}/100 — ${profile2.mobileScore < 50 ? "critical issues on small screens" : "moderate mobile issues detected"}`
        ],
        pct: 74,
        baseDuration: 580
      },
      {
        msg: `AI scoring model applied — benchmarking against ${profile2.dataPoints.toLocaleString()} patterns`,
        sub: "Calculating improvement potential per dimension",
        microLines: [
          `Scoring against ${profile2.dataPoints.toLocaleString()}+ benchmark patterns...`,
          `SEO: ${profile2.scores.seo}/100  ·  Perf: ${profile2.scores.performance}/100  ·  UX: ${profile2.scores.ux}/100`,
          "Prioritization model complete — report compiling"
        ],
        pct: 90,
        baseDuration: 640
      },
      {
        msg: "Analysis complete — audit report ready",
        sub: "",
        microLines: ["Generating audit report...", "Report ready."],
        pct: 100,
        baseDuration: 400
      }
    ];
  }
  function buildRebuildPhases(profile2) {
    const criticals = profile2.issues.filter((i) => i.severity === "Critical").length;
    const mediums = profile2.issues.filter((i) => i.severity === "Medium").length;
    const afterLcp = (parseFloat(profile2.lcpSeconds) * 0.27).toFixed(1);
    const fixLines = profile2.issuePenalties.filter((p) => p.severity !== "Pass").map((p) => p.fixDescription(profile2));
    return [
      {
        msg: `Audit ingested — ${criticals + mediums} issues queued, fix sequence ordered by impact`,
        sub: `${criticals} critical fixes first, then ${mediums} medium optimizations`,
        microLines: [
          `${criticals + mediums} issues parsed and ranked by SEO/performance impact`,
          "Fix sequence: critical → performance → accessibility → SEO metadata"
        ],
        pct: 12,
        baseDuration: 520
      },
      {
        msg: `Critical fixes applied — ${criticals} blocking issues resolved`,
        sub: fixLines[0] ?? "Critical issues resolved",
        microLines: [
          fixLines[0] ?? "Critical issue 1 resolved...",
          fixLines[1] ?? "Critical issue 2 resolved...",
          `${criticals} critical issues cleared — no more ranking penalties`
        ],
        pct: 30,
        baseDuration: 640
      },
      {
        msg: `SEO structure rebuilt — ${profile2.missingMetaCount} pages now fully indexable`,
        sub: "Meta tags written, schema.org injected, Open Graph added, canonicals set",
        microLines: [
          `${profile2.missingMetaCount} meta descriptions written from page content...`,
          "schema.org structured data injected — rich snippets now eligible",
          "Open Graph + Twitter Card tags added — social previews will render"
        ],
        pct: 48,
        baseDuration: 660
      },
      {
        msg: `Performance optimized — LCP reduced from ${profile2.lcpSeconds}s to ${afterLcp}s`,
        sub: `${profile2.assetCount} assets compressed, scripts deferred, CDN routing enabled`,
        microLines: [
          `${profile2.assetCount} assets compressed and lazy-loaded...`,
          `Alt text generated for ${profile2.missingAltCount} images...`,
          `Page load: ${profile2.lcpSeconds}s → ${afterLcp}s — within Google's threshold`
        ],
        pct: 64,
        baseDuration: 600
      },
      {
        msg: `Mobile-first layout rebuilt — score raised from ${profile2.mobileScore} to 97`,
        sub: "WCAG 2.1 AA passed, touch targets corrected, all breakpoints validated",
        microLines: [
          "Responsive breakpoints set at 320px, 768px, 1280px...",
          `Touch targets corrected — mobile score: ${profile2.mobileScore} → 97`,
          "WCAG 2.1 AA compliance confirmed — accessibility issues cleared"
        ],
        pct: 80,
        baseDuration: 620
      },
      {
        msg: "Quality checks passed — deployment package verified",
        sub: "All systems green",
        microLines: [
          "Running final validation suite...",
          "Assets bundled and minified for production...",
          "All checks passed — deployment package ready"
        ],
        pct: 94,
        baseDuration: 540
      },
      {
        msg: "Site optimized. Ready to launch.",
        sub: "",
        microLines: ["All issues resolved."],
        pct: 100,
        baseDuration: 300
      }
    ];
  }
  function showToast(msg, icon, color, duration = 2200) {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ msg, icon, color });
    toastRef.current = setTimeout(() => setToast(null), duration);
  }
  reactExports.useEffect(() => {
    if (open) {
      setStep("input");
      setDemoUrl("example.com");
      setSelectedScenario("auto");
      setScanPhase(0);
      setScanPct(0);
      setActiveMicroLine("");
      setRebuildPhase(0);
      setRebuildPct(0);
      setActiveRebuildMicroLine("");
      setResultsVisible(false);
      setToast(null);
      setShowConfetti(false);
      setShowTransformReveal(false);
      setAuditProfile(null);
      setRebuiltScores(null);
      setScanDuration("");
      setRebuildDuration("");
      setScanTimestamp("");
    }
    return () => {
      if (scanRef.current) clearTimeout(scanRef.current);
      if (rebuildRef.current) clearTimeout(rebuildRef.current);
      if (toastRef.current) clearTimeout(toastRef.current);
    };
  }, [open]);
  reactExports.useEffect(() => {
    if (!autoRun) return void 0;
    if (step === "before-after") {
      const t = setTimeout(() => startRebuild(), fastMode ? 1500 : 4e3);
      return () => clearTimeout(t);
    }
    return void 0;
  }, [autoRun, step, fastMode]);
  function startScan() {
    const resolvedScenario = selectedScenario === "auto" ? detectScenario(demoUrl) : selectedScenario;
    const profile2 = generateAuditProfile(demoUrl, resolvedScenario);
    setAuditProfile(profile2);
    setRebuiltScores(getRebuiltScores(profile2.scores));
    const phases = buildScanPhases(profile2);
    const speed = fastMode ? 0.25 : 1;
    setStep("scanning");
    setScanPhase(0);
    setScanPct(0);
    setActiveMicroLine("");
    scanStartRef.current = Date.now();
    let accumulated = 0;
    phases.forEach((phase, idx) => {
      const jitter = fastMode ? 0 : Math.random() * 400 - 200;
      accumulated += (phase.baseDuration + jitter) * speed;
      const microDelay1 = accumulated - (phase.baseDuration + jitter) * speed * 0.65;
      const microDelay2 = accumulated - (phase.baseDuration + jitter) * speed * 0.3;
      if (phase.microLines[0]) {
        setTimeout(() => setActiveMicroLine(phase.microLines[0]), Math.max(0, microDelay1));
      }
      if (phase.microLines[1]) {
        setTimeout(() => setActiveMicroLine(phase.microLines[1]), Math.max(0, microDelay2));
      }
      const t = setTimeout(() => {
        setScanPhase(idx + 1);
        setScanPct(phase.pct);
        if (phase.microLines[2]) setActiveMicroLine(phase.microLines[2]);
        if (idx === phases.length - 1) {
          setTimeout(() => {
            const elapsed = ((Date.now() - scanStartRef.current) / 1e3).toFixed(1);
            setScanDuration(elapsed);
            setScanTimestamp((/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", { hour12: false }));
            setStep("results");
            setTimeout(() => {
              setResultsVisible(true);
              const criticals = profile2.issues.filter((i) => i.severity === "Critical").length;
              showToast(`Issues identified — ${criticals} critical found`, CircleAlert, "#ef4444");
              if (autoRunRef.current) {
                setTimeout(() => setStep("before-after"), fastMode ? 1200 : 3500);
              }
            }, 320);
          }, fastMode ? 200 : 700);
        }
      }, accumulated);
      scanRef.current = t;
    });
  }
  function startRebuild() {
    if (!auditProfile) return;
    const phases = buildRebuildPhases(auditProfile);
    const speed = fastMode ? 0.25 : 1;
    setStep("rebuilding");
    setRebuildPhase(0);
    setRebuildPct(0);
    setActiveRebuildMicroLine("");
    rebuildStartRef.current = Date.now();
    let accumulated = 0;
    phases.forEach((phase, idx) => {
      const jitter = fastMode ? 0 : Math.random() * 360 - 180;
      accumulated += (phase.baseDuration + jitter) * speed;
      const microDelay1 = accumulated - (phase.baseDuration + jitter) * speed * 0.65;
      const microDelay2 = accumulated - (phase.baseDuration + jitter) * speed * 0.3;
      if (phase.microLines[0]) {
        setTimeout(() => setActiveRebuildMicroLine(phase.microLines[0]), Math.max(0, microDelay1));
      }
      if (phase.microLines[1]) {
        setTimeout(() => setActiveRebuildMicroLine(phase.microLines[1]), Math.max(0, microDelay2));
      }
      const t = setTimeout(() => {
        setRebuildPhase(idx + 1);
        setRebuildPct(phase.pct);
        if (phase.microLines[2]) setActiveRebuildMicroLine(phase.microLines[2]);
        if (idx === phases.length - 1) {
          setTimeout(() => {
            const elapsed = ((Date.now() - rebuildStartRef.current) / 1e3).toFixed(1);
            setRebuildDuration(elapsed);
            setShowTransformReveal(true);
            setTimeout(() => {
              setShowTransformReveal(false);
              setStep("done");
              setShowConfetti(true);
              showToast("Optimization complete — site is ready to launch", Sparkles, "#10b981", 3e3);
              setTimeout(() => setShowConfetti(false), 2500);
            }, fastMode ? 1400 : 2400);
          }, fastMode ? 200 : 700);
        }
      }, accumulated);
      rebuildRef.current = t;
    });
  }
  function reset() {
    if (scanRef.current) clearTimeout(scanRef.current);
    if (rebuildRef.current) clearTimeout(rebuildRef.current);
    setStep("input");
    setDemoUrl("example.com");
    setSelectedScenario("auto");
    setScanPhase(0);
    setScanPct(0);
    setActiveMicroLine("");
    setRebuildPhase(0);
    setRebuildPct(0);
    setActiveRebuildMicroLine("");
    setResultsVisible(false);
    setToast(null);
    setShowConfetti(false);
    setShowTransformReveal(false);
    setRebuiltScores(null);
    setScanDuration("");
    setRebuildDuration("");
    setScanTimestamp("");
  }
  const skipToResults = reactExports.useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    const resolvedScenario = selectedScenario === "auto" ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration("—");
    setScanTimestamp((/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", { hour12: false }));
    setStep("results");
    setTimeout(() => {
      setResultsVisible(true);
      const criticals = p.issues.filter((i) => i.severity === "Critical").length;
      showToast(`Issues identified — ${criticals} critical found`, CircleAlert, "#ef4444");
    }, 200);
  }, [auditProfile, demoUrl, selectedScenario]);
  const skipToTransformation = reactExports.useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    const resolvedScenario = selectedScenario === "auto" ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration("—");
    setScanTimestamp((/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", { hour12: false }));
    setResultsVisible(true);
    setStep("before-after");
  }, [auditProfile, demoUrl, selectedScenario]);
  const skipToFinal = reactExports.useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    if (rebuildRef.current) clearTimeout(rebuildRef.current);
    const resolvedScenario = selectedScenario === "auto" ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration("—");
    setScanTimestamp((/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", { hour12: false }));
    setRebuildPhase(buildRebuildPhases(p).length);
    setRebuildPct(100);
    setRebuildDuration("—");
    setResultsVisible(true);
    setStep("done");
    setShowConfetti(true);
    showToast("Optimization successful — site is ready!", Sparkles, "#10b981", 3e3);
    setTimeout(() => setShowConfetti(false), 2500);
  }, [auditProfile, demoUrl, selectedScenario]);
  const profile = auditProfile ?? generateAuditProfile("example.com");
  const afterScores = rebuiltScores ?? getRebuiltScores(profile.scores);
  const scanPhases = buildScanPhases(profile);
  const rebuildPhases = buildRebuildPhases(profile);
  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: "easeOut" } }
  };
  const fadeIn = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.35 } }
  };
  const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };
  const staggerFast = { hidden: {}, visible: { transition: { staggerChildren: 0.055 } } };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.25 },
        className: "fixed inset-0 z-50 flex items-center justify-center p-4",
        style: { background: "rgba(5,7,20,0.92)", backdropFilter: "blur(12px)" },
        onClick: (e) => {
          if (e.target === e.currentTarget) onClose();
        },
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, scale: 0.94, y: 24 },
            animate: { opacity: 1, scale: 1, y: 0 },
            exit: { opacity: 0, scale: 0.94, y: 12 },
            transition: { duration: 0.38, ease: [0.22, 1, 0.36, 1] },
            className: "relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border",
            style: {
              background: "linear-gradient(160deg, #0e1020 0%, #0d0f1a 100%)",
              borderColor: presenterMode ? "rgba(99,102,241,0.45)" : "rgba(99,102,241,0.22)",
              boxShadow: presenterMode ? "0 0 80px rgba(99,102,241,0.22), 0 24px 80px rgba(0,0,0,0.7)" : "0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.6)"
            },
            onClick: (e) => e.stopPropagation(),
            children: [
              showConfetti && /* @__PURE__ */ jsxRuntimeExports.jsx(Confetti, {}),
              /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showTransformReveal && auditProfile && rebuiltScores && /* @__PURE__ */ jsxRuntimeExports.jsx(
                TransformReveal,
                {
                  before: auditProfile.scores,
                  after: rebuiltScores,
                  lcpBefore: auditProfile.lcpSeconds,
                  lcpAfter: (parseFloat(auditProfile.lcpSeconds) * 0.27).toFixed(1),
                  mobileBefore: auditProfile.mobileScore,
                  criticalFixed: auditProfile.issues.filter((i) => i.severity === "Critical").length
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b",
                  style: { background: "rgba(13,15,26,0.98)", borderColor: "rgba(99,102,241,0.12)", backdropFilter: "blur(8px)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "w-7 h-7 rounded-lg flex items-center justify-center",
                          style: { background: "linear-gradient(135deg,#6366F1,#a763f1)", boxShadow: "0 0 12px rgba(99,102,241,0.4)" },
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13, className: "text-white", fill: "white" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold text-foreground", children: "AI Optimization Engine" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground ml-2", children: "powered by ScanoraAI" })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                      fastMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "text-xs font-mono px-2 py-0.5 rounded-full font-semibold",
                          style: { background: "rgba(245,158,11,0.12)", color: "#f59e0b", border: "1px solid rgba(245,158,11,0.25)", fontSize: "10px" },
                          children: "⚡ FAST"
                        }
                      ),
                      presenterMode && /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "text-xs font-mono px-2 py-0.5 rounded-full font-semibold",
                          style: { background: "rgba(99,102,241,0.12)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.25)", fontSize: "10px" },
                          children: "◉ LIVE"
                        }
                      ),
                      autoRun && /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "text-xs font-mono px-2 py-0.5 rounded-full font-semibold",
                          style: { background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)", fontSize: "10px" },
                          children: "▶ AUTO"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "button",
                        {
                          onClick: onClose,
                          "aria-label": "Close demo",
                          className: "p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all",
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
                        }
                      )
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-6 py-6", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(StepIndicator, { current: step }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: toast && /* @__PURE__ */ jsxRuntimeExports.jsx(Toast, { msg: toast.msg, icon: toast.icon, color: toast.color }) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(AnimatePresence, { mode: "wait", children: [
                  step === "input" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      variants: stagger,
                      initial: "hidden",
                      animate: "visible",
                      exit: { opacity: 0, y: -14, transition: { duration: 0.22 } },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-6", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border mb-4 text-xs font-medium",
                              style: { background: "rgba(99,102,241,0.08)", borderColor: "rgba(99,102,241,0.2)", color: "#818cf8" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 10, fill: "#818cf8" }),
                                " Full transformation demo — audit to rebuild"
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-2xl font-bold text-foreground mb-2", children: "Enter any website URL" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-muted-foreground max-w-sm mx-auto", children: [
                            "Our engine checks ",
                            engineConfig.signalCount,
                            " signals across design, SEO, performance, and UX — then rebuilds it."
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-4", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider", children: "Site type" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground italic", children: selectedScenario === "auto" ? "Auto-detecting from URL" : `Manually selected` })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-4 gap-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              motion.button,
                              {
                                whileHover: { scale: 1.03 },
                                whileTap: { scale: 0.97 },
                                onClick: () => setSelectedScenario("auto"),
                                className: "relative flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border text-center transition-all",
                                style: {
                                  background: selectedScenario === "auto" ? "rgba(99,102,241,0.12)" : "rgba(255,255,255,0.02)",
                                  borderColor: selectedScenario === "auto" ? "#6366F1" : "rgba(255,255,255,0.08)",
                                  boxShadow: selectedScenario === "auto" ? "0 0 12px rgba(99,102,241,0.2)" : "none"
                                },
                                children: [
                                  selectedScenario === "auto" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    motion.div,
                                    {
                                      layoutId: "scenario-ring",
                                      className: "absolute inset-0 rounded-xl pointer-events-none",
                                      style: { border: "1.5px solid #6366F1" }
                                    }
                                  ),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-base", children: "🤖" }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: "text-xs font-semibold leading-tight",
                                      style: { color: selectedScenario === "auto" ? "#818cf8" : "hsl(var(--muted-foreground))" },
                                      children: "Auto"
                                    }
                                  )
                                ]
                              }
                            ),
                            Object.values(SCENARIOS).map((sc) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              motion.button,
                              {
                                whileHover: { scale: 1.03 },
                                whileTap: { scale: 0.97 },
                                onClick: () => {
                                  setSelectedScenario(sc.id);
                                  setDemoUrl(sc.sampleUrl);
                                },
                                className: "relative flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border text-center transition-all",
                                style: {
                                  background: selectedScenario === sc.id ? "rgba(99,102,241,0.12)" : "rgba(255,255,255,0.02)",
                                  borderColor: selectedScenario === sc.id ? "#6366F1" : "rgba(255,255,255,0.08)",
                                  boxShadow: selectedScenario === sc.id ? "0 0 12px rgba(99,102,241,0.2)" : "none"
                                },
                                children: [
                                  selectedScenario === sc.id && /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    motion.div,
                                    {
                                      layoutId: "scenario-ring",
                                      className: "absolute inset-0 rounded-xl pointer-events-none",
                                      style: { border: "1.5px solid #6366F1" }
                                    }
                                  ),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-base", children: sc.icon }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: "text-xs font-semibold leading-tight",
                                      style: { color: selectedScenario === sc.id ? "#818cf8" : "hsl(var(--muted-foreground))" },
                                      children: sc.label
                                    }
                                  )
                                ]
                              },
                              sc.id
                            ))
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "wait", children: selectedScenario !== "auto" && /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.p,
                            {
                              initial: { opacity: 0, y: 4 },
                              animate: { opacity: 1, y: 0 },
                              exit: { opacity: 0, y: -4 },
                              transition: { duration: 0.2 },
                              className: "text-xs text-muted-foreground mt-2 text-center italic",
                              children: SCENARIOS[selectedScenario].tagline
                            },
                            selectedScenario
                          ) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("label", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block", children: "Website URL" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 14, className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "input",
                              {
                                type: "text",
                                value: demoUrl,
                                onChange: (e) => {
                                  setDemoUrl(e.target.value);
                                  if (selectedScenario !== "auto") setSelectedScenario("auto");
                                },
                                onFocus: () => setInputFocused(true),
                                onBlur: () => setInputFocused(false),
                                onKeyDown: (e) => e.key === "Enter" && !e.nativeEvent.isComposing && startScan(),
                                placeholder: "example.com",
                                className: "w-full pl-9 pr-4 py-3.5 rounded-xl text-sm text-foreground outline-none transition-all",
                                style: {
                                  background: "rgba(255,255,255,0.04)",
                                  border: `1.5px solid ${inputFocused ? "#6366F1" : "rgba(255,255,255,0.1)"}`,
                                  boxShadow: inputFocused ? "0 0 0 3px rgba(99,102,241,0.14), 0 0 16px rgba(99,102,241,0.1)" : "none"
                                }
                              }
                            )
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "flex flex-wrap items-center gap-2 mb-6", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "Try:" }),
                          Object.values(SCENARIOS).map((sc) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            motion.button,
                            {
                              onClick: () => {
                                setDemoUrl(sc.sampleUrl);
                                setSelectedScenario(sc.id);
                              },
                              whileHover: { scale: 1.04, borderColor: "#6366F1" },
                              whileTap: { scale: 0.97 },
                              className: "text-xs px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1",
                              style: { borderColor: "rgba(99,102,241,0.2)", color: "#818cf8", background: "rgba(99,102,241,0.05)" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: sc.icon }),
                                " ",
                                sc.sampleLabel
                              ]
                            },
                            sc.id
                          ))
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.button,
                          {
                            variants: fadeUp,
                            whileHover: { scale: 1.02, boxShadow: "0 0 28px rgba(99,102,241,0.45)" },
                            whileTap: { scale: 0.98 },
                            onClick: startScan,
                            className: "w-full py-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-shadow",
                            style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "white" }),
                              " Run AI Audit ",
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(motion.p, { variants: fadeUp, className: "text-center text-xs text-muted-foreground mt-3", children: "Free demo · No signup required · Results in seconds" })
                      ]
                    },
                    "input"
                  ),
                  step === "scanning" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      initial: { opacity: 0, y: 16 },
                      animate: { opacity: 1, y: 0 },
                      exit: { opacity: 0, y: -14 },
                      transition: { duration: 0.35, ease: "easeOut" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "flex items-center justify-between px-3 py-2 rounded-lg mb-5",
                            style: { background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  motion.div,
                                  {
                                    animate: { opacity: [1, 0.3, 1] },
                                    transition: { duration: 1.1, repeat: Infinity },
                                    className: "w-1.5 h-1.5 rounded-full",
                                    style: { background: "#6366F1" }
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono font-semibold", style: { color: "#818cf8" }, children: "AIRO SCAN ENGINE v2.4" })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono text-muted-foreground", children: (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", { hour12: false }) })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center mb-5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-16 h-16 mx-auto mb-4", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "div",
                              {
                                className: "w-16 h-16 rounded-2xl flex items-center justify-center",
                                style: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)" },
                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 28, className: "animate-spin", style: { color: "#6366F1" } })
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              motion.div,
                              {
                                animate: { scale: [1, 1.6, 1], opacity: [0.3, 0, 0.3] },
                                transition: { duration: 2, repeat: Infinity },
                                className: "absolute inset-0 rounded-2xl",
                                style: { background: "rgba(99,102,241,0.15)" }
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-foreground mb-1", children: "Deep scan in progress" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-mono", style: { color: "#818cf8" }, children: demoUrl }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-3 mt-3 flex-wrap", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "span",
                              {
                                className: "inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border",
                                style: { background: "rgba(99,102,241,0.08)", borderColor: "rgba(99,102,241,0.2)", color: "#818cf8" },
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: SCENARIOS[profile.scenarioId].icon }),
                                  SCENARIOS[profile.scenarioId].label
                                ]
                              }
                            ),
                            [
                              { label: "signals", value: profile.dataPoints.toLocaleString() },
                              { label: "pages", value: `${profile.pageCount}` },
                              { label: "assets", value: `${profile.assetCount}` }
                            ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold font-mono", style: { color: "#818cf8" }, children: s.value }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: s.label })
                            ] }, s.label))
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-muted-foreground", children: "Analysis progress" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono font-bold", style: { color: "#6366F1" }, children: [
                              scanPct,
                              "%"
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.05)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.div,
                            {
                              className: "h-full rounded-full relative overflow-hidden",
                              animate: { width: `${scanPct}%` },
                              transition: { duration: 0.55, ease: "easeOut" },
                              style: { background: "linear-gradient(90deg,#6366F1,#a763f1)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                motion.div,
                                {
                                  animate: { x: ["-100%", "200%"] },
                                  transition: { duration: 1.2, repeat: Infinity, ease: "easeInOut" },
                                  className: "absolute inset-0 w-1/3",
                                  style: { background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)" }
                                }
                              )
                            }
                          ) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "wait", children: activeMicroLine && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            initial: { opacity: 0, y: 4 },
                            animate: { opacity: 1, y: 0 },
                            exit: { opacity: 0, y: -4 },
                            transition: { duration: 0.22 },
                            className: "flex items-center gap-2 px-3 py-2 rounded-lg mb-3",
                            style: { background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                motion.div,
                                {
                                  animate: { opacity: [1, 0.3, 1] },
                                  transition: { duration: 0.9, repeat: Infinity },
                                  className: "w-1.5 h-1.5 rounded-full flex-shrink-0",
                                  style: { background: "#6366F1" }
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono", style: { color: "#818cf8" }, children: activeMicroLine })
                            ]
                          },
                          activeMicroLine
                        ) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "rounded-xl border p-4 space-y-2.5",
                            style: { background: "rgba(255,255,255,0.02)", borderColor: "rgba(99,102,241,0.1)" },
                            children: [
                              scanPhases.slice(0, Math.max(1, scanPhase)).map((p, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -10 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { duration: 0.28 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 13, className: "mt-0.5 flex-shrink-0", style: { color: "#10b981" } }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono leading-tight", style: { color: "#10b981" }, children: p.msg })
                                  ]
                                },
                                i
                              )),
                              scanPhase < scanPhases.length && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -10 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { duration: 0.28 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin mt-0.5 flex-shrink-0", style: { color: "#6366F1" } }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono leading-tight", style: { color: "#818cf8" }, children: ((_a = scanPhases[scanPhase]) == null ? void 0 : _a.msg) ?? "" }),
                                      ((_b = scanPhases[scanPhase]) == null ? void 0 : _b.sub) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: scanPhases[scanPhase].sub })
                                    ] })
                                  ]
                                },
                                `active-${scanPhase}`
                              )
                            ]
                          }
                        )
                      ]
                    },
                    "scanning"
                  ),
                  step === "results" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      variants: stagger,
                      initial: "hidden",
                      animate: "visible",
                      exit: { opacity: 0, y: -14, transition: { duration: 0.22 } },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-4", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "flex items-center justify-between px-3 py-2 rounded-lg mb-4",
                              style: { background: "rgba(16,185,129,0.05)", border: "1px solid rgba(16,185,129,0.15)" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, style: { color: "#10b981" } }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono font-semibold", style: { color: "#10b981" }, children: "Advanced AI analysis complete" })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                  scanTimestamp && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono text-muted-foreground", children: scanTimestamp }),
                                  scanDuration && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                    "span",
                                    {
                                      className: "text-xs font-mono px-2 py-0.5 rounded",
                                      style: { background: "rgba(16,185,129,0.1)", color: "#10b981" },
                                      children: [
                                        scanDuration,
                                        "s"
                                      ]
                                    }
                                  )
                                ] })
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-foreground", children: "Audit Report" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mt-1", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono", style: { color: "#818cf8" }, children: demoUrl }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "span",
                                  {
                                    className: "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border",
                                    style: { background: "rgba(99,102,241,0.08)", borderColor: "rgba(99,102,241,0.18)", color: "#818cf8" },
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: "10px" }, children: SCENARIOS[profile.scenarioId].icon }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: "10px" }, children: SCENARIOS[profile.scenarioId].label })
                                    ]
                                  }
                                )
                              ] })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-end gap-1.5 flex-shrink-0", children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "span",
                                {
                                  className: "text-xs px-2.5 py-1 rounded-full font-semibold",
                                  style: { background: "rgba(239,68,68,0.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.2)" },
                                  children: [
                                    profile.issues.filter((i) => i.severity === "Critical").length,
                                    " Critical Issues"
                                  ]
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs text-muted-foreground", children: [
                                "Overall: ",
                                profile.scores.overall,
                                "/100"
                              ] })
                            ] })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border p-4 mb-4 relative overflow-hidden",
                            style: { background: "rgba(99,102,241,0.06)", borderColor: "rgba(99,102,241,0.22)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "div",
                                {
                                  className: "absolute -top-6 -right-6 w-24 h-24 rounded-full pointer-events-none",
                                  style: { background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)" }
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-2.5", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "div",
                                  {
                                    className: "flex items-center justify-center w-5 h-5 rounded-md flex-shrink-0",
                                    style: { background: "rgba(99,102,241,0.2)" },
                                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 11, style: { color: "#818cf8" } })
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#818cf8" }, children: "Audit Summary" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  motion.div,
                                  {
                                    animate: { opacity: [1, 0.4, 1] },
                                    transition: { duration: 2, repeat: Infinity },
                                    className: "w-1.5 h-1.5 rounded-full ml-auto",
                                    style: { background: "#6366F1" }
                                  }
                                )
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-foreground leading-relaxed font-medium", children: profile.auditSummary })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border p-4 mb-4",
                            style: { background: "rgba(255,255,255,0.02)", borderColor: "rgba(99,102,241,0.12)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4", children: "Current Scores" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-4 gap-3 mb-4", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(MiniGauge, { label: "Design", score: profile.scores.design, color: profile.scores.design < 50 ? "#ef4444" : "#f59e0b", active: resultsVisible, delay: 0 }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(MiniGauge, { label: "SEO", score: profile.scores.seo, color: profile.scores.seo < 50 ? "#ef4444" : "#f59e0b", active: resultsVisible, delay: 150 }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(MiniGauge, { label: "UX", score: profile.scores.ux, color: profile.scores.ux < 50 ? "#ef4444" : "#f59e0b", active: resultsVisible, delay: 300 }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(MiniGauge, { label: "Perf.", score: profile.scores.performance, color: profile.scores.performance < 50 ? "#ef4444" : "#f59e0b", active: resultsVisible, delay: 450 })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 gap-1.5", children: [
                                { label: "Design", driver: profile.scoreDrivers.design },
                                { label: "SEO", driver: profile.scoreDrivers.seo },
                                { label: "UX", driver: profile.scoreDrivers.ux },
                                { label: "Perf.", driver: profile.scoreDrivers.performance }
                              ].map((d) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0 },
                                  animate: { opacity: 1 },
                                  transition: { delay: 0.7 },
                                  className: "flex items-center gap-1.5 px-2 py-1.5 rounded-lg",
                                  style: { background: "rgba(239,68,68,0.04)", border: "1px solid rgba(239,68,68,0.1)" },
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-1 h-1 rounded-full flex-shrink-0", style: { background: "#ef4444" } }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs text-muted-foreground", style: { fontSize: "10px" }, children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold", style: { color: "#9ca3af" }, children: [
                                        d.label,
                                        ":"
                                      ] }),
                                      " ",
                                      d.driver
                                    ] })
                                  ]
                                },
                                d.label
                              )) })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border p-4 mb-4",
                            style: { background: "rgba(255,255,255,0.015)", borderColor: "rgba(99,102,241,0.1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-3", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Brain, { size: 12, style: { color: "#818cf8" } }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold uppercase tracking-wider", style: { color: "#818cf8" }, children: "AI Diagnostics" })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-3", children: profile.aiCommentary.map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -8 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { duration: 0.35, delay: 0.1 + i * 0.12 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "div",
                                      {
                                        className: "flex-shrink-0 mt-1 w-4 h-4 rounded flex items-center justify-center",
                                        style: { background: i === 0 ? "rgba(239,68,68,0.12)" : i === 1 ? "rgba(245,158,11,0.12)" : "rgba(99,102,241,0.12)" },
                                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                          "div",
                                          {
                                            className: "w-1.5 h-1.5 rounded-full",
                                            style: { background: i === 0 ? "#ef4444" : i === 1 ? "#f59e0b" : "#6366F1" }
                                          }
                                        )
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground leading-relaxed", children: line })
                                  ]
                                },
                                i
                              )) })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "flex items-center gap-3 rounded-xl border px-4 py-3 mb-4",
                            style: { background: "rgba(245,158,11,0.05)", borderColor: "rgba(245,158,11,0.2)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "div",
                                {
                                  className: "flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center",
                                  style: { background: "rgba(245,158,11,0.15)" },
                                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 12, style: { color: "#f59e0b" } })
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-bold", style: { color: "#f59e0b" }, children: profile.topPriority }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: "Fixing this alone could improve your search ranking within 30 days." })
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: staggerFast, className: "space-y-2 mb-5", children: profile.issues.map((issue, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "flex items-center justify-between px-4 py-3 rounded-xl border",
                            style: {
                              background: issue.severity === "Critical" ? "rgba(239,68,68,0.03)" : "rgba(255,255,255,0.02)",
                              borderColor: issue.severity === "Critical" ? "rgba(239,68,68,0.12)" : "rgba(99,102,241,0.08)"
                            },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5 min-w-0", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(issue.icon, { size: 13, style: { color: issue.color }, className: "flex-shrink-0" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-foreground truncate", children: issue.title })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(SBadge, { level: issue.severity })
                            ]
                          },
                          i
                        )) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.button,
                          {
                            variants: fadeUp,
                            whileHover: { scale: 1.02, boxShadow: "0 0 24px rgba(99,102,241,0.35)" },
                            whileTap: { scale: 0.98 },
                            onClick: () => setStep("before-after"),
                            className: "w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2",
                            style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" },
                            children: [
                              "See the Transformation ",
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                            ]
                          }
                        )
                      ]
                    },
                    "results"
                  ),
                  step === "before-after" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      variants: stagger,
                      initial: "hidden",
                      animate: "visible",
                      exit: { opacity: 0, y: -14, transition: { duration: 0.22 } },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3",
                              style: { background: "rgba(99,102,241,0.1)", color: "#818cf8", border: "1px solid rgba(99,102,241,0.2)" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 10 }),
                                " AI Transformation Report"
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-foreground mb-1", children: "The Transformation" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed", children: "Airo restructures layout, improves SEO, and optimizes performance automatically — no developer needed." })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "grid grid-cols-2 gap-3 mb-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg",
                              style: { background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.14)" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2 h-2 rounded-full flex-shrink-0", style: { background: "#ef4444" } }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold text-red-400", children: "Before Optimization" })
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "flex items-center gap-1.5 px-3 py-1.5 rounded-lg",
                              style: { background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.18)" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2 h-2 rounded-full flex-shrink-0", style: { background: "#10b981" } }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: "#10b981" }, children: "After ScanoraAI" })
                              ]
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: staggerFast, className: "space-y-2 mb-4", children: [
                          {
                            label: "SEO Score",
                            icon: TrendingUp,
                            beforeDisplay: `${profile.scores.seo}/100`,
                            afterDisplay: `${afterScores.seo}/100`,
                            delta: `+${Math.round((afterScores.seo - profile.scores.seo) / profile.scores.seo * 100)}%`,
                            barBefore: profile.scores.seo,
                            barAfter: afterScores.seo,
                            context: `${profile.missingMetaCount} pages now indexable`
                          },
                          {
                            label: "Page Load (LCP)",
                            icon: Clock,
                            beforeDisplay: `${profile.lcpSeconds}s`,
                            afterDisplay: `${(parseFloat(profile.lcpSeconds) * 0.27).toFixed(1)}s`,
                            delta: `${Math.round((1 - 0.27) * 100)}% faster`,
                            barBefore: Math.min(95, Math.round(parseFloat(profile.lcpSeconds) / 6 * 100)),
                            barAfter: Math.round(parseFloat(profile.lcpSeconds) * 0.27 / 6 * 100),
                            context: "Within Google's 2.5s threshold"
                          },
                          {
                            label: "Mobile Score",
                            icon: Smartphone,
                            beforeDisplay: `${profile.mobileScore}/100`,
                            afterDisplay: `97/100`,
                            delta: `+${97 - profile.mobileScore} pts`,
                            barBefore: profile.mobileScore,
                            barAfter: 97,
                            context: "Mobile-first layout rebuilt"
                          },
                          {
                            label: "Accessibility",
                            icon: Shield,
                            beforeDisplay: `${profile.accessibilityScore}/100`,
                            afterDisplay: `${afterScores.ux}/100`,
                            delta: `WCAG 2.1 AA`,
                            barBefore: profile.accessibilityScore,
                            barAfter: afterScores.ux,
                            context: `${profile.missingAltCount} images now have alt text`
                          },
                          {
                            label: "Bounce Rate",
                            icon: TrendingUp,
                            beforeDisplay: `${seededRand(hashUrl(demoUrl), 62, 84, 20)}%`,
                            afterDisplay: `${seededRand(hashUrl(demoUrl), 22, 34, 21)}%`,
                            delta: `−${seededRand(hashUrl(demoUrl), 28, 44, 22)}% drop`,
                            barBefore: seededRand(hashUrl(demoUrl), 62, 84, 20),
                            barAfter: seededRand(hashUrl(demoUrl), 22, 34, 21),
                            context: "Faster load + better UX"
                          },
                          {
                            label: "Conversion Potential",
                            icon: Zap,
                            beforeDisplay: "Low",
                            afterDisplay: "High",
                            delta: `+${seededRand(hashUrl(demoUrl), 38, 52, 23)}% lift`,
                            barBefore: profile.scores.overall,
                            barAfter: Math.min(97, profile.scores.overall + seededRand(hashUrl(demoUrl), 38, 52, 23)),
                            context: "All critical blockers removed"
                          }
                        ].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border px-4 py-3",
                            style: { background: "rgba(255,255,255,0.015)", borderColor: "rgba(99,102,241,0.1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(m.icon, { size: 11, style: { color: "#818cf8" } }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold text-foreground", children: m.label })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "span",
                                  {
                                    className: "text-xs font-bold px-2 py-0.5 rounded-full",
                                    style: { background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" },
                                    children: m.delta
                                  }
                                )
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-1.5 mb-1.5", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground w-14 text-right flex-shrink-0", style: { fontSize: "10px" }, children: m.beforeDisplay }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-1.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.05)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full rounded-full", style: { width: `${m.barBefore}%`, background: "rgba(239,68,68,0.5)" } }) }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-red-400 w-8 flex-shrink-0", style: { fontSize: "10px" }, children: "Before" })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold w-14 text-right flex-shrink-0", style: { fontSize: "10px", color: "#10b981" }, children: m.afterDisplay }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-1.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.05)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    motion.div,
                                    {
                                      className: "h-full rounded-full",
                                      initial: { width: 0 },
                                      animate: { width: `${m.barAfter}%` },
                                      transition: { duration: 0.9, ease: "easeOut", delay: 0.2 },
                                      style: { background: "linear-gradient(90deg,#10b981,#6366F1)" }
                                    }
                                  ) }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold w-8 flex-shrink-0", style: { fontSize: "10px", color: "#10b981" }, children: "After" })
                                ] })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs", style: { color: "#6b7280", fontSize: "10px" }, children: m.context })
                            ]
                          },
                          m.label
                        )) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border px-4 py-3 mb-4 flex items-start gap-3",
                            style: { background: "rgba(99,102,241,0.05)", borderColor: "rgba(99,102,241,0.18)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 14, className: "flex-shrink-0 mt-0.5", style: { color: "#6366F1" } }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground leading-relaxed", children: [
                                "ScanoraAI automatically fixes ",
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-foreground", children: [
                                  profile.issues.filter((i) => i.severity === "Critical").length,
                                  " critical"
                                ] }),
                                " and ",
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold text-foreground", children: [
                                  profile.issues.filter((i) => i.severity === "Medium").length,
                                  " medium"
                                ] }),
                                " issues — restructuring layout, rewriting SEO metadata, compressing ",
                                profile.missingAltCount,
                                " images, and rebuilding for mobile-first performance."
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.button,
                          {
                            variants: fadeUp,
                            whileHover: { scale: 1.02, boxShadow: "0 0 28px rgba(99,102,241,0.4)" },
                            whileTap: { scale: 0.98 },
                            onClick: startRebuild,
                            className: "w-full py-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2",
                            style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Rocket, { size: 14 }),
                              " Rebuild with ScanoraAI"
                            ]
                          }
                        )
                      ]
                    },
                    "before-after"
                  ),
                  step === "rebuilding" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      initial: { opacity: 0, y: 16 },
                      animate: { opacity: 1, y: 0 },
                      exit: { opacity: 0, y: -14 },
                      transition: { duration: 0.35, ease: "easeOut" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "flex items-center justify-between px-3 py-2 rounded-lg mb-5",
                            style: { background: "rgba(167,99,241,0.06)", border: "1px solid rgba(167,99,241,0.14)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  motion.div,
                                  {
                                    animate: { opacity: [1, 0.3, 1] },
                                    transition: { duration: 0.9, repeat: Infinity },
                                    className: "w-1.5 h-1.5 rounded-full",
                                    style: { background: "#a763f1" }
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono font-semibold", style: { color: "#c084fc" }, children: "AIRO OPTIMIZATION MODEL APPLIED" })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono text-muted-foreground", children: [
                                rebuildPct,
                                "% complete"
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center mb-5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-16 h-16 mx-auto mb-4", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "div",
                              {
                                className: "w-16 h-16 rounded-2xl flex items-center justify-center",
                                style: {
                                  background: "linear-gradient(135deg,rgba(99,102,241,0.18),rgba(167,99,241,0.12))",
                                  border: "1px solid rgba(99,102,241,0.3)",
                                  boxShadow: "0 0 24px rgba(99,102,241,0.2)"
                                },
                                children: /* @__PURE__ */ jsxRuntimeExports.jsx(Rocket, { size: 26, style: { color: "#a763f1" } })
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              motion.div,
                              {
                                animate: { scale: [1, 1.5, 1], opacity: [0.35, 0, 0.35] },
                                transition: { duration: 1.8, repeat: Infinity },
                                className: "absolute inset-0 rounded-2xl",
                                style: { background: "rgba(99,102,241,0.18)" }
                              }
                            )
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-foreground mb-1", children: "AI Rebuild in Progress" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono", style: { color: "#818cf8" }, children: demoUrl }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground mt-1", children: "Every issue resolved. Performance maximized. Ready to launch." })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-4", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-muted-foreground", children: "Rebuild progress" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono font-bold", style: { color: "#a763f1" }, children: [
                              rebuildPct,
                              "%"
                            ] })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.05)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.div,
                            {
                              className: "h-full rounded-full relative overflow-hidden",
                              animate: { width: `${rebuildPct}%` },
                              transition: { duration: 0.55, ease: "easeOut" },
                              style: { background: "linear-gradient(90deg,#a763f1,#6366F1)" },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                                motion.div,
                                {
                                  animate: { x: ["-100%", "200%"] },
                                  transition: { duration: 1.2, repeat: Infinity, ease: "easeInOut" },
                                  className: "absolute inset-0 w-1/3",
                                  style: { background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)" }
                                }
                              )
                            }
                          ) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "wait", children: activeRebuildMicroLine && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            initial: { opacity: 0, y: 4 },
                            animate: { opacity: 1, y: 0 },
                            exit: { opacity: 0, y: -4 },
                            transition: { duration: 0.22 },
                            className: "flex items-center gap-2 px-3 py-2 rounded-lg mb-3",
                            style: { background: "rgba(167,99,241,0.06)", border: "1px solid rgba(167,99,241,0.12)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                motion.div,
                                {
                                  animate: { opacity: [1, 0.3, 1] },
                                  transition: { duration: 0.9, repeat: Infinity },
                                  className: "w-1.5 h-1.5 rounded-full flex-shrink-0",
                                  style: { background: "#a763f1" }
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono", style: { color: "#c084fc" }, children: activeRebuildMicroLine })
                            ]
                          },
                          activeRebuildMicroLine
                        ) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "rounded-xl border p-4 space-y-2.5",
                            style: { background: "rgba(99,102,241,0.03)", borderColor: "rgba(99,102,241,0.12)" },
                            children: [
                              rebuildPhases.slice(0, Math.max(0, rebuildPhase)).map((p, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -10 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { duration: 0.28 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 13, className: "mt-0.5 flex-shrink-0", style: { color: "#10b981" } }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono leading-tight", style: { color: "#10b981" }, children: p.msg })
                                  ]
                                },
                                i
                              )),
                              rebuildPhase < rebuildPhases.length && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -10 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { duration: 0.28 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin mt-0.5 flex-shrink-0", style: { color: "#a763f1" } }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-mono leading-tight", style: { color: "#c084fc" }, children: ((_c = rebuildPhases[rebuildPhase]) == null ? void 0 : _c.msg) ?? "" }),
                                      ((_d = rebuildPhases[rebuildPhase]) == null ? void 0 : _d.sub) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground mt-0.5", children: rebuildPhases[rebuildPhase].sub })
                                    ] })
                                  ]
                                },
                                `rb-active-${rebuildPhase}`
                              )
                            ]
                          }
                        )
                      ]
                    },
                    "rebuilding"
                  ),
                  step === "done" && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      variants: stagger,
                      initial: "hidden",
                      animate: "visible",
                      exit: { opacity: 0, transition: { duration: 0.2 } },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "flex items-center justify-between px-3 py-2 rounded-lg mb-4",
                            style: { background: "rgba(16,185,129,0.06)", border: "1px solid rgba(16,185,129,0.18)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  motion.div,
                                  {
                                    initial: { scale: 0 },
                                    animate: { scale: 1 },
                                    transition: { type: "spring", stiffness: 400, damping: 15 },
                                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 13, style: { color: "#10b981" } })
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono font-semibold", style: { color: "#10b981" }, children: "AIRO OPTIMIZATION COMPLETE — SITE READY TO LAUNCH" })
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-shrink-0", children: [
                                scanDuration && rebuildDuration && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono text-muted-foreground hidden sm:block", children: [
                                  "scan ",
                                  scanDuration,
                                  "s · rebuild ",
                                  rebuildDuration,
                                  "s"
                                ] }),
                                rebuildDuration && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "span",
                                  {
                                    className: "text-xs font-mono px-2 py-0.5 rounded",
                                    style: { background: "rgba(16,185,129,0.1)", color: "#10b981" },
                                    children: [
                                      rebuildDuration,
                                      "s"
                                    ]
                                  }
                                )
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-5 relative", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-start justify-center pointer-events-none", style: { top: 0 }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-32 h-32 rounded-full",
                              style: { background: "radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)" }
                            }
                          ) }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            motion.div,
                            {
                              initial: { scale: 0, rotate: -15 },
                              animate: { scale: 1, rotate: 0 },
                              transition: { type: "spring", stiffness: 260, damping: 16, delay: 0.08 },
                              className: "relative flex items-center justify-center mx-auto mb-3",
                              style: {
                                width: 72,
                                height: 72,
                                background: "linear-gradient(135deg,#6366F1,#a763f1)",
                                borderRadius: "50%",
                                boxShadow: "0 0 48px rgba(99,102,241,0.55), 0 0 96px rgba(99,102,241,0.18)"
                              },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 30, className: "text-white" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  motion.div,
                                  {
                                    animate: { rotate: 360 },
                                    transition: { duration: 8, repeat: Infinity, ease: "linear" },
                                    className: "absolute inset-0 rounded-full",
                                    style: { border: "1.5px dashed rgba(99,102,241,0.35)" }
                                  }
                                )
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.h2,
                            {
                              initial: { opacity: 0, y: 8 },
                              animate: { opacity: 1, y: 0 },
                              transition: { delay: 0.22 },
                              className: "text-2xl font-bold text-foreground mb-1",
                              children: "Ready to Launch"
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.p,
                            {
                              initial: { opacity: 0 },
                              animate: { opacity: 1 },
                              transition: { delay: 0.32 },
                              className: "text-sm text-muted-foreground max-w-xs mx-auto",
                              children: "Every issue resolved. Performance maximized. Your site is production-ready."
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border p-4 mb-3 relative overflow-hidden",
                            style: { background: "rgba(16,185,129,0.03)", borderColor: "rgba(16,185,129,0.18)", boxShadow: "0 0 28px rgba(16,185,129,0.06)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "div",
                                {
                                  className: "absolute -top-8 -right-8 w-28 h-28 rounded-full pointer-events-none",
                                  style: { background: "radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)" }
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider", children: "Score Transformation" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  motion.span,
                                  {
                                    initial: { opacity: 0, scale: 0.8 },
                                    animate: { opacity: 1, scale: 1 },
                                    transition: { delay: 0.45 },
                                    className: "text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1",
                                    style: { background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" },
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 10 }),
                                      " Production ready"
                                    ]
                                  }
                                )
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2", children: [
                                { label: "Design", before: profile.scores.design, after: afterScores.design },
                                { label: "SEO", before: profile.scores.seo, after: afterScores.seo },
                                { label: "UX", before: profile.scores.ux, after: afterScores.ux },
                                { label: "Performance", before: profile.scores.performance, after: afterScores.performance }
                              ].map((row, i) => {
                                const delta = row.after - row.before;
                                const pct = Math.round(delta / row.before * 100);
                                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  motion.div,
                                  {
                                    initial: { opacity: 0, x: -8 },
                                    animate: { opacity: 1, x: 0 },
                                    transition: { delay: 0.3 + i * 0.08 },
                                    className: "flex items-center gap-3",
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground w-20 flex-shrink-0", children: row.label }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                        "div",
                                        {
                                          className: "flex-1 relative h-4 rounded-full overflow-hidden",
                                          style: { background: "rgba(255,255,255,0.04)" },
                                          children: [
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              "div",
                                              {
                                                className: "absolute inset-y-0 left-0 rounded-full",
                                                style: { width: `${row.before}%`, background: "rgba(239,68,68,0.25)" }
                                              }
                                            ),
                                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                                              motion.div,
                                              {
                                                className: "absolute inset-y-0 left-0 rounded-full",
                                                initial: { width: `${row.before}%` },
                                                animate: { width: `${row.after}%` },
                                                transition: { duration: 0.9, delay: 0.5 + i * 0.1, ease: "easeOut" },
                                                style: { background: "linear-gradient(90deg,#10b981,#34d399)" }
                                              }
                                            )
                                          ]
                                        }
                                      ),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 flex-shrink-0 w-24 justify-end", children: [
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground line-through", children: row.before }),
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold", style: { color: "#10b981" }, children: row.after }),
                                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                          "span",
                                          {
                                            className: "text-xs font-semibold px-1.5 py-0.5 rounded",
                                            style: { background: "rgba(16,185,129,0.12)", color: "#10b981", fontSize: "10px" },
                                            children: [
                                              "+",
                                              pct,
                                              "%"
                                            ]
                                          }
                                        )
                                      ] })
                                    ]
                                  },
                                  row.label
                                );
                              }) })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeUp,
                            className: "rounded-xl border p-4 mb-3",
                            style: { background: "rgba(255,255,255,0.015)", borderColor: "rgba(99,102,241,0.1)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3", children: "What Was Fixed" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-2.5", children: profile.issuePenalties.map((pen, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                motion.div,
                                {
                                  initial: { opacity: 0, x: -6 },
                                  animate: { opacity: 1, x: 0 },
                                  transition: { delay: 0.2 + i * 0.07 },
                                  className: "flex items-start gap-2.5",
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      motion.div,
                                      {
                                        initial: { scale: 0 },
                                        animate: { scale: 1 },
                                        transition: { type: "spring", stiffness: 400, damping: 14, delay: 0.25 + i * 0.07 },
                                        className: "flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center mt-0.5",
                                        style: { background: "rgba(16,185,129,0.15)" },
                                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 10, style: { color: "#10b981" } })
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-foreground leading-snug", children: pen.fixDescription(profile) }),
                                      pen.severity !== "Pass" && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs mt-0.5 truncate", style: { color: "#6b7280", fontSize: "10px" }, children: [
                                        "was: ",
                                        pen.title(profile)
                                      ] })
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      "span",
                                      {
                                        className: "text-xs font-semibold flex-shrink-0",
                                        style: { color: "#10b981", fontSize: "10px" },
                                        children: "Fixed"
                                      }
                                    )
                                  ]
                                },
                                i
                              )) })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          motion.div,
                          {
                            variants: fadeIn,
                            className: "rounded-xl border overflow-hidden mb-4",
                            style: { borderColor: "rgba(99,102,241,0.28)", boxShadow: "0 0 36px rgba(99,102,241,0.14)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                "div",
                                {
                                  className: "px-3 py-2 flex items-center gap-2 border-b",
                                  style: { background: "rgba(0,0,0,0.4)", borderColor: "rgba(99,102,241,0.14)" },
                                  children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5", children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "rgba(239,68,68,0.45)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "rgba(245,158,11,0.45)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "rgba(16,185,129,0.45)" } })
                                    ] }),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                      "div",
                                      {
                                        className: "flex-1 h-5 rounded-md flex items-center px-2.5",
                                        style: { background: "rgba(255,255,255,0.05)" },
                                        children: [
                                          /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 9, className: "text-muted-foreground mr-1.5" }),
                                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground font-mono", children: demoUrl }),
                                          /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 9, className: "ml-auto text-muted-foreground" })
                                        ]
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                      "div",
                                      {
                                        className: "flex items-center gap-1 px-2 py-0.5 rounded flex-shrink-0",
                                        style: { background: "rgba(16,185,129,0.12)", border: "1px solid rgba(16,185,129,0.22)" },
                                        children: [
                                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                                            motion.div,
                                            {
                                              animate: { opacity: [1, 0.3, 1] },
                                              transition: { duration: 1.2, repeat: Infinity },
                                              className: "w-1.5 h-1.5 rounded-full",
                                              style: { background: "#10b981" }
                                            }
                                          ),
                                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono font-bold", style: { color: "#10b981", fontSize: "9px" }, children: "LIVE" })
                                        ]
                                      }
                                    )
                                  ]
                                }
                              ),
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 space-y-3", style: { background: "#07091a" }, children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-16 h-3 rounded", style: { background: "rgba(99,102,241,0.55)" } }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 items-center", children: [
                                    [1, 2, 3].map((i) => /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-2.5 rounded", style: { background: "rgba(255,255,255,0.07)" } }, i)),
                                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-14 h-6 rounded", style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" } })
                                  ] })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "div",
                                  {
                                    className: "rounded-xl p-4 space-y-2.5",
                                    style: { background: "linear-gradient(135deg,rgba(99,102,241,0.14),rgba(167,99,241,0.07))" },
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2/3 h-4 rounded", style: { background: "rgba(255,255,255,0.22)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full h-2 rounded", style: { background: "rgba(255,255,255,0.09)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-5/6 h-2 rounded", style: { background: "rgba(255,255,255,0.06)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 mt-1", children: [
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-20 h-7 rounded", style: { background: "linear-gradient(135deg,#6366F1,#a763f1)" } }),
                                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-16 h-7 rounded border", style: { borderColor: "rgba(99,102,241,0.35)" } })
                                      ] })
                                    ]
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-2", children: [1, 2, 3].map((i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "div",
                                  {
                                    className: "rounded-lg p-3 space-y-2 border",
                                    style: { background: "rgba(255,255,255,0.02)", borderColor: "rgba(99,102,241,0.12)" },
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-6 h-6 rounded", style: { background: "rgba(99,102,241,0.22)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 rounded w-full", style: { background: "rgba(255,255,255,0.09)" } }),
                                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2 rounded w-3/4", style: { background: "rgba(255,255,255,0.05)" } })
                                    ]
                                  },
                                  i
                                )) }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5 pt-0.5", children: [
                                  `SEO score ${afterScores.seo}/100`,
                                  `${profile.lcpSeconds.replace(/\.\d$/, ".1")}s → 1.1s load`,
                                  "Mobile-ready",
                                  "WCAG 2.1 AA"
                                ].map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                  "span",
                                  {
                                    className: "text-xs px-2 py-0.5 rounded-full flex items-center gap-1",
                                    style: { background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" },
                                    children: [
                                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 9 }),
                                      " ",
                                      t
                                    ]
                                  },
                                  t
                                )) })
                              ] })
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "space-y-2.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            motion.a,
                            {
                              href: "/",
                              whileHover: { scale: 1.02, boxShadow: "0 0 48px rgba(99,102,241,0.6)" },
                              whileTap: { scale: 0.98 },
                              className: "w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-shadow",
                              style: { background: "linear-gradient(135deg,#6366F1,#a763f1)", fontSize: "15px" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx(Rocket, { size: 15 }),
                                " Rebuild My Site with ScanoraAI"
                              ]
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "button",
                            {
                              onClick: reset,
                              className: "w-full py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground border transition-all hover:border-indigo-500/40",
                              style: { borderColor: "rgba(99,102,241,0.15)" },
                              children: "Audit another site"
                            }
                          )
                        ] })
                      ]
                    },
                    "done"
                  )
                ] })
              ] })
            ]
          }
        )
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
      DemoControls,
      {
        currentStep: step,
        fastMode,
        presenterMode,
        autoRun,
        onToggleFastMode: () => setFastMode((v) => !v),
        onTogglePresenterMode: () => setPresenterMode((v) => !v),
        onToggleAutoRun: () => setAutoRun((v) => !v),
        onSkipToResults: skipToResults,
        onSkipToTransformation: skipToTransformation,
        onSkipToFinal: skipToFinal,
        onRestart: reset
      }
    ) })
  ] });
}
export {
  DemoModal as default
};
