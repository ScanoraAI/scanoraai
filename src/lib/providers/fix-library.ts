/**
 * Pre-verified Fix Library
 * ────────────────────────
 * Per-signal canonical fix templates, parameterised by detected stack.
 *
 * Why this exists:
 *   The AI explanation provider (ai-explanations.ts) used to ask the model
 *   to write the fix narrative AND the code snippet in one go. That worked
 *   most of the time but produced occasional hallucinations — e.g. the
 *   model would suggest "preload the font" when the actual issue was a
 *   missing `font-display: swap`. The model's prose was good; its
 *   *prescription* was sometimes wrong.
 *
 *   This library inverts the contract:
 *
 *     • The CODE FIX is owned by us (this file). It's reviewed, tested,
 *       and tied 1-to-1 to the audit signal that produced it.
 *     • The MODEL writes the prose explanation only — what changed, why
 *       it matters, citation to the input data. It is forbidden from
 *       writing prescriptive code.
 *
 *   When a signal has a library entry, the audit-results UI shows:
 *     - AI prose ("Why this matters / What changed")
 *     - Library-owned exactFix (code block + steps), badged "Verified fix"
 *
 *   When it doesn't (long tail of less common signals), we still show the
 *   AI prose, but the action button reads "Run a manual fix" — we don't
 *   pretend to have a one-click answer.
 *
 * Stack detection feeds the {{placeholder}} substitution. The same signal
 * (e.g. "missing-meta-desc") gets a WordPress-flavoured fix vs. a
 * Next.js-flavoured fix vs. a generic HTML fix.
 *
 * Adding a new fix:
 *   1. Pick the signal id (must match `src/lib/ai-engine.ts` signal IDs).
 *   2. Add a `FixTemplate` to FIX_LIBRARY.
 *   3. Provide stack variants under `byStack` if the fix differs by
 *      framework. The generic variant under `generic` is the fallback.
 *   4. List the placeholder names in `placeholders` so the substitution
 *      step knows what to fill.
 *   5. Add a unit test in `__tests__/fix-library.test.ts`.
 */

import type { DetectedTech } from './tech-detector.js';

/** A single, ready-to-paste fix variant for one stack. */
export interface FixVariant {
  /** Short headline for the UI (e.g. "Add a meta description tag"). */
  headline: string;
  /** Numbered steps, plain English. Each step ≤ 1 sentence. */
  steps: string[];
  /**
   * Final code block the user pastes. May contain {{placeholders}} that
   * are filled at render time. Do NOT use template literals here — these
   * are real strings stored in the library.
   */
  code: string;
  /** File or location hint (e.g. "<head> in your layout"). */
  location: string;
}

/** A pre-verified fix template for one signal id. */
export interface FixTemplate {
  signalId: string;
  /** Human label for the verified-fix badge (always shown). */
  badgeLabel: string;
  /** Names of placeholders that may appear in any variant's `code`. */
  placeholders: string[];
  /** Generic / unknown-stack fallback. Always present. */
  generic: FixVariant;
  /** Per-stack overrides keyed by lowercase tech name (e.g. "wordpress"). */
  byStack?: Record<string, FixVariant>;
}

/** Keys we know how to map to a FixTemplate.byStack key. */
const STACK_KEY_MAP: Record<string, string> = {
  'wordpress': 'wordpress',
  'shopify':   'shopify',
  'next.js':   'nextjs',
  'nextjs':    'nextjs',
  'react':     'react',
  'gatsby':    'nextjs',     // Gatsby's fix is closer to Next.js than to plain HTML
  'webflow':   'webflow',
  'squarespace': 'squarespace',
  'wix':       'wix',
};

/**
 * Pick the most specific stack variant for a fix, given the detected tech.
 * Order of preference: framework match → CMS match → generic.
 */
export function pickFixVariant(
  template: FixTemplate,
  detectedTech: DetectedTech[],
): { variant: FixVariant; stackUsed: string } {
  if (template.byStack) {
    // Frameworks beat CMSes (Next.js on top of WordPress: prefer Next.js).
    const ranked = [...detectedTech].sort((a, b) => {
      const rank = (cat: string) => {
        if (cat === 'framework') return 0;
        if (cat === 'cms' || cat === 'ecommerce') return 1;
        return 2;
      };
      return rank(a.category) - rank(b.category);
    });
    for (const tech of ranked) {
      const key = STACK_KEY_MAP[tech.name.toLowerCase()];
      if (key && template.byStack[key]) {
        return { variant: template.byStack[key], stackUsed: tech.name };
      }
    }
  }
  return { variant: template.generic, stackUsed: 'Generic' };
}

/**
 * Substitute {{placeholder}} tokens in a string. Unknown placeholders are
 * left untouched (they render literally so the user can spot them and ask).
 */
export function fillPlaceholders(
  text: string,
  values: Record<string, string | undefined>,
): string {
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    const v = values[key];
    return typeof v === 'string' && v.length > 0 ? v : match;
  });
}

/** Look up a fix template by signal id. Returns null for unknown IDs. */
export function getFixTemplate(signalId: string): FixTemplate | null {
  return FIX_LIBRARY[signalId] ?? null;
}

// ════════════════════════════════════════════════════════════════════════
// Library — the canonical fixes.
// Coverage target: the top ~25 signal IDs that account for >90% of real
// audit findings. Long-tail signals fall through to "AI prose only" mode.
// ════════════════════════════════════════════════════════════════════════

