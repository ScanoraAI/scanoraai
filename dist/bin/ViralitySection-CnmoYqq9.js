import { n as createLucideIcon, j as jsxRuntimeExports, m as motion, Z as Zap, p as CodeXml, G as Globe, f as ArrowRight, r as reactExports, t as Check, a0 as Copy } from "./entry-server-D4v-1-v-.js";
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
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Puzzle = createLucideIcon("Puzzle", [
  [
    "path",
    {
      d: "M19.439 7.85c-.049.322.059.648.289.878l1.568 1.568c.47.47.706 1.087.706 1.704s-.235 1.233-.706 1.704l-1.611 1.611a.98.98 0 0 1-.837.276c-.47-.07-.802-.48-.968-.925a2.501 2.501 0 1 0-3.214 3.214c.446.166.855.497.925.968a.979.979 0 0 1-.276.837l-1.61 1.61a2.404 2.404 0 0 1-1.705.707 2.402 2.402 0 0 1-1.704-.706l-1.568-1.568a1.026 1.026 0 0 0-.877-.29c-.493.074-.84.504-1.02.968a2.5 2.5 0 1 1-3.237-3.237c.464-.18.894-.527.967-1.02a1.026 1.026 0 0 0-.289-.877l-1.568-1.568A2.402 2.402 0 0 1 1.998 12c0-.617.236-1.234.706-1.704L4.23 8.77c.24-.24.581-.353.917-.303.515.077.877.528 1.073 1.01a2.5 2.5 0 1 0 3.259-3.259c-.482-.196-.933-.558-1.01-1.073-.05-.336.062-.676.303-.917l1.525-1.525A2.402 2.402 0 0 1 12 1.998c.617 0 1.234.236 1.704.706l1.568 1.568c.23.23.556.338.877.29.493-.074.84-.504 1.02-.968a2.5 2.5 0 1 1 3.237 3.237c-.464.18-.894.527-.967 1.02Z",
      key: "i0oyt7"
    }
  ]
]);
const fadeUp = {
  hidden: { opacity: 0, y: 22 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" } }
};
const stagger = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.1 } }
};
const EMBED_SNIPPET = `<a href="https://scanoraai.com/?url=YOUR_URL" target="_blank"
  style="display:inline-flex;align-items:center;gap:8px;
         padding:10px 18px;border-radius:10px;font-size:13px;
         font-weight:700;background:#6366F1;color:#fff;
         text-decoration:none;">
  ⚡ Audit this site free
</a>`;
const API_SNIPPET = `// 1. Start an audit (returns 202 Accepted)
const start = await fetch('https://scanoraai.com/api/audit', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ url: 'https://yoursite.com' }),
});
const { jobId } = await start.json();

// 2. Poll until status === 'done' (typical: 30s – 5 min)
let result;
while (true) {
  const r   = await fetch(\`https://scanoraai.com/api/audit/\${jobId}\`);
  const job = await r.json();
  if (job.status === 'done')  { result = job.result; break; }
  if (job.status === 'error') throw new Error(job.error);
  await new Promise(r => setTimeout(r, 3000));
}

console.log(result.scores);  // { performance, seo, accessibility, bestPractices }`;
const CHANNELS = [
  {
    icon: CodeXml,
    title: "REST API",
    badge: "Developers",
    accent: "#6366F1",
    description: "Integrate ScanoraAI audits directly into your own tools, dashboards, or CI/CD pipelines. POST a URL, poll for results.",
    snippet: API_SNIPPET,
    cta: "Request API Access",
    href: "/contact"
  },
  {
    icon: Globe,
    title: "Embeddable Badge",
    badge: "Any Website",
    accent: "#a763f1",
    description: 'Add a one-line "Audit this site" button to any webpage. Perfect for agencies to offer instant audits to prospects.',
    snippet: EMBED_SNIPPET,
    cta: "Get Embed Code",
    href: "/contact"
  },
  {
    icon: Puzzle,
    title: "WordPress Plugin",
    badge: "Free Download",
    accent: "#10b981",
    description: "Install the ScanoraAI plugin to embed audit buttons and live score badges anywhere on your WordPress site. Two shortcodes, full settings panel, 24h caching.",
    snippet: null,
    cta: "Download Plugin (.zip)",
    // WordPress requires plugins to be distributed as .zip archives whose
    // root contains a folder named after the plugin slug. The .zip is
    // (re)generated on every build by scripts/build-wp-plugin-zip.cjs.
    href: "/downloads/scanoraai-wp-plugin.zip"
  }
];
function CodeBlock({ code, accent }) {
  const [copied, setCopied] = reactExports.useState(false);
  function copy() {
    navigator.clipboard.writeText(code).catch(() => {
    });
    setCopied(true);
    setTimeout(() => setCopied(false), 2e3);
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "relative rounded-xl overflow-hidden mt-4",
      style: { background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.07)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "button",
          {
            onClick: copy,
            className: "absolute top-2.5 right-2.5 flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-semibold transition-colors",
            style: {
              background: copied ? `${accent}20` : "rgba(255,255,255,0.06)",
              color: copied ? accent : "#64748b",
              border: `1px solid ${copied ? `${accent}30` : "rgba(255,255,255,0.08)"}`
            },
            "aria-label": "Copy code",
            children: [
              copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 10 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 10 }),
              copied ? "Copied!" : "Copy"
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "pre",
          {
            className: "text-[11px] leading-relaxed px-4 pt-10 pb-4 overflow-x-auto",
            style: { color: "rgba(148,163,184,0.8)", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap", wordBreak: "break-all" },
            children: code
          }
        )
      ]
    }
  );
}
function ViralitySection() {
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "section",
    {
      className: "py-20 px-4 relative overflow-hidden",
      style: { background: "linear-gradient(180deg, #060810 0%, #080a14 100%)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "absolute inset-0 pointer-events-none", "aria-hidden": "true", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            bottom: "-40px",
            left: "50%",
            transform: "translateX(-50%)",
            width: 700,
            height: 300,
            background: "radial-gradient(ellipse, rgba(167,99,241,0.06) 0%, transparent 70%)"
          } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: {
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            height: "1px",
            background: "linear-gradient(90deg, transparent, rgba(167,99,241,0.15), transparent)"
          } })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "container mx-auto max-w-6xl relative z-10", children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          motion.div,
          {
            variants: stagger,
            initial: "hidden",
            whileInView: "visible",
            viewport: { once: true, margin: "-80px" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.div, { variants: fadeUp, className: "text-center mb-14", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "span",
                  {
                    className: "inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold mb-5",
                    style: { background: "rgba(167,99,241,0.08)", border: "1px solid rgba(167,99,241,0.18)", color: "#c084fc" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 10 }),
                      " Integrate anywhere"
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "h2",
                  {
                    className: "font-bold text-center tracking-tight leading-tight mb-4",
                    style: { fontSize: "clamp(1.9rem, 4vw, 3rem)", letterSpacing: "-0.035em", color: "#f1f5f9" },
                    children: [
                      "Embed audits in",
                      " ",
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: {
                        background: "linear-gradient(135deg, #c084fc, #a5b4fc)",
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                        backgroundClip: "text"
                      }, children: "your workflow." })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-base max-w-lg mx-auto", style: { color: "#94a3b8", lineHeight: 1.7 }, children: "Agencies, developers, and WordPress users — add ScanoraAI audits to any tool, site, or dashboard in minutes." })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsx(motion.div, { variants: stagger, className: "grid grid-cols-1 md:grid-cols-3 gap-6", children: CHANNELS.map((ch) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.div,
                {
                  variants: fadeUp,
                  className: "rounded-2xl flex flex-col p-6",
                  style: {
                    background: "rgba(255,255,255,0.02)",
                    border: `1px solid ${ch.accent}20`
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center justify-between mb-4", children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "div",
                        {
                          className: "w-10 h-10 rounded-xl flex items-center justify-center",
                          style: { background: `${ch.accent}12`, border: `1px solid ${ch.accent}25` },
                          children: /* @__PURE__ */ jsxRuntimeExports.jsx(ch.icon, { size: 18, style: { color: ch.accent } })
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "span",
                        {
                          className: "text-[10px] font-bold px-2.5 py-1 rounded-full",
                          style: { background: `${ch.accent}12`, color: ch.accent, border: `1px solid ${ch.accent}20` },
                          children: ch.badge
                        }
                      )
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-base font-bold mb-2", style: { color: "#e2e8f0" }, children: ch.title }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed mb-3 flex-1", style: { color: "rgba(148,163,184,0.7)" }, children: ch.description }),
                    ch.snippet && /* @__PURE__ */ jsxRuntimeExports.jsx(CodeBlock, { code: ch.snippet, accent: ch.accent }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "a",
                      {
                        href: ch.href,
                        className: "mt-5 inline-flex items-center gap-1.5 text-xs font-semibold",
                        style: { color: ch.accent },
                        children: [
                          ch.cta,
                          " ",
                          /* @__PURE__ */ jsxRuntimeExports.jsx(ArrowRight, { size: 12 })
                        ]
                      }
                    )
                  ]
                },
                ch.title
              )) })
            ]
          }
        ) })
      ]
    }
  );
}
export {
  ViralitySection as default
};
