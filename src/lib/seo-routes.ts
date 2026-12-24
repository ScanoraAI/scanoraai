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
	{ path: '/',                                   lastmod: '2026-12-24' },
	{ path: '/site-audit',                         lastmod: '2026-12-05' },
	{ path: '/dns-check',                          lastmod: '2026-12-05' },
	{ path: '/ssl-check',                          lastmod: '2026-12-05' },
	{ path: '/pricing',                            lastmod: '2026-12-24' },
	{ path: '/examples',                           lastmod: '2026-12-24' },
	{ path: '/sample-audit',                      lastmod: '2026-12-24' },
	{ path: '/changelog',                          lastmod: '2026-12-24' },
	{ path: '/blog',                               lastmod: '2026-12-03' },
	{ path: '/blog/what-is-core-web-vitals',       lastmod: '2026-05-12' },
	{ path: '/blog/improve-lcp-score',             lastmod: '2026-05-20' },
	{ path: '/blog/seo-audit-checklist',           lastmod: '2026-06-01' },
	{ path: '/blog/page-speed-affects-conversion', lastmod: '2026-06-05' },
	{ path: '/transparency',                       lastmod: '2026-12-24' },
	{ path: '/benchmark',                          lastmod: '2026-12-03' },
	{ path: '/reliability',                        lastmod: '2026-05-26' },
	{ path: '/methodology',                        lastmod: '2026-12-24' },
	{ path: '/self-audit',                         lastmod: '2026-12-24' },
	{ path: '/guarantee',                          lastmod: '2026-05-27' },
	{ path: '/about',                              lastmod: '2026-12-24' },
	{ path: '/contact',                            lastmod: '2026-05-22' },
	{ path: '/privacy',                            lastmod: '2026-12-22' },
	{ path: '/terms',                              lastmod: '2026-12-22' },
	{ path: '/audit-compare',                      lastmod: '2026-12-22' },
	// Excluded from sitemap:
	// - /audit-results, /dashboard, /report/:token — user-specific content.
	// - /checkout/* — transactional, also noindex.
];
