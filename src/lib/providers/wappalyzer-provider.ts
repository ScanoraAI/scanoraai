/**
 * Provider: Wappalyzer technology detection (via simple-wappalyzer)
 *
 * Wappalyzer is the industry-standard technology fingerprinting database,
 * covering 3,000+ technologies across 100+ categories. It identifies CMS,
 * frameworks, analytics, hosting, CDN, databases, programming languages,
 * payment processors, marketing tools, and more.
 *
 * We use `simple-wappalyzer` (MIT, actively maintained) which wraps the last
 * open-source Wappalyzer core (v6) and runs entirely in-process — no network
 * calls, no browser, no API key. It accepts the HTML and headers already
 * captured by the probe and returns detected technologies in ~50ms.
 *
 * Why this matters:
 *   The AI explanation module (Module 8) uses the detected stack to generate
 *   stack-specific fix instructions. "Add lazy loading" becomes:
 *     - WordPress: "Install WP Rocket or add loading='lazy' in functions.php"
 *     - Shopify: "Edit your theme.liquid to add loading='lazy' to img tags"
 *     - Next.js: "Use next/image which lazy-loads by default"
 *   Wappalyzer's 3,000-tech database catches stacks our in-house detector
 *   misses — Contentful, Sanity, Payload, Remix, SolidJS, Qwik, etc.
 *
 * Relationship to tech-detector.ts:
 *   Both providers run in parallel. The orchestrator merges results, with
 *   Wappalyzer taking precedence on name collisions (larger database, better
 *   version extraction). Our in-house detector remains as a fast fallback
 *   for cases where Wappalyzer's patterns don't match.
 *
 * Honesty contract:
 *   - We only report what Wappalyzer explicitly detects (confidence ≥ 50)
 *   - Each detection cites Wappalyzer as the source
 *   - If rawHtml is unavailable and no headers exist, we return null
 *   - We never claim a technology is absent — only that we didn't detect it
 *
 * Verify: https://www.wappalyzer.com/technologies/
 */
import { createRequire } from 'module';
import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';
import type { DetectedTech, TechCategory } from './tech-detector.js';

/** Minimum Wappalyzer confidence (0-100) to include a detection. */
const MIN_CONFIDENCE = 50;

/** Maximum technologies to surface in signals (avoid overwhelming the report). */
const MAX_TECH_SIGNALS = 20;

/** Wappalyzer category slug → our TechCategory */
const CATEGORY_MAP: Record<string, TechCategory> = {
  cms: 'cms',
  blogs: 'cms',
  'e-commerce': 'ecommerce',
  ecommerce: 'ecommerce',
  'online-shop': 'ecommerce',
  'shopping-cart': 'ecommerce',
  framework: 'framework',
  'javascript-frameworks': 'framework',
  'web-frameworks': 'framework',
  'mobile-frameworks': 'framework',
  'static-site-generator': 'framework',
  paas: 'hosting',
  hosting: 'hosting',
  cdn: 'cdn',
  'web-servers': 'server',
  'reverse-proxies': 'server',
  analytics: 'analytics',
  'tag-managers': 'analytics',
  'marketing-automation': 'marketing',
  crm: 'marketing',
  'live-chat': 'marketing',
  'customer-support': 'marketing',
  'programming-languages': 'language',
  databases: 'language',
  'operating-systems': 'language',
  security: 'security',
  captchas: 'security',
  'ddos-protection': 'security',
  'ssl-tls-certificate-authorities': 'security',
};

/** Map a Wappalyzer category slug to our TechCategory. */
function mapCategory(cats: Array<{ slug?: string; name?: string }>): TechCategory {
  for (const cat of cats) {
    const slug = (cat.slug ?? '').toLowerCase();
    if (CATEGORY_MAP[slug]) return CATEGORY_MAP[slug];
    // Fuzzy fallback: check if any key is a substring of the slug
    for (const [key, val] of Object.entries(CATEGORY_MAP)) {
      if (slug.includes(key) || key.includes(slug)) return val;
    }
  }
  return 'framework'; // safe default — better than 'unknown'
}

/** Wappalyzer application shape returned by simple-wappalyzer */
interface WappalyzerApp {
  name: string;
  confidence: number;
  version?: string;
  description?: string;
  website?: string;
  categories?: Array<{ id?: number; slug?: string; name?: string }>;
}

/**
 * Run simple-wappalyzer against the probe data.
 * Returns an array of DetectedTech, or null if nothing detected.
 */
export async function runWappalyzer(
  url: string,
  html: string,
  headers: Record<string, string>,
  statusCode: number,
): Promise<DetectedTech[] | null> {
  if (!html && Object.keys(headers).length === 0) return null;

  try {
    // Dynamic require — simple-wappalyzer is CJS-only
    const _require = createRequire(import.meta.url);
    const wappalyzer = _require('simple-wappalyzer') as (opts: {
      url: string;
      html: string;
      statusCode: number;
      headers: Record<string, string>;
    }) => Promise<WappalyzerApp[] | Record<string, WappalyzerApp>>;

    const raw = await wappalyzer({ url, html, statusCode, headers });

    // simple-wappalyzer returns either an array or an object with numeric keys
    const apps: WappalyzerApp[] = Array.isArray(raw)
      ? raw
      : Object.values(raw as Record<string, WappalyzerApp>);

    if (!apps || apps.length === 0) return null;

    const detected: DetectedTech[] = apps
      .filter((app) => (app.confidence ?? 0) >= MIN_CONFIDENCE)
      .slice(0, MAX_TECH_SIGNALS)
      .map((app) => ({
        name: app.name,
        category: mapCategory(app.categories ?? []),
        confidence: app.confidence >= 90 ? 'high' : app.confidence >= 70 ? 'medium' : 'low',
        ...(app.version && app.version.trim() ? { version: app.version.trim() } : {}),
        evidence: `Wappalyzer: ${app.categories?.map((c) => c.name ?? c.slug).filter(Boolean).join(', ') || 'detected'}`,
      }));

    return detected.length > 0 ? detected : null;
  } catch {
    return null;
  }
}

