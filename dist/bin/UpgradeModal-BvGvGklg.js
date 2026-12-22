import { n as distExports, u as useCart, r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, X, o as Lock, C as CircleCheck, F as FileText, W as Wrench, S as Shield, p as CART_PRODUCTS } from "./entry-server-Bv6vjEUj.js";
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
import "node:dns/promises";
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
const fixPlanFeatures = [
  "Unlock every issue identified, with code fixes",
  "White-label client-ready PDF report export",
  "Raw JSON & PageSpeed diagnostic data",
  "Instant unlock — no password required"
];
const optimizationFeatures = [
  "Top 10 issues fixed directly by our team",
  "Speed & Core Web Vitals optimization",
  "SEO on-page fixes & mobile responsiveness",
  "Delivered in 5 business days with guarantee"
];
function scoreLabel(score) {
  if (score >= 80) return { text: "Good", color: "#10b981" };
  if (score >= 55) return { text: "Needs work", color: "#f59e0b" };
  return { text: "Critical issues", color: "#ef4444" };
}
function UpgradeModal({ open, onClose, auditScore, reportId }) {
  const navigate = distExports.useNavigate();
  const { clearCart, addItem, addToCart } = useCart();
  const label = auditScore !== void 0 ? scoreLabel(auditScore) : null;
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);
  const handleUnlockPdf = () => {
    clearCart();
    const product = CART_PRODUCTS["pro-fix-pdf"];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId
    });
    onClose();
    navigate(`/cart?express=1${reportId ? `&report=${encodeURIComponent(reportId)}` : ""}`);
  };
  const handleHireUs = () => {
    clearCart();
    const product = CART_PRODUCTS["starter-rebuild"];
    (addItem || addToCart)({
      id: product.id,
      name: product.name,
      price: product.price,
      currency: product.currency,
      priceId: product.priceId
    });
    onClose();
    navigate(`/cart?express=1${reportId ? `&report=${encodeURIComponent(reportId)}` : ""}`);
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        onClick: onClose,
        className: "fixed inset-0 z-50",
        style: { background: "rgba(0,0,0,0.82)", backdropFilter: "blur(8px)" }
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
            style: { background: "#080B11", borderColor: "rgba(0,229,255,0.35)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "absolute -top-12 left-1/2 -translate-x-1/2 w-64 h-32 rounded-full pointer-events-none",
                  style: { background: "radial-gradient(ellipse, rgba(0,229,255,0.2), transparent)", filter: "blur(30px)" }
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: onClose,
                  className: "absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-white/5 transition-colors z-10",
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
                        style: { background: "linear-gradient(135deg, #00F2FE, #6366F1, #A855F7)" },
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 14, className: "text-white" })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#00e5ff" }, children: "Unlock Report & Fixes" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-white mb-1.5", children: "Unlock All Fixes + White-Label PDF Export" }),
                  label && auditScore !== void 0 ? /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-gray-400", children: [
                    "Your site scored",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "font-semibold", style: { color: label.color }, children: [
                      auditScore,
                      "/100 — ",
                      label.text
                    ] }),
                    ".",
                    " ",
                    "Unlock the full action plan with copy-paste code snippets, or hire us to fix it for you."
                  ] }) : /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-gray-400", children: "Unlock every issue identified and PDF export for $9, or let our engineering team optimize your site." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 mb-6", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "rounded-xl border p-4 relative",
                      style: {
                        borderColor: "rgba(0,229,255,0.45)",
                        background: "linear-gradient(135deg, rgba(0,229,255,0.1), rgba(99,102,241,0.06))"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute -top-2 right-3 px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider text-white",
                            style: { background: "linear-gradient(135deg, #00F2FE, #A855F7)" },
                            children: "POPULAR"
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#00e5ff" }, children: "Self-Serve" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-black text-white", children: "$9" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mb-2 leading-snug", style: { color: "#94a3b8" }, children: "Full Fix Plan + White-Label PDF Export (₹699)." }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: fixPlanFeatures.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11, style: { color: "#00e5ff", flexShrink: 0, marginTop: 2 } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] leading-snug text-gray-300", children: f })
                        ] }, f)) })
                      ]
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    "div",
                    {
                      className: "rounded-xl border p-4",
                      style: {
                        borderColor: "rgba(16,185,129,0.3)",
                        background: "linear-gradient(135deg, rgba(16,185,129,0.08), rgba(5,150,105,0.03))"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-bold uppercase tracking-wider", style: { color: "#6ee7b7" }, children: "Done For You" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-black text-white", children: "$499" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mb-2 leading-snug", style: { color: "#94a3b8" }, children: "We fix top 10 issues on your existing site." }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "space-y-1", children: optimizationFeatures.map((f) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-1.5", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 11, style: { color: "#10b981", flexShrink: 0, marginTop: 2 } }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] leading-snug text-gray-300", children: f })
                        ] }, f)) })
                      ]
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: handleUnlockPdf,
                    className: "w-full flex items-center justify-center gap-2 py-3.5 rounded-xl text-sm font-black text-white mb-2.5 transition-all",
                    style: {
                      background: "linear-gradient(135deg, #00F2FE 0%, #6366F1 50%, #A855F7 100%)",
                      boxShadow: "0 0 25px rgba(0,242,254,0.35)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(FileText, { size: 14 }),
                      " Unlock All Fixes + PDF ($9) →"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "button",
                  {
                    onClick: handleHireUs,
                    className: "w-full flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold transition-all text-gray-300 hover:text-white",
                    style: { background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.12)" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Wrench, { size: 13, style: { color: "#6ee7b7" } }),
                      " Or Hire Us to Fix Everything ($499) →"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-center gap-2 mt-4 text-[11px] text-gray-500", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 12, style: { color: "#10b981" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: "Instant Razorpay checkout · No password required" })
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
