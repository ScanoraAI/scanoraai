import type { RouteObject} from 'react-router-dom';
import { useRouteError, isRouteErrorResponse } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import HomePage from './pages/index';
import { parsePublishedSelfAudit } from '@/lib/self-audit-provenance';
import { SELF_AUDIT_ROUTE_ID } from '@/lib/self-audit-hydration';
const AuditResultsPage = lazy(() => import('./pages/audit-results'));
const SiteAuditPage = lazy(() => import('./pages/site-audit'));
const PricingPage = lazy(() => import('./pages/pricing'));
const ReportPage = lazy(() => import('./pages/report'));
const DnsCheckPage = lazy(() => import('./pages/dns-check'));
const SslCheckPage = lazy(() => import('./pages/ssl-check'));

// Lazy-load secondary pages to reduce initial bundle execution
const ExamplesPage        = lazy(() => import('./pages/examples'));
const SampleAuditPage    = lazy(() => import('./pages/sample-audit'));
const ChangelogPage       = lazy(() => import('./pages/changelog'));
const AboutPage           = lazy(() => import('./pages/about'));
const ContactPage         = lazy(() => import('./pages/contact'));
const DashboardPage       = lazy(() => import('./pages/dashboard'));
const PrivacyPage         = lazy(() => import('./pages/privacy'));
const TermsPage           = lazy(() => import('./pages/terms'));
const BenchmarkPage       = lazy(() => import('./pages/benchmark'));
const CheckoutSuccessPage = lazy(() => import('./pages/checkout/success'));
const CheckoutCancelPage  = lazy(() => import('./pages/checkout/cancel'));

const TransparencyPage    = lazy(() => import('./pages/transparency'));
const MethodologyPage     = lazy(() => import('./pages/methodology'));
const ReliabilityPage     = lazy(() => import('./pages/reliability'));
const AuditComparePage    = lazy(() => import('./pages/audit-compare'));
const CredentialsPage     = lazy(() => import('./pages/credentials'));
const MyOrdersPage        = lazy(() => import('./pages/my-orders'));
const ProfilePage         = lazy(() => import('./pages/profile'));
const AdminIndexPage      = lazy(() => import('./pages/admin/index'));
const BlogIndexPage       = lazy(() => import('./pages/blog/index'));
const BlogPostPage        = lazy(() => import('./pages/blog/post'));
const AdminOrdersPage     = lazy(() => import('./pages/admin/orders'));
const AdminUsersPage      = lazy(() => import('./pages/admin/users'));
const AdminAuditLogPage   = lazy(() => import('./pages/admin/audit-log'));
const AdminDatabasePage   = lazy(() => import('./pages/admin/database'));
const AdminSubscribersPage = lazy(() => import('./pages/admin/subscribers'));
const CartPage            = lazy(() => import('./pages/cart'));
const AuthPage            = lazy(() => import('./pages/auth/AuthPage'));
const ForgotPasswordPage  = lazy(() => import('./pages/auth/ForgotPasswordPage'));
const ResetPasswordPage   = lazy(() => import('./pages/auth/ResetPasswordPage'));
const ProductsPage        = lazy(() => import('./pages/Products'));
const GuaranteePage       = lazy(() => import('./pages/guarantee'));
const SelfAuditPage       = lazy(() => import('./pages/self-audit'));
// dev-tools/PageNotFound was never committed to this repo (confirmed via
// `git log --all -- dev-tools` returning empty) — always use the real
// production 404 page so a fresh clone builds correctly in every mode.
const NotFoundPage = lazy(() => import('./pages/_404'));

