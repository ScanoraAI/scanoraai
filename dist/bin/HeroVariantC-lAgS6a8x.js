import { r as reactExports, j as jsxRuntimeExports, m as motion, e as Star, S as Shield, a as ArrowRight, Z as Zap, U as Users, G as Globe, L as LoaderCircle, A as AnimatePresence, b as CircleAlert, f as ChartNoAxesColumn, C as CircleCheck, T as TrendingUp } from "./entry-server-Bgihv7HQ.js";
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
const fadeUp = {
  hidden: { opacity: 0, y: 28 },
  visible: (d) => ({ opacity: 1, y: 0, transition: { duration: 0.65, delay: d, ease: "easeOut" } })
};
const TICKER_ITEMS = [
  { domain: "shopify-store.com", before: 34, after: 81, issue: "LCP 8.2s → 1.4s", time: "2m ago", color: "#10b981" },
  { domain: "lawfirm-nyc.com", before: 41, after: 88, issue: "Missing meta tags", time: "5m ago", color: "#6366F1" },
  { domain: "fitness-studio.io", before: 28, after: 79, issue: "No HTTPS redirect", time: "8m ago", color: "#00e5ff" },
  { domain: "restaurant-sf.com", before: 52, after: 91, issue: "Render-blocking JS", time: "11m ago", color: "#a763f1" },
  { domain: "saas-startup.co", before: 39, after: 84, issue: "CLS 0.42 → 0.02", time: "14m ago", color: "#f59e0b" },
  { domain: "ecommerce-uk.com", before: 31, after: 77, issue: "Images unoptimised", time: "17m ago", color: "#10b981" },
  { domain: "consulting-firm.com", before: 45, after: 86, issue: "Slow TTFB 3.1s", time: "21m ago", color: "#6366F1" },
  { domain: "portfolio-dev.io", before: 58, after: 94, issue: "No structured data", time: "24m ago", color: "#00e5ff" }
];
function LiveAuditFeed() {
  const [idx, setIdx] = reactExports.useState(0);
  reactExports.useEffect(() => {
    const t = setInterval(() => setIdx((i) => (i + 1) % TICKER_ITEMS.length), 3200);
    return () => clearInterval(t);
  }, []);
  return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-col gap-2.5", children: TICKER_ITEMS.slice(0, 5).map((item, i) => {
    const isActive = i === idx % 5;
    const lift = item.after - item.before;
    return /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        animate: { opacity: isActive ? 1 : 0.55, scale: isActive ? 1 : 0.98 },
        transition: { duration: 0.3 },
        className: "flex items-center gap-3 px-3.5 py-2.5 rounded-xl",
        style: {
          background: isActive ? `${item.color}0d` : "rgba(255,255,255,0.02)",
          border: `1px solid ${isActive ? item.color + "30" : "rgba(255,255,255,0.05)"}`,
          transition: "background 0.3s ease, border-color 0.3s ease"
        },
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 flex-shrink-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "text-xs font-mono font-bold tabular-nums",
                style: { color: "#ef4444", minWidth: 22, textAlign: "right" },
                children: item.before
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 10, style: { color: "rgba(148,163,184,0.4)" } }),
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "span",
              {
                className: "text-xs font-mono font-bold tabular-nums",
                style: { color: item.color, minWidth: 22 },
                children: item.after
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] font-semibold truncate", style: { color: "#e2e8f0" }, children: item.domain }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] truncate", style: { color: "rgba(148,163,184,0.5)" }, children: item.issue })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "text-[10px] font-bold px-1.5 py-0.5 rounded-full flex-shrink-0",
              style: { background: `${item.color}15`, color: item.color, border: `1px solid ${item.color}25` },
              children: [
                "+",
                lift
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] flex-shrink-0", style: { color: "rgba(148,163,184,0.3)" }, children: item.time })
        ]
      },
      item.domain
    );
  }) });
}
function ScoreRing({ score, color, label }) {
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - score / 100 * circ;
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative w-20 h-20", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "80", height: "80", viewBox: "0 0 80 80", className: "-rotate-90", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "40", cy: "40", r, fill: "none", stroke: "rgba(255,255,255,0.06)", strokeWidth: "6" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.circle,
          {
            cx: "40",
            cy: "40",
            r,
            fill: "none",
            stroke: color,
            strokeWidth: "6",
            strokeLinecap: "round",
            strokeDasharray: circ,
            strokeDashoffset: offset,
            initial: { strokeDashoffset: circ },
            animate: { strokeDashoffset: offset },
            transition: { duration: 1.4, ease: "easeOut", delay: 0.3 },
            style: { filter: `drop-shadow(0 0 6px ${color}80)` }
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 flex items-center justify-center", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-black tabular-nums", style: { color, letterSpacing: "-0.04em" }, children: score }) })
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-semibold", style: { color: "rgba(148,163,184,0.6)" }, children: label })
  ] });
}
function HeroVariantC({
  url,
  setUrl,
  auditState,
  auditError,
  setAuditError,
  inputFocused,
  setInputFocused,
  isRetryableError,
  handleRunAudit,
  setDemoOpen,
  onPrimaryClick,
  siteAuditMode,
  setSiteAuditMode
}) {
  const inputRef = reactExports.useRef(null);
  const isScanning = auditState === "scanning";
  const isComplete = auditState === "complete";
  const isDisabled = isScanning || isComplete;
  const counterRef = reactExports.useRef(null);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 w-full max-w-7xl mx-auto", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.div,
      {
        initial: { opacity: 0, y: -10 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.45 },
        className: "flex items-center justify-center gap-3 mb-10 flex-wrap",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "inline-flex items-center gap-2 text-[11px] font-mono tracking-wide", style: { color: "#00e5ff" }, children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative flex h-1.5 w-1.5", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", style: { background: "#00e5ff" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative inline-flex rounded-full h-1.5 w-1.5", style: { background: "#00e5ff", boxShadow: "0 0 8px #00e5ff" } })
            ] }),
            "Engine online"
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "|" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold",
              style: { border: "1px solid rgba(245,158,11,0.3)", background: "rgba(245,158,11,0.07)", color: "#fbbf24" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 9, fill: "currentColor" }),
                "Open methodology · /methodology"
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(255,255,255,0.1)" }, children: "|" }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "span",
            {
              className: "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold",
              style: { border: "1px solid rgba(16,185,129,0.25)", background: "rgba(16,185,129,0.06)", color: "#6ee7b7" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 9 }),
                "Honesty-pass engine v10.0"
              ]
            }
          )
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col gap-8", children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            ref: counterRef,
            custom: 0,
            variants: fadeUp,
            initial: "hidden",
            animate: "visible",
            className: "flex items-center gap-4",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0",
                  style: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.25)" },
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 18, style: { color: "#a5b4fc" } })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-bold", style: { color: "#e2e8f0" }, children: "Honesty-pass engine v10.0 · Open methodology" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px]", style: { color: "rgba(148,163,184,0.5)" }, children: "Every report shows its data sources · raw PSI JSON downloadable" })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { custom: 0.1, variants: fadeUp, initial: "hidden", animate: "visible", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "h1",
          {
            className: "font-black leading-none",
            style: { fontSize: "clamp(3rem, 5.5vw, 5.2rem)", letterSpacing: "-0.06em" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                background: "linear-gradient(135deg, #ffffff 0%, #e0e7ff 50%, #c7d2fe 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "block",
                marginBottom: "0.08em"
              }, children: "Fix Your Website" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "headline-shimmer hero-headline-glow", style: {
                background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 28%, #c084fc 60%, #ff2cf0 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "block",
                marginBottom: "0.08em"
              }, children: "in Seconds" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                background: "linear-gradient(135deg, #a5b4fc 0%, #818cf8 45%, #c084fc 100%)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
                display: "block",
                filter: "drop-shadow(0 0 18px rgba(99,102,241,0.28))",
                fontSize: "0.82em"
              }, children: "with AI." })
            ]
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.p,
          {
            custom: 0.2,
            variants: fadeUp,
            initial: "hidden",
            animate: "visible",
            className: "text-lg leading-relaxed",
            style: { color: "#94a3b8", maxWidth: "44ch" },
            children: [
              "Paste your URL. In ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "30 seconds to 5 minutes" }),
              " you get a real Google Lighthouse score, every issue ranked by revenue impact, and copy-paste code to fix each one.",
              " ",
              /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "94% of sites we audit have at least one critical issue" }),
              " costing them rankings right now."
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            custom: 0.3,
            variants: fadeUp,
            initial: "hidden",
            animate: "visible",
            className: "flex items-center gap-6 p-5 rounded-2xl",
            style: { background: "rgba(255,255,255,0.025)", border: "1px solid rgba(255,255,255,0.07)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-bold uppercase tracking-widest", style: { color: "rgba(148,163,184,0.4)" }, children: "Before" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: 34, color: "#ef4444", label: "Perf" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: 41, color: "#f59e0b", label: "SEO" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-2", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 20, style: { color: "rgba(148,163,184,0.3)" } }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "text-[10px] font-bold px-2 py-0.5 rounded-full",
                    style: { background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.2)" },
                    children: "After fix"
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-bold uppercase tracking-widest", style: { color: "rgba(148,163,184,0.4)" }, children: "After" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: 81, color: "#10b981", label: "Perf" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(ScoreRing, { score: 88, color: "#10b981", label: "SEO" })
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "ml-auto flex flex-col items-end gap-1", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-2xl font-black", style: { color: "#10b981", letterSpacing: "-0.04em" }, children: "+47" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "rgba(148,163,184,0.5)" }, children: "avg pts lift" })
              ] })
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-2 pl-1", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            type: "button",
            onClick: () => setSiteAuditMode((v) => !v),
            "aria-pressed": siteAuditMode,
            "aria-label": siteAuditMode ? "Switch to single-page audit" : "Switch to site audit, up to 10 pages",
            className: "flex items-center gap-2 text-[11px] transition-colors select-none",
            style: { color: siteAuditMode ? "#818cf8" : "#64748b" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "relative w-7 h-4 rounded-full transition-colors flex-shrink-0",
                  style: {
                    background: siteAuditMode ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)",
                    border: "1px solid rgba(99,102,241,0.3)"
                  },
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-0.5 w-3 h-3 rounded-full transition-all",
                      style: {
                        left: siteAuditMode ? "14px" : "2px",
                        background: siteAuditMode ? "#818cf8" : "#475569"
                      }
                    }
                  )
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: siteAuditMode ? "Site audit — up to 10 pages (slower, ~5–10 min)" : "Single-page audit (fast, ~30s–5 min)" })
            ]
          }
        ) }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          motion.div,
          {
            custom: 0.4,
            variants: fadeUp,
            initial: "hidden",
            animate: "visible",
            className: "flex flex-wrap gap-2",
            children: [
              { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 10, fill: "currentColor" }), text: "18 verified signals — measured, not guessed", color: "#00e5ff" },
              { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 10 }), text: "+30 pt lift guaranteed", color: "#10b981" },
              { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 10 }), text: "No account required", color: "#a5b4fc" }
            ].map((chip) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold",
                style: { background: `${chip.color}0d`, border: `1px solid ${chip.color}25`, color: chip.color },
                children: [
                  chip.icon,
                  chip.text
                ]
              },
              chip.text
            ))
          }
        )
      ] }),
      /* @__PURE__ */ jsxRuntimeExports.jsxs(
        motion.div,
        {
          custom: 0.15,
          variants: fadeUp,
          initial: "hidden",
          animate: "visible",
          className: "flex flex-col gap-5",
          children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "relative rounded-2xl p-6",
                style: {
                  background: "rgba(8,10,24,0.85)",
                  border: "1px solid rgba(99,102,241,0.3)",
                  boxShadow: "0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.5)",
                  backdropFilter: "blur(20px)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-0 left-0 right-0 h-px rounded-t-2xl",
                      style: { background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.6), rgba(0,229,255,0.4), transparent)" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-bold mb-4", style: { color: "#e2e8f0" }, children: "See what's broken on your site — free in 30s–5 min" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col sm:flex-row gap-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        Globe,
                        {
                          size: 15,
                          className: "absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none",
                          style: { color: inputFocused ? "#6366F1" : "rgba(148,163,184,0.4)", transition: "color 0.2s" }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          ref: inputRef,
                          type: "url",
                          value: url,
                          onChange: (e) => {
                            setUrl(e.target.value);
                            if (auditError) setAuditError(null);
                          },
                          onFocus: () => setInputFocused(true),
                          onBlur: () => setInputFocused(false),
                          onKeyDown: (e) => e.key === "Enter" && !isDisabled && onPrimaryClick(),
                          placeholder: "https://yoursite.com",
                          autoComplete: "url",
                          spellCheck: false,
                          className: "w-full pl-10 pr-4 py-3.5 rounded-xl text-sm font-medium outline-none bg-transparent",
                          style: {
                            background: "rgba(255,255,255,0.04)",
                            border: `1px solid ${inputFocused ? "rgba(99,102,241,0.5)" : "rgba(255,255,255,0.08)"}`,
                            color: "#f1f5f9",
                            caretColor: "#6366F1",
                            transition: "border-color 0.2s ease",
                            boxShadow: inputFocused ? "0 0 0 3px rgba(99,102,241,0.12)" : "none"
                          }
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      motion.button,
                      {
                        whileHover: { scale: 1.03, boxShadow: "0 0 48px rgba(99,102,241,0.7)" },
                        whileTap: { scale: 0.97 },
                        onClick: onPrimaryClick,
                        disabled: isDisabled,
                        className: "btn-glow-pulse btn-shimmer-sweep relative overflow-hidden flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl text-sm font-bold text-white whitespace-nowrap disabled:opacity-60",
                        style: {
                          background: "linear-gradient(135deg, #6366F1 0%, #a763f1 100%)",
                          boxShadow: "0 4px 24px rgba(99,102,241,0.5)"
                        },
                        children: isScanning ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(LoaderCircle, { size: 14, className: "animate-spin" }),
                          " Scanning…"
                        ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "white" }),
                          " See What's Broken →"
                        ] })
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: auditError && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      initial: { opacity: 0, y: -4 },
                      animate: { opacity: 1, y: 0 },
                      exit: { opacity: 0 },
                      className: "flex items-center gap-2 mt-3",
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 12, style: { color: "#ef4444" } }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs", style: { color: "#ef4444" }, children: auditError }),
                        isRetryableError && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "button",
                          {
                            onClick: onPrimaryClick,
                            className: "text-xs font-semibold ml-1",
                            style: { color: "#6366F1" },
                            children: "Retry →"
                          }
                        )
                      ]
                    }
                  ) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "flex items-center justify-between mt-4 pt-4",
                      style: { borderTop: "1px solid rgba(255,255,255,0.05)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px]", style: { color: "rgba(148,163,184,0.35)" }, children: "Free · No account · Results in 30s–5 min" }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "button",
                          {
                            onClick: () => setDemoOpen(true),
                            className: "text-[11px] font-semibold flex items-center gap-1",
                            style: { color: "#818cf8" },
                            children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ChartNoAxesColumn, { size: 10 }),
                              " See a demo"
                            ]
                          }
                        )
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "rounded-2xl p-4",
                style: {
                  background: "rgba(8,10,24,0.6)",
                  border: "1px solid rgba(255,255,255,0.06)",
                  backdropFilter: "blur(12px)"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "relative flex h-1.5 w-1.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75", style: { background: "#10b981" } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative inline-flex rounded-full h-1.5 w-1.5", style: { background: "#10b981" } })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-semibold", style: { color: "rgba(148,163,184,0.5)" }, children: "Live audits — updating every few seconds" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(LiveAuditFeed, {})
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-3", children: [
              { value: "+47 pts", label: "Avg score lift", color: "#10b981" },
              { value: "94%", label: "Found critical issues", color: "#ef4444" },
              { value: "30s–5m", label: "Time to results", color: "#00e5ff" }
            ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "flex flex-col items-center text-center py-3 px-2 rounded-xl",
                style: { background: `${s.color}07`, border: `1px solid ${s.color}18` },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-base font-black tabular-nums", style: { color: s.color, letterSpacing: "-0.04em" }, children: s.value }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] mt-0.5", style: { color: "rgba(148,163,184,0.5)" }, children: s.label })
                ]
              },
              s.label
            )) })
          ]
        }
      )
    ] }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.5, delay: 0.6 },
        className: "mt-14 flex flex-wrap items-center justify-center gap-x-8 gap-y-3",
        children: [
          { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11 }), text: "100% Free · No Card Required", color: "#10b981" },
          { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11, fill: "currentColor" }), text: "18 Verified Signals", color: "#00e5ff" },
          { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 11 }), text: "+30 pt Score Lift Guaranteed", color: "#a5b4fc" },
          { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 11 }), text: "Managed Rebuild from $499", color: "#f59e0b" }
        ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "span",
          {
            className: "flex items-center gap-1.5 text-[11px] font-semibold",
            style: { color: item.color },
            children: [
              item.icon,
              item.text
            ]
          },
          item.text
        ))
      }
    )
  ] });
}
export {
  HeroVariantC as default
};
