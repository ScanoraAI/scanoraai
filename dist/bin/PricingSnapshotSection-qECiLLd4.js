import { j as jsxRuntimeExports, m as motion, d as Star, Z as Zap, C as CircleCheck, f as ArrowRight, t as siteClaims, S as Shield } from "./entry-server-CDVmJ33J.js";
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
function PricingSnapshotSection({
  onAuditClick
}) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      "aria-labelledby": "pricing-snapshot-heading",
      className: "relative py-20 overflow-hidden",
      style: { background: "linear-gradient(180deg, #060818 0%, #03040e 100%)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              backgroundImage: "linear-gradient(rgba(99,102,241,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.03) 1px, transparent 1px)",
              backgroundSize: "48px 48px"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              background: "radial-gradient(ellipse 70% 60% at 50% 50%, rgba(99,102,241,0.07) 0%, transparent 70%)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute top-0 inset-x-0 h-px",
            style: {
              background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.5), rgba(167,99,241,0.4), transparent)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 max-w-5xl mx-auto px-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 20 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.5 },
              className: "text-center mb-12",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest",
                    style: {
                      background: "rgba(99,102,241,0.1)",
                      border: "1px solid rgba(99,102,241,0.3)",
                      color: "#818cf8",
                      boxShadow: "0 0 20px rgba(99,102,241,0.12)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 11, fill: "currentColor" }),
                      " Simple, Transparent Pricing"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    id: "pricing-snapshot-heading",
                    className: "font-black text-white mb-4",
                    style: {
                      fontSize: "clamp(1.9rem, 3.5vw, 2.8rem)",
                      letterSpacing: "-0.04em",
                      lineHeight: 1.1
                    },
                    children: [
                      "Start free.",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          style: {
                            background: "linear-gradient(135deg, #6366f1, #a763f1)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                            backgroundClip: "text"
                          },
                          children: "Upgrade when ready."
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-sm leading-relaxed",
                    style: { color: "rgba(148,163,184,0.72)", maxWidth: "46ch", margin: "0 auto" },
                    children: "The full audit is always free — no card, no account. Pay only if you want us to do the work for you."
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-6 mb-8", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { opacity: 0, y: 28 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true },
                transition: { duration: 0.5, delay: 0.05 },
                whileHover: { y: -4 },
                className: "relative flex flex-col gap-6 p-8 rounded-2xl overflow-hidden",
                style: {
                  background: "rgba(255,255,255,0.025)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  backdropFilter: "blur(20px)",
                  boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
                  transition: "transform 0.2s ease"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-0 inset-x-0 h-px",
                      style: {
                        background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.5), transparent)"
                      }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full",
                        style: {
                          background: "rgba(0,229,255,0.08)",
                          border: "1px solid rgba(0,229,255,0.22)",
                          color: "#67e8f9"
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 9, fill: "currentColor" }),
                          " Free Audit"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "text-5xl font-black text-white mb-1",
                        style: { letterSpacing: "-0.05em" },
                        children: "$0"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", style: { color: "rgba(148,163,184,0.6)" }, children: "No card. No signup. Forever free." })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-3", children: [
                    { text: "Full Lighthouse audit (5-run median)", highlight: true },
                    { text: "18 verified sources cross-checked", highlight: true },
                    { text: "axe-core WCAG 2.1 AA accessibility", highlight: false },
                    { text: "SSL Labs · Mozilla Observatory · Safe Browsing", highlight: false },
                    { text: "AI-explained fixes per issue", highlight: false },
                    { text: "Copy-paste code snippets", highlight: false },
                    { text: "Shareable report link", highlight: false }
                  ].map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "li",
                    {
                      className: "flex items-center gap-3 text-sm",
                      style: { color: f.highlight ? "#e2e8f0" : "rgba(148,163,184,0.75)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          CircleCheck,
                          {
                            size: 15,
                            style: { color: "#22c55e", flexShrink: 0 }
                          }
                        ),
                        f.text
                      ]
                    },
                    f.text
                  )) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "button",
                    {
                      onClick: onAuditClick,
                      className: "mt-auto w-full py-4 rounded-xl text-sm font-black flex items-center justify-center gap-2",
                      style: {
                        background: "rgba(0,229,255,0.08)",
                        border: "1px solid rgba(0,229,255,0.3)",
                        color: "#67e8f9",
                        transition: "background 0.15s, border-color 0.15s, box-shadow 0.15s"
                      },
                      onMouseEnter: (e) => {
                        e.currentTarget.style.background = "rgba(0,229,255,0.14)";
                        e.currentTarget.style.borderColor = "rgba(0,229,255,0.55)";
                        e.currentTarget.style.boxShadow = "0 0 28px rgba(0,229,255,0.2)";
                      },
                      onMouseLeave: (e) => {
                        e.currentTarget.style.background = "rgba(0,229,255,0.08)";
                        e.currentTarget.style.borderColor = "rgba(0,229,255,0.3)";
                        e.currentTarget.style.boxShadow = "none";
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "currentColor" }),
                        "Run Free Audit Now",
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                      ]
                    }
                  )
                ]
              }
            ),
            /* @__PURE__ */ jsxRuntimeExports.jsxs(
              motion.div,
              {
                initial: { opacity: 0, y: 28 },
                whileInView: { opacity: 1, y: 0 },
                viewport: { once: true },
                transition: { duration: 0.5, delay: 0.12 },
                whileHover: { y: -4 },
                className: "relative flex flex-col gap-6 p-8 rounded-2xl overflow-hidden",
                style: {
                  background: "linear-gradient(145deg, rgba(99,102,241,0.12) 0%, rgba(4,5,16,0.98) 100%)",
                  border: "1px solid rgba(99,102,241,0.4)",
                  backdropFilter: "blur(20px)",
                  boxShadow: "0 0 60px rgba(99,102,241,0.12), 0 8px 40px rgba(0,0,0,0.5)",
                  transition: "transform 0.2s ease"
                },
                children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-0 inset-x-0 h-[2px] rounded-t-2xl",
                      style: {
                        background: "linear-gradient(90deg, transparent, #6366f1, #a763f1, #00e5ff, transparent)",
                        boxShadow: "0 0 12px rgba(99,102,241,0.5)"
                      }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "absolute top-5 right-5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest",
                      style: {
                        background: "linear-gradient(135deg, #6366f1, #a763f1)",
                        color: "#fff",
                        boxShadow: "0 0 20px rgba(99,102,241,0.5)"
                      },
                      children: "Most Popular"
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest mb-3 px-2.5 py-1 rounded-full",
                        style: {
                          background: "rgba(167,99,241,0.1)",
                          border: "1px solid rgba(167,99,241,0.3)",
                          color: "#c084fc"
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 9, fill: "currentColor" }),
                          " Managed AI Rebuild"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "text-4xl font-black text-white mb-1",
                        style: { letterSpacing: "-0.04em" },
                        children: [
                          "From",
                          " ",
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              style: {
                                background: "linear-gradient(135deg, #6366f1, #a763f1)",
                                WebkitBackgroundClip: "text",
                                WebkitTextFillColor: "transparent",
                                backgroundClip: "text"
                              },
                              children: "$499"
                            }
                          )
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm", style: { color: "rgba(148,163,184,0.6)" }, children: "One-time · No subscription · Delivered in days." })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-3", children: [
                    { text: "Everything in Free Audit", highlight: false },
                    { text: "Site Optimization ($499): top 10 issues fixed on your existing site", highlight: true },
                    { text: "Full Rebuild ($1,499): complete AI-powered rebuild from scratch", highlight: true },
                    { text: "SEO, speed & accessibility fixed — all CMS/tech stacks", highlight: true },
                    { text: "Delivered in days, not weeks", highlight: false },
                    { text: "Dedicated project manager", highlight: false },
                    { text: `+${siteClaims.guarantee.scoreImprovementPoints}pt Lighthouse score lift guaranteed (Managed Rebuild Plans Only)`, highlight: false }
                  ].map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "li",
                    {
                      className: "flex items-center gap-3 text-sm",
                      style: { color: f.highlight ? "#e2e8f0" : "rgba(148,163,184,0.75)" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          CircleCheck,
                          {
                            size: 15,
                            style: { color: "#a763f1", flexShrink: 0 }
                          }
                        ),
                        f.text
                      ]
                    },
                    f.text
                  )) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "a",
                    {
                      href: "/pricing",
                      className: "mt-auto w-full py-4 rounded-xl text-sm font-black text-center text-white flex items-center justify-center gap-2",
                      style: {
                        background: "linear-gradient(135deg, #6366f1, #a763f1)",
                        boxShadow: "0 0 32px rgba(99,102,241,0.45)",
                        textDecoration: "none",
                        transition: "box-shadow 0.15s"
                      },
                      onMouseEnter: (e) => {
                        e.currentTarget.style.boxShadow = "0 0 56px rgba(99,102,241,0.7)";
                      },
                      onMouseLeave: (e) => {
                        e.currentTarget.style.boxShadow = "0 0 32px rgba(99,102,241,0.45)";
                      },
                      children: [
                        "View Full Pricing",
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                      ]
                    }
                  )
                ]
              }
            )
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { opacity: 0, y: 12 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.45, delay: 0.25 },
              className: "flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-8 py-5 px-6 rounded-2xl",
              style: {
                background: "rgba(16,185,129,0.04)",
                border: "1px solid rgba(16,185,129,0.18)"
              },
              children: [
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 14 }), text: "Free audit always available", color: "#10b981" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 14 }), text: "No credit card required", color: "#10b981" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "currentColor" }), text: "Results in 30s to a few minutes", color: "#67e8f9" },
                { text: "+30pt lift guaranteed on managed rebuilds", color: "#a763f1" }
              ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-center gap-2 text-xs font-semibold",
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
        ] })
      ]
    }
  );
}
export {
  PricingSnapshotSection as default
};
