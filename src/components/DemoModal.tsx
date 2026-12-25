import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, ArrowRight, Globe, Loader2, CheckCircle2, AlertCircle,
  AlertTriangle, TrendingUp, Clock, Smartphone, Shield,
  Zap, Rocket, Sparkles, ExternalLink, Star, Brain,
} from 'lucide-react';
import DemoControls from './DemoControls';
import { engineConfig } from '@/lib/engine-config';
import { engineConfig } from '@/lib/engine-config';
import { engineConfig } from '@/lib/engine-config';

// ─── Types ────────────────────────────────────────────────────────────────────
type DemoStep = 'input' | 'scanning' | 'results' | 'before-after' | 'rebuilding' | 'done';

interface ScoreData { design: number; seo: number; ux: number; performance: number; overall: number; }

interface AuditIssue {
  title: string;
  severity: 'Critical' | 'Medium' | 'Pass';
  icon: React.ElementType;
  color: string;
}

// AuditProfile is defined later alongside generateAuditProfile (after IssuePenalty)

// ─── Micro-feedback lines shown inside each scan phase ────────────────────────
// Each phase has 2–3 sub-lines that tick in one-by-one to simulate live work
interface ScanPhase {
  msg: string;
  sub: string;
  microLines: string[];
  pct: number;
  // base duration in ms — actual duration = base + seeded jitter
  baseDuration: number;
}

interface RebuildPhase {
  msg: string;
  sub: string;
  microLines: string[];
  pct: number;
  baseDuration: number;
}

// ─── Site scenario system ─────────────────────────────────────────────────────
type ScenarioId = 'small-business' | 'ecommerce' | 'portfolio';

interface SiteScenario {
  id: ScenarioId;
  label: string;
  tagline: string;
  icon: string;                   // emoji — lightweight, no extra dep
  sampleUrl: string;
  sampleLabel: string;            // human-readable label for the chip
  // Score bias: added to the base seeded score (can be negative)
  scoreBias: { seo: number; performance: number; ux: number; design: number };
  // Which issue pools to weight heavily (indices into criticalPool / mediumPool)
  criticalWeights: number[];      // indices to pick first
  mediumWeights: number[];
  // Scenario-specific AI insight template (receives domain + scores)
  insightTemplate: (domain: string, scores: ScoreData, lcp: string, mobile: number) => string;
  topPriorityOverride: string;
  aiCommentaryOverride: (domain: string, scores: ScoreData, missing: number, alts: number, lcp: string) => string[];
}

const SCENARIOS: Record<ScenarioId, SiteScenario> = {
  'small-business': {
    id: 'small-business',
    label: 'Small Business',
    tagline: 'Local service or brick-and-mortar',
    icon: '🏪',
    sampleUrl: 'mybakery.com',
    sampleLabel: 'mybakery.com',
    scoreBias: { seo: -8, performance: -4, ux: 0, design: -6 },
    criticalWeights: [0, 2],
    mediumWeights: [2, 3],
    insightTemplate: (domain, scores, lcp, mobile) =>
      `${domain} is effectively invisible to local customers. An SEO score of ${scores.seo}/100 means it won't appear in "near me" searches — and with a mobile score of ${mobile}/100, the ${Math.round((1 - mobile / 100) * 100)}% of visitors on phones see a broken layout and leave immediately. The ${lcp}s load time compounds this: Google's threshold is 2.5s, and every second over that costs ranking position.`,
    topPriorityOverride: 'Top priority: Add local SEO schema and fix mobile layout',
    aiCommentaryOverride: (domain, scores, missing, _alts, lcp) => [
      `${domain} has no local business schema — Google cannot verify the address, hours, or phone number, so it won't surface in "near me" or map searches. This is the single highest-impact fix.`,
      `Page load is ${lcp}s on a 4G connection. Google's Core Web Vitals threshold is 2.5s — ${domain} is ${Math.round((parseFloat(lcp) / 2.5 - 1) * 100)}% over. Slow sites rank lower and lose mobile visitors before the page finishes loading.`,
      `${missing} pages have no meta descriptions. Search engines are writing their own — usually poorly — which reduces click-through rates from search results by an estimated 30–40%.`,
    ],
  },
  'ecommerce': {
    id: 'ecommerce',
    label: 'E-commerce Store',
    tagline: 'Online shop or product catalog',
    icon: '🛒',
    sampleUrl: 'shoplocal.io',
    sampleLabel: 'shoplocal.io',
    scoreBias: { seo: -12, performance: -14, ux: -4, design: 2 },
    criticalWeights: [1, 3],
    mediumWeights: [0, 4],
    insightTemplate: (domain, scores, lcp, _mobile) =>
      `${domain} is losing revenue at every step of the funnel. A ${lcp}s load time causes an estimated ${Math.min(68, Math.round((parseFloat(lcp) - 1) * 12))}% cart abandonment before checkout even loads. With an SEO score of ${scores.seo}/100 and no product schema, product pages aren't appearing in Google Shopping — competitors with basic SEO are capturing this traffic directly.`,
    topPriorityOverride: 'Top priority: Fix page speed and add product schema markup',
    aiCommentaryOverride: (domain, scores, missing, alts, lcp) => [
      `${domain}'s product pages load in ${lcp}s. Research shows every additional second of load time reduces e-commerce conversions by ~7%. At ${lcp}s, that's an estimated ${Math.round((parseFloat(lcp) - 1) * 7)}% conversion loss on every visit.`,
      `${missing} product pages have no meta descriptions and ${alts} product images are missing alt text. Google Shopping cannot index products without structured data — these products are invisible to shoppers searching by product name.`,
      `SEO score of ${scores.seo}/100 means ${domain} is not appearing in product search results. This isn't a visibility problem — it's a revenue problem. Every unranked product page is lost sales.`,
    ],
  },
  'portfolio': {
    id: 'portfolio',
    label: 'Portfolio Site',
    tagline: 'Creative work or personal brand',
    icon: '🎨',
    sampleUrl: 'janedesigns.co',
    sampleLabel: 'janedesigns.co',
    scoreBias: { seo: -4, performance: 2, ux: -14, design: -10 },
    criticalWeights: [0, 2],
    mediumWeights: [2, 1],
    insightTemplate: (domain, scores, _lcp, mobile) =>
      `${domain} has a credibility problem. A UX score of ${scores.ux}/100 and mobile score of ${mobile}/100 means potential clients — especially recruiters browsing on mobile — encounter a broken, inaccessible layout. A portfolio site's design is its product. Right now, the site is undermining the work it's meant to showcase.`,
    topPriorityOverride: 'Top priority: Fix accessibility and rebuild mobile UX',
    aiCommentaryOverride: (domain, scores, _missing, alts, _lcp) => [
      `${domain}'s accessibility score of ${scores.ux}/100 means it fails WCAG 2.1 AA standards. ${alts} portfolio images have no alt text — the work is literally invisible to screen readers and to Google Image Search.`,
      `Mobile score is critically low. The majority of recruiters and clients browse portfolios on mobile. A broken mobile layout signals poor attention to detail — the exact opposite of what a design portfolio should communicate.`,
      `Design score of ${scores.design}/100 indicates inconsistent typography, spacing, or visual hierarchy. On a portfolio site, design quality is the product — these issues directly undermine the credibility of the work being shown.`,
    ],
  },
};

// Auto-detect scenario from URL keywords
function detectScenario(url: string): ScenarioId {
  const u = url.toLowerCase();
  if (/shop|store|cart|buy|product|ecom|market|goods|merch/.test(u)) return 'ecommerce';
  if (/portfolio|design|creative|art|photo|studio|folio|work|gallery/.test(u)) return 'portfolio';
  return 'small-business';
}


function hashUrl(url: string): number {
  let h = 0;
  const s = url.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '');
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h);
}

function seededRand(seed: number, min: number, max: number, offset = 0): number {
  const x = Math.sin(seed + offset) * 10000;
  const t = x - Math.floor(x);
  return Math.round(min + t * (max - min));
}

// ── Score penalty model — each issue type has a known score impact ────────────
// This makes scores feel derived from the issues, not the other way around
interface IssuePenalty {
  id: string;
  title: (p: AuditProfile) => string;
  severity: 'Critical' | 'Medium' | 'Pass';
  icon: React.ElementType;
  color: string;
  // Which score dimensions this issue penalises and by how much
  penalises: Partial<Record<keyof ScoreData, number>>;
  // Fix description for rebuild phase
  fixDescription: (p: AuditProfile) => string;
}

// All possible issues with their causal score impacts
const ISSUE_REGISTRY: IssuePenalty[] = [
  {
    id: 'missing-meta',
    title: (p) => `Missing meta descriptions on ${p.missingMetaCount} of ${p.pageCount} pages`,
    severity: 'Critical', icon: AlertCircle, color: '#ef4444',
    penalises: { seo: 18, overall: 5 },
    fixDescription: (p) => `${p.missingMetaCount} meta descriptions written — all pages now indexable`,
  },
  {
    id: 'slow-lcp',
    title: (p) => `LCP is ${p.lcpSeconds}s — Google's threshold is 2.5s (yours is ${Math.round((parseFloat(p.lcpSeconds) / 2.5 - 1) * 100)}% over)`,
    severity: 'Critical', icon: AlertCircle, color: '#ef4444',
    penalises: { performance: 22, ux: 8, overall: 8 },
    fixDescription: (p) => `Page load reduced from ${p.lcpSeconds}s → ${(parseFloat(p.lcpSeconds) * 0.27).toFixed(1)}s via asset compression and CDN`,
  },
  {
    id: 'no-canonical',
    title: (p) => `No canonical tags — duplicate content risk across ${p.pageCount} pages`,
    severity: 'Critical', icon: AlertCircle, color: '#ef4444',
    penalises: { seo: 14, overall: 4 },
    fixDescription: (p) => `Canonical tags injected on all ${p.pageCount} pages — duplicate risk eliminated`,
  },
  {
    id: 'no-https-redirect',
    title: () => `HTTP→HTTPS redirect missing — browsers flag this site as insecure`,
    severity: 'Critical', icon: AlertCircle, color: '#ef4444',
    penalises: { seo: 10, ux: 6, overall: 4 },
    fixDescription: () => `301 redirect enforced — all traffic now served over HTTPS`,
  },
  {
    id: 'missing-alt',
    title: (p) => `${p.missingAltCount} images have no alt text — invisible to search and screen readers`,
    severity: 'Medium', icon: AlertTriangle, color: '#f59e0b',
    penalises: { seo: 8, ux: 10, overall: 3 },
    fixDescription: (p) => `Alt text generated for all ${p.missingAltCount} images — accessibility score raised`,
  },
  {
    id: 'no-schema',
    title: () => `No schema.org markup — rich snippets and Knowledge Graph unavailable`,
    severity: 'Medium', icon: AlertTriangle, color: '#f59e0b',
    penalises: { seo: 12, overall: 3 },
    fixDescription: () => `schema.org structured data injected — eligible for rich snippets in search`,
  },
  {
    id: 'low-mobile',
    title: (p) => `Mobile score ${p.mobileScore}/100 — layout breaks on screens below 768px`,
    severity: 'Medium', icon: AlertTriangle, color: '#f59e0b',
    penalises: { ux: 16, performance: 6, overall: 6 },
    fixDescription: (p) => `Mobile-first layout rebuilt — score raised from ${p.mobileScore} to 97`,
  },
  {
    id: 'no-og-tags',
    title: () => `Open Graph tags absent — social shares show blank previews`,
    severity: 'Medium', icon: AlertTriangle, color: '#f59e0b',
    penalises: { seo: 6, design: 4, overall: 2 },
    fixDescription: () => `Open Graph and Twitter Card tags added — social previews now render correctly`,
  },
  {
    id: 'render-blocking',
    title: (p) => `${seededRand(hashUrl(p.lcpSeconds), 2, 5, 30)} render-blocking scripts delay first paint by ~${seededRand(hashUrl(p.lcpSeconds), 380, 920, 31)}ms`,
    severity: 'Medium', icon: AlertTriangle, color: '#f59e0b',
    penalises: { performance: 14, ux: 5, overall: 4 },
    fixDescription: () => `Scripts deferred and async-loaded — render-blocking eliminated`,
  },
  {
    id: 'ssl-valid',
    title: () => `HTTPS enabled — SSL certificate valid and correctly configured`,
    severity: 'Pass', icon: CheckCircle2, color: '#10b981',
    penalises: {},
    fixDescription: () => `SSL certificate verified`,
  },
  {
    id: 'sitemap-present',
    title: () => `sitemap.xml detected and accessible to search crawlers`,
    severity: 'Pass', icon: CheckCircle2, color: '#10b981',
    penalises: {},
    fixDescription: () => `Sitemap confirmed`,
  },
  {
    id: 'robots-present',
    title: () => `robots.txt present and correctly configured`,
    severity: 'Pass', icon: CheckCircle2, color: '#10b981',
    penalises: {},
    fixDescription: () => `robots.txt verified`,
  },
];

