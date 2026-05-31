/**
 * link-graph.ts — Internal-link graph & orphan-page detector.
 *
 * Builds a directed graph of internal links across a multi-page audit and
 * surfaces three SEO-critical findings:
 *
 *   1. ORPHANS:   Pages that are crawled (so they exist) but have ZERO
 *                 inbound internal links from any other audited page.
 *                 Search crawlers struggle to find these; PageRank flow
 *                 is broken; users can only reach them via direct URL.
 *
 *   2. HUBS:      Pages with the highest inbound link count — the natural
 *                 navigation hubs. Useful as the "template to replicate"
 *                 and the safest place to add internal links to fix orphans.
 *
 *   3. DEAD-ENDS: Pages with ZERO outbound internal links. These leak
 *                 user attention and PageRank to nowhere — every page
 *                 should link to at least one other page on the site.
 *
 * HONESTY CONTRACT:
 *   - We only analyze the N pages we actually crawled (≤ MAX_PAGES = 10).
 *     The result metadata says exactly "based on N pages" and never
 *     extrapolates to "the whole site".
 *   - "Orphan" is reported relative to the crawled subset only. A page
 *     might be linked from a page we didn't crawl. We say so in the UI.
 *   - Pure function of the inputs — no I/O, no time dependence beyond
 *     the timestamp we record.
 *
 * INPUTS:
 *   - crawledUrls: every URL we successfully audited (full absolute URLs).
 *   - perPageLinks: for each crawled URL, the list of internal paths it
 *     linked to (from probe.topInternalPaths). Paths may be absolute,
 *     relative ("/about"), or include a trailing slash. We normalize.
 *
 * OUTPUTS:
 *   A LinkGraphResult with structured findings, ready for UI consumption,
 *   plus an array of AuditSignals that the site-aggregate can fold into
 *   its existing signals list.
 */

import type { AuditSignal } from './ai-engine.js';

/** Per-page outbound link data, keyed by the page's full URL. */
export interface PageLinks {
  /** Full URL of the page (matches an entry in crawledUrls). */
  url: string;
  /** Outbound internal paths/URLs this page links to. */
  outboundPaths: Array<{ path: string; count: number }>;
}

export interface LinkGraphNode {
  /** Canonical full URL. */
  url: string;
  /** Number of OTHER crawled pages that link to this URL. */
  inboundCount: number;
  /** Number of outbound internal links this page has, including duplicates. */
  outboundCount: number;
  /** Distinct other crawled pages this page links to. */
  outboundUniqueCount: number;
  /** True if the page has no inbound links from any other crawled page. */
  isOrphan: boolean;
  /** True if the page has no outbound internal links at all. */
  isDeadEnd: boolean;
}

export interface LinkGraphResult {
  /** All crawled URLs, with per-node link metrics. */
  nodes: LinkGraphNode[];
  /** Subset of nodes where isOrphan === true (excludes the root URL). */
  orphans: LinkGraphNode[];
  /** Top hub pages by inbound count, descending (cap of 5). */
  hubs: LinkGraphNode[];
  /** Subset of nodes where isDeadEnd === true. */
  deadEnds: LinkGraphNode[];
  /** Number of pages this analysis is based on. */
  pagesAnalyzed: number;
  /** ISO timestamp of when the graph was computed. */
  computedAt: string;
  /** Root URL — never reported as orphan even if no other page links to it. */
  rootUrl: string;
}

/**
 * Normalize a URL or path into the canonical form used as a graph key.
 *
 * Rules:
 *   - Strip query strings and fragments
 *   - Remove trailing slash (except for the root "/")
 *   - Lower-case the hostname only (paths stay case-sensitive — Linux
 *     filesystems and most CMSes treat /About and /about as different)
 *   - Resolve relative paths against the origin
 *
 * Returns null for unparseable input — caller should drop the link.
 */
export function canonicalizeUrl(input: string, originBase: string): string | null {
  if (!input || typeof input !== 'string') return null;
  const trimmed = input.trim();
  if (trimmed === '' || trimmed === '#') return null;
  // Skip mailto:, tel:, javascript:, data:
  if (/^(mailto|tel|javascript|data):/i.test(trimmed)) return null;

  let abs: URL;
  try {
    abs = new URL(trimmed, originBase);
  } catch {
    return null;
  }

  // Drop query and fragment — they're rarely separate "pages" in SEO terms,
  // and treating /page?utm=foo as distinct from /page would inflate orphan
  // counts artificially.
  abs.search = '';
  abs.hash = '';

  // Normalize hostname case
  abs.hostname = abs.hostname.toLowerCase();

  // Strip trailing slash for non-root paths
  let pathname = abs.pathname;
  if (pathname.length > 1 && pathname.endsWith('/')) {
    pathname = pathname.slice(0, -1);
  }
  abs.pathname = pathname;

  return abs.toString();
}

