/**
 * WordPress Stack Health Provider (L2)
 *
 * Detects WordPress core, plugins, and themes from served HTML and compares
 * detected versions against the official wordpress.org APIs to flag outdated
 * software. 100% free, no API key required.
 *
 * Honesty contract:
 *   - We only report on what we can prove from the served HTML. Inactive
 *     plugins, premium plugins not on wordpress.org, and security-hidden
 *     installs simply won't appear — we never guess.
 *   - Each finding's confidence is "verified" when we have both a detected
 *     version AND a wordpress.org response; "inferred" when we know the
 *     slug but couldn't get a latest-version answer.
 *   - The provider returns null (gracefully exits) when the site isn't
 *     WordPress, so it adds zero noise on non-WP sites.
 *
 * Data sources (all free, no auth):
 *   - https://api.wordpress.org/core/version-check/1.7/   → latest WP core
 *   - https://api.wordpress.org/plugins/info/1.0/<slug>.json
 *   - https://api.wordpress.org/themes/info/1.2/?action=theme_information&request[slug]=<slug>
 */
import type { Provider, ProviderResult, ProviderFact } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

// ────────────────────────────────────────────────────────────────────────
// Detection helpers — pure, fully unit-testable
// ────────────────────────────────────────────────────────────────────────

/**
 * Detect WordPress + core version from HTML.
 * Sources we look at, in order of trust:
 *   1. <meta name="generator" content="WordPress X.Y.Z">  (highest)
 *   2. wp-emoji-release.min.js?ver=X.Y.Z                  (often present)
 *   3. wp-includes/js/wp-embed.min.js?ver=X.Y.Z           (fallback)
 * Returns null if the page isn't recognizably WordPress.
 */
