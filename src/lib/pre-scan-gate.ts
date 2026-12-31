/**
 * Pre-scan quality gate for the audit engine.
 *
 * The engine must refuse to score anything that isn't a real, live, public
 * website. Scanning a parked domain, a registrar holding page, an
 * un-configured server-default page, or a soft-404 produces a misleading
 * audit and destroys credibility. This module is the *single source of
 * truth* for what counts as "ready to scan".
 *
 * The gate runs deterministic, ordered checks. Each check has a stable
 * `gate` name and a user-facing `message` that explains exactly why the
 * scan stopped — so the user always knows what to fix before retrying.
 *
 * Pure, dependency-free, fully unit-tested. Importable from both the
 * audit endpoint (server-side) and tests, without booting Express.
 *
 * Contract:
 *   evaluatePreScanGate(input) →
 *     { go: true }                                 // everything checks out
 *     { go: false, gate: GateName, message }       // explicit reject reason
 */

// ── Public types ─────────────────────────────────────────────────────────────

export type PreScanGateName =
  | 'dns'                  // DNS lookup failed — domain doesn't resolve
  | 'tcp_refused'          // TCP connection refused (no server listening)
  | 'tls'                  // SSL/TLS handshake failed (expired/invalid cert)
  | 'connection_reset'     // TCP RST mid-request
  | 'timeout'              // Server didn't respond within the budget
  | 'http_error'           // 4xx/5xx response on entry-point URL
  | 'oversize'             // decoded public response exceeded the scanner's bound
  | 'budget'               // cumulative direct-fetch budget exhausted
  | 'access_challenge'     // Verification/interstitial instead of the requested page
  | 'registrar_redirect'   // Final URL is on a known registrar/parking host
  | 'for_sale'             // Page advertises domain for sale
  | 'placeholder'          // Server-default / hosting-default / suspended
  | 'soft_404'             // 200 OK but body says "not found" / "404"
  | 'empty_shell';         // JS-only SPA shell with no rendered content

export interface PreScanGateInput {
  /** Original hostname the user typed (e.g. "example.com"). */
  originalHost: string;
  /** Final URL the response came from after redirects. */
  finalUrl: string;
  /** HTTP status code from the entry-point response. */
  statusCode: number | null;
  /** Typed failure mode from the network probe, if any. */
  failureReason:
    | 'dns'
    | 'timeout'
    | 'refused'
    | 'tls'
    | 'reset'
    | 'http_error'
    | 'oversize'
    | 'budget'
    | 'unknown'
    | null;
  /** Title parsed from the HTML, if any. */
  pageTitle: string | null;
  /** Raw HTML body. */
  html: string;
  /** Visible-text length (script/style stripped). */
  contentLength: number;
}

export type PreScanGateResult =
  | { go: true }
  | { go: false; gate: PreScanGateName; message: string };

// ── Detection rule sets ──────────────────────────────────────────────────────
//
// These are conservative on purpose. Every pattern is anchored or full-phrase
// to avoid false-positives on real sites that happen to mention "coming soon"
// once or have a "for sale" item in their inventory.

/** Titles that ONLY appear on parked / placeholder / suspended pages. */
const PLACEHOLDER_TITLE_PATTERNS: readonly RegExp[] = [
  // For-sale landers
  /^domain\s*(is\s*)?(for\s*sale|parking|parked)$/i,
  /^buy\s+this\s+domain$/i,
  /^this\s+domain\s+is\s+for\s+sale$/i,
  /^this\s+website\s+is\s+(parked|under\s+construction)/i,
  // Coming-soon / under-construction landers
  /^under\s+construction$/i,
  /^website\s+coming\s+soon$/i,
  /^coming\s+soon$/i,
  /^this\s+site\s+is\s+under\s+construction$/i,
  // Server defaults
  /^default\s+web\s+site\s+page$/i,
  /^welcome\s+to\s+nginx[!.]?$/i,
  /^apache\s+http\s+server\s+test\s+page$/i,
  /^it\s+works!$/i,
  /^test\s+page\s+for\s+the\s+nginx/i,
  /^iis\s+windows\s+server$/i,
  // Hosting / control-panel defaults
  /^future\s+home\s+of\s+something\s+(quite\s+)?cool$/i,
  /^web\s+hosting\s*[-—|]\s*courtesy\s+of/i,
  /^plesk\s+default\s+page$/i,
  /^hostinger\s*-\s*coming\s+soon$/i,
  /^godaddy\s*[-—|]\s*coming\s+soon$/i,
  /^domain\s+default\s+page$/i,
  // Suspension / quota
  /^account\s+suspended$/i,
  /^bandwidth\s+limit\s+exceeded$/i,
  // RFC-reserved demo domain
  /^example\s+domain$/i,
];

