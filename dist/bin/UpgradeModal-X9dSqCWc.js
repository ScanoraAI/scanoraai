import { r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, X, W as Wrench, C as CircleCheck, S as Shield, p as distExports, b as ArrowRight, H as HeartHandshake } from "./entry-server-B2oiggKO.js";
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
import "better-auth";
import "better-auth/adapters/drizzle";
import "http";
import "https";
import "assert";
import "http2";
import "child_process";
import "module";
import "node:tls";
import "async_hooks";
import "better-auth/react";
const optimizationFeatures = [
  "Top 10 issues fixed on your existing site",
  "No rebuild — site stays as it is, just better",
  "SEO + performance + mobile fixes",
  "Delivered in 5 business days",
  "One round of revisions"
];
const rebuildFeatures = [
  "Full site rebuild from scratch",
  "Every issue fixed — nothing skipped",
  "Core Web Vitals fully optimised",
  "Accessibility (WCAG 2.1 AA)",
  "Launch assistance + 30-day support"
];
function scoreLabel(score) {
  if (score >= 80) return { text: "Good", color: "#10b981" };
  if (score >= 55) return { text: "Needs work", color: "#f59e0b" };
  return { text: "Critical issues", color: "#ef4444" };
}
function UpgradeModal({ open, onClose, auditScore, onRebuild: _onRebuild }) {
  const label = auditScore !== void 0 ? scoreLabel(auditScore) : null;
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        onClick: onClose,
        className: "fixed inset-0 z-50",
        style: { background: "rgba(0,0,0,0.78)", backdropFilter: "blur(6px)" }
      },
      "backdrop"
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, scale: 0.93, y: 24 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.93, y: 24 },
        transition: { duration: 0.22, ease: "easeOut" },
        className: "fixed inset-0 z-50 flex items-center justify-center px-4 pointer-events-none",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "relative w-full max-w-lg rounded-2xl border pointer-events-auto overflow-hidden",
            style: { background: "#0d0f1a", borderColor: "rgba(99,102,241,0.3)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full pointer-events-none",
                  style: { background: "radial-gradient(ellipse, rgba(99,102,241,0.2), transparent)", filter: "blur(30px)" }
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: onClose,
                  className: "absolute top-4 right-4 p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-colors z-10",
                  "aria-label": "Close",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 16 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 p-7", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-3", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "w-8 h-8 rounded-xl flex items-center justify-center",
                        style: { background: "linear-gradient(135deg, #6366F1, #a763f1)" },
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { size: 14, className: "text-white" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold uppercase tracking-wider", style: { color: "#818cf8" }, children: "Done For You" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-white mb-1.5", children: "Two Ways We Can Fix It For You" }),
                  label && auditScore !== void 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-muted-foreground", children: [
                    "Your site scored",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold", style: { color: label.color }, children: [
                      auditScore,
                      "/100 — ",
                      label.text
                    ] }),
                    ".",
                    " ",
                    "Pick the path that fits — optimize what you have, or rebuild from scratch."
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-muted-foreground", children: "Optimize your existing site, or rebuild it from scratch — you choose. No developer needed." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "rounded-xl border p-4",
                      style: { borderColor: "rgba(129,140,248,0.3)", background: "linear-gradient(135deg, rgba(99,102,241,0.08), rgba(99,102,241,0.02))" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#818cf8" }, children: "Site Optimization" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-bold text-white", children: "$499" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] mb-3 leading-snug", style: { color: "rgba(148,163,184,0.85)" }, children: [
                          "We ",
                          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "improve your existing site" }),
                          " — top issues fixed, no rebuild."
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-1", children: optimizationFeatures.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11, style: { color: "#10b981", flexShrink: 0, marginTop: 2 } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] leading-snug text-foreground", children: f })
                        ] }, f)) })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "rounded-xl border p-4 relative",
                      style: { borderColor: "rgba(192,132,252,0.4)", background: "linear-gradient(135deg, rgba(167,99,241,0.12), rgba(192,132,252,0.04))" },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -top-2 right-3 px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider",
                            style: { background: "linear-gradient(135deg, #a763f1, #c084fc)", color: "white" },
                            children: "Best Value"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-3", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#c084fc" }, children: "Full Rebuild" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-bold text-white", children: "$1,499" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[11px] mb-3 leading-snug", style: { color: "rgba(148,163,184,0.85)" }, children: [
                          "We ",
                          /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "rebuild from scratch" }),
                          " — every issue resolved."
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 gap-1", children: rebuildFeatures.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11, style: { color: "#10b981", flexShrink: 0, marginTop: 2 } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] leading-snug text-foreground", children: f })
                        ] }, f)) })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-4 px-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 12, style: { color: "#10b981" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "No payment now · See full pricing and get started on the next page" })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  distExports.Link,
                  {
                    to: "/pricing",
                    onClick: onClose,
                    className: "w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-bold text-white mb-2 transition-all hover:opacity-90",
                    style: { background: "linear-gradient(135deg, #6366F1, #a763f1)", boxShadow: "0 0 20px rgba(99,102,241,0.3)" },
                    children: [
                      "Compare Both & Get Started ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  distExports.Link,
                  {
                    to: "/pricing",
                    onClick: onClose,
                    className: "w-full flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold mb-3 transition-all hover:opacity-80",
                    style: { color: "#818cf8", background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.2)" },
                    children: "View all plans & pricing"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between px-1", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(HeartHandshake, { size: 12, style: { color: "#a763f1" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground", children: "Need ongoing management?" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    distExports.Link,
                    {
                      to: "/pricing",
                      onClick: onClose,
                      className: "text-xs font-semibold transition-colors hover:opacity-80",
                      style: { color: "#a763f1" },
                      children: "Business Growth plan →"
                    }
                  )
                ] })
              ] })
            ]
          }
        )
      },
      "modal"
    )
  ] }) });
}
export {
  UpgradeModal as default
};
