/**
 * SSR-only route definitions — uses EAGER imports so that renderToString
 * (which is synchronous) actually mounts each page component and fires its
 * <Helmet> block. React.lazy + Suspense renders the fallback during
 * renderToString, so the Helmet never runs and every lazy page gets the
 * RootLayout default title instead of its own.
 *
 * The client continues to use src/routes.tsx (lazy imports) for code-splitting.
 * Both files must stay in sync: same paths, same errorElements.
 */

import { Suspense } from 'react';
import type { RouteObject } from 'react-router-dom';
import { useRouteError, isRouteErrorResponse } from 'react-router-dom';

// ── Eager imports (SSR only) ──────────────────────────────────────────────────
import HomePage            from './pages/index';
import AuditResultsPage    from './pages/audit-results';
import SiteAuditPage       from './pages/site-audit';
import PricingPage         from './pages/pricing';
import ExamplesPage        from './pages/examples';
import SampleAuditPage    from './pages/sample-audit';
import ChangelogPage       from './pages/changelog';
import AboutPage           from './pages/about';
import ContactPage         from './pages/contact';
import DashboardPage       from './pages/dashboard';
import PrivacyPage         from './pages/privacy';
import TermsPage           from './pages/terms';
import BenchmarkPage       from './pages/benchmark';
import ReportPage          from './pages/report';
import CheckoutSuccessPage from './pages/checkout/success';
import CheckoutCancelPage  from './pages/checkout/cancel';
import TransparencyPage    from './pages/transparency';
import MethodologyPage     from './pages/methodology';
import ReliabilityPage     from './pages/reliability';
import AuditComparePage    from './pages/audit-compare';
import CredentialsPage     from './pages/credentials';
import MyOrdersPage        from './pages/my-orders';
import ProfilePage         from './pages/profile';
import AdminIndexPage      from './pages/admin/index';
import BlogIndexPage       from './pages/blog/index';
import BlogPostPage        from './pages/blog/post';
import DnsCheckPage        from './pages/dns-check';
import SslCheckPage        from './pages/ssl-check';

import AdminOrdersPage     from './pages/admin/orders';
import AdminUsersPage      from './pages/admin/users';
import AdminAuditLogPage   from './pages/admin/audit-log';
import AdminDatabasePage   from './pages/admin/database';
import AdminSubscribersPage from './pages/admin/subscribers';
import CartPage            from './pages/cart';
import AuthPage from './pages/auth/AuthPage';
import ForgotPasswordPage from './pages/auth/ForgotPasswordPage';
import ResetPasswordPage from './pages/auth/ResetPasswordPage';
import ProductsPage        from './pages/Products';
import GuaranteePage       from './pages/guarantee';
import SelfAuditPage       from './pages/self-audit';
import { parsePublishedSelfAudit } from '@/lib/self-audit-provenance';
import { SELF_AUDIT_ROUTE_ID } from '@/lib/self-audit-hydration';
import NotFoundPage        from './pages/_404';

/** Per-route error boundary — keeps header/footer intact on page-level errors */
function RouteError() {
  const error = useRouteError();
  const is404 = isRouteErrorResponse(error) && error.status === 404;
  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
    ? error.message
    : 'An unexpected error occurred.';

  return (
    <div style={{
      minHeight: '60vh', display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', gap: '16px',
      padding: '40px 24px', textAlign: 'center',
      fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      color: '#e5e7eb',
    }}>
      <div style={{ fontSize: '40px' }}>{is404 ? '🔍' : '⚠️'}</div>
      <h1 style={{ fontSize: '20px', fontWeight: 700, margin: 0 }}>
        {is404 ? 'Page not found' : 'Something went wrong'}
      </h1>
      <p style={{ fontSize: '14px', color: '#9ca3af', maxWidth: '360px', margin: 0 }}>
        {is404 ? "The page you're looking for doesn't exist." : message}
      </p>
      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', justifyContent: 'center' }}>
        <button
          onClick={() => window.history.back()}
          style={{ padding: '8px 20px', borderRadius: '8px', border: '1px solid #374151', background: 'transparent', color: '#e5e7eb', fontSize: '13px', cursor: 'pointer' }}
        >
          Go back
        </button>
        <button
          onClick={() => window.location.href = '/'}
          style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', background: '#6366f1', color: '#fff', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}
        >
          Homepage
        </button>
      </div>
    </div>
  );
}

