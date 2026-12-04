import { r as reactExports, j as jsxRuntimeExports, l as TriangleAlert, C as CircleCheck, h as ChevronUp, g as ChevronDown, A as AnimatePresence, m as motion, E as ExternalLink } from "./entry-server-B0AX2XVa.js";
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
import "node:os";
import "better-auth";
import "better-auth/adapters/drizzle";
import "http";
import "https";
import "assert";
import "http2";
import "child_process";
import "module";
import "node:tls";
import "node:dns/promises";
import "async_hooks";
import "better-auth/react";
function ScoreStabilityPanel({ stability, auditedUrl }) {
  const [open, setOpen] = reactExports.useState(false);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-xl overflow-hidden",
      style: {
        background: "rgba(255,255,255,0.03)",
        border: `1px solid ${stability.highVariance ? "rgba(234,179,8,0.3)" : "rgba(255,255,255,0.08)"}`
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setOpen((o) => !o),
            className: "w-full flex items-center justify-between px-4 py-3 text-left",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                stability.highVariance ? /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 14, style: { color: "#eab308" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 14, style: { color: "#22c55e" } }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-semibold", style: { color: "#94a3b8" }, children: [
                  "Score stability — ",
                  stability.runCount,
                  " Lighthouse runs"
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "text-xs font-bold px-2 py-0.5 rounded-full",
                    style: {
                      background: stability.highVariance ? "rgba(234,179,8,0.15)" : "rgba(34,197,94,0.12)",
                      color: stability.highVariance ? "#eab308" : "#22c55e",
                      border: `1px solid ${stability.highVariance ? "rgba(234,179,8,0.3)" : "rgba(34,197,94,0.25)"}`
                    },
                    children: stability.highVariance ? `⚠ High variance (±${stability.variance} pts)` : `Stable (±${stability.variance} pts)`
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs", style: { color: "#64748b" }, children: [
                  "Range: ",
                  stability.min,
                  "–",
                  stability.max
                ] }),
                open ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, style: { color: "#64748b" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, style: { color: "#64748b" } })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { height: 0, opacity: 0 },
            animate: { height: "auto", opacity: 1 },
            exit: { height: 0, opacity: 0 },
            transition: { duration: 0.2 },
            className: "overflow-hidden",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 space-y-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: stability.allScores.map((score, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[10px] w-12 text-right", style: { color: "#64748b" }, children: [
                  "Run ",
                  i + 1
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-1.5 rounded-full", style: { background: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "h-full rounded-full transition-all",
                    style: {
                      width: `${score}%`,
                      background: score === stability.median ? "linear-gradient(90deg, #6366F1, #a763f1)" : "rgba(99,102,241,0.4)"
                    }
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "text-[10px] w-8 font-mono",
                    style: { color: score === stability.median ? "#818cf8" : "#64748b" },
                    children: [
                      score,
                      score === stability.median && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-0.5 text-[8px]", children: "med" })
                    ]
                  }
                )
              ] }, i)) }),
              stability.highVariance && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] leading-relaxed p-3 rounded-lg", style: {
                background: "rgba(234,179,8,0.06)",
                border: "1px solid rgba(234,179,8,0.2)",
                color: "#ca8a04"
              }, children: [
                "⚠ High variance detected (±",
                stability.variance,
                " pts). Your score fluctuates significantly across runs. This often means render-blocking third-party scripts or inconsistent server response times. We show the ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: "median" }),
                " score (",
                stability.median,
                ") as your primary score."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px]", style: { color: "#475569" }, children: [
                "Scores shown are medians across ",
                stability.runCount,
                " independent PageSpeed Insights runs. Source: Google PageSpeed Insights API."
              ] }),
              auditedUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "a",
                {
                  href: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(auditedUrl)}`,
                  target: "_blank",
                  rel: "noopener noreferrer",
                  className: "inline-flex items-center gap-1.5 text-[10px] font-semibold px-3 py-1.5 rounded-lg",
                  style: {
                    background: "rgba(16,185,129,0.07)",
                    border: "1px solid rgba(16,185,129,0.2)",
                    color: "#10b981",
                    textDecoration: "none"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 10 }),
                    "Verify on pagespeed.web.dev ↗"
                  ]
                }
              )
            ] })
          }
        ) })
      ]
    }
  );
}
export {
  ScoreStabilityPanel as default
};
