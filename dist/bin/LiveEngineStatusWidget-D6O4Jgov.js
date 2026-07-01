import { r as reactExports, j as jsxRuntimeExports, m as motion, Z as Zap, d as Clock, o as Activity } from "./entry-server-CulVuhMj.js";
import { aQ as engineConfig } from "../server.bundle.mjs";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "better-auth/react";
import "fs";
import "tty";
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
import "node:querystring";
import "node:buffer";
import "node:net";
import "node:url";
import "node:crypto";
import "events";
import "process";
import "net";
import "tls";
import "timers";
import "zlib";
import "node:process";
import "better-auth";
import "better-auth/adapters/drizzle";
import "http";
import "https";
import "assert";
import "http2";
import "child_process";
import "module";
import "node:tls";
function formatUptime(sec) {
  if (sec < 60) return `${sec}s`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ${Math.floor(sec % 3600 / 60)}m`;
  return `${Math.floor(sec / 86400)}d`;
}
function LiveEngineStatusWidget({ compact = false }) {
  const [health, setHealth] = reactExports.useState(null);
  const [showSkeleton, setShowSkeleton] = reactExports.useState(false);
  const [lastAuditSec, setLastAuditSec] = reactExports.useState(null);
  const [tick, setTick] = reactExports.useState(0);
  const [auditTotal, setAuditTotal] = reactExports.useState(null);
  reactExports.useEffect(() => {
    let cancelled = false;
    async function fetchHealth() {
      try {
        const res = await fetch("/api/health", { cache: "no-store" });
        if (!res.ok && res.status !== 503) return;
        const data = await res.json();
        if (!cancelled) setHealth(data);
      } catch {
      }
    }
    async function fetchLastAudit() {
      try {
        const res = await fetch("/api/transparency", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.lastAuditAt) {
          const diff = Math.floor((Date.now() - new Date(data.lastAuditAt).getTime()) / 1e3);
          setLastAuditSec(Math.max(0, diff));
        }
      } catch {
      }
    }
    async function fetchAuditTotal() {
      try {
        const res = await fetch("/api/stats/audits", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled) setAuditTotal(data.total);
      } catch {
      }
    }
    fetchHealth();
    fetchLastAudit();
    fetchAuditTotal();
    const interval = setInterval(() => {
      fetchHealth();
      fetchLastAudit();
      fetchAuditTotal();
      setTick((t) => t + 1);
    }, 3e4);
    const ticker = setInterval(() => setTick((t) => t + 1), 1e3);
    return () => {
      cancelled = true;
      clearInterval(interval);
      clearInterval(ticker);
    };
  }, []);
  const displaySec = lastAuditSec !== null ? lastAuditSec + tick % 30 : null;
  function formatLastAudit(sec) {
    if (sec < 10) return "just now";
    if (sec < 60) return `${sec}s ago`;
    if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
    if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
    return `${Math.floor(sec / 86400)}d ago`;
  }
  reactExports.useEffect(() => {
    const t = setTimeout(() => setShowSkeleton(true), 800);
    return () => clearTimeout(t);
  }, []);
  if (!health) {
    if (!showSkeleton) return null;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 opacity-30 animate-pulse", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2 h-2 rounded-full bg-emerald-400" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-mono", style: { color: "rgba(148,163,184,0.5)" }, children: "Engine online" })
    ] });
  }
  if (compact) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        transition: { duration: 0.5 },
        className: "flex items-center gap-3 flex-wrap",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1.5 text-[10px] font-bold",
              style: { color: health.status === "degraded" ? "#fbbf24" : "#10b981" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative flex h-1.5 w-1.5", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${health.status === "degraded" ? "bg-amber-400" : "bg-emerald-400"}` }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `relative inline-flex rounded-full h-1.5 w-1.5 ${health.status === "degraded" ? "bg-amber-400" : "bg-emerald-400"}` })
                ] }),
                health.status === "degraded" ? "Engine degraded" : "Engine online"
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "·" }),
          auditTotal !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                className: "inline-flex items-center gap-1 text-[10px] font-mono",
                style: { color: "rgba(148,163,184,0.6)" },
                children: [
                  auditTotal.toLocaleString(),
                  " audits run"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "·" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1 text-[10px] font-mono",
              style: { color: health.status === "degraded" ? "rgba(251,191,36,0.7)" : "rgba(0,229,255,0.7)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 9 }),
                health.status === "degraded" ? `${engineConfig.signalCount - 1}/${engineConfig.signalCount} sources` : `${engineConfig.signalCount}/${engineConfig.signalCount} sources`
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "·" }),
          displaySec !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1 text-[10px] font-mono",
              style: { color: "rgba(148,163,184,0.5)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 9 }),
                "last audit ",
                formatLastAudit(displaySec)
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "·" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1 text-[10px] font-mono",
              style: { color: "rgba(148,163,184,0.4)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Activity, { size: 9 }),
                "up ",
                formatUptime(health.uptimeSeconds)
              ]
            }
          )
        ]
      }
    );
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4 },
      className: "rounded-xl px-4 py-3 flex items-center gap-4 flex-wrap",
      style: {
        background: health.status === "degraded" ? "rgba(245,158,11,0.04)" : "rgba(16,185,129,0.04)",
        border: health.status === "degraded" ? "1px solid rgba(245,158,11,0.15)" : "1px solid rgba(16,185,129,0.15)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "span",
          {
            className: "inline-flex items-center gap-1.5 text-xs font-bold",
            style: { color: health.status === "degraded" ? "#fbbf24" : "#10b981" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative flex h-2 w-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${health.status === "degraded" ? "bg-amber-400" : "bg-emerald-400"}` }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: `relative inline-flex rounded-full h-2 w-2 ${health.status === "degraded" ? "bg-amber-400" : "bg-emerald-400"}` })
              ] }),
              health.status === "degraded" ? "Degraded performance" : "All systems operational"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.08)" }, children: "│" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-mono", style: { color: health.status === "degraded" ? "rgba(251,191,36,0.7)" : "rgba(0,229,255,0.7)" }, children: health.status === "degraded" ? `${engineConfig.signalCount - 1}/${engineConfig.signalCount} sources healthy` : `${engineConfig.signalCount}/${engineConfig.signalCount} sources healthy` }),
        displaySec !== null && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.08)" }, children: "│" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono", style: { color: "rgba(148,163,184,0.5)" }, children: [
            "last audit ",
            formatLastAudit(displaySec)
          ] })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.08)" }, children: "│" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-xs font-mono", style: { color: "rgba(148,163,184,0.4)" }, children: [
          "engine v10.0 · up ",
          formatUptime(health.uptimeSeconds)
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "a",
          {
            href: "/transparency",
            className: "text-[10px] font-semibold ml-auto",
            style: { color: "rgba(99,102,241,0.6)", textDecoration: "none" },
            children: "View live stats →"
          }
        )
      ]
    }
  );
}
export {
  LiveEngineStatusWidget as default
};
