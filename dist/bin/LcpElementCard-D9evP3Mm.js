import { c as createLucideIcon, j as jsxRuntimeExports, y as Image, l as TriangleAlert, C as CircleCheck } from "./entry-server-1aLWf6uu.js";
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
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Type = createLucideIcon("Type", [
  ["polyline", { points: "4 7 4 4 20 4 20 7", key: "1nosan" }],
  ["line", { x1: "9", x2: "15", y1: "20", y2: "20", key: "swin9y" }],
  ["line", { x1: "12", x2: "12", y1: "4", y2: "20", key: "1tx1rr" }]
]);
function formatBytes(bytes) {
  if (bytes > 1e6) return `${(bytes / 1e6).toFixed(1)}MB`;
  if (bytes > 1e3) return `${Math.round(bytes / 1e3)}KB`;
  return `${bytes}B`;
}
function LcpElementCard({ lcpElement, lcpSeconds }) {
  const isImage = lcpElement.type === "img" || !!lcpElement.src;
  const issues = [];
  if (lcpElement.isLazyLoaded) issues.push('Has loading="lazy" — LCP images should never be lazy-loaded');
  if (isImage && lcpElement.hasWidthHeight === false) issues.push("Missing width/height attributes — causes layout shift");
  if (lcpElement.sizeBytes && lcpElement.sizeBytes > 2e5) issues.push(`Large file size (${formatBytes(lcpElement.sizeBytes)}) — compress or convert to WebP/AVIF`);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl p-4 space-y-3", style: {
    background: "rgba(99,102,241,0.05)",
    border: "1px solid rgba(99,102,241,0.2)"
  }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
        isImage ? /* @__PURE__ */ jsxRuntimeExports.jsx(Image, { size: 14, style: { color: "#818cf8" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Type, { size: 14, style: { color: "#818cf8" } }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: "#818cf8" }, children: "LCP Element Identified 🟢 VERIFIED" })
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono font-bold", style: { color: "#e2e8f0" }, children: [
        lcpSeconds,
        "s"
      ] })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "rounded-lg p-3 font-mono text-xs overflow-x-auto", style: {
      background: "rgba(0,0,0,0.3)",
      border: "1px solid rgba(255,255,255,0.06)",
      color: "#94a3b8"
    }, children: lcpElement.src ? /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { style: { color: "#818cf8" }, children: [
        "<",
        lcpElement.type
      ] }),
      " ",
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#22c55e" }, children: "src" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#94a3b8" }, children: '="' }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#fbbf24" }, children: lcpElement.src.length > 60 ? "…" + lcpElement.src.slice(-50) : lcpElement.src }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#94a3b8" }, children: '"' }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#818cf8" }, children: ">" })
    ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { style: { color: "#818cf8" }, children: [
        "<",
        lcpElement.type,
        ">"
      ] }),
      lcpElement.text && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { style: { color: "#e2e8f0" }, children: [
        " ",
        lcpElement.text
      ] })
    ] }) }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-2", children: [
      lcpElement.sizeBytes && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] px-2 py-0.5 rounded-full", style: {
        background: lcpElement.sizeBytes > 2e5 ? "rgba(239,68,68,0.1)" : "rgba(34,197,94,0.1)",
        color: lcpElement.sizeBytes > 2e5 ? "#ef4444" : "#22c55e",
        border: `1px solid ${lcpElement.sizeBytes > 2e5 ? "rgba(239,68,68,0.2)" : "rgba(34,197,94,0.2)"}`
      }, children: formatBytes(lcpElement.sizeBytes) }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] px-2 py-0.5 rounded-full", style: {
        background: lcpElement.hasWidthHeight ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)",
        color: lcpElement.hasWidthHeight ? "#22c55e" : "#ef4444",
        border: `1px solid ${lcpElement.hasWidthHeight ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)"}`
      }, children: lcpElement.hasWidthHeight ? "✓ width/height set" : "✗ no width/height" }),
      lcpElement.isLazyLoaded && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] px-2 py-0.5 rounded-full", style: {
        background: "rgba(239,68,68,0.1)",
        color: "#ef4444",
        border: "1px solid rgba(239,68,68,0.2)"
      }, children: "✗ lazy-loaded (bad for LCP)" })
    ] }),
    issues.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: issues.map((issue, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2 text-[11px]", style: { color: "#fbbf24" }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 11, className: "mt-0.5 flex-shrink-0" }),
      issue
    ] }, i)) }),
    issues.length === 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-[11px]", style: { color: "#22c55e" }, children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11 }),
      "LCP element is well-optimized"
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px]", style: { color: "#475569" }, children: "Source: Google PageSpeed Insights — largest-contentful-paint-element audit" })
  ] });
}
export {
  LcpElementCard as default
};
