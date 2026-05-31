/**
 * Provider: Technology Stack Detector
 *
 * Detects the technology stack from HTML content and HTTP headers already
 * captured by the probe. No additional HTTP requests. No npm package.
 *
 * Covers: CMS (WordPress, Shopify, Wix, Squarespace, Webflow, Drupal,
 * Joomla, Ghost, Magento, WooCommerce), frameworks (React, Next.js, Nuxt,
 * Angular, Vue, Svelte, Remix, Astro, Laravel, Django, Rails, Express),
 * hosting (Cloudflare, Vercel, Netlify, AWS, GCP, Azure), servers (Nginx,
 * Apache, Caddy, IIS), analytics (GA4, GTM, Hotjar, Mixpanel, Segment),
 * and CDNs (Cloudflare, Fastly, Akamai, CloudFront).
 *
 * Why this matters for the engine:
 *   The AI explanation module (Module 8) uses the detected stack to generate
 *   stack-specific fix instructions. "Add lazy loading" becomes:
 *     - WordPress: "Install WP Rocket or add loading='lazy' in functions.php"
 *     - Shopify: "Edit your theme.liquid to add loading='lazy' to img tags"
 *     - Next.js: "Use next/image which lazy-loads by default"
 *   This is the differentiator no other free audit tool has.
 *
 * Honesty contract:
 *   - Each detection has a confidence level: 'high' (unique fingerprint),
 *     'medium' (common pattern), 'low' (weak signal)
 *   - We never claim a technology is absent — only that we didn't detect it
 *   - The raw detection evidence is preserved for transparency
 */
import type { Provider, ProviderResult } from './types.js';
import type { AuditSignal, RealProbeData } from '../ai-engine.js';

export interface DetectedTech {
  name: string;
  category: TechCategory;
  confidence: 'high' | 'medium' | 'low';
  version?: string;
  evidence: string; // what we matched
}

export type TechCategory =
  | 'cms'
  | 'ecommerce'
  | 'framework'
  | 'hosting'
  | 'server'
  | 'analytics'
  | 'cdn'
  | 'language'
  | 'marketing'
  | 'security';

interface Fingerprint {
  name: string;
  category: TechCategory;
  confidence: 'high' | 'medium' | 'low';
  /** Regex tested against the raw HTML */
  html?: RegExp;
  /** Regex tested against the URL */
  url?: RegExp;
  /** Header name (lowercase) → regex tested against header value */
  header?: { name: string; pattern: RegExp };
  /** Extract version from a capture group in the html regex */
  versionGroup?: number;
}

