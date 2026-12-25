import { Helmet } from 'react-helmet-async';
import { Link } from '../router';

export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Page Not Found — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div
        className="bx-scope bx-page bx-page--404 min-h-screen flex items-center justify-center px-4"
        style={{ background: 'var(--bx-bg)' }}
      >
        <div className="bx-aurora" aria-hidden="true">
          <div className="bx-aurora-blob bx-aurora-1" />
        </div>

        <div className="relative z-10 text-center max-w-md bx-panel p-8 sm:p-10 w-full">
          {/* 404 badge */}
          <div
            className="inline-flex items-center justify-center w-24 h-20 rounded-2xl mb-6 mx-auto"
            style={{
              background: 'linear-gradient(135deg, rgba(91,115,255,0.18), rgba(34,211,238,0.1))',
              border: '1px solid rgba(124,140,255,0.35)',
            }}
          >
            <span className="bx-display text-5xl font-bold bx-grad-electric">404</span>
          </div>

          <h1 className="bx-display text-4xl sm:text-5xl text-white mb-3">Page not found</h1>
          <p className="text-sm mb-8" style={{ color: '#c7d2e8' }}>
            The page you're looking for doesn't exist or has been moved.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link to="/" className="w-full sm:w-auto">
              <button
                className="bx-btn-primary w-full sm:w-auto text-sm"
              >
                Run Free Site Audit →
              </button>
            </Link>
            <button
              className="bx-btn-ghost w-full sm:w-auto text-sm"
              onClick={() => window.history.back()}
            >
              Go back
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
