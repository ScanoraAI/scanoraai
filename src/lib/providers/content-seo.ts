/**
 * Content-level SEO checks
 * ────────────────────────
 * Pure-function module that inspects raw HTML and returns a set of
 * content-SEO findings: heading hierarchy, word count, anchor-text
 * quality, keyword presence in headings.
 *
 * Why this lives here rather than inside the probe in audit/POST.ts:
 *   - The probe is already a 1,400-line file; adding 200 more makes
 *     it harder to read and harder to test in isolation.
 *   - Content-level SEO is a cohesive concern that other code paths
 *     (multi-page audit, scheduled re-audit jobs, batch tooling) will
 *     want to reuse.
 *   - Exporting pure functions makes property-based and edge-case
 *     testing trivial.
 *
 * What we check:
 *   1. **Word count** — pages under 300 words are flagged as thin
 *      content. Industry consensus (Moz, Ahrefs studies): pages with
 *      300–600+ words rank materially better for non-trivial queries.
 *
 *   2. **Heading hierarchy** — the page should have exactly one H1,
 *      and subsequent headings should not skip levels (H1 → H3 with
 *      no H2 is an accessibility AND SEO failure).
 *
 *   3. **Keyword in H1/H2** — the primary keyword (extracted from the
 *      <title> tag — first significant noun phrase) should appear in
 *      the H1 or at least one H2. This is a classic on-page SEO check.
 *
 *   4. **Anchor-text quality** — counts links whose visible text is
 *      generic ("click here", "read more", "learn more", "here").
 *      Generic anchor text is bad for both SEO (no context for the
 *      target) and accessibility (screen readers announce it out of
 *      context).
 *
 * Confidence:
 *   All checks run on the actual fetched HTML, so confidence is
 *   'verified' — same bar as the rest of the probe.
 *
 * Limitations (documented honestly in the methodology page):
 *   - We don't run a full natural-language pass to extract the "real"
 *     primary keyword — we use a simple title-derived heuristic. This
 *     can produce false negatives on titles like "About Us" where the
 *     keyword isn't really in the title.
 *   - Word count strips HTML tags but doesn't try to remove
 *     boilerplate (header/footer/nav). On boilerplate-heavy templates
 *     this overestimates real content length.
 *   - Both limitations are surfaced in the signal `detail` field so
 *     users know what we measured and what we didn't.
 */

/** Output shape — additive fields the probe can merge into RealProbeData. */
export interface ContentSeoResult {
  /** Total word count of visible body text (HTML stripped). */
  wordCount: number;
  /** Count of <h1> elements found. */
  h1Count: number;
  /** Count of <h2> elements found. */
  h2Count: number;
  /** True if heading levels skip (e.g. h1 → h3 with no h2). */
  headingsSkipLevels: boolean;
  /** True if a keyword extracted from <title> appears in any <h1>. */
  keywordInH1: boolean;
  /** True if the same keyword appears in any <h2>. */
  keywordInH2: boolean;
  /** Number of <a> tags whose visible text is one of the generic phrases. */
  genericAnchorCount: number;
  /** Total <a> tags (denominator for the genericAnchor ratio in UI). */
  totalAnchorCount: number;
  /** The keyword we extracted from <title>. Empty string when none. */
  primaryKeyword: string;
}

const GENERIC_ANCHOR_PHRASES = [
  'click here',
  'read more',
  'learn more',
  'here',
  'this',
  'more',
  'link',
  'this link',
  'click',
  'find out more',
];

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'for', 'from', 'has', 'he', 'in', 'is', 'it',
  'its', 'of', 'on', 'that', 'the', 'to', 'was', 'were', 'will', 'with', 'this', 'or', 'but',
  'home', 'about', 'us', 'our', 'we', 'you', 'your', 'page', 'site', 'website',
]);

/**
 * Strip HTML tags and decode common entities. Pure, deterministic.
 * Not a full HTML parser — it intentionally treats malformed HTML
 * permissively (the probe doesn't refetch on parse errors, so we
 * shouldn't either).
 */
export function stripHtml(html: string): string {
  return html
    // Drop <script> / <style> and their contents — they're not body text.
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
    // Drop comments.
    .replace(/<!--[\s\S]*?-->/g, ' ')
    // Drop tags.
    .replace(/<[^>]+>/g, ' ')
    // Decode the most common entities.
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    // Collapse whitespace.
    .replace(/\s+/g, ' ')
    .trim();
}

