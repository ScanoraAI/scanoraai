/**
 * Unified Authentication Page
 *
 * Supports Email/Password, OAuth, or both.
 *
 * Usage:
 *   <AuthPage mode="login" />                           // Email only (login)
 *   <AuthPage mode="signup" />                          // Email only (signup)
 *   <AuthPage providers={['google', 'github']} />       // OAuth only
 *   <AuthPage mode="login" providers={['google']} />    // Both email + OAuth
 */

import type { FormEvent, ReactElement } from 'react';
import { useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { signIn, signUp, useSession } from '@/lib/auth/auth-client';

const PROVIDER_CONFIG: Record<string, { name: string; icon: ReactElement; bg: string; hover: string }> = {
  google: {
    name: 'Google',
    bg: 'bg-white border border-gray-300 text-gray-700',
    hover: 'hover:bg-gray-50',
    icon: (
      <svg className="w-5 h-5" viewBox="0 0 24 24">
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
      </svg>
    ),
  },
  github: {
    name: 'GitHub',
    bg: 'bg-gray-900 text-white',
    hover: 'hover:bg-gray-800',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path fillRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" clipRule="evenodd" />
      </svg>
    ),
  },
  twitter: {
    name: 'Twitter',
    bg: 'bg-black text-white',
    hover: 'hover:bg-gray-900',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  discord: {
    name: 'Discord',
    bg: 'bg-[#5865F2] text-white',
    hover: 'hover:bg-[#4752C4]',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
      </svg>
    ),
  },
  facebook: {
    name: 'Facebook',
    bg: 'bg-[#1877F2] text-white',
    hover: 'hover:bg-[#166FE5]',
    icon: (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
      </svg>
    ),
  },
};

interface AuthPageProps {
  mode?: 'login' | 'signup';
  providers?: string[];
}