export const routes: RouteObject[] = [
  { path: '/',                    element: <HomePage />,              errorElement: <RouteError /> },
  { path: '/audit-results',       element: <Suspense fallback={null}><AuditResultsPage /></Suspense>,      errorElement: <RouteError /> },
  { path: '/site-audit',          element: <Suspense fallback={null}><SiteAuditPage /></Suspense>,         errorElement: <RouteError /> },
  { path: '/report/:token',       element: <Suspense fallback={null}><ReportPage /></Suspense>,            errorElement: <RouteError /> },
  { path: '/pricing',             element: <Suspense fallback={null}><PricingPage /></Suspense>,           errorElement: <RouteError /> },
  { path: '/examples',            element: <Suspense fallback={null}><ExamplesPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '/sample-audit',       element: <Suspense fallback={null}><SampleAuditPage /></Suspense>,      errorElement: <RouteError /> },
  { path: '/changelog',           element: <Suspense fallback={null}><ChangelogPage /></Suspense>,         errorElement: <RouteError /> },
  { path: '/about',               element: <Suspense fallback={null}><AboutPage /></Suspense>,             errorElement: <RouteError /> },
  { path: '/contact',             element: <Suspense fallback={null}><ContactPage /></Suspense>,           errorElement: <RouteError /> },
  { path: '/dashboard',           element: <Suspense fallback={null}><DashboardPage /></Suspense>,         errorElement: <RouteError /> },
  { path: '/privacy',             element: <Suspense fallback={null}><PrivacyPage /></Suspense>,               errorElement: <RouteError /> },
  { path: '/terms',               element: <Suspense fallback={null}><TermsPage /></Suspense>,                 errorElement: <RouteError /> },
  { path: '/benchmark',           element: <Suspense fallback={null}><BenchmarkPage /></Suspense>,             errorElement: <RouteError /> },
  { path: '/checkout/success',    element: <Suspense fallback={null}><CheckoutSuccessPage /></Suspense>,   errorElement: <RouteError /> },
  { path: '/checkout/cancel',     element: <Suspense fallback={null}><CheckoutCancelPage /></Suspense>,    errorElement: <RouteError /> },
  { 
    path: '/transparency',        
    element: <Suspense fallback={null}><TransparencyPage /></Suspense>,
    errorElement: <RouteError />,
    loader: async () => {
      try {
        const fs = await import('fs');
        const raw = fs.readFileSync('/shared-storage/public/assets/self-audit.json', 'utf-8');
        return JSON.parse(raw);
      } catch {
        return {
          pending: true,
          scannedAt: new Date().toISOString(),
          engineVersion: '11.0',
          gitSha: 'pending',
          scores: { overall: 0, performance: 0, seo: 0, ux: 0, design: 0 },
          unfixedIssues: [{ title: 'Self-audit not yet run', reason: 'Pending', severity: 'Low' }],
          metadata: { runCount: 0, scoreRange: 'pending' },
          history: []
        };
      }
    }
  },
  { path: '/methodology',         element: <Suspense fallback={null}><MethodologyPage /></Suspense>,       errorElement: <RouteError /> },
  { path: '/reliability',         element: <Suspense fallback={null}><ReliabilityPage /></Suspense>,       errorElement: <RouteError /> },
  { path: '/audit-compare',       element: <Suspense fallback={null}><AuditComparePage /></Suspense>,      errorElement: <RouteError /> },
  { path: '/credentials',         element: <Suspense fallback={null}><CredentialsPage /></Suspense>,       errorElement: <RouteError /> },
  { path: '/my-orders',           element: <Suspense fallback={null}><MyOrdersPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '/profile',             element: <Suspense fallback={null}><ProfilePage /></Suspense>,           errorElement: <RouteError /> },
  { path: '/admin',               element: <Suspense fallback={null}><AdminIndexPage /></Suspense>,        errorElement: <RouteError /> },
  { path: '/admin/orders',        element: <Suspense fallback={null}><AdminOrdersPage /></Suspense>,       errorElement: <RouteError /> },
  { path: '/admin/users',         element: <Suspense fallback={null}><AdminUsersPage /></Suspense>,        errorElement: <RouteError /> },
  { path: '/admin/audit-log',     element: <Suspense fallback={null}><AdminAuditLogPage /></Suspense>,     errorElement: <RouteError /> },
  { path: '/admin/database',      element: <Suspense fallback={null}><AdminDatabasePage /></Suspense>,     errorElement: <RouteError /> },
  { path: '/admin/subscribers',   element: <Suspense fallback={null}><AdminSubscribersPage /></Suspense>,  errorElement: <RouteError /> },
  { path: '/cart',                element: <Suspense fallback={null}><CartPage /></Suspense>,              errorElement: <RouteError /> },
  { path: '/login',               element: <Suspense fallback={null}><AuthPage mode="login" /></Suspense>,  errorElement: <RouteError /> },
  { path: '/signup', element: <Suspense fallback={null}><AuthPage mode="signup" /></Suspense>, errorElement: <RouteError /> },
  { path: '/forgot-password', element: <Suspense fallback={null}><ForgotPasswordPage /></Suspense>, errorElement: <RouteError /> },
  { path: '/reset-password', element: <Suspense fallback={null}><ResetPasswordPage /></Suspense>, errorElement: <RouteError /> },
  { path: '/products',            element: <Suspense fallback={null}><ProductsPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '/guarantee',           element: <Suspense fallback={null}><GuaranteePage /></Suspense>,         errorElement: <RouteError /> },
  { 
    path: '/self-audit',
    id: SELF_AUDIT_ROUTE_ID,
    element: <Suspense fallback={null}><SelfAuditPage /></Suspense>,
    errorElement: <RouteError />,
    loader: async () => {
      try {
        const fs = await import('fs');
        const raw = fs.readFileSync('/shared-storage/public/assets/self-audit-full.json', 'utf-8');
        return parsePublishedSelfAudit(JSON.parse(raw));
      } catch {
        return null; // Handle null gracefully in the component
      }
    }
  },
  { path: '/dns-check',           element: <Suspense fallback={null}><DnsCheckPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '/ssl-check',           element: <Suspense fallback={null}><SslCheckPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '/blog',           element: <Suspense fallback={null}><BlogIndexPage /></Suspense>,         errorElement: <RouteError /> },
  { path: '/blog/:slug',     element: <Suspense fallback={null}><BlogPostPage /></Suspense>,          errorElement: <RouteError /> },
  { path: '*',                    element: <Suspense fallback={null}><NotFoundPage /></Suspense>,          errorElement: <RouteError />, handle: { notFound: true } },
];
