import { StrictMode, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import type { HelmetServerState } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { CartProvider } from './contexts/cart-context';
import {
  Outlet,
  StaticRouterProvider,
  createStaticHandler,
  createStaticRouter,
  type RouteObject,
} from 'react-router-dom';

import RootLayout from './layouts/RootLayout';
import Spinner from './components/Spinner';
// Use eager-import routes for SSR so renderToString (synchronous) actually
// mounts each page component and fires its <Helmet> block. The lazy routes
// in routes.tsx are for the client bundle only (code-splitting).
import { routes } from './routes.server';
import { SSRHostProvider } from './lib/ssr-host-context';
import { SSRDataProvider, serializeSSRSelfAudit, type SSRData } from './lib/ssr-data-context';
import { resolveSelfAuditFromDisk } from './server/lib/self-audit-data';
import { SELF_AUDIT_ROUTE_ID, serializeSelfAuditHydration } from './lib/self-audit-hydration';
import type { PublishedSelfAudit } from './lib/self-audit-provenance';

export interface RenderResult {
  html: string;
  head: string;
  status: number;
  redirect?: string;
}

const SpinnerFallback = () => (
  <div className="flex justify-center py-8 h-screen items-center">
    <Spinner />
  </div>
);

// Mirrors the layout wrapping in App.tsx so client and server render the same
// tree. Kept separate from the client `router` in App.tsx because
// createBrowserRouter touches `window` at module load and must never be
// evaluated in the SSR bundle.
const routeTree: RouteObject[] = [
  {
    element: (
      <Suspense fallback={<SpinnerFallback />}>
        <RootLayout>
          <Outlet />
        </RootLayout>
      </Suspense>
    ),
    children: routes,
  },
];

const handler = createStaticHandler(routeTree);

/**
 * Removes <link rel="canonical"> and <link rel="alternate"> tags from a head
 * block. Used on 404 responses: an unknown path echoes whatever the request
 * carried, so a report token in a canonical or an hreflang is a public
 * statement of a private URL. This is the second, independent guard - the first
 * is the head policy in RootLayout, and this one holds even for a page whose
 * own <Helmet> adds a link back.
 */
function stripCanonicalAndAlternates(head: string): string {
  return head
    .split('\n')
    .filter((line) => {
      if (!/<link\b/i.test(line)) return true;
      return !/\brel=["'](?:canonical|alternate)["']/i.test(line);
    })
    .join('\n');
}

export async function render(url: string, host: string | null = null): Promise<RenderResult> {
  // createStaticHandler works off a WHATWG Request. We only need the pathname +
  // search; scheme/host don't affect routing. Using a stable sentinel host
  // avoids env-dependent URL parsing.
  const context = await handler.query(new Request(`http://ssr${url}`));

  // A loader/action that throws a Response (or calls redirect()) surfaces here
  // as a Response instead of a StaticHandlerContext. Forward the redirect.
  if (context instanceof Response) {
    const location = context.headers.get('Location') ?? undefined;
    const result: RenderResult = { html: '', head: '', status: context.status };
    if (location !== undefined) result.redirect = location;
    return result;
  }

  const router = createStaticRouter(routeTree, context);
  const helmetContext: { helmet?: any } = {};

  // ─── Server-seeded page data ──────────────────────────────────────────────
  // /transparency renders its self-audit scores from a useEffect fetch, so a
  // direct or JS-disabled load would otherwise show an infinite "Loading…"
  // spinner. Read the last-good self-audit JSON here (server-only fs) and seed
  // it through SSRDataProvider so the SSR HTML shows real scores — or an
  // honest pending / last-run-failed state, never invented numbers. The same
  // payload is serialized into the head below so the client hydrates against
  // identical data. Only read for routes that consume it, to avoid a needless
  // fs hit on every other page.
  const pathname = url.split('?')[0];
  const ssrData: SSRData = {};
  if (pathname === '/transparency' || pathname.startsWith('/transparency/')) {
    try {
      ssrData.selfAudit = resolveSelfAuditFromDisk();
    } catch {
      // resolveSelfAuditFromDisk already fails safe, but never let a data
      // read break the whole render.
      ssrData.selfAudit = null;
    }
  }

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 5,
        gcTime: 1000 * 60 * 10,
        retry: 1,
        refetchOnWindowFocus: false,
      },
      mutations: { retry: 0 },
    },
  });

  const html = renderToString(
    <StrictMode>
      <SSRHostProvider host={host}>
        <SSRDataProvider value={ssrData}>
          <HelmetProvider context={helmetContext}>
            <QueryClientProvider client={queryClient}>
              <MotionConfig reducedMotion="user">
                <CartProvider>
                  <StaticRouterProvider router={router} context={context} hydrate={false} />
                </CartProvider>
              </MotionConfig>
            </QueryClientProvider>
          </HelmetProvider>
        </SSRDataProvider>
      </SSRHostProvider>
    </StrictMode>
  );

  // In React 19, renderToString hoists <title>, <meta>, <link>, and <script>
  // tags to the beginning of the resulting HTML string. Capture them so we can
  // place them into <!--app-head--> (react-helmet-async v3 uses React 19
  // native hoisting and does not populate helmetContext.helmet).
  const hoistedHeadRegex = /^(?:<title[^>]*>[\s\S]*?<\/title>|<meta[^>]*>|<link[^>]*>|<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>)+/i;
  const hoistedMatch = html.match(hoistedHeadRegex);
  const rawHoistedHead = hoistedMatch ? hoistedMatch[0] : '';
  const cleanedHtml = rawHoistedHead ? html.slice(rawHoistedHead.length) : html;

  // React 19 native hoisting emits both RootLayout defaults and per-page <Helmet>
  // overrides in mount order. Keep the last occurrence for singleton head tags
  // so per-page <title>, description, canonical, og:*, and twitter:* win.
  const dedupeHoistedHead = (raw: string): string => {
    if (!raw) return '';
    const tagRegex = /<title[^>]*>[\s\S]*?<\/title>|<meta[^>]*>|<link[^>]*>|<script[^>]*>[\s\S]*?<\/script>|<style[^>]*>[\s\S]*?<\/style>/gi;
    const tags = raw.match(tagRegex) ?? [];
    const lastIndexByKey = new Map<string, number>();
    const keys: (string | null)[] = tags.map((tag, idx) => {
      let key: string | null = null;
      if (/^<title\b/i.test(tag)) {
        key = 'title';
      } else if (/^<meta\b/i.test(tag)) {
        const nameMatch = tag.match(/\bname=["']([^"']+)["']/i);
        const propMatch = tag.match(/\bproperty=["']([^"']+)["']/i);
        if (nameMatch?.[1]) key = `meta-name:${nameMatch[1].toLowerCase()}`;
        else if (propMatch?.[1]) key = `meta-prop:${propMatch[1].toLowerCase()}`;
      } else if (/^<link\b/i.test(tag) && /\brel=["']canonical["']/i.test(tag)) {
        key = 'link-canonical';
      }
      if (key) lastIndexByKey.set(key, idx);
      return key;
    });
    return tags.filter((_, idx) => {
      const k = keys[idx];
      return !k || lastIndexByKey.get(k) === idx;
    }).join('\n');
  };
  const hoistedHead = dedupeHoistedHead(rawHoistedHead);

  const h = helmetContext.helmet;
  const helmetHead = h
    ? [
        h.title?.toString() ?? '',
        h.meta?.toString() ?? '',
        h.link?.toString() ?? '',
        h.script?.toString() ?? '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';
  const head = helmetHead || hoistedHead;

  // Bridge any server-seeded data into the client's first render so hydration
  // matches the SSR output. Serializer escapes `<` to prevent script breakout.
  const ssrDataScript = serializeSSRSelfAudit(ssrData.selfAudit);
  // Only the public normalized /self-audit route has a loader requiring this
  // hydration seed. In particular, never serialize the raw engine payload.
  const hasSelfAuditLoader = context.matches.some(match => match.route.id === SELF_AUDIT_ROUTE_ID);
  const selfAuditRouteScript = hasSelfAuditLoader
    ? serializeSelfAuditHydration((context.loaderData[SELF_AUDIT_ROUTE_ID] ?? null) as PublishedSelfAudit | null)
    : '';
  const headWithData = [head, ssrDataScript, selfAuditRouteScript].filter(Boolean).join('\n');

  const isNotFound = context.matches.some((m) => m.route.path === '*');
  const finalHead = isNotFound ? stripCanonicalAndAlternates(headWithData) : headWithData;
  return { html: cleanedHtml, head: finalHead, status: isNotFound ? 404 : (context.statusCode ?? 200) };
}