// Extended AuditProfile — adds issue penalties for causal score display
interface AuditProfile {
  scores: ScoreData;
  issues: AuditIssue[];
  issuePenalties: IssuePenalty[];   // the actual penalty objects selected
  contextNotes: string[];
  aiCommentary: string[];
  topPriority: string;
  auditSummary: string;
  scenarioId: ScenarioId;
  lcpSeconds: string;
  mobileScore: number;
  accessibilityScore: number;
  pageCount: number;
  missingMetaCount: number;
  missingAltCount: number;
  dataPoints: number;
  assetCount: number;
  // Score drivers — what pulled each score down (for display)
  scoreDrivers: { design: string; seo: string; ux: string; performance: string };
}

function generateAuditProfile(url: string, scenarioId?: ScenarioId): AuditProfile {
  const seed = hashUrl(url || 'example.com');
  const scenario = SCENARIOS[scenarioId ?? detectScenario(url)];
  const bias = scenario.scoreBias;

  // ── Derived specifics first — scores will be built from these ────────────────
  const lcpRaw          = seededRand(seed, 28, 72, 5);
  const lcpSeconds      = (lcpRaw / 10).toFixed(1);
  const mobileScore     = Math.max(22, seededRand(seed, 24, 58, 6) + Math.round(bias.ux / 2));
  const accessibilityScore = seededRand(seed, 34, 66, 7);
  const pageCount       = seededRand(seed, 4, 22, 8);
  const missingMetaCount = Math.max(1, seededRand(seed, 2, pageCount - 1, 9));
  const missingAltCount  = seededRand(seed, 4, 28, 10);
  const dataPoints      = 10000 + seededRand(seed, 84, 912, 11);
  const assetCount      = seededRand(seed, 28, 94, 12);
  const domain          = url.replace(/^https?:\/\//, '').replace(/\/$/, '') || 'this site';

  // ── Select issues for this scenario ──────────────────────────────────────────
  const [cw0, cw1] = scenario.criticalWeights as [number, number];
  const [mw0, mw1] = scenario.mediumWeights as [number, number];

  // Build a partial profile stub so ISSUE_REGISTRY title/fix fns can reference it
  const stub = { lcpSeconds, mobileScore, pageCount, missingMetaCount, missingAltCount, assetCount } as AuditProfile;

  const criticalCandidates = ISSUE_REGISTRY.filter(i => i.severity === 'Critical');
  const mediumCandidates   = ISSUE_REGISTRY.filter(i => i.severity === 'Medium');
  const passCandidates     = ISSUE_REGISTRY.filter(i => i.severity === 'Pass');

  const c1 = criticalCandidates[cw0 % criticalCandidates.length]!;
  const c2 = criticalCandidates[cw1 % criticalCandidates.length]!;
  const m1 = mediumCandidates[mw0 % mediumCandidates.length]!;
  const m2 = mediumCandidates[mw1 % mediumCandidates.length]!;
  const p1 = passCandidates[seed % passCandidates.length]!;

  // Deduplicate
  const selectedPenalties: IssuePenalty[] = [
    c1,
    c2.id !== c1.id ? c2 : criticalCandidates[(cw0 + 1) % criticalCandidates.length]!,
    m1,
    m2.id !== m1.id ? m2 : mediumCandidates[(mw0 + 2) % mediumCandidates.length]!,
    p1,
  ];

  // ── Build scores from penalties + bias + seed base ────────────────────────────
  // Start from a "good" baseline, subtract penalties for each selected issue
  const baseSeo  = seededRand(seed, 52, 72, 1);
  const basePerf = seededRand(seed, 54, 74, 2);
  const baseUx   = seededRand(seed, 56, 74, 3);
  const baseDes  = seededRand(seed, 52, 72, 4);

  let rawSeo = baseSeo + bias.seo;
  let rawPerf = basePerf + bias.performance;
  let rawUx = baseUx + bias.ux;
  let rawDes = baseDes + bias.design;

  // Apply penalty deductions from selected issues
  for (const pen of selectedPenalties) {
    if (pen.severity === 'Pass') continue;
    rawSeo  -= pen.penalises.seo  ?? 0;
    rawPerf -= pen.penalises.performance ?? 0;
    rawUx   -= pen.penalises.ux   ?? 0;
    rawDes  -= pen.penalises.design ?? 0;
  }

  const clamp = (v: number, lo = 18, hi = 76) => Math.max(lo, Math.min(hi, Math.round(v)));
  const seo         = clamp(rawSeo);
  const performance = clamp(rawPerf);
  const ux          = clamp(rawUx);
  const design      = clamp(rawDes);
  const overall     = Math.round((seo + performance + ux + design) / 4);

  // ── Score drivers — the single biggest penalty per dimension ─────────────────
  const biggestPenalty = (dim: keyof ScoreData) =>
    selectedPenalties
      .filter(p => p.severity !== 'Pass' && (p.penalises[dim] ?? 0) > 0)
      .sort((a, b) => (b.penalises[dim] ?? 0) - (a.penalises[dim] ?? 0))[0];

  const scoreDrivers = {
    design:      biggestPenalty('design')?.id === 'no-og-tags'
                   ? 'Missing social metadata'
                   : biggestPenalty('design') ? 'Layout inconsistencies detected' : 'Minor visual issues',
    seo:         biggestPenalty('seo')?.id === 'missing-meta'
                   ? `${missingMetaCount} pages unindexable`
                   : biggestPenalty('seo')?.id === 'no-canonical'
                   ? 'Duplicate content risk'
                   : 'Incomplete SEO structure',
    ux:          biggestPenalty('ux')?.id === 'low-mobile'
                   ? `Mobile score ${mobileScore}/100`
                   : biggestPenalty('ux')?.id === 'slow-lcp'
                   ? `${lcpSeconds}s load time`
                   : 'Accessibility gaps',
    performance: biggestPenalty('performance')?.id === 'slow-lcp'
                   ? `LCP ${lcpSeconds}s — ${Math.round((parseFloat(lcpSeconds) / 2.5 - 1) * 100)}% over threshold`
                   : biggestPenalty('performance')?.id === 'render-blocking'
                   ? 'Render-blocking scripts'
                   : 'Unoptimized assets',
  };

  // ── AI commentary — scenario-specific, references real numbers ───────────────
  const aiCommentary = scenario.aiCommentaryOverride(
    domain,
    { design, seo, ux, performance, overall },
    missingMetaCount, missingAltCount, lcpSeconds,
  );
  const topPriority = scenario.topPriorityOverride;
  const auditSummary = scenario.insightTemplate(
    domain,
    { design, seo, ux, performance, overall },
    lcpSeconds, mobileScore,
  );

  // ── Context notes — derived from actual findings ──────────────────────────────
  const contextNotes = [
    `${domain} has ${selectedPenalties.filter(p => p.severity === 'Critical').length} critical issues blocking search visibility`,
    `Core Web Vitals: LCP ${lcpSeconds}s — ${parseFloat(lcpSeconds) > 2.5 ? 'fails' : 'passes'} Google's threshold`,
  ];

  // ── AuditIssue array (for display) ───────────────────────────────────────────
  const issues: AuditIssue[] = selectedPenalties.map(pen => ({
    title: pen.title(stub),
    severity: pen.severity,
    icon: pen.icon,
    color: pen.color,
  }));

  return {
    scores: { design, seo, ux, performance, overall },
    issues,
    issuePenalties: selectedPenalties,
    contextNotes,
    aiCommentary,
    topPriority,
    auditSummary,
    scenarioId: scenario.id,
    lcpSeconds,
    mobileScore,
    accessibilityScore,
    pageCount,
    missingMetaCount,
    missingAltCount,
    dataPoints,
    assetCount,
    scoreDrivers,
  };
}

// Rebuilt scores — each dimension recovers proportionally to what was penalised
function getRebuiltScores(before: ScoreData): ScoreData {
  // Scores recover toward a high target, weighted by how far they fell
  const recover = (v: number, target: number) =>
    Math.min(target, Math.round(v + (target - v) * 0.91));
  const design      = recover(before.design, 95);
  const seo         = recover(before.seo, 97);
  const ux          = recover(before.ux, 94);
  const performance = recover(before.performance, 96);
  return { design, seo, ux, performance, overall: Math.round((design + seo + ux + performance) / 4) };
}

// ─── Animated counter ─────────────────────────────────────────────────────────
function useCountUp(target: number, active: boolean, delay = 0, duration = 1.4) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!active) { setCount(0); return; }
    const t = setTimeout(() => {
      let v = 0;
      const step = target / (duration * 60);
      const timer = setInterval(() => {
        v += step;
        if (v >= target) { setCount(target); clearInterval(timer); }
        else setCount(Math.floor(v));
      }, 1000 / 60);
      return () => clearInterval(timer);
    }, delay);
    return () => clearTimeout(t);
  }, [active, target, delay, duration]);
  return count;
}

// ─── Score gauge ──────────────────────────────────────────────────────────────
function MiniGauge({ label, score, color, active, delay = 0 }: {
  label: string; score: number; color: string; active: boolean; delay?: number;
}) {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    if (active) { const t = setTimeout(() => setStarted(true), delay); return () => clearTimeout(t); }
    else { setStarted(false); return undefined; }
  }, [active, delay]);
  const count = useCountUp(score, started, 0, 1.2);
  const r = 36;
  const circ = 2 * Math.PI * r;
  const offset = circ - (started ? (score / 100) * circ : 0);
  return (
    <div className="flex flex-col items-center gap-1.5">
      <div className="relative w-20 h-20">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 88 88">
          <circle cx="44" cy="44" r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
          <circle cx="44" cy="44" r={r} fill="none" stroke={color} strokeWidth="7"
            strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
            style={{
              transition: 'stroke-dashoffset 1.2s cubic-bezier(0.4,0,0.2,1)',
              filter: `drop-shadow(0 0 8px ${color}90)`,
            }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-base font-bold" style={{ fontFamily: 'monospace', color }}>{count}</span>
        </div>
      </div>
      <span className="text-xs font-semibold text-foreground">{label}</span>
    </div>
  );
}

// ─── Severity badge ───────────────────────────────────────────────────────────
function SBadge({ level }: { level: 'Critical' | 'Medium' | 'Pass' }) {
  const s = {
    Critical: { bg: 'rgba(239,68,68,0.12)', color: '#ef4444', border: 'rgba(239,68,68,0.25)' },
    Medium:   { bg: 'rgba(245,158,11,0.12)', color: '#f59e0b', border: 'rgba(245,158,11,0.25)' },
    Pass:     { bg: 'rgba(16,185,129,0.12)', color: '#10b981', border: 'rgba(16,185,129,0.25)' },
  }[level];
  return (
    <span className="text-xs font-semibold px-2 py-0.5 rounded-full border whitespace-nowrap"
      style={{ background: s.bg, color: s.color, borderColor: s.border }}>{level}</span>
  );
}

// ─── Toast notification ───────────────────────────────────────────────────────
function Toast({ msg, icon: Icon, color }: { msg: string; icon: React.ElementType; color: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -12, scale: 0.95 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -8, scale: 0.95 }}
      transition={{ duration: 0.3, ease: 'easeOut' as const }}
      className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl border mb-4 mx-auto w-fit"
      style={{ background: `${color}12`, borderColor: `${color}30`, color }}
    >
      <Icon size={13} />
      <span className="text-xs font-semibold">{msg}</span>
    </motion.div>
  );
}

// ─── Confetti particles ───────────────────────────────────────────────────────
// ─── TransformReveal — the signature wow moment ───────────────────────────────
// Fires for ~2.4s between rebuild complete and the done screen.
// Full-panel overlay: radial burst → scan-line sweep → score deltas → stamp.
interface TransformRevealProps {
  before: ScoreData;
  after: ScoreData;
  lcpBefore: string;
  lcpAfter: string;
  mobileBefore: number;
  criticalFixed: number;
}

