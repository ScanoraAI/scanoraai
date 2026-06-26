import { y as useMobile, z as useReducedMotion, j as jsxRuntimeExports, m as motion, Z as Zap, r as reactExports } from "./entry-server-CDVmJ33J.js";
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
const BeforeAfterSlider = reactExports.lazy(() => import("./BeforeAfterSlider-DsvYtFeo.js"));
function BeforeAfterSection() {
  const isMobile = useMobile();
  const prefersReducedMotion = useReducedMotion();
  const fadeUp = prefersReducedMotion ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } } : {
    hidden: { opacity: 0, y: isMobile ? 12 : 28 },
    visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.3 : 0.55, ease: "easeOut" } }
  };
  const stagger = {
    hidden: {},
    visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.05 : 0.1 } }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "before-after",
      className: "section-offscreen py-14 relative overflow-hidden",
      style: { background: "linear-gradient(180deg, #020308 0%, #060a18 100%)", scrollMarginTop: "96px", contentVisibility: "auto", containIntrinsicSize: "auto 1000px" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "neon-divider absolute top-0 left-0 right-0 pointer-events-none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { position: "absolute", top: "20%", left: "15%", width: 500, height: 400, background: "radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)", filter: "blur(60px)", borderRadius: "50%" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { position: "absolute", top: "30%", right: "10%", width: 400, height: 350, background: "radial-gradient(ellipse, rgba(255,0,255,0.07) 0%, transparent 70%)", filter: "blur(60px)", borderRadius: "50%" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { position: "absolute", bottom: "10%", left: "50%", transform: "translateX(-50%)", width: 600, height: 200, background: "radial-gradient(ellipse, rgba(99,102,241,0.06) 0%, transparent 70%)", filter: "blur(60px)", borderRadius: "50%" } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 cyber-grid-bg opacity-20 pointer-events-none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-7xl px-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: stagger, initial: "hidden", whileInView: "visible", viewport: { once: true, margin: "-80px" }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-8", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "span",
              {
                className: "section-label-glow mx-auto mb-4",
                style: { color: "#00e5ff", background: "rgba(0,229,255,0.07)", border: "1px solid rgba(0,229,255,0.22)", boxShadow: "0 0 20px rgba(0,229,255,0.12)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 9, fill: "currentColor" }),
                  " See the Transformation"
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "h2",
              {
                className: "font-black tracking-tight leading-tight mb-4",
                style: { fontSize: "clamp(2rem, 4.5vw, 3.2rem)", letterSpacing: "-0.048em" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#f1f5f9" }, children: "This is what a " }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                    background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 45%, #c084fc 75%, #ff00ff 100%)",
                    WebkitBackgroundClip: "text",
                    WebkitTextFillColor: "transparent",
                    backgroundClip: "text",
                    filter: "drop-shadow(0 0 24px rgba(0,229,255,0.4))"
                  }, children: "fixed website looks like" })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm mx-auto leading-relaxed mb-3", style: { color: "rgba(148,163,184,0.6)", maxWidth: "52ch" }, children: "Compare side-by-side. Your results will vary based on your site’s current state." }),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "p",
              {
                className: "text-sm font-bold mx-auto inline-flex items-center gap-2 px-4 py-2 rounded-full",
                style: { color: "#fbbf24", background: "rgba(245,158,11,0.12)", border: "1.5px solid rgba(245,158,11,0.4)", boxShadow: "0 0 20px rgba(245,158,11,0.08)" },
                role: "note",
                "aria-label": "Simulated example — not real customer data",
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "14", height: "14", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: "2.5", strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": "true", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "10" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "12", y1: "8", x2: "12", y2: "12" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("line", { x1: "12", y1: "16", x2: "12.01", y2: "16" })
                  ] }),
                  "Simulated Example — Not Real Customer Data"
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-6 max-w-5xl mx-auto relative", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx(
              "div",
              {
                className: "absolute -inset-3 rounded-3xl pointer-events-none",
                style: { background: "linear-gradient(135deg, rgba(0,229,255,0.12), rgba(99,102,241,0.1), rgba(255,0,255,0.1))", filter: "blur(20px)" }
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              "div",
              {
                className: "relative rounded-2xl overflow-hidden",
                style: { border: "1px solid rgba(99,102,241,0.3)", boxShadow: "0 0 60px rgba(0,229,255,0.1), 0 0 40px rgba(255,0,255,0.08)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    motion.div,
                    {
                      className: "absolute left-0 right-0 h-[2px] z-20 pointer-events-none",
                      style: { background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.8), rgba(192,132,252,0.9), rgba(0,229,255,0.8), transparent)", boxShadow: "0 0 16px rgba(0,229,255,0.6), 0 0 8px rgba(192,132,252,0.5)" },
                      animate: { top: ["0%", "100%"] },
                      transition: { duration: 3.5, repeat: Infinity, ease: "linear", repeatDelay: 1.5 }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(reactExports.Suspense, { fallback: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { height: 320, background: "#080a16", borderRadius: 12 } }), children: /* @__PURE__ */ jsxRuntimeExports.jsx(BeforeAfterSlider, {}) })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              variants: fadeUp,
              className: "rounded-2xl px-6 py-4 mb-6 grid grid-cols-2 md:grid-cols-4 gap-4",
              style: { background: "rgba(4,5,16,0.9)", border: "1px solid rgba(99,102,241,0.22)", backdropFilter: "blur(24px)", boxShadow: "0 0 60px rgba(99,102,241,0.08), 0 0 30px rgba(0,229,255,0.04)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "col-span-2 md:col-span-4 text-center pb-2 border-b mb-1", style: { borderColor: "rgba(245,158,11,0.15)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "span",
                  {
                    className: "text-[10px] font-bold px-3 py-1 rounded-full inline-flex items-center gap-1.5",
                    style: { color: "#fbbf24", background: "rgba(245,158,11,0.08)", border: "1px solid rgba(245,158,11,0.22)" },
                    children: "Illustrative example — not measured customer data. Your results will vary."
                  }
                ) }),
                [
                  { label: "SEO Score", before: "38", after: "97", delta: "+155%", color: "#00e5ff" },
                  { label: "Load Time", before: "4.2s", after: "1.1s", delta: "−74%", color: "#10b981" },
                  { label: "Mobile Score", before: "41", after: "98", delta: "+139%", color: "#c084fc" },
                  { label: "Accessibility", before: "52", after: "97", delta: "+87%", color: "#fbbf24" }
                ].map(
                  (m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col items-center text-center gap-1.5 py-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-bold uppercase tracking-wider", style: { color: "rgba(148,163,184,0.45)" }, children: m.label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mt-0.5", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold line-through", style: { color: "rgba(248,113,113,0.55)" }, children: m.before }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { width: "14", height: "8", viewBox: "0 0 14 8", fill: "none", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M1 4h12M9 1l3 3-3 3", stroke: m.color, strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.7" }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-black", style: { color: m.color, textShadow: `0 0 16px ${m.color}80` }, children: m.after })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "text-[10px] font-black px-2.5 py-0.5 rounded-full",
                        style: { background: `${m.color}12`, color: m.color, border: `1px solid ${m.color}35`, boxShadow: `0 0 16px ${m.color}25` },
                        children: m.delta
                      }
                    )
                  ] }, m.label)
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                variants: fadeUp,
                className: "rounded-2xl border overflow-hidden group relative",
                style: { borderColor: "rgba(239,68,68,0.35)", boxShadow: "0 0 40px rgba(239,68,68,0.06)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute inset-0 pointer-events-none rounded-2xl transition-all duration-300 group-hover:opacity-100 opacity-0",
                      style: { boxShadow: "0 0 40px rgba(239,68,68,0.15) inset" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "px-5 py-3.5 flex items-center justify-between border-b",
                      style: { background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.2)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.div,
                            {
                              className: "w-2.5 h-2.5 rounded-full",
                              style: { background: "#ef4444" },
                              animate: { opacity: [1, 0.3, 1] },
                              transition: { duration: 1.5, repeat: Infinity }
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black", style: { color: "#f87171", textShadow: "0 0 12px rgba(239,68,68,0.4)" }, children: "Before Audit" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-xs font-black px-3 py-1 rounded-full",
                            style: { background: "rgba(239,68,68,0.15)", color: "#ef4444", border: "1px solid rgba(239,68,68,0.3)", boxShadow: "0 0 12px rgba(239,68,68,0.2)" },
                            children: "Overall: 38/100"
                          }
                        )
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-5", style: { background: "rgba(12,4,4,0.8)" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl overflow-hidden border mb-4", style: { borderColor: "rgba(239,68,68,0.15)", background: "#0e0707" }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3 py-2 flex items-center gap-2 border-b", style: { borderColor: "rgba(255,255,255,0.05)", background: "rgba(0,0,0,0.5)" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#ef4444" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#f59e0b" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#22c55e" } })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-4 rounded flex items-center px-2", style: { background: "rgba(255,255,255,0.03)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-mono", style: { color: "rgba(255,255,255,0.18)" }, children: "http://oldsite.com" }) })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 space-y-2.5", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between pb-1 border-b", style: { borderColor: "rgba(255,255,255,0.04)" }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-bold", style: { color: "rgba(255,255,255,0.35)" }, children: "ACME CORP INC." }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-1.5", children: ["Home", "About", "Services", "Blog", "FAQ", "Contact", "Login"].map(
                            (n) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[7px]", style: { color: "rgba(255,255,255,0.18)" }, children: n }, n)
                          ) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded p-2.5", style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[9px] font-bold mb-1", style: { color: "rgba(255,255,255,0.22)" }, children: "Welcome to Our Website!!" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[7px] leading-relaxed mb-2", style: { color: "rgba(255,255,255,0.12)" }, children: "We provide services for all your needs. Please contact us today for more information about the things that we do and offer to our valued customers." }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "inline-flex items-center px-2 py-1 rounded", style: { background: "rgba(180,30,30,0.4)", border: "1px solid rgba(239,68,68,0.3)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[8px] font-bold", style: { color: "#f87171" }, children: "CLICK HERE" }) })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-1.5", children: [
                          { t: "Service 1", d: "Lorem ipsum dolor sit amet consectetur." },
                          { t: "Service 2", d: "Lorem ipsum dolor sit amet consectetur." },
                          { t: "Service 3", d: "Lorem ipsum dolor sit amet consectetur." }
                        ].map(
                          ({ t, d }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded p-2", style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.04)" }, children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-full h-6 rounded mb-1.5", style: { background: "rgba(255,255,255,0.04)" } }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[8px] font-semibold mb-0.5", style: { color: "rgba(255,255,255,0.25)" }, children: t }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[7px] leading-tight", style: { color: "rgba(255,255,255,0.1)" }, children: d })
                          ] }, t)
                        ) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1 pt-0.5", children: [
                          { t: "✗ Missing meta title", c: "#ef4444" },
                          { t: "✗ Low contrast text", c: "#ef4444" },
                          { t: "✗ 4.2s load time", c: "#f59e0b" },
                          { t: "✗ Not mobile-friendly", c: "#ef4444" },
                          { t: "✗ No structured data", c: "#f59e0b" },
                          { t: "✗ No HTTPS", c: "#ef4444" }
                        ].map(
                          ({ t, c }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-[7px] font-semibold px-1.5 py-0.5 rounded",
                              style: { background: `${c}12`, color: c, border: `1px solid ${c}22` },
                              children: t
                            },
                            t
                          )
                        ) })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-4 gap-2", children: [{ l: "SEO", v: 22 }, { l: "Perf", v: 38 }, { l: "Mobile", v: 41 }, { l: "A11y", v: 52 }].map(
                      ({ l, v }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold mb-1", style: { color: "#ef4444" }, children: v }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full rounded-full", style: { width: `${v}%`, background: "linear-gradient(90deg, #ef444480, #ef4444)" } }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[8px] mt-1", style: { color: "rgba(255,255,255,0.25)" }, children: l })
                      ] }, l)
                    ) })
                  ] })
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                variants: fadeUp,
                className: "rounded-2xl overflow-hidden group relative",
                style: { border: "1px solid rgba(0,229,255,0.35)", boxShadow: "0 0 60px rgba(0,229,255,0.1), 0 0 30px rgba(99,102,241,0.08)" },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute inset-0 pointer-events-none rounded-2xl transition-all duration-500 group-hover:opacity-100 opacity-0",
                      style: { boxShadow: "0 0 80px rgba(0,229,255,0.18) inset, 0 0 40px rgba(192,132,252,0.12) inset" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-0 left-0 right-0 h-[2px] pointer-events-none",
                      style: { background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.9), rgba(99,102,241,0.8), rgba(192,132,252,0.7), transparent)", boxShadow: "0 0 16px rgba(0,229,255,0.5)" }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "px-5 py-3.5 flex items-center justify-between border-b relative z-10",
                      style: { background: "rgba(0,229,255,0.07)", borderColor: "rgba(0,229,255,0.18)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            motion.div,
                            {
                              animate: { opacity: [0.5, 1, 0.5], boxShadow: ["0 0 6px #10b981", "0 0 14px #10b981", "0 0 6px #10b981"] },
                              transition: { duration: 2, repeat: Infinity },
                              className: "w-2.5 h-2.5 rounded-full",
                              style: { background: "#10b981" }
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-black", style: { color: "#00e5ff", textShadow: "0 0 12px rgba(0,229,255,0.5)" }, children: "After AI Rebuild" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-xs font-black px-3 py-1 rounded-full",
                            style: { background: "rgba(16,185,129,0.15)", color: "#10b981", border: "1px solid rgba(16,185,129,0.3)", boxShadow: "0 0 12px rgba(16,185,129,0.2)" },
                            children: "Overall: 96/100"
                          }
                        )
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-5 relative z-10", style: { background: "rgba(6,7,20,0.85)" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-xl overflow-hidden border mb-4", style: { borderColor: "rgba(99,102,241,0.22)", background: "#07081c" }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-3 py-2 flex items-center gap-2 border-b", style: { borderColor: "rgba(255,255,255,0.06)", background: "rgba(0,0,0,0.5)" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#ef4444" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#f59e0b" } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-2.5 h-2.5 rounded-full", style: { background: "#22c55e" } })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 h-4 rounded flex items-center px-2", style: { background: "rgba(99,102,241,0.1)", border: "1px solid rgba(99,102,241,0.18)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-mono", style: { color: "rgba(129,140,248,0.65)" }, children: "🔒 https://newsite.com" }) })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "p-3 space-y-2.5", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between pb-1 border-b", style: { borderColor: "rgba(99,102,241,0.12)" }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-4 h-4 rounded", style: { background: "linear-gradient(135deg, #6366F1, #a763f1)" } }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-bold", style: { color: "#c7d2fe" }, children: "Acme Co." })
                          ] }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                            ["Home", "Services", "About"].map(
                              (n) => /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[7px] font-medium", style: { color: "rgba(255,255,255,0.4)" }, children: n }, n)
                            ),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[7px] font-bold px-1.5 py-0.5 rounded", style: { background: "linear-gradient(135deg,#6366F1,#a763f1)", color: "#fff" }, children: "Get Started" })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg p-2.5", style: { background: "linear-gradient(135deg, rgba(99,102,241,0.15), rgba(167,99,241,0.08))", border: "1px solid rgba(99,102,241,0.25)" }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "inline-block px-1.5 py-0.5 rounded-full mb-1 text-[7px] font-bold", style: { background: "rgba(99,102,241,0.25)", color: "#818cf8" }, children: "⚡ Built with ScanoraAI" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-bold mb-1 leading-tight", style: { color: "#f1f5f9" }, children: "Grow Your Business Online" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[7px] leading-relaxed mb-2", style: { color: "rgba(199,210,254,0.6)" }, children: "Fast, mobile-ready websites that rank on Google and convert visitors into customers." }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex gap-1.5", children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[7px] font-bold px-2 py-1 rounded flex items-center gap-1", style: { background: "linear-gradient(135deg,#6366F1,#a763f1)", color: "#fff" }, children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 6 }),
                              " Get Started Free"
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[7px] font-medium px-2 py-1 rounded", style: { border: "1px solid rgba(99,102,241,0.35)", color: "#818cf8" }, children: "See Demo →" })
                          ] })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-3 gap-1.5", children: [
                          { icon: "⚡", label: "Fast Load", sub: "1.1s · A+" },
                          { icon: "🔍", label: "SEO Ready", sub: "Score 97" },
                          { icon: "📱", label: "Mobile", sub: "98/100" }
                        ].map(
                          ({ icon, label, sub }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "rounded-lg p-2", style: { background: "rgba(99,102,241,0.08)", border: "1px solid rgba(99,102,241,0.2)" }, children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm leading-none mb-1", children: icon }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[8px] font-bold", style: { color: "#c7d2fe" }, children: label }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[7px]", style: { color: "rgba(255,255,255,0.35)" }, children: sub })
                          ] }, label)
                        ) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1 pt-0.5", children: [
                          { t: "✓ Meta tags & OG", c: "#10b981" },
                          { t: "✓ 1.1s load time", c: "#10b981" },
                          { t: "✓ Mobile-first", c: "#10b981" },
                          { t: "✓ WCAG accessible", c: "#10b981" },
                          { t: "✓ Schema markup", c: "#6366F1" },
                          { t: "✓ HTTPS secure", c: "#6366F1" }
                        ].map(
                          ({ t, c }) => /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-[7px] font-semibold px-1.5 py-0.5 rounded",
                              style: { background: `${c}15`, color: c, border: `1px solid ${c}30` },
                              children: t
                            },
                            t
                          )
                        ) })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-4 gap-2", children: [{ l: "SEO", v: 97 }, { l: "Perf", v: 94 }, { l: "Mobile", v: 98 }, { l: "A11y", v: 97 }].map(
                      ({ l, v }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-xs font-bold mb-1", style: { color: "#10b981" }, children: v }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5 rounded-full overflow-hidden", style: { background: "rgba(255,255,255,0.06)" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                          motion.div,
                          {
                            className: "h-full rounded-full",
                            style: { background: "linear-gradient(90deg, #6366F1, #10b981)" },
                            initial: { width: "0%" },
                            whileInView: { width: `${v}%` },
                            viewport: { once: true },
                            transition: { duration: 1.1, ease: "easeOut", delay: 0.1 }
                          }
                        ) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[8px] mt-1", style: { color: "rgba(255,255,255,0.3)" }, children: l })
                      ] }, l)
                    ) })
                  ] })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              variants: fadeUp,
              className: "mt-6 rounded-2xl p-6",
              style: { background: "rgba(4,5,16,0.9)", border: "1px solid rgba(0,229,255,0.14)", backdropFilter: "blur(20px)", boxShadow: "0 0 40px rgba(0,229,255,0.05), 0 0 20px rgba(192,132,252,0.04)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-xs font-black text-center mb-6 tracking-[0.12em] uppercase",
                    style: { color: "rgba(148,163,184,0.4)" },
                    children: "Score comparison — hover each bar"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-5", children: [
                  { label: "SEO", before: 22, after: 97, color: "#00e5ff" },
                  { label: "Performance", before: 38, after: 94, color: "#10b981" },
                  { label: "Mobile", before: 41, after: 98, color: "#c084fc" },
                  { label: "Accessibility", before: 52, after: 97, color: "#fbbf24" }
                ].map(
                  (m) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-4", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-bold w-24 shrink-0 text-right", style: { color: "rgba(148,163,184,0.5)" }, children: m.label }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 relative h-6 flex items-center gap-2", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1 h-2.5 rounded-full overflow-hidden group/bar", style: { background: "rgba(255,255,255,0.05)" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-full rounded-full", style: { width: `${m.before}%`, background: "linear-gradient(90deg, rgba(239,68,68,0.5), rgba(239,68,68,0.8))" } }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-y-0 left-0 flex items-center pl-2 opacity-0 group-hover/bar:opacity-100 transition-opacity", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-bold", style: { color: "#f87171" }, children: m.before }) })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { width: "14", height: "10", viewBox: "0 0 14 10", fill: "none", className: "shrink-0", children: /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M1 5h12M8 1l4 4-4 4", stroke: m.color, strokeWidth: "1.5", strokeLinecap: "round", strokeLinejoin: "round", opacity: "0.8" }) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative flex-1 h-2.5 rounded-full overflow-hidden group/bar", style: { background: "rgba(255,255,255,0.05)" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          motion.div,
                          {
                            className: "h-full rounded-full",
                            style: { background: `linear-gradient(90deg, ${m.color}60, ${m.color})`, boxShadow: `0 0 8px ${m.color}60` },
                            initial: { width: "0%" },
                            whileInView: { width: `${m.after}%` },
                            viewport: { once: true },
                            transition: { duration: 1.2, ease: "easeOut", delay: 0.15 }
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-y-0 right-0 flex items-center pr-2 opacity-0 group-hover/bar:opacity-100 transition-opacity", children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-bold", style: { color: m.color }, children: m.after }) })
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-[11px] font-black w-14 shrink-0", style: { color: m.color, textShadow: `0 0 10px ${m.color}60` }, children: [
                      "+",
                      m.after - m.before,
                      " pts"
                    ] })
                  ] }, m.label)
                ) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-6 mt-5 pt-4", style: { borderTop: "1px solid rgba(255,255,255,0.05)" }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-3 h-1.5 rounded-full", style: { background: "#ef4444" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "rgba(148,163,184,0.4)" }, children: "Before" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "w-3 h-1.5 rounded-full", style: { background: "linear-gradient(90deg, #6366F1, #10b981)" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px]", style: { color: "rgba(148,163,184,0.4)" }, children: "After ScanoraAI" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "span",
                    {
                      className: "text-[11px] font-bold inline-flex items-center gap-1 px-2 py-0.5 rounded-full",
                      style: { color: "#fbbf24", background: "rgba(245,158,11,0.1)", border: "1px solid rgba(245,158,11,0.28)" },
                      children: "Simulated example · not customer data"
                    }
                  )
                ] })
              ]
            }
          )
        ] }) })
      ]
    }
  );
}
export {
  BeforeAfterSection as default
};
