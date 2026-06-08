import { r as reactExports, j as jsxRuntimeExports, m as motion, A as Activity, a as Clock, Z as Zap, S as Shield, d as Star } from "./entry-server-GlXSoThP.js";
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
function formatCount(n) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M+`;
  if (n >= 1e3) return `${Math.floor(n / 1e3)}k+`;
  return String(n);
}
const STATIC_STATS = [
  {
    Icon: Clock,
    value: "30s–5m",
    label: "Typical audit time",
    color: "#00e5ff",
    bg: "rgba(0,229,255,0.07)",
    border: "rgba(0,229,255,0.2)"
  },
  {
    Icon: Zap,
    value: "6+",
    label: "Audit categories",
    color: "#6366F1",
    bg: "rgba(99,102,241,0.08)",
    border: "rgba(99,102,241,0.22)"
  },
  {
    Icon: Shield,
    value: "$0",
    label: "To get started",
    color: "#22c55e",
    bg: "rgba(34,197,94,0.07)",
    border: "rgba(34,197,94,0.2)"
  },
  {
    Icon: Star,
    value: "100%",
    label: "Real Lighthouse data",
    color: "#f59e0b",
    bg: "rgba(245,158,11,0.07)",
    border: "rgba(245,158,11,0.2)"
  }
];
function SocialProofBar() {
  const [liveCount, setLiveCount] = reactExports.useState(null);
  const [loaded, setLoaded] = reactExports.useState(false);
  reactExports.useEffect(() => {
    fetch("/api/stats/audits").then((r) => r.json()).then((d) => {
      if (typeof d.total === "number") setLiveCount(d.total);
    }).catch(() => {
    }).finally(() => setLoaded(true));
  }, []);
  const AUDIT_COUNT_DISPLAY_THRESHOLD = 500;
  const showLiveCount = loaded && liveCount !== null && liveCount >= AUDIT_COUNT_DISPLAY_THRESHOLD;
  const liveStatValue = liveCount !== null ? formatCount(liveCount) : "";
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "section",
    {
      "aria-label": "Key product stats",
      className: "relative py-6 overflow-hidden",
      style: { background: "rgba(3,4,16,0.98)", borderTop: "1px solid rgba(255,255,255,0.05)", borderBottom: "1px solid rgba(255,255,255,0.05)" },
      children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-5xl px-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          initial: { opacity: 0, y: 12 },
          whileInView: { opacity: 1, y: 0 },
          viewport: { once: true },
          transition: { duration: 0.4 },
          className: "flex items-center justify-center gap-3 flex-wrap",
          children: [
            showLiveCount && /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { opacity: 0, scale: 0.92 },
                whileInView: { opacity: 1, scale: 1 },
                viewport: { once: true },
                transition: { duration: 0.35, delay: 0 },
                className: "flex items-center gap-2.5 px-4 py-2.5 rounded-xl",
                style: { background: "rgba(167,99,241,0.08)", border: "1px solid rgba(167,99,241,0.22)" },
                "aria-label": `${liveStatValue} audits run`,
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 14, style: { color: "#a763f1", flexShrink: 0 } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.span,
                    {
                      initial: { opacity: 0, y: -4 },
                      animate: { opacity: 1, y: 0 },
                      transition: { duration: 0.3 },
                      className: "text-sm font-black",
                      style: { color: "#a763f1" },
                      children: liveStatValue
                    },
                    liveStatValue
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium", style: { color: "rgba(148,163,184,0.65)" }, children: "Audits run" })
                ]
              }
            ),
            STATIC_STATS.map((s, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { opacity: 0, scale: 0.92 },
                whileInView: { opacity: 1, scale: 1 },
                viewport: { once: true },
                transition: { duration: 0.35, delay: (i + 1) * 0.07 },
                className: "flex items-center gap-2.5 px-4 py-2.5 rounded-xl",
                style: { background: s.bg, border: `1px solid ${s.border}` },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(s.Icon, { size: 14, style: { color: s.color, flexShrink: 0 } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black", style: { color: s.color }, children: s.value }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium", style: { color: "rgba(148,163,184,0.65)" }, children: s.label })
                ]
              },
              s.label
            ))
          ]
        }
      ) })
    }
  );
}
export {
  SocialProofBar as default
};