// Minimal fallback — no layout shift, no spinner flash
function PageFallback() {
  return (
    <div
      style={{
        minHeight: '60vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#0d0f1a',
      }}
    />
  );
}

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<PageFallback />}>{element}</Suspense>;
}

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
        {is404 ? 'The page you\'re looking for doesn\'t exist.' : message}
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
  { path: '/',                    element: <HomePage />,                          errorElement: <RouteError /> },
  { path: '/audit-results',       element: withSuspense(<AuditResultsPage />),    errorElement: <RouteError /> },
  { path: '/site-audit',          element: withSuspense(<SiteAuditPage />),        errorElement: <RouteError /> },
  { path: '/report/:token',       element: withSuspense(<ReportPage />),          errorElement: <RouteError /> },
  { path: '/pricing',             element: withSuspense(<PricingPage />),         errorElement: <RouteError /> },
  { path: '/examples',            element: withSuspense(<ExamplesPage />),        errorElement: <RouteError /> },
  { path: '/sample-audit',       element: withSuspense(<SampleAuditPage />),    errorElement: <RouteError /> },
  { path: '/changelog',           element: withSuspense(<ChangelogPage />),       errorElement: <RouteError /> },
  { path: '/about',               element: withSuspense(<AboutPage />),           errorElement: <RouteError /> },
  { path: '/contact',             element: withSuspense(<ContactPage />),         errorElement: <RouteError /> },
  { path: '/dashboard',           element: withSuspense(<DashboardPage />),       errorElement: <RouteError /> },
  { path: '/privacy',             element: withSuspense(<PrivacyPage />),         errorElement: <RouteError /> },
  { path: '/terms',               element: withSuspense(<TermsPage />),           errorElement: <RouteError /> },
  { path: '/benchmark',           element: withSuspense(<BenchmarkPage />),       errorElement: <RouteError /> },
  { path: '/checkout/success',    element: withSuspense(<CheckoutSuccessPage />), errorElement: <RouteError /> },
  { path: '/checkout/cancel',     element: withSuspense(<CheckoutCancelPage />),  errorElement: <RouteError /> },
  { 
    path: '/transparency',        
    element: withSuspense(<TransparencyPage />),      
    errorElement: <RouteError />,
    loader: async () => {
      try {
        const res = await fetch('/api/transparency');
        if (!res.ok) return null;
        return res.json();
      } catch {
        return null;
      }
    }
  },
  { path: '/methodology',         element: withSuspense(<MethodologyPage />),     errorElement: <RouteError /> },
  { path: '/reliability',         element: withSuspense(<ReliabilityPage />),     errorElement: <RouteError /> },
  { path: '/audit-compare',       element: withSuspense(<AuditComparePage />),    errorElement: <RouteError /> },
  { path: '/credentials',         element: withSuspense(<CredentialsPage />),     errorElement: <RouteError /> },
  { path: '/my-orders',           element: withSuspense(<MyOrdersPage />),        errorElement: <RouteError /> },
  { path: '/profile',             element: withSuspense(<ProfilePage />),         errorElement: <RouteError /> },
  { path: '/admin',               element: withSuspense(<AdminIndexPage />),      errorElement: <RouteError /> },
  { path: '/admin/orders',        element: withSuspense(<AdminOrdersPage />),     errorElement: <RouteError /> },
  { path: '/admin/users',         element: withSuspense(<AdminUsersPage />),      errorElement: <RouteError /> },
  { path: '/admin/audit-log',     element: withSuspense(<AdminAuditLogPage />),      errorElement: <RouteError /> },
  { path: '/admin/database',      element: withSuspense(<AdminDatabasePage />),       errorElement: <RouteError /> },
  { path: '/admin/subscribers',   element: withSuspense(<AdminSubscribersPage />),    errorElement: <RouteError /> },
  { path: '/cart',                element: withSuspense(<CartPage />),            errorElement: <RouteError /> },
  { path: '/login',               element: withSuspense(<AuthPage mode="login" />),  errorElement: <RouteError /> },
  { path: '/signup',              element: withSuspense(<AuthPage mode="signup" />), errorElement: <RouteError /> },
  { path: '/forgot-password', element: withSuspense(<ForgotPasswordPage />), errorElement: <RouteError /> },
{ path: '/reset-password',  element: withSuspense(<ResetPasswordPage />),  errorElement: <RouteError /> },
  { path: '/products',            element: withSuspense(<ProductsPage />),        errorElement: <RouteError /> },
  { path: '/guarantee',           element: withSuspense(<GuaranteePage />),       errorElement: <RouteError /> },
  { path: '/self-audit',
    id: SELF_AUDIT_ROUTE_ID,
    element: withSuspense(<SelfAuditPage />),
    errorElement: <RouteError />,
    loader: async () => {
      try {
        const res = await fetch('/api/transparency/full');
        if (!res.ok) return null;
        return parsePublishedSelfAudit(await res.json());
      } catch {
        return null; // Keep the explicit unavailable state and historical archive visible.
      }
    }
  },
  { path: '/dns-check',           element: withSuspense(<DnsCheckPage />),                     errorElement: <RouteError /> },
  { path: '/ssl-check',           element: withSuspense(<SslCheckPage />),                     errorElement: <RouteError /> },
  { path: '/blog',          element: <Suspense fallback={null}><BlogIndexPage /></Suspense> },
    { path: '/blog/:slug',   element: <Suspense fallback={null}><BlogPostPage /></Suspense> },
    { path: '*',                    element: withSuspense(<NotFoundPage />),        errorElement: <RouteError />, handle: { notFound: true } },
];

// Types for type-safe navigation
export type Path = '/' | '/audit-results' | '/pricing' | '/examples' | '/about' | '/contact' | '/dashboard' | '/privacy' | '/terms' | '/benchmark';

export type Params = Record<string, string | undefined>;
