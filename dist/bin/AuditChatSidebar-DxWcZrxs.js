import { c as createLucideIcon, j as jsxRuntimeExports, v as User, r as reactExports, w as Check, s as Copy, A as AnimatePresence, m as motion, X, i as Sparkles, b as CircleAlert, x as Send } from "./entry-server-DtwIEntC.js";
import { R as RotateCcw } from "./rotate-ccw-Bp9vBnJI.js";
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
const Bot = createLucideIcon("Bot", [
  ["path", { d: "M12 8V4H8", key: "hb8ula" }],
  ["rect", { width: "16", height: "12", x: "4", y: "8", rx: "2", key: "enze0r" }],
  ["path", { d: "M2 14h2", key: "vft8re" }],
  ["path", { d: "M20 14h2", key: "4cs60a" }],
  ["path", { d: "M15 13v2", key: "1xurst" }],
  ["path", { d: "M9 13v2", key: "rq6x2g" }]
]);
function CopyButton({ text }) {
  const [copied, setCopied] = reactExports.useState(false);
  const handleCopy = reactExports.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2e3);
    } catch {
      const el = document.createElement("textarea");
      el.value = text;
      el.style.position = "fixed";
      el.style.opacity = "0";
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2e3);
    }
  }, [text]);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(
    "button",
    {
      onClick: handleCopy,
      title: copied ? "Copied!" : "Copy code",
      "aria-label": copied ? "Code copied to clipboard" : "Copy code to clipboard",
      className: "flex items-center gap-1 px-2 py-1 rounded text-[10px] font-medium transition-all duration-200",
      style: {
        background: copied ? "rgba(16,185,129,0.15)" : "rgba(255,255,255,0.06)",
        color: copied ? "#10b981" : "rgba(148,163,184,0.7)",
        border: `1px solid ${copied ? "rgba(16,185,129,0.3)" : "rgba(255,255,255,0.08)"}`
      },
      children: [
        copied ? /* @__PURE__ */ jsxRuntimeExports.jsx(Check, { size: 9 }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Copy, { size: 9 }),
        copied ? "Copied!" : "Copy"
      ]
    }
  );
}
function renderMarkdown(content) {
  var _a;
  const nodes = [];
  let key = 0;
  const parts = content.split(/(```[\s\S]*?```)/g);
  for (const part of parts) {
    const codeMatch = part.match(/^```(\w*)\n?([\s\S]*?)```$/);
    if (codeMatch) {
      const lang = codeMatch[1] || "text";
      const code = ((_a = codeMatch[2]) == null ? void 0 : _a.trim()) ?? "";
      nodes.push(
        /* @__PURE__ */ jsxRuntimeExports.jsxs(
          "div",
          {
            className: "my-3 rounded-xl overflow-hidden",
            style: { background: "rgba(0,0,0,0.5)", border: "1px solid rgba(99,102,241,0.2)" },
            children: [
              /* @__PURE__ */ jsxRuntimeExports.jsxs(
                "div",
                {
                  className: "flex items-center justify-between px-3 py-2",
                  style: { background: "rgba(99,102,241,0.08)", borderBottom: "1px solid rgba(99,102,241,0.12)" },
                  children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[10px] font-mono font-semibold", style: { color: "#818cf8" }, children: lang }),
                    /* @__PURE__ */ jsxRuntimeExports.jsx(CopyButton, { text: code })
                  ]
                }
              ),
              /* @__PURE__ */ jsxRuntimeExports.jsx(
                "pre",
                {
                  className: "px-4 py-3 overflow-x-auto text-[12px] leading-relaxed font-mono",
                  style: { color: "#e2e8f0", scrollbarWidth: "thin" },
                  children: /* @__PURE__ */ jsxRuntimeExports.jsx("code", { children: code })
                }
              )
            ]
          },
          key++
        )
      );
      continue;
    }
    const lines = part.split("\n");
    const listItems = [];
    const flushList = () => {
      if (listItems.length > 0) {
        nodes.push(
          /* @__PURE__ */ jsxRuntimeExports.jsx("ul", { className: "my-2 space-y-1 pl-4", children: listItems.splice(0) }, key++)
        );
      }
    };
    for (const line of lines) {
      if (!line.trim()) {
        flushList();
        nodes.push(/* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "h-1.5" }, key++));
        continue;
      }
      if (line.startsWith("## ")) {
        flushList();
        nodes.push(
          /* @__PURE__ */ jsxRuntimeExports.jsx("h3", { className: "text-sm font-bold mt-3 mb-1.5", style: { color: "#e2e8f0" }, children: renderInline(line.slice(3)) }, key++)
        );
        continue;
      }
      if (line.startsWith("### ")) {
        flushList();
        nodes.push(
          /* @__PURE__ */ jsxRuntimeExports.jsx("h4", { className: "text-xs font-bold mt-2 mb-1", style: { color: "#cbd5e1" }, children: renderInline(line.slice(4)) }, key++)
        );
        continue;
      }
      if (line.match(/^[-*•] /)) {
        listItems.push(
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "li",
            {
              className: "flex items-start gap-2 text-xs leading-relaxed",
              style: { color: "rgba(203,213,225,0.85)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "mt-1.5 w-1 h-1 rounded-full flex-shrink-0", style: { background: "#6366F1" } }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: renderInline(line.slice(2)) })
              ]
            },
            key++
          )
        );
        continue;
      }
      const numMatch = line.match(/^(\d+)\. (.+)/);
      if (numMatch) {
        listItems.push(
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "li",
            {
              className: "flex items-start gap-2 text-xs leading-relaxed",
              style: { color: "rgba(203,213,225,0.85)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("span", { className: "flex-shrink-0 text-[10px] font-bold tabular-nums mt-0.5", style: { color: "#6366F1" }, children: [
                  numMatch[1],
                  "."
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: renderInline(numMatch[2] ?? "") })
              ]
            },
            key++
          )
        );
        continue;
      }
      flushList();
      nodes.push(
        /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-xs leading-relaxed", style: { color: "rgba(203,213,225,0.85)" }, children: renderInline(line) }, key++)
      );
    }
    flushList();
  }
  return nodes;
}
function renderInline(text) {
  const parts = [];
  let remaining = text;
  let key = 0;
  while (remaining.length > 0) {
    const boldMatch = remaining.match(/^(.*?)\*\*(.+?)\*\*(.*)/s);
    if (boldMatch) {
      if (boldMatch[1]) parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: renderInline(boldMatch[1]) }, key++));
      parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("strong", { style: { color: "#e2e8f0", fontWeight: 700 }, children: boldMatch[2] }, key++));
      remaining = boldMatch[3] ?? "";
      continue;
    }
    const italicMatch = remaining.match(/^(.*?)\*(.+?)\*(.*)/s);
    if (italicMatch) {
      if (italicMatch[1]) parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: italicMatch[1] }, key++));
      parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("em", { style: { color: "#cbd5e1" }, children: italicMatch[2] }, key++));
      remaining = italicMatch[3] ?? "";
      continue;
    }
    const codeMatch = remaining.match(/^(.*?)`(.+?)`(.*)/s);
    if (codeMatch) {
      if (codeMatch[1]) parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: codeMatch[1] }, key++));
      parts.push(
        /* @__PURE__ */ jsxRuntimeExports.jsx(
          "code",
          {
            className: "px-1.5 py-0.5 rounded text-[11px] font-mono",
            style: { background: "rgba(99,102,241,0.15)", color: "#a5b4fc", border: "1px solid rgba(99,102,241,0.2)" },
            children: codeMatch[2]
          },
          key++
        )
      );
      remaining = codeMatch[3] ?? "";
      continue;
    }
    parts.push(/* @__PURE__ */ jsxRuntimeExports.jsx("span", { children: remaining }, key++));
    break;
  }
  return parts.length === 1 ? parts[0] : /* @__PURE__ */ jsxRuntimeExports.jsx(jsxRuntimeExports.Fragment, { children: parts });
}
function StreamingCursor() {
  return /* @__PURE__ */ jsxRuntimeExports.jsx(
    "span",
    {
      className: "inline-block w-0.5 h-3.5 ml-0.5 align-middle rounded-full",
      style: {
        background: "#6366F1",
        animation: "scanora-blink 0.8s ease-in-out infinite",
        boxShadow: "0 0 6px rgba(99,102,241,0.8)"
      }
    }
  );
}
function ChatMessage({ message }) {
  const isUser = message.role === "user";
  if (isUser) {
    return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-end justify-end gap-2.5 group", children: [
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "max-w-[82%] px-4 py-2.5 rounded-2xl rounded-br-sm text-xs leading-relaxed",
          style: {
            background: "linear-gradient(135deg, #6366F1, #a763f1)",
            color: "#fff",
            boxShadow: "0 4px 20px rgba(99,102,241,0.3)"
          },
          children: message.content
        }
      ),
      /* @__PURE__ */ jsxRuntimeExports.jsx(
        "div",
        {
          className: "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mb-0.5",
          style: { background: "rgba(99,102,241,0.15)", border: "1px solid rgba(99,102,241,0.3)" },
          children: /* @__PURE__ */ jsxRuntimeExports.jsx(User, { size: 12, style: { color: "#818cf8" } })
        }
      )
    ] });
  }
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-start gap-2.5 group", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(
      "div",
      {
        className: "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5",
        style: {
          background: "linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))",
          border: "1px solid rgba(99,102,241,0.35)",
          boxShadow: "0 0 12px rgba(99,102,241,0.2)"
        },
        children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { size: 12, style: { color: "#818cf8" } })
      }
    ),
    /* @__PURE__ */ jsxRuntimeExports.jsxs(
      "div",
      {
        className: "flex-1 min-w-0 px-4 py-3 rounded-2xl rounded-tl-sm",
        style: {
          background: "rgba(255,255,255,0.03)",
          border: "1px solid rgba(99,102,241,0.15)"
        },
        children: [
          message.content ? renderMarkdown(message.content) : /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex items-center gap-1.5 py-1", children: [0, 1, 2].map((i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
            "span",
            {
              className: "w-1.5 h-1.5 rounded-full",
              style: {
                background: "#6366F1",
                animation: `scanora-bounce 1.2s ease-in-out ${i * 0.2}s infinite`,
                display: "inline-block"
              }
            },
            i
          )) }),
          message.isStreaming && message.content && /* @__PURE__ */ jsxRuntimeExports.jsx(StreamingCursor, {})
        ]
      }
    )
  ] });
}
function buildSuggestions(result) {
  const suggestions = [];
  suggestions.push(`Why did ${result.domain} score ${result.scores.overall}/100?`);
  const hasVitals = !!result.lighthouseAvailable;
  if (hasVitals && result.scores.performance < 80 && result.metrics.lcpSeconds) {
    const lcp = result.metrics.lcpSeconds;
    suggestions.push(`How do I improve my LCP of ${lcp}s?`);
  }
  const critical = result.signals.find((i) => i.severity === "Critical");
  if (critical) {
    suggestions.push(`Give me the exact fix for: ${critical.title}`);
  }
  if (result.scores.seo < 85) {
    suggestions.push(`What's hurting my SEO score the most?`);
  }
  const topRec = result.recommendations[0];
  if (topRec) {
    suggestions.push(`Show me the code to fix "${topRec.title}"`);
  }
  if (hasVitals && result.metrics.accessibilityScore < 90) {
    suggestions.push(`How do I improve my accessibility score?`);
  }
  const quickWins = result.recommendations.filter((r) => r.effort === "Low");
  if (quickWins.length > 0) {
    suggestions.push(`What are the quickest wins I can implement today?`);
  }
  if (hasVitals && result.metrics.clsScore) {
    const clsNum = parseFloat(result.metrics.clsScore);
    if (!isNaN(clsNum) && clsNum > 0.1) {
      suggestions.push(`My CLS is ${result.metrics.clsScore} — how do I fix layout shift?`);
    }
  }
  if (hasVitals && result.metrics.tbtMs > 200) {
    suggestions.push(`How do I reduce my Total Blocking Time of ${result.metrics.tbtMs}ms?`);
  }
  suggestions.push(`Which fix will have the biggest impact on my Google ranking?`);
  suggestions.push(`Explain my overall score in plain English`);
  return [...new Set(suggestions)].slice(0, 5);
}
function SuggestedQuestions({ result, onSelect, disabled }) {
  const questions = buildSuggestions(result);
  return /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "px-4 pb-3", children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[10px] font-semibold mb-2 uppercase tracking-wider", style: { color: "rgba(148,163,184,0.4)" }, children: "Suggested questions" }),
    /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "flex flex-wrap gap-1.5", children: questions.map((q, i) => /* @__PURE__ */ jsxRuntimeExports.jsx(
      "button",
      {
        onClick: () => onSelect(q),
        disabled,
        className: "text-[11px] px-3 py-1.5 rounded-full text-left transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed",
        style: {
          background: "rgba(99,102,241,0.08)",
          border: "1px solid rgba(99,102,241,0.2)",
          color: "#a5b4fc",
          lineHeight: 1.3
        },
        children: q
      },
      i
    )) })
  ] });
}
function buildAuditContext(result) {
  const lighthouseAvailable = !!result.lighthouseAvailable;
  return {
    url: result.url,
    overallScore: result.scores.overall,
    scores: {
      seo: result.scores.seo,
      performance: result.scores.performance,
      accessibility: result.metrics.accessibilityScore,
      ux: result.scores.ux,
      design: result.scores.design
    },
    dataSources: result.dataSources ?? null,
    measurementContext: lighthouseAvailable ? "Lighthouse/PSI ran successfully. Vitals are measured." : "Lighthouse/PSI did NOT run for this audit. Core Web Vitals are not available — do not invent or estimate them.",
    issues: result.signals.slice(0, 20).map((i) => ({
      title: i.title,
      severity: i.severity,
      category: i.category,
      description: i.description
    })),
    recommendations: result.recommendations.slice(0, 10).map((r) => ({
      priority: r.priority,
      title: r.title,
      description: r.description,
      estimatedImpact: r.estimatedImpact,
      effort: r.effort
    })),
    ...lighthouseAvailable ? {
      metrics: {
        lcpSeconds: result.metrics.lcpSeconds,
        fcpSeconds: result.metrics.fcpSeconds,
        tbtMs: result.metrics.tbtMs,
        clsScore: result.metrics.clsScore,
        loadTime: result.metrics.loadTime
      }
    } : {},
    auditSummary: result.auditSummary
  };
}
function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}
const WELCOME_MESSAGE = {
  id: "welcome",
  role: "assistant",
  content: ""
  // filled dynamically
};
function AuditChatSidebar({ isOpen, onClose, result, auditId }) {
  const [messages, setMessages] = reactExports.useState([]);
  const [input, setInput] = reactExports.useState("");
  const [isStreaming, setIsStreaming] = reactExports.useState(false);
  const [error, setError] = reactExports.useState(null);
  const [showSuggestions, setShowSuggestions] = reactExports.useState(true);
  const messagesEndRef = reactExports.useRef(null);
  const inputRef = reactExports.useRef(null);
  const abortRef = reactExports.useRef(null);
  const welcomeContent = `Hi! I'm ScanoraAI — I've just finished analysing **${result.domain}** and I'm ready to help you fix it.

Your site scored **${result.scores.overall}/100** overall. ${result.scores.overall >= 80 ? "That's a solid foundation — let's push it higher." : result.scores.overall >= 60 ? "There's meaningful room to improve, especially in " + (result.scores.performance < result.scores.seo ? "performance" : "SEO") + "." : "There are some important issues to address — the good news is most are fixable quickly."}

I can explain any score, give you exact copy-paste code fixes, or walk you through the highest-impact changes. What would you like to tackle first?`;
  reactExports.useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{ ...WELCOME_MESSAGE, id: generateId(), content: welcomeContent }]);
      setShowSuggestions(true);
    }
  }, [isOpen]);
  reactExports.useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);
  reactExports.useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        var _a;
        return (_a = inputRef.current) == null ? void 0 : _a.focus();
      }, 350);
    }
  }, [isOpen]);
  reactExports.useEffect(() => {
    const handler = (e) => {
      if (e.key === "Escape" && isOpen && !isStreaming) onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [isOpen, isStreaming, onClose]);
  reactExports.useEffect(() => {
    return () => {
      var _a;
      (_a = abortRef.current) == null ? void 0 : _a.abort();
    };
  }, []);
  const sendMessage = reactExports.useCallback(async (text) => {
    var _a;
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;
    setError(null);
    setShowSuggestions(false);
    const userMsg = { id: generateId(), role: "user", content: trimmed };
    const assistantId = generateId();
    const assistantMsg = { id: assistantId, role: "assistant", content: "", isStreaming: true };
    setMessages((prev) => [...prev, userMsg, assistantMsg]);
    setInput("");
    setIsStreaming(true);
    const history = [...messages.filter((m) => m.id !== "welcome" && !m.isStreaming), userMsg].map((m) => ({ role: m.role, content: m.content }));
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/chat/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: history,
          auditContext: buildAuditContext(result),
          // When present, the server cross-references this against its job
          // store and re-derives trusted URL + scores. Opt-in for backwards
          // compatibility — server still sanitises context if absent.
          ...auditId ? { auditId } : {}
        }),
        signal: controller.signal
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const errMsg = data.error ?? `Request failed (${res.status})`;
        if (res.status === 503) {
          setMessages((prev) => prev.map(
            (m) => m.id === assistantId ? { ...m, content: "⚠️ **API key not configured yet.**\n\nTo enable the AI chat assistant, add your OpenAI API key in **Settings → Secrets**. Once added, come back and I'll be ready to help!", isStreaming: false } : m
          ));
        } else {
          throw new Error(errMsg);
        }
        setIsStreaming(false);
        return;
      }
      const reader = (_a = res.body) == null ? void 0 : _a.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error("No response stream");
      let accumulated = "";
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const current = accumulated;
        setMessages((prev) => prev.map(
          (m) => m.id === assistantId ? { ...m, content: current, isStreaming: true } : m
        ));
      }
      setMessages((prev) => prev.map(
        (m) => m.id === assistantId ? { ...m, isStreaming: false } : m
      ));
    } catch (err) {
      if (err.name === "AbortError") return;
      const msg = err instanceof Error ? err.message : "Something went wrong";
      setError(msg);
      setMessages((prev) => prev.map(
        (m) => m.id === assistantId ? { ...m, content: `Sorry, I ran into an error: ${msg}

Please try again.`, isStreaming: false } : m
      ));
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [isStreaming, messages, result]);
  const handleSubmit = (e) => {
    e.preventDefault();
    void sendMessage(input);
  };
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };
  const handleReset = () => {
    var _a;
    (_a = abortRef.current) == null ? void 0 : _a.abort();
    setMessages([{ ...WELCOME_MESSAGE, id: generateId(), content: welcomeContent }]);
    setInput("");
    setIsStreaming(false);
    setError(null);
    setShowSuggestions(true);
  };
  const handleSuggestion = (q) => {
    void sendMessage(q);
  };
  const scoreColor = (s) => s >= 80 ? "#10b981" : s >= 60 ? "#f59e0b" : "#ef4444";
  return /* @__PURE__ */ jsxRuntimeExports.jsxs(jsxRuntimeExports.Fragment, { children: [
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isOpen && /* @__PURE__ */ jsxRuntimeExports.jsx(
      motion.div,
      {
        initial: { opacity: 0 },
        animate: { opacity: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.25 },
        className: "fixed inset-0 z-40 lg:hidden",
        style: { background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)" },
        onClick: onClose,
        "aria-hidden": "true"
      },
      "backdrop"
    ) }),
    /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: isOpen && /* @__PURE__ */ jsxRuntimeExports.jsxs(
      motion.aside,
      {
        initial: { x: "100%", opacity: 0 },
        animate: { x: 0, opacity: 1 },
        exit: { x: "100%", opacity: 0 },
        transition: { type: "spring", stiffness: 320, damping: 32, mass: 0.9 },
        className: "fixed top-0 right-0 bottom-0 z-50 flex flex-col",
        style: {
          width: "min(420px, 100vw)",
          background: "rgba(6,8,20,0.98)",
          borderLeft: "1px solid rgba(99,102,241,0.2)",
          boxShadow: "-20px 0 80px rgba(0,0,0,0.6), -4px 0 20px rgba(99,102,241,0.08)"
        },
        role: "complementary",
        "aria-label": "AI chat assistant",
        children: [
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center gap-3 px-4 py-3.5 flex-shrink-0",
              style: { borderBottom: "1px solid rgba(99,102,241,0.12)", background: "rgba(99,102,241,0.04)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(
                  "div",
                  {
                    className: "w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0",
                    style: {
                      background: "linear-gradient(135deg, rgba(99,102,241,0.25), rgba(167,99,241,0.2))",
                      border: "1px solid rgba(99,102,241,0.35)",
                      boxShadow: "0 0 16px rgba(99,102,241,0.25)"
                    },
                    children: /* @__PURE__ */ jsxRuntimeExports.jsx(Bot, { size: 14, style: { color: "#818cf8" } })
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex-1 min-w-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-2", children: [
                    /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-sm font-bold text-white", children: "ScanoraAI" }),
                    /* @__PURE__ */ jsxRuntimeExports.jsxs(
                      "span",
                      {
                        className: "flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold",
                        style: { background: "rgba(16,185,129,0.12)", color: "#10b981", border: "1px solid rgba(16,185,129,0.25)" },
                        children: [
                          /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-1 h-1 rounded-full bg-green-400 animate-pulse" }),
                          "Live"
                        ]
                      }
                    )
                  ] }),
                  /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] truncate", style: { color: "#64748b" }, children: [
                    "Analysed: ",
                    result.domain
                  ] })
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { className: "hidden sm:flex items-center gap-1 flex-shrink-0", children: [
                  { label: "SEO", val: result.scores.seo },
                  { label: "Perf", val: result.scores.performance }
                ].map((s) => /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex flex-col items-center px-2 py-1 rounded-lg",
                    style: { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[11px] font-black tabular-nums", style: { color: scoreColor(s.val) }, children: s.val }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "text-[8px]", style: { color: "#475569" }, children: s.label })
                    ]
                  },
                  s.label
                )) }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("div", { className: "flex items-center gap-1 flex-shrink-0", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: handleReset,
                      title: "Reset conversation",
                      disabled: isStreaming,
                      className: "w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5 disabled:opacity-40",
                      style: { color: "#64748b" },
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(RotateCcw, { size: 12 })
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      onClick: onClose,
                      title: "Close chat (Esc)",
                      "aria-label": "Close AI chat",
                      className: "w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5",
                      style: { color: "#64748b" },
                      children: /* @__PURE__ */ jsxRuntimeExports.jsx(X, { size: 14 })
                    }
                  )
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex items-center gap-3 px-4 py-2 flex-shrink-0",
              style: { borderBottom: "1px solid rgba(255,255,255,0.04)", background: "rgba(0,0,0,0.2)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsx(Sparkles, { size: 10, style: { color: "#6366F1", flexShrink: 0 } }),
                /* @__PURE__ */ jsxRuntimeExports.jsxs("p", { className: "text-[10px] leading-snug", style: { color: "#475569" }, children: [
                  "I have full context of your audit — ",
                  result.signals.length,
                  " issues, ",
                  result.recommendations.length,
                  " fixes, and all Lighthouse scores."
                ] })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex-1 overflow-y-auto px-4 py-4 space-y-4",
              style: { scrollbarWidth: "thin", scrollbarColor: "rgba(99,102,241,0.2) transparent" },
              children: [
                messages.map((msg) => /* @__PURE__ */ jsxRuntimeExports.jsx(ChatMessage, { message: msg }, msg.id)),
                error && /* @__PURE__ */ jsxRuntimeExports.jsxs(
                  "div",
                  {
                    className: "flex items-start gap-2 px-3 py-2.5 rounded-xl",
                    style: { background: "rgba(239,68,68,0.08)", border: "1px solid rgba(239,68,68,0.2)" },
                    children: [
                      /* @__PURE__ */ jsxRuntimeExports.jsx(CircleAlert, { size: 12, style: { color: "#ef4444", flexShrink: 0, marginTop: 1 } }),
                      /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-[11px]", style: { color: "#fca5a5" }, children: error })
                    ]
                  }
                ),
                /* @__PURE__ */ jsxRuntimeExports.jsx("div", { ref: messagesEndRef })
              ]
            }
          ),
          /* @__PURE__ */ jsxRuntimeExports.jsx(AnimatePresence, { children: showSuggestions && messages.length <= 1 && /* @__PURE__ */ jsxRuntimeExports.jsx(
            motion.div,
            {
              initial: { opacity: 0, height: 0 },
              animate: { opacity: 1, height: "auto" },
              exit: { opacity: 0, height: 0 },
              transition: { duration: 0.25 },
              className: "flex-shrink-0 overflow-hidden",
              style: { borderTop: "1px solid rgba(255,255,255,0.04)" },
              children: /* @__PURE__ */ jsxRuntimeExports.jsx(
                SuggestedQuestions,
                {
                  result,
                  onSelect: handleSuggestion,
                  disabled: isStreaming
                }
              )
            }
          ) }),
          /* @__PURE__ */ jsxRuntimeExports.jsxs(
            "div",
            {
              className: "flex-shrink-0 px-4 pb-4 pt-3",
              style: { borderTop: "1px solid rgba(99,102,241,0.1)" },
              children: [
                /* @__PURE__ */ jsxRuntimeExports.jsxs("form", { onSubmit: handleSubmit, className: "relative", children: [
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "textarea",
                    {
                      ref: inputRef,
                      value: input,
                      onChange: (e) => setInput(e.target.value),
                      onKeyDown: handleKeyDown,
                      placeholder: "Ask about any issue, score, or fix…",
                      disabled: isStreaming,
                      rows: 1,
                      className: "w-full resize-none rounded-xl px-4 py-3 pr-12 text-xs leading-relaxed outline-none transition-all duration-200 disabled:opacity-60",
                      style: {
                        background: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(99,102,241,0.25)",
                        color: "#e2e8f0",
                        minHeight: 44,
                        maxHeight: 120,
                        scrollbarWidth: "none",
                        boxShadow: input ? "0 0 0 2px rgba(99,102,241,0.2)" : "none"
                      },
                      onInput: (e) => {
                        const el = e.currentTarget;
                        el.style.height = "auto";
                        el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
                      }
                    }
                  ),
                  /* @__PURE__ */ jsxRuntimeExports.jsx(
                    "button",
                    {
                      type: "submit",
                      disabled: !input.trim() || isStreaming,
                      "aria-label": "Send message",
                      className: "absolute right-2.5 bottom-2.5 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 disabled:opacity-30",
                      style: {
                        background: input.trim() && !isStreaming ? "linear-gradient(135deg, #6366F1, #a763f1)" : "rgba(99,102,241,0.1)",
                        boxShadow: input.trim() && !isStreaming ? "0 4px 12px rgba(99,102,241,0.4)" : "none"
                      },
                      children: isStreaming ? /* @__PURE__ */ jsxRuntimeExports.jsx("span", { className: "w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" }) : /* @__PURE__ */ jsxRuntimeExports.jsx(Send, { size: 12, style: { color: input.trim() ? "#fff" : "#818cf8" } })
                    }
                  )
                ] }),
                /* @__PURE__ */ jsxRuntimeExports.jsx("p", { className: "text-center text-[9px] mt-2", style: { color: "rgba(100,116,139,0.4)" }, children: "Enter to send · Shift+Enter for new line · Esc to close" })
              ]
            }
          )
        ]
      },
      "sidebar"
    ) })
  ] });
}
export {
  AuditChatSidebar as default
};
