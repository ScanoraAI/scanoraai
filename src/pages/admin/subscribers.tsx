/**
 * /admin/subscribers — newsletter subscriber list.
 *
 * Shows total count, full subscriber list (newest first), and a CSV export
 * button. Admin-only — redirects to /login if not authenticated.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from '@dr.pogodin/react-helmet';
import { authClient } from '@/lib/auth/auth-client';
import {
  Mail, Download, RefreshCw, AlertCircle, Lock,
  ArrowLeft, Users, Calendar, Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface Subscriber {
  email: string;
  subscribedAt: string;
}

function relTime(iso: string): string {
  const diffSec = Math.round((Date.now() - new Date(iso).getTime()) / 1000);
  if (diffSec < 60) return 'just now';
  if (diffSec < 3600) return `${Math.round(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.round(diffSec / 3600)}h ago`;
  if (diffSec < 30 * 86400) return `${Math.round(diffSec / 86400)}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
}

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

export default function AdminSubscribersPage() {
  const [authed, setAuthed] = useState<boolean | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Auth check
  useEffect(() => {
    authClient.getSession().then(({ data }) => {
      const user = data?.user as { isAdmin?: boolean } | undefined;
      setAuthed(!!user?.isAdmin);
    });
  }, []);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/subscribers');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json() as { subscribers: Subscriber[]; total: number };
      setSubscribers(data.subscribers);
      setTotal(data.total);
    } catch (e) {
      setError(String(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authed) load();
  }, [authed]);

  // CSV export
  const exportCsv = () => {
    const rows = [
      ['email', 'subscribedAt'],
      ...subscribers.map(s => [s.email, s.subscribedAt]),
    ];
    const csv = rows.map(r => r.map(v => `"${v}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `scanoraai-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filtered = search.trim()
    ? subscribers.filter(s => s.email.toLowerCase().includes(search.trim().toLowerCase()))
    : subscribers;

  // ── Not yet checked ────────────────────────────────────────────────────────
  if (authed === null) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#0a0a12' }}>
        <div className="w-6 h-6 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  // ── Not admin ──────────────────────────────────────────────────────────────
  if (!authed) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4" style={{ background: '#0a0a12' }}>
        <Lock size={32} className="text-indigo-400" />
        <p className="text-slate-300 text-sm">Admin access required.</p>
        <Link to="/login">
          <Button size="sm" variant="outline">Sign in</Button>
        </Link>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Subscribers — ScanoraAI Admin</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="min-h-screen" style={{ background: '#0a0a12' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">

          {/* Header */}
          <div className="flex flex-wrap items-center gap-3 mb-8">
            <Link
              to="/admin"
              className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            >
              <ArrowLeft size={13} /> Admin
            </Link>
            <span className="text-slate-600">/</span>
            <span className="text-xs text-slate-300 font-medium">Subscribers</span>
          </div>

          <div className="flex flex-wrap items-start justify-between gap-4 mb-8">
            <div>
              <h1 className="text-2xl font-bold text-white flex items-center gap-2">
                <Mail size={20} className="text-indigo-400" />
                Newsletter subscribers
              </h1>
              <p className="text-sm text-slate-400 mt-1">
                Everyone who signed up via the footer subscribe form.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={load}
                disabled={loading}
                className="border-slate-700 text-slate-300 hover:text-white"
              >
                <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
                Refresh
              </Button>
              <Button
                size="sm"
                onClick={exportCsv}
                disabled={subscribers.length === 0}
                className="text-white"
                style={{ background: 'linear-gradient(135deg,#6366f1,#a763f1)' }}
              >
                <Download size={13} />
                Export CSV
              </Button>
            </div>
          </div>

          {/* Stats strip */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
            <StatCard
              icon={<Users size={15} className="text-indigo-400" />}
              label="Total subscribers"
              value={total.toString()}
            />
            <StatCard
              icon={<Calendar size={15} className="text-purple-400" />}
              label="Latest signup"
              value={subscribers[0] ? relTime(subscribers[0].subscribedAt) : '—'}
            />
            <StatCard
              icon={<Mail size={15} className="text-sky-400" />}
              label="Showing"
              value={`${filtered.length}${search ? ` of ${total}` : ''}`}
            />
          </div>

          {/* Search */}
          <div className="relative mb-4">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <Input
              placeholder="Filter by email…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="pl-8 bg-slate-900 border-slate-700 text-slate-200 placeholder:text-slate-500 text-sm"
            />
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-red-300 text-sm mb-4">
              <AlertCircle size={14} />
              {error}
            </div>
          )}

          {/* Table */}
          <div className="rounded-xl border overflow-hidden" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
            {/* Header row */}
            <div
              className="grid grid-cols-[1fr_auto] px-4 py-2.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ background: 'rgba(255,255,255,0.03)', color: '#475569', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span>Email</span>
              <span className="text-right">Subscribed</span>
            </div>

            {loading && (
              <div className="flex items-center justify-center py-16">
                <div className="w-5 h-5 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
              </div>
            )}

            {!loading && filtered.length === 0 && (
              <div className="flex flex-col items-center justify-center py-16 gap-2 text-slate-500">
                <Mail size={24} />
                <p className="text-sm">{search ? 'No subscribers match that filter.' : 'No subscribers yet.'}</p>
              </div>
            )}

            {!loading && filtered.map((sub, idx) => (
              <div
                key={sub.email}
                className="grid grid-cols-[1fr_auto] items-center px-4 py-3 text-sm border-b last:border-b-0 hover:bg-white/[0.02] transition-colors"
                style={{ borderColor: 'rgba(255,255,255,0.04)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0"
                    style={{ background: `hsl(${(idx * 47) % 360},60%,25%)`, color: `hsl(${(idx * 47) % 360},80%,75%)` }}
                  >
                    {sub.email[0]?.toUpperCase()}
                  </span>
                  <span className="text-slate-200 truncate font-mono text-xs">{sub.email}</span>
                </div>
                <div className="text-right text-xs text-slate-500 whitespace-nowrap pl-4">
                  <span title={fmtDate(sub.subscribedAt)}>{relTime(sub.subscribedAt)}</span>
                </div>
              </div>
            ))}
          </div>

          {filtered.length > 0 && (
            <p className="text-xs text-slate-600 mt-3 text-right">
              {filtered.length} subscriber{filtered.length !== 1 ? 's' : ''}
              {search ? ` matching "${search}"` : ' total'}
            </p>
          )}
        </div>
      </div>
    </>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div
      className="rounded-xl border p-4"
      style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(255,255,255,0.02)' }}
    >
      <div className="flex items-center gap-1.5 mb-1.5">{icon}<span className="text-[10px] uppercase tracking-wider text-slate-500">{label}</span></div>
      <div className="text-xl font-bold text-white">{value}</div>
    </div>
  );
}
