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
import { TrustStatsBar } from '@/components/home/TrustStatsBar';

// ── Lazy-loaded sections (below fold — never block initial paint) ─────────────
// const TrustSeals         = lazy(() => import('@/components/TrustSeals'));
const TrustLogosStrip    = lazy(() => import('@/components/TrustLogosStrip'));
// const SocialProofStrip   = lazy(() => import('@/components/SocialProofStrip'));
// const SocialProofBar     = lazy(() => import('@/components/SocialProofBar'));
const AiFeaturesSection  = lazy(() => import('@/components/AiFeaturesSection'));
const DemoSection        = lazy(() => import('@/components/DemoSection'));
const HeroVariantB       = lazy(() => import('@/components/HeroVariantB'));
const HeroVariantC       = lazy(() => import('@/components/HeroVariantC'));
const DemoModal          = lazy(() => import('@/components/DemoModal'));
const FaqSection         = lazy(() => import('@/components/FaqSection'));
const ConversionSection  = lazy(() => import('@/components/ConversionSection'));
const PricingTeaserSection = lazy(() => import('@/components/PricingTeaserSection'));
// UrgencyBanner is intentionally NOT imported here — kept available as a component
// for future activation, but not used on the current homepage variant.
const ComparisonTable    = lazy(() => import('@/components/ComparisonTable'));
// const EvidenceVocabularySection = lazy(() => import('@/components/EvidenceVocabularySection'));
// const ViralitySection    = lazy(() => import('@/components/ViralitySection'));
const ExitIntentModal    = lazy(() => import('@/components/ExitIntentModal'));
// const WhyScanoraSection   = lazy(() => import('@/components/WhyScanoraSection'));

