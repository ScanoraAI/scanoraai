/**
 * AuditChatSidebar — sliding panel AI chat for the audit results page.
 *
 * Features:
 *  - Slides in from the right as a full-height sidebar (desktop) or bottom sheet (mobile)
 *  - Streams responses from /api/chat/audit in real-time
 *  - Full audit context injected server-side — model knows every issue and score
 *  - Contextual suggested questions generated from the actual audit data
 *  - Code blocks with copy buttons
 *  - Keyboard shortcut: Escape to close
 *  - Graceful "API key not configured" state
 */

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Send, Bot, Sparkles, RotateCcw, AlertCircle } from 'lucide-react';
import type { AuditReport, AuditSignal } from '@/lib/ai-engine';
import ChatMessage, { type Message } from './ChatMessage';
import SuggestedQuestions from './SuggestedQuestions';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  result: AuditReport;
  /**
   * Job ID from the audit pipeline. When present, the server cross-references
   * this against its in-memory job store and re-derives URL + scores from the
   * trusted server-side report — preventing context tampering.
   */
  auditId?: string | null;
}

// Build the compact audit context object sent with every request.
// Honesty: when Lighthouse didn't run, the metric fields are empty sentinels
// in the engine response. We deliberately omit them from the LLM context in
// that case rather than ship empty strings the model might confidently
// hallucinate around. We also pass through dataSources so the AI knows which
// categories were actually measured vs neutrally defaulted.
function buildAuditContext(result: AuditReport) {
  const lighthouseAvailable = !!result.lighthouseAvailable;
  return {
    url: result.url,
    overallScore: result.scores.overall,
    scores: {
      seo: result.scores.seo,
      performance: result.scores.performance,
      accessibility: result.metrics.accessibilityScore,
      ux: result.scores.ux,
      design: result.scores.design,
    },
    dataSources: result.dataSources ?? null,
    measurementContext: lighthouseAvailable
      ? 'Lighthouse/PSI ran successfully. Vitals are measured.'
      : 'Lighthouse/PSI did NOT run for this audit. Core Web Vitals are not available — do not invent or estimate them.',
    issues: result.signals.slice(0, 20).map((i: AuditSignal) => ({
      title: i.title,
      severity: i.severity,
      category: i.category,
      description: i.description,
    })),
    recommendations: result.recommendations.slice(0, 10).map(r => ({
      priority: r.priority,
      title: r.title,
      description: r.description,
      estimatedImpact: r.estimatedImpact,
      effort: r.effort,
    })),
    ...(lighthouseAvailable ? {
      metrics: {
        lcpSeconds: result.metrics.lcpSeconds,
        fcpSeconds: result.metrics.fcpSeconds,
        tbtMs: result.metrics.tbtMs,
        clsScore: result.metrics.clsScore,
        loadTime: result.metrics.loadTime,
      },
    } : {}),
    auditSummary: result.auditSummary,
  };
}

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

const WELCOME_MESSAGE: Message = {
  id: 'welcome',
  role: 'assistant',
  content: '',  // filled dynamically
};

