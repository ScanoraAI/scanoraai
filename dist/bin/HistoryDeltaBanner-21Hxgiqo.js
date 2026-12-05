import { j as jsxRuntimeExports, _ as Minus, T as TrendingUp, $ as TrendingDown } from "./entry-server-CyxWcIf8.js";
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
function timeAgo(isoDate) {
  const diff = Date.now() - new Date(isoDate).getTime();
  const days = Math.floor(diff / 864e5);
  const hours = Math.floor(diff / 36e5);
  const minutes = Math.floor(diff / 6e4);
  if (days > 0) return `${days} day${days > 1 ? "s" : ""} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? "s" : ""} ago`;
  return `${minutes} minute${minutes > 1 ? "s" : ""} ago`;
}
function HistoryDeltaBanner({ history, currentScore }) {
  const { delta, improved, previousScore, previousScannedAt, auditCount, allScores } = history;
  const unchanged = delta === 0;
  const color = unchanged ? "#64748b" : improved ? "#22c55e" : "#ef4444";
  const bg = unchanged ? "rgba(100,116,139,0.08)" : improved ? "rgba(34,197,94,0.08)" : "rgba(239,68,68,0.08)";
  const border = unchanged ? "rgba(100,116,139,0.2)" : improved ? "rgba(34,197,94,0.2)" : "rgba(239,68,68,0.2)";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl p-3 flex items-center justify-between gap-4", style: { background: bg, border: `1px solid ${border}` }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0", style: { background: `${color}18` }, children: unchanged ? /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { size: 14, style: { color } }) : improved ? /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 14, style: { color } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingDown, { size: 14, style: { color } }) }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-xs font-semibold", style: { color }, children: [
          "Previously audited ",
          timeAgo(previousScannedAt)
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-[11px]", style: { color: "#64748b" }, children: [
          "Score changed: ",
          previousScore,
          " → ",
          currentScore,
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-bold", style: { color }, children: [
            "(",
            delta > 0 ? "+" : "",
            delta,
            ")"
          ] }),
          " · ",
          auditCount,
          " total audit",
          auditCount > 1 ? "s" : ""
        ] })
      ] })
    ] }),
    allScores.length >= 2 && /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-end gap-0.5 h-6 flex-shrink-0", children: [...allScores, { score: currentScore, scannedAt: (/* @__PURE__ */ new Date()).toISOString() }].slice(-8).map((s, i, arr) => {
      const max = Math.max(...arr.map((x) => x.score));
      const min = Math.min(...arr.map((x) => x.score));
      const range = max - min || 1;
      const height = Math.max(2, Math.round((s.score - min) / range * 20));
      const isLast = i === arr.length - 1;
      return /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "w-1 rounded-sm",
          style: {
            height: `${height}px`,
            background: isLast ? color : `${color}55`
          }
        },
        i
      );
    }) })
  ] });
}
export {
  HistoryDeltaBanner as default
};
