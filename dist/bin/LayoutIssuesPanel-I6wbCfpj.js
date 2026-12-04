import { j as jsxRuntimeExports, Z as Zap, l as TriangleAlert, a1 as CodeXml, r as reactExports, h as ChevronUp, g as ChevronDown, A as AnimatePresence, m as motion } from "./entry-server-jtLbnMxx.js";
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
function SubPanel({
  title,
  subtitle,
  icon,
  iconColor,
  badgeText,
  badgeColor,
  children,
  defaultOpen
}) {
  const [open, setOpen] = reactExports.useState(defaultOpen ?? false);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "border-b last:border-b-0", style: { borderColor: "rgba(255,255,255,0.05)" }, children: [
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "button",
      {
        onClick: () => setOpen((o) => !o),
        className: "w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.015]",
        "aria-expanded": open,
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "div",
            {
              className: "w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0",
              style: { background: `${iconColor}15` },
              children: icon
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-sm font-semibold text-foreground", children: title }),
            /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs text-muted-foreground", children: subtitle })
          ] }),
          /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0",
              style: {
                background: `${badgeColor}12`,
                border: `1px solid ${badgeColor}30`,
                color: badgeColor
              },
              children: badgeText
            }
          ),
          open ? /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronUp, { size: 14, style: { color: "#64748b", flexShrink: 0 } }) : /* @__PURE__ */ jsxRuntimeExports.jsx(ChevronDown, { size: 14, style: { color: "#64748b", flexShrink: 0 } })
        ]
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { initial: false, children: open && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { height: 0, opacity: 0 },
        animate: { height: "auto", opacity: 1 },
        exit: { height: 0, opacity: 0 },
        transition: { duration: 0.22 },
        className: "overflow-hidden",
        children: /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "px-5 pb-4", children })
      }
    ) })
  ] });
}
function LayoutIssuesPanel({ clsElements, siteFacts, clsScore }) {
  const hasClsElements = clsElements && clsElements.length > 0;
  const renderBlocking = siteFacts == null ? void 0 : siteFacts.renderBlocking;
  const hasRenderBlocking = renderBlocking && (renderBlocking.stylesheets > 0 || renderBlocking.blockingScripts > 0);
  if (!hasClsElements && !hasRenderBlocking) return null;
  const clsNum = parseFloat(clsScore);
  const clsBadgeColor = clsNum > 0.25 ? "#ef4444" : clsNum > 0.1 ? "#f59e0b" : "#10b981";
  const totalBlocking = ((renderBlocking == null ? void 0 : renderBlocking.stylesheets) ?? 0) + ((renderBlocking == null ? void 0 : renderBlocking.blockingScripts) ?? 0);
  const blockingColor = totalBlocking > 5 ? "#ef4444" : totalBlocking > 2 ? "#f59e0b" : "#f59e0b";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "div",
    {
      className: "rounded-2xl border overflow-hidden",
      style: {
        borderColor: "rgba(99,102,241,0.15)",
        background: "rgba(255,255,255,0.01)"
      },
      children: [
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "px-5 py-3 border-b flex items-center gap-2",
            style: {
              borderColor: "rgba(99,102,241,0.1)",
              background: "rgba(99,102,241,0.04)"
            },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsx(Zap, { size: 14, style: { color: "#6366F1" } }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold text-foreground", children: "Layout & Render Issues" }),
              /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "ml-auto text-xs text-muted-foreground", children: "Directly from Lighthouse audit" })
            ]
          }
        ),
        hasClsElements && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SubPanel,
          {
            title: "Cumulative Layout Shift (CLS) Elements",
            subtitle: `${clsElements.length} element${clsElements.length !== 1 ? "s" : ""} causing layout shifts · CLS score: ${clsScore}`,
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(TriangleAlert, { size: 13, style: { color: "#f59e0b" } }),
            iconColor: "#f59e0b",
            badgeText: `CLS ${clsScore}`,
            badgeColor: clsBadgeColor,
            defaultOpen: clsNum > 0.1,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-2", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground mb-3 leading-relaxed", children: [
                "These DOM elements shifted position during page load, causing a poor visual experience. Fix by adding explicit ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[10px] px-1 py-0.5 rounded", style: { background: "rgba(99,102,241,0.1)", color: "#818cf8" }, children: "width" }),
                " and",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[10px] px-1 py-0.5 rounded", style: { background: "rgba(99,102,241,0.1)", color: "#818cf8" }, children: "height" }),
                " attributes on images and reserving space for ads/embeds."
              ] }),
              clsElements.map((el, i) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-center gap-3 px-3 py-2.5 rounded-lg",
                  style: {
                    background: "rgba(245,158,11,0.04)",
                    border: "1px solid rgba(245,158,11,0.12)"
                  },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-[10px] font-bold font-mono",
                        style: { background: "rgba(245,158,11,0.12)", color: "#f59e0b" },
                        children: i + 1
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex-1 min-w-0", children: el.selector ? /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "code",
                      {
                        className: "text-[11px] font-mono block truncate",
                        style: { color: "#fbbf24" },
                        children: el.selector
                      }
                    ) : /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-xs text-muted-foreground italic", children: "Unknown element" }) }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "div",
                      {
                        className: "text-[10px] font-bold font-mono px-2 py-0.5 rounded flex-shrink-0",
                        style: {
                          background: "rgba(245,158,11,0.1)",
                          color: "#f59e0b",
                          border: "1px solid rgba(245,158,11,0.2)"
                        },
                        children: [
                          "shift ",
                          (el.shiftValue ?? 0).toFixed(4)
                        ]
                      }
                    )
                  ]
                },
                i
              ))
            ] })
          }
        ),
        hasRenderBlocking && /* @__PURE__ */ jsxRuntimeExports.jsx(
          SubPanel,
          {
            title: "Render-Blocking Resources",
            subtitle: `${totalBlocking} resource${totalBlocking !== 1 ? "s" : ""} blocking first paint — ${renderBlocking.stylesheets} CSS, ${renderBlocking.blockingScripts} JS`,
            icon: /* @__PURE__ */ jsxRuntimeExports.jsx(CodeXml, { size: 13, style: { color: "#ef4444" } }),
            iconColor: "#ef4444",
            badgeText: `${totalBlocking} blocking`,
            badgeColor: blockingColor,
            defaultOpen: totalBlocking > 3,
            children: /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "space-y-3", children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-xs text-muted-foreground leading-relaxed", children: [
                "Resources in ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[10px] px-1 py-0.5 rounded", style: { background: "rgba(99,102,241,0.1)", color: "#818cf8" }, children: "<head>" }),
                " without",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[10px] px-1 py-0.5 rounded", style: { background: "rgba(99,102,241,0.1)", color: "#818cf8" }, children: "async" }),
                " or",
                " ",
                /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono text-[10px] px-1 py-0.5 rounded", style: { background: "rgba(99,102,241,0.1)", color: "#818cf8" }, children: "defer" }),
                " block the browser from rendering until they finish downloading. This directly delays First Contentful Paint (FCP)."
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "grid grid-cols-2 gap-3", children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "rounded-lg p-3 text-center",
                    style: {
                      background: "rgba(239,68,68,0.04)",
                      border: "1px solid rgba(239,68,68,0.15)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "p",
                        {
                          className: "text-2xl font-black font-mono mb-0.5",
                          style: { color: renderBlocking.stylesheets > 0 ? "#ef4444" : "#10b981" },
                          children: renderBlocking.stylesheets
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "Blocking stylesheets" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[9px] mt-1", style: { color: "#64748b" }, children: [
                        "Use ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: 'media="print"' }),
                        " trick or inline critical CSS"
                      ] })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "rounded-lg p-3 text-center",
                    style: {
                      background: "rgba(239,68,68,0.04)",
                      border: "1px solid rgba(239,68,68,0.15)"
                    },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(
                        "p",
                        {
                          className: "text-2xl font-black font-mono mb-0.5",
                          style: { color: renderBlocking.blockingScripts > 0 ? "#ef4444" : "#10b981" },
                          children: renderBlocking.blockingScripts
                        }
                      ),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] text-muted-foreground", children: "Blocking scripts" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[9px] mt-1", style: { color: "#64748b" }, children: [
                        "Add ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "defer" }),
                        " or ",
                        /* @__PURE__ */ jsxRuntimeExports.jsx("code", { className: "font-mono", children: "async" }),
                        " attribute"
                      ] })
                    ]
                  }
                )
              ] }),
              renderBlocking.blockingScripts > 0 && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "rounded-lg overflow-hidden",
                  style: { border: "1px solid rgba(34,197,94,0.2)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "div",
                      {
                        className: "px-3 py-1.5 text-[10px] font-semibold",
                        style: { background: "rgba(34,197,94,0.08)", color: "#22c55e" },
                        children: "✓ Quick fix — add defer to your scripts"
                      }
                    ),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(
                      "pre",
                      {
                        className: "px-3 py-2 text-[10px] overflow-x-auto",
                        style: { background: "rgba(0,0,0,0.3)", color: "#94a3b8" },
                        children: `<!-- Before (blocking) -->
<script src="your-script.js"><\/script>

<!-- After (non-blocking) -->
<script src="your-script.js" defer><\/script>`
                      }
                    )
                  ]
                }
              )
            ] })
          }
        )
      ]
    }
  );
}
export {
  LayoutIssuesPanel as default
};
