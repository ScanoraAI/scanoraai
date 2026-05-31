/**
 * Strict parked-page detection — the audit engine must refuse to score
 * domains that don't have a real, live website. Scanning a registrar
 * placeholder, a hosting "future home of something cool" page, or a
 * Sedo/Bodis/Afternic for-sale page would produce a misleading audit
 * of someone else's holding page and destroy our credibility.
 *
 * These tests pin down both directions:
 *   - Known real-world parking/placeholder pages MUST be flagged.
 *   - Real customer sites (even small ones) MUST NOT be flagged.
 */
import { describe, it, expect } from 'vitest';
import { isParkedPage, isRegistrarRedirectTarget } from '../POST.js';

// ── Helpers ────────────────────────────────────────────────────────────────
// `contentLength` is the visible-text length the probe extracts. For tests
// we approximate it by stripping tags and counting characters.
function approxContentLen(html: string): number {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .length;
}

describe('isParkedPage — must flag known parking / placeholder pages', () => {
  it('flags a Sedo / parkingcrew embedded parking page (modern, full-rendered)', () => {
    const html = `<!DOCTYPE html><html><head><title>example.com</title></head>
<body><div class="parking">
<h1>example.com</h1>
<p>This domain may be for sale</p>
<iframe src="https://www.parkingcrew.net/lander.html?domain=example.com" width="100%" height="600"></iframe>
<p>Related searches</p>
<ul><li>Cheap flights</li><li>Hotels</li><li>Car rental</li></ul>
</div></body></html>`;
    expect(isParkedPage('example.com', html, approxContentLen(html))).toBe(true);
  });

  it('flags a GoDaddy "Buy this domain" full page even when content is large', () => {
    const html = `<html><head><title>Buy this domain</title></head>
<body>${'<div>filler content '.repeat(200)}</div>
<script>// godaddy parking</script></body></html>`;
    expect(isParkedPage('Buy this domain', html, approxContentLen(html))).toBe(true);
  });

  it('flags a cPanel default "Future home of something cool" page', () => {
    const html = `<html><head><title>Future Home of Something Quite Cool</title></head>
<body><h1>Future home of something quite cool</h1>
<p>If you are the site owner, please log in to your hosting account.</p></body></html>`;
    expect(isParkedPage('Future Home of Something Quite Cool', html, approxContentLen(html))).toBe(true);
  });

  it('flags a "This domain is for sale" page rendered via Bodis', () => {
    const html = `<html><head><title>foo.com - Domain for sale</title></head>
<body><div>
<h1>foo.com</h1>
<p>This domain is for sale</p>
<p>Make an offer on this domain</p>
<p>Inquire about this domain</p>
<a href="https://bodis.com/park/inquiry?domain=foo.com">Inquire</a>
</div></body></html>`;
    expect(isParkedPage('foo.com - Domain for sale', html, approxContentLen(html))).toBe(true);
  });

  it('flags a vocabulary-dense parking page even without conclusive single phrase', () => {
    // None of the strict regex patterns hit, but the parking vocabulary density does.
    const html = `<html><head><title>foo.com</title></head>
<body><h1>foo.com</h1>
<p>This domain. Make an offer. Coming soon.</p>
<p>Related searches and sponsored listings appear here.</p>
<p>Buy this and similar domains.</p>
</body></html>`;
    expect(isParkedPage('foo.com', html, approxContentLen(html))).toBe(true);
  });

  it('flags an "Account Suspended" shared-hosting page', () => {
    const html = `<html><head><title>Account Suspended</title></head>
<body><h1>This Account has been suspended</h1>
<p>Contact your hosting provider for more information.</p></body></html>`;
    expect(isParkedPage('Account Suspended', html, approxContentLen(html))).toBe(true);
  });

  it('flags an empty/blank server response', () => {
    const html = `<html><body></body></html>`;
    expect(isParkedPage(null, html, 0)).toBe(true);
  });

  it('flags the default Welcome to nginx page', () => {
    const html = `<html><head><title>Welcome to nginx!</title></head>
<body><h1>Welcome to nginx!</h1>
<p>If you see this page, the nginx web server is successfully installed.</p></body></html>`;
    expect(isParkedPage('Welcome to nginx!', html, approxContentLen(html))).toBe(true);
  });
});

