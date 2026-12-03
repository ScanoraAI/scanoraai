/**
 * Agent-editable registry of publicly-crawlable routes. Consumed by the
 * /sitemap.xml handler in src/server/entry.ts.
 *
 * Guidelines for maintaining this file:
 * - Add a new entry whenever you add a new publicly-crawlable page.
 * - Do not include dynamic-param routes like "/products/:id" directly.
 *   Instead, enumerate real values (e.g. "/products/desk-pro") or skip.
 * - `path` MUST start with "/".
 * - Priorities are between 0.0 and 1.0. Home = 1.0, main sections = 0.8,
 *   deep pages = 0.5.
 * - Dev-only or auth-required routes MUST NOT be listed.
 */

export interface SeoRoute {
	path: string;
	changefreq?:
		| "always"
		| "hourly"
		| "daily"
		| "weekly"
		| "monthly"
		| "yearly"
		| "never";
	priority?: number;
	lastmod?: string;
}

export const seoRoutes: SeoRoute[] = [
	{ path: '/',             changefreq: 'weekly',  priority: 1.0, lastmod: '2026-06-18' },
	{ path: '/dns-check',    changefreq: 'weekly',  priority: 0.9, lastmod: '2026-12-03' },
	{ path: '/ssl-check',    changefreq: 'weekly',  priority: 0.9, lastmod: '2026-12-03' },
	{ path: '/audit-compare', changefreq: 'weekly', priority: 0.8, lastmod: '2026-12-03' },
	{ path: '/pricing',      changefreq: 'monthly', priority: 0.8, lastmod: '2026-06-18' },
	{ path: '/examples',     changefreq: 'monthly', priority: 0.8, lastmod: '2026-05-22' },
	{ path: '/blog',         changefreq: 'weekly',  priority: 0.8, lastmod: '2026-12-03' },
	{ path: '/transparency', changefreq: 'weekly',  priority: 0.8, lastmod: '2026-05-22' },
	{ path: '/benchmark',    changefreq: 'weekly',  priority: 0.7, lastmod: '2026-12-03' },
	{ path: '/reliability',  changefreq: 'monthly', priority: 0.7, lastmod: '2026-05-26' },
	{ path: '/methodology',  changefreq: 'monthly', priority: 0.7, lastmod: '2026-05-27' },
	{ path: '/self-audit',   changefreq: 'weekly',  priority: 0.8, lastmod: '2026-05-29' },
	{ path: '/guarantee',    changefreq: 'monthly', priority: 0.7, lastmod: '2026-05-27' },
	{ path: '/about',        changefreq: 'monthly', priority: 0.6, lastmod: '2026-05-22' },
	{ path: '/contact',      changefreq: 'monthly', priority: 0.6, lastmod: '2026-05-22' },
	// Excluded from sitemap:
	// - /privacy, /terms — set to <meta name="robots" content="noindex, follow">.
	//   Listing noindex'd pages in the sitemap sends mixed signals to crawlers.
	// - /audit-results, /dashboard, /report/:token — user-specific content.
	// - /checkout/* — transactional, also noindex.
];
