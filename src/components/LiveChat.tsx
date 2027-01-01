import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  MessageCircle, X, Minus, Send, ChevronDown,
  Zap, CheckCircle2, Clock, Mail, ExternalLink,
} from 'lucide-react';

// ── Types ─────────────────────────────────────────────────────────────────────

type Role = 'bot' | 'user';

interface Message {
  id: string;
  role: Role;
  text: string;
  link?: { label: string; href: string } | undefined;
  ts: Date;
}

interface QuickAction {
  label: string;
  reply: string;
  botResponse: BotLine | BotLine[];
}

interface BotLine {
  text: string;
  link?: { label: string; href: string };
}

// ── Constants ─────────────────────────────────────────────────────────────────

const SUPPORT_NAME = 'Scanora Support';

const GREETING: BotLine[] = [
  { text: "👋 Hey! I'm the ScanoraAI support bot." },
  { text: "Ask me anything about audits, scores, pricing, or how the AI rebuild works. I'm here to help!" },
];

const QUICK_ACTIONS: QuickAction[] = [
  {
    label: '💡 How does the audit work?',
    reply: 'How does the audit work?',
    botResponse: [
      { text: "ScanoraAI probes your site live — checking SEO signals, Core Web Vitals via Google Lighthouse, mobile performance, UX patterns, and 50+ other signals." },
      { text: "You get a score from 0–100 across SEO, Performance, UX, and Design — plus a prioritised list of fixes ranked by impact. Most audits complete in under 25 seconds." },
    ],
  },
  {
    label: '💳 What\'s included in the free plan?',
    reply: "What's included in the free plan?",
    botResponse: { text: "The Starter plan is completely free — no credit card needed. You get 5 audits per month, full SEO/Performance/UX scores, your top 10 issues with AI-generated fix recommendations, and a shareable report link. It's the fastest way to see exactly what's holding your site back." },
  },
  {
    label: '🚀 Tell me about the AI rebuild',
    reply: 'Tell me about the AI rebuild',
    botResponse: [
      { text: "After your audit, ScanoraAI generates a prioritized fix plan and — if you choose the managed rebuild — we take over completely." },
      { text: "We rebuild your site from scratch — resolving every flagged issue, optimizing for speed and SEO, and delivering a production-ready site. No developer needed.", link: { label: 'See rebuild plans →', href: '/pricing' } },
    ],
  },
  {
    label: '📧 Talk to a human',
    reply: 'I want to talk to a human',
    botResponse: { text: "Totally understand! We typically reply within a few hours. Drop your email below and we'll get back to you shortly — or head to our Contact page for more options." },
  },
];

// ── Smart response map ─────────────────────────────────────────────────────────

interface ResponseRule {
  keywords: string[];
  response: BotLine | BotLine[];
}

