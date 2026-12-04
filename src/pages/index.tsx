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
import { siteClaims } from '@/lib/site-claims';
// ─── Sub-components extracted to reduce parse budget ─────────────────────────
import {
  AuditPreviewPanel,
} from '@/components/home/HeroComponents';
import { TrustStatsBar } from '@/components/home/TrustStatsBar';

// ── Lazy-loaded modals/client-components ──────────────────────────────────
const HeroVariantB       = lazy(() => import('@/components/HeroVariantB'));
const HeroVariantC       = lazy(() => import('@/components/HeroVariantC'));
const DemoModal          = lazy(() => import('@/components/DemoModal'));

// ── Static imports for content sections (SEO critical, must be SSR'd) ──
import TrustLogosStrip from '@/components/TrustLogosStrip';
import FaqSection from '@/components/FaqSection';
import HowItWorksSection from '@/components/home/HowItWorksSection';
import PricingSnapshotSection from '@/components/home/PricingSnapshotSection';
import RecentAuditsWidget from '@/components/home/RecentAuditsWidget';
import InstantFixesSection from '@/components/home/InstantFixesSection';
import BeforeAfterSection from '@/components/home/BeforeAfterSection';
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

  // Show sticky bar after scrolling past hero, hide near footer/bottom strips
  useEffect(() => {
    const onScroll = () => {
      const nearBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 520;
      setShowStickyBar(window.scrollY > 350 && !nearBottom);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Track page view on mount
  useEffect(() => { trackPageView('/'); }, []);

  // Apple-style scroll-craft chapter reveal
  useEffect(() => {
    const chapters = Array.from(document.querySelectorAll<HTMLElement>('[data-sc-chapter]'));
    if (!chapters.length) return;
    if (
      typeof window === 'undefined' ||
      !('IntersectionObserver' in window) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      chapters.forEach((el) => el.setAttribute('data-sc-chapter', 'visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.setAttribute('data-sc-chapter', 'visible');
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.04, rootMargin: '0px 0px -4% 0px' },
    );
    chapters.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.96) {
        el.setAttribute('data-sc-chapter', 'visible');
      } else {
        io.observe(el);
      }
    });
    return () => io.disconnect();
  }, []);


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
      <Helmet prioritizeSeoTags>
        <meta name="description" content={`Free AI website audit. Paste any URL — get real Google Lighthouse scores, Core Web Vitals, AI-ranked fix list, and copy-paste code. Simple sites in ~${siteClaims.speed.auditDeliveryTime}, complex sites up to 5 minutes. SEO, performance, accessibility, UX. No signup, no credit card.`} />
        {/* Robots directive intentionally omitted — RootLayout emits a
            host-aware robots tag (index,follow on prod, noindex on staging).
            Hardcoding `index,follow` here would override the layout's
            noindex on test.scanoraai.com and leak the staging build into
            Google's index. */}
        <link rel="canonical" href="https://scanoraai.com/" />

        {/* JSON-LD: Organization — establishes ScanoraAI entity identity */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "logo": "https://scanoraai.com/icons/icon-512.svg",
          "description": "Free website audit, Core Web Vitals, SEO, accessibility, DNS, and SSL diagnostics platform powered by 18 verified signals across 15 independent data sources.",
          "founder": { "@type": "Person", "name": "Imaan", "url": "https://scanoraai.com/about" },
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "customer support",
            "url": "https://scanoraai.com/contact"
          }
        })}</script>

        {/* JSON-LD: WebApplication */}
        <script type="application/ld+json">{JSON.stringify({
          "@context": "https://schema.org",
          "@type": "WebApplication",
          "name": "ScanoraAI",
          "url": "https://scanoraai.com/",
          "description": `Free AI-powered website audit. Analyze SEO, performance, Core Web Vitals, and UX. Simple sites in ~${siteClaims.speed.auditDeliveryTime}, complex sites up to 5 minutes. Get a prioritized fix list. Managed rebuild service available.`,
          "applicationCategory": "BusinessApplication",
          "operatingSystem": "Web",
          "browserRequirements": "Requires JavaScript",
          "offers": [
            { "@type": "Offer", "name": "Free Audit", "price": "0", "priceCurrency": "USD", "description": "Full Lighthouse audit with AI-ranked fix list. No signup required." },
            { "@type": "Offer", "name": "Managed AI Rebuild", "description": `Full AI-powered site rebuild service starting at $${siteClaims.pricing.siteOptimization} — one-time. Site Optimization delivered in ${siteClaims.speed.deliveryWindowOptimization}; Full Rebuild typically ${siteClaims.speed.deliveryWindowRebuild} depending on site complexity.` }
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
              "acceptedAnswer": { "@type": "Answer", "text": `Most audits complete in ${siteClaims.speed.auditDeliveryTime} to 5 minutes. Simple, lightweight sites are typically done in under a minute. Large, complex sites — like enterprise homepages or JavaScript-heavy SPAs — can take up to 5 minutes because we run 5 independent PageSpeed Insights audits per device, take the median, and pull CrUX field data from real Chrome users when Google has it. You'll see live progress the whole time.` }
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
              "urlTemplate": "https://scanoraai.com/audit-results?url={search_term_string}"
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
          className="relative flex flex-col items-center justify-start px-6 pt-12 pb-8 border-b"
          style={{ background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}>

        {/* On mobile: single fade-in wrapper */}
        {isMobile ?
          <div className="relative z-10 max-w-3xl mx-auto text-left">

            {/* Headline */}
            <h1 className="hm-display mb-4"
            style={{ fontSize: 'clamp(3rem, 11vw, 4.75rem)', color: 'var(--color-ink)' }}>
              Fix Your Website in Seconds
            </h1>

            {/* Subheadline */}
            <p className="mb-6 max-w-md leading-relaxed text-base"
            style={{ color: 'var(--color-ink-2)' }}>
              Paste any URL for a real Google Lighthouse audit and ranked fix plan. Free, no signup, no card.
            </p>

            {/* URL Input */}
            <div id="hero-input" className="max-w-xl mx-auto mb-4">
              <div className="relative">
                <div className="relative flex flex-col sm:flex-row gap-2 p-2.5 border"
                style={{
                  background: 'var(--color-paper-2)',
                  borderColor: auditError ? 'var(--color-error)' : inputFocused ? 'var(--color-accent)' : 'var(--color-rule)',
                }}>
                  {/* Wrap input + submit in a form so Enter submits exactly
                      once, screen readers announce search semantics, and we
                      don't need a duplicate onKeyDown handler that would
                      double-fire the audit (Enter → handler + form submit).

                      a11y note (post-launch tracking): className="flex flex-col md:flex-row w-full gap-3"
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
                    className="flex flex-col md:flex-row w-full gap-3"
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
                  <button
                  type="submit" disabled={auditState === 'scanning' || auditState === 'complete'}
                  className="hm-btn hm-btn-primary px-6 whitespace-nowrap disabled:opacity-70 flex-shrink-0"
                  style={{ minWidth: 200 }}>
                    {auditState === 'scanning' ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Scanning…</> : <><Zap size={16} /> Analyze My Site Free</>}
                  </button>
                  </form>
                </div>
                {/* Site-audit mode toggle */}
                <div className="flex items-center gap-2 mt-2 pl-1">
                  <button
                    type="button"
                    onClick={() => setSiteAuditMode((v) => !v)}
                    className="flex items-center gap-2 text-xs transition-colors select-none"
                    style={{ color: siteAuditMode ? '#818cf8' : '#64748b' }}>
                    <div className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
                    style={{ background: siteAuditMode ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(99,102,241,0.3)' }}>
                      <div className="absolute top-0.5 w-3 h-3 rounded-full transition-transform"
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
                          <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
                            Your site is reachable — Google's servers are just under load. Real Lighthouse scores require their API.
                          </p>
                          <button
                        onClick={() => {setAuditError(null);handleRunAudit();}}
                        className="mt-1.5 text-xs font-semibold flex items-center gap-1"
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
                      <button onClick={() => { setAuditError(null); try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ } }} className="text-xs mt-0.5 underline underline-offset-2" style={{ color: 'rgba(129,140,248,0.7)' }}>Clear and try again</button>
                      }
                        </div>
                      </div>
                  }
                  </motion.div>
                }
              </AnimatePresence>

              {/* Example URL chips */}
              <div className="mt-3 flex items-center gap-2 flex-wrap">
                <span className="text-xs font-semibold" style={{ color: 'rgba(148,163,184,0.4)' }}>Try:</span>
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
                    className="text-xs px-2.5 py-1 border transition-colors"
                    style={{
                      background: 'var(--color-paper-2)',
                      borderColor: 'var(--color-rule)',
                      color: 'var(--color-ink-2)',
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
                { icon: <Zap size={11} fill="currentColor" />, text: `${siteClaims.engine.sourcesCount} Verified Signals`, color: '#00e5ff', bg: 'rgba(0,229,255,0.07)', border: 'rgba(0,229,255,0.25)' },
                { icon: <TrendingUp size={11} />, text: 'Open Methodology', color: '#a5b4fc', bg: 'rgba(99,102,241,0.08)', border: 'rgba(99,102,241,0.25)' },
                { icon: <Clock size={11} />, text: `~${siteClaims.speed.auditDeliverySeconds}s typical audit`, color: '#fcd34d', bg: 'rgba(245,158,11,0.07)', border: 'rgba(245,158,11,0.2)' }].
                map((item) =>
                <span key={item.text} className="flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{ color: item.color, background: item.bg, border: `1px solid ${item.border}` }}>
                    {item.icon}
                    {item.text}
                  </span>
                )}
              </div>
            </div>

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
              <span className="text-xs" style={{ color: 'rgba(148,163,184,0.6)' }}>No account needed · Results in 30 seconds to 5 minutes · No card ever</span>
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
                    <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold"
                      style={{ background: `${s.color}12`, border: `1px solid ${s.color}28`, color: s.color }}>
                      <span className="w-4 h-4 rounded-full flex items-center justify-center text-xs font-black"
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
          {/* ── Top status bar (Darkroom hairline strip) ── */}
          <div className="flex items-center justify-between gap-4 mb-10 pb-3 border-b flex-wrap text-sm" style={{ borderColor: 'var(--color-rule)', color: 'var(--color-muted)' }}>
            <span>Lighthouse plus 18 verified signals (5-run median)</span>
            <span>100% free, no card, no signup</span>
            <Link to="/methodology" className="underline underline-offset-4 transition-colors hover:text-[var(--color-accent)]" style={{ color: 'var(--color-ink-2)' }}>
              Open methodology
            </Link>
          </div>

          {/* ── Main two-column grid ── */}
          <div className="grid grid-cols-[1fr_0.88fr] gap-8 items-start pb-4">

            {/* ══════════════════════════════════════════════════════════════
                   LEFT COLUMN — headline, subheadline, giant input, trust bar
                ══════════════════════════════════════════════════════════════ */}
            <div className="flex flex-col pt-2">

              {/* ── Headline ── */}
              <div className="mb-6">
                <h1
                  className="hm-display text-left"
                  style={{ fontSize: 'clamp(3.25rem, 5.5vw, 5.75rem)', color: 'var(--color-ink)' }}
                >
                  Fix Your Website in Seconds
                </h1>
              </div>

              {/* ── Subheadline ── */}
              <div className="mb-8 text-left">
                <p
                  className="leading-relaxed text-lg"
                  style={{ color: 'var(--color-ink-2)', maxWidth: 500 }}
                >
                  Paste any URL for a real Google Lighthouse audit and ranked fix plan. Free, no signup, no card.
                </p>
              </div>

              {/* ══════════════════════════════════════════════════════════
                     URL INPUT — the hero's primary conversion element
                  ══════════════════════════════════════════════════════════ */}
              <div id="hero-input" className="mb-5">
                <div className="relative">
                  <div
                    className="sc-spotlight relative border"
                    style={{ borderColor: inputFocused ? 'var(--color-accent)' : 'var(--color-rule)', background: 'var(--color-paper-2)' }}
                    onMouseMove={(e) => {
                      const r = e.currentTarget.getBoundingClientRect();
                      e.currentTarget.style.setProperty('--sc-mx', ((e.clientX - r.left) / r.width).toFixed(3));
                      e.currentTarget.style.setProperty('--sc-my', ((e.clientY - r.top) / r.height).toFixed(3));
                    }}
                  >

                    <form
                      role="search"
                      aria-label="Audit URL"
                      action="/api/audit"
                      method="POST"
                      onSubmit={(e) => { e.preventDefault(); handleRunAudit(); }}
                      className="relative flex flex-col md:flex-row items-stretch md:items-center gap-3 p-3 md:p-4"
                      style={{ background: 'var(--color-paper-2)' }}>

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
                          style={{ caretColor: 'var(--color-accent)', minWidth: 0, letterSpacing: '-0.035em' }} />


                      {/* CTA button — Hallmark Darkroom safelight primary */}
                      <button
                          type="submit"
                          disabled={auditState === 'scanning' || auditState === 'complete'}
                          className="hm-btn hm-btn-primary flex-shrink-0 px-8 py-5 text-xl whitespace-nowrap disabled:opacity-60"
                          style={{ minWidth: 240 }}>

                        {auditState === 'scanning' ?
                          <><Loader2 size={20} className="animate-spin" /><span>Scanning…</span></> :

                          <><Zap size={18} /><span>Analyze My Site Free</span></>
                          }
                      </button>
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
                            <p className="text-xs leading-relaxed" style={{ color: 'rgba(148,163,184,0.7)' }}>
                              Your site is reachable — Google's servers are just under load. Real Lighthouse scores require their API.
                            </p>
                            <button onClick={() => {setAuditError(null);handleRunAudit();}}
                          className="mt-1.5 text-xs font-semibold flex items-center gap-1" style={{ color: '#818cf8' }}>
                              <ArrowRight size={10} /> Retry with Lighthouse now
                            </button>
                          </div>
                        </div> :

                      <div className="flex items-start gap-2">
                          <AlertCircle size={13} className="flex-shrink-0 mt-0.5" style={{ color: '#f87171' }} />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs" style={{ color: '#f87171' }}>{auditError}</p>
                            {isRetryableError &&
                          <button onClick={() => { setAuditError(null); try { sessionStorage.removeItem('scanora_active_job'); } catch { /* ignore */ } }} className="text-xs mt-0.5 underline underline-offset-2" style={{ color: 'rgba(129,140,248,0.7)' }}>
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
                    className="flex items-center gap-2 text-xs transition-colors select-none"
                    style={{ color: siteAuditMode ? '#818cf8' : '#64748b' }}>
                    <div className="relative w-7 h-4 rounded-full transition-colors flex-shrink-0"
                      style={{ background: siteAuditMode ? 'rgba(99,102,241,0.5)' : 'rgba(255,255,255,0.08)', border: '1px solid rgba(99,102,241,0.3)' }}>
                      <div className="absolute top-0.5 w-3 h-3 rounded-full transition-transform"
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
                  <span className="text-xs" style={{ color: 'var(--color-muted)' }}>Try:</span>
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
                      className="text-xs px-2.5 py-1 border transition-colors"
                      style={{
                        background: 'var(--color-paper-2)',
                        borderColor: 'var(--color-rule)',
                        color: 'var(--color-ink-2)',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {/* ── Trust bar — Darkroom hairline strip ── */}
                <div className="mt-5 flex items-center gap-5 flex-wrap text-xs" style={{ color: 'var(--color-muted)' }}>
                  {[
                    { icon: <CheckCircle2 size={13} style={{ color: 'var(--color-accent)' }} />, text: '100% Free' },
                    { icon: <Shield size={13} style={{ color: 'var(--color-accent)' }} />, text: 'No Card Required' },
                    { icon: <Zap size={13} style={{ color: 'var(--color-accent)' }} />, text: `${siteClaims.engine.sourcesCount} Verified Signals` },
                    { icon: <TrendingUp size={13} style={{ color: 'var(--color-accent)' }} />, text: 'Open Methodology' },
                    { icon: <Clock size={13} style={{ color: 'var(--color-accent)' }} />, text: 'Fast results' },
                  ].map((item) => (
                    <span key={item.text} className="inline-flex items-center gap-1.5">
                      {item.icon}{item.text}
                    </span>
                  ))}
                </div>
              </div>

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
                <span className="text-xs font-medium flex items-center gap-1.5" style={{ color: 'rgba(148,163,184,0.65)' }}>
                  <Shield size={11} style={{ color: '#10b981' }} />
                  No account · No card · Instant results
                </span>
              </motion.div>

            </div>

            {/* ══════════════════════════════════════════════════════════════
                   RIGHT COLUMN — enlarged Before/After morph + floating badges
                ══════════════════════════════════════════════════════════════ */}
            <motion.div
                initial={false}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] as [number, number, number, number] }}
                className="relative flex flex-col gap-3"
                style={{ marginTop: '-4px' }}>

              {/* Subtle static radial glow */}
              <div className="absolute inset-0 pointer-events-none -z-10"
                style={{
                  background: 'radial-gradient(ellipse at 50% 45%, rgba(0,242,254,0.08) 0%, rgba(168,85,247,0.06) 45%, transparent 72%)',
                }} />

              {/* ── Before/After morph — clean focal preview ── */}
              <AuditPreviewPanel />
            </motion.div>

          </div>{/* end grid */}

          {/* ── Scroll nudge removed ── */}

        </div>

        {/* ── TrustStatsBar — below hero grid ── */}
        <div className="w-full pb-10 px-6 max-w-[1380px] mx-auto" style={{ position: 'relative', zIndex: 1 }}>
          <div className="w-full">
            <Suspense fallback={null}>
              <TrustStatsBar />
            </Suspense>
          </div>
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
                    onEmailCapture={(email, optInTips) => {
                      // Best-effort lead capture — fire and forget
                      try {
                        const payload: { email: string; url: string; jobId?: string; source: string; optInTips: boolean } = { 
                          email, 
                          url, 
                          source: 'audit-scan-overlay', 
                          optInTips 
                        };
                        const stored = sessionStorage.getItem('scanora_active_job') || sessionStorage.getItem('scanora.activeAudit');
                        if (stored) {
                          try {
                            const parsed = JSON.parse(stored) as { jobId?: string };
                            if (parsed.jobId) payload.jobId = parsed.jobId;
                          } catch { /* ignore */ }
                        }
                        // Post to unified leads endpoint which handles opt-ins
                        fetch('/api/leads', {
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
      <div className="section-offscreen">
        <RecentAuditsWidget onReaudit={(u) => { setUrl(u); window.scrollTo({ top: 0, behavior: 'smooth' }); }} />
      </div>

      {/* ── TRUST LOGOS (powered by / compliant with) ───────────────────── */}
      <div className="section-offscreen">
        <TrustLogosStrip />
      </div>

      {/* ── HOW IT WORKS (4-step) ────────────────────────────────────────── */}
      <div className="section-offscreen" data-sc-chapter="pending">
        <HowItWorksSection />
      </div>

      {/* ── PRICING SNAPSHOT — surfaces clarity early ────────────────────── */}
      <div className="section-offscreen" data-sc-chapter="pending">
        <PricingSnapshotSection onAuditClick={() => scrollTo('hero-input')} />
      </div>

      {/* ── INSTANT AI FIXES YOU CAN APPLY TODAY ─────────────────────────── */}
      <div className="section-offscreen" data-sc-chapter="pending">
        <InstantFixesSection onScrollToHero={() => scrollTo('hero-input')} />
      </div>

      {/* ── BEFORE / AFTER ────────────────────────────────────────────────── */}
      <div className="section-offscreen" data-sc-chapter="pending">
        <BeforeAfterSection />
      </div>

      {/* ── DNS PROPAGATION & HISTORY TOOL ────────────────────────────────── */}
      <section className="section-offscreen py-16 px-4 sm:px-6 border-t border-b" style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper-2)' }} data-sc-chapter="pending" aria-label="DNS Propagation and DNS History Checker">
        <div className="max-w-5xl mx-auto p-6 sm:p-8 border flex flex-col md:flex-row items-start md:items-center justify-between gap-6" style={{ borderColor: 'var(--color-rule)', background: 'var(--color-paper)' }}>
          <div className="max-w-xl">
            <p className="text-sm mb-2 flex items-center gap-2" style={{ color: 'var(--color-accent)' }}>
              <Globe size={14} /> Free infrastructure tool
            </p>
            <h2 className="hm-display text-4xl sm:text-5xl mb-2" style={{ color: 'var(--color-ink)' }}>
              Check Global DNS Propagation and History
            </h2>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--color-ink-2)' }}>
              Verify A, AAAA, MX, TXT, NS, and CNAME propagation across Cloudflare, Google, Quad9, and DNS.SB, plus trace SSL certificate history, SPF/DMARC, and DNSSEC posture.
            </p>
          </div>
          <Link
            to="/dns-check"
            className="hm-btn hm-btn-primary px-6 shrink-0"
          >
            Check DNS Propagation
          </Link>
        </div>
      </section>

      {/* ── FAQ ───────────────────────────────────────────────────────────── */}
      <div className="section-offscreen" data-sc-chapter="pending">
        <FaqSection faqRef={faqRef} fadeUp={fadeUp} stagger={stagger} />
      </div>

      </main>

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
            className="relative flex items-center gap-4 px-5 py-3 border"
            style={{
              background: 'var(--color-paper-2)',
              borderColor: 'var(--color-rule)',
              pointerEvents: 'auto'
            }}>
              <div className="hidden sm:flex flex-col">
                <span className="text-sm font-semibold" style={{ color: 'var(--color-ink)' }}>
                  Real Lighthouse data and ranked fixes
                </span>
                <span className="text-xs" style={{ color: 'var(--color-muted)' }}>
                  Free audit, no card, no signup
                </span>
              </div>
              <button
              onClick={() => { scrollTo('hero-input'); trackCTAClick('sticky_cta_bar'); }}
              className="hm-btn hm-btn-primary px-5 whitespace-nowrap">
                <Zap size={13} />
                <span>Analyze My Site Free</span>
              </button>
              <button
              onClick={() => setShowStickyBar(false)}
              className="w-8 h-8 border flex items-center justify-center text-xs shrink-0 transition-colors"
              style={{ color: 'var(--color-muted)', background: 'var(--color-paper)', borderColor: 'var(--color-rule)' }}
              aria-label="Dismiss">
                ✕
              </button>
            </div>
          </motion.div>
        }
      </AnimatePresence>

    </>);

}
