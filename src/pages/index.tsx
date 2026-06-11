import { useState, useEffect, useRef, lazy, Suspense } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, useInView, AnimatePresence, useReducedMotion, type Variants } from 'motion/react';
import { Helmet } from 'react-helmet-async';
import {
  ArrowRight, CheckCircle, Eye,
  Clock, Shield, Zap, Rocket, Globe,
  TrendingUp, AlertCircle, CheckCircle2, Loader2 } from
'lucide-react';
import AuditScanOverlay, { AuditCompleteScreen } from '@/components/AuditScanOverlay';
import { runAudit, resumeAudit, buildScanPhases, type ScanPhase } from '@/lib/audit-service';
import { useDashboardStore } from '@/lib/dashboard-store';
import { useMobile } from '@/lib/use-mobile';
import { trackPageView, trackAuditStart, trackCTAClick } from '@/lib/analytics';
import { useABTest } from '@/lib/use-ab-test';
// ─── Sub-components extracted to reduce parse budget ─────────────────────────
import {
  AuditPreviewPanel,
  ScanProgressDemo,
} from '@/components/home/HeroComponents';

// ── Lazy-loaded sections (below fold — never block initial paint) ─────────────
const TrustSeals         = lazy(() => import('@/components/TrustSeals'));
const TrustLogosStrip    = lazy(() => import('@/components/TrustLogosStrip'));
const SocialProofStrip   = lazy(() => import('@/components/SocialProofStrip'));
const SocialProofBar     = lazy(() => import('@/components/SocialProofBar'));
const AiFeaturesSection  = lazy(() => import('@/components/AiFeaturesSection'));
const DemoSection        = lazy(() => import('@/components/DemoSection'));
const HeroVariantB       = lazy(() => import('@/components/HeroVariantB'));
const HeroVariantC       = lazy(() => import('@/components/HeroVariantC'));
const DemoModal          = lazy(() => import('@/components/DemoModal'));
const FaqSection         = lazy(() => import('@/components/FaqSection'));
const ConversionSection  = lazy(() => import('@/components/ConversionSection'));
const PricingTeaserSection = lazy(() => import('@/components/PricingTeaserSection'));
const ComparisonTable    = lazy(() => import('@/components/ComparisonTable'));
const EvidenceVocabularySection = lazy(() => import('@/components/EvidenceVocabularySection'));
const ViralitySection    = lazy(() => import('@/components/ViralitySection'));
const ExitIntentModal    = lazy(() => import('@/components/ExitIntentModal'));
const WhyScanoraSection   = lazy(() => import('@/components/WhyScanoraSection'));

// Sections lifted out of this file to reduce parse budget.
const HowItWorksSection          = lazy(() => import('@/components/home/HowItWorksSection'));
const SampleReportTeaser         = lazy(() => import('@/components/home/SampleReportTeaser'));
const PricingSnapshotSection     = lazy(() => import('@/components/home/PricingSnapshotSection'));
const TrustStripSection          = lazy(() => import('@/components/home/TrustStripSection'));
const EngineTransparencySection  = lazy(() => import('@/components/home/EngineTransparencySection'));
const RecentAuditsWidget         = lazy(() => import('@/components/home/RecentAuditsWidget'));
const InstantFixesSection        = lazy(() => import('@/components/home/InstantFixesSection'));
const BeforeAfterSection         = lazy(() => import('@/components/home/BeforeAfterSection'));
const TrustProfessionalsSection = lazy(() => import('@/components/home/TrustProfessionalsSection'));
const BuiltInOpenSection         = lazy(() => import('@/components/home/BuiltInOpenSection'));
const LiveProofSection           = lazy(() => import('@/components/home/LiveProofSection'));
const LiveEngineStatusWidget     = lazy(() => import('@/components/home/LiveEngineStatusWidget'));
const CaseStudySection           = lazy(() => import('@/components/home/CaseStudySection'));

/** Scroll to an element, accounting for the sticky header height. */
function scrollTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 80;
  const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
  window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
}

