import { Helmet } from 'react-helmet-async';
import { type ReactElement, useEffect } from 'react';
import { ScrollRestoration, useLocation, useMatches } from 'react-router-dom';

import Footer from '@/layouts/parts/Footer';
import Header from '@/layouts/parts/Header';
import Website from '@/layouts/Website';
import LiveChat from '@/components/LiveChat';
import { ogImageUrl } from '@/lib/site-url';
import { useResolvedHost, isPreviewHostname } from '@/lib/ssr-host-context';
import { headPolicyFor, canonicalPathname, NOT_FOUND_HEAD_POLICY } from '@/lib/private-routes';

/**
 * Root layout component that wraps all pages with consistent header and footer.
 *
 * Site-wide head defaults:
 * - <title>, description, and OG/Twitter defaults live in the <Helmet> below.
 * - Per-page <Helmet> blocks override these (last-mounted wins).
 * - index.html intentionally has NO <title> or <meta> tags — head is owned by
 *   react-helmet at render time. See index.html for the full rationale.
 *
 * Preview-domain `noindex`: when the request hostname matches a preview/staging
 * pattern (*.airoapp.ai, *.scanoraai.com other than apex/www, localhost), we
 * inject `<meta name="robots" content="noindex,nofollow">` so search engines
 * don't index the preview before the real custom domain ships.
 *
 * IMPORTANT: this decision runs DURING render (not in useEffect) using the
 * SSR-host context. That means the meta tag is in the initial SSR HTML
 * response, before any JavaScript runs. Without this, Googlebot would index
 * the SSR snapshot and only later re-crawl the JS-rendered version with
 * noindex — a window the test subdomain could leak through.
 */
interface RootLayoutProps {
  children: ReactElement;
}

function ScrollToTopOnNavigate() {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname, search]);
  return null;
}

/**
 * True when the matched leaf is the catch-all route.
 *
 * useMatches only works inside a data router: the SSR path (StaticRouterProvider)
 * and the browser router both are one, but a test or an embed that renders this
 * layout under a plain router would throw, and a throw here takes the whole
 * render with it. Falling back to false keeps those renders working, and the
 * server-side strip in entry-server still removes the canonical and the
 * alternates from any 404 response, so the wire stays correct either way.
 */
function useIsNotFoundRoute(): boolean {
  try {
    const matches = useMatches();
    return matches.some(
      (m) => (m.handle as { notFound?: boolean } | undefined)?.notFound === true,
    );
  } catch {
    return false;
  }
}

export default function RootLayout({ children }: RootLayoutProps) {
  const host = useResolvedHost();
  const { pathname } = useLocation();
  // A 404 must not publish a canonical URL or hreflang alternates for a path
  // that does not exist. The route table marks the catch-all with
  // handle.notFound so this decision does not depend on the privacy
  // classification, which cannot know every shape an unknown path takes.
  const isNotFound = useIsNotFoundRoute();
  const privatePrefixes = ['/admin', '/dashboard', '/credentials', '/profile', '/my-orders', '/login', '/signup', '/forgot-password', '/reset-password', '/checkout', '/cart', '/report', '/audit-results'];
  // Case, percent-encoding and repeated slashes must not decide whether a page
  // is private: /Report/<token> is the same access token as /report/<token>.
  const canonicalPath = canonicalPathname(pathname);
  const noindex = isPreviewHostname(host) || privatePrefixes.some(prefix => canonicalPath === prefix || canonicalPath.startsWith(prefix + '/'));
  const canonicalUrl = `https://scanoraai.com${pathname === '/' ? '/' : pathname}`;
  // Report URLs carry an access token, so those routes emit no social tags at
  // all — see src/lib/private-routes.ts.
  const headPolicy = isNotFound ? NOT_FOUND_HEAD_POLICY : headPolicyFor(pathname);

  const ogImage = ogImageUrl();
  const defaultTitle = 'ScanoraAI — Fix Your Website in Seconds with AI';
  const defaultDescription =
    'Analyze SEO, performance, and UX instantly — then get a managed rebuild from ScanoraAI. Free AI website audit. No signup required.';

  return (
    <Website>
      <Helmet prioritizeSeoTags>
        <title>{defaultTitle}</title>
        <meta name="description" content={defaultDescription} />
        <meta name="author" content="ScanoraAI" />

        {/* Note: <meta name="keywords"> intentionally omitted — ignored by Google
            since 2009 and treated as a low-quality signal by some other engines. */}

        {headPolicy.socialTags && (
          <>
          {/* Open Graph defaults — per-page <Helmet> overrides these */}
          <meta property="og:site_name" content="ScanoraAI" />
          <meta property="og:type" content="website" />
          <meta property="og:title" content={defaultTitle} />
          <meta property="og:description" content={defaultDescription} />
          <meta property="og:image" content={ogImage} />
          <meta property="og:image:width" content="1200" />
          <meta property="og:image:height" content="630" />
          <meta property="og:image:alt" content="ScanoraAI — Fix Your Website in Seconds with AI" />

          {/* Twitter defaults — per-page <Helmet> overrides these */}
          <meta name="twitter:card" content="summary_large_image" />
          <meta name="twitter:title" content={defaultTitle} />
          <meta name="twitter:description" content={defaultDescription} />
          <meta name="twitter:image" content={ogImage} />
          </>
        )}

        {/* Region/language signals — tells Google this site serves all regions in English.
            Without this, Google may treat regional variants as missing and rank competitors
            higher in non-US results. x-default catches every other locale. */}
        <meta httpEquiv="content-language" content="en" />
        {headPolicy.socialTags && (
          <>
            <link rel="canonical" href={canonicalUrl} />
            <meta property="og:url" content={canonicalUrl} />
            <link rel="alternate" hrefLang="en" href={canonicalUrl} />
            <link rel="alternate" hrefLang="x-default" href={canonicalUrl} />
          </>
        )}

        {/* Robots directive — host-aware. RootLayout is the single source of
            truth for the indexing policy of public pages: on production hosts
            (scanoraai.com / www) we emit the rich `index,follow,...` set; on
            preview/staging hosts (test.*, *.airoapp.ai, localhost) we emit
            `noindex,nofollow`. Public pages do NOT also emit a `<meta
            name="robots">` — Helmet's last-one-wins would let a page's
            hardcoded `index,follow` override the layout's noindex on the
            test subdomain (which is exactly the regression V-3 caught).
            Pages that legitimately need to be hidden from indexing (admin,
            dashboards, credentials, draft reports) still emit their own
            explicit `noindex` — that's correct because page-level overrides
            SHOULD win for those routes regardless of host. */}
        {headPolicy.socialTags
          ? (noindex
            ? <meta name="robots" content="noindex,nofollow" />
            : <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />)
          : <meta name="robots" content={headPolicy.robots} />}
        {!headPolicy.socialTags && <meta name="referrer" content={headPolicy.referrer} />}
      </Helmet>
      <ScrollRestoration />
      <ScrollToTopOnNavigate />

      {/* Skip-to-content link — visually hidden until focused; critical for keyboard/screen-reader users */}
      <a
        href="#page-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-bold focus:text-white"
        style={{ background: '#6366f1', outline: '2px solid #fff', outlineOffset: 2 }}
      >
        Skip to main content
      </a>

      <Header />
      <div id="page-content" tabIndex={-1} />
      {children}
      <Footer />
      <LiveChat />
    </Website>
  );
}
