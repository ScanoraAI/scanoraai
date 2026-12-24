/**
 * /changelog — dated record of what shipped on scanoraai.com.
 *
 * Every entry maps to a real commit or pull request on the public repo, so a
 * reader can check it. Engine scoring changes live in the engine changelog on
 * /methodology; this page is the product and site history.
 */

import { Helmet } from 'react-helmet-async';
import { Link } from 'react-router-dom';
import { ArrowRight, History } from 'lucide-react';

type Tag = 'Product' | 'Honesty' | 'Money' | 'Security' | 'SEO' | 'Infrastructure';

interface Entry {
  date: string;
  title: string;
  tag: Tag;
  body: string;
  pr?: { number: number; url: string };
}

const TAG_STYLE: Record<Tag, { bg: string; color: string }> = {
  Product: { bg: 'rgba(99,102,241,0.12)', color: '#a5b4fc' },
  Honesty: { bg: 'rgba(16,185,129,0.12)', color: '#34d399' },
  Money: { bg: 'rgba(245,158,11,0.12)', color: '#fbbf24' },
  Security: { bg: 'rgba(239,68,68,0.12)', color: '#f87171' },
  SEO: { bg: 'rgba(56,189,248,0.12)', color: '#7dd3fc' },
  Infrastructure: { bg: 'rgba(148,163,184,0.14)', color: '#cbd5e1' },
};

const ENTRIES: Entry[] = [
  {
    date: '2026-12-24',
    title: 'Sample report and changelog pages',
    tag: 'Product',
    body:
      'A real audit report published as-is, with its weak scores left in, and this changelog. Both are wired into sitemap.xml and llms.txt.',
  },
  {
    date: '2026-12-24',
    title: 'Sitemap freshness and llms.txt FAQ',
    tag: 'SEO',
    body:
      'sitemap.xml now carries a per-page lastmod, and llms.txt states what the engine does and does not do, so an AI assistant quoting us has the accurate version.',
    pr: { number: 35, url: 'https://github.com/ScanoraAI/scanoraai/pull/35' },
  },
  {
    date: '2026-12-24',
    title: 'Solo-founder copy sweep',
    tag: 'Honesty',
    body:
      'Removed more than twenty claims the product cannot back, including team and client-count language. The site now says it is solo-built in India.',
    pr: { number: 34, url: 'https://github.com/ScanoraAI/scanoraai/pull/34' },
  },
  {
    date: '2026-12-24',
    title: 'Dated self-audit proof; no fabricated criticals',
    tag: 'Honesty',
    body:
      'The examples page now labels its case studies as illustrative rather than client results. A missing PageSpeed run no longer produces a critical finding out of nothing.',
    pr: { number: 33, url: 'https://github.com/ScanoraAI/scanoraai/pull/33' },
  },
  {
    date: '2026-12-23',
    title: 'Signal count corrected to 23',
    tag: 'Honesty',
    body:
      'The engine reports 23 verified signals: 10 third-party APIs, 5 in-house parsers and 8 in-process probes. The count, the chip and the methodology page now agree.',
    pr: { number: 31, url: 'https://github.com/ScanoraAI/scanoraai/pull/31' },
  },
  {
    date: '2026-12-22',
    title: 'Examples page stops implying client work',
    tag: 'Honesty',
    body:
      'Anonymised patterns, clearly labelled as illustrative, with the dated own-site audit as the only real proof on the page.',
    pr: { number: 30, url: 'https://github.com/ScanoraAI/scanoraai/pull/30' },
  },
  {
    date: '2026-12-22',
    title: 'Money path: Razorpay diagnostics and one price',
    tag: 'Money',
    body:
      'Checkout failures now surface the reason instead of a dead button, ₹699 is the single source of truth for the one-time plan, and audit pages are excluded from the crawler so they never get indexed.',
    pr: { number: 29, url: 'https://github.com/ScanoraAI/scanoraai/pull/29' },
  },
  {
    date: '2026-12-22',
    title: 'Health stamp, funnel storage and own-site proof',
    tag: 'Infrastructure',
    body:
      'The deploy now publishes its commit and build time, funnel events are stored rather than dropped, and the homepage carries a dated audit of our own site.',
    pr: { number: 28, url: 'https://github.com/ScanoraAI/scanoraai/pull/28' },
  },
  {
    date: '2026-12-22',
    title: 'Site-audit landing, truthful tracking claim, soft-404 fix',
    tag: 'Product',
    body:
      'A dedicated landing page for the audit tool, the analytics claim rewritten to match what is actually collected, first-paint work, and a proper 404 instead of a 200 with an error page.',
    pr: { number: 27, url: 'https://github.com/ScanoraAI/scanoraai/pull/27' },
  },
  {
    date: '2026-12-14',
    title: 'AdSense without wrecking the page',
    tag: 'Infrastructure',
    body:
      'ads.txt, a CSP and COOP that allow the ad frames, a layout that does not shift when an ad loads, and ad-free audit and pricing routes.',
  },
  {
    date: '2026-12-10',
    title: 'SSRF guards and a fail-closed payment webhook',
    tag: 'Security',
    body:
      'The audit fetcher refuses redirects into private address space, the Razorpay webhook fails closed when verification cannot run, and chat input is bounded.',
  },
  {
    date: '2026-12-06',
    title: 'Server rendering and CSP fixes',
    tag: 'Infrastructure',
    body:
      'Hydration mismatches removed on the pricing, audit and report routes, the inline script moved to a JSON data block so CSP allows it, canonical tags de-duplicated, Organization JSON-LD added.',
  },
  {
    date: '2026-12-06',
    title: 'CI hardening',
    tag: 'Security',
    body: 'CodeQL static analysis, Dependabot, CODEOWNERS, and PR and issue templates on the repository.',
  },
];