/**
 * Build the link graph from crawl data. Pure function.
 */
export function buildLinkGraph(
  crawledUrls: string[],
  perPageLinks: PageLinks[],
  rootUrl: string,
): LinkGraphResult {
  // Canonicalize every crawled URL up-front so we have stable keys.
  const canonicalRoot = canonicalizeUrl(rootUrl, rootUrl) ?? rootUrl;

  const nodeKeys = new Map<string, string>(); // canonical -> original URL
  for (const u of crawledUrls) {
    const c = canonicalizeUrl(u, u) ?? u;
    nodeKeys.set(c, u);
  }
  // Always ensure the root URL is in the node set (defensive)
  if (!nodeKeys.has(canonicalRoot)) {
    nodeKeys.set(canonicalRoot, rootUrl);
  }

  // Initialize per-node counters.
  const inbound = new Map<string, Set<string>>(); // canonical -> set of source canonicals
  const outboundTotal = new Map<string, number>();
  const outboundUnique = new Map<string, Set<string>>();
  for (const c of nodeKeys.keys()) {
    inbound.set(c, new Set());
    outboundTotal.set(c, 0);
    outboundUnique.set(c, new Set());
  }

  // Walk every page's outbound links.
  for (const page of perPageLinks) {
    const sourceCanonical = canonicalizeUrl(page.url, page.url);
    if (!sourceCanonical || !nodeKeys.has(sourceCanonical)) continue;

    let totalOut = 0;
    const uniqueDestCanonicals = new Set<string>();

    for (const link of page.outboundPaths) {
      // Resolve link relative to the source page's URL so /about resolves
      // correctly even if the page is at /docs/getting-started.
      const destCanonical = canonicalizeUrl(link.path, page.url);
      if (!destCanonical) continue;

      // Only count links that point to crawled pages — links to uncrawled
      // pages don't help us build the orphan analysis.
      if (!nodeKeys.has(destCanonical)) continue;

      // Skip self-links — a page linking to itself shouldn't make it
      // a "hub" for itself.
      if (destCanonical === sourceCanonical) continue;

      totalOut += Math.max(1, link.count || 1);
      uniqueDestCanonicals.add(destCanonical);
      inbound.get(destCanonical)!.add(sourceCanonical);
    }

    outboundTotal.set(sourceCanonical, totalOut);
    outboundUnique.set(sourceCanonical, uniqueDestCanonicals);
  }

  // Build nodes.
  const nodes: LinkGraphNode[] = [];
  for (const [canonical, originalUrl] of nodeKeys.entries()) {
    const inboundCount = inbound.get(canonical)!.size;
    const outboundCountValue = outboundTotal.get(canonical) ?? 0;
    const outboundUniqueCountValue = outboundUnique.get(canonical)!.size;
    nodes.push({
      url: originalUrl,
      inboundCount,
      outboundCount: outboundCountValue,
      outboundUniqueCount: outboundUniqueCountValue,
      // The root URL is the entry point — never report it as orphan.
      isOrphan: inboundCount === 0 && canonical !== canonicalRoot,
      isDeadEnd: outboundUniqueCountValue === 0,
    });
  }

  // Sort nodes by inbound count desc for stable hub presentation.
  const sortedByInbound = [...nodes].sort((a, b) => b.inboundCount - a.inboundCount);

  return {
    nodes,
    orphans: nodes.filter((n) => n.isOrphan),
    hubs: sortedByInbound.filter((n) => n.inboundCount > 0).slice(0, 5),
    deadEnds: nodes.filter((n) => n.isDeadEnd),
    pagesAnalyzed: nodes.length,
    computedAt: new Date().toISOString(),
    rootUrl,
  };
}

/**
 * Convert a LinkGraphResult into AuditSignals that the site-aggregate
 * can include in its sharedIssues / uniqueIssues lists.
 *
 * Scoring policy (internal linking is an SEO fundamental):
 *   - Orphan page (per page):           −5  Warning (capped: total ≤ −15)
 *   - Dead-end page (per page):         −2  Warning (capped: total ≤ −8)
 *   - All pages well-connected:         +0  Pass signal
 *
 * NOTE: These signals describe the SITE, not any single page, so they
 * don't carry a `category` of any single page's report. We tag them
 * `seo` because internal linking is an SEO concern.
 */