export const wappalyzerProvider: Provider = {
  id: 'wappalyzer',
  name: 'Wappalyzer',
  defaultTimeoutMs: 10_000, // in-process but database is large; 10s is generous

  async run(url: string, probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();

    const extProbe = probe as (RealProbeData & {
      rawHtml?: string;
      responseHeaders?: Record<string, string>;
      statusCode?: number;
    }) | undefined;

    const html = extProbe?.rawHtml ?? '';
    const headers = extProbe?.responseHeaders ?? {};
    const statusCode = extProbe?.statusCode ?? 200;

    if (!html && Object.keys(headers).length === 0) return null;
    if (signal.aborted) return null;

    const detected = await runWappalyzer(url, html, headers, statusCode);
    if (!detected || detected.length === 0) return null;

    if (signal.aborted) return null;

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    // ── Stack summary signal ─────────────────────────────────────────────
    const cms = detected.find((t) => t.category === 'cms' || t.category === 'ecommerce');
    const frameworks = detected.filter((t) => t.category === 'framework');
    const hosting = detected.find((t) => t.category === 'hosting' || t.category === 'cdn');
    const analytics = detected.filter((t) => t.category === 'analytics');

    const stackParts = [
      cms ? `${cms.name}${cms.version ? ` ${cms.version}` : ''}` : null,
      frameworks.length > 0 ? frameworks.slice(0, 2).map((f) => f.name).join(' + ') : null,
      hosting ? hosting.name : null,
    ].filter(Boolean);

    const stackSummary = stackParts.length > 0
      ? stackParts.join(' · ')
      : detected.slice(0, 3).map((d) => d.name).join(', ');

    signals.push({
      id: 'wappalyzer:stack',
      category: 'seo',
      title: `Stack: ${stackSummary}`,
      description:
        `Wappalyzer identified ${detected.length} technolog${detected.length === 1 ? 'y' : 'ies'} from ${detected.filter((d) => d.confidence === 'high').length} high-confidence fingerprints.` +
        (analytics.length > 0 ? ` Analytics: ${analytics.map((a) => a.name).join(', ')}.` : ''),
      severity: 'Pass',
      impact: 'Stack detection enables stack-specific fix instructions in AI explanations.',
      detail:
        detected.map((d) => `${d.name}${d.version ? ` ${d.version}` : ''} (${d.confidence})`).join(', ') +
        '. Wappalyzer database: 3,000+ technologies. Verify at wappalyzer.com/technologies/',
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Detected by Wappalyzer fingerprint database from HTML and HTTP headers.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceUrl: 'https://www.wappalyzer.com/technologies/',
      sourceLabel: 'Wappalyzer',
    });

    // ── Outdated CMS version signal ──────────────────────────────────────
    // If we detected a CMS with a version, flag it for review.
    // We don't know the latest version, so we note it for manual verification.
    const cmsWithVersion = detected.find(
      (t) => (t.category === 'cms' || t.category === 'ecommerce') && t.version,
    );
    if (cmsWithVersion) {
      signals.push({
        id: `wappalyzer:cms-version:${cmsWithVersion.name.toLowerCase().replace(/\s+/g, '-')}`,
        category: 'seo',
        title: `${cmsWithVersion.name} ${cmsWithVersion.version} detected`,
        description: `Running ${cmsWithVersion.name} ${cmsWithVersion.version}. Verify this is the latest stable release — outdated CMS versions are a common attack vector and may miss performance improvements.`,
        severity: 'Low',
        impact: 'Outdated CMS versions expose known vulnerabilities and miss performance patches.',
        detail: `Detected via Wappalyzer fingerprint. Check ${cmsWithVersion.name} release notes for your version. Verify at wappalyzer.com/technologies/`,
        fixTime: '10-30 min',
        scoreDeduction: 2,
        confidence: 'verified',
        confidenceLabel: 'VERIFIED',
        confidenceReason: `Wappalyzer extracted version from HTML/headers fingerprint.`,
        impactScore: 4,
        effortScore: 3,
        priorityScore: 0,
        sourceUrl: 'https://www.wappalyzer.com/technologies/',
        sourceLabel: 'Wappalyzer',
      });
    }

    return {
      signals,
      facts: [
        { label: 'Technologies detected', value: detected.length, observedAt },
        { label: 'High-confidence detections', value: detected.filter((d) => d.confidence === 'high').length, observedAt },
        ...detected.slice(0, 10).map((d) => ({
          label: d.category.charAt(0).toUpperCase() + d.category.slice(1),
          value: d.name + (d.version ? ` ${d.version}` : ''),
          observedAt,
        })),
      ],
      raw: { detected },
      category: 'seo',
      source: {
        name: 'Wappalyzer',
        homepage: 'https://www.wappalyzer.com',
        citationUrl: 'https://www.wappalyzer.com/technologies/',
        licenseNote: 'Open-source core (GPL-3.0) · 3,000+ technologies · No API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
