import { Helmet } from '@dr.pogodin/react-helmet';
import { Link } from '../router';

export default function NotFoundPage() {
  return (
    <>
      <Helmet>
        <title>Page Not Found — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <div
        className="min-h-screen flex items-center justify-center px-4"
        style={{ background: '#0d0f1a' }}
      >
        {/* Ambient glow */}
        <div
          className="pointer-events-none fixed inset-0"
          style={{
            background:
              'radial-gradient(ellipse 60% 40% at 50% 30%, rgba(99,102,241,0.12) 0%, transparent 70%)',
          }}
        />

        <div className="relative z-10 text-center max-w-md">
          {/* 404 badge */}
          <div
            className="inline-flex items-center justify-center w-20 h-20 rounded-2xl mb-6 mx-auto"
            style={{
              background: 'linear-gradient(135deg, rgba(99,102,241,0.15), rgba(167,99,241,0.1))',
              border: '1px solid rgba(99,102,241,0.25)',
            }}
          >
            <span className="text-3xl font-black" style={{ color: '#818cf8' }}>404</span>
          </div>

          <h1 className="text-2xl font-bold text-white mb-3">Page not found</h1>
          <p className="text-sm mb-8" style={{ color: '#64748b' }}>
            The page you're looking for doesn't exist or has been moved.
          </p>

          <div className="flex items-center justify-center gap-3">
            <Link to="/">
              <button
                className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
                style={{
                  background: 'linear-gradient(135deg, #6366f1, #a763f1)',
                  color: '#fff',
                }}
              >
                Back to home
              </button>
            </Link>
            <button
              className="px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
              style={{
                background: 'rgba(99,102,241,0.08)',
                border: '1px solid rgba(99,102,241,0.2)',
                color: '#94a3b8',
              }}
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
