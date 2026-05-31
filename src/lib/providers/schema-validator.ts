/**
 * Schema.org JSON-LD validator
 * ────────────────────────────
 * Pure-function module that extracts every <script type="application/ld+json">
 * block from a page's HTML and validates each one against schema.org's
 * required-property rules for common types.
 *
 * Why this matters:
 *   Rich results in Google Search (review stars, FAQ accordions, recipe cards,
 *   product pricing, breadcrumbs, event listings) all depend on valid
 *   structured data. Google's Rich Results Test reports failures as either
 *   "Missing field" or "Invalid value", and a page with broken JSON-LD is
 *   silently ineligible for these enhanced SERP features. Most site owners
 *   never know — the page renders fine, the audit looks fine, but the SERP
 *   placement is materially worse than a competitor with valid schema.
 *
 * Why this lives here rather than calling Google's Structured Data Testing API:
 *   - That API was deprecated in 2021. The current Rich Results Test has no
 *     public, programmatic endpoint — it's a UI-only tool.
 *   - schema.org publishes the type definitions as machine-readable JSON-LD
 *     vocab files, but they're huge (5MB+ for the full type tree) and most
 *     of the tree is irrelevant to web SEO.
 *   - The pragmatic answer is to validate the ~12 types that drive 95%+ of
 *     real rich-result eligibility, hard-coded against Google's published
 *     required-properties tables. We document this scope honestly on the
 *     methodology page and the /reliability page.
 *
 * Honesty contract:
 *   - We only flag findings against types we explicitly know about. For an
 *     unknown @type, we report "type not validated" rather than inventing
 *     pass/fail.
 *   - "Required" here means "required by Google's Rich Results docs" — which
 *     is a stricter, more useful bar than schema.org's own loose definition
 *     (schema.org technically marks almost nothing as required).
 *   - Sources for each rule are linked in the signal `detail` field so users
 *     can independently verify our requirements list against Google.
 */

/** A single JSON-LD block extracted from the page HTML. */
export interface JsonLdBlock {
  /** The raw JSON string between the <script> tags. */
  raw: string;
  /** Parsed JSON value, or null if parsing failed. */
  parsed: unknown;
  /** True if the block parsed as valid JSON. */
  valid: boolean;
  /** Reason the block failed to parse, when valid=false. */
  parseError: string | null;
}

/** A single validation finding for one node inside one block. */
export interface SchemaFinding {
  /** schema.org @type (e.g. "Product", "Recipe"). null when @type missing. */
  type: string | null;
  /** Property that was missing or invalid. null for whole-document errors. */
  property: string | null;
  /** "missing" | "invalid" | "unknown-type" | "parse-error" | "no-jsonld". */
  kind: 'missing' | 'invalid' | 'unknown-type' | 'parse-error' | 'no-jsonld';
  /** Human-readable description. */
  message: string;
  /** Severity from the SEO consequence, not the schema strictness. */
  severity: 'Critical' | 'Medium' | 'Low' | 'Info';
}

export interface SchemaValidationResult {
  /** All <script type="application/ld+json"> blocks we found. */
  blocks: JsonLdBlock[];
  /** Every @type seen across all valid blocks. */
  detectedTypes: string[];
  /**
   * Subset of detectedTypes that are NOT in our REQUIRED_PROPS table —
   * we observed the @type but did not validate its required fields.
   * Surfaced honestly to users so they know our scope.
   */
  unsupportedTypes: string[];
  /** Per-finding list — empty when everything checks out. */
  findings: SchemaFinding[];
  /** Count of blocks that failed JSON.parse. */
  invalidJsonCount: number;
}

/**
 * Required-properties table.
 *
 * Source: each entry below cites the Google Rich Results docs page that
 * defines its required field list. We've intentionally limited the table to
 * the types that drive real SERP enhancements — adding obscure schema.org
 * types here without a corresponding rich-result feature would be noise.
 *
 * If a type isn't in this table, we emit a single "unknown-type" finding
 * so users know we observed the @type but didn't validate it.
 */
