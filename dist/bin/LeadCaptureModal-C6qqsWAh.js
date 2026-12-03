import { r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, X, t as Mail, l as TriangleAlert, a as ArrowRight, P as ShieldCheck } from "./entry-server-C36eRJ2r.js";
import { aV as objectType, aW as stringType } from "../server.bundle.mjs";
import "util";
import "crypto";
import "async_hooks";
import "stream";
import "better-auth/react";
import "fs";
import "tty";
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
import "node:querystring";
import "node:buffer";
import "node:net";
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
const formSchema = objectType({
  email: stringType().email("Please enter a valid email address"),
  url: stringType(),
  // Honeypot field - must be empty
  website: stringType().max(0, "Spam detected")
});
function LeadCaptureModal({ open, onClose, url, source = "audit-report", onSuccess }) {
  const [email, setEmail] = reactExports.useState("");
  const [optInTips, setOptInTips] = reactExports.useState(true);
  const [honeypot, setHoneypot] = reactExports.useState("");
  const [error, setError] = reactExports.useState(null);
  const [loading, setLoading] = reactExports.useState(false);
  const [submitted, setSubmitted] = reactExports.useState(false);
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);
  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    const result = formSchema.safeParse({ email, url, website: honeypot });
    if (!result.success) {
      if (honeypot) {
        setSubmitted(true);
        if (onSuccess) setTimeout(onSuccess, 1e3);
        return;
      }
      setError(result.error.errors[0].message);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), url, optInTips, source })
      });
      if (!res.ok) throw new Error("Network response was not ok");
      setSubmitted(true);
      if (onSuccess) {
        setTimeout(onSuccess, 1500);
      }
    } catch (err) {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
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
            className: "relative w-full max-w-md rounded-2xl border pointer-events-auto overflow-hidden shadow-2xl",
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
              /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative z-10 p-7", children: !submitted ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "mb-6 text-center", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "mx-auto w-12 h-12 rounded-2xl flex items-center justify-center mb-4",
                      style: { background: "linear-gradient(135deg, rgba(99,102,241,0.1), rgba(167,99,241,0.1))", border: "1px solid rgba(99,102,241,0.2)" },
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { size: 24, className: "text-indigo-400" })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-white mb-2", children: "Get the Fix Guide" }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm text-muted-foreground", children: [
                    "Enter your email to see exactly how to fix the issues on ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { className: "text-slate-200", children: url.replace(/^https?:\/\//, "") }),
                    " or to have our experts do it for you."
                  ] })
                ] }),
                error && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center gap-2 p-3 rounded-lg mb-4 text-sm",
                    style: { background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)", color: "#fca5a5" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 14, className: "flex-shrink-0" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: error })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "flex flex-col gap-4", noValidate: true, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { position: "absolute", left: "-9999px" }, "aria-hidden": "true", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "website-url", children: "Leave this field empty" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        id: "website-url",
                        name: "website-url",
                        type: "text",
                        tabIndex: -1,
                        value: honeypot,
                        onChange: (e) => setHoneypot(e.target.value)
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("label", { htmlFor: "email", className: "block text-xs font-semibold text-slate-300 mb-1.5 ml-1", children: "Work Email" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        id: "email",
                        type: "email",
                        placeholder: "you@company.com",
                        value: email,
                        onChange: (e) => setEmail(e.target.value),
                        disabled: loading,
                        required: true,
                        className: "w-full h-11 px-4 rounded-xl text-sm outline-none transition-all disabled:opacity-50",
                        style: {
                          background: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          color: "#f1f5f9"
                        }
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("label", { className: "flex items-start gap-2 mt-2 cursor-pointer", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-0.5", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "input",
                      {
                        type: "checkbox",
                        checked: optInTips,
                        onChange: (e) => setOptInTips(e.target.checked),
                        className: "w-4 h-4 rounded border-slate-700 bg-slate-900/50 text-indigo-500 focus:ring-indigo-500/50"
                      }
                    ) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-slate-400 leading-tight", children: "Send me weekly optimization tips and exclusive offers (you can unsubscribe at any time)." })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "submit",
                      disabled: loading || !email,
                      className: "w-full flex items-center justify-center gap-2 h-11 mt-2 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed",
                      style: { background: "linear-gradient(135deg, #6366F1, #a763f1)", boxShadow: "0 0 20px rgba(99,102,241,0.25)" },
                      children: loading ? "Processing..." : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                        "Continue to Solutions ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                      ] })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-center text-slate-500 mt-4 px-4 leading-relaxed", children: "By continuing, you agree to our Terms of Service and Privacy Policy. We will never share your data." })
              ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  initial: { opacity: 0, scale: 0.95 },
                  animate: { opacity: 1, scale: 1 },
                  className: "text-center py-6",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "mx-auto w-14 h-14 rounded-full flex items-center justify-center mb-5",
                        style: { background: "rgba(16, 185, 129, 0.1)", border: "1px solid rgba(16, 185, 129, 0.2)" },
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(ShieldCheck, { size: 28, style: { color: "#10b981" } })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h2", { className: "text-xl font-bold text-white mb-2", children: "Access Granted" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm text-slate-400 mb-6", children: "Redirecting to your solutions..." })
                  ]
                }
              ) })
            ]
          }
        )
      },
      "modal"
    )
  ] }) });
}
export {
  LeadCaptureModal as default
};
