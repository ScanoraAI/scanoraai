import { r as reactExports, j as jsxRuntimeExports, I as Info, l as TriangleAlert } from "./entry-server-jtLbnMxx.js";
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
function categoryColor(cat) {
  if (cat === "good") return "#22c55e";
  if (cat === "needs-improvement") return "#eab308";
  if (cat === "poor") return "#ef4444";
  return "#64748b";
}
function categoryLabel(cat) {
  if (cat === "good") return "Good";
  if (cat === "needs-improvement") return "Needs work";
  if (cat === "poor") return "Poor";
  return "—";
}
function FieldLabToggle({ lab, field }) {
  const [mode, setMode] = reactExports.useState("lab");
  const hasField = field == null ? void 0 : field.available;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "flex rounded-lg p-0.5",
          style: { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)" },
          children: ["lab", "field"].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "button",
            {
              onClick: () => setMode(m),
              disabled: m === "field" && !hasField,
              className: "px-3 py-1.5 rounded-md text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed",
              style: mode === m ? {
                background: "rgba(99,102,241,0.2)",
                color: "#818cf8",
                border: "1px solid rgba(99,102,241,0.3)"
              } : { color: "#64748b" },
              title: m === "field" && !hasField ? "No CrUX real-user data available for this URL" : void 0,
              "aria-label": m === "field" && !hasField ? "Field data unavailable — see notice below" : void 0,
              children: m === "lab" ? "🔬 Lab data" : "👥 Field data"
            },
            m
          ))
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#475569" }, children: mode === "lab" ? "Controlled Lighthouse test — what we measured" : "Real Chrome users — last 28 days (CrUX)" })
    ] }),
    !hasField && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 p-3 rounded-lg text-[11px]", style: {
      background: "rgba(99,102,241,0.04)",
      border: "1px solid rgba(99,102,241,0.15)",
      color: "#94a3b8"
    }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12, className: "mt-0.5 flex-shrink-0", style: { color: "#818cf8" } }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#cbd5e1" }, children: "No real-user (CrUX) data available for this URL." }),
        " ",
        "Chrome's User Experience Report only publishes field metrics for pages with enough opted-in Chrome traffic in the last 28 days. New pages, low-traffic pages, and intranet/staging URLs typically aren't covered. Lab data above is still a faithful Lighthouse measurement — it just represents one synthetic test run, not your actual visitors."
      ] })
    ] }),
    (field == null ? void 0 : field.labFieldDivergence) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 p-3 rounded-lg text-[11px]", style: {
      background: "rgba(234,179,8,0.06)",
      border: "1px solid rgba(234,179,8,0.2)",
      color: "#ca8a04"
    }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 12, className: "mt-0.5 flex-shrink-0" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: field.labFieldDivergenceNote })
    ] }),
    mode === "lab" ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2", children: [
      { label: "LCP", value: `${lab.lcpSeconds}s`, note: "Largest Contentful Paint", confidence: "🟢 VERIFIED" },
      { label: "FCP", value: `${lab.fcpSeconds}s`, note: "First Contentful Paint", confidence: "🟢 VERIFIED" },
      { label: "TBT", value: `${lab.tbtMs}ms`, note: "Total Blocking Time", confidence: "🟢 VERIFIED" },
      { label: "CLS", value: lab.clsScore, note: "Cumulative Layout Shift", confidence: "🟢 VERIFIED" }
    ].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg p-3 text-center", style: {
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.07)"
    }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] mb-1", style: { color: "#64748b" }, children: m.label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-lg font-bold font-mono", style: { color: "#e2e8f0" }, children: m.value }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[9px] mt-1", style: { color: "#475569" }, children: m.note }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[9px] mt-1", style: { color: "#22c55e" }, children: m.confidence })
    ] }, m.label)) }) : hasField ? /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-2", children: [
      { label: "LCP", value: (field == null ? void 0 : field.lcpMs) ? `${(field.lcpMs / 1e3).toFixed(1)}s` : "—", cat: field == null ? void 0 : field.lcpCategory },
      { label: "FCP", value: (field == null ? void 0 : field.fcpMs) ? `${(field.fcpMs / 1e3).toFixed(1)}s` : "—", cat: field == null ? void 0 : field.fcpCategory },
      { label: "INP", value: (field == null ? void 0 : field.inpMs) ? `${field.inpMs}ms` : "—", cat: void 0 },
      { label: "CLS", value: (field == null ? void 0 : field.clsScore) != null ? field.clsScore.toFixed(3) : "—", cat: field == null ? void 0 : field.clsCategory }
    ].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg p-3 text-center", style: {
      background: "rgba(255,255,255,0.03)",
      border: `1px solid ${m.cat ? categoryColor(m.cat) + "33" : "rgba(255,255,255,0.07)"}`
    }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] mb-1", style: { color: "#64748b" }, children: m.label }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-lg font-bold font-mono", style: { color: m.cat ? categoryColor(m.cat) : "#e2e8f0" }, children: m.value }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[9px] mt-1 font-semibold", style: { color: categoryColor(m.cat) }, children: categoryLabel(m.cat) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[9px] mt-0.5", style: { color: "#475569" }, children: "p75 real users" })
    ] }, m.label)) }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 p-3 rounded-lg text-[11px]", style: {
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.07)",
      color: "#64748b"
    }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 12 }),
      "Not enough real-world traffic data available. Showing lab data only. Field data requires sufficient Chrome user visits to this URL in the last 28 days."
    ] })
  ] });
}
export {
  FieldLabToggle as default
};