const FIX_LIBRARY: Record<string, FixTemplate> = {
  // ── SEO ────────────────────────────────────────────────────────────────
  'missing-meta-desc': {
    signalId: 'missing-meta-desc',
    badgeLabel: 'Verified fix',
    placeholders: ['domain', 'pageTitle'],
    generic: {
      headline: 'Add a meta description tag',
      steps: [
        'Open the HTML for {{domain}} (typically the page template or layout).',
        'Inside the <head>, add a <meta name="description"> tag with 140–160 characters of summary text describing what the page offers.',
        'Make sure each page has its own unique description, not a site-wide one.',
      ],
      code: '<meta name="description" content="A 140–160 character summary of {{pageTitle}} that describes what the page offers and includes one primary keyword.">',
      location: '<head> of every page',
    },
    byStack: {
      wordpress: {
        headline: 'Add a meta description via Yoast SEO or All in One SEO',
        steps: [
          'Install Yoast SEO (or All in One SEO) from Plugins → Add New.',
          'Edit each page/post — scroll to the SEO panel below the editor.',
          'Fill in the "Meta description" field (140–160 characters).',
          'Update the page. Yoast injects the <meta> tag into the rendered <head>.',
        ],
        code: '<!-- Yoast renders this automatically — no manual code edit needed. -->\n<meta name="description" content="…filled by the SEO plugin…">',
        location: 'Yoast SEO / AIOSEO panel inside each page editor',
      },
      nextjs: {
        headline: 'Set the description in the page metadata export',
        steps: [
          'Open the page file (app/page.tsx or pages/index.tsx).',
          'Export a metadata object (App Router) or use next/head (Pages Router).',
          'Provide a 140–160 character description.',
        ],
        code: '// app/page.tsx\nexport const metadata = {\n  title: "{{pageTitle}}",\n  description: "A 140–160 character summary of {{pageTitle}} for {{domain}}.",\n};',
        location: 'app/page.tsx (App Router) or pages/<file>.tsx with next/head',
      },
      shopify: {
        headline: 'Set the meta description in the theme.liquid SEO settings',
        steps: [
          'In Shopify admin, go to Online Store → Preferences.',
          'Enter a description in "Homepage meta description".',
          'For per-product pages, edit each product → Search engine listing → Description.',
        ],
        code: '{%- if page_description -%}\n  <meta name="description" content="{{ page_description | escape }}">\n{%- endif -%}',
        location: 'layout/theme.liquid <head> — check it already includes the snippet above',
      },
    },
  },

  'missing-og-tags': {
    signalId: 'missing-og-tags',
    badgeLabel: 'Verified fix',
    placeholders: ['domain', 'pageTitle'],
    generic: {
      headline: 'Add Open Graph tags for social previews',
      steps: [
        'Inside <head>, add the four core Open Graph tags: og:title, og:description, og:image, og:url.',
        'Use an absolute https:// URL for og:image — not a relative path.',
        'Image should be 1200×630 px for best LinkedIn / Facebook / X rendering.',
      ],
      code: '<meta property="og:title" content="{{pageTitle}}">\n<meta property="og:description" content="A 140–160 character summary.">\n<meta property="og:image" content="https://{{domain}}/og-image.jpg">\n<meta property="og:url" content="https://{{domain}}/">\n<meta property="og:type" content="website">',
      location: '<head> of every page',
    },
    byStack: {
      nextjs: {
        headline: 'Set openGraph in the metadata export',
        steps: [
          'Add openGraph fields to your page metadata.',
          'Place a 1200×630 og-image.jpg in your /public folder.',
        ],
        code: 'export const metadata = {\n  title: "{{pageTitle}}",\n  openGraph: {\n    title: "{{pageTitle}}",\n    description: "A 140–160 character summary.",\n    url: "https://{{domain}}/",\n    images: ["https://{{domain}}/og-image.jpg"],\n    type: "website",\n  },\n};',
        location: 'app/page.tsx metadata export',
      },
    },
  },

  'no-canonical': {
    signalId: 'no-canonical',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add a canonical link tag',
      steps: [
        'For every page, add a <link rel="canonical"> in the <head> pointing to the preferred URL.',
        'Use absolute URLs, not relative.',
        'For paginated archives, point each page to itself (not page 1).',
      ],
      code: '<link rel="canonical" href="https://{{domain}}/">',
      location: '<head> of every page',
    },
    byStack: {
      nextjs: {
        headline: 'Set alternates.canonical in metadata',
        steps: [
          'Set alternates.canonical in the page-level metadata export.',
          'For dynamic routes, build the URL from the route params.',
        ],
        code: 'export const metadata = {\n  alternates: { canonical: "https://{{domain}}/" },\n};',
        location: 'app/page.tsx',
      },
      wordpress: {
        headline: 'Yoast SEO / RankMath inserts canonical tags automatically',
        steps: [
          'If Yoast or RankMath is installed, canonical tags are emitted automatically.',
          'If neither plugin is installed, add one (Plugins → Add New → Yoast SEO).',
        ],
        code: '<!-- Yoast renders this automatically -->\n<link rel="canonical" href="https://{{domain}}/">',
        location: 'Yoast SEO plugin handles this — verify by viewing page source',
      },
    },
  },

  'no-schema': {
    signalId: 'no-schema',
    badgeLabel: 'Verified fix',
    placeholders: ['domain', 'pageTitle'],
    generic: {
      headline: 'Add JSON-LD structured data',
      steps: [
        'Inside <head> (or just before </body>), add a <script type="application/ld+json"> block.',
        'Use the type that matches the page: WebSite for the homepage, Organization for the about page, Article for blog posts, Product for shop pages.',
        'Validate the result with Google Rich Results Test before deploying.',
      ],
      code: '<script type="application/ld+json">\n{\n  "@context": "https://schema.org",\n  "@type": "WebSite",\n  "name": "{{pageTitle}}",\n  "url": "https://{{domain}}/"\n}\n</script>',
      location: '<head> or just before </body>',
    },
  },

  'missing-title': {
    signalId: 'missing-title',
    badgeLabel: 'Verified fix',
    placeholders: ['domain', 'pageTitle'],
    generic: {
      headline: 'Add a unique <title> tag to every page',
      steps: [
        'Inside <head>, add a <title> tag.',
        'Keep it under 60 characters — Google truncates after that.',
        'Each page should have its own unique title.',
      ],
      code: '<title>{{pageTitle}} — {{domain}}</title>',
      location: '<head>',
    },
  },

  'title-too-long': {
    signalId: 'title-too-long',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle'],
    generic: {
      headline: 'Shorten the <title> to under 60 characters',
      steps: [
        'Open the page template / metadata for {{pageTitle}}.',
        'Trim the title to ≤60 characters — front-load the most important words.',
        'Move secondary words (brand suffix, location) to the end.',
      ],
      code: '<title>{{pageTitle}}</title>',
      location: '<head>',
    },
  },

  'no-sitemap': {
    signalId: 'no-sitemap',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Generate sitemap.xml at the site root',
      steps: [
        'Generate a sitemap listing every public URL.',
        'Place it at https://{{domain}}/sitemap.xml.',
        'Add a Sitemap: line to robots.txt so crawlers find it.',
        'Submit it in Google Search Console → Sitemaps.',
      ],
      code: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://{{domain}}/</loc>\n    <lastmod>2024-01-01</lastmod>\n  </url>\n</urlset>',
      location: 'https://{{domain}}/sitemap.xml',
    },
    byStack: {
      wordpress: {
        headline: 'Yoast SEO generates sitemap.xml automatically',
        steps: [
          'Install Yoast SEO (or RankMath).',
          'Visit https://{{domain}}/sitemap.xml — Yoast generates it on the fly.',
          'Submit the URL in Google Search Console.',
        ],
        code: '<!-- Generated automatically at /sitemap_index.xml by Yoast -->',
        location: 'Yoast SEO plugin → Features → XML sitemaps',
      },
      nextjs: {
        headline: 'Add app/sitemap.ts',
        steps: [
          'Create app/sitemap.ts (App Router).',
          'Export a default function returning an array of URL entries.',
          'Next.js serves it at /sitemap.xml automatically.',
        ],
        code: 'import type { MetadataRoute } from "next";\n\nexport default function sitemap(): MetadataRoute.Sitemap {\n  return [\n    { url: "https://{{domain}}/", lastModified: new Date() },\n  ];\n}',
        location: 'app/sitemap.ts',
      },
    },
  },

  'no-robots-txt': {
    signalId: 'no-robots-txt',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add a robots.txt file',
      steps: [
        'Create a plain-text file named robots.txt.',
        'Put it at https://{{domain}}/robots.txt.',
        'Reference your sitemap so crawlers can find it.',
      ],
      code: 'User-agent: *\nAllow: /\n\nSitemap: https://{{domain}}/sitemap.xml',
      location: 'https://{{domain}}/robots.txt',
    },
  },

  'missing-html-lang': {
    signalId: 'missing-html-lang',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add lang attribute to <html>',
      steps: [
        'Open your root layout / index.html.',
        'Set the lang attribute on <html> to your primary language (e.g. "en", "en-GB", "es").',
        'This helps screen readers pick the right pronunciation engine.',
      ],
      code: '<html lang="en">',
      location: 'Root layout or index.html',
    },
  },

  'no-viewport-meta': {
    signalId: 'no-viewport-meta',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add the responsive viewport meta tag',
      steps: [
        'Inside <head>, add the standard responsive viewport meta tag.',
        'Without it, mobile browsers render the page at 980px wide and zoom out — destroying mobile usability.',
      ],
      code: '<meta name="viewport" content="width=device-width, initial-scale=1">',
      location: '<head>',
    },
  },

  // ── Performance ────────────────────────────────────────────────────────
  'no-image-compression': {
    signalId: 'no-image-compression',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Compress images and serve modern formats',
      steps: [
        'Run images through a tool like Squoosh.app or Sharp on your build server.',
        'Convert JPEG/PNG to WebP (40–70% smaller) or AVIF (50–90% smaller).',
        'Serve modern formats with <picture> + <source> for browser fallback.',
      ],
      code: '<picture>\n  <source srcset="hero.avif" type="image/avif">\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600" loading="lazy">\n</picture>',
      location: 'Wherever <img> tags are emitted',
    },
    byStack: {
      nextjs: {
        headline: 'Use next/image — automatic format conversion',
        steps: [
          'Replace <img> with <Image> from next/image.',
          'Next.js converts to WebP/AVIF automatically and serves the right size per device.',
        ],
        code: 'import Image from "next/image";\n\n<Image src="/hero.jpg" alt="…" width={1200} height={600} priority />',
        location: 'Anywhere you currently use <img>',
      },
      wordpress: {
        headline: 'Install ShortPixel or Smush, enable WebP delivery',
        steps: [
          'Install ShortPixel Image Optimizer (or Smush).',
          'In settings, enable "Create WebP versions" and "Deliver WebP via .htaccess".',
          'Click "Bulk Optimize" to process the existing media library.',
        ],
        code: '<!-- ShortPixel handles this automatically — no manual edits. -->',
        location: 'WordPress admin → ShortPixel settings',
      },
    },
  },

  'no-webp': {
    signalId: 'no-webp',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Serve WebP / AVIF images with <picture> fallback',
      steps: [
        'Generate a .webp version of every JPEG/PNG (Squoosh, Sharp, ImageMagick).',
        'Use <picture> with <source type="image/webp"> so browsers that support WebP fetch it; old browsers fall back to the JPEG.',
      ],
      code: '<picture>\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600">\n</picture>',
      location: 'Image markup',
    },
  },

  'no-webp-verified': {
    signalId: 'no-webp-verified',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Lighthouse confirms images can be served as WebP/AVIF',
      steps: [
        'Lighthouse identified specific images that would shrink dramatically as WebP/AVIF.',
        'Convert them with Squoosh / Sharp / ImageMagick.',
        'Serve modern formats with <picture> for browser fallback.',
      ],
      code: '<picture>\n  <source srcset="hero.avif" type="image/avif">\n  <source srcset="hero.webp" type="image/webp">\n  <img src="hero.jpg" alt="…" width="1200" height="600" loading="lazy">\n</picture>',
      location: 'Wherever the flagged <img> tags appear',
    },
  },

  'no-gzip': {
    signalId: 'no-gzip',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Enable gzip or brotli compression at the server level',
      steps: [
        'Enable compression in your web server config (nginx: gzip on; / brotli on; — Apache: mod_deflate).',
        'Compress text/html, text/css, application/javascript, application/json, image/svg+xml.',
        'Verify with curl -H "Accept-Encoding: gzip" -I https://{{domain}}/ — look for "content-encoding: gzip" in the response headers.',
      ],
      code: '# nginx.conf\ngzip on;\ngzip_types text/css application/javascript application/json image/svg+xml;\ngzip_min_length 256;',
      location: 'Web server config (nginx.conf, .htaccess, Cloudflare dashboard)',
    },
  },

  'no-response-compression': {
    signalId: 'no-response-compression',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Enable gzip or brotli compression on the origin',
      steps: [
        'Enable compression in your web server config or via Cloudflare/CDN dashboard.',
        'Brotli compresses ~15% better than gzip — prefer it if available.',
        'Verify with curl -H "Accept-Encoding: br, gzip" -I — look for content-encoding header.',
      ],
      code: '# nginx with brotli module\nbrotli on;\nbrotli_types text/css application/javascript application/json image/svg+xml;',
      location: 'nginx.conf or Cloudflare → Speed → Optimization → Brotli',
    },
  },

  'render-blocking-resources': {
    signalId: 'render-blocking-resources',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Defer or async non-critical scripts; inline critical CSS',
      steps: [
        'Add the defer attribute to every <script> in <head> that doesn\'t need to run before parsing finishes.',
        'For external CSS that isn\'t above-the-fold, use the rel="preload" + onload swap pattern.',
        'Inline the critical above-the-fold CSS in <style> in <head>.',
      ],
      code: '<!-- Defer non-critical scripts -->\n<script src="/app.js" defer></script>\n\n<!-- Async-load non-critical CSS -->\n<link rel="preload" href="/non-critical.css" as="style" onload="this.rel=\'stylesheet\'">\n<noscript><link rel="stylesheet" href="/non-critical.css"></noscript>',
      location: '<head>',
    },
  },

  'blocking-scripts-in-head': {
    signalId: 'blocking-scripts-in-head',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add defer or async to <script> tags in <head>',
      steps: [
        'For scripts that don\'t modify above-the-fold content, add defer.',
        'For scripts that are independent of DOM order (analytics), use async.',
        'For scripts you can move to the bottom of <body>, do that instead.',
      ],
      code: '<script src="/app.js" defer></script>\n<script src="/analytics.js" async></script>',
      location: '<head>',
    },
  },

  'no-font-display': {
    signalId: 'no-font-display',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add font-display: swap to @font-face rules',
      steps: [
        'Find every @font-face declaration in your CSS (or your Google Fonts <link>).',
        'Add font-display: swap; — this tells the browser to render text in a fallback font immediately and swap to the custom font once it loads.',
        'For Google Fonts, append &display=swap to the <link> URL.',
      ],
      code: '@font-face {\n  font-family: "Inter";\n  src: url("/fonts/inter.woff2") format("woff2");\n  font-display: swap;\n}\n\n<!-- Google Fonts: append &display=swap -->\n<link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet">',
      location: 'CSS file with @font-face / Google Fonts <link>',
    },
  },

  'lcp-image-preload': {
    signalId: 'lcp-image-preload',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Preload the LCP (hero) image',
      steps: [
        'Identify the largest above-the-fold image (your LCP element).',
        'Add a <link rel="preload" as="image"> to <head> with the image URL.',
        'For responsive images, include imagesrcset and imagesizes so the right resolution preloads.',
      ],
      code: '<link rel="preload" as="image" href="/hero.jpg" imagesrcset="/hero-800.jpg 800w, /hero-1600.jpg 1600w" imagesizes="100vw">',
      location: '<head>',
    },
    byStack: {
      nextjs: {
        headline: 'Use next/image with priority on the LCP image',
        steps: [
          'On the hero <Image>, set priority.',
          'Next.js emits the preload <link> automatically.',
        ],
        code: '<Image src="/hero.jpg" alt="…" width={1600} height={800} priority />',
        location: 'Hero image component',
      },
    },
  },

  'no-caching': {
    signalId: 'no-caching',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Set long-lived Cache-Control headers on static assets',
      steps: [
        'Configure your web server / CDN to send Cache-Control: public, max-age=31536000, immutable on hashed static files (CSS, JS, images, fonts).',
        'For HTML, use a short cache (Cache-Control: public, max-age=0, must-revalidate) so updates roll out instantly.',
      ],
      code: '# nginx — long cache for hashed assets\nlocation ~* \\.(?:css|js|woff2|jpg|png|webp|svg)$ {\n  add_header Cache-Control "public, max-age=31536000, immutable";\n}\n\n# Short cache for HTML\nlocation / {\n  add_header Cache-Control "public, max-age=0, must-revalidate";\n}',
      location: 'nginx.conf / Cloudflare Page Rules / vercel.json',
    },
  },

  // ── Security ───────────────────────────────────────────────────────────
  'no-https': {
    signalId: 'no-https',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Move the entire site to HTTPS',
      steps: [
        'Issue a free TLS cert via Let\'s Encrypt (most hosts have one-click). Cloudflare also issues a free edge cert.',
        'Configure the server to redirect every http:// request to https:// with a 301.',
        'Update internal links / canonical URLs / sitemap to use https://.',
      ],
      code: '# nginx — force HTTPS\nserver {\n  listen 80;\n  server_name {{domain}};\n  return 301 https://$host$request_uri;\n}',
      location: 'nginx.conf or your host\'s "Force HTTPS" toggle',
    },
  },

  'no-hsts': {
    signalId: 'no-hsts',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Send the Strict-Transport-Security header',
      steps: [
        'Add the HSTS header to your origin / CDN config.',
        'Start with a small max-age (e.g. 300) for one day to verify nothing breaks.',
        'After verifying, raise max-age to 31536000 (1 year) and add includeSubDomains.',
        'Only enable preload after you\'re fully confident — it\'s irreversible.',
      ],
      code: 'Strict-Transport-Security: max-age=31536000; includeSubDomains',
      location: 'Web server / CDN response headers',
    },
  },

  'no-security-headers': {
    signalId: 'no-security-headers',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add the core security response headers',
      steps: [
        'Add X-Content-Type-Options to stop MIME sniffing.',
        'Add X-Frame-Options or a frame-ancestors CSP directive to stop clickjacking.',
        'Add Referrer-Policy to limit information leaks in the Referer header.',
        'Add a baseline Content-Security-Policy (start in Report-Only mode).',
      ],
      code: 'X-Content-Type-Options: nosniff\nX-Frame-Options: DENY\nReferrer-Policy: strict-origin-when-cross-origin\nContent-Security-Policy: default-src \'self\'; img-src \'self\' data: https:; script-src \'self\'',
      location: 'Web server / CDN response headers',
    },
  },

  // ── Accessibility / UX ────────────────────────────────────────────────
  'missing-alt-text': {
    signalId: 'missing-alt-text',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add alt text to every <img> tag',
      steps: [
        'For informational images, write 1-sentence alt describing the content.',
        'For decorative images (background patterns, dividers), use alt="" — empty alt tells screen readers to skip.',
        'NEVER omit the attribute entirely.',
      ],
      code: '<!-- Informational image -->\n<img src="hero.jpg" alt="A team meeting in a sunlit office.">\n\n<!-- Decorative image -->\n<img src="divider.svg" alt="" role="presentation">',
      location: 'Every <img> tag',
    },
  },

  'low-contrast': {
    signalId: 'low-contrast',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Raise text/background contrast to ≥4.5:1 (WCAG AA)',
      steps: [
        'Open the page in browser DevTools and toggle the accessibility panel — it flags every contrast failure.',
        'For each failure, darken the foreground or lighten the background until the panel shows ≥4.5:1.',
        'Large text (≥18pt or ≥14pt bold) needs only 3:1, but match 4.5:1 site-wide for simplicity.',
      ],
      code: '/* Bad — 3.2:1 */\ncolor: #888;  background: #fff;\n\n/* Good — 4.6:1 */\ncolor: #595959;  background: #fff;',
      location: 'CSS rules for affected text',
    },
  },

  'small-touch-targets': {
    signalId: 'small-touch-targets',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Make tappable elements at least 44×44 px',
      steps: [
        'Find buttons, links, icons that are smaller than 44×44 px on mobile.',
        'Bump min-width / min-height to 44px, or add padding so the hit area expands without changing the visual size.',
      ],
      code: 'button, a.button, .icon-btn {\n  min-width: 44px;\n  min-height: 44px;\n  padding: 0.5rem 0.75rem;\n}',
      location: 'CSS for buttons / interactive elements',
    },
  },

  // ── Content / SEO ──────────────────────────────────────────────────────
  'thin-content': {
    signalId: 'thin-content',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle'],
    generic: {
      headline: 'Expand thin pages past 300 words of unique content',
      steps: [
        'Aim for ≥300 words on landing pages, ≥600 on blog posts.',
        'Cover the core question, related sub-questions, and one concrete example.',
        'Avoid duplicating the meta description — search engines weight on-page text more.',
      ],
      code: '<!-- No code change — this is a content task. -->\n<!-- Target: 300+ words for {{pageTitle}}. -->',
      location: 'Page body content',
    },
  },

  'low-content': {
    signalId: 'low-content',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle'],
    generic: {
      headline: 'Expand the main content of {{pageTitle}}',
      steps: [
        'Add at least 300–500 words of unique copy that answers the user\'s question.',
        'Use H2 and H3 subheadings to break up sections — each subheading is a discoverability hook.',
        'Include one concrete example, statistic, or quote so the page is more than placeholder text.',
      ],
      code: '<!-- No code change — this is a content task. -->',
      location: 'Page body',
    },
  },

  // ── Performance (additional) ───────────────────────────────────────────
  'slow-lcp': {
    signalId: 'slow-lcp',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Reduce Largest Contentful Paint (LCP)',
      steps: [
        'Identify the LCP element (usually the hero image or largest heading) using Chrome DevTools → Performance.',
        'Preload the LCP image with <link rel="preload" as="image"> in <head>.',
        'Ensure the LCP image is served in WebP/AVIF and compressed.',
        'Remove render-blocking scripts and stylesheets above the LCP element.',
        'Use a CDN so the asset is served from a node close to the user.',
      ],
      code: '<!-- Preload the LCP image -->\n<link rel="preload" as="image" href="/hero.webp" fetchpriority="high">\n\n<!-- Ensure the image has explicit dimensions -->\n<img src="/hero.webp" alt="…" width="1200" height="600" fetchpriority="high">',
      location: '<head> and hero image markup',
    },
    byStack: {
      nextjs: {
        headline: 'Use next/image with priority on the hero image',
        steps: [
          'Replace the hero <img> with <Image> from next/image.',
          'Add the priority prop — Next.js emits a preload <link> automatically.',
          'Set explicit width and height to prevent CLS.',
        ],
        code: 'import Image from "next/image";\n\n<Image src="/hero.webp" alt="…" width={1200} height={600} priority />',
        location: 'Hero section component',
      },
    },
  },

  'unused-javascript': {
    signalId: 'unused-javascript',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Remove or defer unused JavaScript',
      steps: [
        'Open Chrome DevTools → Coverage tab, reload the page, and identify JS files with >50% unused bytes.',
        'For third-party scripts (analytics, chat widgets), load them with async or defer.',
        'For your own bundles, use code-splitting so only the code needed for the current page loads.',
        'Remove any libraries you no longer use entirely.',
      ],
      code: '<!-- Defer third-party scripts -->\n<script src="https://analytics.example.com/script.js" defer></script>\n\n// Webpack / Vite dynamic import for code splitting\nconst HeavyComponent = React.lazy(() => import("./HeavyComponent"));',
      location: '<head> scripts and JS bundle config',
    },
    byStack: {
      nextjs: {
        headline: 'Use dynamic imports and next/script for third-party scripts',
        steps: [
          'Replace heavy imports with dynamic(() => import(...)) for components not needed on first render.',
          'Use <Script strategy="lazyOnload"> for analytics and chat widgets.',
        ],
        code: 'import dynamic from "next/dynamic";\nimport Script from "next/script";\n\nconst HeavyChart = dynamic(() => import("./HeavyChart"), { ssr: false });\n\n// In layout:\n<Script src="https://analytics.example.com/script.js" strategy="lazyOnload" />',
        location: 'app/layout.tsx and component files',
      },
    },
  },

  'third-party-blocking': {
    signalId: 'third-party-blocking',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Defer or self-host blocking third-party scripts',
      steps: [
        'Add async or defer to every third-party <script> tag.',
        'Move non-critical scripts (chat, heatmaps, A/B testing) to load after the page is interactive.',
        'For analytics, consider self-hosting or using a privacy-first alternative that loads asynchronously.',
        'Use Resource Hints (dns-prefetch, preconnect) for domains you can\'t defer.',
      ],
      code: '<!-- Async third-party scripts -->\n<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXX"></script>\n\n<!-- Preconnect to critical third-party origins -->\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="dns-prefetch" href="https://analytics.example.com">',
      location: '<head>',
    },
  },

  'large-dom': {
    signalId: 'large-dom',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Reduce DOM size below 1,500 nodes',
      steps: [
        'Open Chrome DevTools → Performance → DOM size to see the current count.',
        'Virtualise long lists — only render the rows visible in the viewport (react-window, TanStack Virtual).',
        'Remove hidden elements that are always in the DOM but never shown (use conditional rendering instead of CSS display:none).',
        'Flatten deeply nested wrapper divs — each extra level adds nodes.',
      ],
      code: '// React: virtualise a long list\nimport { FixedSizeList } from "react-window";\n\n<FixedSizeList height={600} itemCount={items.length} itemSize={50} width="100%">\n  {({ index, style }) => <div style={style}>{items[index]}</div>}\n</FixedSizeList>',
      location: 'Components that render large lists or deeply nested markup',
    },
  },

  'no-lazy-loading': {
    signalId: 'no-lazy-loading',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add loading="lazy" to below-the-fold images',
      steps: [
        'Add loading="lazy" to every <img> that is not visible on first load (below the fold).',
        'Do NOT add it to the LCP (hero) image — that should load eagerly.',
        'Also add width and height attributes to prevent CLS while images load.',
      ],
      code: '<!-- Below-the-fold images -->\n<img src="product.webp" alt="…" width="400" height="300" loading="lazy">\n\n<!-- Hero image — eager (no lazy) -->\n<img src="hero.webp" alt="…" width="1200" height="600" fetchpriority="high">',
      location: 'All <img> tags below the fold',
    },
    byStack: {
      nextjs: {
        headline: 'next/image lazy-loads by default — just set priority on the hero',
        steps: [
          'next/image lazy-loads all images by default.',
          'Add priority to the hero/LCP image only — this disables lazy loading for that one image and emits a preload.',
        ],
        code: '// Hero — eager\n<Image src="/hero.webp" alt="…" width={1200} height={600} priority />\n\n// All other images — lazy by default\n<Image src="/product.webp" alt="…" width={400} height={300} />',
        location: 'Image components',
      },
    },
  },

  'no-preconnect': {
    signalId: 'no-preconnect',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add preconnect hints for critical third-party origins',
      steps: [
        'Identify the third-party origins your page fetches on load (fonts, analytics, CDN).',
        'Add <link rel="preconnect"> for each critical origin in <head>.',
        'Add <link rel="dns-prefetch"> as a fallback for browsers that don\'t support preconnect.',
        'Limit to 3–5 origins — too many preconnects waste connections.',
      ],
      code: '<!-- Google Fonts -->\n<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n\n<!-- Analytics -->\n<link rel="dns-prefetch" href="https://www.google-analytics.com">',
      location: '<head>',
    },
  },

  'no-cache-headers': {
    signalId: 'no-cache-headers',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add Cache-Control and ETag headers to static assets',
      steps: [
        'Configure your web server to send Cache-Control: public, max-age=31536000, immutable on hashed static files.',
        'For HTML documents, use Cache-Control: public, max-age=0, must-revalidate.',
        'Add ETag or Last-Modified so browsers can revalidate efficiently.',
      ],
      code: '# nginx\nlocation ~* \\.(css|js|woff2|jpg|png|webp|svg|ico)$ {\n  add_header Cache-Control "public, max-age=31536000, immutable";\n  etag on;\n}\nlocation / {\n  add_header Cache-Control "public, max-age=0, must-revalidate";\n  etag on;\n}',
      location: 'nginx.conf / .htaccess / CDN cache rules',
    },
  },

  'no-hreflang': {
    signalId: 'no-hreflang',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add hreflang tags for multi-language / multi-region pages',
      steps: [
        'For each language/region variant of a page, add a <link rel="alternate" hreflang="…"> in <head>.',
        'Always include an x-default fallback pointing to the default language version.',
        'Use BCP 47 language codes (e.g. en, en-GB, fr, de).',
        'Each page must link to ALL its variants, including itself.',
      ],
      code: '<link rel="alternate" hreflang="en" href="https://{{domain}}/en/">\n<link rel="alternate" hreflang="fr" href="https://{{domain}}/fr/">\n<link rel="alternate" hreflang="x-default" href="https://{{domain}}/">',
      location: '<head> of every page that has language variants',
    },
  },

  'no-favicon': {
    signalId: 'no-favicon',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add a favicon',
      steps: [
        'Create a 32×32 px favicon.ico and a 180×180 px apple-touch-icon.png.',
        'Place them in the site root (https://{{domain}}/favicon.ico).',
        'Add the <link> tags to <head>.',
        'Use realfavicongenerator.net to generate all required sizes at once.',
      ],
      code: '<link rel="icon" href="/favicon.ico" sizes="any">\n<link rel="icon" href="/icon.svg" type="image/svg+xml">\n<link rel="apple-touch-icon" href="/apple-touch-icon.png">',
      location: '<head>',
    },
  },

  'no-mobile-layout': {
    signalId: 'no-mobile-layout',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Make the layout responsive for mobile screens',
      steps: [
        'Add the viewport meta tag if missing: <meta name="viewport" content="width=device-width, initial-scale=1">.',
        'Use CSS media queries or a CSS framework (Tailwind, Bootstrap) to adjust layout at small breakpoints.',
        'Test at 375px width (iPhone SE) — the most common small viewport.',
        'Avoid fixed pixel widths on containers — use max-width with 100% width instead.',
      ],
      code: '/* Responsive container */\n.container {\n  width: 100%;\n  max-width: 1200px;\n  padding: 0 1rem;\n  margin: 0 auto;\n}\n\n/* Stack columns on mobile */\n@media (max-width: 768px) {\n  .columns {\n    flex-direction: column;\n  }\n}',
      location: 'Main CSS file / layout component',
    },
  },

  'no-aria-labels': {
    signalId: 'no-aria-labels',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add ARIA labels to interactive elements without visible text',
      steps: [
        'Find icon buttons, close buttons, and form controls that have no visible label.',
        'Add aria-label="Descriptive action" to each one.',
        'For elements that label another element, use aria-labelledby pointing to the label\'s id.',
        'Verify with a screen reader (NVDA, VoiceOver) or the axe browser extension.',
      ],
      code: '<!-- Icon button -->\n<button aria-label="Close dialog">\n  <svg aria-hidden="true">…</svg>\n</button>\n\n<!-- Search input -->\n<input type="search" aria-label="Search products" placeholder="Search…">',
      location: 'Interactive elements without visible text labels',
    },
  },

  'no-skip-nav': {
    signalId: 'no-skip-nav',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add a skip-to-main-content link for keyboard users',
      steps: [
        'Add a visually-hidden link as the very first element in <body>.',
        'Make it visible on focus (keyboard Tab) so sighted keyboard users can use it.',
        'The link should point to the id of the main content area.',
      ],
      code: '<!-- HTML -->\n<a href="#main-content" class="skip-link">Skip to main content</a>\n<main id="main-content">…</main>\n\n/* CSS */\n.skip-link {\n  position: absolute;\n  top: -40px;\n  left: 0;\n  background: #000;\n  color: #fff;\n  padding: 8px;\n  z-index: 100;\n}\n.skip-link:focus {\n  top: 0;\n}',
      location: 'First element in <body> + CSS',
    },
  },

  // ── SEO (additional) ───────────────────────────────────────────────────
  'missing-h1': {
    signalId: 'missing-h1',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle'],
    generic: {
      headline: 'Add exactly one <h1> tag per page',
      steps: [
        'Every page should have exactly one <h1> — the primary topic of the page.',
        'The <h1> should contain the main keyword for the page.',
        'It does not have to match the <title> tag exactly, but should be closely related.',
      ],
      code: '<h1>{{pageTitle}}</h1>',
      location: 'Top of the main content area',
    },
  },

  'multiple-h1': {
    signalId: 'multiple-h1',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Reduce to exactly one <h1> per page',
      steps: [
        'Search the page HTML for all <h1> tags.',
        'Keep the most important one (usually the page title or hero heading).',
        'Demote the others to <h2> or <h3> as appropriate.',
      ],
      code: '<!-- Before: two h1s -->\n<h1>Welcome to Our Site</h1>\n<h1>Our Services</h1>\n\n<!-- After: one h1, one h2 -->\n<h1>Welcome to Our Site</h1>\n<h2>Our Services</h2>',
      location: 'Page HTML',
    },
  },

  'title-too-short': {
    signalId: 'title-too-short',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle', 'domain'],
    generic: {
      headline: 'Expand the <title> to 30–60 characters',
      steps: [
        'Titles under 30 characters miss keyword opportunities and look thin in SERPs.',
        'Add the primary keyword and brand name: "Primary Keyword — Brand Name".',
        'Keep it under 60 characters to avoid truncation.',
      ],
      code: '<title>{{pageTitle}} — {{domain}}</title>',
      location: '<head>',
    },
  },

  'thin-meta-desc': {
    signalId: 'thin-meta-desc',
    badgeLabel: 'Verified fix',
    placeholders: ['pageTitle'],
    generic: {
      headline: 'Expand the meta description to 140–160 characters',
      steps: [
        'The current description is too short to be compelling in search results.',
        'Write 140–160 characters that summarise the page value and include the primary keyword.',
        'End with a soft call to action ("Learn more", "Get started free").',
      ],
      code: '<meta name="description" content="A 140–160 character summary of {{pageTitle}} that describes the value, includes the primary keyword, and ends with a soft call to action.">',
      location: '<head>',
    },
  },

  'robots-noindex': {
    signalId: 'robots-noindex',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Remove the noindex directive from pages you want indexed',
      steps: [
        'Search for <meta name="robots" content="noindex"> in the page template.',
        'Remove or change it to <meta name="robots" content="index, follow">.',
        'Also check the X-Robots-Tag response header — it can set noindex at the server level.',
        'After fixing, request re-indexing in Google Search Console.',
      ],
      code: '<!-- Remove this if you want the page indexed -->\n<!-- <meta name="robots" content="noindex"> -->\n\n<!-- Replace with -->\n<meta name="robots" content="index, follow">',
      location: '<head> and/or server response headers',
    },
  },

  'robots-disallow-all': {
    signalId: 'robots-disallow-all',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Remove Disallow: / from robots.txt',
      steps: [
        'Open https://{{domain}}/robots.txt.',
        'Find the "Disallow: /" line under "User-agent: *".',
        'Remove it or change it to "Allow: /".',
        'This was likely left from a staging/development configuration.',
      ],
      code: 'User-agent: *\nAllow: /\n\nSitemap: https://{{domain}}/sitemap.xml',
      location: 'https://{{domain}}/robots.txt',
    },
  },

  'sitemap-sparse': {
    signalId: 'sitemap-sparse',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add all public pages to sitemap.xml',
      steps: [
        'Audit your sitemap — it appears to be missing pages.',
        'Regenerate it to include all public URLs.',
        'For large sites, use a sitemap index file pointing to multiple sitemaps.',
        'Re-submit in Google Search Console after updating.',
      ],
      code: '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>https://{{domain}}/</loc>\n    <lastmod>2024-01-01</lastmod>\n    <changefreq>weekly</changefreq>\n    <priority>1.0</priority>\n  </url>\n  <!-- Add all public pages -->\n</urlset>',
      location: 'https://{{domain}}/sitemap.xml',
    },
  },

  'low-internal-links': {
    signalId: 'low-internal-links',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add more internal links to distribute PageRank',
      steps: [
        'Link from high-traffic pages to important but less-linked pages.',
        'Add contextual links in body copy — not just navigation.',
        'Use descriptive anchor text that includes the target page\'s keyword.',
        'Aim for at least 3–5 internal links per page.',
      ],
      code: '<!-- Contextual internal link -->\n<p>Learn more about our <a href="/services/seo-audit">SEO audit process</a> and how it works.</p>',
      location: 'Body copy of pages with few inbound internal links',
    },
  },

  'redirect-chain': {
    signalId: 'redirect-chain',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Collapse redirect chains to a single hop',
      steps: [
        'Identify the chain: A → B → C. Update A to point directly to C.',
        'Each redirect adds ~100–300ms of latency and dilutes link equity.',
        'Update all internal links, sitemaps, and canonical tags to point to the final URL.',
        'Check for http → https → www chains — configure the server to do this in one 301.',
      ],
      code: '# nginx — single redirect from http to https\nserver {\n  listen 80;\n  server_name {{domain}} www.{{domain}};\n  return 301 https://{{domain}}$request_uri;\n}',
      location: 'Web server config / CDN redirect rules',
    },
  },

  'no-images': {
    signalId: 'no-images',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add relevant images to improve engagement and SEO',
      steps: [
        'Add at least one relevant image above the fold.',
        'Use descriptive alt text for every image.',
        'Images increase dwell time and can rank in Google Image Search.',
        'Compress images and serve in WebP format.',
      ],
      code: '<img src="/hero.webp" alt="Descriptive text about the image content" width="1200" height="600" loading="lazy">',
      location: 'Main content area',
    },
  },

  'no-cta-above-fold': {
    signalId: 'no-cta-above-fold',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add a clear call-to-action above the fold',
      steps: [
        'Place a primary CTA button in the hero section, visible without scrolling.',
        'Use action-oriented text: "Get Started Free", "Book a Demo", "Try It Now".',
        'Make the button visually prominent — high contrast, large enough to tap on mobile.',
        'The CTA should link to the most valuable next step for a new visitor.',
      ],
      code: '<section class="hero">\n  <h1>Your value proposition here</h1>\n  <p>Supporting copy that explains the benefit.</p>\n  <a href="/signup" class="btn-primary">Get Started Free →</a>\n</section>',
      location: 'Hero / above-the-fold section',
    },
  },

  // ── DNS / Security (provider signals) ─────────────────────────────────
  'dns:spf-missing': {
    signalId: 'dns:spf-missing',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add an SPF record to your DNS',
      steps: [
        'Log in to your DNS provider (Cloudflare, GoDaddy, Route 53, etc.).',
        'Add a TXT record for the root domain (@) with the SPF policy.',
        'List all servers authorised to send email for {{domain}}.',
        'Verify with: dig TXT {{domain}} | grep spf',
      ],
      code: '# DNS TXT record\nName: @\nType: TXT\nValue: v=spf1 include:_spf.google.com include:sendgrid.net ~all\n\n# Replace the include: values with your actual mail providers.',
      location: 'DNS TXT record for {{domain}}',
    },
  },

  'dns:dmarc-missing': {
    signalId: 'dns:dmarc-missing',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Add a DMARC record to your DNS',
      steps: [
        'Add a TXT record at _dmarc.{{domain}}.',
        'Start with p=none (monitor mode) to collect reports without blocking email.',
        'After reviewing reports for 2–4 weeks, move to p=quarantine, then p=reject.',
        'Verify with: dig TXT _dmarc.{{domain}}',
      ],
      code: '# DNS TXT record\nName: _dmarc\nType: TXT\nValue: v=DMARC1; p=none; rua=mailto:dmarc-reports@{{domain}}; ruf=mailto:dmarc-failures@{{domain}}; fo=1',
      location: 'DNS TXT record at _dmarc.{{domain}}',
    },
  },

  'tls:cert-expiring-soon': {
    signalId: 'tls:cert-expiring-soon',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Renew the TLS certificate before it expires',
      steps: [
        'Check the expiry date: echo | openssl s_client -connect {{domain}}:443 2>/dev/null | openssl x509 -noout -dates',
        'If using Let\'s Encrypt, run: certbot renew',
        'If using a managed cert (Cloudflare, AWS ACM), it auto-renews — check the dashboard for errors.',
        'Set up a monitoring alert (e.g. UptimeRobot) to warn 30 days before expiry.',
      ],
      code: '# Let\'s Encrypt renewal\ncertbot renew --dry-run  # test first\ncertbot renew            # then renew\n\n# Add to cron for automatic renewal\n0 0,12 * * * certbot renew --quiet',
      location: 'Server / hosting control panel',
    },
  },

  'tls:mixed-content': {
    signalId: 'tls:mixed-content',
    badgeLabel: 'Verified fix',
    placeholders: ['domain'],
    generic: {
      headline: 'Fix mixed content — load all resources over HTTPS',
      steps: [
        'Open Chrome DevTools → Console — mixed content warnings show the exact URLs.',
        'Update every http:// resource URL to https://.',
        'For images and scripts loaded from your own domain, use protocol-relative URLs (//{{domain}}/…) or absolute https:// URLs.',
        'Enable Cloudflare\'s "Automatic HTTPS Rewrites" as a safety net.',
      ],
      code: '<!-- Before -->\n<img src="http://{{domain}}/image.jpg">\n<script src="http://cdn.example.com/lib.js"></script>\n\n<!-- After -->\n<img src="https://{{domain}}/image.jpg">\n<script src="https://cdn.example.com/lib.js"></script>',
      location: 'All resource URLs in HTML, CSS, and JS',
    },
  },

  // ── Image audit (provider signals) ────────────────────────────────────
  'image-audit:missing-dimensions': {
    signalId: 'image-audit:missing-dimensions',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add explicit width and height to every <img> tag',
      steps: [
        'Add width and height attributes matching the image\'s natural dimensions.',
        'This lets the browser reserve space before the image loads, preventing Cumulative Layout Shift (CLS).',
        'Use CSS to make images responsive: img { max-width: 100%; height: auto; }',
      ],
      code: '<!-- Before -->\n<img src="hero.jpg" alt="…">\n\n<!-- After -->\n<img src="hero.jpg" alt="…" width="1200" height="600">\n\n/* CSS to keep it responsive */\nimg { max-width: 100%; height: auto; }',
      location: 'All <img> tags',
    },
  },

  'image-audit:missing-lazy-load': {
    signalId: 'image-audit:missing-lazy-load',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Add loading="lazy" to below-the-fold images',
      steps: [
        'Add loading="lazy" to images that are not visible on first load.',
        'Do NOT add it to the hero/LCP image — that should load eagerly.',
        'This defers off-screen image downloads, improving initial page load time.',
      ],
      code: '<img src="product.webp" alt="…" width="400" height="300" loading="lazy">',
      location: 'Below-the-fold <img> tags',
    },
  },

  'image-audit:legacy-formats': {
    signalId: 'image-audit:legacy-formats',
    badgeLabel: 'Verified fix',
    placeholders: [],
    generic: {
      headline: 'Convert JPEG/PNG images to WebP or AVIF',
      steps: [
        'Convert images using Squoosh.app (browser-based) or Sharp (Node.js build step).',
        'WebP is ~30% smaller than JPEG at the same quality; AVIF is ~50% smaller.',
        'Use <picture> with <source> for browser fallback.',
      ],
      code: '<picture>\n  <source srcset="image.avif" type="image/avif">\n  <source srcset="image.webp" type="image/webp">\n  <img src="image.jpg" alt="…" width="800" height="600" loading="lazy">\n</picture>',
      location: 'All <img> tags using JPEG or PNG',
    },
  },
};

/**
 * Convenience: total number of signal IDs the library covers. Exposed for
 * the /methodology page and reliability docs.
 */
export const FIX_LIBRARY_COUNT = Object.keys(FIX_LIBRARY).length;
export const FIX_LIBRARY_IDS = Object.keys(FIX_LIBRARY);