/** Count words in a stripped-text string. Splits on whitespace. */
export function countWords(text: string): number {
  if (!text) return 0;
  return text.split(/\s+/).filter((w) => w.length > 0).length;
}

/** Pull <h1> / <h2> / ... contents from raw HTML (case-insensitive). */
export function extractHeadings(html: string, level: 1 | 2 | 3 | 4 | 5 | 6): string[] {
  const re = new RegExp(`<h${level}\\b[^>]*>([\\s\\S]*?)<\\/h${level}>`, 'gi');
  const out: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    out.push(stripHtml(m[1] ?? '').toLowerCase());
  }
  return out;
}

/**
 * Detect whether heading levels skip — e.g. h1 then h3 with no h2.
 * Returns true if any adjacent pair in the document order has a gap
 * greater than 1.
 */
export function detectHeadingSkips(html: string): boolean {
  const re = /<h([1-6])\b[^>]*>/gi;
  let m: RegExpExecArray | null;
  let prevLevel = 0;
  while ((m = re.exec(html)) !== null) {
    const level = parseInt(m[1] ?? '0', 10);
    if (prevLevel > 0 && level > prevLevel + 1) return true;
    prevLevel = level;
  }
  return false;
}

/**
 * Heuristic: extract the primary keyword from a page title.
 * "Best running shoes for marathon training | Acme Inc." → "running shoes"
 *
 * The algorithm is intentionally simple:
 *   1. Take everything before the first delimiter (| / – —).
 *   2. Lowercase, drop stopwords.
 *   3. The result is the longest run of consecutive non-stopwords.
 *
 * This is a rough proxy. If the user provides their own keyword via a
 * future UI, that should override this. Until then, this gives a
 * usable default with zero extra UI surface area.
 */
export function extractPrimaryKeyword(title: string | null | undefined): string {
  if (!title) return '';
  const head = title.split(/[|/–—]/)[0] ?? '';
  const tokens = head
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1);

  // Find the longest run of consecutive non-stopword tokens.
  let bestRun: string[] = [];
  let currentRun: string[] = [];
  for (const t of tokens) {
    if (STOPWORDS.has(t)) {
      if (currentRun.length > bestRun.length) bestRun = currentRun;
      currentRun = [];
    } else {
      currentRun.push(t);
    }
  }
  if (currentRun.length > bestRun.length) bestRun = currentRun;
  return bestRun.join(' ');
}

/**
 * Extract the visible text of every <a> tag and count the ones whose
 * trimmed text matches a generic phrase.
 */
