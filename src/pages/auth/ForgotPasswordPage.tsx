import { useState, type FormEvent } from 'react';
import { authClient } from '@/lib/auth/auth-client';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const result = await authClient.requestPasswordReset({
        email: email.trim().toLowerCase(),
        redirectTo: '/reset-password',
      });
      if (result?.error) {
        setError(result.error.message || 'Something went wrong. Please try again.');
      } else {
        setSent(true);
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      className="min-h-screen flex items-center justify-center py-16 px-4"
      style={{ background: 'radial-gradient(ellipse 80% 60% at 50% -10%, rgba(99,102,241,0.18) 0%, transparent 70%), #0d0f1a' }}
    >
      <div
        className="w-full max-w-md rounded-2xl p-8 sm:p-10"
        style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(99,102,241,0.22)',
          boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
          backdropFilter: 'blur(16px)',
        }}
      >
        <div className="flex justify-center mb-6">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)', boxShadow: '0 0 28px rgba(99,102,241,0.45)' }}
          >
            <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
            </svg>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-white mb-1">Forgot password?</h2>
        <p className="text-slate-400 text-sm text-center mb-8">
          Enter your email and we'll send you a reset link.
        </p>

        {sent ? (
          <div
            className="p-4 rounded-xl text-sm text-center"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}
          >
            ✅ Check your inbox — a reset link is on its way to <strong>{email}</strong>.
          </div>
        ) : (
          <>
            {error && (
              <div className="mb-5 p-3.5 rounded-xl text-sm"
                style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', color: '#fca5a5' }}>
                {error}
              </div>
            )}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-slate-300 mb-1.5">Email</label>
                <input
                  id="email" type="email" value={email} required
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-2.5 rounded-xl text-white placeholder-slate-600 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.25)' }}
                  onFocus={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.7)')}
                  onBlur={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.25)')}
                />
              </div>
              <button
                type="submit" disabled={loading}
                className="w-full py-3 px-4 rounded-xl font-semibold text-white text-sm transition-all disabled:opacity-50 mt-2"
                style={{ background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)', boxShadow: '0 0 24px rgba(99,102,241,0.4)' }}
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          Remember it?{' '}
          <a href="/login" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
