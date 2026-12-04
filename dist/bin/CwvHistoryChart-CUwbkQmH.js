import { r as reactExports, a0 as useInView, j as jsxRuntimeExports, m as motion } from "./entry-server-B0AX2XVa.js";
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
const METRICS = [
  {
    key: "lcpMs",
    label: "LCP",
    unit: "s",
    color: "#6366f1",
    // Good < 2500ms, Needs Improvement < 4000ms, Poor ≥ 4000ms
    goodThreshold: 2500,
    poorThreshold: 4e3,
    format: (v) => `${(v / 1e3).toFixed(2)}s`
  },
  {
    key: "fcpMs",
    label: "FCP",
    unit: "s",
    color: "#10b981",
    goodThreshold: 1800,
    poorThreshold: 3e3,
    format: (v) => `${(v / 1e3).toFixed(2)}s`
  },
  {
    key: "inpMs",
    label: "INP",
    unit: "ms",
    color: "#f59e0b",
    goodThreshold: 200,
    poorThreshold: 500,
    format: (v) => `${Math.round(v)}ms`
  }
];
const CLS_METRIC = {
  key: "clsScore",
  label: "CLS",
  unit: "",
  color: "#ec4899",
  goodThreshold: 0.1,
  poorThreshold: 0.25,
  format: (v) => v.toFixed(3)
};
function shortDate(iso) {
  const d = new Date(iso);
  return `${d.getMonth() + 1}/${d.getDate()}`;
}
function statusColor(value, good, poor) {
  if (value <= good) return "#10b981";
  if (value <= poor) return "#f59e0b";
  return "#ef4444";
}
function MetricLine({
  points,
  metric,
  dates
}) {
  const valid = points.filter((v) => v != null);
  if (valid.length < 2) return null;
  const W = 260;
  const H = 60;
  const PAD = { t: 8, b: 20, l: 4, r: 4 };
  const innerW = W - PAD.l - PAD.r;
  const innerH = H - PAD.t - PAD.b;
  const minV = Math.min(...valid) * 0.9;
  const maxV = Math.max(...valid) * 1.1 || 1;
  const range = maxV - minV || 1;
  const coords = points.map(
    (v, i) => {
      if (v == null) return null;
      const validIdx = points.slice(0, i + 1).filter((p) => p != null).length - 1;
      const totalValid = valid.length;
      const x = PAD.l + validIdx / Math.max(totalValid - 1, 1) * innerW;
      const y = PAD.t + innerH - (v - minV) / range * innerH;
      return { x, y, v, date: dates[i] ?? "" };
    }
  );
  const nonNull = coords.filter((c) => c !== null);
  const pathD = nonNull.map((c, i) => `${i === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`).join(" ");
  const latest = nonNull[nonNull.length - 1];
  const latestColor = latest ? statusColor(latest.v, metric.goodThreshold, metric.poorThreshold) : metric.color;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-1", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: metric.color }, children: metric.label }),
      latest && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono font-bold", style: { color: latestColor }, children: metric.format(latest.v) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "svg",
      {
        viewBox: `0 0 ${W} ${H}`,
        width: "100%",
        height: H,
        "aria-label": `${metric.label} trend`,
        role: "img",
        children: [
          (() => {
            const gy = PAD.t + innerH - (metric.goodThreshold - minV) / range * innerH;
            if (gy >= PAD.t && gy <= PAD.t + innerH) {
              return /* @__PURE__ */ jsxRuntimeExports.jsx(
                "line",
                {
                  x1: PAD.l,
                  y1: gy,
                  x2: W - PAD.r,
                  y2: gy,
                  stroke: "#10b981",
                  strokeWidth: "0.5",
                  strokeDasharray: "3,3",
                  opacity: "0.4"
                }
              );
            }
            return null;
          })(),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "path",
            {
              d: pathD,
              fill: "none",
              stroke: metric.color,
              strokeWidth: "1.5",
              strokeLinecap: "round",
              strokeLinejoin: "round"
            }
          ),
          nonNull.map((c, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "circle",
            {
              cx: c.x,
              cy: c.y,
              r: i === nonNull.length - 1 ? 3.5 : 2.5,
              fill: i === nonNull.length - 1 ? latestColor : metric.color,
              opacity: i === nonNull.length - 1 ? 1 : 0.6
            },
            i
          )),
          nonNull.map((c, i) => (i === 0 || i === nonNull.length - 1) && /* @__PURE__ */ jsxRuntimeExports.jsx(
            "text",
            {
              x: c.x,
              y: H - 4,
              textAnchor: i === 0 ? "start" : "end",
              fontSize: "8",
              fill: "rgba(148,163,184,0.7)",
              children: shortDate(c.date)
            },
            `lbl-${i}`
          ))
        ]
      }
    )
  ] });
}
function CwvHistoryChart({ cwvHistory, current }) {
  const ref = reactExports.useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const allPoints = [
    ...cwvHistory,
    ...current ? [current] : []
  ].slice(-8);
  if (allPoints.length < 2) return null;
  const dates = allPoints.map((p) => p.scannedAt);
  const lcpPts = allPoints.map((p) => p.lcpMs ?? null);
  const fcpPts = allPoints.map((p) => p.fcpMs ?? null);
  const inpPts = allPoints.map((p) => p.inpMs ?? null);
  const clsPts = allPoints.map((p) => p.clsScore ?? null);
  const hasData = [lcpPts, fcpPts, inpPts, clsPts].some(
    (arr) => arr.filter((v) => v != null).length >= 2
  );
  if (!hasData) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      ref,
      initial: { opacity: 0, y: 16 },
      animate: inView ? { opacity: 1, y: 0 } : {},
      transition: { duration: 0.4, ease: "easeOut" },
      className: "rounded-2xl border p-5",
      style: {
        borderColor: "rgba(99,102,241,0.15)",
        background: "rgba(255,255,255,0.01)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-foreground", children: "Core Web Vitals Trend" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
              allPoints.length,
              " audits · dashed line = Good threshold"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "text-xs px-2 py-0.5 rounded-full font-medium",
              style: {
                background: "rgba(99,102,241,0.1)",
                border: "1px solid rgba(99,102,241,0.2)",
                color: "#6366f1"
              },
              children: "CWV History"
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(MetricLine, { points: lcpPts, metric: METRICS[0], dates }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(MetricLine, { points: fcpPts, metric: METRICS[1], dates }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(MetricLine, { points: inpPts, metric: METRICS[2], dates }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(MetricLine, { points: clsPts, metric: CLS_METRIC, dates })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-wrap gap-3 mt-4 pt-3 border-t", style: { borderColor: "rgba(99,102,241,0.1)" }, children: [
          [...METRICS, CLS_METRIC].map((m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-3 h-0.5 rounded-full", style: { background: m.color } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: m.label })
          ] }, m.key)),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 ml-auto", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-3 h-0.5 rounded-full", style: { background: "#10b981", opacity: 0.5 } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "Good threshold" })
          ] })
        ] })
      ]
    }
  );
}
export {
  CwvHistoryChart as default
};
