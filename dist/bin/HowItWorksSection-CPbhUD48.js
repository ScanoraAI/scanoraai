import { j as jsxRuntimeExports, m as motion, Z as Zap, G as Globe, b as ChartNoAxesColumn, p as CodeXml } from "./entry-server-MrySqcdF.js";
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
function HowItWorksSection() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      id: "how-it-works",
      className: "relative py-14 overflow-hidden",
      style: {
        background: "linear-gradient(180deg, #03040e 0%, #060818 100%)",
        scrollMarginTop: "96px"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              backgroundImage: "linear-gradient(rgba(99,102,241,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(99,102,241,0.04) 1px, transparent 1px)",
              backgroundSize: "40px 40px"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "absolute inset-0 pointer-events-none",
            style: {
              background: "radial-gradient(ellipse 80% 50% at 50% 50%, rgba(99,102,241,0.07) 0%, transparent 70%)"
            }
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "relative z-10 max-w-6xl mx-auto px-6", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 20 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.5 },
              className: "text-center mb-10",
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "inline-flex items-center gap-2 px-4 py-1.5 rounded-full mb-5 text-xs font-bold uppercase tracking-widest",
                    style: {
                      background: "rgba(99,102,241,0.12)",
                      border: "1px solid rgba(99,102,241,0.3)",
                      color: "#818cf8"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 11, fill: "currentColor" }),
                      " How It Works"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "text-3xl md:text-4xl font-black text-white mb-3",
                    style: { letterSpacing: "-0.02em" },
                    children: [
                      "From URL to fixes in",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          style: {
                            background: "linear-gradient(90deg, #6366f1, #a763f1)",
                            WebkitBackgroundClip: "text",
                            WebkitTextFillColor: "transparent"
                          },
                          children: "30s to a few minutes"
                        }
                      )
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "p",
                  {
                    className: "text-sm",
                    style: {
                      color: "rgba(148,163,184,0.7)",
                      maxWidth: "52ch",
                      margin: "0 auto"
                    },
                    children: "No sign-up. No fluff. Lighthouse + 18 verified sources, AI-explained fixes, copy-paste code. Timing depends on site complexity."
                  }
                )
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5", children: [
            {
              step: "01",
              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Globe, { size: 22 }),
              title: "Paste your URL",
              desc: "Enter any live URL. No account, no install — scan starts in one click.",
              color: "#6366f1",
              glow: "rgba(99,102,241,0.25)"
            },
            {
              step: "02",
              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 22 }),
              title: "Live Lighthouse run",
              desc: "We hit Google's PageSpeed API directly. Fresh data every time — never cached.",
              color: "#00e5ff",
              glow: "rgba(0,229,255,0.2)"
            },
            {
              step: "03",
              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(ChartNoAxesColumn, { size: 22 }),
              title: "AI ranks every fix",
              desc: "Each issue explained in plain English, sorted by the impact it has on your rankings.",
              color: "#a763f1",
              glow: "rgba(167,99,241,0.25)"
            },
            {
              step: "04",
              icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { size: 22 }),
              title: "Fix it yourself or let us",
              desc: "Copy-paste code snippets for DIY fixes, or hand it off for a full AI-powered rebuild.",
              color: "#22c55e",
              glow: "rgba(34,197,94,0.2)"
            }
          ].map((s, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
            motion.div,
            {
              initial: { opacity: 0, y: 28 },
              whileInView: { opacity: 1, y: 0 },
              viewport: { once: true },
              transition: { duration: 0.45, delay: i * 0.1 },
              whileHover: { y: -5 },
              className: "relative flex flex-col gap-4 p-6 rounded-2xl",
              style: {
                background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.07)",
                backdropFilter: "blur(12px)",
                boxShadow: `0 0 0 1px rgba(255,255,255,0.04), 0 8px 32px rgba(0,0,0,0.4)`
              },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "absolute top-4 right-5 text-[11px] font-black",
                    style: {
                      color: "rgba(255,255,255,0.1)",
                      letterSpacing: "0.05em"
                    },
                    children: s.step
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0",
                    style: {
                      background: `rgba(${s.color === "#6366f1" ? "99,102,241" : s.color === "#00e5ff" ? "0,229,255" : s.color === "#a763f1" ? "167,99,241" : "34,197,94"},0.12)`,
                      border: `1px solid ${s.color}30`,
                      color: s.color,
                      boxShadow: `0 0 20px ${s.glow}`
                    },
                    children: s.icon
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "text-sm font-bold text-white mb-1.5", children: s.title }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "div",
                    {
                      className: "text-xs leading-relaxed",
                      style: { color: "rgba(148,163,184,0.75)" },
                      children: s.desc
                    }
                  )
                ] }),
                i < 3 && /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-xs",
                    style: { color: "rgba(99,102,241,0.4)" },
                    children: "›"
                  }
                )
              ]
            },
            s.step
          )) })
        ] })
      ]
    }
  );
}
export {
  HowItWorksSection as default
};
