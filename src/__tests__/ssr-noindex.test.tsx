/**
 * SSR integration test — proves that a request to a preview/staging hostname
 * produces `<meta name="robots" content="noindex,nofollow">` IN the SSR HTML
 * head, BEFORE any JavaScript runs. This is the test that catches the
 * regression where the noindex was set in useEffect (post-hydration) and
 * therefore missing from the SSR snapshot Googlebot sees first.
 *
 * We exercise RootLayout via createMemoryRouter so it's wrapped in a real
 * data router (ScrollRestoration requires one). The router renders synchronously
 * for the initial location, so renderToString sees the full tree and Helmet
 * collects every meta tag mounted during that render.
 */
import { describe, it, expect } from 'vitest';
import { renderToString } from 'react-dom/server';
import { HelmetProvider, type HelmetServerState } from '@dr.pogodin/react-helmet';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { StrictMode, type ReactNode } from 'react';
import RootLayout from '@/layouts/RootLayout';
import { SSRHostProvider } from '@/lib/ssr-host-context';

function ssrHead(host: string | null, child: ReactNode = <div>placeholder</div>): string {
  const helmetContext: { helmet?: HelmetServerState } = {};
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <RootLayout>
            <>{child}</>
          </RootLayout>
        ),
      },
    ],
    { initialEntries: ['/'] },
  );
  renderToString(
    <StrictMode>
      <SSRHostProvider host={host}>
        <HelmetProvider context={helmetContext}>
          <RouterProvider router={router} />
        </HelmetProvider>
      </SSRHostProvider>
    </StrictMode>,
  );
  const h = helmetContext.helmet;
  return h ? (h.meta?.toString() ?? '') : '';
}

describe('SSR noindex injection', () => {
  it('emits noindex meta when host is the test subdomain', () => {
    const head = ssrHead('test.scanoraai.com');
    expect(head.toLowerCase()).toContain('noindex,nofollow');
  });

  it('emits noindex meta when host is a builder preview', () => {
    const head = ssrHead('bi84h5c0w5.preview.c37.airoapp.ai');
    expect(head.toLowerCase()).toContain('noindex,nofollow');
  });

  it('does NOT emit noindex on the apex production host', () => {
    const head = ssrHead('scanoraai.com');
    expect(head.toLowerCase()).not.toContain('noindex,nofollow');
  });

  it('does NOT emit noindex on www.scanoraai.com', () => {
    const head = ssrHead('www.scanoraai.com');
    expect(head.toLowerCase()).not.toContain('noindex,nofollow');
  });

  it('fails safe — emits noindex when host is null', () => {
    const head = ssrHead(null);
    expect(head.toLowerCase()).toContain('noindex,nofollow');
  });

  // ── V-3 regression guard ────────────────────────────────────────────────
  // Pre-fix bug: pages emitted their own `<meta name="robots" content=
  // "index, follow, ...">` inside a per-page <Helmet>. Helmet treats
  // duplicate `name="robots"` tags as last-mounted-wins AT THE TAG LEVEL —
  // the page's robots tag REPLACES (not merges with) RootLayout's, so the
  // staging noindex was dropped entirely and Googlebot saw `index, follow`
  // for test.scanoraai.com.
  //
  // The fix: public pages do NOT emit `<meta name="robots">` at all.
  // RootLayout is the single source of truth (host-aware: noindex on
  // staging, index,follow on prod). To prevent the regression we scan the
  // pages directory for any literal `name="robots" content="index` in a
  // <Helmet> block — if a future page adds one, the test fails with a
  // clear message pointing at the offending file.
  it('no public page hardcodes a robots="index,..." directive', async () => {
    const { readdirSync, readFileSync, statSync } = await import('node:fs');
    const { join } = await import('node:path');
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of readdirSync(dir)) {
        const p = join(dir, entry);
        const st = statSync(p);
        if (st.isDirectory()) { walk(p); continue; }
        if (!/\.tsx?$/.test(entry)) continue;
        const src = readFileSync(p, 'utf8');
        // Match `name="robots" content="index` — the pattern that would
        // override RootLayout's noindex on staging hosts. `noindex` lines
        // on admin pages are intentional and stay.
        if (/name=["']robots["']\s+content=["']index/.test(src)) {
          offenders.push(p);
        }
      }
    };
    walk('src/pages');
    expect(offenders, `pages with hardcoded robots="index,...": ${offenders.join(', ')}`).toEqual([]);
  });

  it('production prod host emits the rich index,follow directive from RootLayout', () => {
    const head = ssrHead('scanoraai.com');
    expect(head).toMatch(/content="index,\s*follow,\s*max-snippet/i);
  });
});
