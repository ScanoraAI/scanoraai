import { r as reactExports, a0 as useInView, j as jsxRuntimeExports, m as motion } from "./entry-server-DtwIEntC.js";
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
function fmtBytes(b) {
  if (b >= 1048576) return `${(b / 1048576).toFixed(1)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${b} B`;
}
function arcPath(cx, cy, r, innerR, startAngle, endAngle) {
  const toRad = (deg) => (deg - 90) * (Math.PI / 180);
  const s = toRad(startAngle);
  const e = toRad(endAngle);
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const ix1 = cx + innerR * Math.cos(e);
  const iy1 = cy + innerR * Math.sin(e);
  const ix2 = cx + innerR * Math.cos(s);
  const iy2 = cy + innerR * Math.sin(s);
  const large = endAngle - startAngle > 180 ? 1 : 0;
  return [
    `M ${x1} ${y1}`,
    `A ${r} ${r} 0 ${large} 1 ${x2} ${y2}`,
    `L ${ix1} ${iy1}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${ix2} ${iy2}`,
    "Z"
  ].join(" ");
}
function PageWeightDonut({ siteFacts, metrics }) {
  var _a, _b, _c, _d, _e;
  const ref = reactExports.useRef(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const [hovered, setHovered] = reactExports.useState(null);
  const htmlBytes = siteFacts.htmlBytes ?? 0;
  const cssBytes = (((_a = siteFacts.externalResources) == null ? void 0 : _a.stylesheets) ?? 0) * 3e4;
  const jsBytes = (((_b = siteFacts.externalResources) == null ? void 0 : _b.scripts) ?? 0) * 6e4;
  const imgCount = siteFacts.imageFormats ? Object.values(siteFacts.imageFormats).reduce((a, b) => a + b, 0) : 0;
  const imgBytes = imgCount * 8e4;
  const inlineBytes = ((_c = siteFacts.inlineScripts) == null ? void 0 : _c.bytes) ?? 0;
  const segments = [
    { label: "HTML", bytes: htmlBytes, color: "#6366F1" },
    { label: "CSS", bytes: cssBytes, color: "#a763f1" },
    { label: "JavaScript", bytes: jsBytes + inlineBytes, color: "#f59e0b" },
    { label: "Images", bytes: imgBytes, color: "#10b981" }
  ].filter((s) => s.bytes > 0);
  const total = segments.reduce((a, s) => a + s.bytes, 0);
  if (total === 0) return null;
  const _parsedPageSize = metrics.pageSize ? parseFloat(metrics.pageSize) * (metrics.pageSize.includes("MB") ? 1048576 : 1024) : NaN;
  const realPageSize = Number.isFinite(_parsedPageSize) ? _parsedPageSize : null;
  const SIZE = 160;
  const cx = SIZE / 2;
  const cy = SIZE / 2;
  const R = 62;
  const IR = 40;
  let cursor = 0;
  const arcs = segments.map((seg) => {
    const pct = seg.bytes / total;
    const start = cursor;
    const end = cursor + pct * 360;
    cursor = end;
    return { ...seg, start, end, pct };
  });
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
            /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold text-foreground", children: "Page Weight Breakdown" }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
              realPageSize ? `Actual: ${fmtBytes(realPageSize)} · ` : "",
              "Estimated composition"
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] mt-0.5", style: { color: "rgba(148,163,184,0.5)" }, children: "Estimates may differ for CDN-served sites" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-right", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-lg font-bold font-mono text-foreground", children: fmtBytes(total) }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "estimated total" })
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-shrink-0 relative", style: { width: SIZE, height: SIZE }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "svg",
            {
              ref,
              viewBox: `0 0 ${SIZE} ${SIZE}`,
              width: SIZE,
              height: SIZE,
              "aria-label": `Page weight composition: estimated total ${fmtBytes(total)}${realPageSize ? `, actual ${fmtBytes(realPageSize)}` : ""}`,
              role: "img",
              children: [
                arcs.map((arc, i) => {
                  const isHovered = hovered === arc.label;
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.path,
                    {
                      d: arcPath(cx, cy, isHovered ? R + 4 : R, IR, arc.start, arc.end),
                      fill: arc.color,
                      opacity: hovered && !isHovered ? 0.35 : 1,
                      initial: { opacity: 0, scale: 0.6 },
                      animate: {
                        opacity: inView ? hovered && !isHovered ? 0.35 : 1 : 0,
                        scale: inView ? 1 : 0.6
                      },
                      transition: { duration: 0.5, delay: inView ? i * 0.08 : 0, ease: "easeOut" },
                      style: { transformOrigin: `${cx}px ${cy}px`, cursor: "pointer" },
                      onMouseEnter: () => setHovered(arc.label),
                      onMouseLeave: () => setHovered(null)
                    },
                    arc.label
                  );
                }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "text",
                  {
                    x: cx,
                    y: cy - 6,
                    textAnchor: "middle",
                    fontSize: 11,
                    fill: "#94a3b8",
                    fontFamily: "monospace",
                    children: hovered ? arcs.find((a) => a.label === hovered) ? `${Math.round(arcs.find((a) => a.label === hovered).pct * 100)}%` : "" : "Total"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "text",
                  {
                    x: cx,
                    y: cy + 10,
                    textAnchor: "middle",
                    fontSize: 10,
                    fill: hovered ? ((_d = arcs.find((a) => a.label === hovered)) == null ? void 0 : _d.color) ?? "#e2e8f0" : "#e2e8f0",
                    fontFamily: "monospace",
                    fontWeight: 700,
                    children: hovered ? fmtBytes(((_e = arcs.find((a) => a.label === hovered)) == null ? void 0 : _e.bytes) ?? 0) : fmtBytes(total)
                  }
                )
              ]
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 space-y-2.5", children: arcs.map((arc) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center gap-2.5 cursor-pointer",
              onMouseEnter: () => setHovered(arc.label),
              onMouseLeave: () => setHovered(null),
              style: { opacity: hovered && hovered !== arc.label ? 0.4 : 1, transition: "opacity 0.15s" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-2.5 h-2.5 rounded-sm flex-shrink-0",
                    style: { background: arc.color }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-medium text-foreground", children: arc.label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono text-muted-foreground", children: fmtBytes(arc.bytes) })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1 rounded-full mt-1", style: { background: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.div,
                    {
                      className: "h-full rounded-full",
                      initial: { width: 0 },
                      animate: { width: inView ? `${arc.pct * 100}%` : 0 },
                      transition: { duration: 0.8, delay: 0.4, ease: "easeOut" },
                      style: { background: arc.color }
                    }
                  ) })
                ] })
              ]
            },
            arc.label
          )) })
        ] }),
        total > 3e6 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "mt-4 px-3 py-2 rounded-lg text-xs flex items-center gap-2",
            style: {
              background: "rgba(239,68,68,0.06)",
              border: "1px solid rgba(239,68,68,0.18)",
              color: "#fca5a5"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#ef4444" }, children: "⚠" }),
              "Page weight exceeds 3 MB — Google recommends under 1.6 MB for mobile."
            ]
          }
        )
      ]
    }
  );
}
export {
  PageWeightDonut as default
};
