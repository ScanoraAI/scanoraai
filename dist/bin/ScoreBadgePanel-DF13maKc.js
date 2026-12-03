import { r as reactExports, j as jsxRuntimeExports, a1 as CodeXml, m as motion, q as CheckCheck, s as Copy, E as ExternalLink } from "./entry-server-DtwIEntC.js";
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
import "async_hooks";
import "better-auth/react";
function ScoreBadgePanel({ auditedUrl, reportId }) {
  const [activeFormat, setActiveFormat] = reactExports.useState("markdown");
  const [copied, setCopied] = reactExports.useState(false);
  const origin = typeof window !== "undefined" ? window.location.origin : "https://scanoraai.com";
  const badgeUrl = `${origin}/api/badge?url=${encodeURIComponent(auditedUrl)}`;
  const reportUrl = reportId ? `${origin}/report/${reportId}` : origin;
  const snippets = {
    markdown: `[![ScanoraAI Score](${badgeUrl})](${reportUrl})`,
    html: `<a href="${reportUrl}" target="_blank" rel="noopener noreferrer">
  <img src="${badgeUrl}" alt="ScanoraAI Score" />
</a>`,
    url: badgeUrl
  };
  const snippet = snippets[activeFormat];
  function handleCopy() {
    var _a;
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    };
    if ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) {
      navigator.clipboard.writeText(snippet).then(done).catch(() => legacyCopy(snippet, done));
    } else {
      legacyCopy(snippet, done);
    }
  }
  function legacyCopy(text, onDone) {
    try {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.cssText = "position:fixed;top:-9999px;left:-9999px;opacity:0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      onDone();
    } catch {
    }
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-2xl p-5",
      style: { background: "#0d0f1a", border: "1px solid rgba(99,102,241,0.18)" },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2 mb-4", children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { size: 16, style: { color: "#6366f1" } }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold", style: { color: "#f1f5f9" }, children: "Embed score badge" }),
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs px-2 py-0.5 rounded-full ml-auto", style: { background: "rgba(99,102,241,0.12)", color: "#818cf8" }, children: "Auto-updates hourly" })
        ] }),
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "div",
          {
            className: "flex items-center justify-center py-4 mb-4 rounded-xl",
            style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.06)" },
            children: /* @__PURE__ */ jsxRuntimeExports.jsx(
              "img",
              {
                src: badgeUrl,
                alt: "ScanoraAI score badge preview",
                style: { height: 20 },
                loading: "lazy"
              }
            )
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex gap-1 mb-3 p-1 rounded-lg", style: { background: "rgba(255,255,255,0.03)" }, children: ["markdown", "html", "url"].map((fmt) => /* @__PURE__ */ jsxRuntimeExports.jsx(
          "button",
          {
            onClick: () => setActiveFormat(fmt),
            className: "flex-1 py-1.5 rounded-md text-xs font-semibold transition-all",
            style: {
              background: activeFormat === fmt ? "rgba(99,102,241,0.2)" : "transparent",
              color: activeFormat === fmt ? "#818cf8" : "#64748b",
              border: activeFormat === fmt ? "1px solid rgba(99,102,241,0.3)" : "1px solid transparent"
            },
            children: fmt === "markdown" ? "Markdown" : fmt === "html" ? "HTML" : "Direct URL"
          },
          fmt
        )) }),
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "relative rounded-xl overflow-hidden",
            style: { background: "rgba(0,0,0,0.35)", border: "1px solid rgba(255,255,255,0.06)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "pre",
                {
                  className: "p-3 text-xs overflow-x-auto",
                  style: { color: "#94a3b8", fontFamily: "ui-monospace, monospace", whiteSpace: "pre-wrap", wordBreak: "break-all", margin: 0 },
                  children: snippet
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                motion.button,
                {
                  onClick: handleCopy,
                  whileHover: { scale: 1.04 },
                  whileTap: { scale: 0.96 },
                  className: "absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold",
                  style: {
                    background: copied ? "rgba(34,197,94,0.15)" : "rgba(99,102,241,0.15)",
                    border: `1px solid ${copied ? "rgba(34,197,94,0.3)" : "rgba(99,102,241,0.3)"}`,
                    color: copied ? "#86efac" : "#818cf8"
                  },
                  "aria-label": "Copy embed code",
                  children: [
                    copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { size: 11 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 11 }),
                    copied ? "Copied!" : "Copy"
                  ]
                }
              )
            ]
          }
        ),
        /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs mt-3 flex items-center gap-1.5", style: { color: "#475569" }, children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 10 }),
          "Badge reflects the most recent audit of",
          " ",
          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "font-mono truncate", style: { color: "#64748b", maxWidth: 200 }, children: auditedUrl.replace(/^https?:\/\//, "") })
        ] })
      ]
    }
  );
}
export {
  ScoreBadgePanel as default
};
