/**
 * /admin — admin overview dashboard.
 *
 * Aggregated snapshot of the operator panel: totals (users, orders, audits),
 * 30-day revenue trend, recent activity (orders, users, audits), and a
 * database health pill. Sub-pages live under /admin/orders, /admin/users,
 * /admin/audit-log, /admin/database, /admin/subscribers.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import {
  Users, ShoppingBag, BarChart3, Database, FileSearch, LogOut,
  Lock, AlertCircle, RefreshCw, TrendingUp, Activity, Clock, CheckCheck,
  CircleDollarSign, Globe2, ArrowRight, ShieldCheck, Wifi, WifiOff, Mail,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Dashboard {
  totals:  { users: number; admins: number; staff: number; orders: number; audits: number; siteAudits: number };
  orders:  { awaiting: number; inProgress: number; delivered: number; refunded: number; priority: number };
  revenue: { totalCents: number; last30dCents: number; currency: string; byDay: { date: string; cents: number }[] };
  recent: {
    orders: { id: number; customerEmail: string; customerName: string | null; siteUrl: string; tierName: string;
              amountPaid: number | null; currency: string | null; status: string; priority: boolean; createdAt: string }[];
    users:  { id: string; email: string; name: string; isAdmin: boolean; isStaff: boolean; createdAt: string }[];
    audits: { id: string; url: string; overallScore: number | null; scannedAt: string }[];
  };
  health: { dbConnected: boolean; generatedAt: string };
}

function relTime(iso: string): string {
  const diffSec = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.round(diffSec / 3600)}h ago`;
  if (diffSec < 30 * 86400) return `${Math.round(diffSec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
}
function fmtMoney(cents: number, currency = 'USD'): string {
  if (currency === 'INR') return `\u20B9${(cents / 100).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  return `$${(cents / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
function scoreColor(s: number | null): string {
  if (s == null) return 'text-slate-500';
  if (s >= 90) return 'text-green-400';
  if (s >= 70) return 'text-yellow-400';
  if (s >= 50) return 'text-orange-400';
  return 'text-red-400';
}
const STATUS_COLOR: Record<string, string> = {
  awaiting_credentials: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  in_progress:          'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  delivered:            'bg-green-500/15 text-green-300 border-green-500/30',
  refunded:             'bg-slate-500/15 text-slate-300 border-slate-500/30',
};

export default function AdminIndex() {
  const { data: session, isPending } = authClient.useSession();
  const user = session?.user as { email?: string; isAdmin?: boolean } | undefined;
  const isAdmin = Boolean(user?.isAdmin);

  const [authForm, setAuthForm] = useState({ email: '', password: '' });
  const [authError, setAuthError] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  const [data, setData] = useState<Dashboard | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function loadData() {
    setLoading(true); setError('');
    try {
      const res = await fetch('/api/admin/dashboard', { credentials: 'include' });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setError(body.error || `Failed (${res.status}).`);
        return;
      }
      setData(await res.json() as Dashboard);
    } catch { setError('Network error.'); }
    finally { setLoading(false); }
  }

  useEffect(() => {
    if (session && isAdmin) void loadData();
  }, [session, isAdmin]);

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
          <p className="text-sm text-slate-400 mt-2">Sign in to view the dashboard</p>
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
        <p className="text-sm text-slate-400 mb-6">Signed in as <span className="text-white">{user?.email}</span>, but this account is not flagged as admin.</p>
        <Button onClick={() => authClient.signOut()} variant="outline" className="border-[#2d2d4e] text-slate-300">
          <LogOut className="w-4 h-4 mr-2" /> Sign out
        </Button>
      </div>
    </div>
  );

  const maxDay = data ? Math.max(1, ...data.revenue.byDay.map(d => d.cents)) : 1;

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-8 px-4 sm:px-6">
      <Helmet><title>Dashboard \u2014 ScanoraAI Admin</title><meta name="robots" content="noindex" /></Helmet>

      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white">Dashboard</h1>
            <p className="text-sm text-slate-400 mt-1">
              Signed in as <span className="text-slate-200">{user?.email}</span>
              {data && (
                <span className="ml-3 inline-flex items-center gap-1.5 text-xs">
                  {data.health.dbConnected
                    ? <><Wifi className="w-3 h-3 text-green-400" /><span className="text-green-400">DB connected</span></>
                    : <><WifiOff className="w-3 h-3 text-red-400" /><span className="text-red-400">DB unreachable</span></>}
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <Button onClick={() => void loadData()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} /> Refresh
            </Button>
            <Button onClick={() => authClient.signOut()} variant="outline" size="sm" className="border-[#2d2d4e] text-slate-300 bg-[#1a1a2e] hover:bg-[#252544]">
              <LogOut className="w-4 h-4 mr-2" /> Sign out
            </Button>
          </div>
        </div>

        {/* Nav tiles */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
          <NavTile to="/admin/orders" icon={<ShoppingBag className="w-5 h-5" />} label="Orders"
            sub={data ? `${data.totals.orders} total \u00b7 ${data.orders.awaiting + data.orders.inProgress} active` : '\u2014'} />
          <NavTile to="/admin/users" icon={<Users className="w-5 h-5" />} label="Users"
            sub={data ? `${data.totals.users} total · ${data.totals.admins} admin` : '—'} />
          <NavTile to="/admin/audit-log" icon={<FileSearch className="w-5 h-5" />} label="Audit log"
            sub="Credential views" />
          <NavTile to="/admin/database" icon={<Database className="w-5 h-5" />} label="Database"
            sub="Health & cleanup" />
          <NavTile to="/admin/subscribers" icon={<Mail className="w-5 h-5" />} label="Subscribers"
            sub="Newsletter signups" />
        </div>

        {error && (
          <div className="mb-6 bg-red-500/5 border border-red-500/30 rounded-xl p-4 flex items-start gap-3 text-sm text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" /> {error}
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={<CircleDollarSign className="w-4 h-4" />} label="Revenue (all-time)"
            value={data ? fmtMoney(data.revenue.totalCents, data.revenue.currency) : '\u2014'} accent="green" />
          <StatCard icon={<TrendingUp className="w-4 h-4" />} label="Revenue (30d)"
            value={data ? fmtMoney(data.revenue.last30dCents, data.revenue.currency) : '\u2014'} accent="indigo" />
          <StatCard icon={<BarChart3 className="w-4 h-4" />} label="Audits run"
            value={data ? `${data.totals.audits + data.totals.siteAudits}` : '\u2014'}
            sub={data ? `${data.totals.audits} single \u00b7 ${data.totals.siteAudits} site` : ''} accent="purple" />
          <StatCard icon={<Activity className="w-4 h-4" />} label="Active orders"
            value={data ? `${data.orders.awaiting + data.orders.inProgress}` : '\u2014'}
            sub={data ? `${data.orders.priority} priority` : ''} accent="amber" />
        </div>

        {/* Order pipeline */}
        {data && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
            <PipelineTile label="Awaiting creds" value={data.orders.awaiting} color="amber" icon={<Clock className="w-4 h-4" />} />
            <PipelineTile label="In progress" value={data.orders.inProgress} color="indigo" icon={<Activity className="w-4 h-4" />} />
            <PipelineTile label="Delivered" value={data.orders.delivered} color="green" icon={<CheckCheck className="w-4 h-4" />} />
            <PipelineTile label="Refunded" value={data.orders.refunded} color="slate" icon={<ShieldCheck className="w-4 h-4" />} />
          </div>
        )}

        {/* Revenue chart */}
        {data && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 mb-8">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-white font-semibold text-base flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-indigo-400" /> Revenue (last 30 days)
                </h3>
                <p className="text-slate-500 text-xs mt-0.5">
                  {fmtMoney(data.revenue.last30dCents, data.revenue.currency)} total \u00b7 paid orders only
                </p>
              </div>
            </div>
            <div className="flex items-end gap-1 h-36">
              {data.revenue.byDay.map((d) => {
                const h = d.cents > 0 ? Math.max(4, (d.cents / maxDay) * 100) : 2;
                const isToday = d.date === new Date().toISOString().slice(0, 10);
                return (
                  <div key={d.date} className="flex-1 flex flex-col justify-end group relative" title={`${d.date}: ${fmtMoney(d.cents, data.revenue.currency)}`}>
                    <div
                      className={`w-full rounded-t transition-colors ${
                        d.cents > 0
                          ? isToday ? 'bg-indigo-400 group-hover:bg-indigo-300' : 'bg-indigo-500/70 group-hover:bg-indigo-400'
                          : 'bg-[#2d2d4e]/40'
                      }`}
                      style={{ height: `${h}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex justify-between text-[10px] text-slate-600 mt-2 tabular-nums">
              <span>{data.revenue.byDay[0]?.date.slice(5)}</span>
              <span>today</span>
            </div>
          </div>
        )}

        {/* Recent activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Recent orders */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                <ShoppingBag className="w-4 h-4 text-indigo-400" /> Recent orders
              </h3>
              <Link to="/admin/orders" className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {data?.recent.orders.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-4">No orders yet.</p>
            ) : (
              <div className="space-y-2">
                {data?.recent.orders.slice(0, 6).map(o => (
                  <Link key={o.id} to="/admin/orders"
                    className="block p-3 rounded-lg bg-[#0d0f1a] hover:bg-[#0d0f1a]/70 border border-[#2d2d4e] hover:border-indigo-500/40 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-white text-xs font-medium truncate">{o.customerName ?? o.customerEmail}</div>
                      <span className={`text-[9px] px-1.5 py-0.5 rounded border whitespace-nowrap ${STATUS_COLOR[o.status] ?? STATUS_COLOR.refunded}`}>
                        {o.status.replace(/_/g, ' ')}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-1 flex items-center justify-between">
                      <span className="truncate">{o.siteUrl}</span>
                      <span className="shrink-0 ml-2">{relTime(o.createdAt)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </div>

          {/* Recent users */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-indigo-400" /> New users
              </h3>
              <Link to="/admin/users" className="text-xs text-indigo-400 hover:text-indigo-300 inline-flex items-center gap-1">
                View all <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
            {data?.recent.users.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-4">No users yet.</p>
            ) : (
              <div className="space-y-2">
                {data?.recent.users.slice(0, 6).map(u => (
                  <div key={u.id} className="p-3 rounded-lg bg-[#0d0f1a] border border-[#2d2d4e]">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-white text-xs font-medium truncate">{u.name || u.email}</div>
                      {u.isAdmin && <span className="text-[9px] text-amber-300 bg-amber-500/15 border border-amber-500/30 px-1.5 py-0.5 rounded">admin</span>}
                      {u.isStaff && !u.isAdmin && <span className="text-[9px] text-purple-300 bg-purple-500/15 border border-purple-500/30 px-1.5 py-0.5 rounded">staff</span>}
                    </div>
                    <div className="text-slate-500 text-[11px] mt-1 flex items-center justify-between">
                      <span className="truncate">{u.email}</span>
                      <span className="shrink-0 ml-2">{relTime(u.createdAt)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent audits */}
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-white font-semibold text-sm flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-indigo-400" /> Recent audits
              </h3>
            </div>
            {data?.recent.audits.length === 0 ? (
              <p className="text-slate-500 text-xs text-center py-4">No audits yet.</p>
            ) : (
              <div className="space-y-2">
                {data?.recent.audits.slice(0, 6).map(a => (
                  <a key={a.id} href={`/report/${a.id}`} target="_blank" rel="noreferrer"
                    className="block p-3 rounded-lg bg-[#0d0f1a] hover:bg-[#0d0f1a]/70 border border-[#2d2d4e] hover:border-indigo-500/40 transition-all">
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-white text-xs font-medium truncate">{a.url}</div>
                      <span className={`text-sm font-bold tabular-nums shrink-0 ${scoreColor(a.overallScore)}`}>
                        {a.overallScore ?? '\u2014'}
                      </span>
                    </div>
                    <div className="text-slate-500 text-[11px] mt-1">{relTime(a.scannedAt)}</div>
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function NavTile({ to, icon, label, sub }: { to: string; icon: React.ReactNode; label: string; sub: string }) {
  return (
    <Link to={to}
      className="block bg-[#1a1a2e] hover:bg-[#252544] border border-[#2d2d4e] hover:border-indigo-500/40 rounded-xl p-4 transition-all group">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-white font-semibold text-sm">{label}</div>
          <div className="text-slate-500 text-xs truncate">{sub}</div>
        </div>
        <ArrowRight className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition-colors" />
      </div>
    </Link>
  );
}

function StatCard({ icon, label, value, sub, accent }: {
  icon: React.ReactNode; label: string; value: string; sub?: string;
  accent: 'indigo' | 'green' | 'purple' | 'amber';
}) {
  const accents: Record<string, string> = {
    indigo: 'text-indigo-400 bg-indigo-500/15 border-indigo-500/30',
    green:  'text-green-400  bg-green-500/15  border-green-500/30',
    purple: 'text-purple-400 bg-purple-500/15 border-purple-500/30',
    amber:  'text-amber-400  bg-amber-500/15  border-amber-500/30',
  };
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5">
      <div className="flex items-center justify-between mb-3">
        <span className="text-slate-400 text-xs uppercase tracking-wider">{label}</span>
        <div className={`w-7 h-7 rounded-lg border flex items-center justify-center ${accents[accent]}`}>
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold text-white tabular-nums">{value}</div>
      {sub && <div className="text-slate-500 text-xs mt-1">{sub}</div>}
    </div>
  );
}

function PipelineTile({ label, value, color, icon }: { label: string; value: number; color: string; icon: React.ReactNode }) {
  const colors: Record<string, string> = {
    amber:  'border-amber-500/20  bg-amber-500/5  text-amber-400',
    indigo: 'border-indigo-500/20 bg-indigo-500/5 text-indigo-400',
    green:  'border-green-500/20  bg-green-500/5  text-green-400',
    slate:  'border-slate-500/20  bg-slate-500/5  text-slate-400',
  };
  return (
    <div className={`rounded-xl border p-4 ${colors[color]}`}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider opacity-80">{icon}{label}</div>
      <div className="text-2xl font-bold text-white tabular-nums mt-2">{value}</div>
    </div>
  );
}
