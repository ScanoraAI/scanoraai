import { j as jsxRuntimeExports, m as motion, E as EVIDENCE_LABELS, v as EvidenceLabel, i as distExports, f as ArrowRight } from "./entry-server-CF24d-Ce.js";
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
const ROWS = [
  {
    label: "measured",
    example: "Largest Contentful Paint = 2.4s",
    source: "Lighthouse run, lab throttling"
  },
  {
    label: "field",
    example: 'CWV "good" rate = 78% over 28 days',
    source: "Chrome UX Report, real users"
  },
  {
    label: "lab",
    example: "Mobile performance score median = 64",
    source: "Lighthouse, 5-run median + variance"
  },
  {
    label: "observed",
    example: "Missing canonical <link> tag",
    source: "In-house HTML parser, deterministic"
  },
  {
    label: "inferred",
    example: "Likely indexability risk",
    source: "Heuristic from observed: missing canonical → de-dup risk"
  },
  {
    label: "ai_explained",
    example: '"Add a canonical to consolidate ranking signals"',
    source: "LLM prose for a finding measured upstream — never the score itself"
  },
  {
    label: "unavailable",
    example: "CrUX origin summary not returned",
    source: "Provider had insufficient traffic — shown explicitly, never silently dropped"
  }
];
const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.4, delay: i * 0.04, ease: "easeOut" }
  })
};
function EvidenceVocabularySection() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "section",
    {
      "aria-labelledby": "evidence-vocab-heading",
      className: "relative px-4 py-20 md:py-28",
      style: {
        background: "linear-gradient(180deg, transparent 0%, rgba(99,102,241,0.025) 50%, transparent 100%)"
      },
      children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mx-auto max-w-5xl", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 16 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-80px" },
            transition: { duration: 0.5, ease: "easeOut" },
            className: "text-center mb-10 md:mb-14",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "span",
                {
                  className: "inline-block text-[11px] font-semibold tracking-wider uppercase mb-3 px-2.5 py-1 rounded-full",
                  style: {
                    background: "rgba(99,102,241,0.10)",
                    color: "#a5b4fc",
                    border: "1px solid rgba(99,102,241,0.25)"
                  },
                  children: "How every number is labeled"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h2",
                {
                  id: "evidence-vocab-heading",
                  className: "text-3xl md:text-4xl font-bold tracking-tight",
                  style: { color: "#f1f5f9" },
                  children: "We tag every finding with how we got it"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "p",
                {
                  className: "mt-4 text-base md:text-lg max-w-2xl mx-auto leading-relaxed",
                  style: { color: "#94a3b8" },
                  children: [
                    `Most audit tools mix lab measurements, parsed HTML, and AI-generated prose into one number and call it a "score." We don't. Every score, every finding, and every source claim in a ScanoraAI report carries one of these seven labels — so you always know whether a number was`,
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#cbd5e1" }, children: "measured" }),
                    ",",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#cbd5e1" }, children: "observed" }),
                    ", or",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#cbd5e1" }, children: "inferred" }),
                    "."
                  ]
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-3", children: ROWS.map((row, i) => {
          const meta = EVIDENCE_LABELS[row.label];
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              custom: i,
              variants: fadeUp,
              initial: "hidden",
              whileInView: "visible",
              viewport: { once: true, margin: "-40px" },
              className: "rounded-xl p-4 md:p-5",
              style: {
                background: "rgba(15,23,42,0.4)",
                border: "1px solid rgba(255,255,255,0.06)"
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-3 mb-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(EvidenceLabel, { label: row.label, size: "sm" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "text-[10px] uppercase tracking-wider font-semibold",
                      style: { color: meta.color, opacity: 0.7 },
                      children: meta.symbol
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[13px] leading-snug font-medium mb-1.5", style: { color: "#e2e8f0" }, children: row.example }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11.5px] leading-relaxed", style: { color: "#94a3b8" }, children: meta.description }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "p",
                  {
                    className: "mt-2 text-[11px] leading-relaxed pt-2 border-t",
                    style: { color: "#94a3b8", borderColor: "rgba(255,255,255,0.05)" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#cbd5e1" }, children: "Source:" }),
                      " ",
                      row.source
                    ]
                  }
                )
              ]
            },
            row.label
          );
        }) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            initial: { opacity: 0, y: 12 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-40px" },
            transition: { duration: 0.5, ease: "easeOut", delay: 0.1 },
            className: "mt-8 md:mt-10 rounded-xl p-5 md:p-6",
            style: {
              background: "rgba(245,158,11,0.04)",
              border: "1px solid rgba(245,158,11,0.18)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[13px] leading-relaxed", style: { color: "#cbd5e1" }, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#fbbf24" }, children: "Why this matters." }),
                " ",
                "Lighthouse scores are ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("em", { children: "diagnostic" }),
                ", not a Google ranking signal — CrUX field data and Core Web Vitals are. Mixing the two in one number without labels is the most common credibility hole in audit reports. We label them separately. axe-core catches automated WCAG 2.1 AA checks only — never claim full accessibility conformance from any automated scanner. The labels make those distinctions visible instead of hiding them."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-4 flex flex-wrap items-center gap-3 text-[13px]", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  distExports.Link,
                  {
                    to: "/self-audit",
                    className: "inline-flex items-center gap-1.5 font-semibold transition-opacity hover:opacity-80",
                    style: { color: "#a5b4fc" },
                    children: [
                      "See the labels on a real report",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { "aria-hidden": "true", style: { color: "#94a3b8" }, children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  distExports.Link,
                  {
                    to: "/methodology",
                    className: "inline-flex items-center gap-1.5 font-medium transition-opacity hover:opacity-80",
                    style: { color: "#94a3b8" },
                    children: [
                      "Full methodology",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                    ]
                  }
                )
              ] })
            ]
          }
        )
      ] })
    }
  );
}
export {
  EvidenceVocabularySection as default
};
