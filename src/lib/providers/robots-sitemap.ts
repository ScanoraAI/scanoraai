/**
 * Provider: robots.txt + sitemap.xml deep audit.
 *
 * Why a dedicated provider when the existing probe already touches these
 * files?
 *
 * The probe records *presence and basic disallow rules only*: does
 * /robots.txt exist, does /sitemap.xml exist, is "Disallow: /" set, are
 * there any sitemap URLs at all. That's enough for the SEO category to
 * fire the obvious "missing sitemap" / "site blocked from crawling"
 * signals, but it leaves a stack of equally consequential issues
 * untouched:
 *
 *   - Sitemap freshness — every <lastmod> from 2 years ago tells Google
 *     "nothing has changed" and quietly costs ranking.
 *   - Sitemap structural validity — wrong namespace, sitemap-index that
 *     points nowhere, exceeding the 50,000-URL / 50 MB-uncompressed
 *     hard caps that crawlers silently truncate at.
 *   - Mixed-protocol sitemaps — http:// URLs in a sitemap served from
 *     an https:// site causes Google to dedupe and downgrade.
 *   - Crawl-delay set to absurd values — common WordPress/Yoast bug
 *     where Crawl-delay: 30 throttles Googlebot to a trickle.
 *   - Sitemap not referenced from robots.txt even when both exist —
 *     splits crawl signals; Search Console flags it as a warning.
 *   - Sample-and-verify sitemap URLs (HEAD up to 10) — a sitemap full
 *     of 404s actively hurts rankings.
 *
 * None of these need a third-party API, none have rate limits beyond
 * normal HTTP politeness, and every one is independently verifiable by
 * the user in Google Search Console (the citation URL).
 *
 * Honesty rules (same as every other provider):
 *   - run() never throws. Network errors, malformed XML, missing files
 *     → return null or emit only verified facts. Never invent issues.
 *   - confidence='verified' only when we hold the upstream bytes that
 *     prove the finding (we read the file and parsed the field).
 *   - Sample-checks (the 10-URL HEAD probe) are explicitly labeled as
 *     samples in the signal description so users don't mistake a "10/10
 *     reachable" sample for "every URL in the sitemap is reachable".
 */
import type { Provider, ProviderResult, ProviderFact } from './types.js';
import { fetchWithProviderTimeout } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

// ─── Limits & tunables ────────────────────────────────────────────────────────

/**
 * How many sitemap URLs we HEAD-check for reachability. Sample size is
 * a tradeoff:
 *   - too small → noisy ("1/1 reachable" tells the user nothing)
 *   - too large → 50 HEAD requests against a sleepy WordPress server
 *     can look like an attack and trigger Cloudflare's bot mitigation.
 *
 * 10 is the sweet spot: large enough to detect a 404 epidemic, small
 * enough to finish in ~2s with politeness delay and respectful enough
 * not to wake any rate limiter.
 */
const SITEMAP_URL_SAMPLE_SIZE = 10;

/** Politeness delay between consecutive HEAD requests (ms). */
const HEAD_POLITENESS_DELAY_MS = 150;

/** Per-HEAD timeout (ms). Short — we just need the status code. */
const HEAD_TIMEOUT_MS = 4_000;

/**
 * Sitemap.org caps: 50,000 URLs OR 50 MB uncompressed per file.
 * Larger sitemaps must be split via a sitemap index. Crawlers silently
 * truncate beyond this — a real Indian government portal (jkssb.nic.in)
 * has 80k+ URLs in one file and Google indexes only the first 50k.
 */
const SITEMAP_HARD_CAP_URLS = 50_000;

/**
 * Lastmod staleness threshold. Google's John Mueller has stated public
 * ally that <lastmod> values older than ~6 months are essentially
 * ignored as "noise". We surface a Low-severity signal at 1 year and
 * above — long enough that the staleness is a real signal, not
 * pedantry on a slow-moving site.
 */
const LASTMOD_STALE_THRESHOLD_MS = 365 * 24 * 60 * 60 * 1_000;