// ─── Main Page ────────────────────────────────────────────────────────────────
export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const saveAudit = useDashboardStore((s) => s.saveAudit);
  const isMobile = useMobile();
  const prefersReducedMotion = useReducedMotion();
  const [url, setUrl] = useState('');
  const [inputFocused, setInputFocused] = useState(false);
  const [auditState, setAuditState] = useState<'idle' | 'scanning' | 'complete' | 'done'>('idle');
  const { variant: heroVariant, track: trackAB, ready: abReady } = useABTest('hero-v1');
  const [showCompleteTransition, setShowCompleteTransition] = useState(false);
  const [_scanPhases, setScanPhases] = useState<ScanPhase[]>([]);
  const [_activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [scanElapsedSec, setScanElapsedSec] = useState(0);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [siteAuditMode, setSiteAuditMode] = useState(false);

  // ─── <noscript> form-fallback recovery ────────────────────────────────────
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const err = params.get('audit_error');
    if (err) {
      setAuditError(err);
      params.delete('audit_error');
      const search = params.toString();
      const next = window.location.pathname + (search ? `?${search}` : '') + window.location.hash;
      window.history.replaceState(null, '', next);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 350);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { trackPageView('/'); }, []);

  const scanningRef = useRef(false);
  const auditAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    let cancelled = false;
    let stored: string | null = null;
    try { stored = sessionStorage.getItem('scanora_active_job'); } catch { return; }
    if (!stored) return;

    type StoredJob = { v?: number; jobId: string; url: string; startedAt: number };
    let parsed: StoredJob | null = null;
    try { parsed = JSON.parse(stored) as StoredJob; } catch { /* malformed */ }
    if (!parsed?.jobId || !parsed.url || parsed.v !== 2) {
      try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
      return;
    }
    const { jobId, url: savedUrl } = parsed;

    fetch(`/api/audit/${jobId}`, { method: 'GET' }).then(probeRes => {
      if (cancelled) return;
      if (probeRes.status === 404) {
        try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
        return;
      }
      if (probeRes.ok || probeRes.status === 202) {
        setUrl(savedUrl);
        setAuditState('scanning');
        setAuditError(null);
        setScanProgress(30);
        scanningRef.current = true;
        const phases = buildScanPhases(savedUrl);
        setScanPhases(phases);
        setActivePhaseIdx(Math.floor(phases.length / 2));

        const abortCtrl = new AbortController();
        auditAbortRef.current = abortCtrl;

        resumeAudit(jobId, abortCtrl.signal).then(result => {
          if (cancelled) return;
          try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
          scanningRef.current = false;
          if (!result.success) {
            setAuditState('idle');
            if (result.code === 'JOB_NOT_FOUND' || result.error === 'Scan cancelled.') return;
            setAuditError(result.error ?? 'The audit could not be completed. Please try again.');
            return;
          }
          setActivePhaseIdx(phases.length - 1);
          setScanProgress(100);
          setTimeout(() => {
            setAuditState('complete');
            setShowCompleteTransition(true);
            saveAudit(result.data);
            setTimeout(() => {
              setAuditState('done');
              navigate('/audit-results', { state: { result: result.data, meta: result.meta } });
            }, 1800);
          }, 400);
        });
        return;
      }
      try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
    }).catch(() => { /* network failure — stay idle */ });

    return () => { cancelled = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const stepsRef = useRef<HTMLDivElement>(null);
  useInView(stepsRef, { once: true, margin: '-80px' });
  const faqRef = useRef<HTMLDivElement>(null);

  const fadeUp: Variants = prefersReducedMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: isMobile ? 12 : 28 },
        visible: { opacity: 1, y: 0, transition: { duration: isMobile ? 0.3 : 0.55, ease: 'easeOut' as const } }
      };
  const stagger: Variants = { hidden: {}, visible: { transition: { staggerChildren: prefersReducedMotion ? 0 : (isMobile ? 0.05 : 0.1) } } };

  const isRetryableError = auditError !== null && !auditError.startsWith('Enter') && !auditError.startsWith('That doesn') && !auditError.startsWith('".');

  useEffect(() => {
    if (scanningRef.current) return;
    setAuditState('idle');
    setScanProgress(0);
    setScanPhases([]);
    setActivePhaseIdx(0);
    setAuditError(null);
  }, [location.key]);

  useEffect(() => {
    const prefill = location.state?.prefillUrl as string | undefined;
    const scrollToHero = location.state?.scrollToHero as boolean | undefined;
    if (prefill) {
      setUrl(prefill);
      setAuditError(null);
      setScanProgress(0);
      setScanPhases([]);
      if (!scanningRef.current) scanningRef.current = false;
      setTimeout(() => { scrollTo('hero-input'); }, 200);
    } else if (scrollToHero) {
      setTimeout(() => { scrollTo('hero-input'); }, 200);
    }
  }, [location.state]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const site = params.get('site') ?? params.get('url');
    if (site) {
      const decoded = decodeURIComponent(site);
      setUrl(decoded);
      setTimeout(() => {
        scrollTo('hero-input');
        setTimeout(() => {
          if (!scanningRef.current) handleRunAudit(decoded);
        }, 600);
      }, 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handler = () => setDemoOpen(true);
    window.addEventListener('open-demo', handler);
    return () => window.removeEventListener('open-demo', handler);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      window.history.replaceState({}, '', window.location.pathname);
      setTimeout(() => setDemoOpen(true), 300);
    }
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{url: string;}>).detail;
      if (detail?.url && !scanningRef.current) handleRunAudit(detail.url);
    };
    window.addEventListener('scanora:auto-audit', handler);
    return () => window.removeEventListener('scanora:auto-audit', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRunAudit(urlOverride?: string) {
    if (siteAuditMode && !urlOverride) { await handleRunSiteAudit(); return; }
    if (auditState === 'scanning' || auditState === 'complete' || scanningRef.current) return;
    scanningRef.current = true;
    trackAB('audit_submit', { hero_variant: heroVariant });

    const raw = (urlOverride ?? url).trim();
    if (!raw) {
      setAuditError('Enter a website URL to analyze (e.g. example.com).');
      scanningRef.current = false;
      return;
    }
    if (/\s/.test(raw.replace(/^https?:\/\//, ''))) {
      setAuditError('That doesn\'t look like a URL. Try something like example.com.');
      scanningRef.current = false;
      return;
    }
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(withProtocol);
    } catch {
      setAuditError('Enter a valid website URL (e.g. example.com or https://example.com).');
      scanningRef.current = false;
      return;
    }
    const hostname = parsedUrl.hostname.toLowerCase();
    if (!hostname.includes('.')) {
      setAuditError('Enter a full domain name including the extension (e.g. example.com).');
      scanningRef.current = false;
      return;
    }
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      setAuditError('Enter a domain name, not an IP address (e.g. example.com).');
      scanningRef.current = false;
      return;
    }
    const tld = hostname.split('.').pop() ?? '';
    const fakeTlds = new Set(['test', 'local', 'invalid', 'example', 'internal', 'localhost', 'lan']);
    if (fakeTlds.has(tld)) {
      setAuditError(`".${tld}" is not a real domain extension. Try a live website like example.com.`);
      scanningRef.current = false;
      return;
    }
    const targetUrl = `${parsedUrl.protocol}//${hostname}${parsedUrl.port ? ':' + parsedUrl.port : ''}${parsedUrl.pathname === '/' ? '' : parsedUrl.pathname}${parsedUrl.search}` || withProtocol;
    setAuditError(null);
    setAuditState('scanning');
    if (typeof window !== 'undefined' && !urlOverride) {
      try {
        const shareUrl = new URL(window.location.href);
        shareUrl.searchParams.set('url', targetUrl);
        window.history.replaceState(null, '', shareUrl.toString());
      } catch { /* non-critical */ }
    }
    setActivePhaseIdx(0);
    setScanProgress(0);
    setScanPhases([]);
    setScanElapsedSec(0);
    trackAuditStart(hostname);

    const scanStartTs = Date.now();
    const elapsedInterval = setInterval(() => {
      setScanElapsedSec(Math.floor((Date.now() - scanStartTs) / 1000));
    }, 1000);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') setScanElapsedSec(Math.floor((Date.now() - scanStartTs) / 1000));
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const phases = buildScanPhases(targetUrl);
    setScanPhases(phases);
    let phaseIdx = 0;
    const totalPhases = phases.length;
    let phaseTimer: ReturnType<typeof setTimeout>;
    function advancePhase() {
      phaseIdx++;
      if (phaseIdx >= totalPhases) return;
      setActivePhaseIdx(phaseIdx);
      setScanProgress(Math.round(phaseIdx / (totalPhases - 1) * 88));
      const jitter = (phases[phaseIdx]?.durationMs ?? 800) + Math.floor(Math.random() * 180) - 60;
      phaseTimer = setTimeout(advancePhase, jitter);
    }
    phaseTimer = setTimeout(advancePhase, (phases[0]?.durationMs ?? 800) + Math.floor(Math.random() * 120));

    let crawlRaf: number = 0;
    let crawlStartTime: number | null = null;
    const CRAWL_TARGET = 98;
    const CRAWL_DURATION_MS = 90000;
    function crawlProgress(ts: number) {
      if (!crawlStartTime) crawlStartTime = ts;
      const elapsed = ts - crawlStartTime;
      const t = Math.min(elapsed / CRAWL_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setScanProgress((p) => {
        const crawlValue = Math.round(88 + eased * (CRAWL_TARGET - 88));
        return Math.max(p, crawlValue);
      });
      if (t < 1) crawlRaf = requestAnimationFrame(crawlProgress);
    }
    const phasesTotalMs = phases.reduce((s, p) => s + (p.durationMs ?? 800), 0);
    const crawlDelay = setTimeout(() => { crawlRaf = requestAnimationFrame(crawlProgress); }, phasesTotalMs);

    const abortCtrl = new AbortController();
    auditAbortRef.current = abortCtrl;

    try {
      const result = await runAudit({ url: targetUrl, signal: abortCtrl.signal });
      clearTimeout(phaseTimer);
      clearTimeout(crawlDelay);
      cancelAnimationFrame(crawlRaf);
      clearInterval(elapsedInterval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (!result.success) {
        setAuditState('idle');
        scanningRef.current = false;
        if (result.error === 'Scan cancelled.') return;
        if (result.code === 'PSI_UNAVAILABLE') {
          setAuditError("Google's PageSpeed servers are busy right now. Your site is reachable — please try again in a moment for real Lighthouse scores. Your structural signals (SEO, security headers, robots.txt) were captured and will appear on retry.");
          return;
        }
        const msg = result.code === 'TIMEOUT' ?
          (result.error ?? 'This site is responding slowly — it may be temporarily down. Try again in a moment.') :
          result.code === 'NETWORK_ERROR' ?
          (result.error ?? 'Network error — please check your connection and try again.') :
          result.error ?? 'The audit could not be completed. Please try again.';
        setAuditError(msg);
        return;
      }
      setActivePhaseIdx(totalPhases - 1);
      setScanProgress(100);
      setTimeout(() => {
        scanningRef.current = false;
        setAuditState('complete');
        setShowCompleteTransition(true);
        saveAudit(result.data);
        setTimeout(() => {
          setAuditState('done');
          navigate('/audit-results', {
            state: {
              result: result.data,
              scannedAt: result.meta.scannedAt ?? new Date().toISOString(),
              serverLocation: result.meta.serverLocation ?? 'Unknown location',
              jobId: result.meta.requestId
            }
          });
        }, 1400);
      }, 500);
    } catch {
      clearTimeout(phaseTimer);
      clearTimeout(crawlDelay);
      cancelAnimationFrame(crawlRaf);
      clearInterval(elapsedInterval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      setAuditState('idle');
      scanningRef.current = false;
      setAuditError('An unexpected error occurred. Please try again.');
    }
  }

  async function handleRunSiteAudit() {
    if (auditState === 'scanning' || auditState === 'complete' || scanningRef.current) return;
    const raw = url.trim();
    if (!raw) { setAuditError('Enter a website URL to audit.'); return; }
    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    scanningRef.current = true;
    setAuditState('scanning');
    setAuditError(null);
    try {
      const res = await fetch('/api/site-audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: withProtocol }),
      });
      const data = await res.json() as { success: boolean; jobId?: string; error?: string };
      if (!data.success || !data.jobId) {
        setAuditState('idle');
        scanningRef.current = false;
        setAuditError(data.error ?? 'Could not start site audit. Please try again.');
        return;
      }
      setAuditState('idle');
      scanningRef.current = false;
      navigate('/site-audit', { state: { jobId: data.jobId } });
    } catch {
      setAuditState('idle');
      scanningRef.current = false;
      setAuditError('Network error. Please check your connection and try again.');
    }
  }

  return (
    <>
      <Helmet>
        <title>ScanoraAI — Fix Your Website in Seconds with AI</title>
        <meta name="description" content="Free AI website audit. Paste any URL — get real Google Lighthouse scores, Core Web Vitals, AI-ranked fix list, and copy-paste code. Simple sites in ~30 seconds, complex sites up to 5 minutes. SEO, performance, accessibility, UX. No signup, no credit card." />
        <link rel="canonical" href="https://scanoraai.com/" />

        {/* Open Graph */}
        <meta property="og:title" content="ScanoraAI — Fix Your Website in Seconds with AI" />
        <meta property="og:description" content="Free AI website audit. Lighthouse + 18 verified sources (axe-core, SSL Labs, Mozilla Observatory, CrUX field data, TLS cert health, DNS health, image audit, internal-link graph, Wayback domain age, more) + AI-ranked fix plan. Simple sites in ~30s, complex sites up to 5 min. No signup, no credit card." />
        <meta property="og:url" content="https://scanoraai.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scanoraai.com/og-image.png" />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="ScanoraAI — website audit dashboard showing before and after scores" />
        <meta property="og:site_name" content="ScanoraAI" />

        {/* Twitter */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ScanoraAI — Fix Your Website in Seconds with AI" />
        <meta name="twitter:description" content="Lighthouse + 18 verified sources + AI fix plan. Simple sites ~30s, complex sites up to 5 min. Free, no signup." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:image:alt" content="ScanoraAI audit dashboard" />

        {/* JSON-LD: HowTo */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          "name": "How to audit your website with ScanoraAI",
          "description": "Get a free AI-powered website audit using Google PageSpeed Insights and CrUX field data.",
          "totalTime": "PT5M",
          "estimatedCost": { "@type": "MonetaryAmount", "currency": "USD", "value": "0" },
          "step": [
            { "@type": "HowToStep", "position": 1, "name": "Paste your URL", "text": "Enter your website URL in the audit input field. Scanora automatically adds https:// if missing.", "url": "https://scanoraai.com/#hero-input" },
            { "@type": "HowToStep", "position": 2, "name": "Engine runs the scan", "text": "Scanora fires 5 independent PageSpeed Insights audits per device and takes the median, runs a live HTTP probe for security headers and DOM signals, and pulls CrUX field data when available." },
            { "@type": "HowToStep", "position": 3, "name": "Get your ranked fix list", "text": "Receive a prioritised list of every issue found, ranked by penalty × severity × confidence ÷ effort, with copy-paste code snippets for each fix." }
          ]
        })}</script>

        {/* JSON-LD: WebApplication */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "description": "Free AI-powered website audit. Analyze SEO, performance, Core Web Vitals, and UX. Get a prioritized fix list.",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "browserRequirements": "Requires JavaScript",
          "offers": [
            { "@type": "Offer", "name": "Free Audit", "price": "0", "priceCurrency": "USD", "description": "Full Lighthouse audit with AI-ranked fix list. No signup required." },
            { "@type": "Offer", "name": "Managed AI Rebuild", "description": "Full AI-powered site rebuild service starting at $499 — one-time." }
          ],
          "author": { "@type": "Person", "name": "Imaan", "url": "https://scanoraai.com/about" },
          "publisher": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" },
          "featureList": [
            "Real Google Lighthouse scores",
            "axe-core WCAG 2.1 AA accessibility audit",
            "Mozilla Observatory security headers grade",
            "SSL Labs TLS / certificate grade",
            "Google Safe Browsing malware & phishing screen",
            "W3C HTML standards validator",
            "Website Carbon sustainability score",
            "Tech stack detection (Wappalyzer)",
            "AI-explained per-issue fixes (Gemini 2.5 Flash + GPT-4o Mini fallback)",
            "Core Web Vitals (5-run median)",
            "Copy-paste code fixes",
            "Shareable report link"
          ]
        })}</script>

        {/* JSON-LD: Organization — sameAs populated for entity trust */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com",
          "logo": "https://scanoraai.com/og-image.png",
          "description": "AI-powered website audit and managed rebuild platform.",
          "founder": { "@type": "Person", "name": "Imaan" },
          "foundingDate": "2025",
          "sameAs": [
            "https://twitter.com/scanoraai",
            "https://x.com/scanoraai",
            "https://github.com/ScanoraAI"
          ]
        })}</script>

        {/* JSON-LD: FAQPage */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            { "@type": "Question", "name": "Is this a real audit or just an estimate?", "acceptedAnswer": { "@type": "Answer", "text": "Completely real. ScanoraAI makes a live HTTP request to your website, measures actual response times, and runs a full Lighthouse check via Google PageSpeed Insights." } },
            { "@type": "Question", "name": "How long does the audit take?", "acceptedAnswer": { "@type": "Answer", "text": "Most audits complete in 30 seconds to 5 minutes. Simple sites are typically done in under a minute. Large or JS-heavy sites may take up to 5 minutes." } },
            { "@type": "Question", "name": "Is the audit really free? Any hidden costs?", "acceptedAnswer": { "@type": "Answer", "text": "The audit is completely free — no account required, no credit card. Managed rebuilds start at $499 one-time." } },
            { "@type": "Question", "name": "Will fixing these issues actually improve my traffic?", "acceptedAnswer": { "@type": "Answer", "text": "Yes, in most cases. Core Web Vitals and mobile usability are confirmed Google ranking factors." } },
            { "@type": "Question", "name": "Do I need any coding knowledge?", "acceptedAnswer": { "@type": "Answer", "text": "None at all. Every issue is explained in plain English with clear fix instructions." } }
          ]
        })}</script>

        {/* JSON-LD: SiteLinksSearchBox */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "potentialAction": { "@type": "SearchAction", "target": { "@type": "EntryPoint", "urlTemplate": "https://scanoraai.com/?url={search_term_string}" }, "query-input": "required name=search_term_string" }
        })}</script>

        {/* JSON-LD: BreadcrumbList */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [{ "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com/" }]
        })}</script>
      </Helmet>

      <Suspense fallback={null}>
        <DemoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      </Suspense>

      <main id="main-content" role="main" aria-label="ScanoraAI — Fix Your Website in Seconds with AI">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section
          className="relative flex flex-col items-center justify-start overflow-hidden px-6 pt-12 pb-0"
          style={{ background: 'linear-gradient(180deg, #000002 0%, #010108 30%, #020512 65%, #050816 100%)' }}>

        {/* Deep space base — subtle radial vignette */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ background: 'radial-gradient(ellipse 120% 80% at 50% 0%, rgba(6,8,28,0) 0%, rgba(0,0,4,0.75) 100%)' }} />

        {/* Neon cyan/magenta grid overlay — two layers for depth */}
        <div className="absolute inset-0 pointer-events-none cyber-grid-pulse" aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(rgba(0,229,255,0.065) 1px, transparent 1px), linear-gradient(90deg, rgba(0,229,255,0.065) 1px, transparent 1px)`,
            backgroundSize: '80px 80px'
          }} />
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{
            backgroundImage: `linear-gradient(rgba(192,132,252,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(192,132,252,0.035) 1px, transparent 1px)`,
            backgroundSize: '20px 20px'
          }} />

        {/* Floating particles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden" aria-hidden="true">
          {[
            { left: '8%', top: '15%', size: 2, color: '#00e5ff', delay: '0s', dur: '6s' },
            { left: '32%', top: '28%', size: 2.5, color: '#6366F1', delay: '0.4s', dur: '7s' },
            { left: '68%', top: '65%', size: 2, color: '#a763f1', delay: '0.8s', dur: '6.5s' },
            { left: '80%', top: '35%', size: 1.5, color: '#00e5ff', delay: '1.6s', dur: '7.5s' },
          ].map((p, i) =>
            <div key={i} style={{
              position: 'absolute',
              left: p.left, top: p.top,
              width: p.size, height: p.size,
              borderRadius: '50%',
              background: p.color,
              boxShadow: `0 0 ${p.size * 4}px ${p.color}`,
              animation: isMobile ? 'none' : `particleFloat ${p.dur} ${p.delay} ease-in-out infinite alternate`,
              opacity: 0.6
            }} />
          )}
        </div>

        {/* Dot grid */}
        <div className="absolute inset-0 dot-grid opacity-35 pointer-events-none" />
        {/* Animated mesh background */}
        <div className="absolute inset-0 mesh-bg opacity-60 pointer-events-none" />

        {/* Cyan neon top glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1800px] h-[6px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.7), rgba(99,102,241,1), rgba(192,132,252,1), rgba(255,0,240,0.7), rgba(0,229,255,0.7), transparent)', filter: 'blur(1px)', boxShadow: '0 0 40px rgba(99,102,241,0.6), 0 0 80px rgba(0,229,255,0.3)' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[320px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.14) 0%, rgba(0,229,255,0.05) 40%, transparent 70%)', filter: 'blur(20px)' }} />
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[180px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,229,255,0.08) 0%, transparent 70%)', filter: 'blur(12px)' }} />
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[3px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(192,132,252,0.35), rgba(255,0,255,0.25), rgba(192,132,252,0.35), transparent)', boxShadow: '0 0 12px rgba(192,132,252,0.18)' }} />
        <div className="absolute top-0 left-0 w-[2px] h-full pointer-events-none"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(0,229,255,0.18), rgba(99,102,241,0.22), transparent)' }} />
        <div className="absolute top-0 right-0 w-[2px] h-full pointer-events-none"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(192,132,252,0.18), rgba(167,99,241,0.22), transparent)' }} />

        {/* Ambient orbs — REDUCED from 5 to 2 (1 indigo + 1 subtle cyan).
            Fewer orbs = less visual noise and removes the AI-template aesthetic.
            Static on mobile to reduce TBT. */}
        {isMobile ? (
          <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)', filter: 'blur(90px)', opacity: 0.14 }} />
        ) : (
          <>
            {/* Primary indigo orb — single dominant light source */}
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.15, 0.22, 0.15] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-1/4 left-1/4 w-[700px] h-[700px] rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)', filter: 'blur(95px)' }} />
            {/* Subtle cyan counter-orb — right side, very low opacity */}
            <motion.div
              animate={{ scale: [1, 1.15, 1], opacity: [0.06, 0.10, 0.06] }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2 }}
              className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #00e5ff 0%, transparent 70%)', filter: 'blur(100px)' }} />
          </>
        )}

        {/* ── Hero content ─────────────────────────────────────────────── */}
        <div className="relative z-10 w-full max-w-6xl mx-auto">
          <motion.div
            variants={stagger}
            initial="hidden"
            animate="visible"
            className="flex flex-col lg:flex-row items-center gap-12 lg:gap-16"
          >
            {/* Left column — headline + CTA */}
            <div className="flex-1 flex flex-col items-center lg:items-start text-center lg:text-left max-w-2xl">

              {/* Badge */}
              <motion.div variants={fadeUp} className="mb-6">
                <span className="inline-flex items-center gap-2 text-xs font-bold px-4 py-2 rounded-full"
                  style={{ background: 'rgba(99,102,241,0.12)', border: '1px solid rgba(99,102,241,0.3)', color: '#818cf8', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                  Free · No signup · Real Lighthouse scores
                </span>
              </motion.div>

              {/* ── Hero headline — clean white + single indigo accent word.
                  Replaced the previous 4-stop gradient text which read as
                  a generic AI-SaaS template. Single accent colour on one
                  key word creates hierarchy without decoration overload. */}
              <motion.h1
                variants={fadeUp}
                className="text-4xl sm:text-5xl lg:text-6xl font-black leading-tight tracking-tight mb-6"
                style={{ color: '#ffffff', letterSpacing: '-0.025em' }}
              >
                Fix your website
                <br />
                <span style={{ color: '#818cf8' }}>in seconds</span>
                {' '}with AI
              </motion.h1>

              <motion.p variants={fadeUp} className="text-lg lg:text-xl mb-8 max-w-xl" style={{ color: 'rgba(148,163,184,0.85)', lineHeight: 1.65 }}>
                Paste any URL. Get real Lighthouse scores, Core Web Vitals,
                and a ranked list of fixes with copy-paste code. Free, instant, no signup.
              </motion.p>

              {/* ── Hero form — mobile-responsive.
                  Added flex-wrap + sm:flex-row so on narrow screens the
                  input stacks above the CTA button instead of overflowing. */}
              <motion.div variants={fadeUp} className="w-full max-w-2xl" id="hero-input">
                <noscript>
                  <form method="GET" action="/" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <input name="url" type="url" placeholder="https://yoursite.com" required
                      style={{ flex: 1, padding: '14px 20px', borderRadius: 12, border: '1px solid rgba(99,102,241,0.4)', background: 'rgba(10,11,28,0.9)', color: '#fff', fontSize: 16 }} />
                    <button type="submit"
                      style={{ padding: '14px 28px', borderRadius: 12, background: '#6366F1', color: '#fff', fontWeight: 800, fontSize: 16, border: 'none', cursor: 'pointer' }}>
                      Audit Free →
                    </button>
                  </form>
                </noscript>

                <div
                  className="flex flex-col sm:flex-row gap-3"
                  style={{
                    background: 'rgba(10,11,28,0.85)',
                    border: inputFocused ? '1.5px solid rgba(99,102,241,0.7)' : '1.5px solid rgba(99,102,241,0.25)',
                    borderRadius: 16,
                    padding: '8px 8px 8px 20px',
                    backdropFilter: 'blur(20px)',
                    boxShadow: inputFocused ? '0 0 0 3px rgba(99,102,241,0.15), 0 8px 40px rgba(0,0,0,0.5)' : '0 8px 40px rgba(0,0,0,0.4)',
                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                  }}
                >
                  <input
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onFocus={() => setInputFocused(true)}
                    onBlur={() => setInputFocused(false)}
                    onKeyDown={e => e.key === 'Enter' && handleRunAudit()}
                    placeholder="https://yoursite.com"
                    disabled={auditState === 'scanning'}
                    aria-label="Website URL to audit"
                    className="flex-1 bg-transparent outline-none text-white placeholder-slate-500"
                    style={{ fontSize: 16, minWidth: 0 }}
                  />
                  {/* ── CTA button — solid indigo, no gradient.
                      Gradient buttons are a well-known AI-template giveaway.
                      Solid #6366F1 is more refined and equally attention-grabbing. */}
                  <button
                    onClick={() => handleRunAudit()}
                    disabled={auditState === 'scanning'}
                    className="flex items-center justify-center gap-2 font-bold text-white rounded-xl px-6 py-3 whitespace-nowrap"
                    style={{
                      background: auditState === 'scanning' ? 'rgba(99,102,241,0.5)' : '#6366F1',
                      fontSize: 15,
                      transition: 'background 0.18s ease, transform 0.15s ease',
                      cursor: auditState === 'scanning' ? 'not-allowed' : 'pointer',
                      minWidth: 140,
                    }}
                    onMouseEnter={e => { if (auditState !== 'scanning') (e.currentTarget as HTMLElement).style.background = '#4f46e5'; }}
                    onMouseLeave={e => { if (auditState !== 'scanning') (e.currentTarget as HTMLElement).style.background = '#6366F1'; }}
                  >
                    {auditState === 'scanning' ? (
                      <><Loader2 size={16} className="animate-spin" /> Scanning…</>
                    ) : (
                      <><Zap size={16} /> Audit Free</>
                    )}
                  </button>
                </div>

                {/* Error banner */}
                {auditError && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-3 flex items-start gap-2 px-4 py-3 rounded-xl text-sm"
                    style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
                  >
                    <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
                    <span>{auditError}</span>
                    {isRetryableError && (
                      <button onClick={() => handleRunAudit()} className="ml-auto text-xs font-bold underline flex-shrink-0" style={{ color: '#f87171' }}>Retry</button>
                    )}
                  </motion.div>
                )}

                {/* Social proof micro-copy */}
                <div className="mt-4 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1.5">
                  {[
                    { icon: CheckCircle, text: '100% free — no card needed' },
                    { icon: Shield, text: 'No data stored' },
                    { icon: Clock, text: '~30s for most sites' },
                  ].map(({ icon: Icon, text }) => (
                    <span key={text} className="flex items-center gap-1.5 text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>
                      <Icon size={12} style={{ color: '#4ade80' }} />{text}
                    </span>
                  ))}
                </div>
              </motion.div>

              {/* Animated scan progress demo */}
              <motion.div variants={fadeUp} className="w-full max-w-2xl mt-2">
                <ScanProgressDemo />
              </motion.div>
            </div>

            {/* Right column — audit preview panel (desktop only) */}
            {!isMobile && (
              <motion.div
                variants={fadeUp}
                className="flex-shrink-0 w-full max-w-md lg:max-w-[420px]"
              >
                <AuditPreviewPanel />
              </motion.div>
            )}
          </motion.div>
        </div>

        {/* Scanning overlay */}
        <AnimatePresence>
          {(auditState === 'scanning' || auditState === 'complete') && (
            <AuditScanOverlay
              url={url}
              progress={scanProgress}
              phases={_scanPhases}
              activePhaseIdx={_activePhaseIdx}
              elapsedSec={scanElapsedSec}
              onCancel={() => {
                auditAbortRef.current?.abort();
                setAuditState('idle');
                scanningRef.current = false;
                setScanProgress(0);
              }}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {showCompleteTransition && (
            <AuditCompleteScreen onDone={() => setShowCompleteTransition(false)} />
          )}
        </AnimatePresence>
      </section>

      {/* ── Below-fold sections ───────────────────────────────────────────── */}
      <Suspense fallback={null}><TrustSeals /></Suspense>
      <Suspense fallback={null}><TrustLogosStrip /></Suspense>
      <Suspense fallback={null}><SocialProofStrip /></Suspense>
      <Suspense fallback={null}><HowItWorksSection /></Suspense>
      <Suspense fallback={null}><AiFeaturesSection /></Suspense>
      <Suspense fallback={null}><LiveProofSection /></Suspense>
      <Suspense fallback={null}><InstantFixesSection /></Suspense>
      <Suspense fallback={null}><BeforeAfterSection /></Suspense>
      <Suspense fallback={null}><SampleReportTeaser /></Suspense>
      <Suspense fallback={null}><EngineTransparencySection /></Suspense>
      <Suspense fallback={null}><WhyScanoraSection /></Suspense>
      <Suspense fallback={null}><CaseStudySection /></Suspense>
      <Suspense fallback={null}><TrustProfessionalsSection /></Suspense>
      <Suspense fallback={null}><ComparisonTable /></Suspense>
      <Suspense fallback={null}><EvidenceVocabularySection /></Suspense>
      <Suspense fallback={null}><PricingSnapshotSection onScrollToHero={() => scrollTo('hero-input')} /></Suspense>
      <Suspense fallback={null}><DemoSection /></Suspense>
      <Suspense fallback={null}><SocialProofBar /></Suspense>
      <Suspense fallback={null}><ViralitySection /></Suspense>
      <Suspense fallback={null}><BuiltInOpenSection /></Suspense>
      <Suspense fallback={null}><FaqSection ref={faqRef} /></Suspense>
      <Suspense fallback={null}><ConversionSection onScrollToHero={() => scrollTo('hero-input')} /></Suspense>
      <Suspense fallback={null}><TrustStripSection /></Suspense>
      <Suspense fallback={null}><RecentAuditsWidget /></Suspense>
      <Suspense fallback={null}><LiveEngineStatusWidget /></Suspense>

      {/* Sticky CTA bar — appears after scrolling past hero */}
      <AnimatePresence>
        {showStickyBar && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-between gap-4 px-6 py-4"
            style={{
              background: 'rgba(5,8,22,0.95)',
              borderTop: '1px solid rgba(99,102,241,0.2)',
              backdropFilter: 'blur(20px)',
            }}
          >
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-white">Ready to fix your site?</p>
              <p className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>Free audit — takes ~30 seconds</p>
            </div>
            <button
              onClick={() => { scrollTo('hero-input'); trackCTAClick('sticky_bar'); }}
              className="flex items-center gap-2 font-bold text-white px-6 py-3 rounded-xl ml-auto"
              style={{ background: '#6366F1', fontSize: 14 }}
              onMouseEnter={e => { (e.currentTarget as HTMLElement).style.background = '#4f46e5'; }}
              onMouseLeave={e => { (e.currentTarget as HTMLElement).style.background = '#6366F1'; }}
            >
              <Rocket size={16} /> Audit My Site Free
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <Suspense fallback={null}><ExitIntentModal onAudit={(u) => { setUrl(u); scrollTo('hero-input'); setTimeout(() => handleRunAudit(u), 300); }} /></Suspense>

      </main>
    </>
  );
}