// Sections lifted out of this file to reduce parse budget (was ~3,134 lines).
// Each is fully self-contained — the only state they need (a scroll handler)
// is passed in as a prop where required.
const HowItWorksSection          = lazy(() => import('@/components/home/HowItWorksSection'));
const SampleReportTeaser         = lazy(() => import('@/components/home/SampleReportTeaser'));
const PricingSnapshotSection     = lazy(() => import('@/components/home/PricingSnapshotSection'));
// const TrustStripSection          = lazy(() => import('@/components/home/TrustStripSection'));
// const EngineTransparencySection  = lazy(() => import('@/components/home/EngineTransparencySection'));
const RecentAuditsWidget         = lazy(() => import('@/components/home/RecentAuditsWidget'));
const InstantFixesSection        = lazy(() => import('@/components/home/InstantFixesSection'));
const BeforeAfterSection         = lazy(() => import('@/components/home/BeforeAfterSection'));
// const TrustProfessionalsSection = lazy(() => import('@/components/home/TrustProfessionalsSection'));
// const BuiltInOpenSection         = lazy(() => import('@/components/home/BuiltInOpenSection'));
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
  // ── A/B test: hero variant (desktop only) ──────────────────────────────────
  const { variant: heroVariant, track: trackAB, ready: abReady } = useABTest('hero-v1');
  const [showCompleteTransition, setShowCompleteTransition] = useState(false);
  const [_scanPhases, setScanPhases] = useState<ScanPhase[]>([]);
  const [_activePhaseIdx, setActivePhaseIdx] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [demoOpen, setDemoOpen] = useState(false);
  const [scanElapsedSec, setScanElapsedSec] = useState(0);
  const [showStickyBar, setShowStickyBar] = useState(false);
  // Site-audit mode — when true, POST /api/site-audit instead of /api/audit
  const [siteAuditMode, setSiteAuditMode] = useState(false);

  // ─── <noscript> form-fallback recovery ────────────────────────────────────
  // When a no-JS user submits the hero <form> and validation fails, the
  // server 303-redirects to /?audit_error=<message>#hero-input. Surface
  // that message via the same banner the hydrated client uses, then strip
  // the param from the URL so a refresh doesn't re-show the error.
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

  // Show sticky bar after scrolling past hero
  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 350);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track page view on mount
  useEffect(() => { trackPageView('/'); }, []);


  // Ref-guard prevents double-submit from rapid clicks or Enter key spam
  // Declared early so the location.key reset effect can read it safely
  const scanningRef = useRef(false);
  // AbortController for the in-flight audit fetch — lets the cancel button kill the request
  const auditAbortRef = useRef<AbortController | null>(null);

  // ── Resume in-flight job after page reload / HMR ─────────────────────────
  // If the page reloads while a scan is running (e.g. HMR during development),
  // sessionStorage holds the active jobId. We silently resume polling so the
  // user never sees a spurious "Network error".
  // Resume an in-flight scan if the page reloaded mid-audit. The previous
  // implementation flipped the UI straight into "scanning" state and only
  // discovered the job was gone on the *first* poll, which meant a stale
  // sessionStorage entry produced ~3 seconds of fake scan animation
  // followed by a confusing "scan was interrupted" toast. We now probe
  // the job once, *before* changing any UI state, and only restore the
  // scanning view if the server confirms the job is still alive.
  useEffect(() => {
    let cancelled = false;
    let stored: string | null = null;
    try { stored = sessionStorage.getItem('scanora_active_job'); } catch { return; }
    if (!stored) return;

    type StoredJob = { v?: number; jobId: string; url: string; startedAt: number };
    let parsed: StoredJob | null = null;
    try { parsed = JSON.parse(stored) as StoredJob; } catch { /* malformed */ }
    // v:2 — drop entries from older builds that didn't probe before
    // restoring scanning UI. Without this, a stale pre-fix entry would
    // still trigger the broken behavior on this user's next page load.
    if (!parsed?.jobId || !parsed.url || parsed.v !== 2) {
      try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
      return;
    }
    const { jobId, url: savedUrl } = parsed;

    // Probe-only — does the server still know about this job?
    fetch(`/api/audit/${jobId}`, { method: 'GET' }).then(probeRes => {
      if (cancelled) return;

      // 404 = job evicted (server restarted, TTL expired). Silently drop
      // the stale entry and stay on the idle homepage — the user never
      // initiated this resume so they shouldn't see anything.
      if (probeRes.status === 404) {
        try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
        return;
      }

      // 200 (done) or 202 (still pending) — job is alive, safe to restore
      // the scanning UI and hand off to the poll loop.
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
            // Defense in depth: even though we probed, the job could
            // theoretically expire between probe and first poll. Still
            // swallow JOB_NOT_FOUND on a silent resume.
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

      // 422 (server-recorded error) or any other status — clear the entry,
      // stay idle. The user can start a fresh scan; we don't need to
      // surface stale failures from a previous session.
      try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ }
    }).catch(() => {
      // Probe network failure — don't trust the stored entry, but don't
      // clobber it either: the user might still be offline temporarily.
      // Worst case the next page load probes again. Stay idle.
    });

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

  // True if the error is retryable (network/server) vs a validation error the user must fix
  const isRetryableError = auditError !== null && !auditError.startsWith('Enter') && !auditError.startsWith('That doesn') && !auditError.startsWith('".');

  // Reset scan state whenever the user navigates to this page (back-nav, re-audit, etc.)
  // Guard: don't reset if a scan is actively in progress — the abort controller handles that.
  useEffect(() => {
    if (scanningRef.current) return; // scan in flight — don't clobber it
    setAuditState('idle');
    setScanProgress(0);
    setScanPhases([]);
    setActivePhaseIdx(0);
    // Also clear any lingering error from a previous attempt. Without this,
    // a "scan was interrupted" or other error banner stays pinned on screen
    // across navigations and Vite HMR updates that preserve component state.
    setAuditError(null);
  }, [location.key]);

  // Handle prefill from re-audit navigation
  useEffect(() => {
    const prefill = location.state?.prefillUrl as string | undefined;
    const scrollToHero = location.state?.scrollToHero as boolean | undefined;
    if (prefill) {
      setUrl(prefill);
      setAuditError(null);
      setScanProgress(0);
      setScanPhases([]);
      // Only reset the scan guard if we're not actively scanning
      if (!scanningRef.current) scanningRef.current = false;
      setTimeout(() => {
        scrollTo('hero-input');
      }, 200);
    } else if (scrollToHero) {
      setTimeout(() => {
        scrollTo('hero-input');
      }, 200);
    }
  }, [location.state]);

  // Handle ?site= or ?url= query param from share links — pre-fill AND auto-trigger
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const site = params.get('site') ?? params.get('url');
    if (site) {
      const decoded = decodeURIComponent(site);
      setUrl(decoded);
      // Scroll to input, then auto-trigger after scroll settles
      setTimeout(() => {
        scrollTo('hero-input');
        setTimeout(() => {
          if (!scanningRef.current) {
            handleRunAudit(decoded);
          }
        }, 600);
      }, 300);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Listen for header "Live Demo" click
  useEffect(() => {
    const handler = () => setDemoOpen(true);
    window.addEventListener('open-demo', handler);
    return () => window.removeEventListener('open-demo', handler);
  }, []);

  // Auto-open demo modal when navigated here with ?demo=1
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('demo') === '1') {
      // Clean the URL without reload, then open modal
      window.history.replaceState({}, '', window.location.pathname);
      setTimeout(() => setDemoOpen(true), 300);
    }
     
  }, []);

  // Listen for auto-audit trigger from ?site= share links
  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{url: string;}>).detail;
      if (detail?.url && !scanningRef.current) {
        // Pass URL directly to avoid stale state closure — no need to wait for setUrl to flush
        handleRunAudit(detail.url);
      }
    };
    window.addEventListener('scanora:auto-audit', handler);
    return () => window.removeEventListener('scanora:auto-audit', handler);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleRunAudit(urlOverride?: string) {
    // If site-audit mode is on, delegate to the site-audit handler
    if (siteAuditMode && !urlOverride) {
      await handleRunSiteAudit();
      return;
    }
    if (auditState === 'scanning' || auditState === 'complete' || scanningRef.current) return;
    scanningRef.current = true;
    // Track A/B audit submit event
    trackAB('audit_submit', { hero_variant: heroVariant });

    const raw = (urlOverride ?? url).trim();

    // ── Client-side pre-validation ──
    if (!raw) {
      setAuditError('Enter a website URL to analyze (e.g. example.com).');
      scanningRef.current = false;
      return;
    }

    // Reject obvious non-URLs (spaces, sentences)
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

    // Reject IPs
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname)) {
      setAuditError('Enter a domain name, not an IP address (e.g. example.com).');
      scanningRef.current = false;
      return;
    }

    const tld = hostname.split('.').pop() ?? '';
    // Only block RFC-2606 reserved / IANA-special-use TLDs.
    // NOTE: .dev is a real IANA-delegated gTLD (owned by Google) used by
    // many live sites (e.g. web.dev, pagespeed.web.dev). Do NOT include it.
    const fakeTlds = new Set(['test', 'local', 'invalid', 'example', 'internal', 'localhost', 'lan']);
    if (fakeTlds.has(tld)) {
      setAuditError(`".${tld}" is not a real domain extension. Try a live website like example.com.`);
      scanningRef.current = false;
      return;
    }

    const targetUrl = `${parsedUrl.protocol}//${hostname}${parsedUrl.port ? ':' + parsedUrl.port : ''}${parsedUrl.pathname === '/' ? '' : parsedUrl.pathname}${parsedUrl.search}` || withProtocol;
    setAuditError(null);
    setAuditState('scanning');

    // Update the URL bar with ?url= so the audit is shareable / bookmarkable.
    // We use replaceState (not pushState) so the back button still works cleanly.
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

    // Elapsed-time ticker — uses Date.now() baseline so backgrounded tabs
    // resume with correct elapsed time when the user returns.
    const scanStartTs = Date.now();
    const elapsedInterval = setInterval(() => {
      setScanElapsedSec(Math.floor((Date.now() - scanStartTs) / 1000));
    }, 1000);
    // Also recompute on visibility-change so the timer snaps to truth instantly.
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        setScanElapsedSec(Math.floor((Date.now() - scanStartTs) / 1000));
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    const phases = buildScanPhases(targetUrl);
    setScanPhases(phases);

    // Animate phases with non-linear timing while API call runs in parallel
    let phaseIdx = 0;
    const totalPhases = phases.length;
    let phaseTimer: ReturnType<typeof setTimeout>;

    function advancePhase() {
      phaseIdx++;
      if (phaseIdx >= totalPhases) return;
      setActivePhaseIdx(phaseIdx);
      // Phases drive progress up to 88% — leaves headroom for the crawl
      setScanProgress(Math.round(phaseIdx / (totalPhases - 1) * 88));
      const jitter = (phases[phaseIdx]?.durationMs ?? 800) + Math.floor(Math.random() * 180) - 60;
      phaseTimer = setTimeout(advancePhase, jitter);
    }

    phaseTimer = setTimeout(advancePhase, (phases[0]?.durationMs ?? 800) + Math.floor(Math.random() * 120));

    // Smooth crawl: after phases finish, inch toward 98% with exponential deceleration
    // so the bar always moves but never reaches 100% until the API resolves.
    let crawlRaf: number = 0;
    let crawlStartTime: number | null = null;
    const CRAWL_TARGET = 98;
    const CRAWL_DURATION_MS = 90000; // 90s — matches max PSI wait for heavy sites like apple.com

    function crawlProgress(ts: number) {
      if (!crawlStartTime) crawlStartTime = ts;
      const elapsed = ts - crawlStartTime;
      // Ease-out cubic: fast start, decelerates near target
      const t = Math.min(elapsed / CRAWL_DURATION_MS, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setScanProgress((p) => {
        const crawlValue = Math.round(88 + eased * (CRAWL_TARGET - 88));
        // Only move forward, never back
        return Math.max(p, crawlValue);
      });
      if (t < 1) crawlRaf = requestAnimationFrame(crawlProgress);
    }

    // Start crawl after phases would naturally finish (~phases * avg duration)
    const phasesTotalMs = phases.reduce((s, p) => s + (p.durationMs ?? 800), 0);
    const crawlDelay = setTimeout(() => {
      crawlRaf = requestAnimationFrame(crawlProgress);
    }, phasesTotalMs);

    // Create abort controller so the cancel button can kill the in-flight request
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
        // User-initiated cancel — silently reset, no error message
        if (result.error === 'Scan cancelled.') return;
        // PSI unavailable — show a specific retryable message
        if (result.code === 'PSI_UNAVAILABLE') {
          setAuditError("Google's PageSpeed servers are busy right now. Your site is reachable — please try again in a moment for real Lighthouse scores. Your structural signals (SEO, security headers, robots.txt) were captured and will appear on retry.");
          return;
        }
        // Map error codes to human-friendly messages with context.
        // For TIMEOUT and NETWORK_ERROR, the audit-service already builds
        // specific actionable messages (offline-aware, server-restart-aware,
        // unusually-long-aware). Always prefer the service's own message
        // and only fall back to a generic string if it's missing.
        const msg = result.code === 'TIMEOUT' ?
        (result.error ?? 'This site is responding slowly — it may be temporarily down. Try again in a moment.') :
        result.code === 'NETWORK_ERROR' ?
        (result.error ?? 'Network error — please check your connection and try again.') :
        result.error ?? 'The audit could not be completed. Please try again.';
        setAuditError(msg);
        return;
      }

      // Snap to last phase label, then smoothly fill to 100%
      setActivePhaseIdx(totalPhases - 1);
      setScanProgress(100);

      // Hold at 100% briefly so the user sees the bar complete before navigating
      setTimeout(() => {
        scanningRef.current = false;
        setAuditState('complete');
        setShowCompleteTransition(true);
        saveAudit(result.data);
        // Show completion screen for 1.4s then navigate (slightly snappier)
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

  // ── Site-audit mode handler ────────────────────────────────────────────────
  // Posts to /api/site-audit, gets a jobId, navigates to /site-audit with
  // the jobId in state. The site-audit page polls for progress.
  async function handleRunSiteAudit() {
    if (auditState === 'scanning' || auditState === 'complete' || scanningRef.current) return;
    const raw = url.trim();
    if (!raw) {
      setAuditError('Enter a website URL to audit.');
      return;
    }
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
        {/* Robots directive intentionally omitted — RootLayout emits a
            host-aware robots tag (index,follow on prod, noindex on staging).
            Hardcoding `index,follow` here would override the layout's
            noindex on test.scanoraai.com and leak the staging build into
            Google's index. */}
        <link rel="canonical" href="https://scanoraai.com/" />

        {/* Open Graph */}
        <meta property="og:title" content="ScanoraAI — Fix Your Website in Seconds with AI" />
        <meta property="og:description" content="Free AI website audit. Paste any URL — get real Google Lighthouse scores, Core Web Vitals, AI-ranked fix list, and copy-paste code. Simple sites in ~30 seconds, complex sites up to 5 minutes. No signup, no credit card." />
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
        <meta name="twitter:description" content="Free AI website audit. Paste any URL — get real Google Lighthouse scores, Core Web Vitals, AI-ranked fix list, and copy-paste code. Free, no signup." />
        <meta name="twitter:image" content="https://scanoraai.com/og-image.png" />
        <meta name="twitter:image:alt" content="ScanoraAI audit dashboard" />

        {/* JSON-LD: HowTo — enables rich snippets for "how to audit a website" queries.
            Single canonical HowTo block. Previously had two competing HowTo schemas,
            which Search Console flags as ambiguous structured data. */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "HowTo",
          "name": "How to audit your website with ScanoraAI",
          "description": "Get a free AI-powered website audit using Google PageSpeed Insights and CrUX field data. Core Web Vitals and page experience can influence search performance — Lighthouse scores themselves are diagnostic, not direct ranking signals. Simple sites complete in ~30 seconds; complex or large sites may take up to 5 minutes.",
          "totalTime": "PT5M",
          "estimatedCost": { "@type": "MonetaryAmount", "currency": "USD", "value": "0" },
          "step": [
            {
              "@type": "HowToStep",
              "position": 1,
              "name": "Paste your URL",
              "text": "Enter your website URL in the audit input field. Scanora automatically adds https:// if missing.",
              "url": "https://scanoraai.com/#hero-input"
            },
            {
              "@type": "HowToStep",
              "position": 2,
              "name": "Engine runs the scan",
              "text": "Scanora fires 5 independent PageSpeed Insights audits per device and takes the median, runs a live HTTP probe for security headers and DOM signals, and pulls CrUX field data when available — measuring SEO, performance, Core Web Vitals, accessibility, and UX. Simple sites complete in ~30 seconds; large or complex sites may take up to 5 minutes."
            },
            {
              "@type": "HowToStep",
              "position": 3,
              "name": "Get your ranked fix list",
              "text": "Receive a prioritised list of every issue found, ranked deterministically by penalty × severity × confidence ÷ effort, with copy-paste code snippets for each fix. No signup required."
            }
          ]
        })}</script>

        {/* JSON-LD: WebApplication */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "description": "Free AI-powered website audit. Analyze SEO, performance, Core Web Vitals, and UX. Simple sites in ~30 seconds, complex sites up to 5 minutes. Get a prioritized fix list. Managed rebuild service available.",
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "browserRequirements": "Requires JavaScript",
          "offers": [
            { "@type": "Offer", "name": "Free Audit", "price": "0", "priceCurrency": "USD", "description": "Full Lighthouse audit with AI-ranked fix list. No signup required." },
            { "@type": "Offer", "name": "Managed AI Rebuild", "description": "Full AI-powered site rebuild service starting at $499 — one-time. Site Optimization delivered in 5 business days; Full Rebuild typically 10–15 business days depending on site complexity." }
          ],
          "author": { "@type": "Person", "name": "Imaan", "url": "https://scanoraai.com/about" },
          "publisher": { "@type": "Organization", "name": "ScanoraAI", "url": "https://scanoraai.com" },
          "featureList": [
            "Real Google Lighthouse scores (Performance · SEO · A11y · Best Practices)",
            "axe-core WCAG 2.1 AA accessibility audit",
            "Mozilla Observatory security headers grade",
            "SSL Labs TLS / certificate grade",
            "Google Safe Browsing malware & phishing screen",
            "W3C HTML standards validator",
            "Website Carbon sustainability score",
            "Tech stack detection (Wappalyzer — 3,000+ technologies)",
            "AI-explained per-issue fixes (Gemini 2.5 Flash + GPT-4o Mini fallback)",
            "Core Web Vitals (5-run median for stability)",
            "Copy-paste code fixes",
            "Shareable report link",
            "CDN detection and provider identification",
            "Cookie security flags audit (Secure, HttpOnly, SameSite)",
            "Broken internal link sampling (top 10 pages)",
            "Exposed sensitive file detection (.env, .git/config)",
            "Mixed content detection on HTTPS pages"
          ]
        })}</script>

        {/* JSON-LD: Organization */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com",
          "logo": "https://scanoraai.com/og-image.png",
          "description": "AI-powered website audit and managed rebuild platform. Find and fix SEO, performance, and UX issues in seconds.",
          "founder": { "@type": "Person", "name": "Imaan" },
          "foundingDate": "2025",
          "sameAs": []
        })}</script>

        {/* JSON-LD: FAQPage — enables rich snippets in Google Search */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "FAQPage",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Is this a real audit or just an estimate?",
              "acceptedAnswer": { "@type": "Answer", "text": "Completely real. ScanoraAI makes a live HTTP request to your website, measures actual response times, and runs a full Lighthouse check via Google PageSpeed Insights. Every score reflects your site as it exists right now." }
            },
            {
              "@type": "Question",
              "name": "How long does the audit take?",
              "acceptedAnswer": { "@type": "Answer", "text": "Most audits complete in 30 seconds to 5 minutes. Simple, lightweight sites are typically done in under a minute. Large, complex sites — like enterprise homepages or JavaScript-heavy SPAs — can take up to 5 minutes because we run 5 independent PageSpeed Insights audits per device, take the median, and pull CrUX field data from real Chrome users when Google has it. You'll see live progress the whole time." }
            },
            {
              "@type": "Question",
              "name": "Is the audit really free? Any hidden costs?",
              "acceptedAnswer": { "@type": "Answer", "text": "The audit is completely free — no account required, no credit card. You can run a full analysis and read your entire report at no cost. Managed rebuilds start at $499 one-time, with delivery in days." }
            },
            {
              "@type": "Question",
              "name": "Will fixing these issues actually improve my traffic?",
              "acceptedAnswer": { "@type": "Answer", "text": "Yes, in most cases. Core Web Vitals and mobile usability are confirmed Google ranking factors. Page speed and technical health can influence search performance — though Lighthouse scores themselves are diagnostic tools, not direct ranking signals. Fixing the underlying issues typically improves both rankings and user experience." }
            },
            {
              "@type": "Question",
              "name": "Do I need any coding knowledge?",
              "acceptedAnswer": { "@type": "Answer", "text": "None at all. Every issue is explained in plain English with clear fix instructions. If you choose the managed rebuild, our team handles everything — no code or developer needed on your end." }
            }
          ]
        })}</script>

        {/* JSON-LD: SiteLinksSearchBox — enables Google search box in SERP */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebSite",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "potentialAction": {
            "@type": "SearchAction",
            "target": {
              "@type": "EntryPoint",
              "urlTemplate": "https://scanoraai.com/?url={search_term_string}"
            },
            "query-input": "required name=search_term_string"
          }
        })}</script>

        {/* JSON-LD: BreadcrumbList for homepage */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          "itemListElement": [
            { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://scanoraai.com/" }
          ]
        })}</script>
      </Helmet>

      <Suspense fallback={null}>
        <DemoModal open={demoOpen} onClose={() => setDemoOpen(false)} />
      </Suspense>

      <main id="main-content" role="main" aria-label="ScanoraAI — Fix Your Website in Seconds with AI">

      {/* ── HERO ─────────────────────────────────────────────────────────── */}
      <section
          className="relative flex flex-col items-center justify-start overflow-x-hidden px-6 pt-12 pb-0"
          style={{ background: 'linear-gradient(180deg, #000002 0%, #010108 30%, #020512 65%, #050816 100%)' }}>
          
        {/* Deep space base — subtle radial vignette */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{ background: 'radial-gradient(ellipse 120% 80% at 50% 0%, rgba(6,8,28,0) 0%, rgba(0,0,4,0.75) 100%)' }} />

        {/* Neon cyan/magenta grid overlay — two layers for depth */}
        <div className="absolute inset-0 pointer-events-none cyber-grid-pulse" aria-hidden="true"
          style={{
            backgroundImage: `
              linear-gradient(rgba(0,229,255,0.065) 1px, transparent 1px),
              linear-gradient(90deg, rgba(0,229,255,0.065) 1px, transparent 1px)
            `,
            backgroundSize: '80px 80px'
          }} />
          
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true"
          style={{
            backgroundImage: `
              linear-gradient(rgba(192,132,252,0.035) 1px, transparent 1px),
              linear-gradient(90deg, rgba(192,132,252,0.035) 1px, transparent 1px)
            `,
            backgroundSize: '20px 20px'
          }} />
          

        {/* Floating particles — mobile only gets static dots, no animation */}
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

        {/* Dot grid — denser, brighter */}
        <div className="absolute inset-0 dot-grid opacity-35 pointer-events-none" />

        {/* Animated mesh background */}
        <div className="absolute inset-0 mesh-bg opacity-60 pointer-events-none" />

        {/* Cyan neon top glow — brighter, wider */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1800px] h-[6px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.7), rgba(99,102,241,1), rgba(192,132,252,1), rgba(255,0,240,0.7), rgba(0,229,255,0.7), transparent)', filter: 'blur(1px)', boxShadow: '0 0 40px rgba(99,102,241,0.6), 0 0 80px rgba(0,229,255,0.3)' }} />
        {/* Top glow bloom */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[320px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(99,102,241,0.14) 0%, rgba(0,229,255,0.05) 40%, transparent 70%)', filter: 'blur(20px)' }} />
        {/* Secondary cyan bloom */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[600px] h-[180px] pointer-events-none"
          style={{ background: 'radial-gradient(ellipse at 50% 0%, rgba(0,229,255,0.08) 0%, transparent 70%)', filter: 'blur(12px)' }} />
        {/* Magenta bottom accent */}
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-[900px] h-[3px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(192,132,252,0.35), rgba(255,0,255,0.25), rgba(192,132,252,0.35), transparent)', boxShadow: '0 0 12px rgba(192,132,252,0.18)' }} />
        {/* Left edge accent */}
        <div className="absolute top-0 left-0 w-[2px] h-full pointer-events-none"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(0,229,255,0.18), rgba(99,102,241,0.22), transparent)' }} />
        {/* Right edge accent */}
        <div className="absolute top-0 right-0 w-[2px] h-full pointer-events-none"
          style={{ background: 'linear-gradient(180deg, transparent, rgba(192,132,252,0.18), rgba(167,99,241,0.22), transparent)' }} />

        {/* Ambient orbs — animated on desktop, static on mobile to reduce TBT */}
        {isMobile ?
          <>
            <div className="absolute top-1/4 left-1/4 w-[500px] h-[500px] rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)', filter: 'blur(90px)', opacity: 0.16 }} />
            <div className="absolute bottom-1/3 right-1/4 w-96 h-96 rounded-full pointer-events-none"
            style={{ background: 'radial-gradient(circle, #00ffff 0%, transparent 70%)', filter: 'blur(100px)', opacity: 0.05 }} />
          </> :

          <>
            {/* Primary indigo orb */}
            <motion.div
              animate={{ scale: [1, 1.25, 1], opacity: [0.18, 0.28, 0.18] }}
              transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute top-1/4 left-1/4 w-[750px] h-[750px] rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #6366F1 0%, transparent 70%)', filter: 'blur(95px)' }} />
            
            {/* Cyan orb — right side */}
            <motion.div
              animate={{ scale: [1, 1.3, 1], opacity: [0.08, 0.14, 0.08] }}
              transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut', delay: 2.5 }}
              className="absolute bottom-1/3 right-1/4 w-[650px] h-[650px] rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #00e5ff 0%, transparent 70%)', filter: 'blur(105px)' }} />
            
            {/* Magenta accent — center-right */}
            <motion.div
              animate={{ scale: [1, 1.38, 1], opacity: [0.07, 0.13, 0.07] }}
              transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut', delay: 5 }}
              className="absolute top-1/2 right-1/3 w-96 h-96 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #ff00ff 0%, transparent 70%)', filter: 'blur(75px)' }} />
            
            {/* Purple accent — bottom-left */}
            <motion.div
              animate={{ scale: [1, 1.2, 1], opacity: [0.08, 0.15, 0.08] }}
              transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut', delay: 7 }}
              className="absolute bottom-1/4 left-1/3 w-72 h-72 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #a763f1 0%, transparent 70%)', filter: 'blur(65px)' }} />
            
            {/* Extra cyan accent — top-right */}
            <motion.div
              animate={{ scale: [1, 1.45, 1], opacity: [0.04, 0.09, 0.04] }}
              transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut', delay: 3 }}
              className="absolute top-1/6 right-1/6 w-64 h-64 rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, #00e5ff 0%, transparent 70%)', filter: 'blur(55px)' }} />
            
            {/* Scan line */}
            <div className="scan-line" style={{ opacity: 0.4 }} />
          </>
          }

        {/* On mobile: single fade-in wrapper instead of 5 staggered motion.divs */}
        {isMobile ?
          <div className="relative z-10 max-w-3xl mx-auto text-center" style={{ animation: 'fadeInUp 0.3s ease-out both' }}>

            {/* Top badge row */}
            <div className="flex items-center justify-center gap-3 mb-7 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono" style={{ color: '#00e5ff' }}>
                <span className="w-1.5 h-1.5 rounded-full animate-pulse"
                style={{ background: '#00e5ff', boxShadow: '0 0 8px rgba(0,229,255,0.9)' }} />
                Live engine
              </span>
              <span style={{ color: 'rgba(255,255,255,0.12)' }}>·</span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-semibold shine"
              style={{
                borderColor: 'rgba(16,185,129,0.3)',
                background: 'rgba(16,185,129,0.07)',
                color: '#6ee7b7',
                backdropFilter: 'blur(8px)'
              }}>
                <Shield size={10} />
                100% free · no card
              </span>
            </div>

            {/* Headline */}
            <h1 className="font-black leading-[0.92] mb-5"
            style={{ fontSize: 'clamp(2.8rem, 10vw, 4.4rem)', letterSpacing: '-0.05em' }}>
              <span style={{
                background: 'linear-gradient(160deg, #ffffff 0%, #e0e7ff 50%, #c7d2fe 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block', marginBottom: '0.04em'
              }}>Fix Your Website</span>{' '}
              <span className="headline-shimmer hero-headline-glow" style={{
                background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 50%, #c084fc 80%, #ff00ff 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block', marginBottom: '0.04em'
              }}>in Seconds</span>{' '}
              <span style={{
                background: 'linear-gradient(135deg, #818cf8 0%, #c084fc 60%, #e879f9 100%)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                display: 'block', fontSize: '0.72em', letterSpacing: '-0.04em'
              }}>with AI.</span>
            </h1>

            {/* Subheadline — clear, specific, explains the AI */}
            <p className="mb-3 max-w-sm mx-auto leading-relaxed text-base"
            style={{ color: 'rgba(148,163,184,0.88)' }}>
              Paste any URL. Get a{' '}
              <span style={{ color: '#e2e8f0', fontWeight: 700 }}>real Google Lighthouse audit + AI-ranked fix list</span>
              {' '}in ~30 seconds for simple sites, up to 5 minutes for complex sites. Free, no signup, no card — ever.
            </p>

            {/* Inline social proof — honest, specific, falsifiable */}
            <div className="flex items-center justify-center gap-2 mb-7 flex-wrap">
              <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
                style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.22)', color: 'rgba(199,210,254,0.8)' }}>
                <span style={{ color: '#818cf8' }}>Open methodology</span> · audit our engine yourself
              </div>
              <div className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full"
                style={{ background: 'rgba(0,229,255,0.07)', border: '1px solid rgba(0,229,255,0.18)', color: 'rgba(103,232,249,0.8)' }}>
                <span style={{ color: '#22d3ee' }}>30s–5 min</span> avg audit time
              </div>
              <Link to="/methodology"
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-opacity hover:opacity-80"
                style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.22)', color: 'rgba(110,231,183,0.85)' }}>
                <span style={{ color: '#10b981' }}>Open methodology</span> · see how it works
              </Link>
            </div>

            {/* URL Input */}
            <div id="hero-input" className="max-w-xl mx-auto mb-4">
              <div className="relative">
                <div className="absolute -inset-1.5 rounded-2xl pointer-events-none transition-opacity duration-500"
                style={{ background: 'linear-gradient(135deg, rgba(0,229,255,0.15), rgba(99,102,241,0.22))', filter: 'blur(20px)', opacity: inputFocused ? 0.7 : 0.2 }} />
                <div className="relative flex flex-col sm:flex-row gap-2 p-2.5 rounded-2xl shine"
                style={{
                  background: 'rgba(4,5,14,0.95)',
                  backdropFilter: 'blur(20px)',
                  WebkitBackdropFilter: 'blur(20px)',
                  border: `2px solid ${auditError ? 'rgba(239,68,68,0.5)' : inputFocused ? 'rgba(0,229,255,0.6)' : 'rgba(0,229,255,0.2)'}`,
                  boxShadow: inputFocused ?
                  '0 0 0 4px rgba(0,229,255,0.08), 0 12px 48px rgba(0,229,255,0.15), inset 0 1px 0 rgba(255,255,255,0.06)' :
                  '0 4px 24px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.03)',
                  transition: 'border-color 0.2s, box-shadow 0.2s'
                }}>
                  {/* Wrap input + submit in a form so Enter submits exactly
                      once, screen readers announce search semantics, and we
                      don't need a duplicate onKeyDown handler that would
                      double-fire the audit (Enter → handler + form submit).

                      a11y note (post-launch tracking): className="contents"
                      removes this <form> from the CSS box tree but is
                      supposed to leave it in the accessibility tree.
                      VoiceOver on iOS 15 and below has a documented bug
                      that strips the role from elements with display:contents.
                      Users on those devices may lose the search-form
                      landmark. Fix: replace `contents` with the parent's
                      flex layout applied directly on the form, with a
                      @supports(display:contents) progressive enhancement.
                      Tracked for the first post-launch a11y sweep. */}
                  <form
                    role="search"
                    aria-label="Audit URL"
                    action="/api/audit"
                    method="POST"
                    onSubmit={(e) => { e.preventDefault(); handleRunAudit(); }}
                    className="contents"
                  >
                  <div className="relative flex-1">
                    <Globe size={16} className="absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
                    style={{ color: inputFocused ? '#00e5ff' : '#64748b', filter: inputFocused ? 'drop-shadow(0 0 5px rgba(0,229,255,0.7))' : 'none', transition: 'color 0.2s, filter 0.2s' }} />
                    <input type="text" value={url}
                    id="hero-url-input"
                    name="url"
                    aria-label="Enter your website URL to audit"
                    onChange={(e) => {setUrl(e.target.value);if (auditError) setAuditError(null);}}
                    onFocus={() => setInputFocused(true)}
                    onBlur={(e) => {
                      setInputFocused(false);
                      // Auto-prefix https:// on blur if user typed a bare domain
                      const v = e.target.value.trim();
                      if (v && !/^https?:\/\//i.test(v) && !v.includes(' ')) {
                        setUrl(`https://${v}`);
                      }
                    }}
                    placeholder="yoursite.com" autoComplete="url" spellCheck={false}
                    className="w-full pl-11 pr-4 py-4 rounded-xl text-base font-medium text-foreground outline-none bg-transparent"
                    style={{ caretColor: '#00e5ff' }} />
                  </div>
                  <motion.button whileHover={{ scale: 1.03, boxShadow: '0 0 64px rgba(0,229,255,0.5), 0 0 32px rgba(99,102,241,0.4)' }} whileTap={{ scale: 0.97 }}
                  type="submit" disabled={auditState === 'scanning' || auditState === 'complete'}
                  className="relative overflow-hidden px-8 py-4 rounded-xl text-base font-black text-white flex items-center justify-center gap-2.5 whitespace-nowrap disabled:opacity-70 flex-shrink-0 btn-shimmer btn-glow-pulse btn-shimmer-sweep shine cta-glow-cyan"
                  style={{
                    background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 55%, #a763f1 100%)',
                    boxShadow: '0 0 28px rgba(0,180,216,0.45), 0 0 14px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.2)',
                    minWidth: 210,
                    letterSpacing: '-0.01em',
                  }}>
                    <span className="absolute inset-0 pointer-events-none"
                    style={{ background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.18) 50%, transparent 60%)', backgroundSize: '200% 100%' }} />
                    {auditState === 'scanning' ? <><Loader2 size={16} className="animate-spin" /> Scanning…</> : <><Zap size={16} fill="white" /> Analyze My Site Free →</>}
                  </motion.button>
                  </form>
                </div>
                {/* Site-audit mode toggle */}
                <div className="flex items-center gap-2 mt-2 pl-1">
                  <button
                    type="button"
                    onClick={() => setSiteAuditMode((v) => !v)}
                    className="flex items-center gap-2 text-[11px] transition-colors select-none"
                    style={{ color: siteAuditMode ? '#818cf8' : '#64748b' }}>
                    <div className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
                    style={{ background: siteAuditMode ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(99,102,241,0.3)' }}>
                      <div className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
                      style={{
                        left: siteAuditMode ? '14px' : '2px',
                        background: siteAuditMode ? '#818cf8' : '#475569',
                      }} />
                    </div>
                    <span>
                      {siteAuditMode
                        ? 'Site audit — up to 10 pages (slower, ~5–10 min)'
                        : 'Single-page audit (fast, ~30s–5 min)'}
                    </span>
                  </button>
                </div>
              </div>
              <AnimatePresence>
                {auditError &&
                <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-2.5 pl-1">
                    {auditError.includes("PageSpeed servers") ?
                  <div className="flex items-start gap-3 px-3 py-2.5 rounded-xl"
                  style={{ background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: 'rgba(99,102,241,0.15)' }}>
                          <Zap size={13} style={{ color: '#818cf8' }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold mb-0.5" style={{ color: '#c7d2fe' }}>Google PageSpeed is busy</p>
                          <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
                            Your site is reachable — Google's servers are just under load. Real Lighthouse scores require their API.
                          </p>
                          <button
                        onClick={() => {setAuditError(null);handleRunAudit();}}
                        className="mt-1.5 text-[11px] font-semibold flex items-center gap-1"
                        style={{ color: '#818cf8' }}>
                        
                            <ArrowRight size={10} /> Retry with Lighthouse now
                          </button>
                        </div>
                      </div> :

                  <div className="flex items-start gap-2">
                        <AlertCircle size={13} className="flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />
                        <div className="flex-1 min-w-0">
                          <p className="text-xs" style={{ color: '#f87171' }}>{auditError}</p>
                          {isRetryableError &&
                      <button onClick={() => { setAuditError(null); try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ } }} className="text-[10px] mt-0.5 underline underline-offset-2" style={{ color: 'rgba(129,140,248,0.7)' }}>Clear and try again</button>
                      }
                        </div>
                      </div>
                  }
                  </motion.div>
                }
              </AnimatePresence>

              {/* Example URL chips */}
              <div className="mt-3 flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-semibold" style={{ color: 'rgba(148,163,184,0.4)' }}>Try:</span>
                {[
                  { label: 'google.com', url: 'https://google.com' },
                  { label: 'nytimes.com', url: 'https://nytimes.com' },
                  { label: 'shopify.com', url: 'https://shopify.com' },
                  { label: 'github.com', url: 'https://github.com' },
                ].map(({ label, url: example }) => (
                  <button
                    key={example}
                    type="button"
                    onClick={() => { setUrl(example); setAuditError(null); }}
                    className="text-[10px] font-mono px-2.5 py-1 rounded-lg transition-all"
                    style={{
                      background: 'rgba(99,102,241,0.07)',
                      border: '1px solid rgba(99,102,241,0.2)',
                      color: 'rgba(165,180,252,0.7)',
                      transition: 'background 0.15s, border-color 0.15s, color 0.15s',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(99,102,241,0.14)';
                      e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
                      e.currentTarget.style.color = '#a5b4fc';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(99,102,241,0.07)';
                      e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)';
                      e.currentTarget.style.color = 'rgba(165,180,252,0.7)';
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Trust bar — glowing pill badges */}
              <div className="mt-4 flex items-center justify-center gap-2 flex-wrap">
                {[
                { icon: <CheckCircle2 size={11} />, text: '100% Free', color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.28)' },
                { icon: <Shield size={11} />, text: 'No Card', color: '#10b981', bg: 'rgba(16,185,129,0.06)', border: 'rgba(16,185,129,0.22)' },
                { icon: <Zap size={11} fill="currentColor" />, text: '23 Verified Sources', color: '#00e5ff', bg: 'rgba(0,229,255,0.07)', border: 'rgba(0,229,255,0.25)' },
                { icon: <TrendingUp size={11} />, text: 'Open Methodology', color: '#a5b4fc', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.25)' },
                { icon: <Clock size={11} />, text: '~45s avg audit', color: '#fcd34d', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.2)' }].
                map((item) =>
                <span key={item.text} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{ color: item.color, background: item.bg, border: `1px solid ${item.border}` }}>
                    {item.icon}
                    {item.text}
                  </span>
                )}
              </div>
            </div>

            {/* Scan-in-progress demo — only shown when idle */}
            {auditState === 'idle' && url.trim().length > 0 && (
              <div className="max-w-xl mx-auto w-full px-1">
                <ScanProgressDemo />
              </div>
            )}

            {/* Live engine status — compact strip */}
            {auditState === 'idle' && (
              <div className="flex justify-center">
                <Suspense fallback={null}>
                  <LiveEngineStatusWidget compact />
                </Suspense>
              </div>
            )}

            {/* Secondary CTA */}
            <div className="flex flex-col items-center gap-2">
              <div className="flex items-center gap-3 flex-wrap justify-center">
                <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={() => setDemoOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl border text-sm font-semibold transition-colors shine"
                style={{
                  borderColor: 'rgba(0,229,255,0.2)',
                  color: '#67e8f9',
                  background: 'rgba(0,229,255,0.04)',
                  transition: 'border-color 0.15s ease, background 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(0,229,255,0.4)';
                  e.currentTarget.style.background = 'rgba(0,229,255,0.08)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'rgba(0,229,255,0.2)';
                  e.currentTarget.style.background = 'rgba(0,229,255,0.04)';
                }}>
                  <Zap size={14} style={{ color: '#a763f1' }} />
                  See a Live Demo
                  <ArrowRight size={14} />
                </motion.button>
                <a
                  href="/audit-results?url=https://web.dev"
                  className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl text-sm font-semibold"
                  style={{
                    borderColor: 'rgba(99,102,241,0.22)',
                    border: '1px solid rgba(99,102,241,0.22)',
                    color: '#a5b4fc',
                    background: 'rgba(99,102,241,0.05)',
                    transition: 'border-color 0.15s ease, background 0.15s ease',
                    textDecoration: 'none',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(99,102,241,0.45)';
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(99,102,241,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(99,102,241,0.22)';
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(99,102,241,0.05)';
                  }}
                >
                  <Eye size={13} style={{ color: '#818cf8' }} />
                  See a real report
                </a>
              </div>
              <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.6)' }}>No account needed · Results in 30s to a few minutes · No card ever</span>
            </div>

            {/* Scroll nudge */}
            <div className="mt-8 flex flex-col items-center gap-3">
              <div className="flex flex-col items-center gap-1.5">
                <span className="text-xs" style={{ color: '#64748b', fontSize: '11px' }}>See how it works</span>
                <ArrowRight size={14} className="rotate-90" style={{ color: '#00e5ff', opacity: 0.5 }} />
              </div>

              {/* How it works — 3-step mini-flow */}
              <div className="flex items-center gap-0 mt-2 flex-wrap justify-center">
                {[
                  { step: '1', label: 'Paste URL', color: '#00e5ff' },
                  { step: '2', label: 'AI Scans', color: '#6366F1' },
                  { step: '3', label: 'Get Fix List', color: '#a763f1' },
                ].map((s, i) => (
                  <div key={s.step} className="flex items-center">
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold"
                      style={{ background: `${s.color}12`, border: `1px solid ${s.color}28`, color: s.color }}>
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-black"
                        style={{ background: s.color, color: '#000' }}>{s.step}</span>
                      {s.label}
                    </div>
                    {i < 2 && <ArrowRight size={10} className="mx-1" style={{ color: 'rgba(255,255,255,0.15)' }} />}
                  </div>
                ))}
              </div>
            </div>
          </div> : (

          /* ── DESKTOP HERO — A/B/C tested ── */
          abReady && heroVariant === 'B' ?
          <Suspense fallback={null}>
          <HeroVariantB
            url={url}
            setUrl={setUrl}
            auditState={auditState}
            auditError={auditError}
            setAuditError={setAuditError}
            inputFocused={inputFocused}
            setInputFocused={setInputFocused}
            isRetryableError={isRetryableError}
            handleRunAudit={handleRunAudit}
            setDemoOpen={setDemoOpen}
            siteAuditMode={siteAuditMode}
            setSiteAuditMode={setSiteAuditMode}
            onPrimaryClick={() => {trackAB('hero_b_primary_cta');handleRunAudit();}}
            onSecondaryClick={() => {trackAB('hero_b_secondary_cta');handleRunAudit();}} />
          </Suspense> :

          abReady && heroVariant === 'C' ?
          <Suspense fallback={null}>
          <HeroVariantC
            url={url}
            setUrl={setUrl}
            auditState={auditState}
            auditError={auditError}
            setAuditError={setAuditError}
            inputFocused={inputFocused}
            setInputFocused={setInputFocused}
            isRetryableError={isRetryableError}
            handleRunAudit={handleRunAudit}
            setDemoOpen={setDemoOpen}
            siteAuditMode={siteAuditMode}
            setSiteAuditMode={setSiteAuditMode}
            onPrimaryClick={() => {trackAB('hero_c_primary_cta');handleRunAudit();}} />
          </Suspense> : ( <>
          {/* Variant A — Fix Your Website in Seconds with AI */}
          <div className="relative z-10 w-full max-w-[1380px] mx-auto">

          {/* ── Top status bar ── */}
          {/* NOTE: initial opacity removed (production audit C-?) — content
              must be visible at SSR time even if JS hydration is slow.
              We keep a small y-offset entrance via animate-only for polish,
              but the SSR'd HTML always shows the content at opacity:1. */}
          <motion.div
              initial={false}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="flex items-center justify-center gap-3 mb-12 flex-wrap">
              
            {/* Live pulse */}
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-black tracking-widest uppercase"
              style={{ background: 'rgba(0,229,255,0.07)', border: '1px solid rgba(0,229,255,0.3)', color: '#00e5ff', boxShadow: '0 0 24px rgba(0,229,255,0.12)' }}>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75" style={{ background: '#00e5ff' }} />
                <span className="relative inline-flex rounded-full h-2 w-2" style={{ background: '#00e5ff', boxShadow: '0 0 12px #00e5ff, 0 0 24px rgba(0,229,255,0.4)' }} />
              </span>
              AI Engine Online
            </span>
            <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold"
              style={{ border: '1px solid rgba(0,229,255,0.22)', background: 'rgba(0,229,255,0.05)', color: '#67e8f9' }}>
              <Zap size={9} fill="currentColor" /> Lighthouse + 23 verified sources · 5-run median
            </span>
            <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold"
              style={{ border: '1px solid rgba(16,185,129,0.28)', background: 'rgba(16,185,129,0.06)', color: '#6ee7b7' }}>
              <Shield size={9} /> 100% Free · No Card · No Signup · Fast Results
            </span>
            <span style={{ color: 'rgba(255,255,255,0.08)' }}>│</span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold"
              style={{ border: '1px solid rgba(245,158,11,0.28)', background: 'rgba(245,158,11,0.06)', color: '#fbbf24' }}>
              <TrendingUp size={9} /> Open Methodology · Audit Our Engine Yourself
            </span>
          </motion.div>

          {/* ── Main two-column grid ── */}
          <div className="grid grid-cols-[1fr_0.88fr] gap-8 items-start pb-4">

            {/* ══════════════════════════════════════════════════════════════
                   LEFT COLUMN — headline, subheadline, giant input, trust bar
                ══════════════════════════════════════════════════════════════ */}
            <div className="flex flex-col pt-2">

              {/* ── Eyebrow ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.04, ease: 'easeOut' as const }}
                  className="flex items-center gap-2.5 mb-6">
                  
                <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[11px] font-bold tracking-wide"
                  style={{
                    background: 'rgba(99,102,241,0.1)',
                    border: '1px solid rgba(99,102,241,0.3)',
                    color: '#a5b4fc'
                  }}>
                  <span className="relative flex h-1.5 w-1.5">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-60" style={{ background: '#6366F1' }} />
                    <span className="relative inline-flex rounded-full h-1.5 w-1.5" style={{ background: '#6366F1' }} />
                  </span>
                  AI-Powered Audit · SEO · Perf · A11y · Security · TLS · Carbon
                </span>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-medium" style={{ color: 'rgba(148,163,184,0.5)' }}>
                  <Shield size={10} style={{ color: '#10b981' }} />
                  Free · No signup
                </span>
              </motion.div>

              {/* ── Headline ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                  className="mb-7">
                  
                <h1
                    className="font-black text-left"
                    style={{ fontSize: 'clamp(3.0rem, 4.8vw, 5.6rem)', letterSpacing: '-0.055em', lineHeight: 0.92 }}>
                    
                  {/* Line 1: "Fix Your Website" — crisp white */}
                  <span style={{
                      background: 'linear-gradient(160deg, #ffffff 0%, #e8ecff 100%)',
                      WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                      display: 'block', marginBottom: '0.06em'
                    }}>Fix Your Website</span>

                  {/* Line 2: "in Seconds with AI" — cyan→indigo→purple shimmer, same size */}
                  <span
                      className="headline-shimmer hero-headline-glow"
                      style={{
                        background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 45%, #a763f1 75%, #c084fc 100%)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
                        display: 'block'
                      }}>
                      in Seconds with AI</span>
                </h1>
              </motion.div>

              {/* ── Subheadline ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, delay: 0.2, ease: 'easeOut' as const }}
                  className="mb-8 text-left">
                  
                <p className="leading-relaxed"
                  style={{ fontSize: '1.12rem', color: 'rgba(148,163,184,0.82)', maxWidth: 500, lineHeight: 1.7 }}>
                  Paste any URL. Get a{' '}
                  <strong style={{ color: '#e2e8f0', fontWeight: 600 }}>real Google Lighthouse audit + AI-ranked fix list</strong>
                  {' '}in ~30 seconds for simple sites, up to 5 minutes for complex sites. Free, no signup, no card — ever.
                </p>
              </motion.div>

              {/* ══════════════════════════════════════════════════════════
                     GIANT URL INPUT — the hero's primary conversion element
                  ══════════════════════════════════════════════════════════ */}
              <motion.div
                  id="hero-input"
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' as const }}
                  className="mb-5">
                  
                {/* ── Outer breathing halo — pulses on idle, blazes on focus ── */}
                <div className="relative">
                  {/* Idle breathing pulse ring */}
                  {!inputFocused &&
                    <motion.div
                      className="absolute -inset-3 rounded-[28px] pointer-events-none"
                      animate={{ opacity: [0.15, 0.3, 0.15], scale: [1, 1.015, 1] }}
                      transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' as const }}
                      style={{
                        background: 'radial-gradient(ellipse at 50% 60%, rgba(0,229,255,0.1) 0%, rgba(99,102,241,0.12) 40%, transparent 70%)',
                        filter: 'blur(28px)'
                      }} />

                    }
                  {/* Focus blaze */}
                  {inputFocused &&
                    <motion.div
                      className="absolute -inset-6 rounded-[32px] pointer-events-none"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      style={{
                        background: 'radial-gradient(ellipse at 50% 60%, rgba(0,229,255,0.18) 0%, rgba(99,102,241,0.22) 35%, rgba(255,0,240,0.07) 60%, transparent 75%)',
                        filter: 'blur(44px)'
                      }} />

                    }

                  {/* Magenta corner accent */}
                  <div className="absolute -bottom-8 -right-8 w-56 h-56 pointer-events-none rounded-full"
                    style={{
                      background: inputFocused ?
                      'radial-gradient(circle, rgba(167,99,241,0.18) 0%, transparent 70%)' :
                      'radial-gradient(circle, rgba(167,99,241,0.06) 0%, transparent 70%)',
                      filter: 'blur(40px)',
                      transition: 'background 0.45s ease'
                    }} />

                  {/* Cyan corner accent */}
                  <div className="absolute -top-8 -left-8 w-48 h-48 pointer-events-none rounded-full"
                    style={{
                      background: inputFocused ?
                      'radial-gradient(circle, rgba(0,229,255,0.18) 0%, transparent 70%)' :
                      'radial-gradient(circle, rgba(0,229,255,0.06) 0%, transparent 70%)',
                      filter: 'blur(40px)',
                      transition: 'background 0.45s ease'
                    }} />

                  {/* Animated border sweep wrapper */}
                  <div className={`relative border-sweep-wrap rounded-[26px] ${inputFocused ? 'active' : ''}`}>

                    {/* Input body — taller, more spacious. Rendered as a <form>
                        so Enter submits, screen readers announce form semantics,
                        and the CTA button gets implicit type="submit". */}
                    <form
                      role="search"
                      aria-label="Audit URL"
                      action="/api/audit"
                      method="POST"
                      onSubmit={(e) => { e.preventDefault(); handleRunAudit(); }}
                      className="relative flex items-center gap-4 px-6 py-6 rounded-[24px]"
                      style={{
                        background: 'linear-gradient(135deg, rgba(8,10,28,0.99) 0%, rgba(2,3,12,0.99) 100%)',
                        boxShadow: inputFocused ?
                        '0 0 0 2px rgba(99,102,241,0.4), 0 24px 80px rgba(99,102,241,0.25), 0 8px 40px rgba(0,229,255,0.12), inset 0 1px 0 rgba(255,255,255,0.1)' :
                        '0 20px 100px rgba(0,0,0,0.95), 0 0 0 1px rgba(99,102,241,0.18), inset 0 1px 0 rgba(255,255,255,0.06)',
                        transition: 'box-shadow 0.4s ease'
                      }}>

                      {/* Globe icon — animated, glowing */}
                      <motion.div
                        className="flex-shrink-0 relative w-[72px] h-[72px] rounded-2xl flex items-center justify-center"
                        animate={inputFocused ? { scale: [1, 1.05, 1] } : { scale: 1 }}
                        transition={{ duration: 2.5, repeat: inputFocused ? Infinity : 0, ease: 'easeInOut' as const }}
                        style={{
                          background: inputFocused
                            ? 'linear-gradient(135deg, rgba(0,229,255,0.18), rgba(99,102,241,0.18))'
                            : 'rgba(255,255,255,0.04)',
                          border: `2px solid ${inputFocused ? 'rgba(99,102,241,0.7)' : 'rgba(255,255,255,0.1)'}`,
                          boxShadow: inputFocused
                            ? '0 0 24px rgba(99,102,241,0.45), inset 0 0 16px rgba(0,229,255,0.12)'
                            : '0 0 0 1px rgba(255,255,255,0.02)',
                          transition: 'background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease'
                        }}>
                        <Globe size={34}
                          style={{
                            color: inputFocused ? '#7dd3fc' : '#64748b',
                            filter: inputFocused ? 'drop-shadow(0 0 10px rgba(0,229,255,0.6))' : 'none',
                            transition: 'color 0.3s, filter 0.3s'
                          }} />
                        {/* Pulse ring on focus */}
                        {inputFocused && (
                          <motion.span
                            className="absolute inset-0 rounded-2xl pointer-events-none"
                            style={{ border: '2px solid rgba(0,229,255,0.45)' }}
                            animate={{ scale: [1, 1.18], opacity: [0.6, 0] }}
                            transition={{ duration: 1.6, repeat: Infinity, ease: 'easeOut' as const }} />
                        )}
                      </motion.div>

                      {/* Text input — larger font, more presence */}
                      <input
                          type="text"
                          id="hero-url-input-desktop"
                          name="url"
                          aria-label="Enter your website URL to audit"
                          value={url}
                          onChange={(e) => {setUrl(e.target.value);if (auditError) setAuditError(null);}}
                          onFocus={() => setInputFocused(true)}
                          onBlur={(e) => {
                            setInputFocused(false);
                            const v = e.target.value.trim();
                            if (v && !/^https?:\/\//i.test(v) && !v.includes(' ')) {
                              setUrl(`https://${v}`);
                            }
                          }}
                          // Enter is handled by the wrapping <form>'s onSubmit.
                          // No onKeyDown=Enter handler here — that would fire
                          // handleRunAudit() once for the keypress and a
                          // second time when the form submits, double-firing
                          // the audit API call.
                          placeholder="yoursite.com"
                          autoComplete="url"
                          spellCheck={false}
                          className="flex-1 py-2 text-[1.75rem] text-foreground outline-none bg-transparent font-semibold placeholder:text-slate-500"
                          style={{ caretColor: '#00e5ff', minWidth: 0, letterSpacing: '-0.035em' }} />


                      {/* CTA button — solid, premium */}
                      <motion.button
                          type="submit"
                          whileHover={{ scale: 1.04, boxShadow: '0 0 64px rgba(0,229,255,0.6), 0 0 32px rgba(167,99,241,0.5), 0 8px 40px rgba(0,0,0,0.5)' }}
                          whileTap={{ scale: 0.97 }}
                          disabled={auditState === 'scanning' || auditState === 'complete'}
                          className="relative overflow-hidden flex-shrink-0 flex items-center justify-center gap-3 px-10 py-7 rounded-2xl text-[1.1rem] font-black text-white whitespace-nowrap disabled:opacity-60 btn-shimmer-sweep cta-glow-cyan"
                          style={{
                            background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
                            boxShadow: '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(167,99,241,0.4), inset 0 2px 0 rgba(255,255,255,0.25)',
                            minWidth: 280,
                            letterSpacing: '-0.02em'
                          }}>

                        {/* Shimmer sweep overlay */}
                        <motion.span
                            className="absolute inset-0 pointer-events-none"
                            style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.18) 50%, transparent 70%)', backgroundSize: '200% 100%' }}
                            animate={{ backgroundPosition: ['200% 0%', '-200% 0%'] }}
                            transition={{ duration: 3.5, repeat: Infinity, ease: 'linear' as const, repeatDelay: 2 }} />

                        {auditState === 'scanning' ?
                          <><Loader2 size={24} className="animate-spin relative z-10" /><span className="relative z-10">Scanning…</span></> :

                          <><Zap size={24} fill="white" className="relative z-10" /><span className="relative z-10">Analyze My Site Free →</span></>
                          }
                      </motion.button>
                    </form>
                  </div>
                </div>

                {/* Inline error */}
                <AnimatePresence>
                  {auditError &&
                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3 pl-1">
                      {auditError.includes("PageSpeed servers") ?
                      <div className="flex items-start gap-3 px-4 py-3 rounded-xl"
                      style={{ background: 'rgba(99,102,241,0.07)', border: '1px solid rgba(99,102,241,0.18)' }}>
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                        style={{ background: 'rgba(99,102,241,0.14)' }}>
                            <Zap size={13} style={{ color: '#818cf8' }} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-semibold mb-0.5" style={{ color: '#c7d2fe' }}>Google PageSpeed is busy</p>
                            <p className="text-[11px] leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
                              Your site is reachable — Google's servers are just under load. Real Lighthouse scores require their API.
                            </p>
                            <button onClick={() => {setAuditError(null);handleRunAudit();}}
                          className="mt-1.5 text-[11px] font-semibold flex items-center gap-1" style={{ color: '#818cf8' }}>
                              <ArrowRight size={10} /> Retry with Lighthouse now
                            </button>
                          </div>
                        </div> :

                      <div className="flex items-start gap-2">
                          <AlertCircle size={13} className="flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs" style={{ color: '#f87171' }}>{auditError}</p>
                            {isRetryableError &&
                          <button onClick={() => { setAuditError(null); try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ } }} className="text-[10px] mt-0.5 underline underline-offset-2" style={{ color: 'rgba(129,140,248,0.7)' }}>
                                Clear and try again
                              </button>
                          }
                          </div>
                        </div>
                      }
                    </motion.div>
                    }
                </AnimatePresence>

                {/* Site-audit mode toggle — single-page (default) vs up to 10 pages */}
                <div className="mt-3 flex items-center gap-2 pl-1">
                  <button
                    type="button"
                    onClick={() => setSiteAuditMode((v) => !v)}
                    aria-pressed={siteAuditMode}
                    aria-label={siteAuditMode
                      ? 'Switch to single-page audit'
                      : 'Switch to site audit, up to 10 pages'}
                    className="flex items-center gap-2 text-[11px] transition-colors select-none"
                    style={{ color: siteAuditMode ? '#818cf8' : '#64748b' }}>
                    <div className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
                      style={{ background: siteAuditMode ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(99,102,241,0.3)' }}>
                      <div className="absolute top-0.5 w-3 h-3 rounded-full transition-all"
                        style={{
                          left: siteAuditMode ? '14px' : '2px',
                          background: siteAuditMode ? '#818cf8' : '#475569',
                        }} />
                    </div>
                    <span>
                      {siteAuditMode
                        ? 'Site audit — up to 10 pages (slower, ~5–10 min)'
                        : 'Single-page audit (fast, ~30s–5 min)'}
                    </span>
                  </button>
                </div>

                {/* ── Example URL chips ── */}
                <div className="mt-3 flex items-center gap-2 flex-wrap pl-1">
                  <span className="text-[10px] font-semibold" style={{ color: 'rgba(148,163,184,0.4)' }}>Try:</span>
                  {[
                    { label: 'google.com', url: 'https://google.com' },
                    { label: 'nytimes.com', url: 'https://nytimes.com' },
                    { label: 'shopify.com', url: 'https://shopify.com' },
                    { label: 'github.com', url: 'https://github.com' },
                  ].map(({ label, url: example }) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => { setUrl(example); setAuditError(null); }}
                      className="text-[10px] font-mono px-2.5 py-1 rounded-lg"
                      style={{
                        background: 'rgba(99,102,241,0.07)',
                        border: '1px solid rgba(99,102,241,0.2)',
                        color: 'rgba(165,180,252,0.7)',
                        transition: 'background 0.15s, border-color 0.15s, color 0.15s',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.background = 'rgba(99,102,241,0.14)';
                        e.currentTarget.style.borderColor = 'rgba(99,102,241,0.4)';
                        e.currentTarget.style.color = '#a5b4fc';
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.background = 'rgba(99,102,241,0.07)';
                        e.currentTarget.style.borderColor = 'rgba(99,102,241,0.2)';
                        e.currentTarget.style.color = 'rgba(165,180,252,0.7)';
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* ── Trust bar — exact copy ── */}
                <motion.div
                    initial={false}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.5, delay: 0.55 }}
                    className="mt-5 flex items-center gap-2.5 flex-wrap">
                    
                  {[
                    { icon: <CheckCircle2 size={13} />, text: '100% Free', color: '#10b981', bg: 'rgba(16,185,129,0.08)', border: 'rgba(16,185,129,0.28)' },
                    { icon: <Shield size={13} />, text: 'No Card Required', color: '#10b981', bg: 'rgba(16,185,129,0.06)', border: 'rgba(16,185,129,0.22)' },
                    { icon: <Zap size={13} fill="currentColor" />, text: '23 Verified Sources', color: '#67e8f9', bg: 'rgba(0,229,255,0.07)', border: 'rgba(0,229,255,0.25)' },
                    { icon: <TrendingUp size={13} />, text: 'Open Methodology', color: '#a5b4fc', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.25)' },
                    { icon: <Clock size={13} />, text: 'Fast results', color: '#fcd34d', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.25)' }].
                    map((item) =>
                    <motion.span
                      key={item.text}
                      whileHover={{ scale: 1.04, y: -1 }}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[11.5px] font-semibold cursor-default"
                      style={{
                        color: item.color,
                        background: item.bg,
                        border: `1px solid ${item.border}`,
                        transition: 'transform 0.15s ease'
                      }}>
                      
                      {item.icon}{item.text}
                    </motion.span>
                    )}
                </motion.div>
              </motion.div>

              {/* ── Scan-in-progress demo — desktop, shown when idle ── */}
              {auditState === 'idle' && (
                <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.6, ease: 'easeOut' as const }}
                  className="mb-4"
                >
                  <ScanProgressDemo />
                </motion.div>
              )}

              {/* ── Live engine status strip ── */}
              {auditState === 'idle' && (
                <motion.div
                  initial={false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.65 }}
                  className="mb-5"
                >
                  <Suspense fallback={null}>
                    <LiveEngineStatusWidget compact />
                  </Suspense>
                </motion.div>
              )}

              {/* ── Secondary CTA row ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.5, delay: 0.58 }}
                  className="flex items-center gap-4 mb-5">
                  
                <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setDemoOpen(true)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold"
                    style={{ border: '1px solid rgba(0,229,255,0.18)', color: '#67e8f9', background: 'rgba(0,229,255,0.04)', transition: 'border-color 0.15s, background 0.15s' }}
                    onMouseEnter={(e) => {e.currentTarget.style.borderColor = 'rgba(0,229,255,0.4)';e.currentTarget.style.background = 'rgba(0,229,255,0.08)';}}
                    onMouseLeave={(e) => {e.currentTarget.style.borderColor = 'rgba(0,229,255,0.18)';e.currentTarget.style.background = 'rgba(0,229,255,0.04)';}}>
                    
                  <Eye size={14} style={{ color: '#a763f1' }} />
                  See a Live Demo
                  <ArrowRight size={13} />
                </motion.button>
                <span className="text-[11px] font-medium flex items-center gap-1.5" style={{ color: 'rgba(148,163,184,0.65)' }}>
                  <Shield size={11} style={{ color: '#10b981' }} />
                  No account · No card · Managed rebuild available
                </span>
              </motion.div>

              {/* ── Live engine proof strip ── */}
              <motion.div
                initial={false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.62, ease: 'easeOut' as const }}
                className="mb-5 flex items-center gap-3 flex-wrap"
              >
                <a
                  href="/audit-results?url=https://scanoraai.com"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold"
                  style={{
                    background: 'rgba(16,185,129,0.07)',
                    border: '1px solid rgba(16,185,129,0.28)',
                    color: '#6ee7b7',
                    textDecoration: 'none',
                    transition: 'background 0.15s, border-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(16,185,129,0.13)';
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(16,185,129,0.5)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(16,185,129,0.07)';
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(16,185,129,0.28)';
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse flex-shrink-0" />
                  See our own audit — scanoraai.com
                  <ArrowRight size={11} />
                </a>
                <a
                  href="/transparency"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold"
                  style={{
                    background: 'rgba(99,102,241,0.06)',
                    border: '1px solid rgba(99,102,241,0.22)',
                    color: '#a5b4fc',
                    textDecoration: 'none',
                    transition: 'background 0.15s, border-color 0.15s',
                  }}
                  onMouseEnter={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(99,102,241,0.12)';
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(99,102,241,0.4)';
                  }}
                  onMouseLeave={(e) => {
                    (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(99,102,241,0.06)';
                    (e.currentTarget as HTMLAnchorElement).style.borderColor = 'rgba(99,102,241,0.22)';
                  }}
                >
                  <Zap size={11} style={{ color: '#818cf8' }} />
                  Live engine status
                  <ArrowRight size={11} />
                </a>
              </motion.div>



            </div>

            {/* ══════════════════════════════════════════════════════════════
                   RIGHT COLUMN — enlarged Before/After morph + floating badges
                ══════════════════════════════════════════════════════════════ */}
            <motion.div
                initial={false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 1.1, delay: 0.25, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                className="relative flex flex-col gap-3"
                style={{ marginTop: '-4px' }}>
                
              {/* Ambient glow behind the panel */}
              <div className="absolute inset-0 pointer-events-none -z-10"
                style={{
                  background: 'radial-gradient(ellipse at 30% 30%, rgba(99,102,241,0.12) 0%, transparent 55%), radial-gradient(ellipse at 70% 70%, rgba(167,99,241,0.08) 0%, transparent 55%)',
                  filter: 'blur(50px)',
                  transform: 'scale(1.4)'
                }} />

              {/* ── Metric badges row — ABOVE the browser frame ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.8, duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                  className="grid grid-cols-3 gap-2 pointer-events-none">
                  
                {/* SEO Score */}
                <motion.div
                    style={{ animation: 'badgeDrift 7s ease-in-out infinite' }}>
                    
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: 'rgba(4,6,18,0.96)', border: '1px solid rgba(16,185,129,0.35)', backdropFilter: 'blur(20px)', boxShadow: '0 0 20px rgba(16,185,129,0.1), 0 6px 24px rgba(0,0,0,0.6)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.25)' }}>
                      <TrendingUp size={13} style={{ color: '#10b981' }} />
                    </div>
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'rgba(16,185,129,0.6)' }}>SEO Score <span style={{ color: 'rgba(251,191,36,0.7)', fontWeight: 700 }}>· Simulated</span></div>
                      <div className="text-sm font-black tabular-nums" style={{ color: '#fff', letterSpacing: '-0.04em' }}>31 → <span style={{ color: '#10b981' }}>98</span></div>
                    </div>
                  </div>
                </motion.div>

                {/* Load Time */}
                <motion.div
                    style={{ animation: 'badgeDrift 9s 1.5s ease-in-out infinite' }}>
                    
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: 'rgba(4,6,18,0.96)', border: '1px solid rgba(0,229,255,0.3)', backdropFilter: 'blur(20px)', boxShadow: '0 0 18px rgba(0,229,255,0.1), 0 6px 24px rgba(0,0,0,0.6)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(0,229,255,0.1)', border: '1px solid rgba(0,229,255,0.22)' }}>
                      <Zap size={13} style={{ color: '#00e5ff' }} />
                    </div>
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'rgba(0,229,255,0.6)' }}>Load Time <span style={{ color: 'rgba(251,191,36,0.7)', fontWeight: 700 }}>· Simulated</span></div>
                      <div className="text-sm font-black tabular-nums" style={{ color: '#fff', letterSpacing: '-0.04em' }}>6.2s → <span style={{ color: '#00e5ff' }}>0.9s</span></div>
                    </div>
                  </div>
                </motion.div>

                {/* Accessibility */}
                <motion.div
                    style={{ animation: 'badgeDrift 11s 4s ease-in-out infinite' }}>
                    
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: 'rgba(4,6,18,0.96)', border: '1px solid rgba(251,191,36,0.28)', backdropFilter: 'blur(20px)', boxShadow: '0 0 16px rgba(251,191,36,0.08), 0 6px 24px rgba(0,0,0,0.6)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.22)' }}>
                      <Shield size={13} style={{ color: '#fbbf24' }} />
                    </div>
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'rgba(251,191,36,0.6)' }}>Accessibility <span style={{ color: 'rgba(251,191,36,0.7)', fontWeight: 700 }}>· Simulated</span></div>
                      <div className="text-sm font-black tabular-nums" style={{ color: '#fff', letterSpacing: '-0.04em' }}>42 → <span style={{ color: '#fbbf24' }}>100</span></div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              {/* ── Panel label ── */}
              <div className="flex items-center justify-between px-1">
                <span className="flex items-center gap-2 text-[11px] font-black tracking-widest uppercase"
                  style={{ color: 'rgba(0,229,255,0.6)', letterSpacing: '0.14em' }}>
                  <motion.span
                      className="w-2 h-2 rounded-full"
                      style={{ background: '#00e5ff', boxShadow: '0 0 10px rgba(0,229,255,1)' }}
                      animate={{ opacity: [1, 0.3, 1], scale: [1, 1.5, 1] }}
                      transition={{ duration: 1.8, repeat: Infinity }} />
                    
                  Simulated example — paste your URL for real scores
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-mono px-3 py-1 rounded-full"
                  style={{ color: 'rgba(251,191,36,0.7)', background: 'rgba(251,191,36,0.06)', border: '1px solid rgba(251,191,36,0.2)' }}>
                  ⚠ Not your site
                </span>
              </div>

              {/* ── Before/After morph — ENLARGED ── */}
              <AuditPreviewPanel />

              {/* ── Feature / Add-on highlights ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.85, duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                  className="flex items-center justify-center gap-2 mt-4 flex-wrap z-10">
                {[
                  { icon: <Zap size={12} />, label: 'Headless CMS Integration' },
                  { icon: <Shield size={12} />, label: 'Enterprise Security' },
                  { icon: <Globe size={12} />, label: 'Global Edge CDN' },
                  { icon: <TrendingUp size={12} />, label: 'Advanced Analytics' },
                ].map((feature) => (
                  <a
                    key={feature.label}
                    href="https://dev.scanoraai.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold transition-all"
                    style={{
                      background: 'rgba(99,102,241,0.05)',
                      border: '1px solid rgba(99,102,241,0.15)',
                      color: '#a5b4fc',
                      textDecoration: 'none'
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = 'rgba(99,102,241,0.1)';
                      e.currentTarget.style.borderColor = 'rgba(99,102,241,0.3)';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'rgba(99,102,241,0.05)';
                      e.currentTarget.style.borderColor = 'rgba(99,102,241,0.15)';
                    }}
                  >
                    {feature.icon}
                    {feature.label}
                  </a>
                ))}
              </motion.div>

              {/* ── Metric badges row — BELOW the browser frame ── */}
              <motion.div
                  initial={false}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.2, duration: 0.6, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                  className="grid grid-cols-2 gap-2 pointer-events-none">
                  
                {/* Perf Score */}
                <motion.div
                    style={{ animation: 'badgeDrift 8s 3s ease-in-out infinite' }}>
                    
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: 'rgba(4,6,18,0.96)', border: '1px solid rgba(167,99,241,0.32)', backdropFilter: 'blur(20px)', boxShadow: '0 0 18px rgba(167,99,241,0.1), 0 6px 24px rgba(0,0,0,0.6)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(167,99,241,0.1)', border: '1px solid rgba(167,99,241,0.25)' }}>
                      <Rocket size={13} style={{ color: '#a763f1' }} />
                    </div>
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'rgba(167,99,241,0.6)' }}>Perf Score <span style={{ color: 'rgba(251,191,36,0.7)', fontWeight: 700 }}>· Simulated</span></div>
                      <div className="text-sm font-black tabular-nums" style={{ color: '#fff', letterSpacing: '-0.04em' }}>24 → <span style={{ color: '#c084fc' }}>97</span></div>
                    </div>
                  </div>
                </motion.div>

                {/* Traffic Lift */}
                <motion.div
                    style={{ animation: 'badgeDrift 10s 2s ease-in-out infinite' }}>
                    
                  <div className="flex items-center gap-2 px-3 py-2.5 rounded-xl"
                    style={{ background: 'rgba(4,6,18,0.96)', border: '1px solid rgba(52,211,153,0.3)', backdropFilter: 'blur(20px)', boxShadow: '0 0 16px rgba(52,211,153,0.1), 0 6px 24px rgba(0,0,0,0.6)' }}>
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'rgba(52,211,153,0.1)', border: '1px solid rgba(52,211,153,0.22)' }}>
                      <CheckCircle size={13} style={{ color: '#34d399' }} />
                    </div>
                    <div>
                      <div className="text-[8px] font-bold uppercase tracking-widest mb-0.5" style={{ color: 'rgba(52,211,153,0.6)' }}>Your Site</div>
                      <div className="text-sm font-black tabular-nums" style={{ color: '#fff', letterSpacing: '-0.04em' }}>Real <span style={{ color: '#34d399' }}>Lighthouse</span> data</div>
                    </div>
                  </div>
                </motion.div>
              </motion.div>

              {/* ── Below-panel CTA strip — moved to below-hero two-col row ── */}
            </motion.div>

          </div>{/* end grid */}

          {/* ── Scroll nudge removed ── */}

        </div>

        {/* ── Full-width sources + TrustStatsBar — below hero grid ── */}
        <div className="w-full pb-12 px-6 max-w-[1380px] mx-auto" style={{ position: 'relative', zIndex: 1 }}>
          {/* ── Compact "Powered by" strip + TrustStatsBar — side by side ── */}
          <motion.div
            initial={false}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.65, ease: 'easeOut' as const }}
            className="mb-8"
          >
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] mb-2.5" style={{ color: 'rgba(148,163,184,0.35)' }}>
              23 verified sources — cross-checked every scan
            </p>
            
            <div className="flex flex-col gap-4 w-full">
              {/* BADGES ROW: full width, wraps naturally */}
              <div className="flex items-center gap-2 flex-wrap w-full">
              {[
                { label: 'Google Lighthouse', color: '#4285F4', border: 'rgba(66,133,244,0.22)', bg: 'rgba(66,133,244,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2L8 8h8L12 2z" fill="#F4B400"/><path d="M8 8H4l4 6h8l4-6H8z" fill="#4285F4"/><path d="M8 14l-2 8h12l-2-8H8z" fill="#0F9D58"/></svg> },
                { label: 'PageSpeed + CrUX', color: '#34A853', border: 'rgba(52,168,83,0.22)', bg: 'rgba(52,168,83,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="#4285F4" strokeWidth="1.5" fill="none"/><path d="M12 6v6l4 2" stroke="#34A853" strokeWidth="2" strokeLinecap="round"/><circle cx="12" cy="12" r="2" fill="#EA4335"/></svg> },
                { label: 'axe-core (WCAG 2.1 AA, static DOM)', color: '#ec4899', border: 'rgba(236,72,153,0.22)', bg: 'rgba(236,72,153,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="6" r="2" fill="#ec4899"/><path d="M5 10h14M12 10v6m-3 4l3-4 3 4" stroke="#ec4899" strokeWidth="2" strokeLinecap="round" fill="none"/></svg> },
                { label: 'Mozilla Observatory', color: '#f59e0b', border: 'rgba(245,158,11,0.22)', bg: 'rgba(245,158,11,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2L4 6v6c0 4.5 3.4 8.7 8 10 4.6-1.3 8-5.5 8-10V6l-8-4z" stroke="#f59e0b" strokeWidth="1.6" fill="none"/><path d="M9 12l2 2 4-4" stroke="#f59e0b" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg> },
                { label: 'SSL Labs', color: '#10b981', border: 'rgba(16,185,129,0.22)', bg: 'rgba(16,185,129,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="5" y="11" width="14" height="9" rx="1.5" stroke="#10b981" strokeWidth="1.6" fill="none"/><path d="M8 11V7a4 4 0 0 1 8 0v4" stroke="#10b981" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Safe Browsing', color: '#6366F1', border: 'rgba(99,102,241,0.22)', bg: 'rgba(99,102,241,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 4v5c0 4.5-3.4 8.5-8 10-4.6-1.5-8-5.5-8-10V7l8-4z" stroke="#6366F1" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'W3C Validator', color: '#005A9C', border: 'rgba(0,90,156,0.22)', bg: 'rgba(0,90,156,0.06)',
                  icon: <svg width="20" height="14" viewBox="0 0 56 32" fill="none"><text x="0" y="24" fontFamily="Georgia,serif" fontWeight="700" fontSize="26" fill="#005A9C">W3C</text></svg> },
                { label: 'Website Carbon', color: '#22c55e', border: 'rgba(34,197,94,0.22)', bg: 'rgba(34,197,94,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 3c-4 4-7 7-7 11a7 7 0 0 0 14 0c0-4-3-7-7-11z" stroke="#22c55e" strokeWidth="1.6" fill="none"/><path d="M12 9v8" stroke="#22c55e" strokeWidth="1.6" strokeLinecap="round"/></svg> },
                { label: 'Wappalyzer (tech stack)', color: '#fbbf24', border: 'rgba(251,191,36,0.22)', bg: 'rgba(251,191,36,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="3" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none"/><rect x="14" y="3" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none"/><rect x="3" y="14" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none"/><rect x="14" y="14" width="7" height="7" rx="1" stroke="#fbbf24" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'DNS Health (DoH)', color: '#60a5fa', border: 'rgba(96,165,250,0.22)', bg: 'rgba(96,165,250,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="5" width="18" height="5" rx="1" stroke="#60a5fa" strokeWidth="1.6" fill="none"/><rect x="3" y="14" width="18" height="5" rx="1" stroke="#60a5fa" strokeWidth="1.6" fill="none"/><circle cx="7" cy="7.5" r="0.8" fill="#60a5fa"/><circle cx="7" cy="16.5" r="0.8" fill="#60a5fa"/></svg> },
                { label: 'Wayback Machine', color: '#fb923c', border: 'rgba(251,146,60,0.22)', bg: 'rgba(251,146,60,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#fb923c" strokeWidth="1.6" fill="none"/><path d="M12 6v6l4 2" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg> },
                { label: 'Schema.org Validator', color: '#c084fc', border: 'rgba(192,132,252,0.22)', bg: 'rgba(192,132,252,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 7l8-4 8 4-8 4-8-4z" stroke="#c084fc" strokeWidth="1.6" fill="none"/><path d="M4 12l8 4 8-4M4 17l8 4 8-4" stroke="#c084fc" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Robots + Sitemap', color: '#34d399', border: 'rgba(52,211,153,0.22)', bg: 'rgba(52,211,153,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 6l9-3 9 3v3l-9 3-9-3V6z" stroke="#34d399" strokeWidth="1.6" fill="none"/><path d="M3 12l9 3 9-3M3 18l9 3 9-3" stroke="#34d399" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Image Audit', color: '#f472b6', border: 'rgba(244,114,182,0.22)', bg: 'rgba(244,114,182,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><rect x="3" y="4" width="18" height="16" rx="2" stroke="#f472b6" strokeWidth="1.6" fill="none"/><circle cx="9" cy="10" r="1.6" fill="#f472b6"/><path d="M3 17l5-5 4 4 3-3 6 6" stroke="#f472b6" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Link Graph', color: '#a3e635', border: 'rgba(163,230,53,0.22)', bg: 'rgba(163,230,53,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="6" cy="6" r="2.4" stroke="#a3e635" strokeWidth="1.6" fill="none"/><circle cx="18" cy="6" r="2.4" stroke="#a3e635" strokeWidth="1.6" fill="none"/><circle cx="12" cy="18" r="2.4" stroke="#a3e635" strokeWidth="1.6" fill="none"/><path d="M8 7l3 9M16 7l-3 9M8 6h8" stroke="#a3e635" strokeWidth="1.4"/></svg> },
                { label: 'Content-SEO', color: '#67e8f9', border: 'rgba(103,232,249,0.22)', bg: 'rgba(103,232,249,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M5 4h14v16H5z" stroke="#67e8f9" strokeWidth="1.6" fill="none"/><path d="M8 9h8M8 13h8M8 17h5" stroke="#67e8f9" strokeWidth="1.6" strokeLinecap="round"/></svg> },
                { label: 'JS-Shell Detection', color: '#94a3b8', border: 'rgba(148,163,184,0.22)', bg: 'rgba(148,163,184,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M4 17l6-6-6-6M12 19h8" stroke="#94a3b8" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg> },
                { label: 'Rendered Meta', color: '#a78bfa', border: 'rgba(167,139,250,0.22)', bg: 'rgba(167,139,250,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" stroke="#a78bfa" strokeWidth="1.6" fill="none"/><path d="M14 2v6h6M9 13h6M9 17h4" stroke="#a78bfa" strokeWidth="1.6" strokeLinecap="round"/></svg> },
                { label: 'TLS Cert Chain', color: '#2dd4bf', border: 'rgba(45,212,191,0.22)', bg: 'rgba(45,212,191,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 2l3 3-3 3-3-3 3-3zM12 8v4M8 14l-2 2 2 2M16 14l2 2-2 2M12 12l-4 2M12 12l4 2" stroke="#2dd4bf" strokeWidth="1.6" strokeLinecap="round" fill="none"/></svg> },
                { label: 'CDN Detection', color: '#38bdf8', border: 'rgba(56,189,248,0.22)', bg: 'rgba(56,189,248,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M3 15a4 4 0 0 1 4-4h.5A5.5 5.5 0 0 1 19 10a4 4 0 0 1 2 7H5a4 4 0 0 1-2-2z" stroke="#38bdf8" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Cookie Security', color: '#fb923c', border: 'rgba(251,146,60,0.22)', bg: 'rgba(251,146,60,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="#fb923c" strokeWidth="1.6" fill="none"/><circle cx="9" cy="10" r="1" fill="#fb923c"/><circle cx="14" cy="14" r="1" fill="#fb923c"/><circle cx="10" cy="15" r="1" fill="#fb923c"/></svg> },
                { label: 'Broken Link Check', color: '#f87171', border: 'rgba(248,113,113,0.22)', bg: 'rgba(248,113,113,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" stroke="#f87171" strokeWidth="1.6" strokeLinecap="round" fill="none"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" stroke="#f87171" strokeWidth="1.6" strokeLinecap="round" fill="none"/><line x1="4" y1="4" x2="20" y2="20" stroke="#f87171" strokeWidth="1.6" strokeLinecap="round"/></svg> },
                { label: 'Exposed File Probe', color: '#fbbf24', border: 'rgba(251,191,36,0.22)', bg: 'rgba(251,191,36,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 9v4M12 17h.01" stroke="#fbbf24" strokeWidth="1.6" strokeLinecap="round"/><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" stroke="#fbbf24" strokeWidth="1.6" fill="none"/></svg> },
                { label: 'Mixed Content', color: '#e879f9', border: 'rgba(232,121,249,0.22)', bg: 'rgba(232,121,249,0.06)',
                  icon: <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 3l8 4v5c0 4.5-3.4 8.5-8 10-4.6-1.5-8-5.5-8-10V7l8-4z" stroke="#e879f9" strokeWidth="1.6" fill="none"/><path d="M9 12l2 2 4-4" stroke="#e879f9" strokeWidth="1.6" strokeLinecap="round" fill="none"/><line x1="3" y1="3" x2="21" y2="21" stroke="#e879f9" strokeWidth="1.6" strokeLinecap="round"/></svg> },
              ].map((src) => (
                <div key={src.label}
                  className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold"
                  style={{ background: src.bg, border: `1px solid ${src.border}`, color: src.color }}>
                  {src.icon}
                  {src.label}
                </div>
              ))}
              </div>

              {/* STATS ROW: full width */}
              <div className="w-full">
                <TrustStatsBar />
              </div>
            </div>
          </motion.div>
        </div>
      </>
    ))


          }

        {/* ── Premium Audit Scanning Overlay — fixed fullscreen takeover ── */}
        <AnimatePresence>
          {(auditState === 'scanning' || auditState === 'complete') &&
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="fixed inset-0 overflow-y-auto px-4 py-8 flex items-start justify-center"
              style={{
                background: 'rgba(4,5,14,0.98)',
                backdropFilter: 'blur(4px)',
                WebkitBackdropFilter: 'blur(4px)',
                zIndex: 9999
              }}>
              
              {/* Ambient glow — single soft orb */}
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full pointer-events-none"
              style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.06) 0%, transparent 70%)', filter: 'blur(80px)' }} />

              <div className="w-full relative" style={{ maxWidth: 540 }}>
                <AnimatePresence mode="wait">
                  {auditState === 'scanning' &&
                  <AuditScanOverlay
                    url={url}
                    progress={scanProgress}
                    elapsedSec={scanElapsedSec}
                    onEmailCapture={(email) => {
                      // Best-effort lead capture — fire and forget
                      try {
                        const payload: { email: string; url: string; jobId?: string } = { email, url };
                        const stored = sessionStorage.getItem('scanora.activeAudit');
                        if (stored) {
                          try {
                            const parsed = JSON.parse(stored) as { jobId?: string };
                            if (parsed.jobId) payload.jobId = parsed.jobId;
                          } catch { /* ignore */ }
                        }
                        fetch('/api/notify-when-done', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify(payload),
                        }).catch(() => { /* ignore */ });
                      } catch { /* ignore */ }
                    }}
                    onCancel={() => {
                      auditAbortRef.current?.abort();
                      auditAbortRef.current = null;
                      scanningRef.current = false;
                      setAuditState('idle');
                      setScanProgress(0);
                      setScanPhases([]);
                      setActivePhaseIdx(0);
                      setScanElapsedSec(0);
                    }} />

                  }
                </AnimatePresence>

                <AnimatePresence>
                  {auditState === 'complete' && showCompleteTransition &&
                  <AuditCompleteScreen url={url} />
                  }
                </AnimatePresence>
              </div>
            </motion.div>
            }
        </AnimatePresence>
      </section>

      {/* ── RECENT AUDITS (logged-in users only) ─────────────────────────── */}
      <Suspense fallback={null}>
        <RecentAuditsWidget onReaudit={(u) => { setUrl(u); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </Suspense>

      {/* ── LIVE PROOF — real public audit links ─────────────────────────── */}
      <Suspense fallback={<div style={{ height: 240, background: '#04060f' }} />}>
        <LiveProofSection onAuditClick={() => scrollTo('hero-input')} />
      </Suspense>

      {/* ── TRUST LOGOS (powered by / compliant with) ───────────────────── */}
      <Suspense fallback={<div style={{ height: 120, background: '#050818' }} />}>
        <TrustLogosStrip />
      </Suspense>

      {/* ── HOW IT WORKS (4-step) ────────────────────────────────────────── */}
      <Suspense fallback={<div style={{ height: 540, background: '#03040e' }} />}>
        <HowItWorksSection />
      </Suspense>

      {/* ── SAMPLE REPORT LINK ───────────────────────────────────────────── */}
      <Suspense fallback={<div style={{ height: 120, background: '#03040e' }} />}>
        <SampleReportTeaser />
      </Suspense>

      {/* ── AI FEATURES ──────────────────────────────────────────────────── */}
      {/* id="features-section" lives on the inner <section> in AiFeaturesSection.tsx
          (single source of truth — duplicate id was a HTML-spec violation flagged by audit). */}
      <Suspense fallback={<div style={{ height: 400, background: '#050710' }} />}>
        <AiFeaturesSection />
      </Suspense>

      {/* ── DEMO SECTION — before/after AI fix visuals ───────────────────── */}
      <Suspense fallback={<div style={{ height: 400, background: '#060818' }} />}>
        <DemoSection />
      </Suspense>

      {/* ── PRICING SNAPSHOT — surfaces clarity early ────────────────────── */}
      <Suspense fallback={<div style={{ height: 600, background: '#060818' }} />}>
        <PricingSnapshotSection onAuditClick={() => scrollTo('hero-input')} />
      </Suspense>

      {/* ── INSTANT AI FIXES YOU CAN APPLY TODAY ─────────────────────────── */}
      <Suspense fallback={<div style={{ height: 600, background: '#060818' }} />}>
        <InstantFixesSection onScrollToHero={() => scrollTo('hero-input')} />
      </Suspense>

      {/* ── BEFORE / AFTER ────────────────────────────────────────────────── */}
      <Suspense fallback={<div style={{ height: 600, background: '#020308' }} />}>
        <BeforeAfterSection />
      </Suspense>

      {/* ── CASE STUDY — self-audit before/after ─────────────────────────── */}
      <Suspense fallback={<div style={{ height: 480, background: '#03040e' }} />}>
        <CaseStudySection />
      </Suspense>

      {/* ── BUILD & MANAGE CTA ────────────────────────────────────────────── */}
      <section
        id="dev-services"
        aria-label="ScanoraAI website build and management services"
        style={{ background: 'linear-gradient(180deg, #03040e 0%, #050818 100%)', padding: '80px 0' }}
      >
        <div style={{ maxWidth: 1100, margin: '0 auto', padding: '0 24px' }}>
          {/* Section eyebrow */}
          <div style={{ textAlign: 'center', marginBottom: 48 }}>
            <span
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                padding: '6px 16px', borderRadius: 999,
                background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)',
                color: '#a5b4fc', fontSize: 11, fontWeight: 700, letterSpacing: '0.08em',
                textTransform: 'uppercase', marginBottom: 20,
              }}
            >
              <Zap size={11} fill="currentColor" />
              Beyond the Audit
            </span>
            <h2
              style={{
                fontSize: 'clamp(1.75rem, 4vw, 2.75rem)', fontWeight: 900,
                letterSpacing: '-0.04em', lineHeight: 1.1, color: '#f1f5f9',
                margin: '0 0 12px',
              }}
            >
              Ready to take action?{' '}
              <span
                style={{
                  background: 'linear-gradient(135deg, #00e5ff 0%, #6366F1 55%, #a763f1 100%)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                }}
              >
                We build it for you.
              </span>
            </h2>
            <p style={{ color: '#64748b', fontSize: '1rem', maxWidth: 500, margin: '0 auto' }}>
              From a blank canvas to a fully managed online presence — no developer, no agency overhead.
            </p>
          </div>

          {/* Two cards */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 440px), 1fr))',
              gap: 24,
            }}
          >
            {/* Card A — Build from Scratch */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, ease: 'easeOut' }}
              whileHover={{ y: -6, transition: { duration: 0.22 } }}
              style={{
                borderRadius: 20,
                border: '1px solid rgba(99,102,241,0.3)',
                background: 'linear-gradient(145deg, rgba(6,8,22,0.97) 0%, rgba(12,8,30,0.97) 100%)',
                boxShadow: '0 0 80px rgba(99,102,241,0.1), 0 24px 64px rgba(0,0,0,0.5)',
                padding: '36px 32px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Top accent line */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 2, borderRadius: '20px 20px 0 0',
                background: 'linear-gradient(90deg, #6366F1, #a763f1)',
              }} />
              {/* Ambient glow */}
              <div style={{
                position: 'absolute', top: -40, left: -40, width: 200, height: 200,
                background: 'radial-gradient(circle, rgba(99,102,241,0.15) 0%, transparent 70%)',
                filter: 'blur(30px)', pointerEvents: 'none',
              }} />

              <div style={{ position: 'relative', zIndex: 1 }}>
                {/* Icon */}
                <div style={{
                  width: 52, height: 52, borderRadius: 14, marginBottom: 20,
                  background: 'linear-gradient(135deg, rgba(99,102,241,0.2), rgba(167,99,241,0.15))',
                  border: '1px solid rgba(99,102,241,0.4)',
                  boxShadow: '0 0 24px rgba(99,102,241,0.25)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Rocket size={22} style={{ color: '#a5b4fc' }} />
                </div>

                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.03em', margin: '0 0 10px' }}>
                  Build My Website from Scratch
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.65, margin: '0 0 24px' }}>
                  Get a professionally designed, fast-loading website built for your brand — AI-powered rebuild with SEO baked in from day one. No technical knowledge needed.
                </p>

                {/* Feature pills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
                  {['Custom design', 'SEO-ready', 'Mobile-first', 'Fast delivery'].map(f => (
                    <span key={f} style={{
                      fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 999,
                      background: 'rgba(99,102,241,0.08)', border: '1px solid rgba(99,102,241,0.2)',
                      color: '#818cf8',
                    }}>{f}</span>
                  ))}
                </div>

                {/* CTA */}
                <a
                  href="https://dev.scanoraai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="cta-build-from-scratch"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '12px 24px', borderRadius: 12,
                    background: 'linear-gradient(135deg, #6366F1, #a763f1)',
                    color: '#fff', fontSize: '0.875rem', fontWeight: 700,
                    textDecoration: 'none',
                    boxShadow: '0 0 24px rgba(99,102,241,0.4), inset 0 1px 0 rgba(255,255,255,0.18)',
                    transition: 'box-shadow 0.2s ease, transform 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 48px rgba(99,102,241,0.65), inset 0 1px 0 rgba(255,255,255,0.2)';
                    (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 24px rgba(99,102,241,0.4), inset 0 1px 0 rgba(255,255,255,0.18)';
                    (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(0)';
                  }}
                >
                  Start My Website
                  <ArrowRight size={15} />
                </a>
              </div>
            </motion.div>

            {/* Card B — Manage Everything */}
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.55, delay: 0.1, ease: 'easeOut' }}
              whileHover={{ y: -6, transition: { duration: 0.22 } }}
              style={{
                borderRadius: 20,
                border: '1px solid rgba(0,229,255,0.22)',
                background: 'linear-gradient(145deg, rgba(4,6,18,0.97) 0%, rgba(2,8,22,0.97) 100%)',
                boxShadow: '0 0 80px rgba(0,229,255,0.06), 0 24px 64px rgba(0,0,0,0.5)',
                padding: '36px 32px',
                position: 'relative',
                overflow: 'hidden',
              }}
            >
              {/* Top accent line */}
              <div style={{
                position: 'absolute', top: 0, left: 0, right: 0, height: 2, borderRadius: '20px 20px 0 0',
                background: 'linear-gradient(90deg, #00e5ff, #6366F1)',
              }} />
              {/* Ambient glow */}
              <div style={{
                position: 'absolute', top: -40, right: -40, width: 200, height: 200,
                background: 'radial-gradient(circle, rgba(0,229,255,0.1) 0%, transparent 70%)',
                filter: 'blur(30px)', pointerEvents: 'none',
              }} />

              <div style={{ position: 'relative', zIndex: 1 }}>
                {/* Icon */}
                <div style={{
                  width: 52, height: 52, borderRadius: 14, marginBottom: 20,
                  background: 'linear-gradient(135deg, rgba(0,229,255,0.15), rgba(99,102,241,0.12))',
                  border: '1px solid rgba(0,229,255,0.3)',
                  boxShadow: '0 0 24px rgba(0,229,255,0.2)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <Globe size={22} style={{ color: '#67e8f9' }} />
                </div>

                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#f1f5f9', letterSpacing: '-0.03em', margin: '0 0 10px' }}>
                  Manage Everything in One Place
                </h3>
                <p style={{ color: '#64748b', fontSize: '0.9rem', lineHeight: 1.65, margin: '0 0 24px' }}>
                  Unified control of domains, DNS, SSL certificates, hosting, email, and security — all from a single, beautifully simple dashboard.
                </p>

                {/* Feature pills */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 28 }}>
                  {['Domains & DNS', 'SSL & security', 'Email hosting', 'One dashboard'].map(f => (
                    <span key={f} style={{
                      fontSize: 11, fontWeight: 600, padding: '4px 10px', borderRadius: 999,
                      background: 'rgba(0,229,255,0.07)', border: '1px solid rgba(0,229,255,0.2)',
                      color: '#67e8f9',
                    }}>{f}</span>
                  ))}
                </div>

                {/* CTA */}
                <a
                  href="https://dev.scanoraai.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  id="cta-manage-everything"
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 8,
                    padding: '12px 24px', borderRadius: 12,
                    background: 'linear-gradient(135deg, #00b4d8, #6366F1)',
                    color: '#fff', fontSize: '0.875rem', fontWeight: 700,
                    textDecoration: 'none',
                    boxShadow: '0 0 24px rgba(0,180,216,0.4), inset 0 1px 0 rgba(255,255,255,0.18)',
                    transition: 'box-shadow 0.2s ease, transform 0.15s ease',
                  }}
                  onMouseEnter={e => {
                    (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 48px rgba(0,180,216,0.6), inset 0 1px 0 rgba(255,255,255,0.2)';
                    (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={e => {
                    (e.currentTarget as HTMLAnchorElement).style.boxShadow = '0 0 24px rgba(0,180,216,0.4), inset 0 1px 0 rgba(255,255,255,0.18)';
                    (e.currentTarget as HTMLAnchorElement).style.transform = 'translateY(0)';
                  }}
                >
                  Explore All-in-One
                  <ArrowRight size={15} />
                </a>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ── COMPARISON TABLE ──────────────────────────────────────────────── */}
      <Suspense fallback={null}>
        <ComparisonTable onAuditClick={() => scrollTo('hero-input')} />
      </Suspense>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <Suspense fallback={null}>
        <FaqSection faqRef={faqRef} fadeUp={fadeUp} stagger={stagger} />
      </Suspense>

      {/* ── Pricing teaser ────────────────────────────────────────────────── */}
      <Suspense fallback={null}>
        <PricingTeaserSection onAuditClick={(e) => {e.preventDefault();scrollTo('hero-input');}} />
      </Suspense>

      {/* ── Final conversion ──────────────────────────────────────────────── */}
      <Suspense fallback={null}>
        <ConversionSection onAuditClick={(e) => {e.preventDefault();scrollTo('hero-input');}} />
      </Suspense>

      </main>

      {/* ── Exit-intent / scroll-depth CTA modal ──────────────────────────── */}
      <Suspense fallback={null}>
        <ExitIntentModal onAuditClick={() => scrollTo('hero-input')} />
      </Suspense>

      {/* ── Sticky CTA Bar — premium floating pill ─────────────────────────── */}
      <AnimatePresence>
        {showStickyBar && auditState !== 'scanning' &&
        <motion.div
          initial={{ y: 100, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 100, opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.45, ease: [0.34, 1.56, 0.64, 1] }}
          className="fixed bottom-6 left-0 right-0 z-50 flex justify-center px-4"
          style={{ pointerEvents: 'none' }}>
          
            <div
            className="relative flex items-center gap-4 px-5 py-3.5 rounded-2xl overflow-hidden"
            style={{
              background: 'rgba(2,2,10,0.99)',
              border: '1px solid rgba(192,132,252,0.45)',
              boxShadow: '0 8px 60px rgba(0,0,0,0.9), 0 0 120px rgba(192,132,252,0.18), 0 0 60px rgba(0,229,255,0.1), 0 0 0 1px rgba(255,255,255,0.04)',
              backdropFilter: 'blur(8px) saturate(160%)',
              WebkitBackdropFilter: 'blur(8px) saturate(160%)',
              pointerEvents: 'auto'
            }}>
            
              {/* Animated top border */}
              <div className="absolute top-0 left-0 right-0 h-[1px] pointer-events-none"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(0,229,255,0.8), rgba(192,132,252,1), rgba(255,0,255,0.8), transparent)', boxShadow: '0 0 12px rgba(192,132,252,0.6)' }} />

              {/* Animated neon dot */}
              <div className="relative flex-shrink-0">
                <motion.div
                className="w-2.5 h-2.5 rounded-full"
                style={{ background: '#10b981', boxShadow: '0 0 12px #10b981' }}
                animate={{ opacity: [1, 0.3, 1], scale: [1, 1.5, 1] }}
                transition={{ duration: 1.6, repeat: Infinity }} />
              
                <motion.div
                className="absolute inset-0 rounded-full"
                style={{ background: '#10b981' }}
                animate={{ scale: [1, 2.5], opacity: [0.4, 0] }}
                transition={{ duration: 1.6, repeat: Infinity }} />
              
              </div>
              <div className="hidden sm:flex flex-col">
                <span className="text-sm font-black" style={{ color: '#f1f5f9' }}>
                  Real Lighthouse data. AI-ranked fixes.
                </span>
                <span className="text-[11px]" style={{ color: 'rgba(148,163,184,0.5)' }}>
                  Free · real Lighthouse data · AI fix plan · 30s to a few min · no card · no signup
                </span>
              </div>
              <motion.button
              whileHover={{ scale: 1.04, boxShadow: '0 0 64px rgba(0,229,255,0.5), 0 0 32px rgba(99,102,241,0.45), 0 8px 40px rgba(0,0,0,0.5)' }}
              whileTap={{ scale: 0.97 }}
              onClick={() => { scrollTo('hero-input'); trackCTAClick('sticky_cta_bar'); }}
              className="btn-shimmer-sweep relative overflow-hidden flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, #00b4d8 0%, #6366F1 50%, #a763f1 100%)',
                color: '#fff',
                boxShadow: '0 0 32px rgba(0,180,216,0.5), 0 0 16px rgba(99,102,241,0.4), inset 0 2px 0 rgba(255,255,255,0.2)',
              }}>
                <span className="absolute inset-0 pointer-events-none"
                  style={{ background: 'linear-gradient(105deg, transparent 30%, rgba(255,255,255,0.12) 50%, transparent 70%)', backgroundSize: '200% 100%', animation: 'btn-shimmer 3.5s linear infinite' }} />
                <Zap size={13} fill="white" className="relative z-10" />
                <span className="relative z-10">Analyze My Site Free →</span>
              </motion.button>
              <button
              onClick={() => setShowStickyBar(false)}
              className="w-7 h-7 rounded-lg flex items-center justify-center text-xs shrink-0"
              style={{ color: 'rgba(148,163,184,0.35)', background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)', transition: 'all 0.15s ease' }}
              onMouseEnter={(e) => {e.currentTarget.style.background = 'rgba(255,255,255,0.08)';e.currentTarget.style.color = 'rgba(148,163,184,0.7)';}}
              onMouseLeave={(e) => {e.currentTarget.style.background = 'rgba(255,255,255,0.04)';e.currentTarget.style.color = 'rgba(148,163,184,0.35)';}}
              aria-label="Dismiss">
              
                ✕
              </button>
            </div>
          </motion.div>
        }
      </AnimatePresence>

      {/* ── Floating Action Button — mobile only, follows scroll ─────────── */}
      <AnimatePresence>
        {showStickyBar && auditState !== 'scanning' &&
        <motion.button
          initial={{ scale: 0, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0, opacity: 0 }}
          transition={{ duration: 0.4, ease: [0.34, 1.56, 0.64, 1] }}
          whileHover={{ scale: 1.1, boxShadow: '0 0 70px rgba(0,229,255,0.6), 0 0 40px rgba(99,102,241,0.5)' }}
          whileTap={{ scale: 0.93 }}
          onClick={() => scrollTo('hero-input')}
          className="fixed bottom-24 right-5 z-50 sm:hidden flex items-center justify-center w-14 h-14 rounded-2xl fab-float-anim"
          style={{
            background: 'linear-gradient(135deg, #6366F1, #00b4d8)',
            boxShadow: '0 8px 40px rgba(99,102,241,0.6), 0 0 0 1px rgba(0,229,255,0.25), 0 0 60px rgba(0,180,216,0.3)'
          }}
          aria-label="Analyze my site">
          
            <Zap size={22} fill="white" color="white" />
          </motion.button>
        }
      </AnimatePresence>


    </>);

}
