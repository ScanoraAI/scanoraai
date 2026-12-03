import { j as jsxRuntimeExports, l as TriangleAlert, C as CircleCheck, d as Clock, X, Z as Zap, a4 as Search, S as Shield, k as Smartphone, a as ArrowRight, w as Check, T as TrendingUp, m as motion } from "./entry-server-C36eRJ2r.js";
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
const metrics = [
  {
    label: "Performance",
    before: 38,
    after: 87,
    beforeColor: "#ef4444",
    afterColor: "#22c55e",
    icon: Zap
  },
  {
    label: "SEO Score",
    before: 52,
    after: 95,
    beforeColor: "#f97316",
    afterColor: "#00e5ff",
    icon: Search
  },
  {
    label: "Accessibility",
    before: 61,
    after: 89,
    beforeColor: "#eab308",
    afterColor: "#a763f1",
    icon: Shield
  },
  {
    label: "Mobile UX",
    before: 44,
    after: 92,
    beforeColor: "#ef4444",
    afterColor: "#22c55e",
    icon: Smartphone
  }
];
const issues = [
  { text: "5.8s page load time", fixed: "Under 1.5s load time" },
  { text: "No meta descriptions", fixed: "Full SEO metadata" },
  { text: "Unoptimised images", fixed: "Next-gen WebP images" },
  { text: "No mobile viewport", fixed: "Fully responsive" },
  { text: "Render-blocking scripts", fixed: "Deferred & async JS" }
];
function ScoreBar({ score, color, animate }) {
  const pct = `${score}%`;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-2 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        className: "h-full rounded-full",
        initial: { width: 0 },
        animate: { width: animate ? pct : 0 },
        transition: { duration: 1, ease: "easeOut", delay: 0.2 },
        style: {
          background: color,
          boxShadow: `0 0 8px ${color}80`
          // Fallback for prefers-reduced-motion and no-JS: show the real width
          // via a CSS variable that the noscript block can read.
        },
        children: /* @__PURE__ */ jsxRuntimeExports.jsx("noscript", { children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { width: pct, height: "100%", background: color, borderRadius: "inherit" } }) })
      }
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black w-8 text-right tabular-nums", style: { color }, children: score })
  ] });
}
function BeforeAfterSlider({ className = "" }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: `select-none ${className}`, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-4 mb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex items-center gap-2 px-4 py-2 rounded-xl",
          style: { background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.25)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 14, style: { color: "#f87171" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black tracking-widest uppercase", style: { color: "#f87171" }, children: "Before" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "ml-auto text-xs font-bold px-2 py-0.5 rounded-full",
                style: { background: "rgba(239,68,68,0.15)", color: "#fca5a5" },
                children: "Score: 23"
              }
            )
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex items-center gap-2 px-4 py-2 rounded-xl",
          style: { background: "rgba(34,197,94,0.08)", border: "1px solid rgba(34,197,94,0.25)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 14, style: { color: "#4ade80" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black tracking-widest uppercase", style: { color: "#4ade80" }, children: "After" }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "ml-auto text-xs font-bold px-2 py-0.5 rounded-full",
                style: { background: "rgba(34,197,94,0.15)", color: "#86efac" },
                children: "Score: 98"
              }
            )
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-4 mb-4", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "rounded-2xl overflow-hidden",
          style: { background: "#0d0f1a", border: "1.5px solid rgba(239,68,68,0.3)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-1.5 px-3 py-2",
                style: { background: "rgba(239,68,68,0.06)", borderBottom: "1px solid rgba(239,68,68,0.15)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#ef4444" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#f97316" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#374151" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "flex-1 mx-2 px-2 py-0.5 rounded text-[10px] font-mono",
                      style: { background: "rgba(255,255,255,0.04)", color: "#6b7280" },
                      children: "beforeexample.com"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 text-[10px]", style: { color: "#ef4444" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 9 }),
                    " 8.4s"
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-6 h-6 rounded", style: { background: "#1d4ed8" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold", style: { color: "#e2e8f0" }, children: "NovaCraft" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-3", children: ["Services", "Work", "Contact"].map(
                  (l) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#6b7280" }, children: l }, l)
                ) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "rounded-lg p-3 mb-3",
                  style: { background: "linear-gradient(135deg, #1e3a8a, #1d4ed8)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-bold mb-1", style: { color: "#fff" }, children: "We Build Digital Experiences" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] mb-2", style: { color: "#93c5fd" }, children: "Award-winning agency since 2015." }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "px-2 py-1 rounded text-[10px] font-bold",
                          style: { background: "#fff", color: "#1d4ed8" },
                          children: "Our Work"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "px-2 py-1 rounded text-[10px]",
                          style: { border: "1px solid rgba(255,255,255,0.3)", color: "#fff" },
                          children: "Contact"
                        }
                      )
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: issues.map(
                (issue) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center gap-2 text-[11px]",
                    style: { color: "#f87171" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 11, style: { color: "#ef4444", flexShrink: 0 } }),
                      issue.text
                    ]
                  },
                  issue.text
                )
              ) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 space-y-2.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] font-bold uppercase tracking-wider mb-2", style: { color: "#6b7280" }, children: "Audit Scores" }),
              metrics.map(
                (m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-between text-[10px] mb-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#94a3b8" }, children: m.label }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreBar, { score: m.before, color: m.beforeColor, animate: true })
                ] }, m.label)
              )
            ] })
          ]
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "rounded-2xl overflow-hidden relative",
          style: { background: "#04050f", border: "1.5px solid rgba(34,197,94,0.35)", boxShadow: "0 0 40px rgba(34,197,94,0.08)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
              position: "absolute",
              top: -40,
              right: -40,
              width: 180,
              height: 180,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(99,102,241,0.25) 0%, transparent 70%)",
              filter: "blur(40px)",
              pointerEvents: "none"
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
              position: "absolute",
              bottom: -20,
              left: -20,
              width: 140,
              height: 140,
              borderRadius: "50%",
              background: "radial-gradient(circle, rgba(34,197,94,0.2) 0%, transparent 70%)",
              filter: "blur(30px)",
              pointerEvents: "none"
            } }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex items-center gap-1.5 px-3 py-2 relative z-10",
                style: { background: "rgba(34,197,94,0.06)", borderBottom: "1px solid rgba(34,197,94,0.15)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#22c55e" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#00e5ff" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#6366f1" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "flex-1 mx-2 px-2 py-0.5 rounded text-[10px] font-mono",
                      style: { background: "rgba(255,255,255,0.04)", color: "#6b7280" },
                      children: "afterexample.com"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 text-[10px]", style: { color: "#22c55e" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 9 }),
                    " 1.1s"
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-4 relative z-10", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "w-6 h-6 rounded-lg",
                      style: { background: "linear-gradient(135deg, #6366f1, #00e5ff)", boxShadow: "0 0 10px rgba(99,102,241,0.5)" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold", style: { color: "#e2e8f0" }, children: "NovaCraft" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-3", children: ["Work", "About", "Pricing"].map(
                  (l) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "#64748b" }, children: l }, l)
                ) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "rounded-lg p-3 mb-3",
                  style: { background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(34,197,94,0.08))", border: "1px solid rgba(99,102,241,0.2)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full mb-2",
                        style: { background: "rgba(34,197,94,0.1)", border: "1px solid rgba(34,197,94,0.3)" },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1.5 h-1.5 rounded-full", style: { background: "#22c55e", boxShadow: "0 0 6px #22c55e" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-bold", style: { color: "#86efac" }, children: "AI-REBUILT" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-bold mb-1", style: { color: "#f1f5f9" }, children: "Design that converts." }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] mb-2", style: { color: "#64748b" }, children: "Premium experiences. Built for growth." }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "flex items-center gap-1 px-2 py-1 rounded text-[10px] font-bold",
                          style: { background: "linear-gradient(135deg, #22c55e, #00b4d8)", color: "#fff" },
                          children: [
                            "Get Started ",
                            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 8 })
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "px-2 py-1 rounded text-[10px]",
                          style: { border: "1px solid rgba(99,102,241,0.4)", color: "#a5b4fc" },
                          children: "See Work"
                        }
                      )
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1.5", children: issues.map(
                (issue) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center gap-2 text-[11px]",
                    style: { color: "#4ade80" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 11, style: { color: "#22c55e", flexShrink: 0 } }),
                      issue.fixed
                    ]
                  },
                  issue.fixed
                )
              ) })
            ] }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-4 space-y-2.5 relative z-10", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px] font-bold uppercase tracking-wider mb-2", style: { color: "#6b7280" }, children: "Audit Scores" }),
              metrics.map(
                (m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex justify-between text-[10px] mb-1", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#94a3b8" }, children: m.label }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreBar, { score: m.after, color: m.afterColor, animate: true })
                ] }, m.label)
              )
            ] })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-3 mb-4", children: [
      { icon: Zap, label: "Performance gain", value: "+75 pts", color: "#22c55e" },
      { icon: Clock, label: "Load time", value: "8.4s → 1.1s", color: "#00e5ff" },
      { icon: TrendingUp, label: "Search visibility", value: "Significant lift", color: "#a763f1" }
    ].map(
      (stat) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
        "div",
        {
          className: "flex items-center gap-3 px-4 py-3 rounded-xl",
          style: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)" },
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(stat.icon, { size: 16, style: { color: stat.color, filter: `drop-shadow(0 0 6px ${stat.color}80)`, flexShrink: 0 } }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-black", style: { color: stat.color }, children: stat.value }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[10px]", style: { color: "#64748b" }, children: stat.label })
            ] })
          ]
        },
        stat.label
      )
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "p",
      {
        className: "text-center text-xs font-bold inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mx-auto",
        style: { color: "#fbbf24", background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.28)" },
        children: "Simulated example — not measured customer data. Your results will vary."
      }
    )
  ] });
}
export {
  BeforeAfterSlider as default
};
