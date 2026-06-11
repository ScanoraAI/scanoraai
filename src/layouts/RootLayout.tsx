import { Helmet } from 'react-helmet-async';
import { type ReactElement } from 'react';
import { ScrollRestoration } from 'react-router-dom';

import Footer from '@/layouts/parts/Footer';
import Header from '@/layouts/parts/Header';
import Website from '@/layouts/Website';
import LiveChat from '@/components/LiveChat';
import { ogImageUrl } from '@/lib/site-url';
import { useResolvedHost, isPreviewHostname } from '@/lib/ssr-host-context';

/**
 * Root layout component that wraps all pages with consistent header and footer.
 *
 * Head ownership model (post audit-fix):
 * ─────────────────────────────────────
 * RootLayout owns ONLY:
 *   • OG / Twitter defaults  (overridden by per-page <Helmet>)
 *   • <meta name="robots">   (host-aware, single source of truth)
 *   • hreflang / content-language signals
 *   • <meta name="author">
 *
 * RootLayout does NOT emit:
 *   • <title>                 ← page-level <Helmet> owns this
 *   • <meta name="description"> ← page-level <Helmet> owns this
 *
 * Why: react-helmet(-async) uses last-mounted-wins for deduplication.
 * When both the layout AND the page emit <title>, SSR serialises BOTH
 * tags into the HTML string before the client can deduplicate — producing
 * the duplicate <title> / <meta description> that the audit flagged.
 * Removing them from the layout means the page's own <Helmet> is the
 * only source, so there is exactly one of each in the SSR output.
 *
 * Every public page already has its own <title> and <meta name="description">
 * in its <Helmet> block, so removing the layout defaults causes no regression.
 * Pages that were relying solely on the layout defaults (e.g. 404, loading
 * screens) should add their own <Helmet> — they now render with no <title>
 * until they do, which is a visible bug worth fixing at the page level.
 *
 * Preview-domain `noindex`: when the request hostname matches a preview/staging
 * pattern (*.airoapp.ai, *.scanoraai.com other than apex/www, localhost), we
 * inject `<meta name="robots" content="noindex,nofollow">` so search engines
 * don't index the preview before the real custom domain ships.
 */
interface RootLayoutProps {
  children: ReactElement;
}

export default function RootLayout({ children }: RootLayoutProps) {
  const host = useResolvedHost();
  const noindex = isPreviewHostname(host);

  const ogImage = ogImageUrl();
  // OG/Twitter fallback strings — used only when a page does not override
  // these specific tags. They are intentionally NOT used for <title> or
  // <meta name="description"> (see head ownership model above).
  const defaultOgTitle = 'ScanoraAI — Fix Your Website in Seconds with AI';
  const defaultOgDescription =
    'Analyze SEO, performance, and UX instantly — then get a managed rebuild from ScanoraAI. Free AI website audit. No signup required.';

  return (
    <Website>
      <Helmet>
        {/* ── NOT emitted here (page-level Helmet owns these): ──────────────
            <title>
            <meta name="description">
            Removing them from the layout eliminates the duplicate-tag bug
            found in the SSR HTML audit (two <title> tags, two description
            metas). Each page's own <Helmet> is the single source of truth.
        ────────────────────────────────────────────────────────────────── */}

        <meta name="author" content="ScanoraAI" />

        {/* Open Graph defaults — per-page <Helmet> overrides these */}
        <meta property="og:site_name" content="ScanoraAI" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={defaultOgTitle} />
        <meta property="og:description" content={defaultOgDescription} />
        <meta property="og:image" content={ogImage} />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:image:alt" content="ScanoraAI — Fix Your Website in Seconds with AI" />

        {/* Twitter defaults — per-page <Helmet> overrides these */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={defaultOgTitle} />
        <meta name="twitter:description" content={defaultOgDescription} />
        <meta name="twitter:image" content={ogImage} />

        {/* Region/language signals */}
        <meta httpEquiv="content-language" content="en" />
        <link rel="alternate" hrefLang="en" href="https://scanoraai.com/" />
        <link rel="alternate" hrefLang="x-default" href="https://scanoraai.com/" />

        {/* Robots directive — host-aware, single source of truth */}
        {noindex
          ? <meta name="robots" content="noindex,nofollow" />
          : <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />}
      </Helmet>
      <ScrollRestoration />

      {/* Skip-to-content link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[9999] focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-bold focus:text-white"
        style={{ background: '#6366f1', outline: '2px solid #fff', outlineOffset: 2 }}
      >
        Skip to main content
      </a>

      <Header />
      {children}
      <Footer />
      <LiveChat />
    </Website>
  );
}