export default function ChangelogPage() {
  return (
    <div className="min-h-screen" style={{ background: '#0d0f1a', color: '#e2e8f0' }}>
      <Helmet>
        <title>Changelog — what shipped on ScanoraAI</title>
        <meta
          name="description"
          content="Dated record of every change shipped on scanoraai.com, each tied to a commit or pull request you can read: honesty fixes, the money path, security hardening and the audit engine."
        />
        <link rel="canonical" href="https://scanoraai.com/changelog" />
        <meta property="og:title" content="Changelog — ScanoraAI" />
        <meta property="og:description" content="What shipped, when, and the pull request behind it. Including the claims we removed." />
        <meta property="og:url" content="https://scanoraai.com/changelog" />
        <meta property="og:type" content="website" />
        <meta name="twitter:title" content="Changelog — ScanoraAI" />
        <meta name="twitter:description" content="What shipped, when, and the pull request behind it." />
      </Helmet>

      <div className="max-w-4xl mx-auto px-5 py-12 sm:py-16">
        <div className="mb-10">
          <div
            className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold mb-4"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.25)', color: '#818cf8' }}
          >
            <History size={11} /> Product changelog
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-foreground mb-3 leading-tight">
            What changed, and when
          </h1>
          <p className="text-base text-muted-foreground leading-relaxed max-w-2xl">
            Every entry below maps to a commit or a pull request in the public repository. Entries include the things
            we removed, not only the things we added. Engine scoring changes are tracked separately in the{' '}
            <Link to="/methodology#changelog" className="underline" style={{ color: '#a5b4fc' }}>
              engine changelog
            </Link>
            .
          </p>
        </div>

        <div className="space-y-3">
          {ENTRIES.map((e) => (
            <article
              key={e.date + e.title}
              className="rounded-xl border p-5"
              style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.015)' }}
            >
              <div className="flex flex-wrap items-center gap-3 mb-2">
                <time className="text-[12px] font-mono" style={{ color: '#94a3b8' }}>{e.date}</time>
                <span
                  className="text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded"
                  style={{ background: TAG_STYLE[e.tag].bg, color: TAG_STYLE[e.tag].color }}
                >
                  {e.tag}
                </span>
                <h2 className="text-sm font-semibold flex-1 min-w-[200px]">{e.title}</h2>
                {e.pr && (
                  <a
                    href={e.pr.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[11px] font-mono underline"
                    style={{ color: '#818cf8' }}
                  >
                    PR #{e.pr.number}
                  </a>
                )}
              </div>
              <p className="text-[13px] leading-relaxed" style={{ color: '#94a3b8' }}>{e.body}</p>
            </article>
          ))}
        </div>

        <div
          className="mt-8 rounded-xl border p-5 flex flex-wrap items-center gap-4"
          style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.02)' }}
        >
          <p className="text-sm flex-1 min-w-[220px]" style={{ color: '#cbd5e1' }}>
            See the engine's own scores, including the ones we have not fixed yet.
          </p>
          <Link
            to="/sample-audit"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold"
            style={{ background: '#6366f1', color: '#fff' }}
          >
            Read a real audit report <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}
