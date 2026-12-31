/**
 * Pre-scan quality gate — the single guardrail that decides whether a URL
 * gets a real audit. These tests are the contract: every reject reason
 * must fire when it should, every real site must pass, and the message
 * surfaced to the user must be specific enough to act on.
 */
import { describe, it, expect } from 'vitest';
import {
  evaluatePreScanGate,
  isRegistrarParkingRedirect,
  isForSalePage,
  isPlaceholderPage,
  isSoft404,
  isEmptyShell,
  type PreScanGateInput,
} from '../pre-scan-gate.js';

// ── Fixture builder ──────────────────────────────────────────────────────────
// Defaults represent a healthy, real site that should pass the gate.

function approxContentLen(html: string): number {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .length;
}

function buildInput(overrides: Partial<PreScanGateInput> = {}): PreScanGateInput {
  const html = overrides.html ?? `<!DOCTYPE html><html><head><title>Acme Plumbing</title>
    <meta name="description" content="Licensed plumber serving the Bay Area for 20 years.">
    </head><body><h1>Acme Plumbing</h1>
    <main><p>We fix leaky faucets, install water heaters, and clear drains.
    Call (555) 123-4567 for same-day service. Family-owned since 2004.</p>
    <h2>Services</h2><ul><li>Drain cleaning</li><li>Water heater install</li>
    <li>Leak repair</li></ul></main></body></html>`;
  return {
    originalHost: 'acmeplumbing.com',
    finalUrl: 'https://acmeplumbing.com/',
    statusCode: 200,
    failureReason: null,
    pageTitle: 'Acme Plumbing',
    html,
    contentLength: approxContentLen(html),
    ...overrides,
  };
}

// ── Network-layer gates ──────────────────────────────────────────────────────