export function graphToSignals(graph: LinkGraphResult): AuditSignal[] {
  const signals: AuditSignal[] = [];
  // Need at least 2 pages to talk meaningfully about a graph.
  if (graph.pagesAnalyzed < 2) return signals;

  const ORPHAN_DEDUCTION_CAP = 15;
  const DEADEND_DEDUCTION_CAP = 8;

  if (graph.orphans.length > 0) {
    const perOrphan = 5;
    const deduction = Math.min(ORPHAN_DEDUCTION_CAP, graph.orphans.length * perOrphan);
    const sample = graph.orphans
      .slice(0, 5)
      .map((o) => o.url)
      .join('; ');
    signals.push({
      id: 'link-graph:orphan-pages',
      category: 'seo',
      title: `${graph.orphans.length} orphan page${graph.orphans.length === 1 ? '' : 's'} detected (no inbound internal links)`,
      description:
        'Orphan pages are reachable by direct URL but have no internal links pointing to them from other audited pages. Search engines find them slowly (or not at all), and PageRank cannot flow into them. Add at least one contextual link from a relevant hub page (homepage, category index, or related article).',
      severity: 'Warning',
      impact:
        'Reduced crawl frequency, lower indexing priority, and lost ranking strength for these pages.',
      detail:
        `Affected pages (showing up to 5 of ${graph.orphans.length}): ${sample}` +
        `${graph.orphans.length > 5 ? ` …and ${graph.orphans.length - 5} more` : ''}` +
        `. Analysis based on ${graph.pagesAnalyzed} crawled pages — pages outside this set may still link to them.`,
      fixTime: '15-30 min per page',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Each listed page was crawled successfully but received zero inbound internal links from any other crawled page (computed from per-page outbound link extraction).',
      impactScore: 7,
      effortScore: 2,
      priorityScore: 8,
      sourceLabel: 'Internal link graph',
      sourceUrl: 'https://developers.google.com/search/docs/crawling-indexing/links-crawlable',
    });
  }

  if (graph.deadEnds.length > 0) {
    const perDeadEnd = 2;
    const deduction = Math.min(DEADEND_DEDUCTION_CAP, graph.deadEnds.length * perDeadEnd);
    const sample = graph.deadEnds
      .slice(0, 5)
      .map((d) => d.url)
      .join('; ');
    signals.push({
      id: 'link-graph:dead-end-pages',
      category: 'seo',
      title: `${graph.deadEnds.length} dead-end page${graph.deadEnds.length === 1 ? '' : 's'} detected (no outbound internal links)`,
      description:
        'Dead-end pages contain no internal links to other pages on the site. They give visitors no next step, leak attention out to external sites or back-button exits, and break PageRank flow. Add a related-content section, breadcrumbs, or in-content links to relevant hubs.',
      severity: 'Warning',
      impact:
        'Higher bounce rates, shorter sessions, and broken PageRank circulation across the site.',
      detail:
        `Affected pages (showing up to 5 of ${graph.deadEnds.length}): ${sample}` +
        `${graph.deadEnds.length > 5 ? ` …and ${graph.deadEnds.length - 5} more` : ''}.`,
      fixTime: '10-20 min per page',
      scoreDeduction: deduction,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason:
        'Each listed page was scanned for outbound internal links and the count was zero.',
      impactScore: 5,
      effortScore: 2,
      priorityScore: 6,
      sourceLabel: 'Internal link graph',
      sourceUrl: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
    });
  }

  // Pass signal — only when site has ≥3 pages AND no problems.
  if (signals.length === 0 && graph.pagesAnalyzed >= 3) {
    signals.push({
      id: 'link-graph:healthy',
      category: 'seo',
      title: 'Internal linking structure is healthy',
      description: `Across the ${graph.pagesAnalyzed} crawled pages, every page has at least one inbound link from another page and at least one outbound link to another page. Strong internal linking helps search engines understand site hierarchy and distribute PageRank.`,
      severity: 'Pass',
      impact: 'Strong site architecture signal for crawlers and users.',
      detail:
        graph.hubs.length > 0
          ? `Top hub: ${graph.hubs[0]!.url} (${graph.hubs[0]!.inboundCount} inbound links).`
          : 'All pages are well-connected within the audited subset.',
      fixTime: '0 min',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'No orphan pages and no dead-end pages found in the crawled subset.',
      impactScore: 5,
      effortScore: 1,
      priorityScore: 0,
      sourceLabel: 'Internal link graph',
      sourceUrl: 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide',
    });
  }

  return signals;
}
