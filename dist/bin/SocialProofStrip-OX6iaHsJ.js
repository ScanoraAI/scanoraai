import { j as jsxRuntimeExports, m as motion, C as CircleCheck, S as Shield, a as Clock, Z as Zap, G as Globe, b as ChartNoAxesColumn, c as Sparkles } from "./entry-server-CDVmJ33J.js";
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
const PROOF_PILLS = [
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11 }), text: "100% Free", color: "#10b981", border: "rgba(16,185,129,0.28)", bg: "rgba(16,185,129,0.07)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 11 }), text: "No signup required", color: "#10b981", border: "rgba(16,185,129,0.22)", bg: "rgba(16,185,129,0.05)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 11 }), text: "Fast audits", color: "#fbbf24", border: "rgba(251,191,36,0.28)", bg: "rgba(251,191,36,0.06)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11 }), text: "18 verified sources", color: "#67e8f9", border: "rgba(0,229,255,0.28)", bg: "rgba(0,229,255,0.06)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 11 }), text: "Any public URL", color: "#a5b4fc", border: "rgba(99,102,241,0.28)", bg: "rgba(99,102,241,0.07)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ChartNoAxesColumn, { size: 11 }), text: "WCAG · TLS · headers · carbon", color: "#c084fc", border: "rgba(192,132,252,0.28)", bg: "rgba(192,132,252,0.06)" },
  { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 11 }), text: "AI-explained fixes", color: "#f1ee63", border: "rgba(241,238,99,0.28)", bg: "rgba(241,238,99,0.05)" }
];
function SocialProofStrip() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      className: "relative overflow-hidden",
      style: { background: "#020308" },
      "aria-label": "Social proof and trusted technology",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-x-0 top-0 h-px",
            style: { background: "linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.4) 30%, rgba(0,229,255,0.3) 50%, rgba(99,102,241,0.4) 70%, transparent 100%)" }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-6xl px-6 py-8", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { opacity: 0, y: 8 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-30px" },
            transition: { duration: 0.45, delay: 0.1 },
            className: "flex flex-wrap items-center justify-center gap-2",
            children: PROOF_PILLS.map((pill, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.span,
              {
                initial: { opacity: 0, scale: 0.92 },
                whileInView: { opacity: 1, scale: 1 },
                viewport: { once: true },
                transition: { delay: 0.15 + i * 0.05, duration: 0.3 },
                className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold",
                style: { color: pill.color, background: pill.bg, border: `1px solid ${pill.border}` },
                children: [
                  pill.icon,
                  pill.text
                ]
              },
              pill.text
            ))
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-x-0 bottom-0 h-px",
            style: { background: "linear-gradient(90deg, transparent 0%, rgba(99,102,241,0.2) 50%, transparent 100%)" }
          }
        )
      ]
    }
  );
}
export {
  SocialProofStrip as default
};