const RESPONSE_RULES: ResponseRule[] = [
  // Greetings
  {
    keywords: ['hello', 'hi', 'hey', 'howdy', 'sup', 'good morning', 'good afternoon', 'good evening'],
    response: { text: "Hey! Great to hear from you 👋 How can I help? You can ask about audits, pricing, the AI rebuild, or anything else about Scanora." },
  },
  // Thanks
  {
    keywords: ['thank', 'thanks', 'cheers', 'appreciate', 'helpful'],
    response: { text: "You're very welcome! Is there anything else I can help you with? Feel free to run a free audit on the homepage anytime — it only takes seconds." },
  },
  // Audit / scan / analyze
  {
    keywords: ['audit', 'scan', 'analyze', 'analyse', 'check my site', 'check website', 'test my site', 'how does it work', 'what does it check'],
    response: [
      { text: "ScanoraAI runs a live probe of your site and cross-checks against 18 counted signals from 15 verified data sources — 10 independent third-party APIs (Lighthouse, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C Validator, Website Carbon, Wappalyzer tech detection, DNS health via Cloudflare/Google DoH, Wayback Machine domain age), 5 in-house parsers (content-SEO, schema.org JSON-LD, robots/sitemap deep audit, image weight/format audit, internal-link graph + orphan detector), 3 counted in-process probes (JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection) plus 5 supplementary probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) that report inside those signals — covering SEO, Core Web Vitals, accessibility, security, UX patterns, and crawl/index signals." },
      { text: "You get a 0–100 score in each category plus a prioritised fix list. Just paste your URL on the homepage and results are ready in ~25 seconds." },
    ],
  },
  // Score / scoring
  {
    keywords: ['score', 'scoring', 'rating', 'grade', 'result', 'report'],
    response: { text: "Your audit report includes four scores — SEO, Performance, UX, and Design — each from 0 to 100. Every issue is ranked by how much it's hurting your score, so you always know what to fix first." },
  },
  // SEO
  {
    keywords: ['seo', 'search engine', 'google ranking', 'rank', 'meta tags', 'keywords', 'backlinks', 'sitemap', 'robots'],
    response: [
      { text: "Scanora checks all major SEO signals — meta titles, descriptions, heading structure, canonical URLs, robots.txt, sitemap, structured data, and more." },
      { text: "You'll see exactly which SEO issues are dragging down your Google ranking and get specific, actionable fixes for each one." },
    ],
  },
  // Performance / speed
  {
    keywords: ['performance', 'speed', 'slow', 'fast', 'loading', 'lcp', 'cls', 'inp', 'core web vitals', 'lighthouse', 'pagespeed'],
    response: { text: "Performance is scored using real Google Lighthouse data — including LCP, CLS, INP, and Time to Interactive. You'll see exactly which resources are slowing your site down and how to fix them." },
  },
  // Mobile
  {
    keywords: ['mobile', 'responsive', 'phone', 'tablet', 'viewport'],
    response: { text: "Scanora checks mobile responsiveness as part of the UX audit — including viewport configuration, tap target sizes, font legibility on small screens, and mobile-specific performance metrics." },
  },
  // Pricing / plans / cost / free
  {
    keywords: ['price', 'pricing', 'cost', 'paid', 'plan', 'plans', 'subscription', 'free', 'starter', 'pro', 'agency', 'upgrade', 'tier'],
    response: [
      { text: "Scanora has three plans: **Starter** (free — 5 audits/month), **Pro** (unlimited audits, full reports, PDF export), and **Weekly Score Shield** ($29/mo — weekly monitoring, regression alerts, PDF reports)." },
      { text: "The free Starter plan is a great way to get started — no credit card needed. Check the Pricing page for full details.", link: { label: 'View Pricing →', href: '/pricing' } },
    ],
  },
  // Rebuild / Managed
  {
    keywords: ['rebuild', 'rebuild my site', 'fix my site', 'new site', 'redesign', 'build for me', 'build my site', 'managed rebuild', 'optimize', 'optimization'],
    response: [
      { text: "We have two done-for-you options: $499 Site Optimization (we fix the top issues on your existing site — no rebuild) or $1,499 Full Rebuild (we rebuild your site from scratch, every issue resolved)." },
      { text: "Pricing details and what's included for each tier are on the pricing page.", link: { label: 'See plans →', href: '/pricing' } },
    ],
  },
  // How long / time
  {
    keywords: ['how long', 'how fast', 'time', 'minutes', 'seconds', 'quick', 'instant'],
    response: { text: "Most audits complete in 30 seconds to 5 minutes. The engine runs a live probe of your site plus a full Lighthouse analysis in parallel — so you get real data, fast. Simple sites are typically done in under a minute; complex or JS-heavy sites may take longer." },
  },
  // Accuracy / real data
  {
    keywords: ['accurate', 'accuracy', 'real data', 'estimated', 'reliable', 'trust', 'legit'],
    response: { text: "Scanora only uses real data — we never return estimated results. Every audit uses live Google Lighthouse data plus a direct probe of your site. If Lighthouse is temporarily unavailable, we'll tell you clearly rather than show guessed numbers." },
  },
  // Shareable / share report
  {
    keywords: ['share', 'shareable', 'link', 'send report', 'share report', 'share results'],
    response: { text: "Every audit generates a shareable link you can send to ywe, client, or developer. Just click the Share button on your results page — no login required for the recipient." },
  },
  // PDF / export / download
  {
    keywords: ['pdf', 'export', 'download', 'print', 'save report'],
    response: { text: "PDF export is available on the Pro and Agency plans. You can also print any report directly from the browser using the Print button on the results page." },
  },
  // Login / account / signup
  {
    keywords: ['login', 'sign up', 'signup', 'account', 'register', 'dashboard', 'history', 'saved audits'],
    response: { text: "You don't need an account to run a free audit — just paste your URL and go. Creating a free account at /signup lets you save audit history, track score improvements over time, and access your dashboard." },
  },
  // API
  {
    keywords: ['api', 'integration', 'webhook', 'developer', 'programmatic'],
    response: { text: "API access is available on the Agency plan — letting you run audits programmatically, pull results into your own tools, and automate site monitoring. Reach out via the Contact page for early access." },
  },
  // Contact / human / support
  {
    keywords: ['contact', 'human', 'person', 'agent', 'support', 'help', 'talk to someone', 'real person', 'email you'],
    response: { text: "Our support team typically replies within a few hours. Drop your email below and we'll get back to you — or head to the Contact page for more options." },
  },
  // What is Scanora
  {
    keywords: ['what is scanora', 'what does scanora do', 'about scanora', 'who are you', 'what is this'],
    response: [
      { text: "ScanoraAI is a signal-driven website audit platform. You paste a URL, and in seconds you get a full breakdown of your site's SEO, performance, UX, and design — with a prioritised fix plan." },
      { text: "Think of it as a health check for your website — powered by 18 counted signals from 15 verified data sources (Lighthouse, axe-core, SSL Labs, Mozilla Observatory, Safe Browsing, W3C, Website Carbon, Wappalyzer tech detection, DNS health, Wayback domain age, plus in-house content-SEO, schema.org, robots/sitemap, image audit, and internal-link graph parsers, plus three counted in-process probes — JS-shell detection, rendered-meta extraction, TLS certificate-chain inspection — and five supplementary probes (CDN detection, cookie security audit, broken link sampling, exposed file detection, mixed content detection) that report inside those signals) plus AI-explained fixes." },
    ],
  },
  // Issues / problems / fixes
  {
    keywords: ['issues', 'problems', 'errors', 'warnings', 'fix', 'fixes', 'recommendations', 'suggestions', 'improve'],
    response: { text: "Every audit surfaces your top issues ranked by impact — so you know exactly what to fix first. Each issue comes with a plain-English explanation and a specific recommendation. No guesswork." },
  },
  // Competitor / vs / compare
  {
    keywords: ['vs', 'versus', 'compare', 'competitor', 'alternative', 'better than', 'gtmetrix', 'semrush', 'ahrefs', 'moz'],
    response: { text: "Scanora combines SEO analysis, Lighthouse performance data, UX scoring, and design checks in a single audit — with a prioritised fix plan and an optional AI rebuild path. Most tools only cover one of those areas." },
  },
  // Privacy / data
  {
    keywords: ['privacy', 'data', 'gdpr', 'store', 'collect', 'personal', 'secure', 'security'],
    response: { text: "Scanora only scans publicly accessible pages — the same content any visitor would see. Reports are retained for 90 days if you create one; raw provider payloads are stored only for verification and debugging, then deleted. No account, no PII collected. Check our Privacy Policy for full details.", link: { label: 'Privacy Policy →', href: '/privacy' } },
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

function formatTime(d: Date): string {
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function botDelay(text: string): number {
  return Math.min(2000, Math.max(600, text.length * 14));
}

function matchResponse(input: string): BotLine | BotLine[] | null {
  const lower = input.toLowerCase();
  for (const rule of RESPONSE_RULES) {
    if (rule.keywords.some(kw => lower.includes(kw))) {
      return rule.response;
    }
  }
  return null;
}

const FALLBACK_RESPONSES: BotLine[] = [
  { text: "That's a great question! I might not have the full answer, but we do. Head to the Contact page and we'll get back to you quickly.", link: { label: 'Contact Us →', href: '/contact' } },
  { text: "I'm not sure about that one — but you can find answers on our Pricing and About pages, or drop us a message on the Contact page.", link: { label: 'Contact Us →', href: '/contact' } },
  { text: "Good question! That's a bit outside my knowledge. Try the Contact page and a real human will help you out.", link: { label: 'Contact Us →', href: '/contact' } },
  { text: "I want to make sure you get the right answer — we can help via the Contact page with that one.", link: { label: 'Contact Us →', href: '/contact' } },
];

// ── Sub-components ────────────────────────────────────────────────────────────

function Avatar() {
  return (
    <div
      className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 text-xs font-bold text-white"
      style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
    >
      <Zap size={12} fill="white" />
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-2">
      <Avatar />
      <div
        className="flex items-center gap-1 px-3 py-2.5 rounded-2xl rounded-bl-sm"
        style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.18)' }}
      >
        {[0, 1, 2].map(i => (
          <motion.div
            key={i}
            className="w-1.5 h-1.5 rounded-full"
            style={{ background: '#818cf8' }}
            animate={{ y: [0, -4, 0] }}
            transition={{ duration: 0.6, delay: i * 0.15, repeat: Infinity, repeatDelay: 0.3 }}
          />
        ))}
      </div>
    </div>
  );
}

function BotMessage({ msg }: { msg: Message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex items-end gap-2"
    >
      <Avatar />
      <div className="flex flex-col gap-1 max-w-[82%]">
        <div
          className="px-3.5 py-2.5 rounded-2xl rounded-bl-sm text-sm leading-relaxed"
          style={{
            background: 'rgba(99,102,241,0.12)',
            border: '1px solid rgba(99,102,241,0.18)',
            color: '#e2e8f0',
          }}
        >
          {msg.text}
        </div>
        {msg.link && (
          <a
            href={msg.link.href}
            target={msg.link.href.startsWith('http') ? '_blank' : undefined}
            rel={msg.link.href.startsWith('http') ? 'noopener noreferrer' : undefined}
            className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl self-start transition-all"
            style={{
              background: 'rgba(99,102,241,0.15)',
              border: '1px solid rgba(99,102,241,0.3)',
              color: '#a5b4fc',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.25)';
              e.currentTarget.style.color = '#c7d2fe';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(99,102,241,0.15)';
              e.currentTarget.style.color = '#a5b4fc';
            }}
          >
            <ExternalLink size={10} />
            {msg.link.label}
          </a>
        )}
        <span className="text-xs pl-1" style={{ color: '#7c8fa3' }}>
          {formatTime(msg.ts)}
        </span>
      </div>
    </motion.div>
  );
}

function UserMessage({ msg }: { msg: Message }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
      className="flex justify-end"
    >
      <div className="flex flex-col items-end gap-0.5 max-w-[82%]">
        <div
          className="px-3.5 py-2.5 rounded-2xl rounded-br-sm text-sm leading-relaxed text-white"
          style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
        >
          {msg.text}
        </div>
        <span className="text-xs pr-1 flex items-center gap-1" style={{ color: '#7c8fa3' }}>
          {formatTime(msg.ts)} <CheckCircle2 size={9} style={{ color: '#10b981' }} />
        </span>
      </div>
    </motion.div>
  );
}