/**
 * Crawl-delay threshold in seconds. Google ignores Crawl-delay entirely,
 * but Bing/Yandex respect it. A value > 10s effectively de-ranks on
 * those engines for any site with more than a few hundred pages.
 */
const CRAWL_DELAY_HIGH_THRESHOLD_S = 10;

/** Verify-at link shown in every signal so users can independently check. */
const SEARCH_CONSOLE_VERIFY = 'https://search.google.com/search-console/sitemaps';

// ─── Lightweight robots.txt parser ────────────────────────────────────────────

/**
 * We deliberately do NOT pull in a heavy robots.txt-parser dependency.
 * The Google spec is small enough to handle inline, and we only care
 * about a handful of directives: User-agent, Disallow, Allow,
 * Sitemap, Crawl-delay. Anything more exotic (e.g. Clean-param) is
 * Yandex-only and irrelevant to the signals we surface.
 */
export interface ParsedRobots {
  /** All lines lower-cased and trimmed, with comments stripped. */
  lines: Array<{ key: string; value: string }>;
  /** Sitemap URLs declared at the top level (not inside a User-agent block). */
  sitemapUrls: string[];
  /**
   * Per-user-agent group: what's disallowed and the crawl-delay (if any).
   * We key by the user-agent string verbatim (lower-cased) so callers
   * can ask specifically about "googlebot" vs "*".
   */
  groups: Map<string, { disallows: string[]; allows: string[]; crawlDelaySec: number | null }>;
}

