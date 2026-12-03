import { r as reactExports, j as jsxRuntimeExports, m as motion, T as TrendingUp, _ as Minus, $ as TrendingDown, h as ChevronUp, g as ChevronDown, A as AnimatePresence, a as ArrowRight, C as CircleCheck } from "./entry-server-CZbOOE3o.js";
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
function WhatChangedBanner({ history, currentScore, currentSignals }) {
  const [expanded, setExpanded] = reactExports.useState(false);
  const delta = history.delta;
  const prev = history.previousScore;
  const prevDate = new Date(history.previousScannedAt).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  });
  const improved = delta > 0;
  const unchanged = delta === 0;
  const trendColor = improved ? "#10b981" : unchanged ? "#94a3b8" : "#ef4444";
  const TrendIcon = improved ? TrendingUp : unchanged ? Minus : TrendingDown;
  const criticalCount = currentSignals.filter((s) => s.severity === "Critical").length;
  const mediumCount = currentSignals.filter((s) => s.severity === "Medium").length;
  const prevIds = new Set(history.previousSignalIds ?? []);
  const currentIds = new Set(currentSignals.map((s) => s.id));
  const newIssues = history.previousSignalIds ? currentSignals.filter((s) => s.severity !== "Pass" && !prevIds.has(s.id)) : [];
  const resolvedIds = history.previousSignalIds ? [...prevIds].filter((id) => !currentIds.has(id)) : [];
  const hasDiff = history.previousSignalIds != null;
  const allScores = history.allScores ?? [];
  const maxScore = Math.max(...allScores.map((s) => s.score), currentScore, 1);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    motion.div,
    {
      initial: { opacity: 0, y: 8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.4 },
      className: "rounded-2xl border overflow-hidden",
      style: {
        borderColor: `${trendColor}25`,
        background: `${trendColor}06`
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setExpanded((o) => !o),
            className: "w-full flex items-center gap-4 px-5 py-4 text-left",
            "aria-expanded": expanded,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  style: { background: `${trendColor}15`, border: `1px solid ${trendColor}30` },
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendIcon, { size: 18, style: { color: trendColor } })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold text-foreground", children: improved ? `Score improved by ${delta} points` : unchanged ? "Score unchanged since last audit" : `Score dropped by ${Math.abs(delta)} points` }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "span",
                    {
                      className: "text-[10px] font-bold px-2 py-0.5 rounded-full",
                      style: {
                        background: `${trendColor}12`,
                        border: `1px solid ${trendColor}25`,
                        color: trendColor
                      },
                      children: [
                        prev,
                        " → ",
                        currentScore
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground mt-0.5", children: [
                  "Compared to audit from ",
                  prevDate,
                  " · ",
                  history.auditCount,
                  " total audit",
                  history.auditCount !== 1 ? "s" : ""
                ] })
              ] }),
              allScores.length >= 2 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "hidden sm:flex items-end gap-0.5 h-8 flex-shrink-0", children: [
                allScores.slice(-8).map((s, i) => {
                  const h = Math.max(4, s.score / maxScore * 32);
                  const c = s.score >= 80 ? "#10b981" : s.score >= 60 ? "#f59e0b" : "#ef4444";
                  return /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "w-2 rounded-sm",
                      style: { height: h, background: c, opacity: 0.7 }
                    },
                    i
                  );
                }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-2 rounded-sm",
                    style: {
                      height: Math.max(4, currentScore / maxScore * 32),
                      background: trendColor
                    }
                  }
                )
              ] }),
              expanded ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, style: { color: "#64748b", flexShrink: 0 } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, style: { color: "#64748b", flexShrink: 0 } })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: expanded && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { height: 0, opacity: 0 },
            animate: { height: "auto", opacity: 1 },
            exit: { height: 0, opacity: 0 },
            transition: { duration: 0.22 },
            className: "overflow-hidden",
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "px-5 pb-5 pt-1 border-t space-y-4",
                style: { borderColor: `${trendColor}15` },
                children: [
                  hasDiff && (newIssues.length > 0 || resolvedIds.length > 0) && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "rounded-xl p-3",
                        style: { background: "rgba(239,68,68,0.05)", border: "1px solid rgba(239,68,68,0.15)" },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] font-bold mb-1.5", style: { color: "#ef4444" }, children: [
                            newIssues.length,
                            " new issue",
                            newIssues.length !== 1 ? "s" : "",
                            " found"
                          ] }),
                          newIssues.slice(0, 3).map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] text-muted-foreground truncate", children: [
                            "+ ",
                            s.title
                          ] }, s.id)),
                          newIssues.length > 3 && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[9px] text-muted-foreground mt-0.5", children: [
                            "…and ",
                            newIssues.length - 3,
                            " more"
                          ] })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "rounded-xl p-3",
                        style: { background: "rgba(16,185,129,0.05)", border: "1px solid rgba(16,185,129,0.15)" },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] font-bold mb-1.5", style: { color: "#10b981" }, children: [
                            resolvedIds.length,
                            " issue",
                            resolvedIds.length !== 1 ? "s" : "",
                            " resolved"
                          ] }),
                          resolvedIds.slice(0, 3).map((id) => /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] text-muted-foreground truncate", children: [
                            "✓ ",
                            id.replace(/[:-]/g, " ")
                          ] }, id)),
                          resolvedIds.length > 3 && /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[9px] text-muted-foreground mt-0.5", children: [
                            "…and ",
                            resolvedIds.length - 3,
                            " more"
                          ] })
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-3", children: [
                    {
                      label: "Critical Now",
                      value: criticalCount,
                      color: criticalCount > 0 ? "#ef4444" : "#10b981",
                      note: criticalCount > 0 ? "Need immediate attention" : "None found"
                    },
                    {
                      label: "Medium Now",
                      value: mediumCount,
                      color: mediumCount > 0 ? "#f59e0b" : "#10b981",
                      note: mediumCount > 0 ? "Should be addressed" : "None found"
                    },
                    {
                      label: "Score Change",
                      value: `${delta > 0 ? "+" : ""}${delta}`,
                      color: trendColor,
                      note: `${prev} → ${currentScore}`
                    }
                  ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "rounded-xl p-3 text-center",
                      style: {
                        background: `${item.color}08`,
                        border: `1px solid ${item.color}20`
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "p",
                          {
                            className: "text-xl font-black font-mono",
                            style: { color: item.color },
                            children: item.value
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-semibold text-foreground mt-0.5", children: item.label }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[9px] text-muted-foreground mt-0.5", children: item.note })
                      ]
                    },
                    item.label
                  )) }),
                  allScores.length > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold text-muted-foreground mb-2", children: "Score history" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: [...allScores].sort((a, b) => new Date(b.scannedAt).getTime() - new Date(a.scannedAt).getTime()).slice(0, 6).map((s, i) => {
                      const c = s.score >= 80 ? "#10b981" : s.score >= 60 ? "#f59e0b" : "#ef4444";
                      return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[10px] font-mono w-6 text-right flex-shrink-0",
                            style: { color: c },
                            children: s.score
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "flex-1 h-1.5 rounded-full overflow-hidden",
                            style: { background: "rgba(255,255,255,0.05)" },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "div",
                              {
                                className: "h-full rounded-full",
                                style: { width: `${s.score}%`, background: c }
                              }
                            )
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[9px] text-muted-foreground flex-shrink-0 w-20 text-right",
                            children: new Date(s.scannedAt).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric"
                            })
                          }
                        )
                      ] }, i);
                    }) })
                  ] }),
                  !improved && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs", style: { color: "#64748b" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 11, style: { color: "#6366F1" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                      "Check the ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#818cf8" }, children: "Issues" }),
                      " tab for actionable fixes to recover your score."
                    ] })
                  ] }),
                  improved && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 text-xs", style: { color: "#64748b" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11, style: { color: "#10b981" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { children: [
                      "Great progress! Keep fixing remaining issues to push past",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#10b981" }, children: currentScore >= 90 ? "95" : currentScore >= 80 ? "90" : "80" }),
                      "."
                    ] })
                  ] })
                ]
              }
            )
          }
        ) })
      ]
    }
  );
}
export {
  WhatChangedBanner as default
};
