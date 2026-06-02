import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authClient } from '@/lib/auth/auth-client';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const token = searchParams.get('token') ?? '';

  function validatePassword(pwd: string): string | null {
    if (pwd.length < 8) return 'Password must be at least 8 characters';
    if (!/[A-Z]/.test(pwd)) return 'Must contain at least one uppercase letter';
    if (!/[0-9]/.test(pwd)) return 'Must contain at least one number';
    if (!/[!@#$%^&*(),.?":{}|<>_\-+=[\]\\/`~]/.test(pwd)) return 'Must contain at least one special character';
    return null;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');

    const pwdError = validatePassword(password);
    if (pwdError) { setError(pwdError); return; }
    if (password !== confirm) { setError('Passwords do not match.'); return; }
    if (!token) { setError('Invalid or expired reset link. Please request a new one.'); return; }

    setLoading(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result?.error) {
        setError(result.error.message || 'Reset failed. The link may have expired.');
      } else {
        setDone(true);
        setTimeout(() => navigate('/login'), 3000);
      }
    } catch {
      setError('Reset failed. The link may have expired — please request a new one.');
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
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>

        <h2 className="text-2xl font-bold text-center text-white mb-1">Set new password</h2>
        <p className="text-slate-400 text-sm text-center mb-8">
          Choose a strong password for your account.
        </p>

        {done ? (
          <div
            className="p-4 rounded-xl text-sm text-center"
            style={{ background: 'rgba(99,102,241,0.1)', border: '1px solid rgba(99,102,241,0.3)', color: '#a5b4fc' }}
          >
            ✅ Password updated! Redirecting you to sign in…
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
                <label htmlFor="password" className="block text-sm font-medium text-slate-300 mb-1.5">New password</label>
                <input
                  id="password" type="password" value={password} required
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 8 chars, A-Z, 0-9, special"
                  className="w-full px-4 py-2.5 rounded-xl text-white placeholder-slate-600 text-sm focus:outline-none"
                  style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(99,102,241,0.25)' }}
                  onFocus={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.7)')}
                  onBlur={e => (e.currentTarget.style.border = '1px solid rgba(99,102,241,0.25)')}
                />
                <p className="mt-1.5 text-xs text-slate-500">Must include uppercase, number, and special character</p>
              </div>
              <div>
                <label htmlFor="confirm" className="block text-sm font-medium text-slate-300 mb-1.5">Confirm password</label>
                <input
                  id="confirm" type="password" value={confirm} required
                  onChange={(e) => setConfirm(e.target.value)}
                  placeholder="••••••••"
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
                {loading ? 'Updating…' : 'Update password'}
              </button>
            </form>
          </>
        )}

        <p className="mt-6 text-center text-sm text-slate-500">
          <a href="/forgot-password" className="font-semibold text-indigo-400 hover:text-indigo-300 transition-colors">
            Request a new link
          </a>
        </p>
      </div>
    </div>
  );
}
