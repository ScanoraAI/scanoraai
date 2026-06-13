import { j as jsxRuntimeExports, m as motion, F as FileText, A as Activity, J as Database, p as CodeXml, z as ExternalLink, f as ArrowRight, i as distExports, Z as Zap } from "./entry-server-NQLJ0Mv3.js";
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
import "node:fs/promises";
import "node:os";
import "http";
import "https";
import "assert";
import "http2";
import "async_hooks";
const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } }
};
const RECEIPTS = [
  {
    icon: FileText,
    label: "Methodology",
    title: "How every score is computed",
    description: "18 verified sources, scoring math, and the exact rules behind every signal. Read it before you trust the number.",
    href: "/methodology",
    accent: "#6366F1",
    glow: "rgba(99,102,241,0.18)"
  },
  {
    icon: Activity,
    label: "Reliability",
    title: "What happens when a source fails",
    description: "Per-provider quotas, throttling policies, and failure modes. We never invent a number to cover a gap — when a source is down, the audit says so.",
    href: "/reliability",
    accent: "#00e5ff",
    glow: "rgba(0,229,255,0.18)"
  },
  {
    icon: Database,
    label: "Transparency",
    title: "Live engine receipts",
    description: "Real-time JSON: engine version, source health, recent audit counts, error rates. Refreshed automatically — no curated demo data.",
    href: "/transparency",
    accent: "#a763f1",
    glow: "rgba(167,99,241,0.18)"
  },
  {
    icon: CodeXml,
    label: "Engine v8.3",
    title: "Audit engine changelog",
    description: "Every release, every signal added, every scoring change — versioned and dated. JS-shell detection, rendered-meta extraction, 5-run PSI median.",
    href: "/methodology#changelog",
    accent: "#10b981",
    glow: "rgba(16,185,129,0.18)"
  }
];
function BuiltInOpenSection({ onAuditClick }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "built-in-open",
      className: "section-offscreen py-16 md:py-20 relative overflow-hidden",
      style: {
        background: "linear-gradient(180deg, #030510 0%, #080a14 100%)",
        scrollMarginTop: "96px"
      },
      "aria-labelledby": "built-in-open-heading",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "neon-divider absolute inset-x-0 top-0 pointer-events-none" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { position: "absolute", top: "15%", left: "50%", transform: "translateX(-50%)", width: 900, height: 450, background: "radial-gradient(ellipse, rgba(99,102,241,0.10) 0%, transparent 70%)", filter: "blur(60px)" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { position: "absolute", bottom: "10%", right: "8%", width: 420, height: 360, background: "radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)", filter: "blur(50px)" } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            variants: stagger,
            initial: "hidden",
            whileInView: "visible",
            viewport: { once: true, margin: "-80px" },
            className: "container mx-auto max-w-7xl px-4 relative z-10",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-10 md:mb-12", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "section-label-glow mb-4 inline-flex items-center gap-1.5",
                    style: {
                      color: "#a5b4fc",
                      background: "rgba(99,102,241,0.10)",
                      border: "1px solid rgba(99,102,241,0.30)",
                      boxShadow: "0 0 24px rgba(99,102,241,0.14)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { width: 6, height: 6, borderRadius: "50%", background: "#10b981", boxShadow: "0 0 8px rgba(16,185,129,0.6)" } }),
                      "Built in the open"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    id: "built-in-open-heading",
                    className: "font-black tracking-tight leading-tight mb-4",
                    style: { fontSize: "clamp(2rem, 4vw, 3rem)", letterSpacing: "-0.05em" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#f1f5f9" }, children: "No testimonials. " }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          style: {
                            background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #c084fc 100%)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                            backgroundClip: "text",
                            filter: "drop-shadow(0 0 28px rgba(99,102,241,0.45))"
                          },
                          children: "Just receipts."
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-base leading-relaxed mx-auto",
                    style: { color: "rgba(148,163,184,0.7)", maxWidth: "64ch" },
                    children: "We're early — building in public. We don't have a wall of customer quotes yet, and we'd rather show you the audit engine's actual receipts than invent ones. Every link below is a public artifact you can verify in one click."
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-10", children: RECEIPTS.map((r) => {
                const Icon = r.icon;
                const cardContent = /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "h-full rounded-2xl p-5 border transition-all duration-300 group relative overflow-hidden",
                    style: {
                      background: "rgba(8,10,20,0.7)",
                      borderColor: "rgba(99,102,241,0.15)",
                      backdropFilter: "blur(12px)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none",
                          style: { background: `radial-gradient(ellipse at top, ${r.glow} 0%, transparent 70%)` },
                          "aria-hidden": "true"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-10 h-10 rounded-xl flex items-center justify-center",
                              style: {
                                background: `${r.accent}18`,
                                border: `1px solid ${r.accent}35`,
                                boxShadow: `0 0 16px ${r.glow}`
                              },
                              children: /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 18, style: { color: r.accent }, "aria-hidden": "true" })
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full",
                              style: {
                                color: r.accent,
                                background: `${r.accent}10`,
                                border: `1px solid ${r.accent}25`
                              },
                              children: r.label
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "h3",
                          {
                            className: "text-sm md:text-base font-bold mb-2 leading-tight",
                            style: { color: "#f1f5f9", letterSpacing: "-0.01em" },
                            children: r.title
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "p",
                          {
                            className: "text-xs leading-relaxed mb-4",
                            style: { color: "rgba(148,163,184,0.7)" },
                            children: r.description
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "inline-flex items-center gap-1.5 text-xs font-bold",
                            style: { color: r.accent },
                            children: r.external ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                              "Open ",
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 11 })
                            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                              "Read ",
                              /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 11, className: "group-hover:translate-x-0.5 transition-transform" })
                            ] })
                          }
                        )
                      ] })
                    ]
                  }
                );
                return /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, children: r.external ? /* @__PURE__ */ jsxRuntimeExports.jsx("a", { href: r.href, target: "_blank", rel: "noopener noreferrer", className: "block h-full", children: cardContent }) : /* @__PURE__ */ jsxRuntimeExports.jsx(distExports.Link, { to: r.href, className: "block h-full", children: cardContent }) }, r.label);
              }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-sm mb-5 mx-auto",
                    style: { color: "rgba(148,163,184,0.75)", maxWidth: "52ch" },
                    children: "The fastest way to verify any of this: run a free audit on your own URL. No signup, no card, same engine, real numbers."
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: "#hero-input",
                    onClick: (e) => {
                      e.preventDefault();
                      if (onAuditClick) onAuditClick();
                    },
                    className: "btn-shimmer-sweep inline-flex items-center gap-2 px-6 py-3.5 text-sm font-black text-white rounded-xl relative overflow-hidden",
                    style: {
                      background: "linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)",
                      boxShadow: "0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "absolute inset-0 pointer-events-none",
                          style: {
                            background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)",
                            backgroundSize: "200% 100%",
                            animation: "btn-shimmer 3.5s linear infinite"
                          },
                          "aria-hidden": "true"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 13, fill: "white", className: "relative z-10", "aria-hidden": "true" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10", children: "Analyze My Site Free →" })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-[11px] mt-4",
                    style: { color: "rgba(100,116,139,0.6)" },
                    children: "Once we have customer case studies with public URLs, this section will become real testimonials. We won't fake it in the meantime."
                  }
                )
              ] })
            ]
          }
        )
      ]
    }
  );
}
export {
  BuiltInOpenSection as default
};