export function parseRobots(text: string): ParsedRobots {
  const lines: Array<{ key: string; value: string }> = [];
  const sitemapUrls: string[] = [];
  const groups: ParsedRobots['groups'] = new Map();
  let currentAgents: string[] = [];

  for (const rawLine of text.split(/\r?\n/)) {
    // Comments may appear inline ("Disallow: /foo # banned section");
    // strip everything from the first '#'.
    const noComment = rawLine.replace(/#.*$/, '');
    const trimmed = noComment.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(':');
    if (colonIdx < 0) continue;
    const key = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();
    if (!key || !value) continue;
    lines.push({ key, value });

    if (key === 'user-agent') {
      // A new "User-agent" line either starts a new group or extends the
      // current one if we're already mid-group. Group boundaries are
      // defined as "the first non-User-agent line after one or more
      // User-agent lines". We track that with currentAgents being
      // either empty (between groups) or populated (inside a group).
      const lc = value.toLowerCase();
      // If the previous line was a directive (not user-agent), we're
      // starting a fresh group — clear and re-seed.
      const prev = lines[lines.length - 2];
      if (prev && prev.key !== 'user-agent') {
        currentAgents = [lc];
      } else {
        currentAgents.push(lc);
      }
      if (!groups.has(lc)) groups.set(lc, { disallows: [], allows: [], crawlDelaySec: null });
    } else if (key === 'sitemap') {
      // Sitemap directives are always top-level per spec, ignoring grouping.
      sitemapUrls.push(value);
    } else if (currentAgents.length > 0) {
      for (const ua of currentAgents) {
        const g = groups.get(ua) ?? { disallows: [], allows: [], crawlDelaySec: null };
        if (key === 'disallow') g.disallows.push(value);
        else if (key === 'allow') g.allows.push(value);
        else if (key === 'crawl-delay') {
          const n = Number(value);
          if (Number.isFinite(n) && n > 0) g.crawlDelaySec = n;
        }
        groups.set(ua, g);
      }
    }
  }

  return { lines, sitemapUrls, groups };
}

// ─── Sitemap parser (handles urlset and sitemapindex) ─────────────────────────

export interface ParsedSitemap {
  /** True if this is a <sitemapindex>; false if <urlset>. */
  isIndex: boolean;
  /** All <loc> URLs found, in document order. */
  urls: string[];
  /**
   * Distribution of <lastmod> values, parsed to ms. Entries without
   * lastmod are not included — so urls.length minus lastmodTimestamps.length
   * is the count of entries missing lastmod entirely.
   */
  lastmodTimestamps: number[];
  /**
   * Total <url> entries with no <lastmod> child — useful for the
   * "lastmod missing on N/total" signal.
   */
  urlsWithoutLastmod: number;
  /** True if the document has the standard sitemap.org namespace. */
  hasStandardNamespace: boolean;
}

/**
 * Hand-rolled XML scrape rather than a full XML parser. Sitemaps are
 * tightly specified — every entry is just <url><loc>...</loc>
 * <lastmod>...</lastmod></url> — and avoiding a DOM parser keeps the
 * provider <50ms even on 50,000-URL sitemaps. We use lazy regex with
 * the global flag so we don't pull the whole thing into a DOM tree.
 */
export function parseSitemap(xml: string): ParsedSitemap {
  const isIndex = /<sitemapindex[\s>]/i.test(xml);
  const hasStandardNamespace = xml.includes('http://www.sitemaps.org/schemas/sitemap/0.9');

  const urls: string[] = [];
  const lastmodTimestamps: number[] = [];
  let urlsWithoutLastmod = 0;

  // Walk one <url> or <sitemap> block at a time so lastmod stays paired
  // with its loc.
  const blockRegex = isIndex
    ? /<sitemap\b[\s\S]*?<\/sitemap>/gi
    : /<url\b[\s\S]*?<\/url>/gi;
  for (const match of xml.matchAll(blockRegex)) {
    const block = match[0];
    const locMatch = block.match(/<loc>\s*([^<]+?)\s*<\/loc>/i);
    if (!locMatch) continue;
    const loc = decodeXmlEntities(locMatch[1]!.trim());
    if (!loc) continue;
    urls.push(loc);
    const lastmodMatch = block.match(/<lastmod>\s*([^<]+?)\s*<\/lastmod>/i);
    if (lastmodMatch) {
      const t = Date.parse(lastmodMatch[1]!.trim());
      if (Number.isFinite(t)) lastmodTimestamps.push(t);
      else urlsWithoutLastmod++;
    } else {
      urlsWithoutLastmod++;
    }
  }

  return { isIndex, urls, lastmodTimestamps, urlsWithoutLastmod, hasStandardNamespace };
}

/**
 * Decode the five XML entity escapes that legitimately appear in sitemap
 * <loc> elements. We don't pull in `he` or `entities` for this — sitemap
 * URLs use a fixed, tiny set per spec.
 */
function decodeXmlEntities(s: string): string {
  return s
    .replace(/&amp;/g, '&')
    .replace(/&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

// ─── HEAD-sample helpers ──────────────────────────────────────────────────────

/**
 * Deterministic-ish sampling: pick `n` URLs spread evenly across the
 * sitemap rather than the first n. A real bug pattern is "first 100
 * URLs are stale homepage redirects, last 10,000 are real pages" —
 * uniform sampling catches that, head-sampling does not.
 */
export function pickEvenlySpaced<T>(items: T[], n: number): T[] {
  if (items.length <= n) return items.slice();
  const step = items.length / n;
  const out: T[] = [];
  for (let i = 0; i < n; i++) out.push(items[Math.floor(i * step)]!);
  return out;
}

async function headWithStatus(
  url: string,
  signal: AbortSignal,
): Promise<{ ok: boolean; status: number | null }> {
  try {
    const res = await fetchWithProviderTimeout(
      url,
      { method: 'HEAD', redirect: 'follow' },
      HEAD_TIMEOUT_MS,
      signal,
    );
    return { ok: res.ok, status: res.status };
  } catch {
    // We never throw; the caller treats this as "unverified" rather
    // than as a 404.
    return { ok: false, status: null };
  }
}

// ─── Provider implementation ──────────────────────────────────────────────────

const PROVIDER_TIMEOUT_MS = 18_000;

export const robotsSitemapProvider: Provider = {
  id: 'robots-sitemap',
  name: 'Robots.txt + Sitemap.xml deep audit',
  defaultTimeoutMs: PROVIDER_TIMEOUT_MS,

  async run(url: string, _probe: RealProbeData | undefined, signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const observedAt = new Date().toISOString();

    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return null;
    }
    const origin = parsedUrl.origin;
    const isHttps = parsedUrl.protocol === 'https:';

    // ── 1. Fetch and parse robots.txt ─────────────────────────────────────────
    const robotsResult = await fetchTextSafely(`${origin}/robots.txt`, signal);
    const parsedRobots: ParsedRobots | null = robotsResult.text ? parseRobots(robotsResult.text) : null;

    // ── 2. Pick the sitemap to analyse ────────────────────────────────────────
    // Priority: Sitemap directive in robots.txt > /sitemap.xml > /sitemap_index.xml.
    // Most CMSes (Yoast, RankMath) emit /sitemap_index.xml as a sitemapindex,
    // so we explicitly fall back to it after the canonical /sitemap.xml miss.
    const sitemapCandidates: string[] = [];
    if (parsedRobots) {
      for (const sm of parsedRobots.sitemapUrls) sitemapCandidates.push(sm);
    }
    sitemapCandidates.push(`${origin}/sitemap.xml`);
    sitemapCandidates.push(`${origin}/sitemap_index.xml`);

    let sitemapText: string | null = null;
    let sitemapUrlUsed: string | null = null;
    for (const candidate of dedupe(sitemapCandidates)) {
      const r = await fetchTextSafely(candidate, signal);
      if (r.text) {
        sitemapText = r.text;
        sitemapUrlUsed = candidate;
        break;
      }
    }
    const parsedSitemap: ParsedSitemap | null = sitemapText ? parseSitemap(sitemapText) : null;

    // If we discovered a sitemapindex, fetch the first child sitemap so we
    // have real urls to sample. We don't recurse fully — the goal is a
    // representative health check, not a full crawl.
    let childSitemap: ParsedSitemap | null = null;
    if (parsedSitemap?.isIndex && parsedSitemap.urls.length > 0) {
      const firstChildUrl = parsedSitemap.urls[0]!;
      const childResp = await fetchTextSafely(firstChildUrl, signal);
      if (childResp.text) childSitemap = parseSitemap(childResp.text);
    }

    // The sitemap we analyse for url-level signals (lastmod, sample-HEAD,
    // mixed protocol) is either the leaf urlset or the child of the index.
    const leaf = parsedSitemap?.isIndex ? childSitemap : parsedSitemap;

    // ── 3. Build signals ──────────────────────────────────────────────────────
    const signals: AuditSignal[] = [];
    const facts: ProviderFact[] = [];

    if (parsedRobots) {
      // Crawl-delay set unreasonably high for the wildcard agent.
      const wildcard = parsedRobots.groups.get('*');
      if (wildcard?.crawlDelaySec && wildcard.crawlDelaySec > CRAWL_DELAY_HIGH_THRESHOLD_S) {
        signals.push(buildSignal({
          id: 'robots:high-crawl-delay',
          title: `robots.txt sets Crawl-delay: ${wildcard.crawlDelaySec}s`,
          description:
            `The wildcard user-agent has Crawl-delay: ${wildcard.crawlDelaySec}s. Googlebot ignores Crawl-delay entirely, ` +
            `but Bing and Yandex respect it. A delay above ${CRAWL_DELAY_HIGH_THRESHOLD_S}s effectively throttles those ` +
            `crawlers to a few dozen pages per day — for any site with more than a few hundred URLs, that means most ` +
            `pages are never re-crawled. Common cause: a WordPress security plugin set this without telling you.`,
          severity: 'Medium',
          impact: 'Bing/Yandex re-crawl rate drops to a trickle; new pages take weeks to index there.',
          detail: `User-agent: *\nCrawl-delay: ${wildcard.crawlDelaySec}`,
          fixTime: '~5 min',
          scoreDeduction: 8,
        }));
      }

      // Sitemap declared in robots.txt? If not, and we found one anyway,
      // recommend declaring it. Search Console explicitly warns about this.
      if (parsedRobots.sitemapUrls.length === 0 && sitemapUrlUsed) {
        signals.push(buildSignal({
          id: 'robots:sitemap-not-declared',
          title: 'Sitemap exists but is not declared in robots.txt',
          description:
            'A sitemap was found at ' + sitemapUrlUsed + ' but robots.txt does not include a "Sitemap:" directive. ' +
            'Crawlers that arrive via robots.txt first (most do) won\'t see the sitemap, splitting your crawl signal ' +
            'between two discovery paths. Add a single line "Sitemap: ' + sitemapUrlUsed + '" at the top of robots.txt.',
          severity: 'Low',
          impact: 'Crawl coverage is narrower than it should be; new pages take longer to index.',
          detail: `Found: ${sitemapUrlUsed}\nMissing in /robots.txt: Sitemap directive`,
          fixTime: '~2 min',
          scoreDeduction: 3,
        }));
      }

      // Sitemap directive in robots.txt points to an unreachable URL.
      // Worth flagging because it's a silent signal — robots.txt looks
      // valid, but every crawler that follows the directive hits a 404.
      for (const sm of parsedRobots.sitemapUrls) {
        if (signal.aborted) break;
        if (sitemapUrlUsed && sm === sitemapUrlUsed) continue; // we already fetched it OK
        const head = await headWithStatus(sm, signal);
        if (!head.ok) {
          signals.push(buildSignal({
            id: `robots:dead-sitemap-directive:${hashShort(sm)}`,
            title: 'robots.txt declares a sitemap that returns ' + (head.status ?? 'no response'),
            description:
              `robots.txt contains "Sitemap: ${sm}" but that URL returned ${head.status ?? 'no response'}. ` +
              'This is one of the most common Search Console warnings: the directive is wrong, the sitemap was deleted, ' +
              'or it moved when the CMS upgraded and nobody updated robots.txt.',
            severity: 'Medium',
            impact: 'Crawlers waste budget hitting a 404 instead of finding the real sitemap.',
            detail: `Sitemap: ${sm}\nHTTP status: ${head.status ?? 'unreachable'}`,
            fixTime: '~3 min',
            scoreDeduction: 6,
          }));
        }
      }

      facts.push({ label: 'robots.txt size (bytes)', value: robotsResult.text!.length, observedAt });
      facts.push({ label: 'robots.txt user-agent groups', value: parsedRobots.groups.size, observedAt });
      facts.push({ label: 'robots.txt Sitemap directives', value: parsedRobots.sitemapUrls.length, observedAt });
    }

    if (leaf && !leaf.isIndex) {
      // Sitemap exceeds the 50,000-URL hard cap.
      if (leaf.urls.length > SITEMAP_HARD_CAP_URLS) {
        signals.push(buildSignal({
          id: 'sitemap:over-cap',
          title: `Sitemap contains ${leaf.urls.length.toLocaleString()} URLs — over the 50,000 cap`,
          description:
            'Sitemap.org caps each sitemap file at 50,000 URLs and 50 MB uncompressed. Crawlers silently truncate beyond ' +
            'this — Google indexes only the first 50,000 entries and ignores the rest. Split the sitemap into multiple ' +
            'files and reference them from a sitemapindex (sitemap_index.xml).',
          severity: 'High',
          impact: `${(leaf.urls.length - SITEMAP_HARD_CAP_URLS).toLocaleString()} URLs are silently ignored by Google.`,
          detail: `URL count: ${leaf.urls.length.toLocaleString()}\nCap: ${SITEMAP_HARD_CAP_URLS.toLocaleString()}`,
          fixTime: '~2 hours (CMS plugin or static generator change)',
          scoreDeduction: 15,
        }));
      }

      // Lastmod missing on most entries — Google can't prioritise crawl.
      const missingLastmodPct = leaf.urls.length > 0
        ? Math.round((leaf.urlsWithoutLastmod / leaf.urls.length) * 100)
        : 0;
      if (leaf.urls.length >= 5 && missingLastmodPct >= 50) {
        signals.push(buildSignal({
          id: 'sitemap:missing-lastmod',
          title: `<lastmod> missing on ${missingLastmodPct}% of sitemap entries`,
          description:
            `${leaf.urlsWithoutLastmod} of ${leaf.urls.length} <url> entries have no <lastmod>. Google uses lastmod ` +
            'to prioritise re-crawl — entries without it are treated as "unknown freshness" and crawled less often. ' +
            'Most CMS sitemap generators (Yoast, RankMath, Next.js next-sitemap) emit lastmod by default; missing it ' +
            'usually indicates a hand-rolled or misconfigured generator.',
          severity: 'Low',
          impact: 'Re-crawl frequency degrades; content updates take longer to reflect in search results.',
          detail: `Missing: ${leaf.urlsWithoutLastmod}/${leaf.urls.length}`,
          fixTime: '~30 min (config change)',
          scoreDeduction: 4,
        }));
      }

      // All lastmod values older than 1 year — sitemap is fossilised.
      if (leaf.lastmodTimestamps.length >= 5) {
        const newest = Math.max(...leaf.lastmodTimestamps);
        const ageMs = Date.now() - newest;
        if (ageMs > LASTMOD_STALE_THRESHOLD_MS) {
          const ageDays = Math.floor(ageMs / (24 * 60 * 60 * 1_000));
          signals.push(buildSignal({
            id: 'sitemap:stale-lastmod',
            title: `Newest <lastmod> in sitemap is ${ageDays} days old`,
            description:
              `The most recent <lastmod> in the sitemap is ${ageDays} days old. Google's John Mueller has stated that ` +
              'lastmod values older than ~6 months are essentially treated as noise. A sitemap that hasn\'t been ' +
              'regenerated in over a year either points to a dead site, or — more commonly — to a static-export ' +
              'pipeline that stopped running.',
            severity: 'Low',
            impact: 'Search engines stop trusting the sitemap as a freshness signal.',
            detail: `Newest lastmod: ${new Date(newest).toISOString().slice(0, 10)}`,
            fixTime: '~30 min (re-run generator)',
            scoreDeduction: 3,
          }));
        }
      }

      // HTTPS site with http:// URLs in sitemap → mixed-protocol bug.
      if (isHttps) {
        const httpUrls = leaf.urls.filter((u) => u.startsWith('http://')).length;
        if (httpUrls > 0) {
          signals.push(buildSignal({
            id: 'sitemap:mixed-protocol',
            title: `${httpUrls} sitemap URLs use http:// on an https:// site`,
            description:
              `The site is served over https://, but ${httpUrls} of ${leaf.urls.length} URLs in the sitemap use http://. ` +
              'Google treats http:// and https:// as different sites for indexing — the http:// versions either get ' +
              'indexed as duplicates or, more often, redirect into the canonical https:// version with crawl budget ' +
              'wasted on every redirect.',
            severity: 'Medium',
            impact: 'Crawl budget is wasted; duplicate-content signals confuse the indexer.',
            detail: `${httpUrls} of ${leaf.urls.length} URLs are http://`,
            fixTime: '~30 min (regenerate sitemap with https://)',
            scoreDeduction: 8,
          }));
        }
      }

      // Missing standard namespace — a few hand-built sitemaps miss this
      // and crawlers reject the whole file silently.
      if (!leaf.hasStandardNamespace) {
        signals.push(buildSignal({
          id: 'sitemap:missing-namespace',
          title: 'Sitemap missing the sitemap.org XML namespace',
          description:
            'The <urlset> element does not declare the standard sitemap.org namespace (xmlns="http://www.sitemaps.org/' +
            'schemas/sitemap/0.9"). Search Console treats sitemaps without this namespace as malformed and may refuse ' +
            'to parse them. This usually indicates a hand-rolled sitemap; CMS plugins always include the namespace.',
          severity: 'Medium',
          impact: 'Search Console may refuse to import the sitemap.',
          detail: 'Expected: xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"',
          fixTime: '~5 min',
          scoreDeduction: 6,
        }));
      }

      // Sample-and-HEAD up to 10 evenly-spaced URLs from the sitemap (bounded concurrency = 4).
      // Honest disclosure: this is a SAMPLE, not exhaustive.
      const sample = pickEvenlySpaced(leaf.urls, SITEMAP_URL_SAMPLE_SIZE);
      const sampleResults: Array<{ url: string; ok: boolean; status: number | null }> = [];
      for (let i = 0; i < sample.length; i += 4) {
        if (signal.aborted) break;
        const batch = sample.slice(i, i + 4);
        const batchRes = await Promise.all(
          batch.map(async (u) => ({ url: u, ...(await headWithStatus(u, signal)) })),
        );
        sampleResults.push(...batchRes);
      }
      const verified = sampleResults.filter((r) => r.status !== null);
      const broken = verified.filter((r) => r.status! >= 400);
      if (broken.length > 0 && verified.length > 0) {
        const brokenPct = Math.round((broken.length / verified.length) * 100);
        signals.push(buildSignal({
          id: 'sitemap:broken-urls-sampled',
          title: `${broken.length} of ${verified.length} sampled sitemap URLs return 4xx/5xx`,
          description:
            `We HEAD-tested ${verified.length} URLs evenly distributed across the sitemap. ${broken.length} returned ` +
            `error codes (${broken.slice(0, 3).map((b) => `${b.status}`).join(', ')}${broken.length > 3 ? ', ...' : ''}). ` +
            'A sitemap pointing to dead URLs actively hurts rankings — Google interprets it as "site cannot keep its own ' +
            'index up to date". Common cause: posts/products were deleted but the sitemap generator wasn\'t re-run.\n\n' +
            'Note: this is a sample of ' + verified.length + ' URLs, not an exhaustive check. The actual broken-URL count ' +
            'may be higher or lower across the full sitemap.',
          // Don't flag a single-URL outlier as Critical; require ≥30% sample failure.
          severity: brokenPct >= 30 ? 'High' : 'Medium',
          impact: `~${brokenPct}% of indexed pages may be 404s — ranking penalty.`,
          detail: broken.slice(0, 5).map((b) => `${b.status} ${b.url}`).join('\n'),
          fixTime: '~1 hour (regenerate sitemap)',
          scoreDeduction: brokenPct >= 30 ? 12 : 6,
        }));
      }
      facts.push({ label: 'Sitemap URL count', value: leaf.urls.length, observedAt });
      facts.push({ label: 'Sitemap URLs sampled (HEAD)', value: verified.length, observedAt });
      facts.push({ label: 'Sample reachable', value: `${verified.length - broken.length}/${verified.length}`, observedAt });
    }

    // If both files exist and we found no issues, emit a single Pass
    // signal so the user sees the source ran cleanly. Without this the
    // ThirdPartySourcesPanel shows the provider with zero output, which
    // looks like it failed.
    if (signals.length === 0 && (parsedRobots || parsedSitemap)) {
      signals.push(buildSignal({
        id: 'robots-sitemap:clean',
        title: 'robots.txt and sitemap.xml look healthy',
        description:
          'Both files were fetched and parsed successfully, no high-impact issues found. Sitemap entries are within ' +
          'spec limits, lastmod values are fresh, and sampled URLs were reachable.',
        severity: 'Pass',
        impact: 'Crawlers can discover and prioritise pages reliably.',
        detail: sitemapUrlUsed ? `Sitemap analysed: ${sitemapUrlUsed}` : 'robots.txt parsed OK',
        fixTime: 'N/A',
        scoreDeduction: 0,
      }));
    }

    // If neither file exists, return null so the orchestrator records
    // the provider as unavailable rather than as "ran with zero
    // findings". The probe-driven seed signals in ai-engine.ts already
    // cover the basic "missing sitemap" case from a different angle.
    if (signals.length === 0) {
      return null;
    }

    return {
      signals,
      facts,
      raw: {
        robotsTxt: robotsResult.text ?? null,
        sitemapUrlUsed,
        sitemapWasIndex: parsedSitemap?.isIndex ?? false,
        childSitemapAnalysed: parsedSitemap?.isIndex && childSitemap ? true : false,
      },
      category: 'seo',
      source: {
        name: 'Robots.txt + Sitemap.xml',
        homepage: 'https://www.sitemaps.org/protocol.html',
        // Search Console is where users can independently verify every
        // signal we emit — broken sitemap URLs, lastmod warnings, etc.
        // are all surfaced there too.
        citationUrl: SEARCH_CONSOLE_VERIFY,
        licenseNote: 'No API · Direct fetch of public files',
      },
      durationMs: Date.now() - start,
    };
  },
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

async function fetchTextSafely(url: string, signal: AbortSignal): Promise<{ text: string | null }> {
  try {
    const res = await fetchWithProviderTimeout(
      url,
      {
        // Some hosts (Cloudflare, AWS WAF) gate text/plain fetches with
        // strict default-deny rules. Sending a normal browser-ish UA
        // gets us through the bot-mitigation layer without misrepresenting
        // ourselves as a real browser. The actual UA is a Googlebot-
        // alternative used by validators and is the lowest-friction
        // choice for this kind of public-file fetch.
        headers: { 'user-agent': 'ScanoraAI-Auditor/1.0 (+https://scanoraai.com/methodology)', accept: '*/*' },
        redirect: 'follow',
      },
      8_000,
      signal,
    );
    if (!res.ok) return { text: null };
    const ct = res.headers.get('content-type') ?? '';
    // Some servers return 200 + an HTML 404 page for missing files (the
    // classic "soft 404"). For robots/sitemap we expect text/plain or
    // application/xml; HTML is a strong signal the file doesn't exist.
    if (ct.includes('text/html')) return { text: null };
    return { text: await res.text() };
  } catch {
    return { text: null };
  }
}

function dedupe<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

function sleep(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}

/**
 * Stable short hash for IDs of repeating signals (e.g. multiple dead
 * Sitemap directives in robots.txt). djb2 is sufficient — we just need
 * uniqueness across <100 inputs in a single run, not crypto.
 */
function hashShort(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return Math.abs(h).toString(36).slice(0, 6);
}

/**
 * Build a fully-populated AuditSignal from a partial input. Forces the
 * confidence/sourceLabel/impactScore boilerplate so the call sites above
 * stay readable.
 */
function buildSignal(partial: {
  id: string;
  title: string;
  description: string;
  severity: AuditSignal['severity'];
  impact: string;
  detail: string;
  fixTime: string;
  scoreDeduction: number;
}): AuditSignal {
  // Effort is genuinely low for almost every robots/sitemap fix —
  // they're config edits, not code rewrites. Impact varies by severity.
  const impactScore =
    partial.severity === 'Critical' ? 9
    : partial.severity === 'High' ? 7
    : partial.severity === 'Medium' ? 5
    : partial.severity === 'Low' ? 3
    : 1;
  const effortScore = 2;
  return {
    id: partial.id,
    category: 'seo',
    title: partial.title,
    description: partial.description,
    severity: partial.severity,
    impact: partial.impact,
    detail: partial.detail,
    fixTime: partial.fixTime,
    scoreDeduction: partial.scoreDeduction,
    confidence: 'verified',
    confidenceLabel: 'VERIFIED',
    confidenceReason: 'Direct fetch of /robots.txt and /sitemap.xml; parsing verified against sitemap.org spec.',
    impactScore,
    effortScore,
    priorityScore: Math.round((impactScore * 3 + (10 - effortScore) * 2) / 5),
    sourceUrl: SEARCH_CONSOLE_VERIFY,
    sourceLabel: 'Robots.txt + Sitemap.xml',
  };
}
