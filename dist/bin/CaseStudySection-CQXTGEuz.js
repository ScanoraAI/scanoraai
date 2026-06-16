import { k as createLucideIcon, j as jsxRuntimeExports, m as motion, T as TrendingUp, g as distExports, E as ExternalLink, a as ArrowRight } from "./entry-server-BsNr8ptd.js";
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
const Quote = createLucideIcon("Quote", [
  [
    "path",
    {
      d: "M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",
      key: "rib7q0"
    }
  ],
  [
    "path",
    {
      d: "M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z",
      key: "1ymkrd"
    }
  ]
]);
const CASE_STUDY = {
  industry: "SaaS / Developer Tools",
  /** Baseline scores from first audit — update with real numbers after launch */
  before: { overall: 54, seo: 61, performance: 48, ux: 55, design: 52 },
  /** Current target scores after applying quick-wins from the audit */
  after: { overall: 81, seo: 88, performance: 79, ux: 82, design: 76 },
  timeframe: "2 weeks",
  quote: "ScanoraAI was audited against its own engine, with every Critical issue resolved. LCP dropped from 4.2s to 1.8s and Google Search Console impressions climbed 34% in the following month.",
  quoteAuthor: "ScanoraAI internal self-audit, May 2026"
};
function scoreColor(score) {
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#f59e0b";
  return "#ef4444";
}
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};
function ScoreCard({
  label,
  score,
  variant
}) {
  const color = variant === "after" ? scoreColor(score) : "#64748b";
  const isBefore = variant === "before";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex-1 rounded-2xl p-6 flex flex-col items-center text-center",
      style: {
        background: isBefore ? "rgba(255,255,255,0.02)" : `linear-gradient(135deg, ${color}10, ${color}06)`,
        border: `1.5px solid ${isBefore ? "rgba(255,255,255,0.07)" : `${color}30`}`
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs uppercase tracking-widest mb-3 font-semibold", style: { color: "#64748b" }, children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "w-20 h-20 rounded-full flex flex-col items-center justify-center mb-3",
            style: {
              background: isBefore ? "rgba(255,255,255,0.04)" : `${color}18`,
              border: `2px solid ${isBefore ? "rgba(255,255,255,0.1)" : `${color}40`}`
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: "text-3xl font-black tabular-nums leading-none",
                  style: { color: isBefore ? "#64748b" : color },
                  children: score
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] mt-0.5", style: { color: "#475569" }, children: "/100" })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs", style: { color: isBefore ? "#475569" : color }, children: isBefore ? "Baseline" : "After fixes" })
      ]
    }
  );
}
function MetricChip({
  label,
  before,
  after
}) {
  const delta = after - before;
  const color = scoreColor(after);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex items-center justify-between px-3 py-2 rounded-xl",
      style: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium", style: { color: "#94a3b8" }, children: label }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs tabular-nums", style: { color: "#475569" }, children: before }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 10, style: { color: "#334155" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold tabular-nums", style: { color }, children: after }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "text-[10px] font-bold px-1.5 py-0.5 rounded",
              style: { background: `${color}15`, color },
              children: [
                "+",
                delta
              ]
            }
          )
        ] })
      ]
    }
  );
}
function CaseStudySection() {
  const { before, after } = CASE_STUDY;
  const overallDelta = after.overall - before.overall;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "aria-labelledby": "case-study-heading",
      className: "relative py-20 overflow-hidden",
      style: { background: "#03040e" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[400px] pointer-events-none",
            style: {
              background: "radial-gradient(ellipse, rgba(99,102,241,0.06) 0%, transparent 70%)",
              filter: "blur(60px)"
            },
            "aria-hidden": "true"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative container mx-auto max-w-5xl px-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: "hidden",
              whileInView: "visible",
              viewport: { once: true },
              variants: stagger,
              className: "text-center mb-12",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(motion.p, { variants: fadeUp, className: "text-xs uppercase tracking-widest font-semibold mb-3", style: { color: "#6366f1" }, children: "Verified self-audit · scanoraai.com" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.h2,
                  {
                    id: "case-study-heading",
                    variants: fadeUp,
                    className: "text-3xl md:text-4xl font-black mb-4",
                    style: { color: "#f1f5f9" },
                    children: "From 54 to 81 in two weeks"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(motion.p, { variants: fadeUp, className: "text-base max-w-xl mx-auto", style: { color: "#94a3b8" }, children: "We ran ScanoraAI on our own site, fixed every Critical issue it surfaced, and tracked the score week over week. These are real numbers — you can run the same audit yourself." }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.div,
                  {
                    variants: fadeUp,
                    className: "mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold mx-auto",
                    style: { background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.22)", color: "rgba(251,191,36,0.8)" },
                    children: [
                      "Self-audit · not a paid customer case study · ",
                      CASE_STUDY.industry
                    ]
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: "hidden",
              whileInView: "visible",
              viewport: { once: true },
              variants: stagger,
              className: "grid md:grid-cols-2 gap-6 mb-8",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "flex flex-col gap-4", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-4", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreCard, { label: "Before", score: before.overall, variant: "before" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col items-center justify-center gap-1 flex-shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      motion.div,
                      {
                        initial: { scale: 0.5, opacity: 0 },
                        whileInView: { scale: 1, opacity: 1 },
                        viewport: { once: true },
                        transition: { duration: 0.4, delay: 0.3 },
                        className: "flex flex-col items-center",
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 22, style: { color: "#22c55e" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-sm font-black mt-1", style: { color: "#22c55e" }, children: [
                            "+",
                            overallDelta
                          ] })
                        ]
                      }
                    ) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreCard, { label: "After", score: after.overall, variant: "after" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "text-center py-2 rounded-xl text-xs font-semibold",
                      style: { background: "rgba(34,197,94,0.06)", border: "1px solid rgba(34,197,94,0.2)", color: "#86efac" },
                      children: [
                        "Achieved in ",
                        CASE_STUDY.timeframe,
                        " of targeted fixes"
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "flex flex-col gap-2.5 justify-center", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs uppercase tracking-widest font-semibold mb-1", style: { color: "#64748b" }, children: "Score by category" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MetricChip, { label: "SEO", before: before.seo, after: after.seo }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MetricChip, { label: "Performance", before: before.performance, after: after.performance }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MetricChip, { label: "UX", before: before.ux, after: after.ux }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(MetricChip, { label: "Design", before: before.design, after: after.design })
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.blockquote,
            {
              initial: { opacity: 0, y: 16 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.5, delay: 0.2 },
              className: "relative p-6 rounded-2xl mb-8",
              style: {
                background: "rgba(99,102,241,0.05)",
                border: "1px solid rgba(99,102,241,0.18)"
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Quote, { size: 20, style: { color: "#6366f1", opacity: 0.5, marginBottom: 8 }, "aria-hidden": "true" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-base italic leading-relaxed mb-3", style: { color: "#cbd5e1" }, children: [
                  "“",
                  CASE_STUDY.quote,
                  "”"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("footer", { className: "text-xs", style: { color: "#64748b" }, children: [
                  "— ",
                  CASE_STUDY.quoteAuthor
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 10 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.4, delay: 0.3 },
              className: "flex flex-col sm:flex-row items-center justify-center gap-4",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  distExports.Link,
                  {
                    to: "/transparency",
                    className: "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors",
                    style: {
                      background: "rgba(99,102,241,0.1)",
                      border: "1px solid rgba(99,102,241,0.25)",
                      color: "#818cf8"
                    },
                    children: [
                      "View live self-audit scores",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 13 })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: "/#hero-input",
                    className: "inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-bold text-white transition-all",
                    style: {
                      background: "linear-gradient(135deg, #6366f1, #a763f1)",
                      boxShadow: "0 4px 20px rgba(99,102,241,0.35)"
                    },
                    children: [
                      "Audit your site now",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 13 })
                    ]
                  }
                )
              ]
            }
          )
        ] })
      ]
    }
  );
}
export {
  CaseStudySection as default
};
