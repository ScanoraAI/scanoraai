import { B as useSession, r as reactExports, j as jsxRuntimeExports, e as AnimatePresence, m as motion, H as History, i as distExports, z as ExternalLink, a as Clock, q as RefreshCw } from "./entry-server-BfREWD06.js";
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
function relativeTime(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 6e4);
  const hours = Math.floor(diff / 36e5);
  const days = Math.floor(diff / 864e5);
  if (mins < 2) return "just now";
  if (mins < 60) return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 30) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(void 0, { month: "short", day: "numeric" });
}
function scoreColor(score) {
  if (score === null) return "#64748b";
  if (score >= 80) return "#22c55e";
  if (score >= 60) return "#f59e0b";
  return "#ef4444";
}
function stripProtocol(url) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}
function SkeletonRow() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "flex items-center gap-3 px-4 py-3 rounded-xl animate-pulse",
      style: { background: "rgba(255,255,255,0.03)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-9 h-9 rounded-lg flex-shrink-0", style: { background: "rgba(255,255,255,0.06)" } }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0 space-y-1.5", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-3 rounded", style: { background: "rgba(255,255,255,0.07)", width: "55%" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-2.5 rounded", style: { background: "rgba(255,255,255,0.04)", width: "30%" } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-16 h-7 rounded-lg flex-shrink-0", style: { background: "rgba(255,255,255,0.05)" } })
      ]
    }
  );
}
function RecentAuditsWidget({ onReaudit }) {
  const { isAuthenticated, isPending } = useSession();
  const [audits, setAudits] = reactExports.useState([]);
  const [loading, setLoading] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  reactExports.useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    fetch("/api/my/audits?limit=5").then((r) => r.json()).then((data) => {
      if (cancelled) return;
      if (data.error) {
        setError(data.error);
        setLoading(false);
        return;
      }
      setAudits(data.audits ?? []);
      setLoading(false);
    }).catch((err) => {
      if (cancelled) return;
      setError(err instanceof Error ? err.message : "Failed to load history.");
      setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);
  if (isPending || !isAuthenticated) return null;
  if (!loading && !error && audits.length === 0) return null;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.section,
    {
      initial: { opacity: 0, y: 12 },
      animate: { opacity: 1, y: 0 },
      exit: { opacity: 0, y: -8 },
      transition: { duration: 0.35, ease: "easeOut" },
      "aria-label": "Your recent audits",
      style: {
        maxWidth: 680,
        margin: "0 auto",
        padding: "0 16px 40px"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(History, { size: 14, style: { color: "#6366f1" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-semibold", style: { color: "#94a3b8" }, children: "Your recent audits" })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            distExports.Link,
            {
              to: "/dashboard",
              className: "text-xs hover:underline flex items-center gap-1",
              style: { color: "#6366f1" },
              children: [
                "View all",
                /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 10 })
              ]
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "rounded-2xl overflow-hidden",
            style: {
              background: "rgba(13,15,26,0.85)",
              border: "1px solid rgba(99,102,241,0.15)",
              backdropFilter: "blur(12px)"
            },
            children: [
              loading && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-2 space-y-1.5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(SkeletonRow, {}),
                /* @__PURE__ */ jsxRuntimeExports.jsx(SkeletonRow, {}),
                /* @__PURE__ */ jsxRuntimeExports.jsx(SkeletonRow, {})
              ] }),
              error && !loading && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "px-4 py-3 text-xs", style: { color: "#f87171" }, children: error }),
              !loading && !error && audits.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "divide-y", style: { borderColor: "rgba(99,102,241,0.08)" }, children: audits.map((audit, i) => {
                const color = scoreColor(audit.overallScore);
                const domain = stripProtocol(audit.url);
                return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.li,
                  {
                    initial: { opacity: 0, x: -8 },
                    animate: { opacity: 1, x: 0 },
                    transition: { duration: 0.2, delay: i * 0.04 },
                    className: "flex items-center gap-3 px-4 py-3 group",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "w-10 h-10 rounded-xl flex-shrink-0 flex flex-col items-center justify-center",
                          style: {
                            background: `${color}14`,
                            border: `1.5px solid ${color}30`
                          },
                          "aria-label": `Score: ${audit.overallScore ?? "N/A"}`,
                          children: audit.overallScore !== null ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold leading-none tabular-nums", style: { color }, children: audit.overallScore }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] leading-none mt-0.5", style: { color: "#64748b" }, children: "/100" })
                          ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs", style: { color: "#64748b" }, children: "—" })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "p",
                          {
                            className: "text-sm font-medium truncate",
                            style: { color: "#e2e8f0" },
                            title: audit.url,
                            children: domain
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "flex items-center gap-1 text-xs mt-0.5", style: { color: "#64748b" }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 10 }),
                          relativeTime(audit.scannedAt),
                          audit.kind === "site" && audit.pagesAudited && /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { style: { color: "#475569" }, children: [
                            "· ",
                            audit.pagesAudited,
                            " pages"
                          ] })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-shrink-0", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => onReaudit(audit.url),
                            className: "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
                            style: {
                              background: "rgba(99,102,241,0.08)",
                              border: "1px solid rgba(99,102,241,0.2)",
                              color: "#818cf8"
                            },
                            title: "Re-audit this URL",
                            "aria-label": `Re-audit ${domain}`,
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 10 }),
                              "Re-audit"
                            ]
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          distExports.Link,
                          {
                            to: audit.reportUrl,
                            className: "flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors",
                            style: {
                              background: "rgba(255,255,255,0.04)",
                              border: "1px solid rgba(255,255,255,0.08)",
                              color: "#94a3b8"
                            },
                            "aria-label": `View report for ${domain}`,
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 10 }),
                              "Report"
                            ]
                          }
                        )
                      ] })
                    ]
                  },
                  audit.id
                );
              }) })
            ]
          }
        )
      ]
    },
    "recent-audits"
  ) });
}
export {
  RecentAuditsWidget as default
};
