import { r as reactExports, j as jsxRuntimeExports, f as ChartNoAxesColumn, h as ChevronUp, g as ChevronDown, A as AnimatePresence, m as motion, L as LoaderCircle, l as TriangleAlert, C as CircleCheck, a3 as CircleHelp, _ as Minus, T as TrendingUp, $ as TrendingDown } from "./entry-server-1aLWf6uu.js";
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
function fmtValue(v, units, metric) {
  if (v == null) return "—";
  if (metric === "CLS") return v.toFixed(3);
  if (metric === "Score") return String(Math.round(v));
  if (units === "ms" && v >= 1e3) return `${(v / 1e3).toFixed(2)} s`;
  if (units === "ms") return `${Math.round(v)} ms`;
  return String(v);
}
function verdictBadge(row) {
  const { verdict, delta, deltaPct, lowerIsBetter, units, metric } = row;
  if (verdict === "incomparable") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "span",
      {
        className: "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full",
        style: { background: "rgba(100,116,139,0.12)", color: "#64748b", border: "1px solid rgba(100,116,139,0.2)" },
        title: "One or both sides are missing this metric — we can't make a fair comparison.",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleHelp, { size: 10 }),
          " N/A"
        ]
      }
    );
  }
  if (verdict === "tie") {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "span",
      {
        className: "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full",
        style: { background: "rgba(100,116,139,0.12)", color: "#94a3b8", border: "1px solid rgba(100,116,139,0.2)" },
        title: "Gap is within the noise floor — effectively tied.",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(Minus, { size: 10 }),
          " ≈ Tie"
        ]
      }
    );
  }
  const userWins = verdict === "user-wins";
  const color = userWins ? "#86efac" : "#fca5a5";
  const bg = userWins ? "rgba(34,197,94,0.1)" : "rgba(239,68,68,0.1)";
  const border = userWins ? "rgba(34,197,94,0.25)" : "rgba(239,68,68,0.25)";
  const Icon = userWins ? TrendingUp : TrendingDown;
  let gapStr = "";
  if (delta != null && deltaPct != null) {
    const absVal = Math.abs(delta);
    const absPct = Math.abs(deltaPct);
    if (metric === "CLS") {
      gapStr = `gap: ${absVal.toFixed(3)} (${absPct.toFixed(1)}%)`;
    } else if (units === "ms" && absVal >= 1e3) {
      gapStr = `gap: ${(absVal / 1e3).toFixed(2)} s (${absPct.toFixed(1)}%)`;
    } else if (units === "ms") {
      gapStr = `gap: ${Math.round(absVal)} ms (${absPct.toFixed(1)}%)`;
    } else {
      gapStr = `gap: ${absPct.toFixed(1)}%`;
    }
  }
  const direction = lowerIsBetter ? userWins ? "Your site is faster" : "Rival site is faster" : userWins ? "Your score is higher" : "Rival score is higher";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "span",
    {
      className: "inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full",
      style: { background: bg, color, border: `1px solid ${border}` },
      title: `${direction}${gapStr ? ` — ${gapStr}` : ""}`,
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 10 }),
        userWins ? "You win" : "Rival wins"
      ]
    }
  );
}
function CompetitorBenchmarkPanel({ auditedUrl }) {
  const [open, setOpen] = reactExports.useState(false);
  const [rivalUrl, setRivalUrl] = reactExports.useState("");
  const [loading, setLoading] = reactExports.useState(false);
  const [result, setResult] = reactExports.useState(null);
  const [error, setError] = reactExports.useState(null);
  const inputRef = reactExports.useRef(null);
  async function runBenchmark() {
    var _a;
    const trimmed = rivalUrl.trim();
    if (!trimmed) {
      (_a = inputRef.current) == null ? void 0 : _a.focus();
      return;
    }
    try {
      const u = new URL(trimmed.startsWith("http") ? trimmed : `https://${trimmed}`);
      if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("bad protocol");
    } catch {
      setError("Please enter a valid URL (e.g. https://competitor.com).");
      return;
    }
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch("/api/competitor-benchmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userUrl: auditedUrl, rivalUrl: trimmed.startsWith("http") ? trimmed : `https://${trimmed}` })
      });
      const body = await res.json();
      if (res.status === 429) {
        const mins = body.retryAfterSecs ? Math.ceil(body.retryAfterSecs / 60) : 10;
        setError(`Rate limited — benchmarking uses 10 PageSpeed calls per request. Please try again in ${mins} minute${mins === 1 ? "" : "s"}.`);
        setLoading(false);
        return;
      }
      if (!res.ok || !body.benchmark) {
        setError(body.error ?? `Server returned ${res.status}.`);
        setLoading(false);
        return;
      }
      setResult(body.benchmark);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed.");
    } finally {
      setLoading(false);
    }
  }
  const scoreRow = result == null ? void 0 : result.metrics.find((m) => m.metric === "Score");
  const userScore = (scoreRow == null ? void 0 : scoreRow.userValue) ?? null;
  const rivalScore = (scoreRow == null ? void 0 : scoreRow.rivalValue) ?? null;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-2xl overflow-hidden",
      style: { background: "#1a1a2e", border: "1px solid #2d2d4e" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: () => setOpen((v) => !v),
            className: "w-full flex items-center justify-between gap-3 px-5 py-4 text-left transition-colors hover:bg-white/[0.02]",
            "aria-expanded": open,
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0",
                    style: { background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)" },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(ChartNoAxesColumn, { size: 15, style: { color: "#818cf8" } })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold", style: { color: "#f1f5f9" }, children: "Compare to a competitor" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs mt-0.5", style: { color: "#64748b" }, children: "Side-by-side LCP, CLS, INP, TBT, FCP & performance score" })
                ] })
              ] }),
              open ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 16, style: { color: "#64748b", flexShrink: 0 } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 16, style: { color: "#64748b", flexShrink: 0 } })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            initial: { height: 0, opacity: 0 },
            animate: { height: "auto", opacity: 1 },
            exit: { height: 0, opacity: 0 },
            transition: { duration: 0.22, ease: "easeInOut" },
            style: { overflow: "hidden" },
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-5 pb-5 pt-1", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mb-4", style: { borderTop: "1px solid #2d2d4e" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2 mb-4", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 relative", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "input",
                  {
                    ref: inputRef,
                    type: "url",
                    value: rivalUrl,
                    onChange: (e) => setRivalUrl(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === "Enter") void runBenchmark();
                    },
                    placeholder: "https://competitor.com",
                    className: "w-full h-9 px-3 rounded-lg text-sm outline-none transition-colors",
                    style: {
                      background: "#0d0f1a",
                      border: "1px solid #2d2d4e",
                      color: "#f1f5f9"
                    },
                    disabled: loading,
                    "aria-label": "Competitor URL"
                  }
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "button",
                  {
                    onClick: () => void runBenchmark(),
                    disabled: loading || !rivalUrl.trim(),
                    className: "h-9 px-4 rounded-lg text-sm font-semibold transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2",
                    style: { background: "#6366f1", color: "#fff" },
                    children: loading ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 13, className: "animate-spin" }),
                      "Running…"
                    ] }) : "Compare"
                  }
                )
              ] }),
              loading && /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs mb-4", style: { color: "#64748b" }, children: "Running 10 PageSpeed calls (5 per site, mobile) — this takes ~15 seconds…" }),
              error && !loading && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-start gap-2 p-3 rounded-lg mb-4 text-sm",
                  style: { background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)", color: "#fca5a5" },
                  role: "alert",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 14, style: { flexShrink: 0, marginTop: 2 } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: error })
                  ]
                }
              ),
              result && !loading && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, y: 6 },
                  animate: { opacity: 1, y: 0 },
                  transition: { duration: 0.25 },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "flex items-center gap-3 p-3 rounded-xl mb-4",
                        style: {
                          background: result.userOverallWinner ? "rgba(34,197,94,0.07)" : "rgba(99,102,241,0.07)",
                          border: `1px solid ${result.userOverallWinner ? "rgba(34,197,94,0.2)" : "rgba(99,102,241,0.2)"}`
                        },
                        children: [
                          result.userOverallWinner ? /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 16, style: { color: "#86efac", flexShrink: 0 } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 16, style: { color: "#fcd34d", flexShrink: 0 } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-medium", style: { color: "#e2e8f0" }, children: result.headline })
                        ]
                      }
                    ),
                    userScore != null && rivalScore != null && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3 mb-4", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "p-3 rounded-xl text-center",
                          style: { background: "#0d0f1a", border: "1px solid #2d2d4e" },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase tracking-wide mb-1", style: { color: "#64748b" }, children: "Your site" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "p",
                              {
                                className: "text-2xl font-bold tabular-nums",
                                style: { color: userScore >= rivalScore ? "#86efac" : "#fca5a5" },
                                children: Math.round(userScore)
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] mt-0.5 truncate", style: { color: "#475569" }, children: result.userUrl.replace(/^https?:\/\//, "") })
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "p-3 rounded-xl text-center",
                          style: { background: "#0d0f1a", border: "1px solid #2d2d4e" },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] uppercase tracking-wide mb-1", style: { color: "#64748b" }, children: "Rival site" }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "p",
                              {
                                className: "text-2xl font-bold tabular-nums",
                                style: { color: rivalScore > userScore ? "#86efac" : "#fca5a5" },
                                children: Math.round(rivalScore)
                              }
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] mt-0.5 truncate", style: { color: "#475569" }, children: result.rivalUrl.replace(/^https?:\/\//, "") })
                          ]
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "rounded-xl overflow-hidden",
                        style: { border: "1px solid #2d2d4e" },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "grid grid-cols-4 gap-2 px-3 py-2 text-[10px] uppercase tracking-wide",
                              style: { background: "#0d0f1a", color: "#475569", borderBottom: "1px solid #2d2d4e" },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Metric" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-right", children: "Your site" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-right", children: "Rival" }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-right", children: "Verdict" })
                              ]
                            }
                          ),
                          result.metrics.map((row, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                            "div",
                            {
                              className: "grid grid-cols-4 gap-2 items-center px-3 py-2.5 text-sm",
                              style: {
                                borderBottom: i < result.metrics.length - 1 ? "1px solid #1e2035" : "none",
                                background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.01)"
                              },
                              children: [
                                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "font-medium text-xs", style: { color: "#e2e8f0" }, children: row.metric }),
                                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] leading-tight mt-0.5", style: { color: "#475569" }, children: row.label })
                                ] }),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "p",
                                  {
                                    className: "text-right text-xs font-mono tabular-nums",
                                    style: { color: row.verdict === "user-wins" ? "#86efac" : row.verdict === "rival-wins" ? "#fca5a5" : "#94a3b8" },
                                    children: fmtValue(row.userValue, row.units, row.metric)
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx(
                                  "p",
                                  {
                                    className: "text-right text-xs font-mono tabular-nums",
                                    style: { color: row.verdict === "rival-wins" ? "#86efac" : row.verdict === "user-wins" ? "#fca5a5" : "#94a3b8" },
                                    children: fmtValue(row.rivalValue, row.units, row.metric)
                                  }
                                ),
                                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-end", children: verdictBadge(row) })
                              ]
                            },
                            row.metric
                          ))
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] mt-3 leading-relaxed", style: { color: "#475569" }, children: "Mobile PageSpeed Insights · 5-run median · gaps below 5% (time) / 0.01 (CLS) / 3 pts (score) shown as ties · INP from CrUX field data only" })
                  ]
                }
              )
            ] })
          },
          "body"
        ) })
      ]
    }
  );
}
export {
  CompetitorBenchmarkPanel as default
};
