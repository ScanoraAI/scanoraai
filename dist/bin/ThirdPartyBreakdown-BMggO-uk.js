import { r as reactExports, j as jsxRuntimeExports, G as Globe, h as ChevronUp, g as ChevronDown, A as AnimatePresence, m as motion } from "./entry-server-CZbOOE3o.js";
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
function formatBytes(bytes) {
  if (bytes > 1e6) return `${(bytes / 1e6).toFixed(1)}MB`;
  if (bytes > 1e3) return `${Math.round(bytes / 1e3)}KB`;
  return `${bytes}B`;
}
function severityColor(blockingMs) {
  if (blockingMs > 500) return "#ef4444";
  if (blockingMs > 150) return "#eab308";
  return "#22c55e";
}
function ThirdPartyBreakdown({ thirdParties }) {
  const [open, setOpen] = reactExports.useState(false);
  const sorted = [...thirdParties].sort((a, b) => b.blockingMs - a.blockingMs);
  const totalBlockingMs = sorted.reduce((sum, t) => sum + t.blockingMs, 0);
  const heaviest = sorted[0];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl overflow-hidden", style: {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)"
  }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        onClick: () => setOpen((o) => !o),
        className: "w-full flex items-center justify-between px-4 py-3 text-left",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 14, style: { color: "#818cf8" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-semibold", style: { color: "#94a3b8" }, children: [
              "Third-party scripts — ",
              sorted.length,
              " domains"
            ] }),
            totalBlockingMs > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[10px] px-2 py-0.5 rounded-full font-semibold", style: {
              background: `${severityColor(totalBlockingMs)}18`,
              color: severityColor(totalBlockingMs),
              border: `1px solid ${severityColor(totalBlockingMs)}33`
            }, children: [
              "~",
              totalBlockingMs,
              "ms total blocking"
            ] })
          ] }),
          open ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, style: { color: "#64748b" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, style: { color: "#64748b" } })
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
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 space-y-2", children: [
          heaviest && heaviest.blockingMs > 100 && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] p-2 rounded-lg", style: {
            background: "rgba(234,179,8,0.06)",
            border: "1px solid rgba(234,179,8,0.15)",
            color: "#ca8a04"
          }, children: [
            "Your heaviest third-party is ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { children: heaviest.domain }),
            " adding ~",
            heaviest.blockingMs,
            "ms to Time to Interactive. Consider loading it with ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-xs", children: "defer" }),
            " or ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "text-xs", children: "async" }),
            "."
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "overflow-x-auto", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("table", { className: "w-full text-[11px]", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("thead", { children: /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { style: { color: "#475569" }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "text-left pb-2 font-medium", children: "Domain" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "text-right pb-2 font-medium", children: "Requests" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "text-right pb-2 font-medium", children: "Size" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("th", { className: "text-right pb-2 font-medium", children: "Blocking" })
            ] }) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("tbody", { children: sorted.map((t, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("tr", { style: { borderTop: "1px solid rgba(255,255,255,0.04)" }, children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-1.5 pr-3", style: { color: "#94a3b8" }, children: t.domain }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-1.5 text-right", style: { color: "#64748b" }, children: t.requestCount }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-1.5 text-right", style: { color: "#64748b" }, children: formatBytes(t.transferBytes) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("td", { className: "py-1.5 text-right font-semibold", style: { color: severityColor(t.blockingMs) }, children: t.blockingMs > 0 ? `${t.blockingMs}ms` : "—" })
            ] }, i)) })
          ] }) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px]", style: { color: "#475569" }, children: "🟢 VERIFIED — Source: Google PageSpeed Insights third-party-summary audit" })
        ] })
      }
    ) })
  ] });
}
export {
  ThirdPartyBreakdown as default
};
