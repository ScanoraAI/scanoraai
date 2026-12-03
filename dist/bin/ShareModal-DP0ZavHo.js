import { c as createLucideIcon, r as reactExports, j as jsxRuntimeExports, A as AnimatePresence, m as motion, X, b as CircleAlert, d as Clock, I as Info, G as Globe, q as CheckCheck, s as Copy, E as ExternalLink, t as Mail } from "./entry-server-CXQaps9y.js";
import { L as Link2 } from "./link-2-BBImCZDZ.js";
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
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Linkedin = createLucideIcon("Linkedin", [
  [
    "path",
    {
      d: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z",
      key: "c2jq9f"
    }
  ],
  ["rect", { width: "4", height: "12", x: "2", y: "9", key: "mk3on5" }],
  ["circle", { cx: "4", cy: "4", r: "2", key: "bt5ra8" }]
]);
/**
 * @license lucide-react v0.454.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */
const Twitter = createLucideIcon("Twitter", [
  [
    "path",
    {
      d: "M22 4s-.7 2.1-2 3.4c1.6 10-9.4 17.3-18 11.6 2.2.1 4.4-.6 6-2C3 15.5.5 9.6 3 5c2.2 2.6 5.6 4.1 9 4-.9-4.2 4-6.6 7-3.8 1.1 0 3-1.2 3-1.2z",
      key: "pff0z6"
    }
  ]
]);
function buildShareUrl(report) {
  const base = typeof window !== "undefined" ? window.location.origin : "";
  return `${base}/?ref=share&site=${encodeURIComponent(report.domain)}`;
}
function buildTextSummary(report) {
  const displayUrl = report.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const mediumCount = report.signals.filter((s) => s.severity === "Medium").length;
  return [
    `Website Audit Report — ${displayUrl}`,
    `Overall Score: ${report.scores.overall}/100 (Grade ${report.grades.overall})`,
    `SEO: ${report.scores.seo}  Performance: ${report.scores.performance}  UX: ${report.scores.ux}  Design: ${report.scores.design}`,
    `Critical issues: ${report.metrics.criticalCount}  Medium: ${mediumCount}`,
    ``,
    `Run a free audit at ${typeof window !== "undefined" ? window.location.origin : "scanoraai.com"}`
  ].join("\n");
}
function ShareModal({ open, onClose, report, persistentUrl }) {
  const [copied, setCopied] = reactExports.useState(false);
  const [copiedSummary, setCopiedSummary] = reactExports.useState(false);
  const [activeTab, setActiveTab] = reactExports.useState("link");
  const shareUrl = persistentUrl ?? buildShareUrl(report);
  const isPersistent = !!persistentUrl;
  const textSummary = buildTextSummary(report);
  const displayUrl = report.url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  const scoreColor = report.scores.overall >= 80 ? "#10b981" : report.scores.overall >= 60 ? "#f59e0b" : "#ef4444";
  reactExports.useEffect(() => {
    if (open) {
      setCopied(false);
      setCopiedSummary(false);
      setActiveTab("link");
    }
  }, [open]);
  reactExports.useEffect(() => {
    if (!open) return;
    const handler = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);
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
  function handleCopy() {
    var _a;
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    };
    if ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) {
      navigator.clipboard.writeText(shareUrl).then(done).catch(() => legacyCopy(shareUrl, done));
    } else {
      legacyCopy(shareUrl, done);
    }
  }
  function handleCopySummary() {
    var _a;
    const done = () => {
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 2500);
    };
    if ((_a = navigator.clipboard) == null ? void 0 : _a.writeText) {
      navigator.clipboard.writeText(textSummary).then(done).catch(() => legacyCopy(textSummary, done));
    } else {
      legacyCopy(textSummary, done);
    }
  }
  const tweetText = encodeURIComponent(`Just ran a free AI audit on ${displayUrl} — scored ${report.scores.overall}/100. ${report.metrics.criticalCount} critical issues found. Run yours free:`);
  const twitterUrl = `https://x.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const mailSubject = encodeURIComponent(`Website Audit Report: ${displayUrl}`);
  const mailBody = encodeURIComponent(`Hi,

I ran a free AI audit on ${report.url} and wanted to share the results.

${textSummary}

