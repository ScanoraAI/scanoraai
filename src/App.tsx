import { lazy, Suspense, useState, useEffect } from 'react';
import {
  Outlet,
  RouterProvider,
  createBrowserRouter,
  type RouteObject,
} from 'react-router-dom';

import AiroErrorBoundary from '../dev-tools/src/AiroErrorBoundary';
import AppErrorBoundary from '@/components/AppErrorBoundary';
import CookieBannerErrorBoundary from '@/components/CookieBannerErrorBoundary';
import RootLayout from './layouts/RootLayout';
import Spinner from './components/Spinner';
import { routes } from './routes';
import { CartProvider } from './contexts/cart-context';
import { Toaster } from '@/components/ui/sonner';

const CookieBanner = lazy(() =>
  import('@/components/CookieBanner').catch((error) => {
    console.warn('Failed to load CookieBanner:', error);
    return { default: () => null };
  })
);

const SpinnerFallback = () => (
  <div className="flex justify-center py-8 h-screen items-center">
    <Spinner />
  </div>
);

// Wrap the agent-editable flat `routes` array in a layout route so ScrollRestoration
// + shared chrome live once above every page. Keeping the wrap here (instead of
// in routes.tsx) preserves the agent's simple flat-route contract.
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

const router = createBrowserRouter(routeTree);

/**
 * Mounts only after the browser is idle (requestIdleCallback) AND the page has
 * loaded, so the cookie banner never competes with LCP content for paint time.
 */
function DeferredCookieBanner() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Use requestIdleCallback when available; fall back to a 2 s timeout.
    // Either way we wait until after the first meaningful paint.
    let idleHandle: number | undefined;
    let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

    if ('requestIdleCallback' in window) {
      idleHandle = requestIdleCallback(() => setReady(true), { timeout: 3000 });
    } else {
      timeoutHandle = setTimeout(() => setReady(true), 2000);
    }

    return () => {
      if (idleHandle !== undefined) cancelIdleCallback(idleHandle);
      if (timeoutHandle !== undefined) clearTimeout(timeoutHandle);
    };
  }, []);

  if (!ready) return null;

  return (
    <CookieBannerErrorBoundary>
      <Suspense fallback={null}>
        <CookieBanner />
      </Suspense>
    </CookieBannerErrorBoundary>
  );
}

export default function App() {
  const tree = <RouterProvider router={router} />;
  const withBoundary =
    import.meta.env.MODE === 'development' ? (
      <AiroErrorBoundary>{tree}</AiroErrorBoundary>
    ) : (
      <AppErrorBoundary>{tree}</AppErrorBoundary>
    );
  return (
    <CartProvider>
      {withBoundary}
      <DeferredCookieBanner />
      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'rgba(4,5,16,0.97)',
            border: '1px solid rgba(99,102,241,0.35)',
            color: '#e2e8f0',
            backdropFilter: 'blur(20px)',
            boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 20px rgba(99,102,241,0.2)',
          },
        }}
      />
    </CartProvider>
  );
}
