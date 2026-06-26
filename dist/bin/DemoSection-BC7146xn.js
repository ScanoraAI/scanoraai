import { n as createLucideIcon, r as reactExports, a2 as Search, Z as Zap, a3 as Smartphone, S as Shield, j as jsxRuntimeExports, m as motion, J as Eye, e as AnimatePresence, f as ArrowRight, T as TrendingUp, C as CircleCheck, a6 as ChevronRight, p as CodeXml, v as Minus } from "./entry-server-CDVmJ33J.js";
import "../server.bundle.mjs";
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
import "async_hooks";
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Plus = createLucideIcon("Plus", [
  ["path", { d: "M5 12h14", key: "1ays0h" }],
  ["path", { d: "M12 5v14", key: "s699le" }]
]);
function scrollToId(id) {
  var _a;
  const el = document.getElementById(id);
  if (el) {
    const headerHeight = ((_a = document.querySelector("header")) == null ? void 0 : _a.getBoundingClientRect().height) ?? 80;
    const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
  } else {
    window.location.href = `/#${id}`;
  }
}
const TABS = [
  {
    id: "seo",
    Icon: Search,
    label: "SEO",
    color: "#6366F1",
    glow: "rgba(99,102,241,0.4)",
    bg: "rgba(99,102,241,0.07)",
    border: "rgba(99,102,241,0.22)",
    siteName: "example-shop.com",
    siteType: "E-commerce",
    scoreBefore: 34,
    scoreAfter: 91,
    scoreLabel: "SEO Score",
    headline: "8 critical SEO issues found — all fixable in under an hour",
    issueCount: 8,
    fixes: [
      {
        issue: "Missing meta descriptions on 14 pages",
        impact: "critical",
        fix: "Add unique 155-char descriptions to every page",
        before: "<!-- No meta description -->",
        after: '<meta name="description" content="Shop handmade leather bags — free UK delivery on orders over £40. Browse 200+ styles." />'
      },
      {
        issue: "No structured data (schema.org)",
        impact: "critical",
        fix: "Add Product + BreadcrumbList JSON-LD to product pages",
        before: "<!-- No JSON-LD present -->",
        after: '{"@type":"Product","name":"Leather Tote","offers":{"@type":"Offer","price":"89.00","priceCurrency":"GBP"}}'
      },
      {
        issue: "H1 tag missing on homepage",
        impact: "high",
        fix: "Add a single descriptive H1 above the fold",
        before: "<h2>Welcome to our store</h2>",
        after: "<h1>Handmade Leather Bags — Free UK Delivery</h1>"
      },
      {
        issue: "Duplicate title tags across 6 pages",
        impact: "high",
        fix: "Make every <title> unique and under 60 characters",
        before: "<title>My Store</title>  <!-- same on 6 pages -->",
        after: "<title>Leather Tote Bag | Handmade — My Store</title>"
      }
    ]
  },
  {
    id: "performance",
    Icon: Zap,
    label: "Performance",
    color: "#00e5ff",
    glow: "rgba(0,229,255,0.4)",
    bg: "rgba(0,229,255,0.06)",
    border: "rgba(0,229,255,0.2)",
    siteName: "local-restaurant.co",
    siteType: "Restaurant",
    scoreBefore: 22,
    scoreAfter: 87,
    scoreLabel: "Performance Score",
    headline: "Page loads in 8.4s — AI found 6 speed fixes",
    issueCount: 6,
    fixes: [
      {
        issue: "Images not compressed or converted to WebP",
        impact: "critical",
        fix: "Convert all JPEGs to WebP, add width/height attributes",
        before: '<img src="hero.jpg">  <!-- 2.4 MB, no dimensions -->',
        after: '<img src="hero.webp" width="1200" height="630" alt="Restaurant interior" loading="lazy" />'
      },
      {
        issue: "Render-blocking JavaScript (3 scripts)",
        impact: "critical",
        fix: "Add defer or async to non-critical scripts",
        before: '<script src="analytics.js"><\/script>',
        after: '<script src="analytics.js" defer><\/script>'
      },
      {
        issue: "LCP element (hero image) not preloaded",
        impact: "high",
        fix: 'Add <link rel="preload"> for the largest above-fold image',
        before: "<!-- No preload hint -->",
        after: '<link rel="preload" as="image" href="hero.webp" fetchpriority="high" />'
      },
      {
        issue: "No browser caching headers set",
        impact: "high",
        fix: "Add Cache-Control headers for static assets",
        before: "Cache-Control: no-cache",
        after: "Cache-Control: public, max-age=31536000, immutable"
      }
    ]
  },
  {
    id: "mobile",
    Icon: Smartphone,
    label: "Mobile",
    color: "#a763f1",
    glow: "rgba(167,99,241,0.4)",
    bg: "rgba(167,99,241,0.07)",
    border: "rgba(167,99,241,0.22)",
    siteName: "freelance-portfolio.io",
    siteType: "Portfolio",
    scoreBefore: 41,
    scoreAfter: 94,
    scoreLabel: "Mobile Score",
    headline: "Tap targets too small, text unreadable — 5 mobile fixes",
    issueCount: 5,
    fixes: [
      {
        issue: "Tap targets smaller than 48×48px",
        impact: "critical",
        fix: "Increase button/link padding to meet minimum touch target size",
        before: ".btn { padding: 4px 8px; }  /* 28px tall */\n",
        after: ".btn { min-height: 48px; min-width: 48px; padding: 12px 20px; }"
      },
      {
        issue: "Viewport meta tag missing",
        impact: "critical",
        fix: "Add the standard viewport meta tag to <head>",
        before: "<!-- No viewport meta -->",
        after: '<meta name="viewport" content="width=device-width, initial-scale=1" />'
      },
      {
        issue: "Text too small to read without zooming",
        impact: "high",
        fix: "Set base font-size to at least 16px on mobile",
        before: "body { font-size: 12px; }",
        after: "body { font-size: 16px; }\n@media (max-width: 640px) { p { font-size: 1rem; } }"
      },
      {
        issue: "Horizontal scroll on mobile (overflow)",
        impact: "medium",
        fix: "Add overflow-x: hidden to body and audit fixed-width elements",
        before: ".hero { width: 1200px; }  /* breaks mobile layout */\n",
        after: ".hero { width: 100%; max-width: 1200px; overflow-x: hidden; }"
      }
    ]
  },
  {
    id: "accessibility",
    Icon: Shield,
    label: "Accessibility",
    color: "#22c55e",
    glow: "rgba(34,197,94,0.4)",
    bg: "rgba(34,197,94,0.06)",
    border: "rgba(34,197,94,0.2)",
    siteName: "saas-dashboard.app",
    siteType: "SaaS",
    scoreBefore: 48,
    scoreAfter: 96,
    scoreLabel: "Accessibility Score",
    headline: "11 WCAG violations — all auto-detected with fix code",
    issueCount: 11,
    fixes: [
      {
        issue: "Images missing alt text (9 images)",
        impact: "critical",
        fix: "Add descriptive alt attributes to all meaningful images",
        before: '<img src="chart.png">',
        after: '<img src="chart.png" alt="Monthly revenue chart showing 40% growth in Q3" />'
      },
      {
        issue: "Form inputs have no associated labels",
        impact: "critical",
        fix: "Link every input to a <label> using htmlFor / id pairing",
        before: '<input type="email" placeholder="Email" />',
        after: '<label htmlFor="email">Email address</label>\n<input id="email" type="email" />'
      },
      {
        issue: "Colour contrast ratio below 4.5:1",
        impact: "high",
        fix: "Increase text colour contrast to meet WCAG AA standard",
        before: "color: #9ca3af;  /* 2.8:1 on white — fails WCAG AA */\n",
        after: "color: #4b5563;  /* 7.0:1 on white — passes WCAG AA */\n"
      },
      {
        issue: "No skip-to-content link",
        impact: "medium",
        fix: "Add a visually-hidden skip link as the first focusable element",
        before: "<!-- No skip link -->",
        after: '<a href="#main" class="sr-only focus:not-sr-only">Skip to main content</a>'
      }
    ]
  }
];
function ScoreRing({
  score,
  color,
  glow,
  label,
  size = 84,
  animate: shouldAnimate = true
}) {
  const r = (size - 10) / 2;
  const circ = 2 * Math.PI * r;
  const dash = score / 100 * circ;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1.5", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative", style: { width: size, height: size }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: size, height: size, viewBox: `0 0 ${size} ${size}`, style: { transform: "rotate(-90deg)" }, children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: size / 2, cy: size / 2, r, fill: "none", stroke: "rgba(255,255,255,0.06)", strokeWidth: 8 }),
        shouldAnimate ? /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.circle,
          {
            cx: size / 2,
            cy: size / 2,
            r,
            fill: "none",
            stroke: color,
            strokeWidth: 8,
            strokeLinecap: "round",
            strokeDasharray: circ,
            strokeDashoffset: circ - dash,
            initial: { strokeDashoffset: circ },
            whileInView: { strokeDashoffset: circ - dash },
            viewport: { once: true },
            transition: { duration: 1.2, ease: "easeOut" },
            style: { filter: `drop-shadow(0 0 6px ${glow})` }
          }
        ) : /* @__PURE__ */ jsxRuntimeExports.jsx(
          "circle",
          {
            cx: size / 2,
            cy: size / 2,
            r,
            fill: "none",
            stroke: color,
            strokeWidth: 8,
            strokeLinecap: "round",
            strokeDasharray: circ,
            strokeDashoffset: circ - dash,
            style: { filter: `drop-shadow(0 0 6px ${glow})` }
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-black text-white", style: { fontSize: size * 0.22 }, children: score }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-semibold uppercase tracking-wider text-center", style: { color: "rgba(148,163,184,0.55)" }, children: label })
  ] });
}
const IMPACT = {
  critical: { bg: "rgba(239,68,68,0.1)", border: "rgba(239,68,68,0.3)", color: "#f87171", label: "Critical" },
  high: { bg: "rgba(245,158,11,0.1)", border: "rgba(245,158,11,0.3)", color: "#fbbf24", label: "High" },
  medium: { bg: "rgba(99,102,241,0.1)", border: "rgba(99,102,241,0.3)", color: "#818cf8", label: "Medium" }
};
function CodeDiff({ before, after, color }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-xl overflow-hidden text-[11px] font-mono leading-relaxed",
      style: { background: "rgba(0,0,0,0.55)", border: "1px solid rgba(255,255,255,0.07)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-center gap-2 px-3 py-2 border-b",
            style: { borderColor: "rgba(255,255,255,0.06)", background: "rgba(255,255,255,0.02)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { size: 11, style: { color } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-bold uppercase tracking-widest", style: { color: "rgba(148,163,184,0.45)" }, children: "Before → After" })
            ]
          }
        ),
        before.split("\n").filter(Boolean).map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-start gap-2 px-3 py-0.5",
            style: { background: "rgba(239,68,68,0.06)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { size: 10, className: "mt-0.5 flex-shrink-0", style: { color: "#f87171" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { style: { color: "#fca5a5", whiteSpace: "pre-wrap", wordBreak: "break-all" }, children: line })
            ]
          },
          `b${i}`
        )),
        after.split("\n").filter(Boolean).map((line, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "flex items-start gap-2 px-3 py-0.5",
            style: { background: "rgba(34,197,94,0.06)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Plus, { size: 10, className: "mt-0.5 flex-shrink-0", style: { color: "#4ade80" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("code", { style: { color: "#86efac", whiteSpace: "pre-wrap", wordBreak: "break-all" }, children: line })
            ]
          },
          `a${i}`
        ))
      ]
    }
  );
}
function DemoSection() {
  const [activeTab, setActiveTab] = reactExports.useState(0);
  const [expandedFix, setExpandedFix] = reactExports.useState(0);
  const tab = TABS[activeTab] ?? TABS[0];
  const interactedRef = reactExports.useRef(false);
  reactExports.useEffect(() => {
    if (interactedRef.current) return;
    const id = setInterval(() => {
      if (!interactedRef.current) {
        setActiveTab((prev) => (prev + 1) % TABS.length);
        setExpandedFix(0);
      }
    }, 8e3);
    return () => clearInterval(id);
  }, []);
  function handleTabClick(i) {
    interactedRef.current = true;
    setActiveTab(i);
    setExpandedFix(0);
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "demo",
      "aria-labelledby": "demo-heading",
      className: "relative py-14 overflow-hidden",
      style: { background: "rgba(2,3,12,0.99)", contentVisibility: "auto", containIntrinsicSize: "auto 1000px" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            "aria-hidden": "true",
            style: {
              backgroundImage: "linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)",
              backgroundSize: "56px 56px"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[900px] h-[500px] rounded-full pointer-events-none",
            "aria-hidden": "true",
            style: {
              background: `radial-gradient(ellipse, ${tab.glow.replace("0.4", "0.05")} 0%, transparent 70%)`,
              filter: "blur(80px)",
              transition: "background 0.6s ease"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container mx-auto max-w-6xl px-4 relative z-10", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 20 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.5 },
              className: "text-center mb-8",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold uppercase tracking-widest mb-5",
                    style: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.3)", color: "#818cf8" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Eye, { size: 11 }),
                      "Live Demo — Real Fix Examples"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    id: "demo-heading",
                    className: "font-black tracking-tight mb-4",
                    style: { fontSize: "clamp(1.9rem, 4vw, 2.8rem)", letterSpacing: "-0.05em", color: "#f1f5f9" },
                    children: [
                      "See exactly what",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                        background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #a763f1 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text"
                      }, children: "Scanora finds and fixes." })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base leading-relaxed mx-auto", style: { color: "rgba(148,163,184,0.65)", maxWidth: "52ch" }, children: "Real issue types Scanora detects — with the exact before/after code you'd get in your report. Pick a category to explore." })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center gap-2 flex-wrap mb-8", role: "tablist", "aria-label": "Demo categories", children: TABS.map((t, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "button",
            {
              role: "tab",
              "aria-selected": activeTab === i,
              "aria-controls": activeTab === i ? `demo-panel-${t.id}` : void 0,
              onClick: () => handleTabClick(i),
              className: "flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all duration-200",
              style: {
                background: activeTab === i ? t.bg : "rgba(255,255,255,0.03)",
                border: `1px solid ${activeTab === i ? t.border : "rgba(255,255,255,0.07)"}`,
                color: activeTab === i ? t.color : "rgba(148,163,184,0.55)",
                boxShadow: activeTab === i ? `0 0 20px ${t.glow.replace("0.4", "0.12")}` : "none"
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(t.Icon, { size: 14 }),
                t.label,
                activeTab === i && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "text-[10px] font-black px-1.5 py-0.5 rounded-full",
                    style: { background: `${t.color}20`, color: t.color },
                    children: t.issueCount
                  }
                )
              ]
            },
            t.id
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { mode: "wait", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              id: `demo-panel-${tab.id}`,
              role: "tabpanel",
              initial: { opacity: 0, y: 14 },
              animate: { opacity: 1, y: 0 },
              exit: { opacity: 0, y: -8 },
              transition: { duration: 0.28 },
              className: "rounded-2xl overflow-hidden",
              style: { border: `1px solid ${tab.border}`, background: tab.bg },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "h-[2px]",
                    style: { background: `linear-gradient(90deg, transparent, ${tab.color}, transparent)` }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-6 md:p-8", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col md:flex-row md:items-start md:justify-between gap-6 mb-8", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-3 flex-wrap", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-xs font-bold px-2.5 py-1 rounded-full",
                            style: { background: `${tab.color}18`, border: `1px solid ${tab.color}30`, color: tab.color },
                            children: tab.siteType
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono", style: { color: "rgba(148,163,184,0.45)" }, children: tab.siteName }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "span",
                          {
                            className: "text-[10px] font-bold px-2 py-0.5 rounded-full",
                            style: { background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.25)", color: "#f87171" },
                            children: [
                              tab.issueCount,
                              " issues found"
                            ]
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "h3",
                        {
                          className: "text-lg md:text-xl font-black leading-tight mb-2",
                          style: { color: "#f1f5f9", letterSpacing: "-0.03em" },
                          children: tab.headline
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm", style: { color: "rgba(148,163,184,0.6)" }, children: "Detected in a single scan (30s–5 min depending on site size). Each fix includes copy-paste before/after code." })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4 flex-shrink-0 flex-wrap", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[10px] font-bold uppercase tracking-widest mb-1",
                            style: { color: "rgba(239,68,68,0.7)" },
                            children: "Before"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: tab.scoreBefore, color: "#ef4444", glow: "rgba(239,68,68,0.4)", label: tab.scoreLabel })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          motion.div,
                          {
                            animate: { x: [0, 4, 0] },
                            transition: { duration: 1.6, repeat: Infinity, ease: "easeInOut" },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 18, style: { color: tab.color } })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[9px] font-bold uppercase tracking-widest",
                            style: { color: "rgba(148,163,184,0.35)" },
                            children: "AI Fix"
                          }
                        )
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[10px] font-bold uppercase tracking-widest mb-1",
                            style: { color: "rgba(34,197,94,0.8)" },
                            children: "After"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: tab.scoreAfter, color: tab.color, glow: tab.glow, label: tab.scoreLabel })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "div",
                          {
                            className: "px-3 py-2 rounded-xl text-center",
                            style: { background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.25)" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xl font-black", style: { color: "#4ade80" }, children: [
                                "+",
                                tab.scoreAfter - tab.scoreBefore
                              ] }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx(
                                "div",
                                {
                                  className: "text-[9px] font-bold uppercase tracking-wider",
                                  style: { color: "rgba(74,222,128,0.55)" },
                                  children: "pts"
                                }
                              )
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 11, style: { color: "#4ade80" } })
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-2.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "h4",
                      {
                        className: "text-xs font-bold uppercase tracking-widest mb-1",
                        style: { color: "rgba(148,163,184,0.4)" },
                        children: "Issues found & fixes provided"
                      }
                    ),
                    tab.fixes.map((fix, i) => {
                      const imp = IMPACT[fix.impact] ?? IMPACT.medium;
                      const isOpen = expandedFix === i;
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        motion.div,
                        {
                          initial: { opacity: 0, x: -6 },
                          animate: { opacity: 1, x: 0 },
                          transition: { duration: 0.22, delay: i * 0.05 },
                          className: "rounded-xl overflow-hidden",
                          style: {
                            border: `1px solid ${isOpen ? tab.border : "rgba(255,255,255,0.06)"}`,
                            background: isOpen ? `${tab.color}0a` : "rgba(255,255,255,0.02)",
                            transition: "border-color 0.2s, background 0.2s"
                          },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs(
                              "button",
                              {
                                className: "w-full flex items-center gap-3 px-4 py-3.5 text-left",
                                onClick: () => setExpandedFix(isOpen ? null : i),
                                "aria-expanded": isOpen,
                                children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    CircleCheck,
                                    {
                                      size: 14,
                                      className: "flex-shrink-0",
                                      style: { color: isOpen ? tab.color : "rgba(148,163,184,0.25)" }
                                    }
                                  ),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: "flex-1 text-sm font-semibold",
                                      style: { color: isOpen ? "#f1f5f9" : "rgba(226,232,240,0.65)" },
                                      children: fix.issue
                                    }
                                  ),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    "span",
                                    {
                                      className: "text-[10px] font-black px-2 py-0.5 rounded-full flex-shrink-0",
                                      style: { background: imp.bg, border: `1px solid ${imp.border}`, color: imp.color },
                                      children: imp.label
                                    }
                                  ),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                                    ChevronRight,
                                    {
                                      size: 13,
                                      className: "flex-shrink-0 transition-transform duration-200",
                                      style: {
                                        color: "rgba(148,163,184,0.35)",
                                        transform: isOpen ? "rotate(90deg)" : "rotate(0deg)"
                                      }
                                    }
                                  )
                                ]
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
                              motion.div,
                              {
                                initial: { height: 0, opacity: 0 },
                                animate: { height: "auto", opacity: 1 },
                                exit: { height: 0, opacity: 0 },
                                transition: { duration: 0.22 },
                                className: "overflow-hidden",
                                children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 flex flex-col gap-3", children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2", children: [
                                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                                      ArrowRight,
                                      {
                                        size: 11,
                                        className: "mt-0.5 flex-shrink-0",
                                        style: { color: tab.color }
                                      }
                                    ),
                                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                                      "p",
                                      {
                                        className: "text-xs leading-relaxed",
                                        style: { color: "rgba(148,163,184,0.7)" },
                                        children: [
                                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-bold", style: { color: "#e2e8f0" }, children: "Fix: " }),
                                          fix.fix
                                        ]
                                      }
                                    )
                                  ] }),
                                  fix.before && fix.after && /* @__PURE__ */ jsxRuntimeExports.jsx(CodeDiff, { before: fix.before, after: fix.after, color: tab.color })
                                ] })
                              }
                            ) })
                          ]
                        },
                        `${tab.id}-${i}`
                      );
                    })
                  ] })
                ] })
              ]
            },
            tab.id
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 16 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.45, delay: 0.2 },
              className: "text-center mt-10",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm mb-4", style: { color: "rgba(148,163,184,0.55)" }, children: "Ready to see your site's real issues?" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: "/#hero-input",
                    onClick: (e) => {
                      e.preventDefault();
                      scrollToId("hero-input");
                    },
                    className: "btn-shimmer-sweep inline-flex items-center gap-2.5 px-8 py-4 rounded-xl text-base font-black text-white relative overflow-hidden",
                    style: {
                      background: "linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)",
                      boxShadow: "0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "absolute inset-0 pointer-events-none",
                          style: { background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)", backgroundSize: "200% 100%", animation: "btn-shimmer 3.5s linear infinite" }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 16, fill: "white", className: "relative z-10" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10", children: "Analyze My Site Free →" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "mt-3 text-xs", style: { color: "rgba(100,116,139,0.5)" }, children: "No signup · No credit card · Results in 30s–5 min" })
              ]
            }
          )
        ] })
      ]
    }
  );
}
export {
  DemoSection as default
};