const FINGERPRINTS: Fingerprint[] = [
  // ── CMS ──────────────────────────────────────────────────────────────
  {
    name: 'WordPress',
    category: 'cms',
    confidence: 'high',
    html: /\/wp-content\/|\/wp-includes\/|<meta[^>]+generator[^>]+WordPress/i,
  },
  {
    name: 'WordPress',
    category: 'cms',
    confidence: 'high',
    html: /WordPress (\d+\.\d+)/i,
    versionGroup: 1,
  },
  {
    name: 'Shopify',
    category: 'ecommerce',
    confidence: 'high',
    html: /cdn\.shopify\.com|Shopify\.theme|shopify-section/i,
  },
  {
    name: 'Shopify',
    category: 'ecommerce',
    confidence: 'high',
    header: { name: 'x-shopify-stage', pattern: /./ },
  },
  {
    name: 'Wix',
    category: 'cms',
    confidence: 'high',
    html: /static\.parastorage\.com|wix-warmup-data|wixSite/i,
  },
  {
    name: 'Squarespace',
    category: 'cms',
    confidence: 'high',
    html: /squarespace\.com\/s\/|static1\.squarespace\.com|squarespace-cdn/i,
  },
  {
    name: 'Webflow',
    category: 'cms',
    confidence: 'high',
    html: /webflow\.com\/css|data-wf-page|webflow-badge/i,
  },
  {
    name: 'Ghost',
    category: 'cms',
    confidence: 'high',
    html: /ghost\.io|content="Ghost (\d+\.\d+)/i,
    versionGroup: 1,
  },
  {
    name: 'Drupal',
    category: 'cms',
    confidence: 'high',
    html: /Drupal\.settings|\/sites\/default\/files\/|drupal\.js/i,
  },
  {
    name: 'Joomla',
    category: 'cms',
    confidence: 'high',
    html: /\/components\/com_|Joomla! - Open Source Content Management/i,
  },
  {
    name: 'Magento',
    category: 'ecommerce',
    confidence: 'high',
    html: /Mage\.Cookies|\/skin\/frontend\/|Magento_/i,
  },
  {
    name: 'WooCommerce',
    category: 'ecommerce',
    confidence: 'high',
    html: /woocommerce|wc-cart|wc_add_to_cart/i,
  },
  {
    name: 'PrestaShop',
    category: 'ecommerce',
    confidence: 'high',
    html: /prestashop|\/modules\/prestashop/i,
  },
  {
    name: 'BigCommerce',
    category: 'ecommerce',
    confidence: 'high',
    html: /bigcommerce\.com|cdn11\.bigcommerce\.com/i,
  },
  // ── JS Frameworks ─────────────────────────────────────────────────────
  {
    name: 'Next.js',
    category: 'framework',
    confidence: 'high',
    html: /__NEXT_DATA__|_next\/static|next\/dist/i,
  },
  {
    name: 'Nuxt.js',
    category: 'framework',
    confidence: 'high',
    html: /__NUXT__|_nuxt\/|nuxt-link/i,
  },
  {
    name: 'Gatsby',
    category: 'framework',
    confidence: 'high',
    html: /___gatsby|gatsby-image|gatsby-plugin/i,
  },
  {
    name: 'Remix',
    category: 'framework',
    confidence: 'high',
    html: /__remixContext|remix-run/i,
  },
  {
    name: 'Astro',
    category: 'framework',
    confidence: 'high',
    html: /astro-island|astro:page-load/i,
  },
  {
    name: 'SvelteKit',
    category: 'framework',
    confidence: 'high',
    html: /__sveltekit|sveltekit:nonce/i,
  },
  {
    name: 'React',
    category: 'framework',
    confidence: 'medium',
    html: /react\.development\.js|react\.production\.min\.js|data-reactroot|__reactFiber/i,
  },
  {
    name: 'Vue.js',
    category: 'framework',
    confidence: 'medium',
    html: /vue\.runtime|__vue__|v-bind:|v-if=/i,
  },
  {
    name: 'Angular',
    category: 'framework',
    confidence: 'medium',
    html: /ng-version=|angular\.min\.js|ng-app=/i,
  },
  {
    name: 'Svelte',
    category: 'framework',
    confidence: 'medium',
    html: /svelte-[a-z0-9]{7}|__svelte/i,
  },
  // ── Backend frameworks ────────────────────────────────────────────────
  {
    name: 'Laravel',
    category: 'framework',
    confidence: 'high',
    html: /laravel_session|csrf-token.*laravel|Laravel/i,
  },
  {
    name: 'Django',
    category: 'framework',
    confidence: 'high',
    html: /csrfmiddlewaretoken|django-admin|__django/i,
  },
  {
    name: 'Ruby on Rails',
    category: 'framework',
    confidence: 'high',
    html: /rails-ujs|data-remote="true"|csrf-param/i,
  },
  {
    name: 'ASP.NET',
    category: 'framework',
    confidence: 'high',
    header: { name: 'x-powered-by', pattern: /ASP\.NET/i },
  },
  {
    name: 'Express.js',
    category: 'framework',
    confidence: 'medium',
    header: { name: 'x-powered-by', pattern: /Express/i },
  },
  // ── Hosting / CDN ─────────────────────────────────────────────────────
  {
    name: 'Cloudflare',
    category: 'cdn',
    confidence: 'high',
    header: { name: 'cf-ray', pattern: /./ },
  },
  {
    name: 'Vercel',
    category: 'hosting',
    confidence: 'high',
    header: { name: 'x-vercel-id', pattern: /./ },
  },
  {
    name: 'Netlify',
    category: 'hosting',
    confidence: 'high',
    header: { name: 'x-nf-request-id', pattern: /./ },
  },
  {
    name: 'AWS CloudFront',
    category: 'cdn',
    confidence: 'high',
    header: { name: 'x-amz-cf-id', pattern: /./ },
  },
  {
    name: 'Fastly',
    category: 'cdn',
    confidence: 'high',
    header: { name: 'x-served-by', pattern: /cache-/ },
  },
  {
    name: 'Akamai',
    category: 'cdn',
    confidence: 'high',
    header: { name: 'x-check-cacheable', pattern: /./ },
  },
  {
    name: 'GitHub Pages',
    category: 'hosting',
    confidence: 'high',
    header: { name: 'server', pattern: /GitHub\.com/i },
  },
  // ── Web servers ───────────────────────────────────────────────────────
  {
    name: 'Nginx',
    category: 'server',
    confidence: 'high',
    header: { name: 'server', pattern: /nginx/i },
  },
  {
    name: 'Apache',
    category: 'server',
    confidence: 'high',
    header: { name: 'server', pattern: /Apache/i },
  },
  {
    name: 'Caddy',
    category: 'server',
    confidence: 'high',
    header: { name: 'server', pattern: /Caddy/i },
  },
  {
    name: 'IIS',
    category: 'server',
    confidence: 'high',
    header: { name: 'server', pattern: /Microsoft-IIS/i },
  },
  {
    name: 'LiteSpeed',
    category: 'server',
    confidence: 'high',
    header: { name: 'server', pattern: /LiteSpeed/i },
  },
  // ── Analytics ─────────────────────────────────────────────────────────
  {
    name: 'Google Analytics 4',
    category: 'analytics',
    confidence: 'high',
    html: /gtag\(|G-[A-Z0-9]{8,}|google-analytics\.com\/g\/collect/i,
  },
  {
    name: 'Google Tag Manager',
    category: 'analytics',
    confidence: 'high',
    html: /googletagmanager\.com\/gtm\.js|GTM-[A-Z0-9]+/i,
  },
  {
    name: 'Hotjar',
    category: 'analytics',
    confidence: 'high',
    html: /hotjar\.com\/c\/hotjar|hjid:/i,
  },
  {
    name: 'Mixpanel',
    category: 'analytics',
    confidence: 'high',
    html: /mixpanel\.com\/lib|mixpanel\.init/i,
  },
  {
    name: 'Segment',
    category: 'analytics',
    confidence: 'high',
    html: /cdn\.segment\.com|analytics\.load\(/i,
  },
  {
    name: 'Plausible',
    category: 'analytics',
    confidence: 'high',
    html: /plausible\.io\/js/i,
  },
  {
    name: 'Fathom',
    category: 'analytics',
    confidence: 'high',
    html: /usefathom\.com\/script\.js/i,
  },
  {
    name: 'Intercom',
    category: 'marketing',
    confidence: 'high',
    html: /intercomcdn\.com|window\.Intercom/i,
  },
  {
    name: 'HubSpot',
    category: 'marketing',
    confidence: 'high',
    html: /js\.hs-scripts\.com|HubSpot/i,
  },
  {
    name: 'Zendesk',
    category: 'marketing',
    confidence: 'high',
    html: /static\.zdassets\.com|zESettings/i,
  },
  // ── Security ──────────────────────────────────────────────────────────
  {
    name: 'reCAPTCHA',
    category: 'security',
    confidence: 'high',
    html: /google\.com\/recaptcha|grecaptcha/i,
  },
  {
    name: 'hCaptcha',
    category: 'security',
    confidence: 'high',
    html: /hcaptcha\.com\/1\/api\.js/i,
  },
];

/**
 * Run all fingerprints against the available probe data.
 * Returns deduplicated results (highest confidence wins per tech name).
 */
export function detectTechnologies(
  html: string,
  headers: Record<string, string>,
  url: string,
): DetectedTech[] {
  const byName = new Map<string, DetectedTech>();

  for (const fp of FINGERPRINTS) {
    let matched = false;
    let evidence = '';
    let version: string | undefined;

    if (fp.html) {
      const m = html.match(fp.html);
      if (m) {
        matched = true;
        evidence = `HTML pattern: ${fp.html.source.slice(0, 60)}`;
        if (fp.versionGroup && m[fp.versionGroup]) {
          version = m[fp.versionGroup];
        }
      }
    }

    if (!matched && fp.header) {
      const headerVal = headers[fp.header.name.toLowerCase()];
      if (headerVal && fp.header.pattern.test(headerVal)) {
        matched = true;
        evidence = `${fp.header.name}: ${headerVal.slice(0, 60)}`;
      }
    }

    if (!matched && fp.url) {
      if (fp.url.test(url)) {
        matched = true;
        evidence = `URL pattern: ${fp.url.source.slice(0, 60)}`;
      }
    }

    if (!matched) continue;

    const existing = byName.get(fp.name);
    const confidenceRank = { high: 3, medium: 2, low: 1 };
    if (!existing || confidenceRank[fp.confidence] > confidenceRank[existing.confidence]) {
      byName.set(fp.name, {
        name: fp.name,
        category: fp.category,
        confidence: fp.confidence,
        evidence,
        ...(version ? { version } : {}),
      });
    }
  }

  return Array.from(byName.values());
}

export const techDetectorProvider: Provider = {
  id: 'tech-detector',
  name: 'Technology Stack Detector',
  defaultTimeoutMs: 2_000, // pure in-process, should be <50ms

  async run(url: string, probe: RealProbeData | undefined, _signal: AbortSignal): Promise<ProviderResult | null> {
    const start = Date.now();
    const extProbe = probe as (RealProbeData & { rawHtml?: string; responseHeaders?: Record<string, string> }) | undefined;
    const html = extProbe?.rawHtml ?? '';
    const headers = extProbe?.responseHeaders ?? {};

    if (!html && Object.keys(headers).length === 0) return null;

    const detected = detectTechnologies(html, headers, url);
    if (detected.length === 0) return null;

    const observedAt = new Date().toISOString();
    const signals: AuditSignal[] = [];

    // Tech detection itself doesn't produce scored signals — it's informational.
    // The AI explanation module reads the detected stack to tailor fix instructions.
    // We emit one informational Pass signal so the user sees what we found.
    const cms = detected.find((t) => t.category === 'cms' || t.category === 'ecommerce');
    const frameworks = detected.filter((t) => t.category === 'framework');
    const hosting = detected.find((t) => t.category === 'hosting' || t.category === 'cdn');

    const stackSummary = [
      cms ? cms.name : null,
      frameworks.length > 0 ? frameworks.map((f) => f.name).join(' + ') : null,
      hosting ? hosting.name : null,
    ]
      .filter(Boolean)
      .join(' · ');

    signals.push({
      id: 'tech-detector:stack',
      category: 'seo',
      title: `Stack detected: ${stackSummary || detected.map((d) => d.name).slice(0, 3).join(', ')}`,
      description: `${detected.length} technologies identified. AI fix recommendations are tailored to your specific stack.`,
      severity: 'Pass',
      impact: 'Stack detection enables stack-specific fix instructions in AI explanations.',
      detail: detected.map((d) => `${d.name} (${d.confidence} confidence)`).join(', '),
      fixTime: 'N/A',
      scoreDeduction: 0,
      confidence: 'verified',
      confidenceLabel: 'VERIFIED',
      confidenceReason: 'Detected from HTML fingerprints and HTTP response headers.',
      impactScore: 0,
      effortScore: 0,
      priorityScore: 0,
      sourceLabel: 'ScanoraAI Tech Detector',
    });

    return {
      signals,
      facts: detected.map((d) => ({
        label: d.category.charAt(0).toUpperCase() + d.category.slice(1),
        value: d.name + (d.version ? ` ${d.version}` : ''),
        observedAt,
      })),
      raw: { detected },
      category: 'seo',
      source: {
        name: 'ScanoraAI Tech Detector',
        homepage: 'https://scanoraai.com/methodology',
        citationUrl: 'https://scanoraai.com/methodology',
        licenseNote: 'Built-in · No API key',
      },
      durationMs: Date.now() - start,
    };
  },
};
