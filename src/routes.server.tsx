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
  { path: '/audit-results',       element: <AuditResultsPage />,      errorElement: <RouteError /> },
  { path: '/site-audit',          element: <SiteAuditPage />,         errorElement: <RouteError /> },
  { path: '/report/:token',       element: <ReportPage />,            errorElement: <RouteError /> },
  { path: '/pricing',             element: <PricingPage />,           errorElement: <RouteError /> },
  { path: '/examples',            element: <ExamplesPage />,          errorElement: <RouteError /> },
  { path: '/sample-audit',       element: <SampleAuditPage />,      errorElement: <RouteError /> },
  { path: '/changelog',           element: <ChangelogPage />,         errorElement: <RouteError /> },
  { path: '/about',               element: <AboutPage />,             errorElement: <RouteError /> },
  { path: '/contact',             element: <ContactPage />,           errorElement: <RouteError /> },
  { path: '/dashboard',           element: <DashboardPage />,         errorElement: <RouteError /> },
  { path: '/privacy',             element: <PrivacyPage />,               errorElement: <RouteError /> },
  { path: '/terms',               element: <TermsPage />,                 errorElement: <RouteError /> },
  { path: '/benchmark',           element: <BenchmarkPage />,             errorElement: <RouteError /> },
  { path: '/checkout/success',    element: <CheckoutSuccessPage />,   errorElement: <RouteError /> },
  { path: '/checkout/cancel',     element: <CheckoutCancelPage />,    errorElement: <RouteError /> },
  { 
    path: '/transparency',        
    element: <TransparencyPage />,      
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
  { path: '/methodology',         element: <MethodologyPage />,       errorElement: <RouteError /> },
  { path: '/reliability',         element: <ReliabilityPage />,       errorElement: <RouteError /> },
  { path: '/audit-compare',       element: <AuditComparePage />,      errorElement: <RouteError /> },
  { path: '/credentials',         element: <CredentialsPage />,       errorElement: <RouteError /> },
  { path: '/my-orders',           element: <MyOrdersPage />,          errorElement: <RouteError /> },
  { path: '/profile',             element: <ProfilePage />,           errorElement: <RouteError /> },
  { path: '/admin',               element: <AdminIndexPage />,        errorElement: <RouteError /> },
  { path: '/admin/orders',        element: <AdminOrdersPage />,       errorElement: <RouteError /> },
  { path: '/admin/users',         element: <AdminUsersPage />,        errorElement: <RouteError /> },
  { path: '/admin/audit-log',     element: <AdminAuditLogPage />,     errorElement: <RouteError /> },
  { path: '/admin/database',      element: <AdminDatabasePage />,     errorElement: <RouteError /> },
  { path: '/admin/subscribers',   element: <AdminSubscribersPage />,  errorElement: <RouteError /> },
  { path: '/cart',                element: <CartPage />,              errorElement: <RouteError /> },
  { path: '/login',               element: <AuthPage mode="login" />,  errorElement: <RouteError /> },
  { path: '/signup', element: <AuthPage mode="signup" />, errorElement: <RouteError /> },
  { path: '/forgot-password', element: <ForgotPasswordPage />, errorElement: <RouteError /> },
  { path: '/reset-password', element: <ResetPasswordPage />, errorElement: <RouteError /> },
  { path: '/products',            element: <ProductsPage />,          errorElement: <RouteError /> },
  { path: '/guarantee',           element: <GuaranteePage />,         errorElement: <RouteError /> },
  { 
    path: '/self-audit',          
    element: <SelfAuditPage />,         
    errorElement: <RouteError />,
    loader: async () => {
      try {
        const fs = await import('fs');
        const raw = fs.readFileSync('/shared-storage/public/assets/self-audit-full.json', 'utf-8');
        return JSON.parse(raw);
      } catch {
        return null; // Handle null gracefully in the component
      }
    }
  },
  { path: '/dns-check',           element: <DnsCheckPage />,          errorElement: <RouteError /> },
  { path: '/ssl-check',           element: <SslCheckPage />,          errorElement: <RouteError /> },
  { path: '/blog',           element: <BlogIndexPage />,         errorElement: <RouteError /> },
  { path: '/blog/:slug',     element: <BlogPostPage />,          errorElement: <RouteError /> },
  { path: '*',                    element: <NotFoundPage />,          errorElement: <RouteError /> },
];
