import { r as reactExports, j as jsxRuntimeExports, Y as EyeOff, h as ChevronUp, g as ChevronDown, A as AnimatePresence, m as motion } from "./entry-server-CXQaps9y.js";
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
function WhatWeCannotCheck() {
  const [open, setOpen] = reactExports.useState(false);
  const items = [
    { label: "Server-side caching configuration", note: "Requires server access" },
    { label: "Database query performance", note: "Requires backend access" },
    { label: "CDN cache hit rates and traffic volume", note: "Requires CDN account access (we detect CDN presence, not usage stats)" },
    { label: "Your actual keyword rankings", note: "Connect Google Search Console to unlock this" },
    { label: "Backlink profile quality", note: "Requires third-party SEO tool" },
    { label: "Historical ranking trajectory", note: "Requires Search Console or Analytics" },
    { label: "Conversion rate by page", note: "Requires Google Analytics or similar" },
    { label: "Real user session recordings", note: "Requires Hotjar, FullStory, or similar" },
    { label: "A/B test results", note: "Requires experimentation platform" }
  ];
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl overflow-hidden", style: {
    background: "rgba(255,255,255,0.02)",
    border: "1px solid rgba(255,255,255,0.07)"
  }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        onClick: () => setOpen((o) => !o),
        className: "w-full flex items-center justify-between px-4 py-3 text-left",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(EyeOff, { size: 14, style: { color: "#64748b" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: "#94a3b8" }, children: "Beyond our visibility" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[10px] px-2 py-0.5 rounded-full", style: {
              background: "rgba(100,116,139,0.1)",
              color: "#64748b",
              border: "1px solid rgba(100,116,139,0.2)"
            }, children: [
              items.length,
              " factors we cannot check"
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
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 space-y-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] leading-relaxed", style: { color: "#64748b" }, children: "These factors affect your rankings but require server or account access we don't have. We do not guess at these." }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: items.map((item, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between py-1.5", style: {
            borderBottom: i < items.length - 1 ? "1px solid rgba(255,255,255,0.04)" : "none"
          }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#334155" }, children: "□" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px]", style: { color: "#64748b" }, children: item.label })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#334155" }, children: item.note })
          ] }, i)) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] p-3 rounded-lg leading-relaxed", style: {
            background: "rgba(99,102,241,0.05)",
            border: "1px solid rgba(99,102,241,0.15)",
            color: "#64748b"
          }, children: [
            "Connecting ",
            /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#818cf8" }, children: "Google Search Console" }),
            " gives us real traffic data to prioritize fixes by actual impact — not estimates."
          ] })
        ] })
      }
    ) })
  ] });
}
export {
  WhatWeCannotCheck as default
};
