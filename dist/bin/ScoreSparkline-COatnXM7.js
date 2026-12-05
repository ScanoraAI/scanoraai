import { r as reactExports, a0 as useInView, j as jsxRuntimeExports, T as TrendingUp, $ as TrendingDown, _ as Minus, m as motion } from "./entry-server-DoGHNkb2.js";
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
function scoreColor(s) {
  if (s >= 80) return "#10b981";
  if (s >= 60) return "#f59e0b";
  return "#ef4444";
}
function ScoreSparkline({ history, currentScore }) {
  const ref = reactExports.useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const raw = [...history.allScores ?? []].sort(
    (a, b) => new Date(a.scannedAt).getTime() - new Date(b.scannedAt).getTime()
  );
  const currentTs = history.previousScannedAt ? new Date(Date.now()).toISOString() : (/* @__PURE__ */ new Date()).toISOString();
  const points = [
    ...raw,
    { score: currentScore, scannedAt: currentTs }
  ].slice(-10);
  if (points.length < 2) return null;
  const W = 280;
  const H = 72;
  const PAD = 8;
  const innerW = W - PAD * 2;
  const innerH = H - PAD * 2;
  const scores = points.map((p) => p.score);
  const minS = Math.max(0, Math.min(...scores) - 5);
  const maxS = Math.min(100, Math.max(...scores) + 5);
  const range = maxS - minS || 1;
  const toX = (i) => PAD + i / (points.length - 1) * innerW;
  const toY = (s) => PAD + innerH - (s - minS) / range * innerH;
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"} ${toX(i).toFixed(1)} ${toY(p.score).toFixed(1)}`).join(" ");
  const areaD = pathD + ` L ${toX(points.length - 1).toFixed(1)} ${(PAD + innerH).toFixed(1)} L ${PAD.toFixed(1)} ${(PAD + innerH).toFixed(1)} Z`;
  const delta = history.delta;
  const TrendIcon = delta > 0 ? TrendingUp : delta < 0 ? TrendingDown : Minus;
  const trendColor = delta > 0 ? "#10b981" : delta < 0 ? "#ef4444" : "#94a3b8";
  const currentColor = scoreColor(currentScore);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-2xl border p-5",
      style: {
        borderColor: "rgba(99,102,241,0.15)",
        background: "rgba(255,255,255,0.01)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-foreground", children: "Score History" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
              points.length,
              " audits · last ",
              history.auditCount,
              " recorded"
            ] })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold",
                style: {
                  background: `${trendColor}12`,
                  border: `1px solid ${trendColor}30`,
                  color: trendColor
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(TrendIcon, { size: 11 }),
                  delta > 0 ? "+" : "",
                  delta,
                  " pts"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "text-2xl font-black font-mono",
                style: { color: currentColor },
                children: currentScore
              }
            )
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "svg",
          {
            ref,
            viewBox: `0 0 ${W} ${H}`,
            width: "100%",
            height: H,
            "aria-label": `Score trend: ${scores.join(", ")}`,
            role: "img",
            style: { overflow: "visible" },
            children: [
              [25, 50, 75].map((g) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                "line",
                {
                  x1: PAD,
                  y1: toY(g),
                  x2: W - PAD,
                  y2: toY(g),
                  stroke: "rgba(255,255,255,0.04)",
                  strokeWidth: 1
                },
                g
              )),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("defs", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("linearGradient", { id: "sparkGrad", x1: "0", y1: "0", x2: "0", y2: "1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "0%", stopColor: "#6366F1", stopOpacity: 0.18 }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("stop", { offset: "100%", stopColor: "#6366F1", stopOpacity: 0 })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("clipPath", { id: "sparkClip", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  motion.rect,
                  {
                    x: 0,
                    y: 0,
                    width: inView ? W : 0,
                    height: H,
                    initial: { width: 0 },
                    animate: { width: inView ? W : 0 },
                    transition: { duration: 1.2, ease: "easeOut" }
                  }
                ) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: areaD, fill: "url(#sparkGrad)", clipPath: "url(#sparkClip)" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.path,
                {
                  d: pathD,
                  fill: "none",
                  stroke: "#6366F1",
                  strokeWidth: 2,
                  strokeLinecap: "round",
                  strokeLinejoin: "round",
                  initial: { pathLength: 0, opacity: 0 },
                  animate: { pathLength: inView ? 1 : 0, opacity: inView ? 1 : 0 },
                  transition: { duration: 1.2, ease: "easeOut" }
                }
              ),
              points.map((p, i) => {
                const isLast = i === points.length - 1;
                const cx = toX(i);
                const cy = toY(p.score);
                const dotColor = scoreColor(p.score);
                return /* @__PURE__ */ jsxRuntimeExports.jsxs("g", { children: [
                  isLast ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      motion.circle,
                      {
                        cx,
                        cy,
                        r: 8,
                        fill: "none",
                        stroke: dotColor,
                        strokeWidth: 1.5,
                        initial: { opacity: 0.6, scale: 0.8 },
                        animate: { opacity: [0.6, 0, 0.6], scale: [0.8, 1.6, 0.8] },
                        transition: { duration: 2, repeat: Infinity, ease: "easeInOut" },
                        style: { transformOrigin: `${cx}px ${cy}px` }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx, cy, r: 4, fill: dotColor })
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.circle,
                    {
                      cx,
                      cy,
                      r: 3,
                      fill: dotColor,
                      initial: { opacity: 0, scale: 0 },
                      animate: { opacity: inView ? 1 : 0, scale: inView ? 1 : 0 },
                      transition: { duration: 0.3, delay: 0.8 + i * 0.06 },
                      style: { transformOrigin: `${cx}px ${cy}px` }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.text,
                    {
                      x: cx,
                      y: cy - 8,
                      textAnchor: "middle",
                      fontSize: 9,
                      fill: isLast ? dotColor : "rgba(148,163,184,0.6)",
                      fontFamily: "monospace",
                      fontWeight: isLast ? 700 : 400,
                      initial: { opacity: 0 },
                      animate: { opacity: inView ? 1 : 0 },
                      transition: { duration: 0.3, delay: 1 + i * 0.06 },
                      children: p.score
                    }
                  )
                ] }, i);
              })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-between mt-1 px-2", children: [points[0], points[points.length - 1]].filter((p) => p != null).map((p, i) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-mono", style: { color: "rgba(148,163,184,0.4)" }, children: new Date(p.scannedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) }, i)) })
      ]
    }
  );
}
export {
  ScoreSparkline as default
};