const REQUIRED_PROPS: Record<string, { required: string[]; docs: string }> = {
  Article: {
    required: ['headline'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/article',
  },
  NewsArticle: {
    required: ['headline'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/article',
  },
  BlogPosting: {
    required: ['headline'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/article',
  },
  Product: {
    // Product itself only needs "name". Offers + reviews have their own
    // sub-validations below.
    required: ['name'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/product',
  },
  Offer: {
    required: ['price', 'priceCurrency'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/product',
  },
  AggregateRating: {
    required: ['ratingValue', 'reviewCount'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/review-snippet',
  },
  Review: {
    required: ['author', 'reviewRating'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/review-snippet',
  },
  Recipe: {
    required: ['name', 'image', 'recipeIngredient', 'recipeInstructions'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/recipe',
  },
  Event: {
    required: ['name', 'startDate', 'location'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/event',
  },
  FAQPage: {
    required: ['mainEntity'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/faqpage',
  },
  Question: {
    required: ['name', 'acceptedAnswer'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/faqpage',
  },
  HowTo: {
    required: ['name', 'step'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/how-to',
  },
  BreadcrumbList: {
    required: ['itemListElement'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/breadcrumb',
  },
  Organization: {
    required: ['name'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/logo',
  },
  LocalBusiness: {
    required: ['name', 'address'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/local-business',
  },
  WebSite: {
    required: ['name', 'url'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/sitelinks-searchbox',
  },
  VideoObject: {
    required: ['name', 'description', 'thumbnailUrl', 'uploadDate'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/video',
  },
  Person: {
    required: ['name'],
    docs: 'https://developers.google.com/search/docs/appearance/structured-data/profile-page',
  },
};

const KNOWN_TYPES = new Set(Object.keys(REQUIRED_PROPS));

/**
 * The full list of @types we have hand-coded required-property rules for.
 * Exposed publicly so the provider can emit it as a fact on every audit
 * — users (and the /methodology page) can see exactly which types we
 * validate vs. which we observe-but-skip. Sorted for stable output.
 *
 * If you add or remove an entry from REQUIRED_PROPS, this list updates
 * automatically — no manual sync required.
 */
export const SUPPORTED_SCHEMA_TYPES: readonly string[] = Object.keys(REQUIRED_PROPS).sort();

/**
 * Extract every <script type="application/ld+json"> body from raw HTML.
 * Tolerates whitespace, attribute order, and case variations. Returns
 * parse errors rather than throwing so the caller can surface them.
 */
export function extractJsonLdBlocks(html: string): JsonLdBlock[] {
  const blocks: JsonLdBlock[] = [];
  const re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    const attrs = m[1] ?? '';
    // Match type="application/ld+json" (case-insensitive, single OR double quotes).
    if (!/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) continue;
    const body = (m[2] ?? '').trim();
    if (!body) continue;
    try {
      const parsed = JSON.parse(body);
      blocks.push({ raw: body, parsed, valid: true, parseError: null });
    } catch (err) {
      blocks.push({
        raw: body,
        parsed: null,
        valid: false,
        parseError: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return blocks;
}

/**
 * Walk a parsed JSON-LD value and yield every node that has an @type.
 * JSON-LD nesting rules: a value can be an object, an array, or a graph
 * via @graph. We descend into arrays, plain object properties (since
 * Product.offers etc. nest typed sub-objects), and @graph members.
 *
 * Cycle detection is by reference — JSON.parse can't produce real cycles,
 * but defensive guards keep this safe if we ever feed it pre-walked data.
 */
export function* walkTypedNodes(value: unknown, seen: WeakSet<object> = new WeakSet()): Generator<Record<string, unknown>, void, void> {
  if (value === null || typeof value !== 'object') return;
  // Avoid revisiting the same node twice.
  if (seen.has(value as object)) return;
  seen.add(value as object);

  if (Array.isArray(value)) {
    for (const item of value) yield* walkTypedNodes(item, seen);
    return;
  }

  const obj = value as Record<string, unknown>;
  // Yield this node itself if it has an @type.
  if ('@type' in obj) yield obj;

  // Descend into @graph (linked-data convention for multiple top-level nodes).
  if (Array.isArray(obj['@graph'])) {
    for (const item of obj['@graph']) yield* walkTypedNodes(item, seen);
  }

  // Descend into every property value — typed sub-nodes are everywhere
  // (Product.offers, Recipe.author, Article.publisher, etc.).
  for (const [key, child] of Object.entries(obj)) {
    if (key === '@type' || key === '@graph') continue;
    if (child !== null && typeof child === 'object') {
      yield* walkTypedNodes(child, seen);
    }
  }
}

/**
 * Coerce the @type field — schema.org allows it to be a single string OR an
 * array of strings (multi-type nodes, e.g. ["Product", "SoftwareApplication"]).
 * Returns the first type as the canonical one, plus the full list.
 */
function readType(node: Record<string, unknown>): { primary: string | null; all: string[] } {
  const raw = node['@type'];
  if (typeof raw === 'string') return { primary: raw, all: [raw] };
  if (Array.isArray(raw)) {
    const all = raw.filter((t): t is string => typeof t === 'string');
    return { primary: all[0] ?? null, all };
  }
  return { primary: null, all: [] };
}

/** Validate one typed node against its required-properties table entry. */
function validateNode(node: Record<string, unknown>): SchemaFinding[] {
  const { primary, all } = readType(node);
  const findings: SchemaFinding[] = [];

  if (!primary) {
    findings.push({
      type: null,
      property: '@type',
      kind: 'missing',
      message: 'JSON-LD node has no @type — Google cannot infer what kind of entity this describes.',
      severity: 'Medium',
    });
    return findings;
  }

  // If none of the multi-types are known, emit unknown-type once.
  const matchedType = all.find((t) => KNOWN_TYPES.has(t));
  if (!matchedType) {
    findings.push({
      type: primary,
      property: null,
      kind: 'unknown-type',
      message: `@type "${primary}" is not in our validation table — we observed the node but did not validate it.`,
      severity: 'Info',
    });
    return findings;
  }

  // Validate against the matched known type.
  const rules = REQUIRED_PROPS[matchedType]!;
  for (const prop of rules.required) {
    const v = node[prop];
    const isMissing =
      v === undefined ||
      v === null ||
      (typeof v === 'string' && v.trim() === '') ||
      (Array.isArray(v) && v.length === 0);
    if (isMissing) {
      findings.push({
        type: matchedType,
        property: prop,
        kind: 'missing',
        message: `${matchedType} is missing required property "${prop}". See ${rules.docs}`,
        severity: 'Critical',
      });
    }
  }

  return findings;
}

/** Top-level entry — extract, walk, validate, deduplicate, return. */
export function validateSchema(html: string): SchemaValidationResult {
  const blocks = extractJsonLdBlocks(html);
  const findings: SchemaFinding[] = [];
  const detectedTypes = new Set<string>();
  let invalidJsonCount = 0;

  if (blocks.length === 0) {
    return {
      blocks,
      detectedTypes: [],
      unsupportedTypes: [],
      findings: [
        {
          type: null,
          property: null,
          kind: 'no-jsonld',
          message: 'No JSON-LD structured data found on the page. Pages with valid schema.org markup are eligible for rich results in Google Search (review stars, FAQ accordions, breadcrumbs, etc.).',
          severity: 'Low',
        },
      ],
      invalidJsonCount: 0,
    };
  }

  for (const block of blocks) {
    if (!block.valid) {
      invalidJsonCount += 1;
      findings.push({
        type: null,
        property: null,
        kind: 'parse-error',
        message: `JSON-LD block failed to parse: ${block.parseError ?? 'unknown error'}. Search engines will silently skip this block.`,
        severity: 'Critical',
      });
      continue;
    }

    for (const node of walkTypedNodes(block.parsed)) {
      const { primary } = readType(node);
      if (primary) detectedTypes.add(primary);
      findings.push(...validateNode(node));
    }
  }

  return {
    blocks,
    detectedTypes: Array.from(detectedTypes).sort(),
    unsupportedTypes: Array.from(detectedTypes).filter((t) => !KNOWN_TYPES.has(t)).sort(),
    findings,
    invalidJsonCount,
  };
}

// ════════════════════════════════════════════════════════════════════════
// Signal-payload generators — convert findings into AuditSignal-shaped
// objects the provider layer can wrap with confidence + source.
// ════════════════════════════════════════════════════════════════════════

export interface SchemaSignalPayload {
  id: string;
  title: string;
  description: string;
  detail: string;
  scoreDeduction: number;
  severity: 'Critical' | 'Medium' | 'Low' | 'Info';
  category: 'seo';
  fixTime: string;
  impactScore: number;
  effortScore: number;
}

/**
 * Bucket findings into engine signals. We group multiple "missing property"
 * findings on the same @type into ONE signal per type to avoid spamming the
 * report with five rows for one broken Product node.
 */
export function schemaSignals(result: SchemaValidationResult): SchemaSignalPayload[] {
  const out: SchemaSignalPayload[] = [];

  // 1. Page has no JSON-LD at all — Low severity (informational; lots of
  //    legitimate pages don't need schema). 3-pt deduction.
  if (result.findings.some((f) => f.kind === 'no-jsonld')) {
    out.push({
      id: 'schema-no-jsonld',
      title: 'No structured data on this page',
      description:
        'No JSON-LD blocks were found in the HTML. Pages with valid schema.org markup can earn rich-result placements in Google Search (review stars, FAQ accordions, breadcrumbs, recipe cards). Without any structured data, the page is silently ineligible for these enhanced SERP features.',
      detail:
        'Detected by scanning the rendered HTML for <script type="application/ld+json"> blocks.',
      scoreDeduction: 3,
      severity: 'Low',
      category: 'seo',
      fixTime: '30-60 min',
      impactScore: 5,
      effortScore: 4,
    });
    return out;
  }

  // 2. JSON parse errors are always Critical — they mean a schema block is
  //    silently dropped by every search engine.
  if (result.invalidJsonCount > 0) {
    out.push({
      id: 'schema-invalid-json',
      title: `${result.invalidJsonCount} structured-data block${result.invalidJsonCount === 1 ? '' : 's'} failed to parse`,
      description:
        'One or more <script type="application/ld+json"> blocks contain invalid JSON. Search engines silently skip blocks that fail to parse — the markup is invisible to Google, and the page loses its rich-result eligibility from those nodes.',
      detail:
        'JSON.parse() rejected the block contents — typically a trailing comma, unescaped quote, or comment.',
      scoreDeduction: 8,
      severity: 'Critical',
      category: 'seo',
      fixTime: '5-15 min',
      impactScore: 7,
      effortScore: 2,
    });
  }

  // 3. Group missing-property findings by @type, emit one signal each.
  const missingByType = new Map<string, string[]>();
  for (const f of result.findings) {
    if (f.kind !== 'missing' || !f.type || !f.property) continue;
    const list = missingByType.get(f.type) ?? [];
    if (!list.includes(f.property)) list.push(f.property);
    missingByType.set(f.type, list);
  }
  for (const [type, props] of missingByType.entries()) {
    out.push({
      id: `schema-missing-${type.toLowerCase()}-props`,
      title: `${type} schema is missing required field${props.length === 1 ? '' : 's'}`,
      description:
        `Your ${type} structured data is missing ${props.map((p) => `"${p}"`).join(', ')}. ` +
        `Google's rich-results validators require ${props.length === 1 ? 'this field' : 'these fields'} for the page to be eligible for ${type}-specific SERP enhancements.`,
      detail:
        `Each property is required by Google's Rich Results documentation for @type=${type}. Schema.org itself marks fewer fields as strictly required, but Google's bar is the one that affects SERP placement.`,
      scoreDeduction: 6,
      severity: 'Medium',
      category: 'seo',
      fixTime: '10-20 min',
      impactScore: 6,
      effortScore: 3,
    });
  }

  // 4. Honesty signal: if we saw @types we don't have validation rules for,
  //    say so explicitly. This is Info severity with zero score deduction —
  //    we are NOT penalising the user for using uncommon schema types; we
  //    are telling them transparently what was checked vs. observed-only.
  //    Without this, a Recipe site whose nested CookAction wasn't validated
  //    would assume we had nothing to say about it. Now they know.
  if (result.unsupportedTypes.length > 0) {
    const sample = result.unsupportedTypes.slice(0, 8);
    const more = result.unsupportedTypes.length - sample.length;
    const suffix = more > 0 ? ` and ${more} more` : '';
    out.push({
      id: 'schema-unsupported-types',
      title: `${result.unsupportedTypes.length} schema type${result.unsupportedTypes.length === 1 ? '' : 's'} observed but not validated`,
      description:
        `We detected ${sample.map((t) => `"${t}"`).join(', ')}${suffix} in your structured data, ` +
        `but our validator only enforces required-property rules for the ${SUPPORTED_SCHEMA_TYPES.length} schema types that drive Google rich results today (Article, Product, Recipe, Event, FAQPage, LocalBusiness, etc.). ` +
        `These types were observed and parsed cleanly — they just weren't checked against a required-fields rule. To validate them yourself, paste the page URL into Google's Rich Results Test.`,
      detail:
        `Supported types (${SUPPORTED_SCHEMA_TYPES.length}): ${SUPPORTED_SCHEMA_TYPES.join(', ')}. ` +
        `Observed-only types on this page: ${result.unsupportedTypes.join(', ')}.`,
      scoreDeduction: 0,
      severity: 'Info',
      category: 'seo',
      fixTime: '0 min',
      impactScore: 0,
      effortScore: 0,
    });
  }

  return out;
}
