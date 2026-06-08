import { x as useMobile, y as useReducedMotion, j as jsxRuntimeExports, m as motion, Z as Zap, C as CircleCheck, z as ExternalLink, i as distExports, S as Shield } from "./entry-server-BQRDgYUj.js";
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
const SOURCES = [
  {
    name: "Google Lighthouse",
    desc: "Performance, SEO, Accessibility & Best Practices scores via 5-run PSI median.",
    color: "#4285F4",
    border: "rgba(66,133,244,0.28)",
    bg: "rgba(66,133,244,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 2L8 8h8L12 2z", fill: "#F4B400" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 8H4l4 6h8l4-6H8z", fill: "#4285F4" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 14l-2 8h12l-2-8H8z", fill: "#0F9D58" })
    ] })
  },
  {
    name: "PageSpeed Insights",
    desc: "Google's official API — live, fresh data every scan. Never cached.",
    color: "#34A853",
    border: "rgba(52,168,83,0.28)",
    bg: "rgba(52,168,83,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "10", stroke: "#4285F4", strokeWidth: "1.5", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 6v6l4 2", stroke: "#34A853", strokeWidth: "2", strokeLinecap: "round" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2", fill: "#EA4335" })
    ] })
  },
  {
    name: "Chrome UX Report (CrUX)",
    desc: "Real-world Core Web Vitals from actual Chrome users — field data, not lab.",
    color: "#00e5ff",
    border: "rgba(0,229,255,0.28)",
    bg: "rgba(0,229,255,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9", stroke: "#00e5ff", strokeWidth: "1.5", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3v9l6 3", stroke: "#00e5ff", strokeWidth: "1.5", strokeLinecap: "round" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "2.5", fill: "#00e5ff", opacity: "0.6" })
    ] })
  },
  {
    name: "axe-core (WCAG 2.1 AA)",
    desc: "Industry-standard accessibility engine used by Microsoft, Google, and Deque.",
    color: "#ec4899",
    border: "rgba(236,72,153,0.28)",
    bg: "rgba(236,72,153,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "6", r: "2", fill: "#ec4899" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M5 10h14M12 10v6m-3 4l3-4 3 4", stroke: "#ec4899", strokeWidth: "2", strokeLinecap: "round", fill: "none" })
    ] })
  },
  {
    name: "SSL Labs (TLS Grade)",
    desc: "Qualys SSL Labs A–F certificate and TLS configuration grade.",
    color: "#10b981",
    border: "rgba(16,185,129,0.28)",
    bg: "rgba(16,185,129,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "5", y: "11", width: "14", height: "9", rx: "1.5", stroke: "#10b981", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M8 11V7a4 4 0 0 1 8 0v4", stroke: "#10b981", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "15.5", r: "1.2", fill: "#10b981" })
    ] })
  },
  {
    name: "Mozilla Observatory",
    desc: "HTTP security headers grade — HSTS, CSP, X-Frame-Options, and more.",
    color: "#f59e0b",
    border: "rgba(245,158,11,0.28)",
    bg: "rgba(245,158,11,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 2L4 6v6c0 4.5 3.4 8.7 8 10 4.6-1.3 8-5.5 8-10V6l-8-4z", stroke: "#f59e0b", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 12l2 2 4-4", stroke: "#f59e0b", strokeWidth: "1.6", strokeLinecap: "round", fill: "none" })
    ] })
  },
  {
    name: "W3C HTML Validator",
    desc: "Official W3C markup validation — catches broken HTML that hurts SEO.",
    color: "#005A9C",
    border: "rgba(0,90,156,0.35)",
    bg: "rgba(0,90,156,0.1)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsx("svg", { width: "28", height: "20", viewBox: "0 0 56 32", fill: "none", children: /* @__PURE__ */ jsxRuntimeExports.jsx("text", { x: "0", y: "24", fontFamily: "Georgia,serif", fontWeight: "700", fontSize: "26", fill: "#005A9C", children: "W3C" }) })
  },
  {
    name: "Google Safe Browsing",
    desc: "Malware, phishing, and deceptive content detection via Google Safe Browsing API.",
    color: "#6366F1",
    border: "rgba(99,102,241,0.28)",
    bg: "rgba(99,102,241,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3l8 4v5c0 4.5-3.4 8.5-8 10-4.6-1.5-8-5.5-8-10V7l8-4z", stroke: "#6366F1", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M9 12l2 2 4-4", stroke: "#6366F1", strokeWidth: "1.6", strokeLinecap: "round", fill: "none" })
    ] })
  },
  {
    name: "Website Carbon",
    desc: "CO₂ emissions per page view — sustainability score for eco-conscious brands.",
    color: "#22c55e",
    border: "rgba(34,197,94,0.28)",
    bg: "rgba(34,197,94,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 3c-4 4-7 7-7 11a7 7 0 0 0 14 0c0-4-3-7-7-11z", stroke: "#22c55e", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 9v8", stroke: "#22c55e", strokeWidth: "1.6", strokeLinecap: "round" })
    ] })
  },
  {
    name: "Wappalyzer (Tech Stack)",
    desc: "Fingerprints 3,000+ technologies — CMS, frameworks, analytics, CDN, and more.",
    color: "#fbbf24",
    border: "rgba(251,191,36,0.28)",
    bg: "rgba(251,191,36,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "3", width: "7", height: "7", rx: "1", stroke: "#fbbf24", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "3", width: "7", height: "7", rx: "1", stroke: "#fbbf24", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "14", width: "7", height: "7", rx: "1", stroke: "#fbbf24", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "14", y: "14", width: "7", height: "7", rx: "1", stroke: "#fbbf24", strokeWidth: "1.6", fill: "none" })
    ] })
  },
  {
    name: "DNS Health (DoH)",
    desc: "SPF, DMARC, MX, CAA record validation via Cloudflare & Google DNS-over-HTTPS.",
    color: "#60a5fa",
    border: "rgba(96,165,250,0.28)",
    bg: "rgba(96,165,250,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "5", width: "18", height: "5", rx: "1", stroke: "#60a5fa", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "14", width: "18", height: "5", rx: "1", stroke: "#60a5fa", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "7", cy: "7.5", r: "0.8", fill: "#60a5fa" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "7", cy: "16.5", r: "0.8", fill: "#60a5fa" })
    ] })
  },
  {
    name: "Wayback Machine",
    desc: "Domain age and change cadence from the Internet Archive — trust signals for SEO.",
    color: "#fb923c",
    border: "rgba(251,146,60,0.28)",
    bg: "rgba(251,146,60,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "12", cy: "12", r: "9", stroke: "#fb923c", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M12 6v6l4 2", stroke: "#fb923c", strokeWidth: "1.6", strokeLinecap: "round", fill: "none" })
    ] })
  },
  {
    name: "Schema.org Validator",
    desc: "In-house JSON-LD structured data parser — catches invalid rich-result markup.",
    color: "#c084fc",
    border: "rgba(192,132,252,0.28)",
    bg: "rgba(192,132,252,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 7l8-4 8 4-8 4-8-4z", stroke: "#c084fc", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M4 12l8 4 8-4M4 17l8 4 8-4", stroke: "#c084fc", strokeWidth: "1.6", fill: "none" })
    ] })
  },
  {
    name: "Robots.txt + Sitemap",
    desc: "Deep parse of crawl directives and sitemap structure — finds indexation blockers.",
    color: "#34d399",
    border: "rgba(52,211,153,0.28)",
    bg: "rgba(52,211,153,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3 6l9-3 9 3v3l-9 3-9-3V6z", stroke: "#34d399", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3 12l9 3 9-3M3 18l9 3 9-3", stroke: "#34d399", strokeWidth: "1.6", fill: "none" })
    ] })
  },
  {
    name: "Image Weight Audit",
    desc: "Detects oversized, uncompressed, or wrong-format images dragging down LCP.",
    color: "#f472b6",
    border: "rgba(244,114,182,0.28)",
    bg: "rgba(244,114,182,0.07)",
    verified: true,
    icon: /* @__PURE__ */ jsxRuntimeExports.jsxs("svg", { width: "20", height: "20", viewBox: "0 0 24 24", fill: "none", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx("rect", { x: "3", y: "4", width: "18", height: "16", rx: "2", stroke: "#f472b6", strokeWidth: "1.6", fill: "none" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("circle", { cx: "9", cy: "10", r: "1.6", fill: "#f472b6" }),
      /* @__PURE__ */ jsxRuntimeExports.jsx("path", { d: "M3 17l5-5 4 4 3-3 6 6", stroke: "#f472b6", strokeWidth: "1.6", fill: "none" })
    ] })
  }
];
const PROBES = [
  {
    name: "JS-Shell Detection",
    desc: "Detects JavaScript-rendered pages that return empty HTML to crawlers.",
    color: "#a3e635",
    border: "rgba(163,230,53,0.28)",
    bg: "rgba(163,230,53,0.07)"
  },
  {
    name: "Rendered Meta Extraction",
    desc: "Headless extraction of post-JS title, description, and OG tags.",
    color: "#67e8f9",
    border: "rgba(103,232,249,0.28)",
    bg: "rgba(103,232,249,0.07)"
  },
  {
    name: "TLS Certificate Chain",
    desc: "In-process TLS handshake inspection — catches expired or misconfigured certs.",
    color: "#818cf8",
    border: "rgba(129,140,248,0.28)",
    bg: "rgba(129,140,248,0.07)"
  }
];
function EngineTransparencySection() {
  const isMobile = useMobile();
  const prefersReducedMotion = useReducedMotion();
  const fadeUp = prefersReducedMotion ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } } : {
    hidden: { opacity: 0, y: isMobile ? 12 : 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: isMobile ? 0.3 : 0.5, ease: "easeOut" }
    }
  };
  const stagger = {
    hidden: {},
    visible: {
      transition: {
        staggerChildren: prefersReducedMotion ? 0 : isMobile ? 0.04 : 0.06
      }
    }
  };
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "engine",
      className: "relative py-20 overflow-hidden",
      style: { background: "linear-gradient(180deg, #07091a 0%, #060818 100%)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              backgroundImage: "linear-gradient(rgba(0,229,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.025) 1px, transparent 1px)",
              backgroundSize: "60px 60px"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[500px] rounded-full",
              style: {
                background: "radial-gradient(ellipse, rgba(0,229,255,0.06) 0%, transparent 70%)",
                filter: "blur(80px)"
              }
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "absolute top-0 right-1/4 w-[400px] h-[300px] rounded-full",
              style: {
                background: "radial-gradient(ellipse, rgba(99,102,241,0.08) 0%, transparent 70%)",
                filter: "blur(60px)"
              }
            }
          )
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute top-0 inset-x-0 h-px",
            style: {
              background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.4), transparent)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "relative z-10 max-w-7xl mx-auto px-6", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            variants: stagger,
            initial: "hidden",
            whileInView: "visible",
            viewport: { once: true, margin: "-60px" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-14", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest",
                    style: {
                      color: "#00e5ff",
                      background: "rgba(0,229,255,0.08)",
                      border: "1px solid rgba(0,229,255,0.28)",
                      boxShadow: "0 0 20px rgba(0,229,255,0.12)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11, fill: "currentColor" }),
                      " Under the Hood"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "font-black text-white mb-4",
                    style: {
                      fontSize: "clamp(1.9rem, 3.8vw, 3rem)",
                      letterSpacing: "-0.045em",
                      lineHeight: 1.05
                    },
                    children: [
                      "The Most Accurate",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          style: {
                            background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #a763f1 100%)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent",
                            backgroundClip: "text",
                            filter: "drop-shadow(0 0 20px rgba(0,229,255,0.4))"
                          },
                          children: "Audit Engine"
                        }
                      ),
                      " ",
                      "Ever Built"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-sm leading-relaxed mx-auto mb-5",
                    style: { color: "rgba(148,163,184,0.7)", maxWidth: "56ch" },
                    children: "18 verified sources — 10 third-party APIs + 5 in-house parsers + 3 in-process probes. Every result is independently verifiable. No black boxes."
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold",
                    style: {
                      background: "rgba(16,185,129,0.07)",
                      border: "1px solid rgba(16,185,129,0.25)",
                      color: "#6ee7b7"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 12, style: { color: "#10b981" } }),
                      "Every result is transparent — verify it yourself on",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "a",
                        {
                          href: "https://pagespeed.web.dev",
                          target: "_blank",
                          rel: "noopener noreferrer",
                          className: "underline underline-offset-2 hover:opacity-80",
                          style: { color: "#34d399" },
                          children: "pagespeed.web.dev"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 10, style: { color: "#34d399" } })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.div,
                {
                  variants: fadeUp,
                  className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 mb-8",
                  children: SOURCES.map((src) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      whileHover: { y: -3, scale: 1.01 },
                      className: "relative flex flex-col gap-3 p-4 rounded-xl",
                      style: {
                        background: src.bg,
                        border: `1px solid ${src.border}`,
                        backdropFilter: "blur(12px)",
                        transition: "transform 0.18s ease"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start justify-between gap-2", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                              style: {
                                background: "rgba(0,0,0,0.3)",
                                border: `1px solid ${src.border}`
                              },
                              children: src.icon
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full flex-shrink-0",
                              style: {
                                background: "rgba(16,185,129,0.12)",
                                border: "1px solid rgba(16,185,129,0.3)",
                                color: "#10b981"
                              },
                              children: "Verified"
                            }
                          )
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "text-xs font-bold mb-1",
                              style: { color: src.color, letterSpacing: "-0.01em" },
                              children: src.name
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "div",
                            {
                              className: "text-[11px] leading-relaxed",
                              style: { color: "rgba(148,163,184,0.65)" },
                              children: src.desc
                            }
                          )
                        ] })
                      ]
                    },
                    src.name
                  ))
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-10", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "text-[10px] font-black uppercase tracking-widest mb-3 text-center",
                    style: { color: "rgba(148,163,184,0.4)" },
                    children: "+ 3 In-Process Probes (no external API required)"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3", children: PROBES.map((p) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-center gap-3 p-4 rounded-xl",
                    style: {
                      background: p.bg,
                      border: `1px solid ${p.border}`
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "w-2 h-2 rounded-full flex-shrink-0",
                          style: {
                            background: p.color,
                            boxShadow: `0 0 8px ${p.color}`
                          }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "text-xs font-bold mb-0.5",
                            style: { color: p.color },
                            children: p.name
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "text-[11px] leading-relaxed",
                            style: { color: "rgba(148,163,184,0.6)" },
                            children: p.desc
                          }
                        )
                      ] })
                    ]
                  },
                  p.name
                )) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  variants: fadeUp,
                  className: "flex flex-col sm:flex-row items-center justify-center gap-4",
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "a",
                      {
                        href: "/audit-results?url=https://web.dev",
                        className: "inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white",
                        style: {
                          background: "linear-gradient(135deg, #00b4d8, #6366F1)",
                          boxShadow: "0 0 28px rgba(0,180,216,0.4)",
                          textDecoration: "none",
                          transition: "box-shadow 0.15s"
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.boxShadow = "0 0 48px rgba(0,180,216,0.65)";
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.boxShadow = "0 0 28px rgba(0,180,216,0.4)";
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "white" }),
                          "View Sample Full Report"
                        ]
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      distExports.Link,
                      {
                        to: "/methodology",
                        className: "inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold",
                        style: {
                          border: "1px solid rgba(99,102,241,0.3)",
                          color: "#a5b4fc",
                          background: "rgba(99,102,241,0.07)",
                          textDecoration: "none",
                          transition: "border-color 0.15s, background 0.15s"
                        },
                        onMouseEnter: (e) => {
                          e.currentTarget.style.borderColor = "rgba(99,102,241,0.55)";
                          e.currentTarget.style.background = "rgba(99,102,241,0.12)";
                        },
                        onMouseLeave: (e) => {
                          e.currentTarget.style.borderColor = "rgba(99,102,241,0.3)";
                          e.currentTarget.style.background = "rgba(99,102,241,0.07)";
                        },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 14 }),
                          "Read Full Methodology"
                        ]
                      }
                    )
                  ]
                }
              )
            ]
          }
        ) })
      ]
    }
  );
}
export {
  EngineTransparencySection as default
};