function TransformReveal({ before, after, lcpBefore, lcpAfter, mobileBefore, criticalFixed }: TransformRevealProps) {
  const overallDelta = after.overall - before.overall;
  const lcpImprovement = Math.round((1 - parseFloat(lcpAfter) / parseFloat(lcpBefore)) * 100);

  const metrics = [
    { label: 'Overall', before: before.overall, after: after.overall },
    { label: 'SEO',     before: before.seo,     after: after.seo },
    { label: 'Perf.',   before: before.performance, after: after.performance },
    { label: 'UX',      before: before.ux,      after: after.ux },
  ];

  return (
    <motion.div
      key="transform-reveal"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4, ease: 'easeIn' as const } }}
      transition={{ duration: 0.15 }}
      className="absolute inset-0 z-50 flex flex-col items-center justify-center rounded-2xl overflow-hidden"
      style={{ background: '#07091a' }}
    >
      {/* Radial burst — expands from center */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 3.5, opacity: [0, 0.28, 0] }}
        transition={{ duration: 1.0, ease: 'easeOut' as const, delay: 0.04 }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 50%, #6366F1 0%, transparent 65%)',
          transformOrigin: '50% 50%',
        }}
      />
      {/* Secondary purple burst */}
      <motion.div
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 2.6, opacity: [0, 0.18, 0] }}
        transition={{ duration: 1.2, ease: 'easeOut' as const, delay: 0.16 }}
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(circle at 50% 50%, #a763f1 0%, transparent 60%)',
          transformOrigin: '50% 50%',
        }}
      />

      {/* Scan-line sweep — single horizontal line sweeping top→bottom */}
      <motion.div
        initial={{ top: '-2px', opacity: 1 }}
        animate={{ top: '102%', opacity: 0.4 }}
        transition={{ duration: 0.65, ease: 'easeIn' as const, delay: 0.06 }}
        className="absolute left-0 right-0 h-px pointer-events-none"
        style={{
          background: 'linear-gradient(90deg, transparent 0%, #6366F1 30%, #a763f1 70%, transparent 100%)',
          boxShadow: '0 0 14px 3px rgba(99,102,241,0.7)',
        }}
      />

      {/* Content — staggered in after burst */}
      <div className="relative z-10 flex flex-col items-center px-8 text-center">

        {/* Check icon — springs in */}
        <motion.div
          initial={{ scale: 0, rotate: -20 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 300, damping: 16, delay: 0.24 }}
          className="mb-4 flex items-center justify-center rounded-full"
          style={{
            width: 68, height: 68,
            background: 'linear-gradient(135deg, #6366F1, #a763f1)',
            boxShadow: '0 0 0 14px rgba(99,102,241,0.09), 0 0 56px rgba(99,102,241,0.5)',
          }}
        >
          <CheckCircle2 size={32} className="text-white" strokeWidth={2.5} />
        </motion.div>

        {/* Label + headline */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 0.44 }}
          className="text-xs font-bold tracking-widest uppercase mb-1.5"
          style={{ color: '#818cf8', letterSpacing: '0.14em' }}
        >
          Transformation Complete
        </motion.p>
        <motion.h2
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.52 }}
          className="font-bold text-white mb-1"
          style={{ fontSize: '2.6rem', lineHeight: 1.1 }}
        >
          +{overallDelta}
          <span className="text-xl font-semibold ml-1" style={{ color: '#818cf8' }}>pts</span>
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.35, delay: 0.62 }}
          className="text-sm mb-5"
          style={{ color: '#6b7280' }}
        >
          {criticalFixed} critical issues resolved · {lcpImprovement}% faster load · mobile {mobileBefore} → 97
        </motion.p>

        {/* Score delta pills */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.38, delay: 0.7 }}
          className="flex items-center gap-2 flex-wrap justify-center mb-5"
        >
          {metrics.map((m, i) => (
            <motion.div
              key={m.label}
              initial={{ opacity: 0, scale: 0.75 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 360, damping: 18, delay: 0.76 + i * 0.06 }}
              className="flex flex-col items-center px-3.5 py-2 rounded-xl"
              style={{
                background: 'rgba(99,102,241,0.1)',
                border: '1px solid rgba(99,102,241,0.22)',
                minWidth: 66,
              }}
            >
              <span className="text-xs mb-0.5" style={{ color: '#6b7280' }}>{m.label}</span>
              <div className="flex items-baseline gap-1">
                <span className="text-xs line-through" style={{ color: '#4b5563' }}>{m.before}</span>
                <span className="text-lg font-bold text-white leading-none">{m.after}</span>
              </div>
              <span className="text-xs font-bold mt-0.5" style={{ color: '#10b981' }}>
                +{m.after - m.before}
              </span>
            </motion.div>
          ))}
        </motion.div>

        {/* LCP callout pill */}
        <motion.div
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, delay: 1.06 }}
          className="flex items-center gap-2 px-4 py-2 rounded-full"
          style={{ background: 'rgba(16,185,129,0.07)', border: '1px solid rgba(16,185,129,0.2)' }}
        >
          <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: '#10b981' }} />
          <span className="text-xs font-semibold" style={{ color: '#10b981' }}>
            Page load: {lcpBefore}s → {lcpAfter}s — within Google's threshold
          </span>
        </motion.div>
      </div>

      {/* Bottom stamp */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4, delay: 1.28 }}
        className="absolute bottom-5 flex items-center gap-1.5"
      >
        <Zap size={11} fill="currentColor" style={{ color: '#6366F1' }} />
        <span className="text-xs font-semibold" style={{ color: '#4f46e5' }}>Optimized by ScanoraAI</span>
      </motion.div>
    </motion.div>
  );
}

function Confetti() {
  const particles = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    delay: Math.random() * 0.6,
    color: ['#6366F1', '#a763f1', '#10b981', '#f59e0b', '#818cf8'][Math.floor(Math.random() * 5)],
    size: 4 + Math.random() * 5,
  }));
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden rounded-2xl">
      {particles.map((p) => (
        <motion.div
          key={p.id}
          initial={{ opacity: 1, y: -10, x: `${p.x}%`, rotate: 0, scale: 1 }}
          animate={{ opacity: 0, y: 180, rotate: 360 * (Math.random() > 0.5 ? 1 : -1), scale: 0.5 }}
          transition={{ duration: 1.4 + Math.random() * 0.8, delay: p.delay, ease: 'easeIn' as const }}
          className="absolute top-0 rounded-sm"
          style={{ width: p.size, height: p.size, background: p.color }}
        />
      ))}
    </div>
  );
}

// ─── Data ─────────────────────────────────────────────────────────────────────
// (sample URLs are now derived from SCENARIOS)

// ─── Step indicator ───────────────────────────────────────────────────────────
const STEPS: { key: DemoStep; label: string }[] = [
  { key: 'input', label: 'URL' },
  { key: 'scanning', label: 'Scan' },
  { key: 'results', label: 'Results' },
  { key: 'before-after', label: 'Compare' },
  { key: 'rebuilding', label: 'Rebuild' },
  { key: 'done', label: 'Done' },
];
const STEP_ORDER: DemoStep[] = ['input', 'scanning', 'results', 'before-after', 'rebuilding', 'done'];

function StepIndicator({ current }: { current: DemoStep }) {
  const idx = STEP_ORDER.indexOf(current);
  return (
    <div className="flex items-center justify-center gap-0.5 mb-7">
      {STEPS.map((s, i) => (
        <div key={s.key} className="flex items-center gap-0.5">
          <div className="flex flex-col items-center gap-1">
            <motion.div
              animate={{
                background: i < idx
                  ? 'linear-gradient(135deg,#6366F1,#a763f1)'
                  : i === idx ? 'rgba(99,102,241,0.2)' : 'rgba(255,255,255,0.04)',
                boxShadow: i === idx ? '0 0 12px rgba(99,102,241,0.4)' : 'none',
              }}
              transition={{ duration: 0.3 }}
              className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border"
              style={{
                borderColor: i === idx ? '#6366F1' : i < idx ? 'transparent' : 'rgba(255,255,255,0.08)',
                color: i <= idx ? (i < idx ? '#fff' : '#818cf8') : 'rgba(255,255,255,0.2)',
              }}
            >
              {i < idx ? <CheckCircle2 size={13} /> : i + 1}
            </motion.div>
            <span className="text-xs hidden sm:block"
              style={{ color: i === idx ? '#818cf8' : i < idx ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.18)', fontSize: '10px' }}>
              {s.label}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <motion.div
              animate={{ background: i < idx ? 'linear-gradient(90deg,#6366F1,#a763f1)' : 'rgba(255,255,255,0.08)' }}
              transition={{ duration: 0.4 }}
              className="w-5 h-px mb-4"
            />
          )}
        </div>
      ))}
    </div>
  );
}

// ─── Main DemoModal ───────────────────────────────────────────────────────────
interface DemoModalProps { open: boolean; onClose: () => void; }