// ── Email capture ─────────────────────────────────────────────────────────────

function EmailCapture({ onSubmit }: { onSubmit: (email: string) => void }) {
  const [val, setVal] = useState('');
  const [sent, setSent] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!val.includes('@')) return;
    setSent(true);
    onSubmit(val);
  }

  if (sent) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs"
        style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981' }}>
        <CheckCircle2 size={12} /> Got it! We'll be in touch soon.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        type="email"
        value={val}
        onChange={e => setVal(e.target.value)}
        placeholder="your@email.com"
        aria-label="Your email address"
        className="flex-1 px-3 py-2 rounded-xl text-xs outline-none"
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(99,102,241,0.25)',
          color: '#e2e8f0',
        }}
      />
      <button
        type="submit"
        className="px-3 py-2 rounded-xl text-xs font-semibold text-white flex items-center gap-1"
        style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
      >
        <Mail size={11} /> Send
      </button>
    </form>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export default function LiveChat() {
  const [open, setOpen] = useState(false);
  const [minimised, setMinimised] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [showEmail, setShowEmail] = useState(false);
  const [unread, setUnread] = useState(0);
  const [greeted, setGreeted] = useState(false);
  const [quickActionsUsed, setQuickActionsUsed] = useState<Set<string>>(new Set());
  const fallbackIndexRef = useRef(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const typingTimers = useRef<ReturnType<typeof setTimeout>[]>([]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (open && !minimised) {
      setTimeout(() => inputRef.current?.focus(), 120);
    }
  }, [open, minimised]);

  useEffect(() => {
    if (open && !greeted) {
      setGreeted(true);
      sendBotSequence(GREETING, 400);
    }
  }, [open, greeted]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    return () => { typingTimers.current.forEach(clearTimeout); };
  }, []);

  const addMessage = useCallback((role: Role, text: string, link?: Message['link']) => {
    const msg: Message = { id: uid(), role, text, link, ts: new Date() };
    setMessages(prev => [...prev, msg]);
    return msg;
  }, []);

  const sendBotSequence = useCallback((lines: BotLine | BotLine[], initialDelay = 0) => {
    const arr = Array.isArray(lines) ? lines : [lines];
    let cumDelay = initialDelay;

    arr.forEach((line, idx) => {
      const showTypingAt = cumDelay;
      const showMsgAt = cumDelay + botDelay(line.text);

      const t1 = setTimeout(() => setTyping(true), showTypingAt);
      const t2 = setTimeout(() => {
        setTyping(false);
        addMessage('bot', line.text, line.link);
        if (idx === arr.length - 1) {
          const needsEmail = line.text.toLowerCase().includes('email') || line.text.toLowerCase().includes('drop your email');
          if (needsEmail) setShowEmail(true);
        }
      }, showMsgAt);

      typingTimers.current.push(t1, t2);
      cumDelay = showMsgAt + 280;
    });
  }, [addMessage]);

  function handleOpen() {
    setOpen(true);
    setMinimised(false);
    setUnread(0);
  }

  function handleClose() {
    setOpen(false);
    setMinimised(false);
  }

  function handleMinimise() {
    setMinimised(v => !v);
  }

  function handleQuickAction(qa: QuickAction) {
    if (quickActionsUsed.has(qa.label)) return;
    setQuickActionsUsed(prev => new Set([...prev, qa.label]));
    addMessage('user', qa.reply);
    sendBotSequence(qa.botResponse, 300);
  }

  function handleSend() {
    const text = input.trim();
    if (!text) return;
    setInput('');
    setShowEmail(false);
    addMessage('user', text);

    const matched = matchResponse(text);
    if (matched) {
      sendBotSequence(matched, 400);
    } else {
      // Rotate through fallbacks (never repeat same one twice in a row)
      const fb = FALLBACK_RESPONSES[fallbackIndexRef.current % FALLBACK_RESPONSES.length]!;
      fallbackIndexRef.current += 1;
      sendBotSequence(fb, 400);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleEmailSubmit(email: string) {
    addMessage('user', `My email is ${email}`);
    fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email.trim(),
        url: typeof window !== 'undefined' ? window.location.origin : 'https://scanoraai.com',
        source: 'live_chat',
        optInTips: false,
      }),
    }).catch(() => { /* best effort */ });
    sendBotSequence([
      { text: `Perfect, thanks! I've noted ${email}.` },
      { text: "We will reach out within a few hours. In the meantime, feel free to run a free audit on the homepage — it only takes 10–25 seconds!" },
    ], 300);
    setShowEmail(false);
  }

  const visibleQuickActions = QUICK_ACTIONS.filter(qa => !quickActionsUsed.has(qa.label));

  return (
    <>
      {/* ── Launcher button ── */}
      <AnimatePresence>
        {!open && (
          <motion.button
            key="launcher"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            onClick={handleOpen}
            aria-label="Open support chat"
            className="fixed bottom-44 sm:bottom-5 right-5 z-50 w-14 h-14 rounded-full flex items-center justify-center shadow-2xl"
            style={{
              background: 'linear-gradient(135deg, #6366F1, #a763f1)',
              boxShadow: '0 8px 32px rgba(99,102,241,0.45)',
            }}
            whileHover={{ scale: 1.08, boxShadow: '0 12px 40px rgba(99,102,241,0.6)' }}
            whileTap={{ scale: 0.94 }}
          >
            <MessageCircle size={22} className="text-white" />
            {unread > 0 && (
              <span
                className="absolute -top-1 -right-1 w-5 h-5 rounded-full text-xs font-bold text-white flex items-center justify-center"
                style={{ background: '#ef4444' }}
              >
                {unread}
              </span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* ── Chat window ── */}
      <AnimatePresence>
        {open && (
          <motion.div
            key="chat-window"
            initial={{ opacity: 0, scale: 0.9, y: 24, originX: 1, originY: 1 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 24 }}
            transition={{ type: 'spring', stiffness: 340, damping: 28 }}
            className="fixed bottom-20 sm:bottom-5 right-5 z-50 flex flex-col rounded-2xl overflow-hidden"
            style={{
              width: 'min(360px, calc(100vw - 24px))',
              maxHeight: minimised ? 'auto' : 'min(580px, calc(100dvh - 120px))',
              background: '#0d0f1a',
              border: '1px solid rgba(99,102,241,0.28)',
              boxShadow: '0 24px 64px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1)',
            }}
          >
            {/* Header */}
            <div
              className="flex items-center justify-between px-4 py-3 flex-shrink-0"
              style={{
                background: 'linear-gradient(135deg, rgba(99,102,241,0.18), rgba(167,99,241,0.1))',
                borderBottom: '1px solid rgba(99,102,241,0.18)',
              }}
            >
              <div className="flex items-center gap-2.5">
                <div className="relative">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)' }}
                  >
                    <Zap size={14} fill="white" />
                  </div>
                  <span
                    className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2"
                    style={{ background: '#10b981', borderColor: '#0d0f1a' }}
                  />
                </div>
                <div>
                  <p className="text-xs font-bold text-white leading-tight">{SUPPORT_NAME}</p>
                  <p className="text-xs flex items-center gap-1" style={{ color: '#10b981' }}>
                    <Clock size={8} /> Typically replies in a few minutes
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={handleMinimise}
                  aria-label={minimised ? 'Expand chat' : 'Minimise chat'}
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10"
                  style={{ color: 'rgba(148,163,184,0.7)' }}
                >
                  {minimised ? <ChevronDown size={14} /> : <Minus size={14} />}
                </button>
                <button
                  onClick={handleClose}
                  aria-label="Close chat"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors hover:bg-white/10"
                  style={{ color: 'rgba(148,163,184,0.7)' }}
                >
                  <X size={14} />
                </button>
              </div>
            </div>

            {/* Body */}
            <AnimatePresence initial={false}>
              {!minimised && (
                <motion.div
                  key="body"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.22, ease: 'easeInOut' }}
                  className="flex flex-col overflow-hidden"
                  style={{ minHeight: 0, flex: '1 1 auto', maxHeight: 'calc(min(580px, 100dvh - 120px) - 56px)' }}
                >
                  {/* Messages */}
                  <div
                    className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-3 scrollbar-none"
                    style={{ minHeight: 0 }}
                  >
                    {messages.length === 0 && !typing && (
                      <div className="flex flex-col items-center justify-center h-full gap-3 py-8">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center"
                          style={{ background: 'linear-gradient(135deg, #6366F1, #a763f1)', boxShadow: '0 0 24px rgba(99,102,241,0.35)' }}
                        >
                          <MessageCircle size={20} className="text-white" />
                        </div>
                        <p className="text-xs text-center" style={{ color: '#94a3b8' }}>
                          Starting conversation…
                        </p>
                      </div>
                    )}

                    {messages.map(msg =>
                      msg.role === 'bot'
                        ? <BotMessage key={msg.id} msg={msg} />
                        : <UserMessage key={msg.id} msg={msg} />
                    )}

                    {typing && <TypingIndicator />}

                    {showEmail && !typing && (
                      <motion.div
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="pl-9"
                      >
                        <EmailCapture onSubmit={handleEmailSubmit} />
                      </motion.div>
                    )}

                    <div ref={bottomRef} />
                  </div>

                  {/* Quick actions */}
                  {visibleQuickActions.length > 0 && messages.length <= 2 && !typing && (
                    <div
                      className="px-4 pb-3 flex flex-col gap-1.5 flex-shrink-0"
                      style={{ borderTop: '1px solid rgba(99,102,241,0.1)' }}
                    >
                      <p className="text-xs pt-2.5 font-semibold uppercase tracking-wider" style={{ color: '#94a3b8' }}>
                        Quick questions
                      </p>
                      {visibleQuickActions.slice(0, 3).map(qa => (
                        <button
                          key={qa.label}
                          onClick={() => handleQuickAction(qa)}
                          className="text-left text-xs px-3 py-2 rounded-xl transition-colors"
                          style={{
                            background: 'rgba(99,102,241,0.07)',
                            border: '1px solid rgba(99,102,241,0.16)',
                            color: '#94a3b8',
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = 'rgba(99,102,241,0.14)';
                            e.currentTarget.style.color = '#c7d2fe';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'rgba(99,102,241,0.07)';
                            e.currentTarget.style.color = '#94a3b8';
                          }}
                        >
                          {qa.label}
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Input */}
                  <div
                    className="px-3 py-3 flex items-center gap-2 flex-shrink-0"
                    style={{ borderTop: '1px solid rgba(99,102,241,0.12)' }}
                  >
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={e => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type a message…"
                      aria-label="Chat message"
                      maxLength={300}
                      className="flex-1 px-3 py-2 rounded-xl text-sm outline-none"
                      style={{
                        background: 'rgba(255,255,255,0.05)',
                        border: '1px solid rgba(99,102,241,0.2)',
                        color: '#e2e8f0',
                        transition: 'border-color 0.15s ease',
                      }}
                      onFocus={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.5)'; }}
                      onBlur={e => { e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)'; }}
                    />
                    <button
                      onClick={handleSend}
                      disabled={!input.trim()}
                      aria-label="Send message"
                      className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 transition-all"
                      style={{
                        background: input.trim() ? 'linear-gradient(135deg, #6366F1, #a763f1)' : 'rgba(99,102,241,0.1)',
                        color: input.trim() ? 'white' : 'rgba(99,102,241,0.4)',
                        boxShadow: input.trim() ? '0 0 12px rgba(99,102,241,0.3)' : 'none',
                      }}
                    >
                      <Send size={14} />
                    </button>
                  </div>

                  {/* Footer */}
                  <div
                    className="px-4 py-1.5 text-center flex-shrink-0"
                    style={{ borderTop: '1px solid rgba(99,102,241,0.07)' }}
                  >
                    <span className="text-[9px]" style={{ color: 'rgba(148,163,184,0.25)' }}>
                      Powered by ScanoraAI · scanoraai.com
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