describe('isParkedPage — must NOT flag real sites on real platforms (any CMS)', () => {
  // Authenticity rule: a real site on a real platform — WordPress, Wix,
  // Squarespace, Shopify, Drupal, Ghost — is a SCANNABLE site. The audit
  // must run and the results must honestly reflect quality (low content
  // score, missing meta, etc.). Refusing to scan based on platform or
  // "thinness" is gatekeeping, not credibility.

  it('does NOT flag a default WordPress install (real-world: dlik.in)', () => {
    const html = `<!DOCTYPE html><html lang="en"><head>
<meta charset="UTF-8" />
<title>My blog &#8211; Just another WordPress site</title>
</head><body class="home blog wp-embed-responsive">
<header><h1 class="wp-block-site-title"><a href="/">My blog</a></h1>
<p class="wp-block-site-tagline">Just another WordPress site</p></header>
<main><article><h2><a href="/?p=1">Hello world!</a></h2>
<p>Welcome to WordPress. This is your first post. Edit or delete it, then start writing!</p>
</article></main>
<footer>Proudly powered by WordPress</footer></body></html>`;
    expect(isParkedPage('My blog – Just another WordPress site', html, approxContentLen(html))).toBe(false);
  });

  it('does NOT flag a Wix default-template site', () => {
    const html = `<html><head><title>My Site</title></head>
<body data-platform="wix"><h1>Welcome to my site!</h1>
<p>This is a paragraph. Click here to add your own text.</p>
<section><h2>About</h2><p>I'm a paragraph. Click here to add your own text.</p></section>
</body></html>`;
    expect(isParkedPage('My Site', html, approxContentLen(html))).toBe(false);
  });

  it('does NOT flag a Shopify default theme store', () => {
    const html = `<html><head><title>My Store</title></head>
<body><nav>Catalog Contact</nav><h1>Welcome to my store</h1>
<p>This is your store homepage. Add products, customize your theme.</p>
<section><h2>Featured products</h2><div>No products yet</div></section>
</body></html>`;
    expect(isParkedPage('My Store', html, approxContentLen(html))).toBe(false);
  });
});

describe('isParkedPage — must NOT flag real customer sites', () => {
  it('does not flag a small but legitimate landing page', () => {
    const html = `<html><head><title>Acme Plumbing — 24/7 emergency plumbers in Mumbai</title></head>
<body>
<h1>Acme Plumbing</h1>
<p>We've been fixing leaks across Mumbai since 2009. Call us at 022-555-0100 for 24/7 service.</p>
<h2>Services</h2>
<ul><li>Leak detection</li><li>Pipe repair</li><li>Drain cleaning</li><li>Water heater installation</li></ul>
<h2>Contact</h2>
<p>123 MG Road, Mumbai 400001. Open 24 hours.</p>
</body></html>`;
    expect(isParkedPage('Acme Plumbing — 24/7 emergency plumbers in Mumbai', html, approxContentLen(html))).toBe(false);
  });

  it('does not flag a real "coming soon" launch page with substantial content', () => {
    // A real product launch page that mentions "coming soon" once, with real branding.
    const html = `<html><head><title>Lumen — AI for legal teams</title></head>
<body>
<header><nav>Home About Pricing Login</nav></header>
<h1>Lumen — the AI assistant for in-house legal teams</h1>
<p>Lumen helps legal teams draft, review and negotiate contracts 10x faster.
We're launching publicly in March. Coming soon: enterprise SSO, custom workflows, and advanced redlining.</p>
<section><h2>What we do</h2>
<p>Our AI was trained on 50,000+ commercial contracts and is fine-tuned for the
nuances of B2B SaaS, employment, and vendor agreements. Used by teams at Acme, Globex and Initech.</p></section>
<section><h2>Get early access</h2>
<form><input type="email" placeholder="you@company.com"><button>Request access</button></form></section>
<footer>© 2026 Lumen Inc.</footer>
</body></html>`;
    expect(isParkedPage('Lumen — AI for legal teams', html, approxContentLen(html))).toBe(false);
  });

  it('does not flag a portfolio site that mentions "for sale" in a project description', () => {
    const html = `<html><head><title>Jane Doe — Designer Portfolio</title></head>
<body>
<h1>Jane Doe, Product Designer</h1>
<p>I design e-commerce experiences for small businesses.</p>
<h2>Selected work</h2>
<article><h3>Bloom — Plant marketplace</h3>
<p>Designed the listing page for Bloom, where rare plants are for sale by independent growers.
A clean checkout flow, faceted search, and a seller dashboard.</p></article>
<article><h3>Tide — Mobile banking</h3>
<p>End-to-end UX research and prototyping for a UK challenger bank.</p></article>
</body></html>`;
    expect(isParkedPage('Jane Doe — Designer Portfolio', html, approxContentLen(html))).toBe(false);
  });
});

describe('isRegistrarRedirectTarget — flags well-known parking hosts', () => {
  it('flags a Sedo redirect target', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://sale.sedoparking.com/foo.com')).toBe(true);
  });

  it('flags a GoDaddy parkingcrew redirect target', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://lander.parkingcrew.net/?domain=foo.com')).toBe(true);
  });

  it('flags an Afternic redirect target', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://www.afternic.com/forsale/foo.com')).toBe(true);
  });

  it('flags a HugeDomains "for sale" target', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://www.hugedomains.com/domain_profile.cfm?d=foo.com')).toBe(true);
  });

  it('does NOT flag a domain that simply redirects to its own www subdomain', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://www.foo.com/')).toBe(false);
  });

  it('does NOT flag a domain that redirects to a sister property on the same root', () => {
    expect(isRegistrarRedirectTarget('foo.com', 'https://app.foo.com/login')).toBe(false);
  });
});
