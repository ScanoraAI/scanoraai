/**
 * /admin/database — DB health + retention.
 *
 * Read-only snapshot of every table's row count, plus a manual cleanup
 * action for expired audits and expired sessions. Writes are batched
 * server-side and audited via console logs.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import {
  Database, Lock, AlertCircle, RefreshCw, LogOut, Wifi, WifiOff,
  ShieldCheck, Trash2, Clock, FileText, ArrowLeft, CheckCircle2, Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface TableRow { name: string; count: number; description: string; category: 'auth' | 'fulfillment' | 'audits' }
interface DbStats {
  connected: boolean;
  checkedAt: string;
  tables: TableRow[];
  retention: {
    expiredAudits: number; expiringSoonAudits: number;
    expiredSiteAudits: number; expiredSessions: number;
  };
  policy: { freeAuditTtlDays: number; paidAuditTtl: string; sessionTtlDays: number };
}

const CATEGORY_LABEL: Record<TableRow['category'], string> = {
  auth: 'Authentication',
  fulfillment: 'Fulfilment',
  audits: 'Audits',
};
const CATEGORY_ACCENT: Record<TableRow['category'], string> = {
  auth: 'border-blue-500/30 bg-blue-500/5 text-blue-400',
  fulfillment: 'border-purple-500/30 bg-purple-500/5 text-purple-400',
  audits: 'border-indigo-500/30 bg-indigo-500/5 text-indigo-400',
};

export default function AdminDatabase() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as { email?: string; isAdmin?: boolean } | undefined;
  const isAdmin = Boolean(user?.isAdmin);

  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [stats, setStats] = useState<DbStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [cleaning, setCleaning] = useState<string | null>(null);
  const [cleanupResult, setCleanupResult] = useState<{
    auditResultsDeleted: number; siteAuditsDeleted: number; sessionsDeleted: number;
  } | null>(null);

  async function load() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/database', { credentials: 'include' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Failed (${res.status}).`);
        return;
      }
      setStats(await res.json() as DbStats);
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  }

  useEffect(() => { if (session && isAdmin) void load(); }, [session, isAdmin]);

  async function runCleanup(target: 'expiredAudits' | 'expiredSessions' | 'all') {
    if (!confirm(target === 'all'
      ? 'Permanently delete all expired audits AND expired sessions?'
      : target === 'expiredAudits'
        ? 'Permanently delete all expired audit reports?'
        : 'Permanently delete all expired session rows?'
    )) return;

    setCleaning(target); setCleanupResult(null);
    try {
      const res = await fetch('/api/admin/database/cleanup', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      const body = await res.json();
      if (res.ok) {
        setCleanupResult({
          auditResultsDeleted: body.auditResultsDeleted ?? 0,
          siteAuditsDeleted:   body.siteAuditsDeleted   ?? 0,
          sessionsDeleted:     body.sessionsDeleted     ?? 0,
        });
        await load();
      } else {
        setError(body.error || 'Cleanup failed.');
      }
    } catch { setError('Network error during cleanup.'); }
    finally { setCleaning(null); }
  }

  async function handleAuth(e: React.FormEvent) {
    e.preventDefault(); setAuthError(''); setAuthSubmitting(true);
    try {
      const result = await authClient.signIn.email({ email: authForm.email, password: authForm.password });
      if (result.error) setAuthError(result.error.message ?? 'Sign-in failed.');
    } catch (err) { setAuthError(err instanceof Error ? err.message : 'Authentication failed.'); }
    finally { setAuthSubmitting(false); }
  }

  if (isPending) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center">
      <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
    </div>
  );

  if (!session) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
      <Helmet><title>Admin Sign In \u2014 ScanoraAI</title><meta name="robots" content="noindex" /></Helmet>
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 bg-indigo-500/15 border border-indigo-500/30 rounded-xl mb-4">
            <Lock className="w-5 h-5 text-indigo-400" />
          </div>
          <h1 className="text-2xl font-bold text-white">Operator access</h1>
        </div>
        <form onSubmit={handleAuth} className="space-y-4 bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6">
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Email</Label>
            <Input type="email" value={authForm.email} onChange={e => setAuthForm({ ...authForm, email: e.target.value })}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white" required />
          </div>
          <div className="space-y-1.5">
            <Label className="text-slate-300 text-sm">Password</Label>
            <Input type="password" value={authForm.password} onChange={e => setAuthForm({ ...authForm, password: e.target.value })}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white" minLength={8} required />
          </div>
          {authError && <div className="flex items-center gap-2 text-sm text-red-400"><AlertCircle className="w-4 h-4 shrink-0" />{authError}</div>}
          <Button type="submit" disabled={authSubmitting} className="w-full bg-indigo-600 hover:bg-indigo-500">
            {authSubmitting ? '\u2026' : 'Sign in'}
          </Button>
        </form>
      </div>
    </div>
  );

  if (!isAdmin) return (
    <div className="min-h-screen bg-[#0d0f1a] flex items-center justify-center px-4">
      <Helmet><title>Access Denied \u2014 ScanoraAI</title><meta name="robots" content="noindex" /></Helmet>
      <div className="max-w-md text-center">
        <div className="inline-flex items-center justify-center w-12 h-12 bg-red-500/15 border border-red-500/30 rounded-xl mb-4">
          <AlertCircle className="w-5 h-5 text-red-400" />
        </div>
        <h1 className="text-xl font-bold text-white mb-2">Admin access required</h1>
      </div>
    </div>
  );

  const totalRows = stats?.tables.reduce((s, t) => s + t.count, 0) ?? 0;
  const grouped = stats ? {
    auth: stats.tables.filter(t => t.category === 'auth'),
    fulfillment: stats.tables.filter(t => t.category === 'fulfillment'),
    audits: stats.tables.filter(t => t.category === 'audits'),
  } : null;

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-8 px-4 sm:px-6">
      <Helmet><title>Database \u2014 ScanoraAI Admin</title><meta name="robots" content="noindex" /></Helmet>

      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <Link to="/admin" className="text-xs text-slate-500 hover:text-slate-300 inline-flex items-center gap-1 mb-2">
              <ArrowLeft className="w-3 h-3" /> Back to dashboard
            </Link>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-indigo-400" /> Database
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {stats && (
                <span className="inline-flex items-center gap-1.5 mr-3">
                  {stats.connected
                    ? <><Wifi className="w-3 h-3 text-green-400" /><span className="text-green-400">Connected</span></>
                    : <><WifiOff className="w-3 h-3 text-red-400" /><span className="text-red-400">Unreachable</span></>}
                </span>
              )}
              {stats && <span className="text-slate-500 text-xs">Checked {new Date(stats.checkedAt).toLocaleTimeString()}</span>}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button onClick={() => void load()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button onClick={() => authClient.signOut()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-500/5 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" /> {error}
          </div>
        )}

        {cleanupResult && (
          <div className="mb-6 bg-green-500/5 border border-green-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-green-300">
            <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">Cleanup complete</div>
              <div className="text-green-400/80 text-xs mt-1">
                {cleanupResult.auditResultsDeleted} audit reports \u00b7
                {' '}{cleanupResult.siteAuditsDeleted} site audits \u00b7
                {' '}{cleanupResult.sessionsDeleted} sessions removed.
              </div>
            </div>
          </div>
        )}

        {/* Summary */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <SummaryCard label="Total rows" value={totalRows.toLocaleString()} icon={<FileText className="w-4 h-4" />} accent="indigo" />
          <SummaryCard label="Tables" value={String(stats?.tables.length ?? '\u2014')} icon={<Database className="w-4 h-4" />} accent="purple" />
          <SummaryCard label="Expired audits"
            value={String((stats?.retention.expiredAudits ?? 0) + (stats?.retention.expiredSiteAudits ?? 0))}
            icon={<Clock className="w-4 h-4" />} accent="amber" />
          <SummaryCard label="Expired sessions"
            value={String(stats?.retention.expiredSessions ?? '\u2014')}
            icon={<ShieldCheck className="w-4 h-4" />} accent="amber" />
        </div>

        {/* Retention / cleanup */}
        {stats && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 mb-8">
            <h2 className="text-white font-semibold flex items-center gap-2 mb-1">
              <Trash2 className="w-4 h-4 text-amber-400" /> Retention & cleanup
            </h2>
            <p className="text-slate-500 text-xs mb-5">
              Free audits expire after {stats.policy.freeAuditTtlDays} days. Paid audits: {stats.policy.paidAuditTtl}. Sessions: {stats.policy.sessionTtlDays} days.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <CleanupCard
                title="Expired audits"
                desc={`${stats.retention.expiredAudits} single + ${stats.retention.expiredSiteAudits} site reports past TTL.`}
                hint={stats.retention.expiringSoonAudits > 0
                  ? `${stats.retention.expiringSoonAudits} expire within 7 days`
                  : 'None expiring this week'}
                count={stats.retention.expiredAudits + stats.retention.expiredSiteAudits}
                running={cleaning === 'expiredAudits'}
                disabled={cleaning != null}
                onRun={() => runCleanup('expiredAudits')}
              />
              <CleanupCard
                title="Expired sessions"
                desc="BetterAuth sessions past their expiry date."
                hint="Safe to remove — they cannot be used to authenticate."
                count={stats.retention.expiredSessions}
                running={cleaning === 'expiredSessions'}
                disabled={cleaning != null}
                onRun={() => runCleanup('expiredSessions')}
              />
              <CleanupCard
                title="Run all"
                desc="Both expired audits and expired sessions in one pass."
                hint="Recommended weekly."
                count={stats.retention.expiredAudits + stats.retention.expiredSiteAudits + stats.retention.expiredSessions}
                running={cleaning === 'all'}
                disabled={cleaning != null}
                onRun={() => runCleanup('all')}
                variant="primary"
              />
            </div>
          </div>
        )}

        {/* Tables grouped by category */}
        {grouped && (
          <div className="space-y-6">
            {(['auth', 'fulfillment', 'audits'] as const).map(cat => (
              <section key={cat}>
                <div className="flex items-center gap-2 mb-3">
                  <span className={`text-[10px] px-2 py-0.5 rounded border uppercase tracking-wider ${CATEGORY_ACCENT[cat]}`}>
                    {CATEGORY_LABEL[cat]}
                  </span>
                  <div className="h-px bg-[#2d2d4e] flex-1" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {grouped[cat].map(t => (
                    <div key={t.name} className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4">
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <code className="text-indigo-300 text-sm font-mono truncate">{t.name}</code>
                        <span className="text-2xl font-bold text-white tabular-nums">{t.count.toLocaleString()}</span>
                      </div>
                      <p className="text-slate-500 text-xs">{t.description}</p>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryCard({ label, value, icon, accent }: {
  label: string; value: string; icon: React.ReactNode;
  accent: 'indigo' | 'purple' | 'amber';
}) {
  const accents: Record<string, string> = {
    indigo: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    purple: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
    amber:  'text-amber-400  bg-amber-500/15  border-amber-500/30',
  };
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <span className="text-slate-400 text-[11px] uppercase tracking-wider">{label}</span>
        <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${accents[accent]}`}>{icon}</div>
      </div>
      <div className="text-xl font-bold text-white tabular-nums">{value}</div>
    </div>
  );
}

function CleanupCard({ title, desc, hint, count, running, disabled, onRun, variant = 'secondary' }: {
  title: string; desc: string; hint: string; count: number;
  running: boolean; disabled: boolean; onRun: () => void;
  variant?: 'primary' | 'secondary';
}) {
  return (
    <div className={`rounded-xl border p-4 ${
      variant === 'primary'
        ? 'bg-amber-500/[0.04] border-amber-500/30'
        : 'bg-[#0d0f1a] border-[#2d2d4e]'
    }`}>
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-white text-sm font-semibold">{title}</h3>
        <span className="text-2xl font-bold text-white tabular-nums">{count}</span>
      </div>
      <p className="text-slate-400 text-xs mb-1">{desc}</p>
      <p className="text-slate-600 text-[11px] mb-4">{hint}</p>
      <Button
        size="sm"
        onClick={onRun}
        disabled={disabled || count === 0}
        className={
          variant === 'primary'
            ? 'w-full bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40'
            : 'w-full bg-[#1a1a2e] hover:bg-[#252544] text-slate-300 border border-[#2d2d4e]'
        }
        variant="outline"
      >
        {running ? <Loader2 className="w-3.5 h-3.5 mr-2 animate-spin" /> : <Trash2 className="w-3.5 h-3.5 mr-2" />}
        {running ? 'Cleaning\u2026' : count === 0 ? 'Nothing to clean' : 'Run cleanup'}
      </Button>
    </div>
  );
}
