import { j as jsxRuntimeExports, m as motion, R as Rocket, l as ChartColumn, G as Globe, T as TrendingUp, n as CodeXml, F as FileText, o as Sparkles, Z as Zap, W as Wrench, p as RefreshCw, S as Shield, d as Star, h as Lock, a as ArrowRight, g as distExports, c as Clock, U as Users, q as CircleCheckBig } from "./entry-server-CD9qxn-3.js";
import { B as Bell } from "./bell-Dsa-lvdl.js";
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
  hidden: { opacity: 0, y: 24 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.52, ease: "easeOut" } }
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.09 } }
};
const PLANS = [
  {
    id: "free",
    name: "Free Audit",
    price: "$0",
    priceSub: "forever — no card",
    badge: "Free Forever",
    badgeGradient: "linear-gradient(135deg, #6366F1, #a763f1)",
    accent: "#6366F1",
    accentAlt: "#a763f1",
    accentBg: "rgba(99,102,241,0.10)",
    accentBorder: "rgba(99,102,241,0.38)",
    glowColor: "rgba(99,102,241,0.18)",
    Icon: Zap,
    tagline: "23 verified sources + AI-explained fixes",
    pitch: "Get a full audit of any URL in 60 sec to a few minutes — cross-checked against 23 verified data sources: 10 third-party (Lighthouse, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C, Carbon, Wappalyzer tech detection, DNS health, Wayback domain age), 5 in-house parsers (content-SEO, schema.org, robots/sitemap, image weight/format, internal-link graph), and 8 in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection, CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection). Every issue ranked by revenue impact with AI-explained copy-paste code fixes. No account. No card. Always free.",
    features: [
      { icon: ChartColumn, text: "Lighthouse + 23 evidence sources — measured, with confidence labels", highlight: false },
      { icon: Globe, text: "SEO · Perf · A11y · Security · TLS · Carbon", highlight: false },
      { icon: TrendingUp, text: "Issues ranked by revenue impact", highlight: false },
      { icon: CodeXml, text: "AI-explained copy-paste code fixes", highlight: true },
      { icon: FileText, text: "Step-by-step fix instructions per issue", highlight: false },
      { icon: Sparkles, text: "Shareable audit report link", highlight: false }
    ],
    cta: "Run My Free Audit Now",
    ctaHref: "#hero-input",
    ctaIsAnchor: true,
    highlight: true,
    guarantee: null,
    urgency: null
  },
  {
    id: "starter",
    name: "Site Optimization",
    price: "$499",
    priceSub: "one-time · no subscription",
    badge: "Most Popular",
    badgeGradient: "linear-gradient(135deg, #a763f1, #c084fc)",
    accent: "#a763f1",
    accentAlt: "#c084fc",
    accentBg: "rgba(167,99,241,0.06)",
    accentBorder: "rgba(167,99,241,0.22)",
    glowColor: "rgba(167,99,241,0.10)",
    Icon: TrendingUp,
    tagline: "Top 10 issues fixed on your existing site",
    pitch: "We optimize the site you already have — no rebuild. Fix the highest-impact SEO, performance, and UX issues from your audit, then hand it back to you faster, cleaner, and ranking better.",
    features: [
      { icon: Zap, text: "Everything in Free Audit", highlight: false },
      { icon: Wrench, text: "Top 10 issues fixed on your existing site", highlight: true },
      { icon: Rocket, text: "Performance & Core Web Vitals tuning", highlight: false },
      { icon: Globe, text: "On-page SEO + mobile responsiveness fixes", highlight: false },
      { icon: FileText, text: "Post-fix audit report (before/after)", highlight: false },
      { icon: Bell, text: "One round of revisions included", highlight: false }
    ],
    cta: "Get Started — $499",
    ctaHref: "/pricing",
    ctaIsAnchor: false,
    highlight: false,
    guarantee: "One-time · delivered in 5 business days",
    urgency: null
  },
  {
    id: "rebuild",
    name: "Full Rebuild",
    price: "$1,499",
    priceSub: "one-time · best value",
    badge: "Done For You",
    badgeGradient: "linear-gradient(135deg, #10b981, #34d399)",
    accent: "#10b981",
    accentAlt: "#34d399",
    accentBg: "rgba(16,185,129,0.06)",
    accentBorder: "rgba(16,185,129,0.32)",
    glowColor: "rgba(16,185,129,0.12)",
    Icon: Wrench,
    tagline: "We fix everything — +30 pts guaranteed",
    pitch: "Our team rebuilds your entire site — every issue resolved, Core Web Vitals optimised, ready to rank. If you don't gain 30+ points, we redo it free.",
    features: [
      { icon: Zap, text: "Everything in Site Optimization", highlight: false },
      { icon: Wrench, text: "Full managed site rebuild by our team", highlight: false },
      { icon: ChartColumn, text: "Core Web Vitals optimisation", highlight: false },
      { icon: Globe, text: "On-page SEO implementation", highlight: false },
      { icon: RefreshCw, text: "30-day post-launch support", highlight: false },
      { icon: Shield, text: "+30 pts guaranteed — or we redo it free", highlight: true }
    ],
    cta: "Start Full Rebuild — $1,499",
    ctaHref: "/pricing",
    ctaIsAnchor: false,
    highlight: false,
    guarantee: "+30 pts guaranteed or free redo",
    urgency: null
  }
];
function PricingTeaserSection({ onAuditClick }) {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "pricing-teaser",
      className: "relative",
      style: { background: "linear-gradient(180deg, #020308 0%, #050818 60%, #020308 100%)", overflow: "clip" },
      "aria-label": "Pricing plans",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: "10%",
            left: "50%",
            transform: "translateX(-50%)",
            width: 1200,
            height: 700,
            background: "radial-gradient(ellipse, rgba(99,102,241,0.13) 0%, rgba(167,99,241,0.06) 40%, transparent 70%)",
            filter: "blur(40px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: "30%",
            left: "-5%",
            width: 500,
            height: 500,
            background: "radial-gradient(ellipse, rgba(0,229,255,0.07) 0%, transparent 70%)",
            filter: "blur(60px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: "20%",
            right: "-5%",
            width: 500,
            height: 500,
            background: "radial-gradient(ellipse, rgba(255,0,240,0.06) 0%, transparent 70%)",
            filter: "blur(60px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 1,
            background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.5), rgba(99,102,241,0.7), rgba(255,0,240,0.4), transparent)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 24,
            background: "linear-gradient(180deg, rgba(99,102,241,0.08) 0%, transparent 100%)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 1,
            background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.25), rgba(0,229,255,0.15), transparent)"
          } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-6xl px-4 py-14 relative z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            variants: stagger,
            initial: "hidden",
            whileInView: "visible",
            viewport: { once: true, margin: "-80px" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-16", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold mb-6",
                    style: {
                      background: "rgba(99,102,241,0.08)",
                      border: "1px solid rgba(99,102,241,0.2)",
                      color: "#818cf8"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Rocket, { size: 10 }),
                      "Start free. Fix it yourself or let us do it."
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "font-black tracking-tight leading-none mb-5",
                    style: { fontSize: "clamp(2rem, 4.5vw, 3.4rem)", letterSpacing: "-0.048em", color: "#f1f5f9" },
                    children: [
                      "Free to audit.",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                        background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 45%, #c084fc 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text"
                      }, children: "Powerful to fix." })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-base max-w-2xl mx-auto mb-8", style: { color: "#94a3b8", lineHeight: 1.8 }, children: [
                  "The AI audit and fix plan are",
                  " ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "always free — no card, no signup, no catch" }),
                  ". Export AI-generated fix code with Pro, or hand it off to our team for a",
                  " ",
                  /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#6ee7b7" }, children: "guaranteed +30 pt score lift" }),
                  "."
                ] })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: stagger, className: "grid grid-cols-1 md:grid-cols-3 gap-6 mb-12", style: { overflow: "visible" }, children: PLANS.map((plan) => {
                const PlanIcon = plan.Icon;
                const isRebuild = plan.id === "rebuild";
                const isFree = plan.id === "free";
                return /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "pt-7", style: { overflow: "visible" }, children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.div,
                  {
                    variants: fadeUp,
                    whileHover: {
                      y: -14,
                      boxShadow: isFree ? "0 0 180px rgba(99,102,241,0.42), 0 0 90px rgba(99,102,241,0.22), 0 0 45px rgba(0,229,255,0.12), 0 50px 120px rgba(0,0,0,0.8)" : isRebuild ? "0 0 160px rgba(16,185,129,0.35), 0 0 80px rgba(16,185,129,0.18), 0 50px 120px rgba(0,0,0,0.8)" : `0 0 130px ${plan.accent}30, 0 50px 120px rgba(0,0,0,0.75)`,
                      borderColor: isFree ? "rgba(99,102,241,0.75)" : isRebuild ? "rgba(16,185,129,0.65)" : `${plan.accent}60`,
                      transition: { duration: 0.28 }
                    },
                    className: "relative rounded-2xl flex flex-col shine",
                    style: {
                      overflow: "visible",
                      background: isFree ? "linear-gradient(160deg, rgba(99,102,241,0.2) 0%, rgba(3,4,14,0.99) 100%)" : isRebuild ? "linear-gradient(160deg, rgba(16,185,129,0.14) 0%, rgba(3,4,14,0.99) 100%)" : "linear-gradient(160deg, rgba(3,4,14,0.99) 0%, rgba(5,6,18,0.98) 100%)",
                      border: isFree ? "1.5px solid rgba(99,102,241,0.55)" : isRebuild ? "1.5px solid rgba(16,185,129,0.45)" : `1.5px solid ${plan.accentBorder}`,
                      boxShadow: isFree ? "0 0 120px rgba(99,102,241,0.28), 0 0 0 1px rgba(99,102,241,0.08), 0 28px 90px rgba(0,0,0,0.7)" : isRebuild ? "0 0 100px rgba(16,185,129,0.2), 0 28px 90px rgba(0,0,0,0.65)" : "0 20px 70px rgba(0,0,0,0.55)",
                      backdropFilter: "blur(40px)",
                      WebkitBackdropFilter: "blur(40px)",
                      padding: "32px 28px"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl",
                          style: {
                            background: isFree ? "linear-gradient(90deg, rgba(99,102,241,0.9), rgba(0,229,255,1), rgba(99,102,241,0.9))" : isRebuild ? "linear-gradient(90deg, rgba(16,185,129,0.9), rgba(52,211,153,1), rgba(16,185,129,0.9))" : `linear-gradient(90deg, transparent, ${plan.accent}90, transparent)`,
                            boxShadow: isFree ? "0 0 28px rgba(99,102,241,0.65), 0 0 14px rgba(0,229,255,0.4)" : isRebuild ? "0 0 28px rgba(16,185,129,0.55)" : `0 0 18px ${plan.accent}50`
                          }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "absolute top-0 left-0 right-0 h-24 pointer-events-none rounded-t-2xl",
                          style: {
                            background: isFree ? "linear-gradient(180deg, rgba(99,102,241,0.14) 0%, transparent 100%)" : isRebuild ? "linear-gradient(180deg, rgba(16,185,129,0.1) 0%, transparent 100%)" : `linear-gradient(180deg, ${plan.accent}0c 0%, transparent 100%)`
                          }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute -top-5 left-1/2 -translate-x-1/2 z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "span",
                        {
                          className: "inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11px] font-black whitespace-nowrap text-white",
                          style: {
                            background: plan.badgeGradient,
                            boxShadow: `0 0 28px ${plan.accent}70, 0 4px 16px rgba(0,0,0,0.5)`
                          },
                          children: [
                            isFree ? /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 9, fill: "white" }) : isRebuild ? /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 9 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Star, { size: 9, fill: "white" }),
                            plan.badge
                          ]
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-3 mb-5 mt-3", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
                            style: {
                              background: `${plan.accent}18`,
                              border: `1.5px solid ${plan.accent}38`,
                              boxShadow: `0 0 32px ${plan.accent}28, inset 0 0 16px ${plan.accent}0c`
                            },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(PlanIcon, { size: 20, style: { color: plan.accent, filter: `drop-shadow(0 0 8px ${plan.accent}90)` } })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-black uppercase tracking-widest", style: { color: plan.accent, textShadow: `0 0 16px ${plan.accent}80` }, children: plan.name }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] mt-0.5", style: { color: "rgba(148,163,184,0.55)" }, children: plan.tagline })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-end gap-1.5 mb-2", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "font-black tabular-nums",
                            style: {
                              fontSize: "3rem",
                              letterSpacing: "-0.055em",
                              lineHeight: 1,
                              background: isFree ? "linear-gradient(135deg, #e2e8f0, #f1f5f9)" : `linear-gradient(135deg, ${plan.accent}, ${plan.accentAlt})`,
                              WebkitBackgroundClip: "text",
                              WebkitTextFillColor: "transparent",
                              backgroundClip: "text",
                              filter: isFree ? "none" : `drop-shadow(0 0 20px ${plan.accent}60)`
                            },
                            children: plan.price
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs mb-2.5 leading-tight", style: { color: "#475569", maxWidth: 90 }, children: plan.priceSub })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed mb-5", style: { color: "rgba(148,163,184,0.68)" }, children: plan.pitch }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "h-px mb-5",
                          style: { background: `linear-gradient(90deg, ${plan.accent}30, ${plan.accentAlt}18, transparent)` }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "flex flex-col gap-3 mb-5 flex-1", children: plan.features.map((f) => {
                        const FIcon = f.icon;
                        return /* @__PURE__ */ jsxRuntimeExports.jsxs(
                          "li",
                          {
                            className: "flex items-start gap-2.5 text-xs",
                            style: { color: f.highlight ? "#6ee7b7" : "rgba(203,213,225,0.82)" },
                            children: [
                              f.highlight ? /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 13, className: "flex-shrink-0 mt-0.5", style: { color: "#10b981", filter: "drop-shadow(0 0 6px rgba(16,185,129,0.8))" } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(FIcon, { size: 13, className: "flex-shrink-0 mt-0.5", style: { color: plan.accent } }),
                              f.text
                            ]
                          },
                          f.text
                        );
                      }) }),
                      plan.guarantee && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "flex items-center gap-1.5 mb-4 text-[10px]",
                          style: { color: "rgba(148,163,184,0.4)" },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 9, style: { color: plan.accent } }),
                            plan.guarantee
                          ]
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "mt-4", children: plan.ctaIsAnchor ? /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        motion.a,
                        {
                          href: "#hero-input",
                          onClick: onAuditClick,
                          whileHover: { scale: 1.04, boxShadow: `0 0 70px ${plan.accent}80, 0 0 35px rgba(0,229,255,0.3)` },
                          whileTap: { scale: 0.97 },
                          className: "btn-glow-pulse btn-shimmer-sweep inline-flex items-center justify-center gap-2 w-full py-4 rounded-xl text-sm font-black text-white",
                          style: {
                            background: `linear-gradient(135deg, #00b4d8, #6366F1, #a763f1)`,
                            boxShadow: `0 0 50px rgba(99,102,241,0.55), 0 2px 0 rgba(255,255,255,0.22) inset`,
                            letterSpacing: "-0.02em"
                          },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, fill: "white" }),
                            plan.cta,
                            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                          ]
                        }
                      ) : /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        distExports.Link,
                        {
                          to: plan.ctaHref,
                          className: "inline-flex items-center justify-center gap-2 w-full py-4 rounded-xl text-sm font-bold transition-all duration-200",
                          style: {
                            border: `1.5px solid ${plan.accent}45`,
                            color: plan.accent,
                            background: `${plan.accent}0a`,
                            letterSpacing: "-0.01em"
                          },
                          onMouseEnter: (e) => {
                            e.currentTarget.style.background = `${plan.accent}18`;
                            e.currentTarget.style.borderColor = `${plan.accent}70`;
                            e.currentTarget.style.boxShadow = `0 0 40px ${plan.accent}30`;
                          },
                          onMouseLeave: (e) => {
                            e.currentTarget.style.background = `${plan.accent}0a`;
                            e.currentTarget.style.borderColor = `${plan.accent}45`;
                            e.currentTarget.style.boxShadow = "none";
                          },
                          children: [
                            plan.cta,
                            /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 14 })
                          ]
                        }
                      ) })
                    ]
                  }
                ) }, plan.id);
              }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  variants: fadeUp,
                  className: "flex flex-col sm:flex-row items-center justify-center gap-5 p-7 rounded-2xl mx-auto max-w-2xl mb-10 relative overflow-hidden",
                  style: {
                    background: "linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(3,4,14,0.98) 100%)",
                    border: "1.5px solid rgba(16,185,129,0.28)",
                    boxShadow: "0 0 80px rgba(16,185,129,0.1), 0 20px 60px rgba(0,0,0,0.5)",
                    backdropFilter: "blur(32px)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute top-0 left-0 right-0 h-px",
                        style: { background: "linear-gradient(90deg, transparent, rgba(16,185,129,0.7), transparent)", boxShadow: "0 0 12px rgba(16,185,129,0.4)" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0",
                        style: {
                          background: "rgba(16,185,129,0.16)",
                          border: "1.5px solid rgba(16,185,129,0.38)",
                          boxShadow: "0 0 40px rgba(16,185,129,0.3)"
                        },
                        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 24, style: { color: "#10b981", filter: "drop-shadow(0 0 10px rgba(16,185,129,0.9))" } })
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-center sm:text-left", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-black mb-1.5", style: { color: "#6ee7b7", letterSpacing: "-0.02em" }, children: "Results Guaranteed — or We Redo It Free" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed", style: { color: "rgba(148,163,184,0.65)" }, children: "Every managed rebuild comes with a 30-day results guarantee. If your Core Web Vitals score doesn't improve by at least 30 points, we redo the entire rebuild at no charge. No questions asked." })
                    ] })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "flex flex-wrap items-center justify-center gap-x-6 gap-y-3", children: [
                { icon: Shield, text: "100% free audit — no card ever", color: "#6366F1" },
                { icon: CodeXml, text: "Fix yourself with AI code snippets", color: "#6366F1" },
                { icon: Clock, text: "Results in 30s to a few minutes", color: "#94a3b8" },
                { icon: Users, text: "23 verified data sources", color: "#94a3b8" },
                { icon: CircleCheckBig, text: "One-time pricing — no subscription", color: "#94a3b8" }
              ].map(({ icon: Icon, text, color }) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: "flex items-center gap-1.5 text-xs font-medium",
                  style: { color: "rgba(148,163,184,0.45)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Icon, { size: 11, style: { color } }),
                    text
                  ]
                },
                text
              )) })
            ]
          }
        ) })
      ]
    }
  );
}
export {
  PricingTeaserSection as default
};
