import { r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, X, T as TrendingUp, Z as Zap, S as Shield } from "./entry-server-UkJjmCYb.js";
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
const STORAGE_KEY = "scanora_exit_intent_dismissed";
const SCROLL_THRESHOLD = 0.55;
function ExitIntentModal({ onAuditClick }) {
  const [open, setOpen] = reactExports.useState(false);
  const firedRef = reactExports.useRef(false);
  reactExports.useEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY)) return;
    let scrollFired = false;
    function handleScroll() {
      if (firedRef.current || scrollFired) return;
      const scrolled = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);
      if (scrolled >= SCROLL_THRESHOLD) {
        scrollFired = true;
        setTimeout(() => {
          if (!firedRef.current) {
            firedRef.current = true;
            setOpen(true);
          }
        }, 800);
      }
    }
    function handleMouseLeave(e) {
      if (firedRef.current) return;
      if (e.clientY <= 5 && window.innerWidth >= 768) {
        firedRef.current = true;
        setOpen(true);
      }
    }
    window.addEventListener("scroll", handleScroll, { passive: true });
    document.addEventListener("mouseleave", handleMouseLeave);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);
  function dismiss() {
    setOpen(false);
    sessionStorage.setItem(STORAGE_KEY, "1");
  }
  function handleAudit() {
    dismiss();
    onAuditClick();
  }
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open]);
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.25 },
        className: "fixed inset-0 z-[60]",
        style: { background: "rgba(0,0,0,0.72)", backdropFilter: "blur(6px)" },
        onClick: dismiss
      },
      "backdrop"
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, scale: 0.92, y: 24 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.94, y: 16 },
        transition: { duration: 0.32, ease: "easeOut" },
        className: "fixed inset-0 z-[61] flex items-center justify-center px-4 pointer-events-none",
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "relative w-full max-w-md rounded-2xl p-8 pointer-events-auto",
            style: {
              background: "linear-gradient(160deg, #0d0f1e 0%, #080a14 100%)",
              border: "1px solid rgba(99,102,241,0.3)",
              boxShadow: "0 0 80px rgba(99,102,241,0.2), 0 24px 80px rgba(0,0,0,0.7)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "button",
                {
                  onClick: dismiss,
                  className: "absolute top-4 right-4 w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10",
                  style: { color: "rgba(148,163,184,0.4)" },
                  "aria-label": "Close",
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14 })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "absolute top-0 left-1/2 -translate-x-1/2 w-48 h-1 rounded-full",
                  style: { background: "linear-gradient(90deg, #6366F1, #a763f1)", filter: "blur(8px)" }
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "w-12 h-12 rounded-2xl flex items-center justify-center mb-5",
                  style: { background: "rgba(99,102,241,0.12)", border: "1px solid rgba(99,102,241,0.25)" },
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 22, style: { color: "#818cf8" } })
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "h3",
                {
                  className: "font-bold mb-2 leading-tight",
                  style: { fontSize: "1.45rem", letterSpacing: "-0.03em", color: "#f1f5f9" },
                  children: "Before you go — is your site losing rankings?"
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm mb-6 leading-relaxed", style: { color: "rgba(148,163,184,0.75)" }, children: [
                "Most sites we scan have critical issues their owners don't know about.",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#e2e8f0", fontWeight: 600 }, children: "Run a free audit in 30 seconds to 5 minutes" }),
                " ",
                "and find out exactly what's holding yours back."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "div",
                {
                  className: "flex items-center gap-4 mb-7 p-3.5 rounded-xl",
                  style: { background: "rgba(99,102,241,0.06)", border: "1px solid rgba(99,102,241,0.12)" },
                  children: [
                    { stat: "Real data", label: "Google Lighthouse" },
                    { stat: "30s–5m", label: "audit time" },
                    { stat: "$0", label: "to get started" }
                  ].map(({ stat, label }) => /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 text-center", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-bold", style: { color: "#a5b4fc" }, children: stat }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px]", style: { color: "#64748b" }, children: label })
                  ] }, stat))
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.button,
                {
                  whileHover: { scale: 1.04, boxShadow: "0 0 64px rgba(0,229,255,0.5), 0 0 32px rgba(99,102,241,0.45), 0 8px 40px rgba(0,0,0,0.5)" },
                  whileTap: { scale: 0.97 },
                  onClick: handleAudit,
                  className: "btn-shimmer-sweep w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl text-sm font-bold text-white mb-3 relative overflow-hidden",
                  style: {
                    background: "linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)",
                    boxShadow: "0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "span",
                      {
                        className: "absolute inset-0 pointer-events-none",
                        style: { background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)", backgroundSize: "200% 100%", animation: "btn-shimmer 3.5s linear infinite" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "white", className: "relative z-10" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10", children: "Analyze My Site Free →" })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center justify-center gap-3 flex-wrap", children: [
                { icon: Shield, text: "No card ever" },
                { icon: Zap, text: "No signup" },
                { icon: TrendingUp, text: "30s–5 min" }
              ].map(({ icon: Icon, text }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: "flex items-center gap-1.5 text-[11px]",
                  style: { color: "rgba(100,116,139,0.6)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 10, style: { color: "#6366F1" } }),
                    " ",
                    text
                  ]
                },
                text
              )) })
            ]
          }
        )
      },
      "modal"
    )
  ] }) });
}
export {
  ExitIntentModal as default
};