export function analyzeAnchors(html: string): { generic: number; total: number } {
  const re = /<a\b[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  let total = 0;
  let generic = 0;
  while ((m = re.exec(html)) !== null) {
    const text = stripHtml(m[1] ?? '').toLowerCase();
    if (!text) continue;
    total += 1;
    if (GENERIC_ANCHOR_PHRASES.includes(text)) generic += 1;
  }
  return { generic, total };
}

/** Top-level entry point — runs every check and returns the merged result. */
export function analyzeContentSeo(html: string, pageTitle: string | null): ContentSeoResult {
  const text = stripHtml(html);
  const wordCount = countWords(text);
  const h1s = extractHeadings(html, 1);
  const h2s = extractHeadings(html, 2);
  const keyword = extractPrimaryKeyword(pageTitle);
  const keywordLower = keyword.toLowerCase();
  const keywordInH1 = !!keyword && h1s.some((h) => h.includes(keywordLower));
  const keywordInH2 = !!keyword && h2s.some((h) => h.includes(keywordLower));
  const skips = detectHeadingSkips(html);
  const anchors = analyzeAnchors(html);

  return {
    wordCount,
    h1Count: h1s.length,
    h2Count: h2s.length,
    headingsSkipLevels: skips,
    keywordInH1,
    keywordInH2,
    genericAnchorCount: anchors.generic,
    totalAnchorCount: anchors.total,
    primaryKeyword: keyword,
  };
}

// ════════════════════════════════════════════════════════════════════════
// Signal generators — convert ContentSeoResult to AuditSignal-compatible
// shapes the engine can merge in. These return the raw signal payload;
// the caller (probe.ts / orchestrator) attaches confidence + source.
// ════════════════════════════════════════════════════════════════════════

export interface ContentSeoSignalPayload {
  id: string;
  title: string;
  description: string;
  detail: string;
  scoreDeduction: number;
  severity: 'Critical' | 'Medium' | 'Low';
  category: 'seo';
  fixTime: string;
  impactScore: number;
  effortScore: number;
}

/**
 * Convert a ContentSeoResult into the audit signals it implies.
 * Returns an array — empty when content is fine. Each signal is shaped
 * so the orchestrator can merge it with the same confidence/source
 * machinery used for the probe's existing structural signals.
 */
export function contentSeoSignals(result: ContentSeoResult): ContentSeoSignalPayload[] {
  const out: ContentSeoSignalPayload[] = [];

  // Thin content — only flag pages with some content (we don't want to
  // flag a 200-status response that returned a blank shell as "thin",
  // that's a different signal — `low-content` from the engine's signal
  // dictionary).
  if (result.wordCount > 50 && result.wordCount < 300) {
    out.push({
      id: 'thin-content',
      title: 'Page content is below 300 words',
      description: `This page has ${result.wordCount} words of body text. Pages under 300 words rarely rank for non-trivial queries — Google's algorithms heavily favour pages that comprehensively cover a topic.`,
      detail: `Word count is measured after stripping HTML tags but before removing header/footer/nav boilerplate, so the real content figure may be slightly lower.`,
      scoreDeduction: 8,
      severity: 'Medium',
      category: 'seo',
      fixTime: '30-60 min',
      impactScore: 6,
      effortScore: 4,
    });
  }

  // Multiple H1s — Google's docs say one H1 per page is best practice.
  if (result.h1Count > 1) {
    out.push({
      id: 'multiple-h1',
      title: `Page has ${result.h1Count} H1 tags`,
      description: `Best practice is exactly one <h1> per page — it's the page's primary heading and the strongest on-page SEO signal. Multiple H1s split the signal and confuse screen readers.`,
      detail: `Verified by counting <h1> tags in the rendered HTML.`,
      scoreDeduction: 5,
      severity: 'Medium',
      category: 'seo',
      fixTime: '5-10 min',
      impactScore: 5,
      effortScore: 2,
    });
  }

  // Heading skip — h1 → h3 (or worse) is an accessibility and SEO smell.
  if (result.headingsSkipLevels) {
    out.push({
      id: 'heading-hierarchy-skip',
      title: 'Heading levels skip in document order',
      description: `The page jumps heading levels (e.g. <h1> directly to <h3> with no <h2> in between). This breaks screen-reader navigation and weakens the topic-hierarchy signal search engines extract.`,
      detail: `Detected by walking the document in order and finding an adjacent pair where level B > level A + 1.`,
      scoreDeduction: 4,
      severity: 'Low',
      category: 'seo',
      fixTime: '10-20 min',
      impactScore: 4,
      effortScore: 2,
    });
  }

  // Primary keyword missing from H1 — only flag when we actually
  // extracted a keyword (otherwise the signal is noise).
  if (result.primaryKeyword && result.h1Count > 0 && !result.keywordInH1 && !result.keywordInH2) {
    out.push({
      id: 'keyword-not-in-headings',
      title: 'Primary keyword absent from H1 and H2',
      description: `The phrase "${result.primaryKeyword}" (extracted from the <title> tag) does not appear in any H1 or H2 on the page. Including the primary keyword in headings is one of the oldest, most reliable on-page SEO levers.`,
      detail: `Keyword is heuristically extracted from the page title — if our keyword guess is wrong, this signal can be safely ignored.`,
      scoreDeduction: 5,
      severity: 'Medium',
      category: 'seo',
      fixTime: '5-10 min',
      impactScore: 6,
      effortScore: 2,
    });
  }

  // Generic anchor text — flag only if we have enough links to make the
  // ratio meaningful (≥10 links AND at least 3 generic).
  if (result.totalAnchorCount >= 10 && result.genericAnchorCount >= 3) {
    out.push({
      id: 'generic-anchor-text',
      title: `${result.genericAnchorCount} link${result.genericAnchorCount === 1 ? ' uses' : 's use'} generic anchor text`,
      description: `${result.genericAnchorCount} of ${result.totalAnchorCount} links use phrases like "click here", "read more", or "learn more" as their visible text. Generic anchor text gives search engines no context about the destination, and is a known accessibility failure (screen readers announce it out of context).`,
      detail: `Counted by matching each <a> tag's stripped text against a list of generic phrases.`,
      scoreDeduction: 4,
      severity: 'Low',
      category: 'seo',
      fixTime: '15-30 min',
      impactScore: 4,
      effortScore: 3,
    });
  }

  return out;
}