export default function AuditChatSidebar({ isOpen, onClose, result, auditId }: Props) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  // Build welcome message from audit data
  const welcomeContent = `Hi! I'm ScanoraAI — I've just finished analysing **${result.domain}** and I'm ready to help you fix it.

Your site scored **${result.scores.overall}/100** overall. ${
    result.scores.overall >= 80
      ? "That's a solid foundation — let's push it higher."
      : result.scores.overall >= 60
      ? "There's meaningful room to improve, especially in " + (result.scores.performance < result.scores.seo ? 'performance' : 'SEO') + "."
      : "There are some important issues to address — the good news is most are fixable quickly."
  }

I can explain any score, give you exact copy-paste code fixes, or walk you through the highest-impact changes. What would you like to tackle first?`;

  // Initialise with welcome message when opened
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      setMessages([{ ...WELCOME_MESSAGE, id: generateId(), content: welcomeContent }]);
      setShowSuggestions(true);
    }
  }, [isOpen]);

  // Scroll to bottom on new content
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 350);
    }
  }, [isOpen]);

  // Escape key to close
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isStreaming) onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [isOpen, isStreaming, onClose]);

  // Abort stream on unmount
  useEffect(() => {
    return () => { abortRef.current?.abort(); };
  }, []);

  const sendMessage = useCallback(async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isStreaming) return;

    setError(null);
    setShowSuggestions(false);

    const userMsg: Message = { id: generateId(), role: 'user', content: trimmed };
    const assistantId = generateId();
    const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '', isStreaming: true };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setInput('');
    setIsStreaming(true);

    // Build conversation history (exclude welcome message from API call)
    const history = [...messages.filter(m => m.id !== 'welcome' && !m.isStreaming), userMsg]
      .map(m => ({ role: m.role, content: m.content }));

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const res = await fetch('/api/chat/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: history,
          auditContext: buildAuditContext(result),
          // When present, the server cross-references this against its job
          // store and re-derives trusted URL + scores. Opt-in for backwards
          // compatibility — server still sanitises context if absent.
          ...(auditId ? { auditId } : {}),
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({})) as { error?: string };
        const errMsg = data.error ?? `Request failed (${res.status})`;

        // Special handling for missing API key
        if (res.status === 503) {
          setMessages(prev => prev.map(m =>
            m.id === assistantId
              ? { ...m, content: '⚠️ **API key not configured yet.**\n\nTo enable the AI chat assistant, add your OpenAI API key in **Settings → Secrets**. Once added, come back and I\'ll be ready to help!', isStreaming: false }
              : m
          ));
        } else {
          throw new Error(errMsg);
        }
        setIsStreaming(false);
        return;
      }

      // Stream the response
      const reader = res.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('No response stream');

      let accumulated = '';
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        const current = accumulated;
        setMessages(prev => prev.map(m =>
          m.id === assistantId ? { ...m, content: current, isStreaming: true } : m
        ));
      }

      // Mark streaming complete
      setMessages(prev => prev.map(m =>
        m.id === assistantId ? { ...m, isStreaming: false } : m
      ));

    } catch (err) {
      if ((err as Error).name === 'AbortError') return;
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      setError(msg);
      setMessages(prev => prev.map(m =>
        m.id === assistantId
          ? { ...m, content: `Sorry, I ran into an error: ${msg}\n\nPlease try again.`, isStreaming: false }
          : m
      ));
    } finally {
      setIsStreaming(false);
      abortRef.current = null;
    }
  }, [isStreaming, messages, result]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage(input);
    }
  };

  const handleReset = () => {
    abortRef.current?.abort();
    setMessages([{ ...WELCOME_MESSAGE, id: generateId(), content: welcomeContent }]);
    setInput('');
    setIsStreaming(false);
    setError(null);
    setShowSuggestions(true);
  };

  const handleSuggestion = (q: string) => {
    void sendMessage(q);
  };

  // Score colour helper
  const scoreColor = (s: number) => s >= 80 ? '#10b981' : s >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <>
      {/* ── Backdrop (mobile only) ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="fixed inset-0 z-40 lg:hidden"
            style={{ background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)' }}
            onClick={onClose}
            aria-hidden="true"
          />
        )}
      </AnimatePresence>

      {/* ── Sidebar panel ── */}
      <AnimatePresence>
        {isOpen && (
          <motion.aside
            key="sidebar"
            initial={{ x: '100%', opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            exit={{ x: '100%', opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 32, mass: 0.9 }}
            className="fixed top-0 right-0 bottom-0 z-50 flex flex-col"
            style={{
              width: 'min(420px, 100vw)',
              background: 'rgba(6,8,20,0.98)',
              borderLeft: '1px solid rgba(99,102,241,0.2)',
              boxShadow: '-20px 0 80px rgba(0,0,0,0.6), -4px 0 20px rgba(99,102,241,0.08)',
            }}
            role="complementary"
            aria-label="AI chat assistant"
          >
            {/* ── Header ── */}
            <div className="flex items-center gap-3 px-4 py-3.5 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.04)' }}>

              {/* Bot avatar */}
              <div className="w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.25), rgba(167,99,241,0.2))',
                  border: '1px solid rgba(99,102,241,0.35)',
                  boxShadow: '0 0 16px rgba(99,102,241,0.25)',
                }}>
                <Bot size={14} style={{ color: '#818cf8' }} />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-white">ScanoraAI</span>
                  <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-semibold"
                    style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>
                    <span className="w-1 h-1 rounded-full bg-green-400 animate-pulse" />
                    Live
                  </span>
                </div>
                <p className="text-[10px] truncate" style={{ color: '#64748b' }}>
                  Analysed: {result.domain}
                </p>
              </div>

              {/* Score pills */}
              <div className="hidden sm:flex items-center gap-1 flex-shrink-0">
                {[
                  { label: 'SEO', val: result.scores.seo },
                  { label: 'Perf', val: result.scores.performance },
                ].map(s => (
                  <div key={s.label} className="flex flex-col items-center px-2 py-1 rounded-lg"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <span className="text-[11px] font-black tabular-nums" style={{ color: scoreColor(s.val) }}>{s.val}</span>
                    <span className="text-[8px]" style={{ color: '#475569' }}>{s.label}</span>
                  </div>
                ))}
              </div>

              {/* Actions */}
              <div className="flex items-center gap-1 flex-shrink-0">
                <button onClick={handleReset} title="Reset conversation"
                  disabled={isStreaming}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5 disabled:opacity-40"
                  style={{ color: '#64748b' }}>
                  <RotateCcw size={12} />
                </button>
                <button onClick={onClose} title="Close chat (Esc)"
                  aria-label="Close AI chat"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
                  style={{ color: '#64748b' }}>
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* ── Context bar ── */}
            <div className="flex items-center gap-3 px-4 py-2 flex-shrink-0"
              style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', background: 'rgba(0,0,0,0.2)' }}>
              <Sparkles size={10} style={{ color: '#6366F1', flexShrink: 0 }} />
              <p className="text-[10px] leading-snug" style={{ color: '#475569' }}>
                I have full context of your audit — {result.signals.length} issues, {result.recommendations.length} fixes, and all Lighthouse scores.
              </p>
            </div>

            {/* ── Messages ── */}
            <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4"
              style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(99,102,241,0.2) transparent' }}>
              {messages.map(msg => (
                <ChatMessage key={msg.id} message={msg} />
              ))}

              {/* Error banner */}
              {error && (
                <div className="flex items-start gap-2 px-3 py-2.5 rounded-xl"
                  style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}>
                  <AlertCircle size={12} style={{ color: '#ef4444', flexShrink: 0, marginTop: 1 }} />
                  <p className="text-[11px]" style={{ color: '#fca5a5' }}>{error}</p>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* ── Suggested questions ── */}
            <AnimatePresence>
              {showSuggestions && messages.length <= 1 && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.25 }}
                  className="flex-shrink-0 overflow-hidden"
                  style={{ borderTop: '1px solid rgba(255,255,255,0.04)' }}
                >
                  <SuggestedQuestions
                    result={result}
                    onSelect={handleSuggestion}
                    disabled={isStreaming}
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* ── Input area ── */}
            <div className="flex-shrink-0 px-4 pb-4 pt-3"
              style={{ borderTop: '1px solid rgba(99,102,241,0.1)' }}>
              <form onSubmit={handleSubmit} className="relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={e => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask about any issue, score, or fix…"
                  disabled={isStreaming}
                  rows={1}
                  className="w-full resize-none rounded-xl px-4 py-3 pr-12 text-xs leading-relaxed outline-none transition-all duration-200 disabled:opacity-60"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(99,102,241,0.25)',
                    color: '#e2e8f0',
                    minHeight: 44,
                    maxHeight: 120,
                    scrollbarWidth: 'none',
                    boxShadow: input ? '0 0 0 2px rgba(99,102,241,0.2)' : 'none',
                  }}
                  onInput={e => {
                    const el = e.currentTarget;
                    el.style.height = 'auto';
                    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
                  }}
                />

                {/* Send button */}
                <button
                  type="submit"
                  disabled={!input.trim() || isStreaming}
                  aria-label="Send message"
                  className="absolute right-2.5 bottom-2.5 w-8 h-8 rounded-lg flex items-center justify-center transition-all duration-200 disabled:opacity-30"
                  style={{
                    background: input.trim() && !isStreaming
                      ? 'linear-gradient(135deg, #6366F1, #a763f1)'
                      : 'rgba(99,102,241,0.1)',
                    boxShadow: input.trim() && !isStreaming ? '0 4px 12px rgba(99,102,241,0.4)' : 'none',
                  }}
                >
                  {isStreaming
                    ? <span className="w-3 h-3 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                    : <Send size={12} style={{ color: input.trim() ? '#fff' : '#818cf8' }} />
                  }
                </button>
              </form>

              {/* Hint */}
              <p className="text-center text-[9px] mt-2" style={{ color: 'rgba(100,116,139,0.4)' }}>
                Enter to send · Shift+Enter for new line · Esc to close
              </p>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}
