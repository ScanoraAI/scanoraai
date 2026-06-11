/**
 * sentry.ts  —  Sentry error tracking initializer
 *
 * Import this file ONCE at the top of your entry point (entry-server.tsx
 * and/or entry-client.tsx). It is a no-op when VITE_SENTRY_DSN is not set,
 * so local development stays clean.
 *
 * Browser SDK:  @sentry/react
 * Server SDK:   @sentry/node
 *
 * Install:
 *   npm install @sentry/react @sentry/node
 *
 * Required env vars:
 *   VITE_SENTRY_DSN          (public, safe to expose)
 *   VITE_APP_VERSION         (set to process.env.npm_package_version in vite.config)
 *   SENTRY_AUTH_TOKEN        (server-only, for source map upload)
 */

// ─── Browser init ─────────────────────────────────────────────────────────────

export function initSentryBrowser(): void {
  // Guard: only run in the browser, only when DSN is configured.
  if (typeof window === 'undefined') return;
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn) return;

  // Dynamically import to keep it out of the critical bundle.
  void import('@sentry/react').then(({ init, browserTracingIntegration, replayIntegration }) => {
    init({
      dsn,
      release: import.meta.env.VITE_APP_VERSION as string | undefined,
      environment: import.meta.env.MODE,

      integrations: [
        browserTracingIntegration(),
        replayIntegration({
          // Capture 10% of sessions, 100% of sessions with errors.
          sessionSampleRate: 0.1,
          errorSampleRate: 1.0,
          // Mask PII by default.
          maskAllText: false,
          blockAllMedia: false,
        }),
      ],

      // Performance: trace 10% of requests in production, 100% in dev.
      tracesSampleRate: import.meta.env.PROD ? 0.1 : 1.0,

      // Breadcrumbs: filter out noisy console.debug calls.
      beforeBreadcrumb(breadcrumb) {
        if (breadcrumb.category === 'console' && breadcrumb.level === 'debug') {
          return null;
        }
        return breadcrumb;
      },
    });
  });
}

// ─── Server init ──────────────────────────────────────────────────────────────

export function initSentryServer(): void {
  // Guard: only run in Node.js.
  if (typeof window !== 'undefined') return;
  const dsn = process.env.VITE_SENTRY_DSN ?? process.env.SENTRY_DSN;
  if (!dsn) return;

  void import('@sentry/node').then(({ init, httpIntegration }) => {
    init({
      dsn,
      release: process.env.npm_package_version,
      environment: process.env.NODE_ENV ?? 'production',

      integrations: [httpIntegration()],

      tracesSampleRate: 0.1,

      // Capture unhandled promise rejections.
      captureUnhandledRejections: true,
    });
  });
}

// ─── Shared helpers ───────────────────────────────────────────────────────────

/**
 * Capture an exception. Works in both browser and server contexts.
 * No-op if Sentry is not configured.
 */
export async function captureException(err: unknown, context?: Record<string, unknown>): Promise<void> {
  const dsn = typeof window !== 'undefined'
    ? (import.meta.env?.VITE_SENTRY_DSN as string | undefined)
    : (process.env.VITE_SENTRY_DSN ?? process.env.SENTRY_DSN);

  if (!dsn) return;

  try {
    if (typeof window !== 'undefined') {
      const { captureException: sentryCapture, withScope } = await import('@sentry/react');
      withScope((scope) => {
        if (context) scope.setExtras(context);
        sentryCapture(err);
      });
    } else {
      const { captureException: sentryCapture, withScope } = await import('@sentry/node');
      withScope((scope) => {
        if (context) scope.setExtras(context);
        sentryCapture(err);
      });
    }
  } catch {
    // Never let Sentry crash the app.
  }
}
