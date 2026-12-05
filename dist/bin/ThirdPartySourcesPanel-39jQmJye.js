import { j as jsxRuntimeExports, C as CircleCheck, d as Clock, E as ExternalLink, a2 as CircleX } from "./entry-server-BxSrFq6L.js";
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
const GRADE_COLORS = {
  "A+": "#22c55e",
  "A": "#22c55e",
  "A-": "#4ade80",
  "B+": "#86efac",
  "B": "#a3e635",
  "B-": "#bef264",
  "C+": "#fbbf24",
  "C": "#f59e0b",
  "C-": "#f97316",
  "D+": "#fb923c",
  "D": "#ef4444",
  "D-": "#dc2626",
  "E": "#dc2626",
  "F": "#b91c1c",
  "PASS": "#22c55e",
  "FAIL": "#ef4444",
  "M": "#9ca3af",
  "T": "#9ca3af"
};
function gradeColor(letter) {
  return GRADE_COLORS[letter] ?? "#6366f1";
}
function formatValue(value) {
  if (value === null) return "N/A";
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
function ThirdPartySourcesPanel({ results }) {
  const available = results.filter((r) => r.available);
  const unavailable = results.filter((r) => !r.available);
  if (results.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mt-8", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 mb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-base font-semibold", style: { color: "#e2e8f0" }, children: "Third-party verified sources" }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "span",
        {
          className: "text-xs px-2 py-0.5 rounded-full font-medium",
          style: { background: "rgba(99,102,241,0.15)", color: "#a5b4fc" },
          children: [
            available.length,
            "/",
            results.length,
            " ran"
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs mb-5", style: { color: "#64748b" }, children: "Each result is independently verifiable — click “Verify” to see the same data in the provider's own interface." }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3", children: [
      available.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx(ProviderCard, { result: r }, r.providerId)),
      unavailable.map((r) => /* @__PURE__ */ jsxRuntimeExports.jsx(UnavailableCard, { result: r }, r.providerId))
    ] })
  ] });
}
function ProviderCard({ result }) {
  var _a;
  const topFacts = result.facts.slice(0, 3);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-xl border p-4 flex flex-col gap-3",
      style: {
        borderColor: "rgba(255,255,255,0.08)",
        background: "rgba(255,255,255,0.03)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { className: "shrink-0 w-3.5 h-3.5", style: { color: "#22c55e" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium truncate", style: { color: "#e2e8f0" }, children: result.providerName })
          ] }),
          result.grade && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "shrink-0 text-sm font-bold px-2 py-0.5 rounded",
              style: {
                color: gradeColor(result.grade.letter),
                background: `${gradeColor(result.grade.letter)}18`
              },
              children: result.grade.letter
            }
          )
        ] }),
        ((_a = result.grade) == null ? void 0 : _a.summary) && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] leading-relaxed", style: { color: "#94a3b8" }, children: result.grade.summary }),
        topFacts.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: topFacts.map((fact, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px]", style: { color: "#64748b" }, children: fact.label }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-medium", style: { color: "#cbd5e1" }, children: formatValue(fact.value) })
        ] }, i)) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between gap-2 mt-auto pt-2 border-t", style: { borderColor: "rgba(255,255,255,0.06)" }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { className: "w-3 h-3", style: { color: "#475569" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#475569" }, children: result.durationMs < 1e3 ? `${result.durationMs}ms` : `${(result.durationMs / 1e3).toFixed(1)}s` })
          ] }),
          result.source.citationUrl && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "a",
            {
              href: result.source.citationUrl,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "flex items-center gap-1 text-[10px] hover:opacity-80 transition-opacity",
              style: { color: "#6366f1" },
              children: [
                "Verify",
                /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "w-2.5 h-2.5" })
              ]
            }
          )
        ] })
      ]
    }
  );
}
function getRemediationHint(providerId, errorMessage) {
  if (!errorMessage) return null;
  if (providerId === "safe-browsing" && /HTTP 403/i.test(errorMessage)) {
    return {
      label: "Enable Safe Browsing API",
      href: "https://console.cloud.google.com/apis/library/safebrowsing.googleapis.com",
      helpText: "Free, 10k queries/day. Enable on the same project as your PageSpeed key."
    };
  }
  return null;
}
function UnavailableCard({ result }) {
  const reasonText = {
    "no-data": "Ran, but had no data to report for this site.",
    "timeout": "Upstream took too long — provider timed out.",
    "error": "Upstream returned an error or was unreachable."
  };
  const message = result.failureReason ? reasonText[result.failureReason] : "Unavailable this run — result not cached or upstream rate-limited.";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-xl border p-4 flex flex-col gap-2 opacity-50",
      style: {
        borderColor: "rgba(255,255,255,0.05)",
        background: "rgba(255,255,255,0.01)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleX, { className: "shrink-0 w-3.5 h-3.5", style: { color: "#475569" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium", style: { color: "#64748b" }, children: result.providerName })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px]", style: { color: "#475569" }, children: message }),
        result.failureReason !== "no-data" && result.error && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-mono", style: { color: "#64748b" }, children: result.error.length > 120 ? result.error.slice(0, 120) + "…" : result.error }),
        (() => {
          const hint = getRemediationHint(result.providerId, result.error);
          if (!hint) return null;
          return /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "a",
            {
              href: hint.href,
              target: "_blank",
              rel: "noopener noreferrer",
              className: "mt-1 inline-flex items-center gap-1 text-[10px] font-medium rounded px-2 py-1 transition-colors hover:opacity-100",
              style: {
                color: "#a5b4fc",
                background: "rgba(99,102,241,0.10)",
                border: "1px solid rgba(99,102,241,0.25)",
                opacity: 1,
                // override parent opacity-50
                alignSelf: "flex-start"
              },
              title: hint.helpText,
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { className: "w-3 h-3" }),
                hint.label
              ]
            }
          );
        })(),
        result.source.licenseNote && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px]", style: { color: "#334155" }, children: result.source.licenseNote })
      ]
    }
  );
}
export {
  ThirdPartySourcesPanel as default
};
