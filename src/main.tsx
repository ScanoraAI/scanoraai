import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { HelmetProvider } from 'react-helmet-async';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import App from './App';
import { SSRHostProvider } from './lib/ssr-host-context';
import '@fontsource-variable/inter';
import './styles/fonts.css';
import './styles/globals.css';
import './styles/bold.css';
import './styles/pages.css';

if (import.meta.env.MODE === 'development') {
  const meta = document.createElement('meta');
  meta.name = 'robots';
  meta.content = 'noindex, nofollow';
  document.head.appendChild(meta);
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

const rootElement = document.getElementById('app');
if (!rootElement) throw new Error('Root element not found');

// Pass the live hostname to the SSR-host context so hydration matches what
// the server rendered. The server provides `req.hostname`; here we use the
// browser's `window.location.hostname` — they should agree on every request.
const clientHost = typeof window !== 'undefined' ? window.location.hostname : null;

const tree = (
  <StrictMode>
    <SSRHostProvider host={clientHost}>
      <HelmetProvider>
        <QueryClientProvider client={queryClient}>
          <MotionConfig reducedMotion="user">
            <App />
          </MotionConfig>
        </QueryClientProvider>
      </HelmetProvider>
    </SSRHostProvider>
  </StrictMode>
);

// Clear stale Google Translate cookie before hydration so GT doesn't mutate
// the DOM mid-hydration and cause insertBefore crashes.
function clearGoogTransCookie() {
  try {
    if (!document.cookie.includes('googtrans')) return;
    const host = window.location.hostname;
    const exp = 'expires=Thu, 01 Jan 1970 00:00:00 GMT';
    ['', host, `.${host}`].forEach(d => {
      const dp = d ? `; domain=${d}` : '';
      document.cookie = `googtrans=; path=/${dp}; ${exp}`;
      document.cookie = `googtrans=; path=/${dp}; ${exp}; SameSite=None; Secure`;
    });
  } catch { /* ignore */ }
}
clearGoogTransCookie();

// SSR markup is detected via a child element inside the #app root. hydrateRoot
// reattaches to the server-rendered tree; createRoot mounts fresh for dev/
// pre-SSR fallback.
if (rootElement.firstElementChild) {
  hydrateRoot(rootElement, tree, {
    onRecoverableError(error) {
      // Suppress Google Translate DOM mutation errors — they are recoverable
      // and clearing the cookie above prevents them on next load.
      const msg = error instanceof Error ? error.message : String(error);
      if (msg.includes('insertBefore') || msg.includes('removeChild')) return;
      console.error('[hydrateRoot]', error);
    },
  });
} else {
  createRoot(rootElement).render(tree);
}
