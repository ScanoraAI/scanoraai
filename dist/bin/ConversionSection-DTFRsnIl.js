import { r as reactExports, j as jsxRuntimeExports, m as motion, S as Shield, G as Globe, C as CircleCheck, Z as Zap, A as AnimatePresence, b as CircleAlert, U as Users, h as Lock, c as Clock, T as TrendingUp, i as Timer, g as distExports, R as Rocket, a as ArrowRight } from "./entry-server-B1nACqqX.js";
import { G as Gift } from "./gift-CEwUe2-i.js";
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
  hidden: { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: "easeOut" } }
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.08 } }
};
function normaliseUrl(raw) {
  const t = raw.trim();
  if (!t) return "";
  return /^https?:\/\//i.test(t) ? t : `https://${t}`;
}
function isValidUrl(u) {
  try {
    new URL(u);
    return true;
  } catch {
    return false;
  }
}
const PROOF = [
  { initials: "23", name: "23 verified sources", role: "PSI · axe-core · SSL Labs · CrUX · Wappalyzer · 18 more", score: null, lift: "Cross-checked", quote: "Every score is computed from named, public providers — not a private black-box index. Read the methodology page for the full list and the math.", accent: "#6366F1" },
  { initials: "AI", name: "AI-explained fixes", role: "Gemini 2.5 Flash · GPT-4o Mini fallback", score: null, lift: "Per-signal", quote: "Every recommendation gets a plain-language explanation grounded in your real audit data. Code snippets come from a vetted fix library, not the model.", accent: "#a763f1" },
  { initials: "v10", name: "Engine v10.0 · open changelog", role: "JS-shell detection · 5-run PSI median · rendered-meta extraction", score: null, lift: "Versioned", quote: "Every release, every signal, every scoring change is dated in a public changelog. We tell you when the engine changes — and why.", accent: "#10b981" },
  { initials: "↻", name: "Live transparency endpoint", role: "Engine health · source uptime · audit counts", score: null, lift: "Real-time", quote: "A public JSON feed shows engine version, source health, and recent audit volume. When a provider fails, the audit says so — we never invent a number.", accent: "#f59e0b" }
];
function ConversionSection({ onAuditClick }) {
  const [url, setUrl] = reactExports.useState("");
  const [focused, setFocused] = reactExports.useState(false);
  const [error, setError] = reactExports.useState("");
  const [submitted, setSubmitted] = reactExports.useState(false);
  const canvasRef = reactExports.useRef(null);
  const inputRef = reactExports.useRef(null);
  reactExports.useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let animId;
    const resize = () => {
      canvas.width = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };
    resize();
    window.addEventListener("resize", resize);
    const particles = Array.from({ length: 100 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: Math.random() * 2 + 0.3,
      vx: (Math.random() - 0.5) * 0.22,
      vy: (Math.random() - 0.5) * 0.22,
      alpha: Math.random() * 0.35 + 0.05,
      color: ["99,102,241", "0,229,255", "167,99,241", "52,211,153", "255,0,240"][Math.floor(Math.random() * 5)]
    }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color},${p.alpha})`;
        ctx.fill();
      });
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const pi = particles[i];
          const pj = particles[j];
          const dx = pi.x - pj.x;
          const dy = pi.y - pj.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 90) {
            ctx.beginPath();
            ctx.moveTo(pi.x, pi.y);
            ctx.lineTo(pj.x, pj.y);
            ctx.strokeStyle = `rgba(99,102,241,${0.06 * (1 - dist / 90)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }
      }
      animId = requestAnimationFrame(draw);
    };
    draw();
    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", resize);
    };
  }, []);
  const handleSubmit = reactExports.useCallback((e) => {
    var _a;
    e.preventDefault();
    const norm = normaliseUrl(url);
    if (!norm || !isValidUrl(norm)) {
      setError("Please enter a valid website URL");
      return;
    }
    setError("");
    setSubmitted(true);
    const heroInput = document.getElementById("hero-url-input");
    if (heroInput) {
      heroInput.value = norm;
      heroInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const heroEl = document.getElementById("hero-input");
    if (heroEl) {
      const headerHeight = ((_a = document.querySelector("header")) == null ? void 0 : _a.getBoundingClientRect().height) ?? 80;
      const top = heroEl.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
    }
    setTimeout(() => setSubmitted(false), 2e3);
  }, [url]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "final-cta",
      className: "relative overflow-hidden",
      style: { background: "linear-gradient(180deg, #010208 0%, #030a1a 40%, #010208 100%)" },
      "aria-label": "Ready to fix your website today",
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "canvas",
          {
            ref: canvasRef,
            className: "absolute inset-0 w-full h-full pointer-events-none",
            style: { opacity: 0.6 },
            "aria-hidden": "true",
            role: "presentation"
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 1,
            background: "linear-gradient(90deg, transparent, rgba(0,229,255,0.35), rgba(99,102,241,0.45), rgba(255,0,240,0.28), transparent)",
            boxShadow: "0 0 10px rgba(99,102,241,0.18)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: 60,
            background: "linear-gradient(180deg, rgba(99,102,241,0.07) 0%, transparent 100%)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: "20%",
            left: "50%",
            transform: "translate(-50%,-50%)",
            width: 1800,
            height: 1200,
            background: "radial-gradient(ellipse, rgba(99,102,241,0.1) 0%, rgba(0,229,255,0.04) 35%, transparent 65%)",
            filter: "blur(40px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: "5%",
            right: "3%",
            width: 800,
            height: 700,
            background: "radial-gradient(ellipse at bottom right, rgba(255,0,240,0.05) 0%, transparent 70%)",
            filter: "blur(70px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: 0,
            left: 0,
            width: 800,
            height: 600,
            background: "radial-gradient(ellipse at bottom left, rgba(52,211,153,0.04) 0%, transparent 70%)",
            filter: "blur(70px)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute inset-0 cyber-grid-bg", style: { opacity: 0.08 } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 1,
            background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.25), transparent)"
          } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-4xl px-4 py-14 relative z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            variants: stagger,
            initial: "hidden",
            whileInView: "visible",
            viewport: { once: true, margin: "-80px" },
            className: "flex flex-col items-center text-center",
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "mb-8 flex flex-col items-center gap-3", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "inline-flex items-center gap-2.5 px-5 py-3 rounded-2xl",
                  style: {
                    background: "linear-gradient(135deg, rgba(16,185,129,0.14), rgba(16,185,129,0.06))",
                    border: "1.5px solid rgba(16,185,129,0.42)",
                    boxShadow: "0 0 60px rgba(16,185,129,0.16), 0 4px 24px rgba(0,0,0,0.3)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      motion.div,
                      {
                        className: "w-2.5 h-2.5 rounded-full flex-shrink-0",
                        style: { background: "#10b981", boxShadow: "0 0 16px rgba(16,185,129,1)" },
                        animate: { opacity: [1, 0.2, 1], scale: [1, 1.9, 1] },
                        transition: { duration: 1.4, repeat: Infinity }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 14, style: { color: "#34d399" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "text-sm font-black", style: { color: "#a7f3d0", letterSpacing: "-0.02em" }, children: [
                      "+30 pt score lift",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#10b981", textShadow: "0 0 20px rgba(16,185,129,0.7)" }, children: "guaranteed" }),
                      " ",
                      "or we redo it free",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-medium", style: { color: "rgba(148,163,184,0.5)" }, children: "(managed rebuild)" })
                    ] })
                  ]
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "mb-5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-[11px] font-black uppercase tracking-[0.18em] mb-4",
                    style: { color: "rgba(148,163,184,0.4)" },
                    children: "Free AI Audit · No Card · No Signup · Results in 30s–5 Min"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "font-black tracking-tight leading-none",
                    style: { fontSize: "clamp(2.6rem, 7vw, 5.2rem)", letterSpacing: "-0.055em", maxWidth: 900 },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#f1f5f9" }, children: "Ready to Fix Your Website" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("br", {}),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                        background: "linear-gradient(135deg, #00e5ff 0%, #6366F1 35%, #c084fc 65%, #ff00ff 100%)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text",
                        filter: "drop-shadow(0 0 40px rgba(192,132,252,0.55))"
                      }, children: "in Seconds?" })
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.p,
                {
                  variants: fadeUp,
                  className: "text-lg mb-10 max-w-2xl leading-relaxed",
                  style: { color: "#94a3b8" },
                  children: [
                    "Paste your URL. Get a real Lighthouse audit + AI-ranked fix plan in",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "30 seconds to 5 minutes" }),
                    ".",
                    " ",
                    "Fix it yourself with copy-paste code snippets —",
                    " ",
                    /* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0" }, children: "or let us handle the full rebuild. +30 pts guaranteed or free redo." })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "w-full max-w-2xl mb-4", children: /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "relative", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "absolute -inset-5 rounded-3xl pointer-events-none transition-all duration-500",
                    style: {
                      background: focused ? "linear-gradient(135deg, rgba(0,229,255,0.45), rgba(99,102,241,0.5), rgba(52,211,153,0.32))" : "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(0,229,255,0.14))",
                      filter: "blur(40px)"
                    }
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "relative rounded-2xl transition-all duration-300",
                    style: {
                      background: "rgba(2,3,12,0.99)",
                      border: `2px solid ${focused ? "rgba(0,229,255,0.75)" : "rgba(99,102,241,0.48)"}`,
                      boxShadow: focused ? "0 0 0 6px rgba(0,229,255,0.1), 0 40px 120px rgba(0,229,255,0.28), 0 16px 60px rgba(99,102,241,0.36)" : "0 16px 80px rgba(0,0,0,0.8), 0 0 120px rgba(99,102,241,0.14)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "absolute top-0 left-8 right-8 h-px pointer-events-none",
                          style: {
                            background: focused ? "linear-gradient(90deg, transparent, rgba(0,229,255,1), rgba(99,102,241,0.8), transparent)" : "linear-gradient(90deg, transparent, rgba(99,102,241,0.5), transparent)",
                            transition: "background 0.3s ease",
                            boxShadow: focused ? "0 0 20px rgba(0,229,255,0.6)" : "none"
                          }
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute left-5 top-1/2 -translate-y-1/2 pointer-events-none", children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300",
                          style: {
                            background: focused ? "rgba(0,229,255,0.16)" : "rgba(99,102,241,0.12)",
                            border: `1.5px solid ${focused ? "rgba(0,229,255,0.48)" : "rgba(99,102,241,0.28)"}`,
                            boxShadow: focused ? "0 0 32px rgba(0,229,255,0.4)" : "0 0 16px rgba(99,102,241,0.2)"
                          },
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 20, style: {
                            color: focused ? "#00e5ff" : "#6366F1",
                            filter: focused ? "drop-shadow(0 0 10px rgba(0,229,255,1))" : "drop-shadow(0 0 6px rgba(99,102,241,0.7))",
                            transition: "all 0.2s"
                          } })
                        }
                      ) }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "input",
                        {
                          ref: inputRef,
                          type: "text",
                          value: url,
                          onChange: (e) => {
                            setUrl(e.target.value);
                            setError("");
                          },
                          onFocus: () => setFocused(true),
                          onBlur: () => setFocused(false),
                          placeholder: "yourwebsite.com",
                          className: "w-full bg-transparent outline-none font-semibold",
                          style: {
                            padding: "30px 260px 30px 80px",
                            fontSize: "1.2rem",
                            color: "#e2e8f0",
                            caretColor: "#00e5ff",
                            letterSpacing: "-0.015em"
                          },
                          "aria-label": "Enter your website URL for a free audit"
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "absolute right-3 top-1/2 -translate-y-1/2", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        motion.button,
                        {
                          type: "submit",
                          whileHover: { scale: 1.06, boxShadow: "0 0 120px rgba(255,0,255,0.7), 0 0 60px rgba(0,229,255,0.5), 0 0 30px rgba(99,102,241,0.8)" },
                          whileTap: { scale: 0.95 },
                          className: "btn-shimmer-sweep relative overflow-hidden flex items-center gap-2 px-7 py-4 rounded-xl text-sm font-black text-white whitespace-nowrap",
                          style: {
                            background: submitted ? "linear-gradient(135deg, #10b981 0%, #34d399 100%)" : "linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)",
                            boxShadow: submitted ? "0 0 48px rgba(16,185,129,0.7)" : "0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)",
                            letterSpacing: "-0.02em",
                            transition: "background 0.3s ease, box-shadow 0.3s ease"
                          },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsx(
                              "span",
                              {
                                className: "absolute inset-0 pointer-events-none",
                                style: { background: "linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)", backgroundSize: "200% 100%", animation: "btn-shimmer 3.5s linear infinite" }
                              }
                            ),
                            submitted ? /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 15, className: "relative z-10" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10", children: "Analyzing…" })
                            ] }) : /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
                              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 15, fill: "white", className: "relative z-10" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10 hidden sm:inline", children: "Analyze My Site Free →" }),
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "relative z-10 sm:hidden", children: "Analyze Free →" })
                            ] })
                          ]
                        }
                      ) })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: error && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  motion.div,
                  {
                    initial: { opacity: 0, y: -4 },
                    animate: { opacity: 1, y: 0 },
                    exit: { opacity: 0 },
                    className: "flex items-center gap-2 mt-2 px-1",
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 12, style: { color: "#ef4444" } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs", style: { color: "#ef4444" }, children: error })
                    ]
                  }
                ) })
              ] }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "flex flex-wrap items-center justify-center gap-x-5 gap-y-2 mb-10", children: [
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 12 }), text: "23 verified data sources", color: "#c084fc", bold: true, glow: "rgba(192,132,252,0.4)" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Gift, { size: 12 }), text: "One-time pricing — no subscription", color: "#fbbf24", bold: true, glow: "rgba(251,191,36,0.4)" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 12 }), text: "Results guaranteed or free redo", color: "#10b981", bold: true, glow: "rgba(16,185,129,0.4)" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Lock, { size: 11 }), text: "No credit card ever", color: "rgba(148,163,184,0.5)", bold: false, glow: "none" },
                { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 11 }), text: "30s – 5 min", color: "rgba(148,163,184,0.5)", bold: false, glow: "none" }
              ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "span",
                {
                  className: "flex items-center gap-1.5 text-xs",
                  style: { color: item.color, fontWeight: item.bold ? 800 : 500, textShadow: item.glow !== "none" ? `0 0 12px ${item.glow}` : "none" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: item.color }, children: item.icon }),
                    item.text
                  ]
                },
                item.text
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.div,
                {
                  variants: fadeUp,
                  className: "flex flex-wrap items-stretch justify-center gap-3 mb-12 w-full max-w-3xl",
                  children: [
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Gift, { size: 18 }),
                      headline: "One-time pricing — from $499",
                      sub: "No subscription, no hidden fees — pay once, get every issue fixed",
                      color: "#f59e0b",
                      border: "rgba(245,158,11,0.42)",
                      bg: "linear-gradient(135deg, rgba(245,158,11,0.12), rgba(245,158,11,0.05))",
                      glow: "rgba(245,158,11,0.22)",
                      badge: "POPULAR"
                    },
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 18, fill: "#10b981" }),
                      headline: "Free audit forever",
                      sub: "Real Lighthouse data · AI fix plan · no card · no signup · 30s–5 min",
                      color: "#10b981",
                      border: "rgba(16,185,129,0.42)",
                      bg: "linear-gradient(135deg, rgba(16,185,129,0.12), rgba(16,185,129,0.05))",
                      glow: "rgba(16,185,129,0.22)",
                      badge: "FREE"
                    },
                    {
                      icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 18 }),
                      headline: "+30 pt lift guaranteed or free redo (managed rebuild)",
                      sub: "Core Web Vitals improvement guaranteed · 30-day no-questions policy · managed rebuild plans only",
                      color: "#a5b4fc",
                      border: "rgba(165,180,252,0.42)",
                      bg: "linear-gradient(135deg, rgba(165,180,252,0.12), rgba(165,180,252,0.05))",
                      glow: "rgba(165,180,252,0.22)",
                      badge: "GUARANTEED"
                    }
                  ].map((item) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                    motion.div,
                    {
                      whileHover: { scale: 1.03, y: -5, boxShadow: `0 0 60px ${item.glow}, 0 20px 60px rgba(0,0,0,0.4)` },
                      transition: { duration: 0.22 },
                      className: "flex items-start gap-4 px-5 py-5 rounded-2xl flex-1 min-w-[220px] relative overflow-hidden cursor-default",
                      style: {
                        background: item.bg,
                        border: `1.5px solid ${item.border}`,
                        boxShadow: `0 0 40px ${item.glow}, 0 6px 24px rgba(0,0,0,0.25)`,
                        backdropFilter: "blur(20px)",
                        WebkitBackdropFilter: "blur(20px)",
                        transition: "transform 0.22s ease, box-shadow 0.22s ease"
                      },
                      children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "absolute top-0 left-0 right-0 h-px",
                            style: { background: `linear-gradient(90deg, transparent, ${item.color}70, transparent)`, boxShadow: `0 0 8px ${item.color}50` }
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5",
                            style: { background: `${item.color}15`, border: `1.5px solid ${item.color}40`, boxShadow: `0 0 28px ${item.color}25` },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: item.color }, children: item.icon })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "text-left flex-1 min-w-0", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx(
                            "span",
                            {
                              className: "inline-block text-[9px] font-black px-1.5 py-0.5 rounded tracking-wider mb-2",
                              style: { background: `${item.color}18`, color: item.color, border: `1px solid ${item.color}35` },
                              children: item.badge
                            }
                          ),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-black leading-snug mb-1.5", style: { color: item.color, letterSpacing: "-0.02em" }, children: item.headline }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-[11px] font-medium leading-relaxed", style: { color: "rgba(148,163,184,0.6)" }, children: item.sub })
                        ] })
                      ]
                    },
                    item.headline
                  ))
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "flex items-center gap-4 mb-12", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-center gap-2.5 px-4 py-2.5 rounded-xl",
                  style: { background: "rgba(99,102,241,0.07)", border: "1px solid rgba(99,102,241,0.22)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(Users, { size: 13, style: { color: "#818cf8" } }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs font-semibold", style: { color: "rgba(148,163,184,0.75)" }, children: "Open methodology · audit our engine the same way it audits yours" })
                  ]
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "w-full max-w-3xl grid grid-cols-1 sm:grid-cols-2 gap-3 mb-12", children: PROOF.map((t) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-start gap-3 p-4 rounded-xl transition-all duration-200 cursor-default",
                  style: { background: "rgba(255,255,255,0.02)", border: `1.5px solid ${t.accent}1a` },
                  onMouseEnter: (e) => {
                    e.currentTarget.style.background = `${t.accent}09`;
                    e.currentTarget.style.borderColor = `${t.accent}38`;
                  },
                  onMouseLeave: (e) => {
                    e.currentTarget.style.background = "rgba(255,255,255,0.02)";
                    e.currentTarget.style.borderColor = `${t.accent}1a`;
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "w-9 h-9 rounded-full flex items-center justify-center text-[10px] font-black flex-shrink-0",
                        style: { background: `${t.accent}18`, border: `1.5px solid ${t.accent}42`, color: t.accent, boxShadow: `0 0 14px ${t.accent}28` },
                        children: t.initials
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "min-w-0", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-1 flex-wrap", children: [
                        t.score && /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "span",
                          {
                            className: "text-[10px] font-mono font-black px-2 py-0.5 rounded",
                            style: { background: "rgba(16,185,129,0.1)", color: "#10b981", border: "1px solid rgba(16,185,129,0.22)" },
                            children: t.score
                          }
                        ),
                        t.lift && /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-bold px-1.5 py-0.5 rounded", style: { color: t.accent, background: `${t.accent}12`, border: `1px solid ${t.accent}28` }, children: t.lift })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs font-semibold mb-1 leading-snug", style: { color: "#e2e8f0" }, children: t.name }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] mb-2 leading-relaxed", style: { color: "rgba(148,163,184,0.55)" }, children: t.role }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px] leading-relaxed", style: { color: "rgba(203,213,225,0.78)" }, children: t.quote })
                    ] })
                  ]
                },
                t.initials
              )) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "w-full max-w-2xl mb-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-px", style: {
                background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.25), transparent)",
                boxShadow: "0 0 12px rgba(99,102,241,0.2)"
              } }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "w-full max-w-2xl mb-12", children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-px", style: {
                background: "linear-gradient(90deg, transparent, rgba(99,102,241,0.4), rgba(0,229,255,0.25), transparent)",
                boxShadow: "0 0 12px rgba(99,102,241,0.2)"
              } }) }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: fadeUp, className: "w-full max-w-2xl mb-12", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "relative rounded-2xl p-7 overflow-hidden",
                  style: {
                    background: "linear-gradient(135deg, rgba(16,185,129,0.09) 0%, rgba(6,7,20,0.99) 100%)",
                    border: "1.5px solid rgba(16,185,129,0.32)",
                    boxShadow: "0 0 120px rgba(16,185,129,0.14), 0 0 60px rgba(16,185,129,0.07)",
                    backdropFilter: "blur(24px)",
                    WebkitBackdropFilter: "blur(24px)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute top-0 left-0 right-0 h-0.5 rounded-t-2xl",
                        style: { background: "linear-gradient(90deg, rgba(16,185,129,0.9), rgba(52,211,153,1), rgba(16,185,129,0.9))", boxShadow: "0 0 24px rgba(16,185,129,0.6)" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "absolute inset-0 pointer-events-none",
                        style: { background: "radial-gradient(ellipse 80% 60% at 50% 0%, rgba(16,185,129,0.14) 0%, transparent 70%)" }
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex flex-col sm:flex-row items-center gap-5 text-center sm:text-left mb-5", children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(
                          "div",
                          {
                            className: "w-16 h-16 rounded-2xl flex items-center justify-center flex-shrink-0",
                            style: { background: "rgba(16,185,129,0.12)", border: "2px solid rgba(16,185,129,0.45)", boxShadow: "0 0 56px rgba(16,185,129,0.4), 0 0 120px rgba(16,185,129,0.14)" },
                            children: /* @__PURE__ */ jsxRuntimeExports.jsx(Shield, { size: 28, style: { color: "#10b981", filter: "drop-shadow(0 0 16px rgba(16,185,129,1))" } })
                          }
                        ),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1", children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base font-black mb-1.5", style: { color: "#6ee7b7", letterSpacing: "-0.02em" }, children: "Zero-risk guarantee — +30 pts or we redo it free" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-sm leading-relaxed", style: { color: "rgba(148,163,184,0.65)" }, children: [
                            "If your Core Web Vitals score doesn't improve by at least",
                            " ",
                            /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "#e2e8f0", fontWeight: 700 }, children: "30 points after a managed rebuild" }),
                            ", we redo the entire project at no charge. No questions. No forms. No hassle. No time limit."
                          ] })
                        ] })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-3 gap-3", children: [
                        { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 13 }), stat: "+30 pts", label: "Minimum score lift guaranteed", color: "#10b981" },
                        { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Timer, { size: 13 }), stat: "30 days", label: "No-risk window after delivery", color: "#34d399" },
                        { icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CircleCheck, { size: 13 }), stat: "100%", label: "Free redo if we miss the target", color: "#6ee7b7" }
                      ].map((g) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                        "div",
                        {
                          className: "flex flex-col items-center text-center p-3.5 rounded-xl",
                          style: { background: `${g.color}08`, border: `1.5px solid ${g.color}22` },
                          children: [
                            /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1.5 mb-1", style: { color: g.color }, children: [
                              g.icon,
                              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-lg font-black tabular-nums", style: { letterSpacing: "-0.04em", textShadow: `0 0 24px ${g.color}70` }, children: g.stat })
                            ] }),
                            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] leading-snug", style: { color: "rgba(148,163,184,0.55)" }, children: g.label })
                          ]
                        },
                        g.label
                      )) })
                    ] })
                  ]
                }
              ) }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "flex flex-wrap items-center justify-center gap-5", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  distExports.Link,
                  {
                    to: "/pricing",
                    className: "flex items-center gap-1.5 text-sm font-semibold transition-colors duration-150",
                    style: { color: "#818cf8" },
                    onMouseEnter: (e) => {
                      e.currentTarget.style.color = "#a5b4fc";
                    },
                    onMouseLeave: (e) => {
                      e.currentTarget.style.color = "#818cf8";
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Rocket, { size: 13 }),
                      "View rebuild pricing",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 12 })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(148,163,184,0.18)" }, children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "a",
                  {
                    href: "#how-it-works",
                    onClick: (e) => {
                      var _a;
                      e.preventDefault();
                      const el = document.getElementById("how-it-works");
                      if (el) {
                        const h = ((_a = document.querySelector("header")) == null ? void 0 : _a.getBoundingClientRect().height) ?? 80;
                        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - h - 16, behavior: "smooth" });
                      } else {
                        window.location.href = "/#how-it-works";
                      }
                    },
                    className: "flex items-center gap-1.5 text-sm font-semibold transition-colors duration-150",
                    style: { color: "rgba(148,163,184,0.4)" },
                    onMouseEnter: (e) => {
                      e.currentTarget.style.color = "rgba(148,163,184,0.75)";
                    },
                    onMouseLeave: (e) => {
                      e.currentTarget.style.color = "rgba(148,163,184,0.4)";
                    },
                    children: "How it works"
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { color: "rgba(148,163,184,0.18)" }, children: "·" }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "a",
                  {
                    href: "#built-in-open",
                    onClick: (e) => {
                      var _a;
                      e.preventDefault();
                      const el = document.getElementById("built-in-open");
                      if (el) {
                        const h = ((_a = document.querySelector("header")) == null ? void 0 : _a.getBoundingClientRect().height) ?? 80;
                        window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - h - 16, behavior: "smooth" });
                      } else {
                        window.location.href = "/#built-in-open";
                      }
                    },
                    className: "flex items-center gap-1.5 text-sm font-semibold transition-colors duration-150",
                    style: { color: "rgba(148,163,184,0.4)" },
                    onMouseEnter: (e) => {
                      e.currentTarget.style.color = "rgba(148,163,184,0.75)";
                    },
                    onMouseLeave: (e) => {
                      e.currentTarget.style.color = "rgba(148,163,184,0.4)";
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(TrendingUp, { size: 12 }),
                      "Our receipts"
                    ]
                  }
                )
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                motion.p,
                {
                  variants: fadeUp,
                  className: "text-[10px] mt-8",
                  style: { color: "rgba(148,163,184,0.2)" },
                  children: "Illustrative examples. Results vary by site. Scores based on real HTTP probing and Google Lighthouse data."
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
  ConversionSection as default
};
