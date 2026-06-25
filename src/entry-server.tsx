import { StrictMode, Suspense } from 'react';
import { renderToString } from 'react-dom/server';
import { HelmetProvider } from '@dr.pogodin/react-helmet';
import type { HelmetServerState } from '@dr.pogodin/react-helmet';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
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
  const helmetContext: { helmet?: HelmetServerState } = {};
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
        <HelmetProvider context={helmetContext}>
          <QueryClientProvider client={queryClient}>
            <CartProvider>
              <StaticRouterProvider router={router} context={context} />
            </CartProvider>
          </QueryClientProvider>
        </HelmetProvider>
      </SSRHostProvider>
    </StrictMode>
  );

  // In React 19, renderToString on a fragment hoists <title> and <meta> tags to the 
  // beginning of the resulting HTML string. We must strip them from the app HTML 
  // because @dr.pogodin/react-helmet already captures them perfectly for <!--app-head-->.
  const cleanedHtml = html.replace(
    /^(?:<title[^>]*>.*?<\/title>|<meta[^>]*>|<link[^>]*>|<script[^>]*>.*?<\/script>|<style[^>]*>.*?<\/style>)+/i,
    ''
  );

  const h = helmetContext.helmet;
  const head = h
    ? [
        h.title?.toString() ?? '',
        h.meta?.toString() ?? '',
        h.link?.toString() ?? '',
        h.script?.toString() ?? '',
      ]
        .filter(Boolean)
        .join('\n')
    : '';

  return { html: cleanedHtml, head, status: context.statusCode ?? 200 };
}