export default function AuthPage({ mode, providers }: AuthPageProps) {
  const { isAuthenticated, isPending } = useSession();
  const navigate = useNavigate();
  const location = useLocation();
  // Restore the page the user tried to visit before being redirected to login
  const from = (location.state as { from?: Location })?.from?.pathname || '/';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [socialLoading, setSocialLoading] = useState<string | null>(null);

  const showEmail = !!mode;
  const showOAuth = providers && providers.length > 0;
  const isLogin = mode === 'login';

  // Password validation for signup
  function validatePassword(pwd: string): string | null {
    if (pwd.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(pwd)) return 'Password must contain at least one uppercase letter';
    if (!/[0-9]/.test(pwd)) return 'Password must contain at least one number';
    if (!/[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(pwd)) return 'Password must contain at least one special character';
    return null;
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  async function handleEmailSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    // Validate password on signup
    if (!isLogin) {
      const pwdError = validatePassword(password);
      if (pwdError) {
        setError(pwdError);
        return;
      }
    }
    setLoading(true);
    try {
      const result = isLogin
        ? await signIn.email({ email, password })
        : await signUp.email({ email, password, name: name || '' });
      if (result.error) {
        setError(result.error.message || 'Authentication failed');
        return;
      }
      // Welcome email is sent server-side via BetterAuth's user.create.after
      // hook (see src/lib/auth/auth.ts). We additionally fire the
      // /api/welcome-email endpoint as a best-effort fallback in case the
      // hook silently fails (it swallows errors so signup itself never
      // breaks). The endpoint is auth-gated, rate-limited (5/min/IP), and
      // dedupes per-userId for 10 minutes, so the common case where the
      // hook succeeded results in a no-op deduped response, not a duplicate
      // email. We fire-and-forget — never block navigation on it.
      if (!isLogin) {
        fetch('/api/welcome-email', {
          method: 'POST',
          credentials: 'include',
          headers: { 'content-type': 'application/json' },
        }).catch(() => { /* swallow — DB hook is the primary path */ });
      }
      navigate(from, { replace: true });
    } catch {
      setError('An error occurred.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSocialSignIn(provider: string) {
    setError('');
    setSocialLoading(provider);
    try {
      // callbackURL tells BetterAuth where to redirect after successful OAuth
      await signIn.social({ provider, callbackURL: window.location.origin + from });
    } catch {
      const config = PROVIDER_CONFIG[provider];
      setError(`Failed to sign in with ${config?.name || provider}`);
      setSocialLoading(null);
    }
  }

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0f1a]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center py-16 px-4"
      style={{ background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.18) 0%, transparent 70%), #0d0f1a' }}
    >
      {/* Card */}
      <div
        className="w-full max-w-md rounded-2xl p-8 sm:p-10"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(99,102,241,0.22)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.08)',
          backdropFilter: 'blur(16px)',
        }}
      >
        {/* Logo mark */}
        <div className="flex justify-center mb-6">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{
              background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
              boxShadow: '0 0 28px rgba(99,102,241,0.45)',
            }}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
            </svg>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-white mb-1">
          {showEmail ? (isLogin ? 'Welcome back' : 'Create your account') : 'Welcome'}
        </h2>
        <p className="text-slate-400 text-sm text-center mb-8">
          {isLogin ? 'Sign in to your ScanoraAI account' : 'Start auditing your website for free'}
        </p>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl text-sm flex items-start gap-2.5"
            style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5' }}>
            <svg className="w-4 h-4 mt-0.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            </svg>
            {error}
          </div>
        )}

        {/* OAuth Buttons */}
        {showOAuth && (
          <div className="space-y-3 mb-6">
            {providers.map((provider) => {
              const config = PROVIDER_CONFIG[provider];
              const displayName = config?.name || provider.charAt(0).toUpperCase() + provider.slice(1);
              return (
                <button
                  key={provider}
                  onClick={() => handleSocialSignIn(provider)}
                  disabled={loading || socialLoading !== null}
                  className="w-full flex items-center justify-center gap-3 py-3 px-4 rounded-xl font-medium transition-all disabled:opacity-50 disabled:cursor-not-allowed text-white"
                  style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  {socialLoading === provider
                    ? <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white" />
                    : config?.icon || null}
                  <span>Continue with {displayName}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Divider */}
        {showEmail && showOAuth && (
          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full" style={{ borderTop: '1px solid rgba(255,255,255,0.08)' }} />
            </div>
            <div className="relative flex justify-center text-xs">
              <span className="px-3 text-slate-500" style={{ background: 'transparent' }}>or continue with email</span>
            </div>
          </div>
        )}

        {/* Email/Password Form */}
        {showEmail && (
          <>
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {!isLogin && (
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-300 mb-1.5">Name</label>
                  <input
                    id="name" type="text" value={name}
                    onChange={(e) => setName(e.target.value)} disabled={loading}
                    placeholder="Your name"
                    className="w-full px-4 py-2.5 rounded-xl text-white placeholder-slate-600 text-sm transition-all focus:outline-none disabled:opacity-50"
                    style={{
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(99,102,241,0.25)',
                    }}
                    onFocus={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.7)')}
                    onBlur={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.25)')}
                  />
                </div>
              )}
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <input
                  id="email" type="email" value={email}
                  onChange={(e) => setEmail(e.target.value)} required disabled={loading}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl text-white placeholder-slate-600 text-sm transition-all focus:outline-none disabled:opacity-50"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(99,102,241,0.25)',
                  }}
                  onFocus={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.7)')}
                  onBlur={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.25)')}
                />
              </div>
              <div>
                <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1.5">Password</label>
                <input
                  id="password" type="password" value={password}
                  onChange={(e) => setPassword(e.target.value)} required
                  minLength={isLogin ? undefined : 8} disabled={loading}
                  placeholder={isLogin ? '••••••••' : 'Min 8 chars, A-Z, 0-9, special'}
                  className="w-full px-4 py-2.5 rounded-xl text-white placeholder-slate-600 text-sm transition-all focus:outline-none disabled:opacity-50"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(99,102,241,0.25)',
                  }}
                  onFocus={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.7)')}
                  onBlur={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.25)')}
                />
                {!isLogin && (
                  <p className="mt-1.5 text-xs text-slate-500">Must include uppercase, number, and special character</p>
                )}
              </div>

              <button
                type="submit"
                disabled={loading || socialLoading !== null}
                className="w-full py-3 px-4 rounded-xl font-semibold text-white text-sm transition-all disabled:opacity-50 disabled:cursor-not-allowed mt-2"
                style={{
                  background: loading
                    ? 'rgba(99,102,241,0.6)'
                    : 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                  boxShadow: loading ? 'none' : '0 0 24px rgba(99,102,241,0.4)',
                }}
              >
                {loading
                  ? <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      {isLogin ? 'Signing in…' : 'Creating account…'}
                    </span>
                  : (isLogin ? 'Sign In' : 'Create Account')}
              </button>
            </form>

            {isLogin && (
  <p className="mt-4 text-center text-sm">
    <a href="/forgot-password" className="text-slate-500 hover:text-indigo-400 transition-colors">
      Forgot your password?
    </a>
  </p>
)}
<p className="mt-3 text-center text-sm text-slate-500">
  {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <a
                href={isLogin ? '/signup' : '/login'}
                className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                {isLogin ? 'Sign up' : 'Sign in'}
              </a>
            </p>
          </>
        )}

        {!showEmail && (
          <p className="mt-6 text-center text-xs text-slate-600">
            By continuing, you agree to our Terms of Service and Privacy Policy.
          </p>
        )}
      </div>
    </div>
  );
}