describe('Gate: network failures', () => {
  it('rejects on DNS failure with a check-spelling message', () => {
    const r = evaluatePreScanGate(buildInput({ failureReason: 'dns', statusCode: null }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('dns');
      expect(r.message).toMatch(/couldn't find/i);
      expect(r.message).toMatch(/check the spelling/i);
    }
  });

  it('rejects on TCP refused with a "no server responding" message', () => {
    const r = evaluatePreScanGate(buildInput({ failureReason: 'refused', statusCode: null }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('tcp_refused');
      expect(r.message).toMatch(/refused the connection/i);
    }
  });

  it('rejects on TLS error with a certificate-fix message', () => {
    const r = evaluatePreScanGate(buildInput({ failureReason: 'tls', statusCode: null }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('tls');
      expect(r.message).toMatch(/SSL\/TLS certificate/i);
    }
  });

  it('rejects on connection reset with a try-again message', () => {
    const r = evaluatePreScanGate(buildInput({ failureReason: 'reset', statusCode: null }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('connection_reset');
      expect(r.message).toMatch(/reset the connection/i);
    }
  });

  it('rejects on timeout with a "try again" message', () => {
    const r = evaluatePreScanGate(buildInput({ failureReason: 'timeout', statusCode: null }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('timeout');
      expect(r.message).toMatch(/took too long/i);
    }
  });
});

// ── HTTP-status gate ─────────────────────────────────────────────────────────

describe('Gate: HTTP status', () => {
  it('rejects 404 with "try the homepage" hint', () => {
    const r = evaluatePreScanGate(buildInput({ statusCode: 404, failureReason: 'http_error' }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('http_error');
      expect(r.message).toMatch(/404 Not Found/i);
      expect(r.message).toMatch(/homepage/i);
    }
  });

  it('rejects 500 with "site is up but broken"', () => {
    const r = evaluatePreScanGate(buildInput({ statusCode: 503, failureReason: 'http_error' }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('http_error');
      expect(r.message).toMatch(/server error/i);
    }
  });

  it('rejects 403 (Forbidden) with an unexpected-response message', () => {
    const r = evaluatePreScanGate(buildInput({ statusCode: 403, failureReason: 'http_error' }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('http_error');
  });
});

// ── Registrar redirect gate ──────────────────────────────────────────────────

describe('Gate: registrar redirect', () => {
  it('rejects a domain that redirects to BigRock parking', () => {
    const r = evaluatePreScanGate(buildInput({
      originalHost: 'unconfigured.in',
      finalUrl: 'https://india.bigrock.in/parking/landing.php?domain=unconfigured.in',
      pageTitle: 'BigRock',
      html: '<html><body>parked at registrar</body></html>',
    }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('registrar_redirect');
      expect(r.message).toMatch(/parking page/i);
    }
  });

  it('rejects a domain that redirects to Sedo parking', () => {
    const r = evaluatePreScanGate(buildInput({
      originalHost: 'forsale-domain.com',
      finalUrl: 'https://www.sedoparking.com/forsale-domain.com',
      pageTitle: 'Domain available',
      html: '<html><body>this domain is available</body></html>',
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('registrar_redirect');
  });

  it('does NOT reject a real site that just redirects to www. variant', () => {
    const r = evaluatePreScanGate(buildInput({
      originalHost: 'acmeplumbing.com',
      finalUrl: 'https://www.acmeplumbing.com/',
    }));
    expect(r.go).toBe(true);
  });
});

// ── For-sale gate ────────────────────────────────────────────────────────────

describe('Gate: for-sale page', () => {
  it('rejects a Sedo-style "this domain is for sale" page', () => {
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'example.com',
      html: '<html><body><h1>example.com</h1><p>>This domain is for sale<</p>' +
            '<script src="https://parkingcrew.net/landing.js"></script></body></html>',
    }));
    // forge the body pattern markers — the test fixture above includes them
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate === 'for_sale' || r.gate === 'placeholder').toBe(true);
  });

  it('rejects an Afternic-style for-sale lander', () => {
    const html = `<html><body>
      <p>>The domain name premium-domain.com is for sale<</p>
      <p>>Make an offer on this domain<</p>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'premium-domain.com is for sale',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate === 'for_sale' || r.gate === 'placeholder').toBe(true);
  });

  it('does NOT reject a real e-commerce store that has products "for sale"', () => {
    // Real sites legitimately include "for sale" in inventory copy. We must
    // not flag them — the rule requires the exact full-sentence "this domain
    // is for sale" pattern, not the words "for sale" anywhere.
    const html = `<html><head><title>Acme Bikes</title></head><body>
      <h1>Acme Bikes</h1>
      <main><h2>Bikes for sale</h2>
      <p>We have a great selection of mountain bikes for sale this season.
      Browse our 2026 inventory below — every bike includes a 1-year warranty
      and free assembly. Visit our showroom in Portland for a test ride.</p>
      <ul><li>Trail X1 — $1,299</li><li>Mountain Pro — $2,499</li>
      <li>City Cruiser — $599</li></ul></main></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Acme Bikes',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });
});

// ── Placeholder / server-default gate ────────────────────────────────────────

describe('Gate: placeholder / server default', () => {
  it('rejects a "Welcome to nginx" default page', () => {
    const html = `<html><head><title>Welcome to nginx!</title></head>
      <body><h1>Welcome to nginx!</h1>
      <p>If you see this page, the nginx web server is successfully installed.</p>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Welcome to nginx!',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('placeholder');
  });

  it('rejects a cPanel "Future home of something cool" page', () => {
    const html = `<html><head><title>Future home of something quite cool</title></head>
      <body><h1>>Future home of something quite cool<</h1>
      <p>If you're the site owner, log in to launch this site.</p>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Future home of something quite cool',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('placeholder');
  });

  it('rejects an "Account Suspended" page', () => {
    const html = `<html><head><title>Account Suspended</title></head>
      <body><h1>>This Account has been Suspended<</h1></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Account Suspended',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('placeholder');
  });

  it('rejects an example.com (RFC-reserved) response', () => {
    const html = `<html><head><title>Example Domain</title></head>
      <body><h1>Example Domain</h1></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      originalHost: 'example.com',
      finalUrl: 'https://example.com/',
      pageTitle: 'Example Domain',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('placeholder');
  });

  it('rejects a parking page via vocabulary density (3+ tokens, short page)', () => {
    const html = `<html><head><title>premium.com</title></head><body>
      <p>This domain is parked. Coming soon.</p>
      <p>Related searches: hosting, domains, websites.</p>
      <p>Sponsored listings below.</p>
      <p>Make an offer today.</p>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'premium.com',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate === 'for_sale' || r.gate === 'placeholder').toBe(true);
  });
});

// ── Soft-404 gate ────────────────────────────────────────────────────────────

describe('Gate: soft 404', () => {
  it('rejects a 200-status page with title "404 Page Not Found"', () => {
    const html = `<html><head><title>404 - Page Not Found</title></head>
      <body><h1>404</h1><p>Sorry, this page doesn't exist.</p></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: '404 - Page Not Found',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('soft_404');
  });

  it('rejects a thin "page you requested was not found" body', () => {
    const html = `<html><head><title>Acme</title></head><body>
      <p>The page you requested was not found.</p></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Acme',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('soft_404');
  });

  it('does NOT reject a long article that mentions 404 errors in passing', () => {
    const longBody = 'Lorem ipsum dolor sit amet. '.repeat(200);
    const html = `<html><head><title>Understanding HTTP status codes - DevBlog</title></head>
      <body><h1>Understanding HTTP status codes</h1>
      <main><p>${longBody}</p>
      <h2>404 Not Found</h2>
      <p>The 404 status code means a page was not found.${longBody}</p>
      </main></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Understanding HTTP status codes - DevBlog',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });
});

// ── Empty-shell gate ─────────────────────────────────────────────────────────

describe('Gate: empty SPA shell', () => {
  it('rejects a JS-only SPA with no rendered content', () => {
    const html = `<!DOCTYPE html><html><head><title>App</title></head>
      <body><div id="root"></div>
      <script src="/main.js"></script></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'App',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) expect(r.gate).toBe('empty_shell');
  });

  it('does NOT reject a small but real site with an h1 and a paragraph', () => {
    const html = `<!DOCTYPE html><html><head><title>Joe's Pizza</title></head>
      <body><h1>Joe's Pizza</h1>
      <p>Open daily 11am–10pm. Call (555) 234-5678 for delivery.</p>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: "Joe's Pizza",
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });
});

// ── Real sites that MUST pass (regression guard) ────────────────────────────

describe('Gate: real sites must pass — any platform, any thinness', () => {
  it('REJECTS a default-themed WordPress install with default tagline (real-world: dlik.in)', () => {
    // History: this test originally asserted r.go === true on the theory that
    // "a default WP install is a real site, just thin". In production that
    // produced an 86/100 on dlik.in (an untouched WP install), because
    // Lighthouse runs fast on a near-empty page and the engine has nothing
    // to penalize. An 86 on a site that is provably unconfigured is a lie
    // dressed as data — worse than refusing to score.
    //
    // The default WP tagline ("Just another WordPress site") is a near-perfect
    // signal that the owner has not configured the site: it's the very first
    // thing every WP setup tutorial tells you to change. Real WP sites do
    // not leave it in place. So we now reject this case with a specific
    // "configure your site first" message — see UNCONFIGURED_CMS_TEXT_PATTERNS
    // in pre-scan-gate.ts.
    const html = `<!DOCTYPE html><html lang="en"><head>
      <title>My blog – Just another WordPress site</title></head>
      <body class="home blog"><header><h1>My blog</h1>
      <p class="tagline">Just another WordPress site</p></header>
      <main><article><h2>Hello world!</h2>
      <p>Welcome to WordPress. This is your first post. Edit or delete it,
      then start writing! WordPress lets you create posts and pages from
      the dashboard. You can change your theme, add plugins, and customize
      everything to make your site your own.</p>
      </article></main>
      <footer>Proudly powered by WordPress</footer></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      originalHost: 'dlik.in',
      finalUrl: 'https://dlik.in/',
      pageTitle: 'My blog – Just another WordPress site',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(false);
    if (!r.go) {
      expect(r.gate).toBe('placeholder');
      expect(r.message).toMatch(/WordPress/);
    }
  });

  it('passes a Shopify default-themed store', () => {
    const html = `<html><head><title>My Store</title></head>
      <body><nav>Catalog Contact</nav>
      <h1>Welcome to my store</h1>
      <main><p>This is your store homepage. Add products and customize your theme.</p>
      <section><h2>Featured products</h2><div>No products yet</div></section>
      </main></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'My Store',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });

  it('passes a Wix default-template site', () => {
    const html = `<html><head><title>My Site</title></head>
      <body data-platform="wix"><h1>Welcome to my site!</h1>
      <p>This is a paragraph. Click here to add your own text.</p>
      <section><h2>About</h2><p>I'm a paragraph. Click here to add your own text.</p></section>
      </body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'My Site',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });

  it('passes a real "coming soon" launch page that is actually a real site', () => {
    // A real product launch page that says "coming soon" once is a real site,
    // not a parked domain. We require multiple parking signals to flag.
    const html = `<html><head><title>SaaSCo - Launching soon</title>
      <meta name="description" content="The new way to manage projects."/>
      </head><body><h1>SaaSCo is coming soon</h1>
      <main><p>We're a small team building a better project-management tool.
      Sign up below to be the first to know when we launch.</p>
      <h2>What we do</h2>
      <p>SaaSCo helps small teams manage projects without the bloat of
      enterprise tools. Built by founders who lived the pain.</p>
      <h2>About the founders</h2>
      <p>Sarah and Mike previously founded two startups together. Reach
      us at hello@saasco.example anytime.</p>
      <form><input type="email" placeholder="Email" /><button>Notify me</button></form>
      </main></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'SaaSCo - Launching soon',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });

  it('passes a small portfolio site mentioning "for sale" in a project case study', () => {
    const html = `<html><head><title>Jane Doe — Designer</title></head>
      <body><h1>Jane Doe</h1>
      <main><h2>Selected work</h2>
      <article><h3>Real estate listing platform</h3>
      <p>I designed the homepage flow for a real estate company. Their
      listings showed homes for sale across the Pacific Northwest. The
      redesign improved click-through by 32% in three months.</p>
      </article></main></body></html>`;
    const r = evaluatePreScanGate(buildInput({
      pageTitle: 'Jane Doe — Designer',
      html,
      contentLength: approxContentLen(html),
    }));
    expect(r.go).toBe(true);
  });
});

// ── Helper-function unit tests ──────────────────────────────────────────────

describe('isRegistrarParkingRedirect — direct unit tests', () => {
  it('does not flag a same-host www. redirect', () => {
    expect(isRegistrarParkingRedirect('acme.com', 'https://www.acme.com/')).toBe(false);
  });
  it('flags a redirect to bigrock parking', () => {
    expect(isRegistrarParkingRedirect('whatever.in', 'https://india.bigrock.in/parking/x')).toBe(true);
  });
  it('does not flag if final URL is malformed', () => {
    expect(isRegistrarParkingRedirect('acme.com', 'not-a-url')).toBe(false);
  });
});

describe('isForSalePage — direct unit tests', () => {
  it('flags by title alone', () => {
    expect(isForSalePage('This Domain is For Sale', '<html></html>')).toBe(true);
  });
  it('does not flag a real product page that says "for sale" in copy', () => {
    expect(isForSalePage('Bikes for sale | Acme', '<html><body><p>We have bikes for sale.</p></body></html>')).toBe(false);
  });
});

describe('isPlaceholderPage — direct unit tests', () => {
  it('does NOT flag a 50-byte empty body (responsibility moved to isEmptyShell)', () => {
    // The "truly empty" check used to live here; it now lives in
    // isEmptyShell so the user gets a more accurate reason ("no
    // rendered content" vs the misleading "placeholder page").
    expect(isPlaceholderPage(null, '<html></html>', 0)).toBe(false);
  });
  it('does not flag a small real site', () => {
    const html = '<html><head><title>Joe\'s Pizza</title></head><body><h1>Joe\'s Pizza</h1><p>Open daily.</p></body></html>';
    expect(isPlaceholderPage("Joe's Pizza", html, approxContentLen(html))).toBe(false);
  });

  // Real-world regression: dlik.in scored 86 because the gate let an
  // unconfigured WordPress install through. The default WP tagline is the
  // strongest possible "this site has not been configured" signal.
  it('flags an unconfigured WordPress install via the default tagline in the title', () => {
    const html = '<html><head><title>My blog – Just another WordPress site</title></head><body><h1>Hello world!</h1><p>Welcome to WordPress. This is your first post.</p></body></html>';
    expect(isPlaceholderPage('My blog – Just another WordPress site', html, approxContentLen(html))).toBe(true);
  });
  it('flags an unconfigured WordPress install via the default tagline in body text', () => {
    const html = '<html><head><title>Site Title</title></head><body><p>Site Title — Just another WordPress site</p><p>Hello world.</p></body></html>';
    expect(isPlaceholderPage('Site Title', html, approxContentLen(html))).toBe(true);
  });
  it('does NOT flag a real WordPress site whose owner customized the tagline', () => {
    const html = '<html><head><title>Acme Bakery — Fresh Bread Daily</title></head><body><h1>Acme Bakery</h1><p>Wood-fired sourdough since 2010.</p><script src="/wp-content/themes/twentytwentyfour/script.js"></script></body></html>';
    expect(isPlaceholderPage('Acme Bakery — Fresh Bread Daily', html, approxContentLen(html))).toBe(false);
  });
  it('flags an unconfigured Ghost install via its default subtitle', () => {
    const html = '<html><head><title>My Site</title><meta name="description" content="Thoughts, stories and ideas"></head><body><p>Thoughts, stories and ideas</p></body></html>';
    expect(isPlaceholderPage('My Site', html, approxContentLen(html))).toBe(true);
  });
});

describe('isSoft404 — direct unit tests', () => {
  it('flags exactly title="404 - Page Not Found" + thin body', () => {
    const html = '<html><body><p>Not found</p></body></html>';
    expect(isSoft404('404 - Page Not Found', html, approxContentLen(html))).toBe(true);
  });
  it('does not flag long content that includes the phrase 404', () => {
    const long = 'Real content. '.repeat(100);
    const html = `<html><body><p>${long}</p></body></html>`;
    expect(isSoft404('Tech blog', html, approxContentLen(html))).toBe(false);
  });
});

describe('isEmptyShell — direct unit tests', () => {
  it('flags an empty React-style shell', () => {
    expect(isEmptyShell('<html><body><div id="root"></div></body></html>', 0)).toBe(true);
  });
  it('does not flag a body with a real h1', () => {
    expect(isEmptyShell('<html><body><h1>Hi</h1></body></html>', 2)).toBe(false);
  });
  it('does not flag any body with > 200 visible chars', () => {
    expect(isEmptyShell('<html><body><div></div></body></html>', 250)).toBe(false);
  });
});

// Explicit challenge interstitials are not evidence of a site's quality.
describe('Gate: access verification interstitials', () => {
  const cases = [
    { statusCode: 200, pageTitle: 'Security Verification', html: '<html><body><h1>Security Verification</h1><main><p>Verify that you are human to continue.</p><script>var webdriverCheck = true;</script></main></body></html>' },
    { statusCode: 503, pageTitle: 'Just a moment...', html: '<html><body><h1>Checking your browser</h1><p>Enable JavaScript and cookies to continue.</p><script src="/cdn-cgi/challenge-platform/x.js"></script></body></html>' },
    { statusCode: 200, pageTitle: 'Verify you are human', html: '<html><body><h1>Verify you are human</h1><main><p>Verify you are human to continue.</p></main></body></html>' },
  ];
  for (const fixture of cases) {
    it('rejects HTTP ' + fixture.statusCode + ' / ' + fixture.pageTitle, () => {
      const r = evaluatePreScanGate(buildInput({ ...fixture, contentLength: approxContentLen(fixture.html), failureReason: fixture.statusCode >= 400 ? 'http_error' : null }));
      expect(r.go).toBe(false);
      if (!r.go) { expect(r.gate).toBe('access_challenge'); expect(r.message).toMatch(/No scores were generated/); }
    });
  }
  it('allows a normal contact form with CAPTCHA', () => {
    const html = '<html><body><h1>Contact us</h1><main><p>Send a message to our support team.</p><form><label>Verify you are human</label><div class="g-recaptcha"></div></form></main></body></html>';
    expect(evaluatePreScanGate(buildInput({ pageTitle: 'Contact us', html, contentLength: approxContentLen(html) })).go).toBe(true);
  });
  it('allows a substantive security article mentioning webdriverCheck', () => {
    const html = '<html><body><h1>Access denied: browser verification explained</h1><main><article><p>Our guide explains browser security and the webdriverCheck property.</p><p>Contact our team to learn about browser verification.</p></article></main></body></html>';
    expect(evaluatePreScanGate(buildInput({ pageTitle: 'Browser security guide', html, contentLength: approxContentLen(html) })).go).toBe(true);
  });
  it('does not treat generic HTTP 503 as an access challenge', () => {
    const r = evaluatePreScanGate(buildInput({ statusCode: 503, failureReason: 'http_error' }));
    if (!r.go) expect(r.gate).toBe('http_error');
    expect(r.go).toBe(false);
  });
});