/** Body markers conclusive of a domain-for-sale lander. */
const FOR_SALE_BODY_PATTERNS: readonly RegExp[] = [
  // Embedded parking-network scripts/iframes
  /src=["'][^"']*parkingcrew\.net/i,
  /src=["'][^"']*bodis\.com\/park/i,
  /src=["'][^"']*sedo\.com\/search/i,
  /src=["'][^"']*above\.com/i,
  /src=["'][^"']*dnsrsearch\.com/i,
  /src=["'][^"']*voodoo\.rentals/i,
  /sedoparking|parkingcrew|bodisparking/i,
  // Full-sentence "for sale" copy (anchored inside element text)
  />\s*this\s+domain\s+is\s+for\s+sale\s*</i,
  />\s*buy\s+this\s+domain\s+name\s*</i,
  />\s*this\s+domain\s+may\s+be\s+for\s+sale\s*</i,
  />\s*this\s+domain\s+has\s+expired\s*</i,
  />\s*the\s+domain\s+name\s+\S+\s+is\s+for\s+sale\s*</i,
  />\s*make\s+(an\s+)?offer\s+on\s+this\s+domain\s*</i,
  />\s*inquire\s+about\s+this\s+domain\s*</i,
  /underconstruction\.page/i,
];

/** Body markers conclusive of a placeholder / server-default page. */
const PLACEHOLDER_BODY_PATTERNS: readonly RegExp[] = [
  /welcome\s+to\s+nginx[!.]\s*<\/h1>/i,
  /apache\s+http\s+server\s+test\s+page.*<\/h1>/i,
  />\s*future\s+home\s+of\s+something\s+(quite\s+)?cool\s*</i,
  />\s*web\s+server('?s)?\s+default\s+page\s*</i,
  />\s*this\s+account\s+has\s+been\s+suspended\s*</i,
  />\s*bandwidth\s+limit\s+exceeded\s*</i,
];

/**
 * Default CMS strings that are present ONLY on un-configured installs.
 *
 * The rule for this list: the string must ship out-of-the-box AND must be
 * something the owner is forced to see in their admin UI on first login,
 * meaning if it survives to the public site they have demonstrably not
 * touched the configuration. Real businesses always change these — even
 * a "Just another WordPress site" tagline is the first thing every WP
 * tutorial tells you to fix.
 *
 * A scan against an unconfigured CMS produces a meaningless score
 * (Lighthouse runs fast on a near-empty page; signals fire green by
 * default). Better to gate it and tell the user to configure first
 * than to hand them a misleading 86/100.
 *
 * IMPORTANT: each pattern checks the rendered TEXT (post-htmlToText),
 * not raw HTML. This avoids matching the strings inside CMS source code,
 * comments, or admin paths that are not user-visible.
 */
const UNCONFIGURED_CMS_TEXT_PATTERNS: readonly RegExp[] = [
  // WordPress: ships as the site tagline on every fresh install. Visible in
  // the title tag, header, and Open Graph description until changed.
  /just\s+another\s+wordpress\s+site/i,
  // Ghost: default site description on fresh install.
  /thoughts,?\s+stories\s+and\s+ideas/i,
  // Drupal: default front-page node title.
  /no\s+front\s+page\s+content\s+has\s+been\s+created\s+yet/i,
  // Joomla: default sample-data marker that survives on un-themed installs.
  /^\s*home\s*-\s*joomla!\s*$/i,
];

/**
 * Single phrases that, if 3+ distinct ones appear on a SHORT page, indicate
 * a parking page even when no individual phrase is conclusive.
 */
const PARKING_VOCAB_TOKENS: readonly string[] = [
  'this domain', 'buy this', 'for sale', 'make an offer', 'domain inquiry',
  'related links', 'sponsored listings', 'related searches',
  'coming soon', 'under construction', 'parked',
];

/**
 * Hostnames that registrars / hosts redirect un-configured domains TO.
 * If the user typed `theirdomain.com` and the response final URL is on one
 * of these hosts, the domain doesn't actually serve a real site.
 *
 * IMPORTANT: each pattern matches against the FINAL hostname only, AFTER
 * verifying the final host differs from the user's original (so a real
 * site on `*.godaddysites.com` typed directly does not trigger).
 */
const REGISTRAR_PARKING_HOSTS: readonly RegExp[] = [
  // GoDaddy
  /\.godaddysites\.com$/i,
  /\.parkingcrew\.net$/i,
  /godaddy\.com\/parking/i,
  /\.mcc\.godaddy\.com$/i,
  // Namecheap / Bodis
  /^parkingpage\.namecheap\.com$/i,
  /\.parkingpage\.com$/i,
  /\.bodis\.com$/i,
  // Sedo / DAN
  /\.sedoparking\.com$/i,
  /\.sedo\.com$/i,
  /\.dan\.com$/i,
  /\.undeveloped\.com$/i,
  // Afternic / HugeDomains
  /\.afternic\.com$/i,
  /\.hugedomains\.com$/i,
  // Network Solutions / Web.com
  /\.networksolutions\.com$/i,
  /\.web\.com$/i,
  // Hover / Tucows
  /\.hover\.com$/i,
  // 1&1 IONOS default
  /\.ionos\.com\/parking/i,
  // Generic for-sale
  /^buydomains\./i,
  /\.uniregistry\.com$/i,
  // Above.com / Trellian / DNSrsearch parking networks
  /\.above\.com$/i,
  /\.trellian\.com$/i,
  /\.dnsrsearch\.com$/i,
  // BigRock / ResellerClub / PublicDomainRegistry
  /\.bigrock\.in$/i,
  /\.resellerclub\.com$/i,
  /\.publicdomainregistry\.com$/i,
  // Hostinger / Bluehost / HostGator default landings
  /\.hostingercom\.com$/i,
  /\.bluehost\.com\/cgi/i,
  /\.hostgator\.com\/cgi/i,
  // Squarespace / Wix un-published placeholder routes
  /\.squarespace-cdn\.com\/.*\/parking/i,
  /^www\.wix\.com$/i,
  /^_assets\.wix\.com$/i,
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function htmlToText(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Returns `true` when the final URL is a registrar parking redirect. */
export function isRegistrarParkingRedirect(originalHost: string, finalUrl: string): boolean {
  let finalHost: string;
  try {
    finalHost = new URL(finalUrl).hostname.toLowerCase();
  } catch {
    return false;
  }
  const orig = originalHost.toLowerCase().replace(/^www\./, '');
  const fin = finalHost.replace(/^www\./, '');
  // Same host or subdomain relationship → not a redirect to a parking host
  if (fin === orig || fin.endsWith('.' + orig) || orig.endsWith('.' + fin)) return false;
  return REGISTRAR_PARKING_HOSTS.some(p => p.test(finalHost));
}

/** Returns `true` if the page advertises the domain for sale. */
export function isForSalePage(title: string | null, html: string): boolean {
  if (title) {
    const t = title.trim();
    if (/^(domain\s*(is\s*)?(for\s*sale|parking|parked)|buy\s+this\s+domain|this\s+domain\s+is\s+for\s+sale)$/i.test(t)) {
      return true;
    }
  }
  return FOR_SALE_BODY_PATTERNS.some(p => p.test(html));
}

/** Returns `true` if the page is a server-default / suspended / placeholder. */
export function isPlaceholderPage(title: string | null, html: string, contentLength: number): boolean {
  if (title && PLACEHOLDER_TITLE_PATTERNS.some(p => p.test(title.trim()))) return true;
  if (PLACEHOLDER_BODY_PATTERNS.some(p => p.test(html))) return true;

  // Unconfigured-CMS detection: check both title and rendered text. A real
  // site never leaves these strings in place — they're the first thing every
  // setup tutorial tells the owner to change.
  const renderedText = htmlToText(html);
  if (title && UNCONFIGURED_CMS_TEXT_PATTERNS.some(p => p.test(title))) return true;
  if (UNCONFIGURED_CMS_TEXT_PATTERNS.some(p => p.test(renderedText))) return true;

  // Vocabulary-density layer: 3+ distinct parking phrases on a short page.
  const text = renderedText.toLowerCase();
  if (text.length < 8000) {
    let hits = 0;
    for (const token of PARKING_VOCAB_TOKENS) {
      if (text.includes(token)) hits++;
    }
    if (hits >= 3) return true;
  }

  // Note: "truly empty" detection lives in isEmptyShell, not here. Keeping
  // them separate gives the user a more accurate reason ("no rendered
  // content" vs "a placeholder page").
  return false;
}

/**
 * Returns `true` if the page returned 200 OK but the visible content
 * literally tells the user the page wasn't found. Common on misconfigured
 * SPAs and CMSes that serve a "404" view at status 200.
 *
 * Conservative: requires either a "404" lockup OR a "page not found"
 * lockup PLUS a thin body — so legitimate articles that mention 404s
 * in their text don't false-positive.
 */
export function isSoft404(title: string | null, html: string, contentLength: number): boolean {
  const titleTrim = (title ?? '').trim();
  const titleSays404 =
    /^(404\b|page\s+not\s+found\b|not\s+found\b|error\s*404\b)/i.test(titleTrim) ||
    /\b(404\s*[-–—|]\s*(page\s+)?not\s+found|page\s+not\s+found\s*[-–—|])/i.test(titleTrim);
  const text = htmlToText(html).toLowerCase();
  const bodySays404 =
    /\b404\b[\s\S]{0,80}\bnot\s+found\b/.test(text) ||
    /\bpage\s+(?:you\s+(?:were\s+)?(?:looking\s+for|requested))\s+(?:was\s+not\s+found|doesn'?t\s+exist|cannot\s+be\s+found)\b/.test(text) ||
    /\b(?:sorry,?\s+)?(?:this\s+page|the\s+page)\s+(?:does(?:n'?t| not)\s+exist|cannot\s+be\s+found|was\s+not\s+found)\b/.test(text);

  // A long, content-rich page that *mentions* 404 in passing is fine.
  // Only flag soft-404s when the page is also thin (< 600 visible chars).
  if (titleSays404 && contentLength < 1200) return true;
  if (bodySays404 && contentLength < 600) return true;
  return false;
}

/**
 * Returns `true` for JS-only SPA shells that responded 200 but produced
 * essentially no rendered HTML content. We treat "no <h1>, no <p>, no
 * <main>, no semantic content" + a body smaller than 200 visible chars
 * as an empty shell — auditing it produces a meaningless score.
 */
export function isEmptyShell(html: string, contentLength: number): boolean {
  if (contentLength >= 200) return false;
  // Has any meaningful structural element with content?
  const hasH1 = /<h1\b[^>]*>\s*\S/i.test(html);
  const hasMain = /<main\b[^>]*>\s*\S/i.test(html);
  const hasArticle = /<article\b[^>]*>\s*\S/i.test(html);
  const hasParagraph = /<p\b[^>]*>\s*\S{20,}/i.test(html); // a paragraph with real content
  if (hasH1 || hasMain || hasArticle || hasParagraph) return false;
  // No structural content + tiny visible text → empty shell.
  return true;
}

/**
 * Recognize explicit access interstitials, not a normal page containing a
 * CAPTCHA widget or an article discussing bot protection. The audit cannot
 * legitimately score an access challenge as the requested website.
 */
export function isAccessChallengePage(title: string | null, html: string): boolean {
  const verificationTitle = /^(?:just a moment[.!…]*|checking your browser(?: before accessing.*)?|(?:security|browser|human) verification|verify (?:that )?you are (?:a )?human|please (?:wait|verify)|access denied|attention required[!\s]*(?:\|\s*cloudflare)?)$/i.test((title ?? '').trim());
  const headings = [...html.matchAll(/<h[12]\b[^>]*>([\s\S]*?)<\/h[12]>/gi)]
    .map(match => htmlToText(match[1] ?? ''));
  const verificationHeading = headings.some(heading =>
    /^(?:verifying (?:your browser|that you are human)|checking your browser|verify (?:that )?you are (?:a )?human|security verification|browser verification|access denied|please wait)[.!…]*$/i.test(heading));
  const providerMarker = /(?:\bwebdriverCheck\b|\/cdn-cgi\/challenge-platform\/|\b_cf_chl_opt\b|\bcf-challenge-running\b|\bpx-captcha\b)/i.test(html);
  const visible = htmlToText(html);
  const explicitInterstitial = /(?:checking your browser before accessing|verify (?:that )?you are (?:a )?human to continue|performing security verification|enable javascript and cookies to continue)/i.test(visible);
  return (verificationTitle || verificationHeading) &&
    (providerMarker || (explicitInterstitial && visible.length < 1200));
}

// ── The gate ────────────────────────────────────────────────────────────────

/**
 * The single source of truth for "is this site ready to scan?".
 *
 * Runs gates in deterministic order. Returns the FIRST failing gate so
 * the user gets the most relevant explanation of why the scan stopped.
 */
export function evaluatePreScanGate(input: PreScanGateInput): PreScanGateResult {
  const host = input.originalHost.toLowerCase();

  // ── Network-layer gates (probe failures) ──────────────────────────────────

  if (input.failureReason === 'budget') {
    return { go: false, gate: 'budget', message: `The audit of "${host}" reached its aggregate direct-fetch resource limit. No scores were generated from unfinished evidence. Try a smaller page or sitemap.` };
  }

  if (input.failureReason === 'oversize') {
    return {
      go: false,
      gate: 'oversize',
      message: `"${host}" returned a page, robots file, or sitemap above the 8 MiB decoded response limit. No scores were generated from incomplete content. Try a smaller page or sitemap.`,
    };
  }

  if (input.failureReason === 'dns') {
    return {
      go: false,
      gate: 'dns',
      message: `We couldn't find "${host}". The domain doesn't resolve in DNS — check the spelling, and confirm the site loads in your browser first.`,
    };
  }

  if (input.failureReason === 'refused') {
    return {
      go: false,
      gate: 'tcp_refused',
      message: `"${host}" refused the connection. The domain resolves but no web server is responding on it. Confirm the site is live before re-running.`,
    };
  }

  if (input.failureReason === 'tls') {
    return {
      go: false,
      gate: 'tls',
      message: `"${host}" has an SSL/TLS certificate problem (expired or invalid). Browsers will block visitors with a security warning. Fix the certificate, then re-run the audit.`,
    };
  }

  if (input.failureReason === 'reset') {
    return {
      go: false,
      gate: 'connection_reset',
      message: `"${host}" reset the connection mid-request. The host may be unstable or rate-limiting automated requests. Try again in a moment.`,
    };
  }

  if (input.failureReason === 'timeout') {
    return {
      go: false,
      gate: 'timeout',
      message: `"${host}" took too long to respond. The site may be down or blocking automated requests. Try again in a moment.`,
    };
  }

  if (isAccessChallengePage(input.pageTitle, input.html)) {
    return {
      go: false,
      gate: 'access_challenge',
      message: `"${host}" returned a browser/security verification page instead of the requested content. No scores were generated. Check your hosting or access settings and use a supported audit route; we will not bypass the verification.`,
    };
  }

  // ── HTTP-status gate ──────────────────────────────────────────────────────

  if (
    input.failureReason === 'http_error' ||
    (input.statusCode !== null && input.statusCode >= 400)
  ) {
    const code = input.statusCode;
    if (code === 404 || code === 410) {
      return {
        go: false,
        gate: 'http_error',
        message: `"${host}" is live, but the URL you entered returned ${code} Not Found. Try the homepage of the site (e.g. https://${host}/) and re-run.`,
      };
    }
    if (code !== null && code >= 500) {
      return {
        go: false,
        gate: 'http_error',
        message: `"${host}" is responding with a server error (${code}). The site is up but broken — fix the server-side issue and re-run.`,
      };
    }
    return {
      go: false,
      gate: 'http_error',
      message: `"${host}" returned an unexpected response (HTTP ${code ?? 'unknown'}). Confirm the site loads in a browser, then re-run.`,
    };
  }

  // ── Content-layer gates (server responded 2xx/3xx — now check what came back) ─

  if (isRegistrarParkingRedirect(host, input.finalUrl)) {
    return {
      go: false,
      gate: 'registrar_redirect',
      message: `"${host}" is registered, but it's pointing at a registrar parking page right now — not a real website. Update your DNS to point at your hosting provider, then re-run.`,
    };
  }

  if (isForSalePage(input.pageTitle, input.html)) {
    return {
      go: false,
      gate: 'for_sale',
      message: `"${host}" is showing a "domain for sale" page rather than a real site. Once the domain is live with real content, re-run the audit.`,
    };
  }

  // Soft-404 runs BEFORE placeholder because a "404 - Page Not Found"
  // title is more specific (and more actionable) than the generic
  // placeholder message.
  if (isSoft404(input.pageTitle, input.html, input.contentLength)) {
    return {
      go: false,
      gate: 'soft_404',
      message: `"${host}" returned a "page not found" response (with a 200 status). Try the homepage of the site (e.g. https://${host}/) and re-run.`,
    };
  }

  if (isPlaceholderPage(input.pageTitle, input.html, input.contentLength)) {
    // If the cause is an unconfigured CMS, give a more actionable message
    // than the generic "default page" wording.
    const renderedText = htmlToText(input.html);
    const titleStr = input.pageTitle ?? '';
    const cmsName =
      /just\s+another\s+wordpress\s+site/i.test(titleStr) || /just\s+another\s+wordpress\s+site/i.test(renderedText) ? 'WordPress'
      : /thoughts,?\s+stories\s+and\s+ideas/i.test(titleStr) || /thoughts,?\s+stories\s+and\s+ideas/i.test(renderedText) ? 'Ghost'
      : /no\s+front\s+page\s+content\s+has\s+been\s+created\s+yet/i.test(renderedText) ? 'Drupal'
      : /joomla!/i.test(titleStr) ? 'Joomla'
      : null;

    const message = cmsName
      ? `"${host}" looks like a fresh ${cmsName} install with default content (e.g. the "${cmsName === 'WordPress' ? 'Just another WordPress site' : cmsName === 'Ghost' ? 'Thoughts, stories and ideas' : 'default'}" tagline). Replace the default content and tagline with your real site, then re-run — auditing an unconfigured install produces misleading scores.`
      : `"${host}" is showing a default hosting / server placeholder page (e.g. "Welcome to nginx", cPanel default, suspended account). Publish your real site, then re-run.`;

    return {
      go: false,
      gate: 'placeholder',
      message,
    };
  }

  // Empty-shell runs LAST among content gates — it's the catch-all for
  // "responded 200 but produced nothing scannable". Anything that should
  // have a more specific reason (parked, for-sale, suspended, soft-404)
  // gets caught by the gates above first.
  if (isEmptyShell(input.html, input.contentLength)) {
    return {
      go: false,
      gate: 'empty_shell',
      message: `"${host}" responded, but the page has no rendered content — it's likely a client-side app that needs JavaScript to render. We audit the served HTML; ask your developer to enable server-side rendering or pre-rendering, then re-run.`,
    };
  }

  return { go: true };
}
