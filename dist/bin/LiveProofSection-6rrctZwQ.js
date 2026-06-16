import { j as jsxRuntimeExports, m as motion, Z as Zap, E as ExternalLink, p as RefreshCw, a as ArrowRight } from "./entry-server-B1nACqqX.js";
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
const PROOF_SITES = [
  {
    name: "web.dev",
    url: "https://web.dev",
    displayUrl: "web.dev",
    scoreHint: "Google's own perf guide",
    color: "#34A853",
    note: "Google's web performance reference site"
  },
  {
    name: "github.com",
    url: "https://github.com",
    displayUrl: "github.com",
    scoreHint: "High-traffic SaaS",
    color: "#6e40c9",
    note: "World's largest code host"
  },
  {
    name: "shopify.com",
    url: "https://shopify.com",
    displayUrl: "shopify.com",
    scoreHint: "E-commerce platform",
    color: "#96bf48",
    note: "Leading e-commerce platform"
  },
  {
    name: "nytimes.com",
    url: "https://nytimes.com",
    displayUrl: "nytimes.com",
    scoreHint: "High-traffic media",
    color: "#000000",
    note: "Major news publisher"
  },
  {
    name: "stripe.com",
    url: "https://stripe.com",
    displayUrl: "stripe.com",
    scoreHint: "Fintech leader",
    color: "#635bff",
    note: "Payments infrastructure"
  }
];
function LiveProofSection({ onAuditClick }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      className: "py-16 relative overflow-hidden",
      style: { background: "linear-gradient(180deg, #04060f 0%, #060818 100%)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 pointer-events-none dot-grid opacity-10" }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "container mx-auto max-w-5xl px-4 relative z-10", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 20 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true, margin: "-40px" },
              transition: { duration: 0.5, ease: "easeOut" },
              className: "text-center mb-10",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "section-label-glow mb-4 inline-flex items-center gap-1.5",
                    style: { color: "#10b981", background: "rgba(16,185,129,0.08)", border: "1px solid rgba(16,185,129,0.22)" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 10, fill: "currentColor" }),
                      "Live Proof — Real Audits, Real Sites"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "font-black tracking-tight leading-tight mb-3",
                    style: { fontSize: "clamp(1.6rem, 3.5vw, 2.4rem)", letterSpacing: "-0.04em", color: "#f1f5f9" },
                    children: [
                      "Don't take our word for it.",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                        background: "linear-gradient(135deg, #10b981 0%, #00e5ff 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text"
                      }, children: "Verify the scores yourself." })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm leading-relaxed mx-auto", style: { color: "rgba(148,163,184,0.6)", maxWidth: "52ch" }, children: [
                  "Click any site below to run a live audit right now — then open",
                  " ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "a",
                    {
                      href: "https://pagespeed.web.dev",
                      target: "_blank",
                      rel: "noopener noreferrer",
                      className: "underline",
                      style: { color: "#818cf8" },
                      children: "pagespeed.web.dev"
                    }
                  ),
                  " ",
                  "with the same URL. The numbers will match within ±5 points (normal run-to-run variance)."
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3 mb-8", children: PROOF_SITES.map((site, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.a,
            {
              href: `/?url=${encodeURIComponent(site.url)}`,
              initial: { opacity: 0, y: 16 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.4, delay: i * 0.07, ease: "easeOut" },
              whileHover: { scale: 1.04, y: -2 },
              whileTap: { scale: 0.97 },
              className: "flex flex-col items-center gap-2 p-4 rounded-2xl text-center group",
              style: {
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                textDecoration: "none",
                transition: "border-color 0.15s, background 0.15s",
                cursor: "pointer"
              },
              onMouseEnter: (e) => {
                e.currentTarget.style.borderColor = `${site.color}40`;
                e.currentTarget.style.background = `${site.color}08`;
              },
              onMouseLeave: (e) => {
                e.currentTarget.style.borderColor = "rgba(255,255,255,0.07)";
                e.currentTarget.style.background = "rgba(255,255,255,0.03)";
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-black", style: { color: "#e2e8f0", letterSpacing: "-0.02em" }, children: site.displayUrl }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[9px] font-medium leading-tight", style: { color: "rgba(148,163,184,0.5)" }, children: site.scoreHint }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-1 text-[9px] font-bold mt-1 opacity-0 group-hover:opacity-100 transition-opacity",
                    style: { color: site.color === "#000000" ? "#818cf8" : site.color },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 8 }),
                      "Audit now",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 7 })
                    ]
                  }
                )
              ]
            },
            site.url
          )) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0 },
              whileInView: { opacity: 1 },
              viewport: { once: true },
              transition: { delay: 0.4, duration: 0.5 },
              className: "flex flex-col sm:flex-row items-center justify-between gap-4 px-5 py-4 rounded-2xl",
              style: {
                background: "rgba(99,102,241,0.04)",
                border: "1px solid rgba(99,102,241,0.15)"
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-3", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(RefreshCw, { size: 14, className: "flex-shrink-0 mt-0.5", style: { color: "#818cf8" } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs leading-relaxed", style: { color: "rgba(148,163,184,0.6)" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-bold", style: { color: "#cbd5e1" }, children: "How to verify:" }),
                    " ",
                    "Click a site above → wait for the audit → note the Performance score → open",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "a",
                      {
                        href: "https://pagespeed.web.dev",
                        target: "_blank",
                        rel: "noopener noreferrer",
                        className: "underline",
                        style: { color: "#818cf8" },
                        children: "pagespeed.web.dev"
                      }
                    ),
                    " ",
                    "with the same URL → compare. Scores match within ±5 pts (5-run median vs single run)."
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.button,
                  {
                    onClick: onAuditClick,
                    whileHover: { scale: 1.04 },
                    whileTap: { scale: 0.97 },
                    className: "flex-shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black text-white",
                    style: {
                      background: "linear-gradient(135deg, #6366F1, #a763f1)",
                      boxShadow: "0 0 24px rgba(99,102,241,0.35)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11, fill: "white" }),
                      "Audit your site",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 11 })
                    ]
                  }
                )
              ]
            }
          )
        ] })
      ]
    }
  );
}
export {
  LiveProofSection as default
};