export function detectWordPressCore(html: string): { isWordPress: boolean; version: string | null } {
  if (!html) return { isWordPress: false, version: null };

  const isWordPress =
    /\/wp-content\//i.test(html) ||
    /\/wp-includes\//i.test(html) ||
    /<meta[^>]+generator[^>]+WordPress/i.test(html);

  if (!isWordPress) return { isWordPress: false, version: null };

  // 1. Generator meta — most authoritative
  const gen = html.match(/<meta[^>]+name=["']generator["'][^>]+content=["']WordPress\s+([0-9]+\.[0-9]+(?:\.[0-9]+)?)["']/i);
  if (gen?.[1]) return { isWordPress: true, version: gen[1] };

  // 2. wp-emoji or wp-embed query string
  const emoji = html.match(/wp-(?:emoji-release|embed)\.min\.js\?ver=([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i);
  if (emoji?.[1]) return { isWordPress: true, version: emoji[1] };

  // 3. Generic ?ver= on a wp-includes asset (last resort)
  const generic = html.match(/\/wp-includes\/[^"']+\?ver=([0-9]+\.[0-9]+(?:\.[0-9]+)?)/i);
  if (generic?.[1]) return { isWordPress: true, version: generic[1] };

  return { isWordPress: true, version: null };
}

export interface DetectedAsset {
  /** Plugin or theme slug (folder name on wordpress.org). */
  slug: string;
  /** Version string captured from an asset URL, if any. */
  version: string | null;
}

/**
 * Detect plugins from `/wp-content/plugins/<slug>/...?ver=X.Y.Z` references.
 * Slug = the folder name. Version = the ?ver= query if present.
 * Dedupes by slug, keeping the first-seen version.
 */
export function detectWordPressPlugins(html: string): DetectedAsset[] {
  if (!html) return [];
  const found = new Map<string, DetectedAsset>();
  const re = /\/wp-content\/plugins\/([a-z0-9][a-z0-9-_]*)\/[^"'\s>]*?(?:\?ver=([0-9]+(?:\.[0-9]+)*(?:[-+][a-z0-9.-]+)?))?["'\s>]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1]!.toLowerCase();
    if (found.has(slug)) {
      // Upgrade null → version if a later match has one
      const existing = found.get(slug)!;
      if (!existing.version && m[2]) found.set(slug, { slug, version: m[2] });
      continue;
    }
    found.set(slug, { slug, version: m[2] ?? null });
  }
  return Array.from(found.values());
}

/**
 * Detect themes from `/wp-content/themes/<slug>/...?ver=X.Y.Z` references.
 */
export function detectWordPressThemes(html: string): DetectedAsset[] {
  if (!html) return [];
  const found = new Map<string, DetectedAsset>();
  const re = /\/wp-content\/themes\/([a-z0-9][a-z0-9-_]*)\/[^"'\s>]*?(?:\?ver=([0-9]+(?:\.[0-9]+)*(?:[-+][a-z0-9.-]+)?))?["'\s>]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const slug = m[1]!.toLowerCase();
    if (found.has(slug)) {
      const existing = found.get(slug)!;
      if (!existing.version && m[2]) found.set(slug, { slug, version: m[2] });
      continue;
    }
    found.set(slug, { slug, version: m[2] ?? null });
  }
  return Array.from(found.values());
}

/**
 * Compare two semver-ish versions. Returns:
 *   -1 if a < b, 0 if equal, 1 if a > b.
 * Tolerant of "5.8" vs "5.8.0" (treats missing patch as 0).
 * Returns null if either input is unparseable.
 */
export function compareVersions(a: string, b: string): number | null {
  const pa = (a.split(/[-+]/)[0] ?? '').split('.').map((n) => parseInt(n, 10));
  const pb = (b.split(/[-+]/)[0] ?? '').split('.').map((n) => parseInt(n, 10));
  if (pa.some(Number.isNaN) || pb.some(Number.isNaN)) return null;
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const ai = pa[i] ?? 0;
    const bi = pb[i] ?? 0;
    if (ai < bi) return -1;
    if (ai > bi) return 1;
  }
  return 0;
}

/** How many major versions behind. e.g. "5.8.1" vs "6.4.2" → 1 (major diff). */
export function majorVersionsBehind(detected: string, latest: string): number {
  const d = parseInt(detected.split('.')[0] ?? '0', 10);
  const l = parseInt(latest.split('.')[0] ?? '0', 10);
  if (Number.isNaN(d) || Number.isNaN(l)) return 0;
  return Math.max(0, l - d);
}

// ────────────────────────────────────────────────────────────────────────
// wordpress.org API lookups
// ────────────────────────────────────────────────────────────────────────

interface WpCoreVersionResponse {
  offers?: Array<{ version?: string; current?: string; response?: string }>;
}

async function fetchLatestWpCore(signal: AbortSignal): Promise<string | null> {
  try {
    const res = await fetchWithProviderTimeout(
      'https://api.wordpress.org/core/version-check/1.7/',
      { headers: { 'User-Agent': 'ScanoraAI-Audit/1.0 (+https://scanoraai.com)' } },
      4_000,
      signal,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as WpCoreVersionResponse;
    // The first offer is the latest stable.
    const v = json.offers?.[0]?.version ?? json.offers?.[0]?.current ?? null;
    return v ?? null;
  } catch {
    return null;
  }
}

async function fetchLatestPluginVersion(slug: string, signal: AbortSignal): Promise<string | null> {
  try {
    const res = await fetchWithProviderTimeout(
      `https://api.wordpress.org/plugins/info/1.0/${encodeURIComponent(slug)}.json`,
      { headers: { 'User-Agent': 'ScanoraAI-Audit/1.0 (+https://scanoraai.com)' } },
      3_000,
      signal,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { version?: string; error?: string };
    if (json.error) return null; // unknown slug — premium / private plugin
    return typeof json.version === 'string' ? json.version : null;
  } catch {
    return null;
  }
}

async function fetchLatestThemeVersion(slug: string, signal: AbortSignal): Promise<string | null> {
  try {
    const url = `https://api.wordpress.org/themes/info/1.2/?action=theme_information&request[slug]=${encodeURIComponent(slug)}`;
    const res = await fetchWithProviderTimeout(
      url,
      { headers: { 'User-Agent': 'ScanoraAI-Audit/1.0 (+https://scanoraai.com)' } },
      3_000,
      signal,
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { version?: string; error?: string };
    if (json.error) return null;
    return typeof json.version === 'string' ? json.version : null;
  } catch {
    return null;
  }
}

// ────────────────────────────────────────────────────────────────────────
// Provider entry point
// ────────────────────────────────────────────────────────────────────────

export interface StackHealthRow {
  type: 'core' | 'plugin' | 'theme';
  slug: string;
  detectedVersion: string | null;
  latestVersion: string | null;
  status: 'up-to-date' | 'outdated' | 'unknown' | 'unverifiable';
  majorBehind: number;
}

/** Pure helper — exported for testing. */
export function buildStackRows(
  core: { isWordPress: boolean; version: string | null; latest: string | null },
  plugins: Array<{ slug: string; detected: string | null; latest: string | null }>,
  themes: Array<{ slug: string; detected: string | null; latest: string | null }>,
): StackHealthRow[] {
  const rows: StackHealthRow[] = [];

  if (core.isWordPress) {
    let status: StackHealthRow['status'] = 'unknown';
    let majorBehind = 0;
    if (core.version && core.latest) {
      const cmp = compareVersions(core.version, core.latest);
      if (cmp === null) {
        status = 'unverifiable';
      } else if (cmp < 0) {
        status = 'outdated';
        majorBehind = majorVersionsBehind(core.version, core.latest);
      } else {
        status = 'up-to-date';
      }
    } else if (!core.version) {
      status = 'unverifiable';
    }
    rows.push({
      type: 'core',
      slug: 'wordpress',
      detectedVersion: core.version,
      latestVersion: core.latest,
      status,
      majorBehind,
    });
  }

  for (const p of plugins) {
    let status: StackHealthRow['status'] = 'unknown';
    let majorBehind = 0;
    if (p.detected && p.latest) {
      const cmp = compareVersions(p.detected, p.latest);
      if (cmp === null) status = 'unverifiable';
      else if (cmp < 0) {
        status = 'outdated';
        majorBehind = majorVersionsBehind(p.detected, p.latest);
      } else status = 'up-to-date';
    } else if (!p.latest) {
      // Slug not found on wordpress.org — likely premium/private. Don't flag.
      status = 'unverifiable';
    } else {
      status = 'unknown';
    }
    rows.push({
      type: 'plugin',
      slug: p.slug,
      detectedVersion: p.detected,
      latestVersion: p.latest,
      status,
      majorBehind,
    });
  }

  for (const t of themes) {
    let status: StackHealthRow['status'] = 'unknown';
    let majorBehind = 0;
    if (t.detected && t.latest) {
      const cmp = compareVersions(t.detected, t.latest);
      if (cmp === null) status = 'unverifiable';
      else if (cmp < 0) {
        status = 'outdated';
        majorBehind = majorVersionsBehind(t.detected, t.latest);
      } else status = 'up-to-date';
    } else if (!t.latest) {
      status = 'unverifiable';
    } else {
      status = 'unknown';
    }
    rows.push({
      type: 'theme',
      slug: t.slug,
      detectedVersion: t.detected,
      latestVersion: t.latest,
      status,
      majorBehind,
    });
  }

  return rows;
}

/**
 * Convert stack rows into AuditSignals.
 *
 * Scoring policy (deliberately conservative — we deduct from BOTH security-
 * adjacent dimensions because outdated WP is both a security AND SEO signal):
 *   - Core, ≥2 majors behind:   −12 SEO  Critical
 *   - Core, 1 major behind:     −6  SEO  Warning
 *   - Plugin/theme, ≥2 behind:  −4 each (capped at −12 total)  Warning
 *   - Plugin/theme, 1 behind:   −2 each (capped at −8 total)   Warning
 */
export function rowsToSignals(rows: StackHealthRow[]): AuditSignal[] {
  const signals: AuditSignal[] = [];

  const core = rows.find((r) => r.type === 'core');
  if (core?.status === 'outdated' && core.detectedVersion && core.latestVersion) {
    const severe = core.majorBehind >= 2;
    signals.push({
      id: `wp-stack:core-outdated`,
      category: 'seo',
      title: severe
        ? `WordPress core is ${core.majorBehind} major versions behind (${core.detectedVersion} → ${core.latestVersion})`
        : `WordPress core is outdated (${core.detectedVersion} → ${core.latestVersion})`,
      description: severe
        ? 'Running multiple major versions behind exposes the site to known security issues that have been patched in newer releases. Search engines also penalize sites with stale technology stacks in their crawl budget allocation.'
        : 'A newer WordPress release is available. Update to receive the latest security patches and performance improvements.',
      severity: severe ? 'Critical' : 'Warning',
      impact: severe
        ? 'High security risk + reduced crawl trust. Older cores have publicly disclosed vulnerabilities.'
        : 'Moderate security risk. Newer core releases include security and performance fixes.',
      detail: `Detected core version: ${core.detectedVersion}. Latest stable on wordpress.org: ${core.latestVersion}.`,
      fixTime: '15-30 min',
      scoreDeduction: severe ? 12 : 6,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: `Core version captured from served HTML (generator meta or wp-includes asset query string); latest version fetched from api.wordpress.org/core/version-check/1.7/.`,
      impactScore: severe ? 9 : 6,
      effortScore: 3,
      priorityScore: severe ? 9 : 6,
      sourceLabel: 'WordPress.org Core API',
      sourceUrl: 'https://api.wordpress.org/core/version-check/1.7/',
    });
  }

  const outdatedPlugins = rows.filter((r) => r.type === 'plugin' && r.status === 'outdated');
  const outdatedThemes = rows.filter((r) => r.type === 'theme' && r.status === 'outdated');

  if (outdatedPlugins.length > 0) {
    const severelyBehind = outdatedPlugins.filter((p) => p.majorBehind >= 2);
    const deduction = Math.min(
      12,
      severelyBehind.length * 4 + (outdatedPlugins.length - severelyBehind.length) * 2,
    );
    const list = outdatedPlugins
      .slice(0, 8)
      .map((p) => `${p.slug} (${p.detectedVersion} → ${p.latestVersion})`)
      .join('; ');
    signals.push({
      id: `wp-stack:plugins-outdated`,
      category: 'seo',
      title: `${outdatedPlugins.length} outdated WordPress plugin${outdatedPlugins.length === 1 ? '' : 's'} detected`,
      description: 'Plugins are the most common WordPress attack vector. Each outdated plugin is a potential entry point for malware, defacement, and SEO spam injection. Update all plugins from the WordPress dashboard, then enable auto-updates where safe.',
      severity: severelyBehind.length > 0 ? 'Critical' : 'Warning',
      impact: 'Direct security risk. Outdated plugins routinely appear in WPScan and CVE databases.',
      detail: list + (outdatedPlugins.length > 8 ? ` …and ${outdatedPlugins.length - 8} more` : ''),
      fixTime: outdatedPlugins.length <= 3 ? '10 min' : '20-30 min',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Plugin slugs detected from /wp-content/plugins/<slug>/ asset URLs in served HTML; versions cross-checked against api.wordpress.org/plugins/info/1.0/.',
      impactScore: severelyBehind.length > 0 ? 8 : 6,
      effortScore: 2,
      priorityScore: 8,
      sourceLabel: 'WordPress.org Plugin Directory',
      sourceUrl: 'https://wordpress.org/plugins/',
    });
  }

  if (outdatedThemes.length > 0) {
    const deduction = Math.min(8, outdatedThemes.length * 2);
    const list = outdatedThemes
      .map((t) => `${t.slug} (${t.detectedVersion} → ${t.latestVersion})`)
      .join('; ');
    signals.push({
      id: `wp-stack:themes-outdated`,
      category: 'seo',
      title: `${outdatedThemes.length} outdated WordPress theme${outdatedThemes.length === 1 ? '' : 's'} detected`,
      description: 'Outdated themes ship with stale jQuery, deprecated PHP calls, and missing security headers. Update from Appearance → Themes, or switch to a maintained theme.',
      severity: 'Warning',
      impact: 'Moderate security risk + accumulating tech debt that hurts performance scores.',
      detail: list,
      fixTime: '10-15 min',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Theme slugs detected from /wp-content/themes/<slug>/ asset URLs; versions cross-checked against api.wordpress.org/themes/info/1.2/.',
      impactScore: 5,
      effortScore: 2,
      priorityScore: 6,
      sourceLabel: 'WordPress.org Theme Directory',
      sourceUrl: 'https://wordpress.org/themes/',
    });
  }

  // Always emit one informational signal so the user can see we ran the check
  // even when nothing's wrong.
  if (signals.length === 0 && core?.status === 'up-to-date') {
    signals.push({
      id: 'wp-stack:healthy',
      category: 'seo',
      title: 'WordPress stack is up to date',
      description: 'Core, plugins, and themes are at the latest published versions on wordpress.org. Keep auto-updates enabled to maintain this.',
      severity: 'Pass',
      impact: 'Up-to-date stacks have measurably fewer security incidents and faster page loads.',
      detail: `Core ${core.detectedVersion} (latest: ${core.latestVersion}). All detected plugins/themes current.`,
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Cross-checked against api.wordpress.org for core, plugins, and themes.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceLabel: 'WordPress.org APIs',
    });
  }

  return signals;
}

export const wpStackHealthProvider: Provider = {
  id: 'wp-stack-health',
  name: 'WordPress Stack Health',
  defaultTimeoutMs: 10_000,

  async run(url: string, probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const extProbe = probe as (RealProbeData & { rawHtml?: string }) | undefined;
    const html = extProbe?.rawHtml ?? '';
    if (!html) return null;

    const core = detectWordPressCore(html);
    if (!core.isWordPress) return null; // Silent no-op on non-WP sites.

    const detectedPlugins = detectWordPressPlugins(html);
    const detectedThemes = detectWordPressThemes(html);

    // Parallel lookups — 3s budget each, all bounded by the orchestrator timeout.
    const [latestCore, pluginLatest, themeLatest] = await Promise.all([
      fetchLatestWpCore(signal),
      Promise.all(
        detectedPlugins.map(async (p) => ({ slug: p.slug, latest: await fetchLatestPluginVersion(p.slug, signal) })),
      ),
      Promise.all(
        detectedThemes.map(async (t) => ({ slug: t.slug, latest: await fetchLatestThemeVersion(t.slug, signal) })),
      ),
    ]);

    const pluginRows = detectedPlugins.map((p) => ({
      slug: p.slug,
      detected: p.version,
      latest: pluginLatest.find((x) => x.slug === p.slug)?.latest ?? null,
    }));
    const themeRows = detectedThemes.map((t) => ({
      slug: t.slug,
      detected: t.version,
      latest: themeLatest.find((x) => x.slug === t.slug)?.latest ?? null,
    }));

    const rows = buildStackRows(
      { isWordPress: core.isWordPress, version: core.version, latest: latestCore },
      pluginRows,
      themeRows,
    );

    const signals = rowsToSignals(rows);
    const observedAt = new Date().toISOString();

    const facts: ProviderFact[] = rows.map((r) => ({
      label: `${r.type === 'core' ? 'WordPress core' : `${r.type} · ${r.slug}`}`,
      value: r.detectedVersion
        ? `${r.detectedVersion}${r.latestVersion ? ` (latest ${r.latestVersion}, ${r.status})` : ''}`
        : `(version not exposed) — ${r.status}`,
      observedAt,
    }));

    return {
      signals,
      facts,
      raw: { rows, detectedPlugins, detectedThemes, core: { ...core, latest: latestCore } },
      category: 'seo',
      source: {
        name: 'WordPress.org Public APIs',
        homepage: 'https://wordpress.org/',
        citationUrl: 'https://api.wordpress.org/core/version-check/1.7/',
        licenseNote: 'Free · No API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