export default function DemoModal({ open, onClose }: DemoModalProps) {
  const [step, setStep] = useState<DemoStep>('input');
  const [demoUrl, setDemoUrl] = useState('example.com');
  const [selectedScenario, setSelectedScenario] = useState<ScenarioId | 'auto'>('auto');
  const [scanPhase, setScanPhase] = useState(0);
  const [scanPct, setScanPct] = useState(0);
  const [activeMicroLine, setActiveMicroLine] = useState('');
  const [rebuildPhase, setRebuildPhase] = useState(0);
  const [rebuildPct, setRebuildPct] = useState(0);
  const [activeRebuildMicroLine, setActiveRebuildMicroLine] = useState('');
  const [resultsVisible, setResultsVisible] = useState(false);
  const [inputFocused, setInputFocused] = useState(false);
  const [toast, setToast] = useState<{ msg: string; icon: React.ElementType; color: string } | null>(null);
  const [showConfetti, setShowConfetti] = useState(false);
  const [showTransformReveal, setShowTransformReveal] = useState(false);
  const [auditProfile, setAuditProfile] = useState<AuditProfile | null>(null);
  const [rebuiltScores, setRebuiltScores] = useState<ScoreData | null>(null);
  const [scanDuration, setScanDuration] = useState<string>('');
  const [rebuildDuration, setRebuildDuration] = useState<string>('');
  const [scanTimestamp, setScanTimestamp] = useState<string>('');
  const scanStartRef = useRef<number>(0);
  const rebuildStartRef = useRef<number>(0);
  const scanRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const rebuildRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Demo control state ────────────────────────────────────────────────────────
  const [fastMode, setFastMode] = useState(false);
  const [presenterMode, setPresenterMode] = useState(false);
  const [autoRun, setAutoRun] = useState(false);
  const autoRunRef = useRef(false);
  // Keep ref in sync so setTimeout callbacks can read current value
  useEffect(() => { autoRunRef.current = autoRun; }, [autoRun]);

  // Close on Escape key (only when not mid-scan)
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && step !== 'scanning' && step !== 'rebuilding') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, step, onClose]);

  // ── Scan phases — each message references actual numbers from the profile ─────
  function buildScanPhases(profile: AuditProfile): ScanPhase[] {
    const lcpOver = Math.round((parseFloat(profile.lcpSeconds) / 2.5 - 1) * 100);
    const clsVal  = (seededRand(hashUrl(demoUrl), 12, 38, 13) / 100).toFixed(2);
    const inpMs   = seededRand(hashUrl(demoUrl), 80, 240, 14);
    return [
      {
        msg: `Connecting to ${demoUrl} — initiating deep scan`,
        sub: `Processing ${profile.dataPoints.toLocaleString()} data points across ${profile.pageCount} pages`,
        microLines: [
          'Establishing secure connection...',
          `Fetching ${profile.assetCount} page resources...`,
          `${profile.assetCount} assets received — parsing DOM structure`,
        ],
        pct: 10,
        baseDuration: 480,
      },
      {
        msg: `Visual structure parsed — ${profile.pageCount} pages mapped`,
        sub: 'Typography, spacing, visual hierarchy, contrast ratios',
        microLines: [
          'Parsing HTML document tree...',
          'Evaluating visual hierarchy and spacing consistency...',
          profile.issuePenalties.some(p => p.id === 'no-og-tags')
            ? 'Social metadata absent — Open Graph tags missing'
            : 'Layout inconsistencies detected',
        ],
        pct: 25,
        baseDuration: 560,
      },
      {
        msg: `SEO crawl complete — ${profile.missingMetaCount} of ${profile.pageCount} pages missing metadata`,
        sub: 'Title tags, meta descriptions, schema markup, canonicals',
        microLines: [
          `Crawling ${profile.pageCount} internal pages...`,
          `Found ${profile.missingMetaCount} pages with no meta description`,
          profile.issuePenalties.some(p => p.id === 'no-canonical')
            ? 'No canonical tags detected — duplicate content risk flagged'
            : 'Canonical tags verified across all pages',
        ],
        pct: 42,
        baseDuration: 620,
      },
      {
        msg: `Core Web Vitals measured — LCP ${profile.lcpSeconds}s (${lcpOver > 0 ? `${lcpOver}% over threshold` : 'within threshold'})`,
        sub: 'LCP, INP, CLS, TTFB — Google ranking signals',
        microLines: [
          'Simulating page load on 4G mobile connection...',
          `LCP: ${profile.lcpSeconds}s  ·  CLS: ${clsVal}  ·  INP: ${inpMs}ms`,
          lcpOver > 0
            ? `LCP exceeds Google's 2.5s threshold by ${lcpOver}% — ranking penalty likely`
            : 'Core Web Vitals within acceptable range',
        ],
        pct: 58,
        baseDuration: 700,
      },
      {
        msg: `UX audit — mobile score ${profile.mobileScore}/100, ${profile.missingAltCount} accessibility gaps`,
        sub: 'WCAG 2.1 AA compliance, mobile usability, touch targets',
        microLines: [
          'Testing viewport at 320px, 768px, 1280px...',
          `${profile.missingAltCount} images missing alt text — WCAG 2.1 AA failure`,
          `Mobile layout score: ${profile.mobileScore}/100 — ${profile.mobileScore < 50 ? 'critical issues on small screens' : 'moderate mobile issues detected'}`,
        ],
        pct: 74,
        baseDuration: 580,
      },
      {
        msg: `AI scoring model applied — benchmarking against ${profile.dataPoints.toLocaleString()} patterns`,
        sub: 'Calculating improvement potential per dimension',
        microLines: [
          `Scoring against ${profile.dataPoints.toLocaleString()}+ benchmark patterns...`,
          `SEO: ${profile.scores.seo}/100  ·  Perf: ${profile.scores.performance}/100  ·  UX: ${profile.scores.ux}/100`,
          'Prioritization model complete — report compiling',
        ],
        pct: 90,
        baseDuration: 640,
      },
      {
        msg: 'Analysis complete — audit report ready',
        sub: '',
        microLines: ['Generating audit report...', 'Report ready.'],
        pct: 100,
        baseDuration: 400,
      },
    ];
  }

  function buildRebuildPhases(profile: AuditProfile): RebuildPhase[] {
    const criticals = profile.issues.filter(i => i.severity === 'Critical').length;
    const mediums   = profile.issues.filter(i => i.severity === 'Medium').length;
    const afterLcp  = (parseFloat(profile.lcpSeconds) * 0.27).toFixed(1);
    // Build fix descriptions from the actual selected penalties
    const fixLines = profile.issuePenalties
      .filter(p => p.severity !== 'Pass')
      .map(p => p.fixDescription(profile));

    return [
      {
        msg: `Audit ingested — ${criticals + mediums} issues queued, fix sequence ordered by impact`,
        sub: `${criticals} critical fixes first, then ${mediums} medium optimizations`,
        microLines: [
          `${criticals + mediums} issues parsed and ranked by SEO/performance impact`,
          'Fix sequence: critical → performance → accessibility → SEO metadata',
        ],
        pct: 12,
        baseDuration: 520,
      },
      {
        msg: `Critical fixes applied — ${criticals} blocking issues resolved`,
        sub: fixLines[0] ?? 'Critical issues resolved',
        microLines: [
          fixLines[0] ?? 'Critical issue 1 resolved...',
          fixLines[1] ?? 'Critical issue 2 resolved...',
          `${criticals} critical issues cleared — no more ranking penalties`,
        ],
        pct: 30,
        baseDuration: 640,
      },
      {
        msg: `SEO structure rebuilt — ${profile.missingMetaCount} pages now fully indexable`,
        sub: 'Meta tags written, schema.org injected, Open Graph added, canonicals set',
        microLines: [
          `${profile.missingMetaCount} meta descriptions written from page content...`,
          'schema.org structured data injected — rich snippets now eligible',
          'Open Graph + Twitter Card tags added — social previews will render',
        ],
        pct: 48,
        baseDuration: 660,
      },
      {
        msg: `Performance optimized — LCP reduced from ${profile.lcpSeconds}s to ${afterLcp}s`,
        sub: `${profile.assetCount} assets compressed, scripts deferred, CDN routing enabled`,
        microLines: [
          `${profile.assetCount} assets compressed and lazy-loaded...`,
          `Alt text generated for ${profile.missingAltCount} images...`,
          `Page load: ${profile.lcpSeconds}s → ${afterLcp}s — within Google's threshold`,
        ],
        pct: 64,
        baseDuration: 600,
      },
      {
        msg: `Mobile-first layout rebuilt — score raised from ${profile.mobileScore} to 97`,
        sub: 'WCAG 2.1 AA passed, touch targets corrected, all breakpoints validated',
        microLines: [
          'Responsive breakpoints set at 320px, 768px, 1280px...',
          `Touch targets corrected — mobile score: ${profile.mobileScore} → 97`,
          'WCAG 2.1 AA compliance confirmed — accessibility issues cleared',
        ],
        pct: 80,
        baseDuration: 620,
      },
      {
        msg: 'Quality checks passed — deployment package verified',
        sub: 'All systems green',
        microLines: [
          'Running final validation suite...',
          'Assets bundled and minified for production...',
          'All checks passed — deployment package ready',
        ],
        pct: 94,
        baseDuration: 540,
      },
      {
        msg: 'Site optimized. Ready to launch.',
        sub: '',
        microLines: ['All issues resolved.'],
        pct: 100,
        baseDuration: 300,
      },
    ];
  }

  function showToast(msg: string, icon: React.ElementType, color: string, duration = 2200) {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ msg, icon, color });
    toastRef.current = setTimeout(() => setToast(null), duration);
  }

  useEffect(() => {
    if (open) {
      setStep('input');
      setDemoUrl('example.com');
      setSelectedScenario('auto');
      setScanPhase(0); setScanPct(0); setActiveMicroLine('');
      setRebuildPhase(0); setRebuildPct(0); setActiveRebuildMicroLine('');
      setResultsVisible(false);
      setToast(null);
      setShowConfetti(false);
      setShowTransformReveal(false);
      setAuditProfile(null);
      setRebuiltScores(null);
      setScanDuration('');
      setRebuildDuration('');
      setScanTimestamp('');
    }
    return () => {
      if (scanRef.current) clearTimeout(scanRef.current);
      if (rebuildRef.current) clearTimeout(rebuildRef.current);
      if (toastRef.current) clearTimeout(toastRef.current);
    };
  }, [open]);

  // ── Auto-run: advance before-after → rebuilding automatically ────────────────
  useEffect(() => {
    if (!autoRun) return undefined;
    if (step === 'before-after') {
      const t = setTimeout(() => startRebuild(), fastMode ? 1500 : 4000);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [autoRun, step, fastMode]); // eslint-disable-line react-hooks/exhaustive-deps
  function startScan() {
    const resolvedScenario = selectedScenario === 'auto' ? detectScenario(demoUrl) : selectedScenario;
    const profile = generateAuditProfile(demoUrl, resolvedScenario);
    setAuditProfile(profile);
    setRebuiltScores(getRebuiltScores(profile.scores));
    const phases = buildScanPhases(profile);
    const speed = fastMode ? 0.25 : 1; // fast mode = 4× faster

    setStep('scanning');
    setScanPhase(0); setScanPct(0); setActiveMicroLine('');
    scanStartRef.current = Date.now();

    let accumulated = 0;
    phases.forEach((phase, idx) => {
      const jitter = fastMode ? 0 : Math.random() * 400 - 200;
      accumulated += (phase.baseDuration + jitter) * speed;

      const microDelay1 = accumulated - (phase.baseDuration + jitter) * speed * 0.65;
      const microDelay2 = accumulated - (phase.baseDuration + jitter) * speed * 0.3;
      if (phase.microLines[0]) {
        setTimeout(() => setActiveMicroLine(phase.microLines[0]!), Math.max(0, microDelay1));
      }
      if (phase.microLines[1]) {
        setTimeout(() => setActiveMicroLine(phase.microLines[1]!), Math.max(0, microDelay2));
      }

      const t = setTimeout(() => {
        setScanPhase(idx + 1);
        setScanPct(phase.pct);
        if (phase.microLines[2]) setActiveMicroLine(phase.microLines[2]!);
        if (idx === phases.length - 1) {
          setTimeout(() => {
            const elapsed = ((Date.now() - scanStartRef.current) / 1000).toFixed(1);
            setScanDuration(elapsed);
            setScanTimestamp(new Date().toLocaleTimeString('en-US', { hour12: false }));
            setStep('results');
            setTimeout(() => {
              setResultsVisible(true);
              const criticals = profile.issues.filter(i => i.severity === 'Critical').length;
              showToast(`Issues identified — ${criticals} critical found`, AlertCircle, '#ef4444');
              // Auto-run: advance to before-after after a short pause
              if (autoRunRef.current) {
                setTimeout(() => setStep('before-after'), fastMode ? 1200 : 3500);
              }
            }, 320);
          }, fastMode ? 200 : 700);
        }
      }, accumulated);
      scanRef.current = t;
    });
  }

  function startRebuild() {
    if (!auditProfile) return;
    const phases = buildRebuildPhases(auditProfile);
    const speed = fastMode ? 0.25 : 1;

    setStep('rebuilding');
    setRebuildPhase(0); setRebuildPct(0); setActiveRebuildMicroLine('');
    rebuildStartRef.current = Date.now();

    let accumulated = 0;
    phases.forEach((phase, idx) => {
      const jitter = fastMode ? 0 : Math.random() * 360 - 180;
      accumulated += (phase.baseDuration + jitter) * speed;

      const microDelay1 = accumulated - (phase.baseDuration + jitter) * speed * 0.65;
      const microDelay2 = accumulated - (phase.baseDuration + jitter) * speed * 0.3;
      if (phase.microLines[0]) {
        setTimeout(() => setActiveRebuildMicroLine(phase.microLines[0]!), Math.max(0, microDelay1));
      }
      if (phase.microLines[1]) {
        setTimeout(() => setActiveRebuildMicroLine(phase.microLines[1]!), Math.max(0, microDelay2));
      }

      const t = setTimeout(() => {
        setRebuildPhase(idx + 1);
        setRebuildPct(phase.pct);
        if (phase.microLines[2]) setActiveRebuildMicroLine(phase.microLines[2]!);
        if (idx === phases.length - 1) {
          setTimeout(() => {
            const elapsed = ((Date.now() - rebuildStartRef.current) / 1000).toFixed(1);
            setRebuildDuration(elapsed);
            setShowTransformReveal(true);
            setTimeout(() => {
              setShowTransformReveal(false);
              setStep('done');
              setShowConfetti(true);
              showToast('Optimization complete — site is ready to launch', Sparkles, '#10b981', 3000);
              setTimeout(() => setShowConfetti(false), 2500);
            }, fastMode ? 1400 : 2400);
          }, fastMode ? 200 : 700);
        }
      }, accumulated);
      rebuildRef.current = t;
    });
  }

  function reset() {
    if (scanRef.current) clearTimeout(scanRef.current);
    if (rebuildRef.current) clearTimeout(rebuildRef.current);
    setStep('input');
    setDemoUrl('example.com');
    setSelectedScenario('auto');
    setScanPhase(0); setScanPct(0); setActiveMicroLine('');
    setRebuildPhase(0); setRebuildPct(0); setActiveRebuildMicroLine('');
    setResultsVisible(false);
    setToast(null);
    setShowConfetti(false);
    setShowTransformReveal(false);
    setRebuiltScores(null);
    setScanDuration('');
    setRebuildDuration('');
    setScanTimestamp('');
  }

  // ── Skip helpers — cancel in-flight timers then jump ─────────────────────────
  const skipToResults = useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    // Ensure profile exists
    const resolvedScenario = selectedScenario === 'auto' ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration('—');
    setScanTimestamp(new Date().toLocaleTimeString('en-US', { hour12: false }));
    setStep('results');
    setTimeout(() => {
      setResultsVisible(true);
      const criticals = p.issues.filter(i => i.severity === 'Critical').length;
      showToast(`Issues identified — ${criticals} critical found`, AlertCircle, '#ef4444');
    }, 200);
  }, [auditProfile, demoUrl, selectedScenario]);

  const skipToTransformation = useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    const resolvedScenario = selectedScenario === 'auto' ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration('—');
    setScanTimestamp(new Date().toLocaleTimeString('en-US', { hour12: false }));
    setResultsVisible(true);
    setStep('before-after');
  }, [auditProfile, demoUrl, selectedScenario]);

  const skipToFinal = useCallback(() => {
    if (scanRef.current) clearTimeout(scanRef.current);
    if (rebuildRef.current) clearTimeout(rebuildRef.current);
    const resolvedScenario = selectedScenario === 'auto' ? detectScenario(demoUrl) : selectedScenario;
    const p = auditProfile ?? generateAuditProfile(demoUrl, resolvedScenario);
    if (!auditProfile) {
      setAuditProfile(p);
      setRebuiltScores(getRebuiltScores(p.scores));
    }
    setScanPhase(buildScanPhases(p).length);
    setScanPct(100);
    setScanDuration('—');
    setScanTimestamp(new Date().toLocaleTimeString('en-US', { hour12: false }));
    setRebuildPhase(buildRebuildPhases(p).length);
    setRebuildPct(100);
    setRebuildDuration('—');
    setResultsVisible(true);
    setStep('done');
    setShowConfetti(true);
    showToast('Optimization successful — site is ready!', Sparkles, '#10b981', 3000);
    setTimeout(() => setShowConfetti(false), 2500);
  }, [auditProfile, demoUrl, selectedScenario]);

  // Convenience — safe access to profile with fallback
  const profile = auditProfile ?? generateAuditProfile('example.com');
  const afterScores = rebuiltScores ?? getRebuiltScores(profile.scores);
  const scanPhases = buildScanPhases(profile);
  const rebuildPhases = buildRebuildPhases(profile);

  const fadeUp = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
  };
  const fadeIn = {
    hidden: { opacity: 0 },
    visible: { opacity: 1, transition: { duration: 0.35 } },
  };
  const stagger = { hidden: {}, visible: { transition: { staggerChildren: 0.08 } } };
  const staggerFast = { hidden: {}, visible: { transition: { staggerChildren: 0.055 } } };

  return (
    <>
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: 'rgba(5,7,20,0.92)', backdropFilter: 'blur(12px)' }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 24 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-2xl border"
            style={{
              background: 'linear-gradient(160deg, #0e1020 0%, #0d0f1a 100%)',
              borderColor: presenterMode ? 'rgba(99,102,241,0.45)' : 'rgba(99,102,241,0.22)',
              boxShadow: presenterMode
                ? '0 0 80px rgba(99,102,241,0.22), 0 24px 80px rgba(0,0,0,0.7)'
                : '0 0 60px rgba(99,102,241,0.12), 0 24px 80px rgba(0,0,0,0.6)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {showConfetti && <Confetti />}

            {/* ── TRANSFORM REVEAL — the signature wow moment ──────────────── */}
            <AnimatePresence>
              {showTransformReveal && auditProfile && rebuiltScores && (
                <TransformReveal
                  before={auditProfile.scores}
                  after={rebuiltScores}
                  lcpBefore={auditProfile.lcpSeconds}
                  lcpAfter={(parseFloat(auditProfile.lcpSeconds) * 0.27).toFixed(1)}
                  mobileBefore={auditProfile.mobileScore}
                  criticalFixed={auditProfile.issues.filter(i => i.severity === 'Critical').length}
                />
              )}
            </AnimatePresence>

            {/* ── Modal header ── */}
            <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b"
              style={{ background: 'rgba(13,15,26,0.98)', borderColor: 'rgba(99,102,241,0.12)', backdropFilter: 'blur(8px)' }}>
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center"
                  style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)', boxShadow: '0 0 12px rgba(99,102,241,0.4)' }}>
                  <Zap size={13} className="text-white" fill="white" />
                </div>
                <div>
                  <span className="text-sm font-bold text-foreground">AI Optimization Engine</span>
                  <span className="text-xs text-muted-foreground ml-2">powered by ScanoraAI</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {/* Active mode pills */}
                {fastMode && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b', border: '1px solid rgba(245,158,11,0.25)', fontSize: '10px' }}>
                    ⚡ FAST
                  </span>
                )}
                {presenterMode && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)', fontSize: '10px' }}>
                    ◉ LIVE
                  </span>
                )}
                {autoRun && (
                  <span className="text-xs font-mono px-2 py-0.5 rounded-full font-semibold"
                    style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)', fontSize: '10px' }}>
                    ▶ AUTO
                  </span>
                )}
                <button onClick={onClose} aria-label="Close demo"
                  className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-white/5 transition-all">
                  <X size={16} />
                </button>
              </div>
            </div>

            <div className="px-6 py-6">
              <StepIndicator current={step} />

              {/* Toast */}
              <AnimatePresence>
                {toast && <Toast msg={toast.msg} icon={toast.icon} color={toast.color} />}
              </AnimatePresence>

              <AnimatePresence mode="wait">

                {/* ══ STEP 1: Input ══ */}
                {step === 'input' && (
                  <motion.div key="input" variants={stagger} initial="hidden" animate="visible"
                    exit={{ opacity: 0, y: -14, transition: { duration: 0.22 } }}>

                    <motion.div variants={fadeUp} className="text-center mb-6">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border mb-4 text-xs font-medium"
                        style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>
                        <Star size={10} fill="#818cf8" /> Full transformation demo — audit to rebuild
                      </div>
                      <h2 className="text-2xl font-bold text-foreground mb-2">Enter any website URL</h2>
                      <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                        Our engine checks {engineConfig.signalCount} signals across design, SEO, performance, and UX — then rebuilds it.
                      </p>
                    </motion.div>

                    {/* ── Scenario selector ─────────────────────────────────── */}
                    <motion.div variants={fadeUp} className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                          Site type
                        </span>
                        <span className="text-xs text-muted-foreground italic">
                          {selectedScenario === 'auto' ? 'Auto-detecting from URL' : `Manually selected`}
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-2">
                        {/* Auto option */}
                        <motion.button
                          whileHover={{ scale: 1.03 }}
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setSelectedScenario('auto')}
                          className="relative flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border text-center transition-all"
                          style={{
                            background: selectedScenario === 'auto' ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.02)',
                            borderColor: selectedScenario === 'auto' ? '#6366F1' : 'rgba(255,255,255,0.08)',
                            boxShadow: selectedScenario === 'auto' ? '0 0 12px rgba(99,102,241,0.2)' : 'none',
                          }}>
                          {selectedScenario === 'auto' && (
                            <motion.div layoutId="scenario-ring"
                              className="absolute inset-0 rounded-xl pointer-events-none"
                              style={{ border: '1.5px solid #6366F1' }} />
                          )}
                          <span className="text-base">🤖</span>
                          <span className="text-xs font-semibold leading-tight"
                            style={{ color: selectedScenario === 'auto' ? '#818cf8' : 'hsl(var(--muted-foreground))' }}>
                            Auto
                          </span>
                        </motion.button>
                        {/* Scenario cards */}
                        {(Object.values(SCENARIOS) as SiteScenario[]).map((sc) => (
                          <motion.button
                            key={sc.id}
                            whileHover={{ scale: 1.03 }}
                            whileTap={{ scale: 0.97 }}
                            onClick={() => {
                              setSelectedScenario(sc.id);
                              setDemoUrl(sc.sampleUrl);
                            }}
                            className="relative flex flex-col items-center gap-1.5 px-2 py-3 rounded-xl border text-center transition-all"
                            style={{
                              background: selectedScenario === sc.id ? 'rgba(99,102,241,0.12)' : 'rgba(255,255,255,0.02)',
                              borderColor: selectedScenario === sc.id ? '#6366F1' : 'rgba(255,255,255,0.08)',
                              boxShadow: selectedScenario === sc.id ? '0 0 12px rgba(99,102,241,0.2)' : 'none',
                            }}>
                            {selectedScenario === sc.id && (
                              <motion.div layoutId="scenario-ring"
                                className="absolute inset-0 rounded-xl pointer-events-none"
                                style={{ border: '1.5px solid #6366F1' }} />
                            )}
                            <span className="text-base">{sc.icon}</span>
                            <span className="text-xs font-semibold leading-tight"
                              style={{ color: selectedScenario === sc.id ? '#818cf8' : 'hsl(var(--muted-foreground))' }}>
                              {sc.label}
                            </span>
                          </motion.button>
                        ))}
                      </div>
                      {/* Scenario tagline */}
                      <AnimatePresence mode="wait">
                        {selectedScenario !== 'auto' && (
                          <motion.p
                            key={selectedScenario}
                            initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                            transition={{ duration: 0.2 }}
                            className="text-xs text-muted-foreground mt-2 text-center italic">
                            {SCENARIOS[selectedScenario].tagline}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </motion.div>

                    {/* ── URL input ─────────────────────────────────────────── */}
                    <motion.div variants={fadeUp} className="mb-3">
                      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 block">
                        Website URL
                      </label>
                      <div className="relative">
                        <Globe size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                        <input
                          type="text"
                          value={demoUrl}
                          onChange={(e) => {
                            setDemoUrl(e.target.value);
                            if (selectedScenario !== 'auto') setSelectedScenario('auto');
                          }}
                          onFocus={() => setInputFocused(true)}
                          onBlur={() => setInputFocused(false)}
                          onKeyDown={(e) => e.key === 'Enter' && !e.nativeEvent.isComposing && startScan()}
                          placeholder="example.com"
                          className="w-full pl-9 pr-4 py-3.5 rounded-xl text-sm text-foreground outline-none transition-all"
                          style={{
                            background: 'rgba(255,255,255,0.04)',
                            border: `1.5px solid ${inputFocused ? '#6366F1' : 'rgba(255,255,255,0.1)'}`,
                            boxShadow: inputFocused ? '0 0 0 3px rgba(99,102,241,0.14), 0 0 16px rgba(99,102,241,0.1)' : 'none',
                          }}
                        />
                      </div>
                    </motion.div>

                    {/* Sample URL chips — one per scenario */}
                    <motion.div variants={fadeUp} className="flex flex-wrap items-center gap-2 mb-6">
                      <span className="text-xs text-muted-foreground">Try:</span>
                      {(Object.values(SCENARIOS) as SiteScenario[]).map((sc) => (
                        <motion.button key={sc.id}
                          onClick={() => { setDemoUrl(sc.sampleUrl); setSelectedScenario(sc.id); }}
                          whileHover={{ scale: 1.04, borderColor: '#6366F1' }}
                          whileTap={{ scale: 0.97 }}
                          className="text-xs px-2.5 py-1 rounded-lg border transition-colors flex items-center gap-1"
                          style={{ borderColor: 'rgba(99,102,241,0.2)', color: '#818cf8', background: 'rgba(99,102,241,0.05)' }}>
                          <span>{sc.icon}</span> {sc.sampleLabel}
                        </motion.button>
                      ))}
                    </motion.div>

                    <motion.button
                      variants={fadeUp}
                      whileHover={{ scale: 1.02, boxShadow: '0 0 28px rgba(99,102,241,0.45)' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={startScan}
                      className="w-full py-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2 transition-shadow"
                      style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }}
                    >
                      <Zap size={14} fill="white" /> Run AI Audit <ArrowRight size={14} />
                    </motion.button>

                    <motion.p variants={fadeUp} className="text-center text-xs text-muted-foreground mt-3">
                      Free demo · No signup required · Results in seconds
                    </motion.p>
                  </motion.div>
                )}

                {/* ══ STEP 2: Scanning ══ */}
                {step === 'scanning' && (
                  <motion.div key="scanning"
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.35, ease: 'easeOut' as const }}>

                    {/* System status bar */}
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg mb-5"
                      style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.12)' }}>
                      <div className="flex items-center gap-2">
                        <motion.div
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 1.1, repeat: Infinity }}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: '#6366F1' }} />
                        <span className="text-xs font-mono font-semibold" style={{ color: '#818cf8' }}>
                          AIRO SCAN ENGINE v2.4
                        </span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">
                        {new Date().toLocaleTimeString('en-US', { hour12: false })}
                      </span>
                    </div>

                    <div className="text-center mb-5">
                      <div className="relative w-16 h-16 mx-auto mb-4">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                          style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)' }}>
                          <Loader2 size={28} className="animate-spin" style={{ color: '#6366F1' }} />
                        </div>
                        <motion.div
                          animate={{ scale: [1, 1.6, 1], opacity: [0.3, 0, 0.3] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="absolute inset-0 rounded-2xl"
                          style={{ background: 'rgba(99,102,241,0.15)' }} />
                      </div>
                      <h2 className="text-xl font-bold text-foreground mb-1">Deep scan in progress</h2>
                      <p className="text-sm font-mono" style={{ color: '#818cf8' }}>{demoUrl}</p>

                      {/* Scenario + stats row */}
                      <div className="flex items-center justify-center gap-3 mt-3 flex-wrap">
                        <span className="inline-flex items-center gap-1 text-xs px-2.5 py-1 rounded-full border"
                          style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.2)', color: '#818cf8' }}>
                          <span>{SCENARIOS[profile.scenarioId].icon}</span>
                          {SCENARIOS[profile.scenarioId].label}
                        </span>
                        {[
                          { label: 'signals', value: profile.dataPoints.toLocaleString() },
                          { label: 'pages', value: `${profile.pageCount}` },
                          { label: 'assets', value: `${profile.assetCount}` },
                        ].map((s) => (
                          <div key={s.label} className="flex items-center gap-1">
                            <span className="text-xs font-bold font-mono" style={{ color: '#818cf8' }}>{s.value}</span>
                            <span className="text-xs text-muted-foreground">{s.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Progress bar */}
                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-muted-foreground">Analysis progress</span>
                        <span className="text-xs font-mono font-bold" style={{ color: '#6366F1' }}>{scanPct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                        <motion.div className="h-full rounded-full relative overflow-hidden"
                          animate={{ width: `${scanPct}%` }}
                          transition={{ duration: 0.55, ease: 'easeOut' as const }}
                          style={{ background: 'linear-gradient(90deg,#6366F1,#a763f1)' }}>
                          <motion.div
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' as const }}
                            className="absolute inset-0 w-1/3"
                            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }} />
                        </motion.div>
                      </div>
                    </div>

                    {/* Live micro-feedback ticker */}
                    <AnimatePresence mode="wait">
                      {activeMicroLine && (
                        <motion.div
                          key={activeMicroLine}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.22 }}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg mb-3"
                          style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.1)' }}
                        >
                          <motion.div
                            animate={{ opacity: [1, 0.3, 1] }}
                            transition={{ duration: 0.9, repeat: Infinity }}
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: '#6366F1' }}
                          />
                          <span className="text-xs font-mono" style={{ color: '#818cf8' }}>{activeMicroLine}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    {/* Phase log */}
                    <div className="rounded-xl border p-4 space-y-2.5"
                      style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.1)' }}>
                      {scanPhases.slice(0, Math.max(1, scanPhase)).map((p, i) => (
                        <motion.div key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.28 }}
                          className="flex items-start gap-2.5">
                          <CheckCircle2 size={13} className="mt-0.5 flex-shrink-0" style={{ color: '#10b981' }} />
                          <p className="text-xs font-mono leading-tight" style={{ color: '#10b981' }}>{p.msg}</p>
                        </motion.div>
                      ))}
                      {/* Active phase — shown while in progress */}
                      {scanPhase < scanPhases.length && (
                        <motion.div
                          key={`active-${scanPhase}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.28 }}
                          className="flex items-start gap-2.5">
                          <Loader2 size={13} className="animate-spin mt-0.5 flex-shrink-0" style={{ color: '#6366F1' }} />
                          <div>
                            <p className="text-xs font-mono leading-tight" style={{ color: '#818cf8' }}>
                              {scanPhases[scanPhase]?.msg ?? ''}
                            </p>
                            {scanPhases[scanPhase]?.sub && (
                              <p className="text-xs text-muted-foreground mt-0.5">{scanPhases[scanPhase].sub}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ══ STEP 3: Results ══ */}
                {step === 'results' && (
                  <motion.div key="results" variants={stagger} initial="hidden" animate="visible"
                    exit={{ opacity: 0, y: -14, transition: { duration: 0.22 } }}>

                    {/* Header row */}
                    <motion.div variants={fadeUp} className="mb-4">
                      {/* System completion bar */}
                      <div className="flex items-center justify-between px-3 py-2 rounded-lg mb-4"
                        style={{ background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)' }}>
                        <div className="flex items-center gap-2">
                          <CheckCircle2 size={12} style={{ color: '#10b981' }} />
                          <span className="text-xs font-mono font-semibold" style={{ color: '#10b981' }}>
                            Advanced AI analysis complete
                          </span>
                        </div>
                        <div className="flex items-center gap-2">
                          {scanTimestamp && (
                            <span className="text-xs font-mono text-muted-foreground">{scanTimestamp}</span>
                          )}
                          {scanDuration && (
                            <span className="text-xs font-mono px-2 py-0.5 rounded"
                              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
                              {scanDuration}s
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-xl font-bold text-foreground">Audit Report</h2>
                          <div className="flex items-center gap-2 mt-1">
                            <p className="text-xs font-mono" style={{ color: '#818cf8' }}>{demoUrl}</p>
                            <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border"
                              style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.18)', color: '#818cf8' }}>
                              <span style={{ fontSize: '10px' }}>{SCENARIOS[profile.scenarioId].icon}</span>
                              <span style={{ fontSize: '10px' }}>{SCENARIOS[profile.scenarioId].label}</span>
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                          <span className="text-xs px-2.5 py-1 rounded-full font-semibold"
                            style={{ background: 'rgba(239,68,68,0.1)', color: '#ef4444', border: '1px solid rgba(239,68,68,0.2)' }}>
                            {profile.issues.filter(i => i.severity === 'Critical').length} Critical Issues
                          </span>
                          <span className="text-xs text-muted-foreground">Overall: {profile.scores.overall}/100</span>
                        </div>
                      </div>
                    </motion.div>

                    {/* ── Audit Summary box ─────────────────────────────────────────── */}
                    <motion.div variants={fadeUp}
                      className="rounded-xl border p-4 mb-4 relative overflow-hidden"
                      style={{ background: 'rgba(99,102,241,0.06)', borderColor: 'rgba(99,102,241,0.22)' }}>
                      {/* Subtle glow accent */}
                      <div className="absolute -top-6 -right-6 w-24 h-24 rounded-full pointer-events-none"
                        style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)' }} />
                      <div className="flex items-center gap-2 mb-2.5">
                        <div className="flex items-center justify-center w-5 h-5 rounded-md flex-shrink-0"
                          style={{ background: 'rgba(99,102,241,0.2)' }}>
                          <Sparkles size={11} style={{ color: '#818cf8' }} />
                        </div>
                        <span className="text-xs font-bold uppercase tracking-wider" style={{ color: '#818cf8' }}>
                          Audit Summary
                        </span>
                        <motion.div
                          animate={{ opacity: [1, 0.4, 1] }}
                          transition={{ duration: 2, repeat: Infinity }}
                          className="w-1.5 h-1.5 rounded-full ml-auto"
                          style={{ background: '#6366F1' }} />
                      </div>
                      <p className="text-sm text-foreground leading-relaxed font-medium">
                        {profile.auditSummary}
                      </p>
                    </motion.div>

                    {/* ── Scores with drivers ────────────────────────────────── */}
                    <motion.div variants={fadeUp}
                      className="rounded-xl border p-4 mb-4"
                      style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.12)' }}>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-4">Current Scores</p>
                      <div className="grid grid-cols-4 gap-3 mb-4">
                        <MiniGauge label="Design"  score={profile.scores.design}      color={profile.scores.design < 50 ? '#ef4444' : '#f59e0b'}      active={resultsVisible} delay={0} />
                        <MiniGauge label="SEO"     score={profile.scores.seo}         color={profile.scores.seo < 50 ? '#ef4444' : '#f59e0b'}         active={resultsVisible} delay={150} />
                        <MiniGauge label="UX"      score={profile.scores.ux}          color={profile.scores.ux < 50 ? '#ef4444' : '#f59e0b'}          active={resultsVisible} delay={300} />
                        <MiniGauge label="Perf."   score={profile.scores.performance} color={profile.scores.performance < 50 ? '#ef4444' : '#f59e0b'} active={resultsVisible} delay={450} />
                      </div>
                      {/* Score drivers — what pulled each score down */}
                      <div className="grid grid-cols-2 gap-1.5">
                        {([
                          { label: 'Design', driver: profile.scoreDrivers.design },
                          { label: 'SEO', driver: profile.scoreDrivers.seo },
                          { label: 'UX', driver: profile.scoreDrivers.ux },
                          { label: 'Perf.', driver: profile.scoreDrivers.performance },
                        ] as const).map((d) => (
                          <motion.div key={d.label}
                            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                            transition={{ delay: 0.7 }}
                            className="flex items-center gap-1.5 px-2 py-1.5 rounded-lg"
                            style={{ background: 'rgba(239,68,68,0.04)', border: '1px solid rgba(239,68,68,0.1)' }}>
                            <div className="w-1 h-1 rounded-full flex-shrink-0" style={{ background: '#ef4444' }} />
                            <span className="text-xs text-muted-foreground" style={{ fontSize: '10px' }}>
                              <span className="font-semibold" style={{ color: '#9ca3af' }}>{d.label}:</span> {d.driver}
                            </span>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>

                    {/* ── AI Commentary ──────────────────────────────────────────── */}
                    <motion.div variants={fadeUp} className="rounded-xl border p-4 mb-4"
                      style={{ background: 'rgba(255,255,255,0.015)', borderColor: 'rgba(99,102,241,0.1)' }}>
                      <div className="flex items-center gap-2 mb-3">
                        <Brain size={12} style={{ color: '#818cf8' }} />
                        <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#818cf8' }}>
                          AI Diagnostics
                        </span>
                      </div>
                      <div className="space-y-3">
                        {profile.aiCommentary.map((line, i) => (
                          <motion.div key={i}
                            initial={{ opacity: 0, x: -8 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.35, delay: 0.1 + i * 0.12 }}
                            className="flex items-start gap-2.5">
                            <div className="flex-shrink-0 mt-1 w-4 h-4 rounded flex items-center justify-center"
                              style={{ background: i === 0 ? 'rgba(239,68,68,0.12)' : i === 1 ? 'rgba(245,158,11,0.12)' : 'rgba(99,102,241,0.12)' }}>
                              <div className="w-1.5 h-1.5 rounded-full"
                                style={{ background: i === 0 ? '#ef4444' : i === 1 ? '#f59e0b' : '#6366F1' }} />
                            </div>
                            <p className="text-xs text-muted-foreground leading-relaxed">{line}</p>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>

                    {/* ── Top Priority callout ────────────────────────────────────── */}
                    <motion.div variants={fadeUp}
                      className="flex items-center gap-3 rounded-xl border px-4 py-3 mb-4"
                      style={{ background: 'rgba(245,158,11,0.05)', borderColor: 'rgba(245,158,11,0.2)' }}>
                      <div className="flex-shrink-0 w-6 h-6 rounded-lg flex items-center justify-center"
                        style={{ background: 'rgba(245,158,11,0.15)' }}>
                        <Zap size={12} style={{ color: '#f59e0b' }} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold" style={{ color: '#f59e0b' }}>{profile.topPriority}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Fixing this alone could improve your search ranking within 30 days.
                        </p>
                      </div>
                    </motion.div>

                    {/* ── Issues list ─────────────────────────────────────────────── */}
                    <motion.div variants={staggerFast} className="space-y-2 mb-5">
                      {profile.issues.map((issue, i) => (
                        <motion.div key={i} variants={fadeUp}
                          className="flex items-center justify-between px-4 py-3 rounded-xl border"
                          style={{
                            background: issue.severity === 'Critical' ? 'rgba(239,68,68,0.03)' : 'rgba(255,255,255,0.02)',
                            borderColor: issue.severity === 'Critical' ? 'rgba(239,68,68,0.12)' : 'rgba(99,102,241,0.08)',
                          }}>
                          <div className="flex items-center gap-2.5 min-w-0">
                            <issue.icon size={13} style={{ color: issue.color }} className="flex-shrink-0" />
                            <span className="text-xs text-foreground truncate">{issue.title}</span>
                          </div>
                          <SBadge level={issue.severity} />
                        </motion.div>
                      ))}
                    </motion.div>

                    <motion.button
                      variants={fadeUp}
                      whileHover={{ scale: 1.02, boxShadow: '0 0 24px rgba(99,102,241,0.35)' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setStep('before-after')}
                      className="w-full py-3.5 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }}
                    >
                      See the Transformation <ArrowRight size={14} />
                    </motion.button>
                  </motion.div>
                )}

                {/* ══ STEP 4: Before / After ══ */}
                {step === 'before-after' && (
                  <motion.div key="before-after" variants={stagger} initial="hidden" animate="visible"
                    exit={{ opacity: 0, y: -14, transition: { duration: 0.22 } }}>

                    {/* Header */}
                    <motion.div variants={fadeUp} className="text-center mb-5">
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold mb-3"
                        style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.2)' }}>
                        <Sparkles size={10} /> AI Transformation Report
                      </div>
                      <h2 className="text-xl font-bold text-foreground mb-1">The Transformation</h2>
                      <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
                        Airo restructures layout, improves SEO, and optimizes performance automatically — no developer needed.
                      </p>
                    </motion.div>

                    {/* Before / After column headers */}
                    <motion.div variants={fadeUp} className="grid grid-cols-2 gap-3 mb-3">
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
                        style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.14)' }}>
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: '#ef4444' }} />
                        <span className="text-xs font-semibold text-red-400">Before Optimization</span>
                      </div>
                      <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg"
                        style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)' }}>
                        <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ background: '#10b981' }} />
                        <span className="text-xs font-semibold" style={{ color: '#10b981' }}>After ScanoraAI</span>
                      </div>
                    </motion.div>

                    {/* Metric rows — each row is a before/after comparison */}
                    <motion.div variants={staggerFast} className="space-y-2 mb-4">
                      {[
                        {
                          label: 'SEO Score',
                          icon: TrendingUp,
                          beforeDisplay: `${profile.scores.seo}/100`,
                          afterDisplay: `${afterScores.seo}/100`,
                          delta: `+${Math.round(((afterScores.seo - profile.scores.seo) / profile.scores.seo) * 100)}%`,
                          barBefore: profile.scores.seo,
                          barAfter: afterScores.seo,
                          context: `${profile.missingMetaCount} pages now indexable`,
                        },
                        {
                          label: 'Page Load (LCP)',
                          icon: Clock,
                          beforeDisplay: `${profile.lcpSeconds}s`,
                          afterDisplay: `${(parseFloat(profile.lcpSeconds) * 0.27).toFixed(1)}s`,
                          delta: `${Math.round((1 - 0.27) * 100)}% faster`,
                          barBefore: Math.min(95, Math.round(parseFloat(profile.lcpSeconds) / 6 * 100)),
                          barAfter: Math.round(parseFloat(profile.lcpSeconds) * 0.27 / 6 * 100),
                          context: 'Within Google\'s 2.5s threshold',
                        },
                        {
                          label: 'Mobile Score',
                          icon: Smartphone,
                          beforeDisplay: `${profile.mobileScore}/100`,
                          afterDisplay: `97/100`,
                          delta: `+${97 - profile.mobileScore} pts`,
                          barBefore: profile.mobileScore,
                          barAfter: 97,
                          context: 'Mobile-first layout rebuilt',
                        },
                        {
                          label: 'Accessibility',
                          icon: Shield,
                          beforeDisplay: `${profile.accessibilityScore}/100`,
                          afterDisplay: `${afterScores.ux}/100`,
                          delta: `WCAG 2.1 AA`,
                          barBefore: profile.accessibilityScore,
                          barAfter: afterScores.ux,
                          context: `${profile.missingAltCount} images now have alt text`,
                        },
                        {
                          label: 'Bounce Rate',
                          icon: TrendingUp,
                          beforeDisplay: `${seededRand(hashUrl(demoUrl), 62, 84, 20)}%`,
                          afterDisplay: `${seededRand(hashUrl(demoUrl), 22, 34, 21)}%`,
                          delta: `−${seededRand(hashUrl(demoUrl), 28, 44, 22)}% drop`,
                          barBefore: seededRand(hashUrl(demoUrl), 62, 84, 20),
                          barAfter: seededRand(hashUrl(demoUrl), 22, 34, 21),
                          context: 'Faster load + better UX',
                        },
                        {
                          label: 'Conversion Potential',
                          icon: Zap,
                          beforeDisplay: 'Low',
                          afterDisplay: 'High',
                          delta: `+${seededRand(hashUrl(demoUrl), 38, 52, 23)}% lift`,
                          barBefore: profile.scores.overall,
                          barAfter: Math.min(97, profile.scores.overall + seededRand(hashUrl(demoUrl), 38, 52, 23)),
                          context: 'All critical blockers removed',
                        },
                      ].map((m) => (
                        <motion.div key={m.label} variants={fadeUp}
                          className="rounded-xl border px-4 py-3"
                          style={{ background: 'rgba(255,255,255,0.015)', borderColor: 'rgba(99,102,241,0.1)' }}>
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2">
                              <m.icon size={11} style={{ color: '#818cf8' }} />
                              <span className="text-xs font-semibold text-foreground">{m.label}</span>
                            </div>
                            <span className="text-xs font-bold px-2 py-0.5 rounded-full"
                              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                              {m.delta}
                            </span>
                          </div>
                          {/* Dual progress bars */}
                          <div className="space-y-1.5 mb-1.5">
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-muted-foreground w-14 text-right flex-shrink-0" style={{ fontSize: '10px' }}>
                                {m.beforeDisplay}
                              </span>
                              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                                <div className="h-full rounded-full" style={{ width: `${m.barBefore}%`, background: 'rgba(239,68,68,0.5)' }} />
                              </div>
                              <span className="text-xs text-red-400 w-8 flex-shrink-0" style={{ fontSize: '10px' }}>Before</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold w-14 text-right flex-shrink-0" style={{ fontSize: '10px', color: '#10b981' }}>
                                {m.afterDisplay}
                              </span>
                              <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                                <motion.div className="h-full rounded-full"
                                  initial={{ width: 0 }}
                                  animate={{ width: `${m.barAfter}%` }}
                                  transition={{ duration: 0.9, ease: 'easeOut' as const, delay: 0.2 }}
                                  style={{ background: 'linear-gradient(90deg,#10b981,#6366F1)' }} />
                              </div>
                              <span className="text-xs font-bold w-8 flex-shrink-0" style={{ fontSize: '10px', color: '#10b981' }}>After</span>
                            </div>
                          </div>
                          <p className="text-xs" style={{ color: '#6b7280', fontSize: '10px' }}>{m.context}</p>
                        </motion.div>
                      ))}
                    </motion.div>

                    {/* Summary callout */}
                    <motion.div variants={fadeUp}
                      className="rounded-xl border px-4 py-3 mb-4 flex items-start gap-3"
                      style={{ background: 'rgba(99,102,241,0.05)', borderColor: 'rgba(99,102,241,0.18)' }}>
                      <Sparkles size={14} className="flex-shrink-0 mt-0.5" style={{ color: '#6366F1' }} />
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        ScanoraAI automatically fixes <span className="font-semibold text-foreground">{profile.issues.filter(i => i.severity === 'Critical').length} critical</span> and <span className="font-semibold text-foreground">{profile.issues.filter(i => i.severity === 'Medium').length} medium</span> issues — restructuring layout, rewriting SEO metadata, compressing {profile.missingAltCount} images, and rebuilding for mobile-first performance.
                      </p>
                    </motion.div>

                    <motion.button
                      variants={fadeUp}
                      whileHover={{ scale: 1.02, boxShadow: '0 0 28px rgba(99,102,241,0.4)' }}
                      whileTap={{ scale: 0.98 }}
                      onClick={startRebuild}
                      className="w-full py-4 rounded-xl text-sm font-bold text-white flex items-center justify-center gap-2"
                      style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }}
                    >
                      <Rocket size={14} /> Rebuild with ScanoraAI
                    </motion.button>
                  </motion.div>
                )}

                {/* ══ STEP 5: Rebuilding ══ */}
                {step === 'rebuilding' && (
                  <motion.div key="rebuilding"
                    initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -14 }}
                    transition={{ duration: 0.35, ease: 'easeOut' as const }}>

                    {/* System status bar */}
                    <div className="flex items-center justify-between px-3 py-2 rounded-lg mb-5"
                      style={{ background: 'rgba(167,99,241,0.06)', border: '1px solid rgba(167,99,241,0.14)' }}>
                      <div className="flex items-center gap-2">
                        <motion.div
                          animate={{ opacity: [1, 0.3, 1] }}
                          transition={{ duration: 0.9, repeat: Infinity }}
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ background: '#a763f1' }} />
                        <span className="text-xs font-mono font-semibold" style={{ color: '#c084fc' }}>
                          AIRO OPTIMIZATION MODEL APPLIED
                        </span>
                      </div>
                      <span className="text-xs font-mono text-muted-foreground">
                        {rebuildPct}% complete
                      </span>
                    </div>

                    <div className="text-center mb-5">
                      <div className="relative w-16 h-16 mx-auto mb-4">
                        <div className="w-16 h-16 rounded-2xl flex items-center justify-center"
                          style={{
                            background: 'linear-gradient(135deg,rgba(99,102,241,0.18),rgba(167,99,241,0.12))',
                            border: '1px solid rgba(99,102,241,0.3)',
                            boxShadow: '0 0 24px rgba(99,102,241,0.2)',
                          }}>
                          <Rocket size={26} style={{ color: '#a763f1' }} />
                        </div>
                        <motion.div
                          animate={{ scale: [1, 1.5, 1], opacity: [0.35, 0, 0.35] }}
                          transition={{ duration: 1.8, repeat: Infinity }}
                          className="absolute inset-0 rounded-2xl"
                          style={{ background: 'rgba(99,102,241,0.18)' }} />
                      </div>
                      <h2 className="text-xl font-bold text-foreground mb-1">AI Rebuild in Progress</h2>
                      <p className="text-xs font-mono" style={{ color: '#818cf8' }}>{demoUrl}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        Every issue resolved. Performance maximized. Ready to launch.
                      </p>
                    </div>

                    <div className="mb-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-muted-foreground">Rebuild progress</span>
                        <span className="text-xs font-mono font-bold" style={{ color: '#a763f1' }}>{rebuildPct}%</span>
                      </div>
                      <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
                        <motion.div className="h-full rounded-full relative overflow-hidden"
                          animate={{ width: `${rebuildPct}%` }}
                          transition={{ duration: 0.55, ease: 'easeOut' as const }}
                          style={{ background: 'linear-gradient(90deg,#a763f1,#6366F1)' }}>
                          <motion.div
                            animate={{ x: ['-100%', '200%'] }}
                            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' as const }}
                            className="absolute inset-0 w-1/3"
                            style={{ background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)' }} />
                        </motion.div>
                      </div>
                    </div>

                    {/* Live micro-feedback ticker */}
                    <AnimatePresence mode="wait">
                      {activeRebuildMicroLine && (
                        <motion.div
                          key={activeRebuildMicroLine}
                          initial={{ opacity: 0, y: 4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          transition={{ duration: 0.22 }}
                          className="flex items-center gap-2 px-3 py-2 rounded-lg mb-3"
                          style={{ background: 'rgba(167,99,241,0.06)', border: '1px solid rgba(167,99,241,0.12)' }}
                        >
                          <motion.div
                            animate={{ opacity: [1, 0.3, 1] }}
                            transition={{ duration: 0.9, repeat: Infinity }}
                            className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                            style={{ background: '#a763f1' }}
                          />
                          <span className="text-xs font-mono" style={{ color: '#c084fc' }}>{activeRebuildMicroLine}</span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="rounded-xl border p-4 space-y-2.5"
                      style={{ background: 'rgba(99,102,241,0.03)', borderColor: 'rgba(99,102,241,0.12)' }}>
                      {rebuildPhases.slice(0, Math.max(0, rebuildPhase)).map((p, i) => (
                        <motion.div key={i}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.28 }}
                          className="flex items-start gap-2.5">
                          <CheckCircle2 size={13} className="mt-0.5 flex-shrink-0" style={{ color: '#10b981' }} />
                          <p className="text-xs font-mono leading-tight" style={{ color: '#10b981' }}>{p.msg}</p>
                        </motion.div>
                      ))}
                      {/* Active rebuild phase */}
                      {rebuildPhase < rebuildPhases.length && (
                        <motion.div
                          key={`rb-active-${rebuildPhase}`}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ duration: 0.28 }}
                          className="flex items-start gap-2.5">
                          <Loader2 size={13} className="animate-spin mt-0.5 flex-shrink-0" style={{ color: '#a763f1' }} />
                          <div>
                            <p className="text-xs font-mono leading-tight" style={{ color: '#c084fc' }}>
                              {rebuildPhases[rebuildPhase]?.msg ?? ''}
                            </p>
                            {rebuildPhases[rebuildPhase]?.sub && (
                              <p className="text-xs text-muted-foreground mt-0.5">{rebuildPhases[rebuildPhase].sub}</p>
                            )}
                          </div>
                        </motion.div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* ══ STEP 6: Done ══ */}
                {step === 'done' && (
                  <motion.div key="done" variants={stagger} initial="hidden" animate="visible"
                    exit={{ opacity: 0, transition: { duration: 0.2 } }}>

                    {/* ── System completion bar ──────────────────────────────── */}
                    <motion.div variants={fadeUp}
                      className="flex items-center justify-between px-3 py-2 rounded-lg mb-4"
                      style={{ background: 'rgba(16,185,129,0.06)', border: '1px solid rgba(16,185,129,0.18)' }}>
                      <div className="flex items-center gap-2">
                        <motion.div
                          initial={{ scale: 0 }} animate={{ scale: 1 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 15 }}>
                          <CheckCircle2 size={13} style={{ color: '#10b981' }} />
                        </motion.div>
                        <span className="text-xs font-mono font-semibold" style={{ color: '#10b981' }}>
                          AIRO OPTIMIZATION COMPLETE — SITE READY TO LAUNCH
                        </span>
                      </div>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        {scanDuration && rebuildDuration && (
                          <span className="text-xs font-mono text-muted-foreground hidden sm:block">
                            scan {scanDuration}s · rebuild {rebuildDuration}s
                          </span>
                        )}
                        {rebuildDuration && (
                          <span className="text-xs font-mono px-2 py-0.5 rounded"
                            style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981' }}>
                            {rebuildDuration}s
                          </span>
                        )}
                      </div>
                    </motion.div>

                    {/* ── Hero moment ────────────────────────────────────────── */}
                    <motion.div variants={fadeUp} className="text-center mb-5 relative">
                      {/* Ambient glow behind icon */}
                      <div className="absolute inset-0 flex items-start justify-center pointer-events-none" style={{ top: 0 }}>
                        <div className="w-32 h-32 rounded-full"
                          style={{ background: 'radial-gradient(circle, rgba(99,102,241,0.18) 0%, transparent 70%)' }} />
                      </div>
                      <motion.div
                        initial={{ scale: 0, rotate: -15 }}
                        animate={{ scale: 1, rotate: 0 }}
                        transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 0.08 }}
                        className="relative flex items-center justify-center mx-auto mb-3"
                        style={{
                          width: 72, height: 72,
                          background: 'linear-gradient(135deg,#6366F1,#a763f1)',
                          borderRadius: '50%',
                          boxShadow: '0 0 48px rgba(99,102,241,0.55), 0 0 96px rgba(99,102,241,0.18)',
                        }}>
                        <Sparkles size={30} className="text-white" />
                        {/* Orbiting ring */}
                        <motion.div
                          animate={{ rotate: 360 }}
                          transition={{ duration: 8, repeat: Infinity, ease: 'linear' as const }}
                          className="absolute inset-0 rounded-full"
                          style={{ border: '1.5px dashed rgba(99,102,241,0.35)' }} />
                      </motion.div>
                      <motion.h2
                        initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.22 }}
                        className="text-2xl font-bold text-foreground mb-1">
                        Ready to Launch
                      </motion.h2>
                      <motion.p
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                        transition={{ delay: 0.32 }}
                        className="text-sm text-muted-foreground max-w-xs mx-auto">
                        Every issue resolved. Performance maximized. Your site is production-ready.
                      </motion.p>
                    </motion.div>

                    {/* ── Score transformation — before vs after ─────────────── */}
                    <motion.div variants={fadeUp}
                      className="rounded-xl border p-4 mb-3 relative overflow-hidden"
                      style={{ background: 'rgba(16,185,129,0.03)', borderColor: 'rgba(16,185,129,0.18)', boxShadow: '0 0 28px rgba(16,185,129,0.06)' }}>
                      <div className="absolute -top-8 -right-8 w-28 h-28 rounded-full pointer-events-none"
                        style={{ background: 'radial-gradient(circle, rgba(16,185,129,0.1) 0%, transparent 70%)' }} />
                      <div className="flex items-center justify-between mb-3">
                        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Score Transformation</p>
                        <motion.span
                          initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }}
                          transition={{ delay: 0.45 }}
                          className="text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1"
                          style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)' }}>
                          <TrendingUp size={10} /> Production ready
                        </motion.span>
                      </div>
                      {/* Delta rows */}
                      <div className="space-y-2">
                        {([
                          { label: 'Design',      before: profile.scores.design,      after: afterScores.design },
                          { label: 'SEO',         before: profile.scores.seo,         after: afterScores.seo },
                          { label: 'UX',          before: profile.scores.ux,          after: afterScores.ux },
                          { label: 'Performance', before: profile.scores.performance, after: afterScores.performance },
                        ] as const).map((row, i) => {
                          const delta = row.after - row.before;
                          const pct   = Math.round((delta / row.before) * 100);
                          return (
                            <motion.div key={row.label}
                              initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: 0.3 + i * 0.08 }}
                              className="flex items-center gap-3">
                              <span className="text-xs text-muted-foreground w-20 flex-shrink-0">{row.label}</span>
                              <div className="flex-1 relative h-4 rounded-full overflow-hidden"
                                style={{ background: 'rgba(255,255,255,0.04)' }}>
                                {/* Before bar */}
                                <div className="absolute inset-y-0 left-0 rounded-full"
                                  style={{ width: `${row.before}%`, background: 'rgba(239,68,68,0.25)' }} />
                                {/* After bar — animates in */}
                                <motion.div
                                  className="absolute inset-y-0 left-0 rounded-full"
                                  initial={{ width: `${row.before}%` }}
                                  animate={{ width: `${row.after}%` }}
                                  transition={{ duration: 0.9, delay: 0.5 + i * 0.1, ease: 'easeOut' as const }}
                                  style={{ background: 'linear-gradient(90deg,#10b981,#34d399)' }} />
                              </div>
                              <div className="flex items-center gap-1.5 flex-shrink-0 w-24 justify-end">
                                <span className="text-xs text-muted-foreground line-through">{row.before}</span>
                                <span className="text-xs font-bold" style={{ color: '#10b981' }}>{row.after}</span>
                                <span className="text-xs font-semibold px-1.5 py-0.5 rounded"
                                  style={{ background: 'rgba(16,185,129,0.12)', color: '#10b981', fontSize: '10px' }}>
                                  +{pct}%
                                </span>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </motion.div>

                    {/* ── Resolved issues checklist — with fix descriptions ──── */}
                    <motion.div variants={fadeUp}
                      className="rounded-xl border p-4 mb-3"
                      style={{ background: 'rgba(255,255,255,0.015)', borderColor: 'rgba(99,102,241,0.1)' }}>
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">What Was Fixed</p>
                      <div className="space-y-2.5">
                        {profile.issuePenalties.map((pen, i) => (
                          <motion.div key={i}
                            initial={{ opacity: 0, x: -6 }} animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 + i * 0.07 }}
                            className="flex items-start gap-2.5">
                            <motion.div
                              initial={{ scale: 0 }} animate={{ scale: 1 }}
                              transition={{ type: 'spring', stiffness: 400, damping: 14, delay: 0.25 + i * 0.07 }}
                              className="flex-shrink-0 w-4 h-4 rounded-full flex items-center justify-center mt-0.5"
                              style={{ background: 'rgba(16,185,129,0.15)' }}>
                              <CheckCircle2 size={10} style={{ color: '#10b981' }} />
                            </motion.div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs text-foreground leading-snug">
                                {pen.fixDescription(profile)}
                              </p>
                              {pen.severity !== 'Pass' && (
                                <p className="text-xs mt-0.5 truncate" style={{ color: '#6b7280', fontSize: '10px' }}>
                                  was: {pen.title(profile)}
                                </p>
                              )}
                            </div>
                            <span className="text-xs font-semibold flex-shrink-0"
                              style={{ color: '#10b981', fontSize: '10px' }}>Fixed</span>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>

                    {/* ── Rebuilt site preview mockup ────────────────────────── */}
                    <motion.div variants={fadeIn}
                      className="rounded-xl border overflow-hidden mb-4"
                      style={{ borderColor: 'rgba(99,102,241,0.28)', boxShadow: '0 0 36px rgba(99,102,241,0.14)' }}>
                      {/* Browser chrome */}
                      <div className="px-3 py-2 flex items-center gap-2 border-b"
                        style={{ background: 'rgba(0,0,0,0.4)', borderColor: 'rgba(99,102,241,0.14)' }}>
                        <div className="flex gap-1.5">
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(239,68,68,0.45)' }} />
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(245,158,11,0.45)' }} />
                          <div className="w-2.5 h-2.5 rounded-full" style={{ background: 'rgba(16,185,129,0.45)' }} />
                        </div>
                        <div className="flex-1 h-5 rounded-md flex items-center px-2.5"
                          style={{ background: 'rgba(255,255,255,0.05)' }}>
                          <Globe size={9} className="text-muted-foreground mr-1.5" />
                          <span className="text-xs text-muted-foreground font-mono">{demoUrl}</span>
                          <ExternalLink size={9} className="ml-auto text-muted-foreground" />
                        </div>
                        <div className="flex items-center gap-1 px-2 py-0.5 rounded flex-shrink-0"
                          style={{ background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.22)' }}>
                          <motion.div animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }}
                            className="w-1.5 h-1.5 rounded-full" style={{ background: '#10b981' }} />
                          <span className="font-mono font-bold" style={{ color: '#10b981', fontSize: '9px' }}>LIVE</span>
                        </div>
                      </div>
                      {/* Page content skeleton */}
                      <div className="p-4 space-y-3" style={{ background: '#07091a' }}>
                        {/* Nav */}
                        <div className="flex items-center justify-between">
                          <div className="w-16 h-3 rounded" style={{ background: 'rgba(99,102,241,0.55)' }} />
                          <div className="flex gap-2 items-center">
                            {[1,2,3].map(i => <div key={i} className="w-9 h-2.5 rounded" style={{ background: 'rgba(255,255,255,0.07)' }} />)}
                            <div className="w-14 h-6 rounded" style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }} />
                          </div>
                        </div>
                        {/* Hero */}
                        <div className="rounded-xl p-4 space-y-2.5"
                          style={{ background: 'linear-gradient(135deg,rgba(99,102,241,0.14),rgba(167,99,241,0.07))' }}>
                          <div className="w-2/3 h-4 rounded" style={{ background: 'rgba(255,255,255,0.22)' }} />
                          <div className="w-full h-2 rounded" style={{ background: 'rgba(255,255,255,0.09)' }} />
                          <div className="w-5/6 h-2 rounded" style={{ background: 'rgba(255,255,255,0.06)' }} />
                          <div className="flex gap-2 mt-1">
                            <div className="w-20 h-7 rounded" style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }} />
                            <div className="w-16 h-7 rounded border" style={{ borderColor: 'rgba(99,102,241,0.35)' }} />
                          </div>
                        </div>
                        {/* Cards */}
                        <div className="grid grid-cols-3 gap-2">
                          {[1,2,3].map(i => (
                            <div key={i} className="rounded-lg p-3 space-y-2 border"
                              style={{ background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(99,102,241,0.12)' }}>
                              <div className="w-6 h-6 rounded" style={{ background: 'rgba(99,102,241,0.22)' }} />
                              <div className="h-2 rounded w-full" style={{ background: 'rgba(255,255,255,0.09)' }} />
                              <div className="h-2 rounded w-3/4" style={{ background: 'rgba(255,255,255,0.05)' }} />
                            </div>
                          ))}
                        </div>
                        {/* Status chips */}
                        <div className="flex flex-wrap gap-1.5 pt-0.5">
                          {[
                            `SEO score ${afterScores.seo}/100`,
                            `${profile.lcpSeconds.replace(/\.\d$/, '.1')}s → 1.1s load`,
                            'Mobile-ready',
                            'WCAG 2.1 AA',
                          ].map(t => (
                            <span key={t} className="text-xs px-2 py-0.5 rounded-full flex items-center gap-1"
                              style={{ background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.2)' }}>
                              <CheckCircle2 size={9} /> {t}
                            </span>
                          ))}
                        </div>
                      </div>
                    </motion.div>

                    {/* ── CTAs ───────────────────────────────────────────────── */}
                    <motion.div variants={fadeUp} className="space-y-2.5">
                      <motion.a
                        href="/"
                        whileHover={{ scale: 1.02, boxShadow: '0 0 48px rgba(99,102,241,0.6)' }}
                        whileTap={{ scale: 0.98 }}
                        className="w-full py-4 rounded-xl font-bold text-white flex items-center justify-center gap-2 transition-shadow"
                        style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)', fontSize: '15px' }}>
                        <Rocket size={15} /> Rebuild My Site with ScanoraAI
                      </motion.a>
                      <button onClick={reset}
                        className="w-full py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground border transition-all hover:border-indigo-500/40"
                        style={{ borderColor: 'rgba(99,102,241,0.15)' }}>
                        Audit another site
                      </button>
                    </motion.div>

                  </motion.div>
                )}

              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>

    {/* ── Demo Controls — always rendered when modal is open ─────────────────── */}
    <AnimatePresence>
      {open && (
        <DemoControls
          currentStep={step}
          fastMode={fastMode}
          presenterMode={presenterMode}
          autoRun={autoRun}
          onToggleFastMode={() => setFastMode(v => !v)}
          onTogglePresenterMode={() => setPresenterMode(v => !v)}
          onToggleAutoRun={() => setAutoRun(v => !v)}
          onSkipToResults={skipToResults}
          onSkipToTransformation={skipToTransformation}
          onSkipToFinal={skipToFinal}
          onRestart={reset}
        />
      )}
    </AnimatePresence>
    </>
  );
}