Run your own free audit at ${shareUrl}`);
  const mailUrl = `mailto:?subject=${mailSubject}&body=${mailBody}`;
  return /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: open && /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.18 },
        onClick: onClose,
        style: { position: "fixed", inset: 0, zIndex: 50, background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)" }
      },
      "share-backdrop"
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0, scale: 0.95, y: 12 },
        animate: { opacity: 1, scale: 1, y: 0 },
        exit: { opacity: 0, scale: 0.95, y: 8 },
        transition: { duration: 0.22, ease: "easeOut" },
        style: { position: "fixed", inset: 0, zIndex: 51, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "16px", pointerEvents: "none", overflowY: "auto" },
        children: /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            onClick: (e) => e.stopPropagation(),
            role: "dialog",
            "aria-modal": "true",
            "aria-labelledby": "share-modal-title",
            style: { pointerEvents: "auto", width: "100%", maxWidth: 480, background: "#13151f", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 16, overflow: "hidden", boxShadow: "0 24px 64px rgba(0,0,0,0.6)", display: "flex", flexDirection: "column", margin: "auto" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 20px", borderBottom: "1px solid rgba(99,102,241,0.1)", background: "rgba(99,102,241,0.04)" }, children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 10 }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { width: 32, height: 32, borderRadius: 8, background: "linear-gradient(135deg, #6366f1, #a763f1)", display: "flex", alignItems: "center", justifyContent: "center" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 14, color: "white" }) }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { id: "share-modal-title", style: { margin: 0, fontSize: 14, fontWeight: 700, color: "#f1f5f9" }, children: "Share Results" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 11, color: "#64748b" }, children: "Share your audit findings" })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("button", { onClick: onClose, "aria-label": "Close share dialog", style: { width: 28, height: 28, borderRadius: 6, border: "none", background: "rgba(255,255,255,0.06)", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "#64748b" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14 }) })
              ] }),
              /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { margin: "16px 20px 0", padding: "12px 14px", background: "rgba(255,255,255,0.02)", border: "1px solid rgba(99,102,241,0.12)", borderRadius: 10, display: "flex", alignItems: "center", gap: 12 }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { width: 44, height: 44, borderRadius: 10, flexShrink: 0, background: `${scoreColor}12`, border: `1.5px solid ${scoreColor}30`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: 16, fontWeight: 800, color: scoreColor, lineHeight: 1, fontFamily: "monospace" }, children: report.scores.overall }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: 8, color: "#64748b" }, children: "/100" })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flex: 1, minWidth: 0 }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 2px", fontSize: 12, fontWeight: 600, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }, children: report.pageTitle ?? displayUrl }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 11, color: "#64748b", fontFamily: "monospace" }, children: displayUrl })
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flexShrink: 0, textAlign: "right" }, children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4, marginBottom: 2 }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 10, color: "#ef4444" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { style: { fontSize: 10, color: "#ef4444", fontWeight: 600 }, children: [
                        report.metrics.criticalCount,
                        " critical"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", alignItems: "center", gap: 4 }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(Clock, { size: 10, color: "#64748b" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: 10, color: "#64748b" }, children: new Date(report.scannedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) })
                    ] })
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { margin: "10px 20px 0", padding: "8px 12px", background: isPersistent ? "rgba(16,185,129,0.05)" : "rgba(245,158,11,0.05)", border: `1px solid ${isPersistent ? "rgba(16,185,129,0.18)" : "rgba(245,158,11,0.18)"}`, borderRadius: 8, display: "flex", alignItems: "flex-start", gap: 8 }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(Info, { size: 11, color: isPersistent ? "#10b981" : "#f59e0b", style: { flexShrink: 0, marginTop: 1 } }),
                  /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 10, color: "#94a3b8", lineHeight: 1.5 }, children: isPersistent ? "This is a permanent link — anyone with it can view the full report at any time." : "Reports are session-only and not stored on a server. Share the link below so recipients can run their own free audit, or copy the text summary to paste anywhere." })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { display: "flex", gap: 0, padding: "12px 20px 0", borderBottom: "1px solid rgba(99,102,241,0.1)" }, children: [{ id: "link", label: "Share Link", icon: Link2 }, { id: "social", label: "Social", icon: Globe }].map((tab) => /* @__PURE__ */ jsxRuntimeExports.jsxs("button", { onClick: () => setActiveTab(tab.id), style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", fontSize: 12, fontWeight: 600, border: "none", background: "transparent", cursor: "pointer", color: activeTab === tab.id ? "#e2e8f0" : "#64748b", borderBottom: activeTab === tab.id ? "2px solid #6366f1" : "2px solid transparent", marginBottom: -1, transition: "color 0.15s" }, children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(tab.icon, { size: 12 }),
                  tab.label
                ] }, tab.id)) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { padding: "16px 20px 20px" }, children: [
                  activeTab === "link" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 10px", fontSize: 11, color: "#64748b" }, children: isPersistent ? "Permanent link — anyone with this URL can view the full report." : "Share this link — recipients can audit the same site for free." }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", gap: 8, alignItems: "stretch", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(99,102,241,0.2)", borderRadius: 10, overflow: "hidden", padding: 4 }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flex: 1, display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", minWidth: 0 }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx(Link2, { size: 12, color: "#6366f1", style: { flexShrink: 0 } }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx("span", { style: { fontSize: 11, color: "#94a3b8", fontFamily: "monospace", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 }, children: shareUrl })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.button, { onClick: handleCopy, whileHover: { scale: 1.02 }, whileTap: { scale: 0.97 }, style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 14px", borderRadius: 7, border: "none", background: copied ? "linear-gradient(135deg, #10b981, #059669)" : "linear-gradient(135deg, #6366f1, #a763f1)", color: "white", fontSize: 11, fontWeight: 700, cursor: "pointer", flexShrink: 0, transition: "background 0.2s" }, children: [
                        copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { size: 12 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12 }),
                        copied ? "Copied!" : "Copy"
                      ] })
                    ] }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { marginTop: 12 }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 6px", fontSize: 11, color: "#64748b" }, children: "Or copy a text summary to paste in Slack, email, or a doc:" }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { background: "rgba(255,255,255,0.02)", border: "1px solid rgba(99,102,241,0.15)", borderRadius: 8, padding: "10px 12px", fontFamily: "monospace", fontSize: 10, color: "#64748b", lineHeight: 1.6, whiteSpace: "pre-wrap", wordBreak: "break-word", maxHeight: 100, overflow: "hidden" }, children: textSummary }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs(motion.button, { onClick: handleCopySummary, whileHover: { scale: 1.01 }, whileTap: { scale: 0.98 }, style: { marginTop: 6, width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: 6, padding: "8px 14px", borderRadius: 8, border: "1px solid rgba(99,102,241,0.2)", background: copiedSummary ? "rgba(16,185,129,0.08)" : "rgba(99,102,241,0.06)", color: copiedSummary ? "#10b981" : "#818cf8", fontSize: 11, fontWeight: 600, cursor: "pointer", transition: "all 0.2s" }, children: [
                        copiedSummary ? /* @__PURE__ */ jsxRuntimeExports.jsx(CheckCheck, { size: 12 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 12 }),
                        copiedSummary ? "Summary copied!" : "Copy text summary"
                      ] })
                    ] })
                  ] }),
                  activeTab === "social" && /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 12px", fontSize: 11, color: "#64748b" }, children: "Share your score and invite others to audit their sites." }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { display: "flex", flexDirection: "column", gap: 8 }, children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: twitterUrl, target: "_blank", rel: "noopener noreferrer", style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, textDecoration: "none", background: "rgba(29,161,242,0.06)", border: "1px solid rgba(29,161,242,0.2)", transition: "background 0.15s" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: "rgba(29,161,242,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Twitter, { size: 15, color: "#1da1f2" }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flex: 1 }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 2px", fontSize: 12, fontWeight: 600, color: "#e2e8f0" }, children: "Share on X / Twitter" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 10, color: "#64748b" }, children: "Post your score and invite followers to audit their sites" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 11, color: "#64748b" })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: linkedInUrl, target: "_blank", rel: "noopener noreferrer", style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, textDecoration: "none", background: "rgba(10,102,194,0.06)", border: "1px solid rgba(10,102,194,0.2)", transition: "background 0.15s" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: "rgba(10,102,194,0.12)", display: "flex", alignItems: "center", justifyContent: "center" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Linkedin, { size: 15, color: "#0a66c2" }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flex: 1 }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 2px", fontSize: 12, fontWeight: 600, color: "#e2e8f0" }, children: "Share on LinkedIn" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 10, color: "#64748b" }, children: "Share with your professional network" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 11, color: "#64748b" })
                      ] }),
                      /* @__PURE__ */ jsxRuntimeExports.jsxs("a", { href: mailUrl, style: { display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 10, textDecoration: "none", background: "rgba(16,185,129,0.05)", border: "1px solid rgba(16,185,129,0.18)", transition: "background 0.15s" }, children: [
                        /* @__PURE__ */ jsxRuntimeExports.jsx("div", { style: { width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: "rgba(16,185,129,0.1)", display: "flex", alignItems: "center", justifyContent: "center" }, children: /* @__PURE__ */ jsxRuntimeExports.jsx(Mail, { size: 15, color: "#10b981" }) }),
                        /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { style: { flex: 1 }, children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: "0 0 2px", fontSize: 12, fontWeight: 600, color: "#e2e8f0" }, children: "Send via Email" }),
                          /* @__PURE__ */ jsxRuntimeExports.jsx("p", { style: { margin: 0, fontSize: 10, color: "#64748b" }, children: "Email the summary to a client or colleague" })
                        ] }),
                        /* @__PURE__ */ jsxRuntimeExports.jsx(ExternalLink, { size: 11, color: "#64748b" })
                      ] })
                    ] })
                  ] })
                ] })
              ] })
            ]
          }
        )
      },
      "share-modal"
    )
  ] }) });
}
export {
  ShareModal as default
};
