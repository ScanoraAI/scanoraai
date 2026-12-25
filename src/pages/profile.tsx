/**
 * /profile — Customer account profile
 *
 * Shows account info (name, email, member since, role) + lightweight order
 * stats with a link to /my-orders. Lets the user update their display name.
 * Email is read-only because it's the BetterAuth identity key.
 */
import { useEffect, useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { motion } from 'motion/react';
import {
  User as UserIcon, Mail, ShieldCheck, Crown, Calendar, Package,
  CheckCircle, Clock, AlertCircle, Save, Loader2, ArrowRight, LogOut, Lock, Eye, EyeOff,
  Activity, Monitor, Smartphone, Tablet, Trash2, Globe2, BarChart3, ShieldAlert,
  RefreshCw, ExternalLink,
} from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { signOut } from '@/lib/auth/auth-client';

interface Profile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  isAdmin: boolean;
  emailVerified: boolean;
  createdAt: string;
}
interface Stats {
  totalOrders: number;
  deliveredOrders: number;
  activeOrders: number;
  lastOrderAt: string | null;
}
interface AuditRow {
  kind: 'single' | 'site';
  id: string;
  url: string;
  overallScore?: number | null;
  pagesAudited?: number;
  scannedAt: string;
  expiresAt: string | null;
  reportUrl: string;
}
interface SessionRow {
  id: string;
  ipAddress: string | null;
  ua: { browser: string; os: string; device: string };
  userAgent: string | null;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  current: boolean;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'unauthorized' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; profile: Profile; stats: Stats };

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  try { return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' }); }
  catch { return iso; }
}
function relTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  try {
    const then = new Date(iso).getTime();
    const diffSec = Math.round((Date.now() - then) / 1000);
    if (Math.abs(diffSec) < 60) return 'just now';
    const diffMin = Math.round(diffSec / 60);
    if (Math.abs(diffMin) < 60) return `${diffMin}m ago`;
    const diffHr = Math.round(diffMin / 60);
    if (Math.abs(diffHr) < 24) return `${diffHr}h ago`;
    const diffDay = Math.round(diffHr / 24);
    if (Math.abs(diffDay) < 30) return `${diffDay}d ago`;
    return new Date(iso).toLocaleDateString(undefined, { dateStyle: 'medium' });
  } catch { return iso; }
}
function scoreColor(s: number | null | undefined): string {
  if (s == null) return 'text-slate-500';
  if (s >= 90) return 'text-green-400';
  if (s >= 70) return 'text-yellow-400';
  if (s >= 50) return 'text-orange-400';
  return 'text-red-400';
}

export default function ProfilePage() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  // Edit form state
  const [editName, setEditName] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Password change state
  const [pwOpen, setPwOpen] = useState(false);
  const [pwCurrent, setPwCurrent] = useState('');
  const [pwNew, setPwNew] = useState('');
  const [pwConfirm, setPwConfirm] = useState('');
  const [pwShow, setPwShow] = useState(false);
  const [pwSaving, setPwSaving] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Audit history
  const [audits, setAudits] = useState<AuditRow[]>([]);
  const [auditTotal, setAuditTotal] = useState<{ all: number; single: number; site: number }>({ all: 0, single: 0, site: 0 });
  const [auditsLoading, setAuditsLoading] = useState(false);

  // Sessions
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Danger zone
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState<string | null>(null);

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwMsg(null);
    if (pwNew !== pwConfirm) {
      setPwMsg({ kind: 'err', text: 'New passwords do not match.' });
      return;
    }
    if (pwNew.length < 8) {
      setPwMsg({ kind: 'err', text: 'Password must be at least 8 characters.' });
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch('/api/my/password', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: pwCurrent, newPassword: pwNew }),
      });
      const data = await res.json() as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setPwMsg({ kind: 'err', text: data.error ?? 'Failed to change password.' });
        return;
      }
      setPwMsg({ kind: 'ok', text: 'Password changed successfully. Other devices have been signed out.' });
      setPwCurrent(''); setPwNew(''); setPwConfirm('');
      setTimeout(() => { setPwOpen(false); setPwMsg(null); }, 2200);
    } catch {
      setPwMsg({ kind: 'err', text: 'Network error. Please try again.' });
    } finally {
      setPwSaving(false);
    }
  }

  async function load() {
    setState({ kind: 'loading' });
    try {
      const res = await fetch('/api/my/profile', { credentials: 'include' });
      if (res.status === 401) { setState({ kind: 'unauthorized' }); return; }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setState({ kind: 'error', message: body.error || `Request failed (${res.status}).` });
        return;
      }
      const body = await res.json() as { profile: Profile; stats: Stats };
      setState({ kind: 'ok', profile: body.profile, stats: body.stats });
      setEditName(body.profile.name ?? '');
      // Kick off side loads (don't block the main render)
      void loadAudits();
      void loadSessions();
    } catch (err) {
      setState({ kind: 'error', message: err instanceof Error ? err.message : 'Network error.' });
    }
  }

  async function loadAudits() {
    setAuditsLoading(true);
    try {
      const res = await fetch('/api/my/audits?limit=10', { credentials: 'include' });
      if (!res.ok) return;
      const body = await res.json() as { audits: AuditRow[]; total: { all: number; single: number; site: number } };
      setAudits(body.audits);
      setAuditTotal(body.total);
    } catch { /* swallow */ }
    finally { setAuditsLoading(false); }
  }

  async function loadSessions() {
    setSessionsLoading(true);
    try {
      const res = await fetch('/api/my/sessions', { credentials: 'include' });
      if (!res.ok) return;
      const body = await res.json() as { sessions: SessionRow[] };
      setSessions(body.sessions);
    } catch { /* swallow */ }
    finally { setSessionsLoading(false); }
  }

  async function revokeSession(id: string) {
    setRevokingId(id);
    try {
      const res = await fetch(`/api/my/sessions/${id}`, { method: 'DELETE', credentials: 'include' });
      if (res.ok) setSessions(prev => prev.filter(s => s.id !== id));
    } catch { /* noop */ }
    finally { setRevokingId(null); }
  }

  async function handleDeleteAccount() {
    if (state.kind !== 'ok') return;
    if (deleteConfirm !== state.profile.email) {
      setDeleteErr('Type your email exactly to confirm.');
      return;
    }
    setDeleting(true); setDeleteErr(null);
    try {
      const res = await fetch('/api/my/profile', {
        method: 'DELETE', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmEmail: deleteConfirm }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) { setDeleteErr(body.error || 'Failed to delete account.'); return; }
      // Sign out and bounce home
      try { await signOut(); } catch { /* noop */ }
      window.location.href = '/';
    } catch (err) {
      setDeleteErr(err instanceof Error ? err.message : 'Network error.');
    } finally { setDeleting(false); }
  }

  async function handleResendVerify() {
    try {
      // BetterAuth's resend endpoint — best-effort, no error UI on this micro-action.
      await fetch('/api/auth/send-verification-email', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: state.kind === 'ok' ? state.profile.email : '' }),
      });
      setSaveMsg({ kind: 'ok', text: 'Verification email sent. Check your inbox.' });
    } catch {
      setSaveMsg({ kind: 'err', text: 'Could not send verification email.' });
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (state.kind !== 'ok') return;
    if (editName.trim().length === 0) {
      setSaveMsg({ kind: 'err', text: 'Name cannot be empty.' });
      return;
    }
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/my/profile', {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editName.trim() }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setSaveMsg({ kind: 'err', text: body.error || 'Failed to save.' });
      } else {
        setSaveMsg({ kind: 'ok', text: 'Profile updated.' });
        // Reflect new name in local state
        setState({ ...state, profile: { ...state.profile, name: editName.trim() } });
      }
    } catch (err) {
      setSaveMsg({ kind: 'err', text: err instanceof Error ? err.message : 'Network error.' });
    } finally {
      setSaving(false);
    }
  }

  async function handleSignOut() {
    try { await signOut(); } catch { /* noop */ }
    window.location.href = '/';
  }

  const initial = state.kind === 'ok'
    ? (state.profile.name || state.profile.email).trim().charAt(0).toUpperCase()
    : '?';

  return (
    <div className="bx-scope bx-page bx-page--profile min-h-screen py-10 sm:py-12 px-4" style={{ background: 'var(--bx-bg)' }}>
      <Helmet>
        <title>My Profile — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="max-w-3xl mx-auto">
        <div className="mb-8">
          <h1 className="bx-display text-4xl sm:text-5xl text-white mb-1 flex items-center gap-3">
            <UserIcon className="w-7 h-7 text-[#22d3ee] shrink-0" />
            My Profile
          </h1>
          <p className="text-[#c7d2e8] text-sm">Manage your account details and review your activity.</p>
        </div>

        {/* Email verification banner */}
        {state.kind === 'ok' && !state.profile.emailVerified && (
          <div className="mb-6 bg-amber-500/5 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3 flex-wrap">
            <AlertCircle className="w-5 h-5 text-amber-400 mt-0.5 shrink-0" />
            <div className="flex-1 min-w-[260px]">
              <p className="text-amber-200 font-medium text-sm">Verify your email address</p>
              <p className="text-amber-300/70 text-xs mt-1">
                You haven&apos;t confirmed <span className="text-amber-200">{state.profile.email}</span> yet.
                Verifying secures your account and unlocks order email updates.
              </p>
            </div>
            <Button
              onClick={() => void handleResendVerify()}
              size="sm"
              className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-500/40"
            >
              <Mail className="w-3.5 h-3.5 mr-1.5" /> Resend email
            </Button>
          </div>
        )}

        {state.kind === 'loading' && (
          <div className="bx-panel p-12 text-center">
            <Loader2 className="w-6 h-6 text-[#22d3ee] animate-spin mx-auto mb-3" />
            <p className="text-[#93a3bf] text-sm">Loading your profile…</p>
          </div>
        )}

        {state.kind === 'unauthorized' && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
              <UserIcon className="w-8 h-8 text-indigo-400" />
            </div>
            <h2 className="text-white text-xl font-bold mb-2">Sign in to view your profile</h2>
            <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Log in with the email you used at checkout to manage your account.
            </p>
            <a href="/login" className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors">
              Sign in <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        )}

        {state.kind === 'error' && (
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-red-300 font-medium">Couldn't load your profile</p>
              <p className="text-red-400/80 text-sm mt-1">{state.message}</p>
            </div>
          </div>
        )}

        {state.kind === 'ok' && (
          <div className="space-y-6">
            {/* Identity card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <div className="flex items-start gap-5 flex-wrap">
                <div
                  className="w-16 h-16 rounded-full flex items-center justify-center text-white font-bold text-2xl shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #6366F1 0%, #a763f1 100%)',
                    boxShadow: '0 0 0 1px rgba(255,255,255,0.08), 0 0 24px rgba(99,102,241,0.4)',
                  }}
                >
                  {initial}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-white text-xl font-bold truncate">{state.profile.name}</h2>
                    {state.profile.isAdmin && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold px-2 py-0.5 rounded-full bg-fuchsia-500/15 text-fuchsia-300 border border-fuchsia-500/30">
                        <Crown className="w-3 h-3" /> Admin
                      </span>
                    )}
                    {state.profile.emailVerified && (
                      <span className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full bg-green-500/10 text-green-400 border border-green-500/30">
                        <ShieldCheck className="w-3 h-3" /> Verified
                      </span>
                    )}
                  </div>
                  <p className="text-slate-400 text-sm mt-1 flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    {state.profile.email}
                  </p>
                  <p className="text-slate-500 text-xs mt-1 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Member since {fmtDate(state.profile.createdAt)}
                  </p>
                </div>
              </div>
            </motion.div>

            {/* Stats */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="grid grid-cols-1 sm:grid-cols-3 gap-4"
            >
              <StatCard
                icon={Package}
                iconColor="text-indigo-400"
                label="Total orders"
                value={state.stats.totalOrders}
              />
              <StatCard
                icon={Clock}
                iconColor="text-amber-400"
                label="Active"
                value={state.stats.activeOrders}
              />
              <StatCard
                icon={CheckCircle}
                iconColor="text-green-400"
                label="Delivered"
                value={state.stats.deliveredOrders}
              />
            </motion.div>

            {/* Edit name form */}
            <motion.form
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              onSubmit={handleSave}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <h3 className="text-white font-semibold text-lg mb-1">Account details</h3>
              <p className="text-slate-400 text-sm mb-5">Update your display name. Email cannot be changed.</p>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="profile-name" className="text-slate-300 text-sm">Display name</Label>
                  <Input
                    id="profile-name"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    maxLength={120}
                    placeholder="Your name"
                    className="mt-1.5 bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600 focus-visible:ring-indigo-500"
                  />
                </div>
                <div>
                  <Label htmlFor="profile-email" className="text-slate-300 text-sm">Email</Label>
                  <Input
                    id="profile-email"
                    value={state.profile.email}
                    readOnly
                    disabled
                    className="mt-1.5 bg-[#0d0f1a]/60 border-[#2d2d4e] text-slate-500 cursor-not-allowed"
                  />
                  <p className="text-slate-500 text-xs mt-1.5">
                    Need to change your email? Contact{' '}
                    <a href="mailto:admin@scanoraai.com" className="text-indigo-400 hover:underline">admin@scanoraai.com</a>.
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between gap-4 mt-6 flex-wrap">
                <div>
                  {saveMsg && (
                    <p className={`text-sm flex items-center gap-1.5 ${saveMsg.kind === 'ok' ? 'text-green-400' : 'text-red-400'}`}>
                      {saveMsg.kind === 'ok' ? <CheckCircle className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                      {saveMsg.text}
                    </p>
                  )}
                </div>
                <Button
                  type="submit"
                  disabled={saving || editName.trim() === state.profile.name}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white"
                >
                  {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                  Save changes
                </Button>
              </div>
            </motion.form>

            {/* Password change card */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <div className="flex items-center justify-between mb-1">
                <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                  <Lock className="w-4 h-4 text-indigo-400" /> Password
                </h3>
                {!pwOpen && (
                  <button
                    onClick={() => { setPwOpen(true); setPwMsg(null); }}
                    className="text-xs text-indigo-400 hover:text-indigo-300 font-medium"
                  >
                    Change password
                  </button>
                )}
              </div>
              {!pwOpen ? (
                <p className="text-slate-500 text-sm">Last changed when you signed up. Use a strong, unique password.</p>
              ) : (
                <form onSubmit={handleChangePassword} className="space-y-4 mt-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-current" className="text-slate-300 text-sm">Current password</Label>
                    <div className="relative">
                      <Input
                        id="pw-current"
                        type={pwShow ? 'text' : 'password'}
                        value={pwCurrent}
                        onChange={(e) => setPwCurrent(e.target.value)}
                        className="bg-[#0d0f1a] border-[#2d2d4e] text-white pr-10"
                        autoComplete="current-password"
                        required
                      />
                      <button type="button" onClick={() => setPwShow(s => !s)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300">
                        {pwShow ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-new" className="text-slate-300 text-sm">New password</Label>
                    <Input
                      id="pw-new"
                      type={pwShow ? 'text' : 'password'}
                      value={pwNew}
                      onChange={(e) => setPwNew(e.target.value)}
                      className="bg-[#0d0f1a] border-[#2d2d4e] text-white"
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                    <p className="text-xs text-slate-600">Min 8 characters</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pw-confirm" className="text-slate-300 text-sm">Confirm new password</Label>
                    <Input
                      id="pw-confirm"
                      type={pwShow ? 'text' : 'password'}
                      value={pwConfirm}
                      onChange={(e) => setPwConfirm(e.target.value)}
                      className="bg-[#0d0f1a] border-[#2d2d4e] text-white"
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </div>
                  {pwMsg && (
                    <div className={`flex items-center gap-2 text-sm rounded-lg p-3 ${
                      pwMsg.kind === 'ok'
                        ? 'bg-green-500/10 border border-green-500/30 text-green-300'
                        : 'bg-red-500/10 border border-red-500/30 text-red-300'
                    }`}>
                      {pwMsg.kind === 'ok' ? <CheckCircle className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
                      {pwMsg.text}
                    </div>
                  )}
                  <div className="flex gap-2 pt-1">
                    <Button type="submit" disabled={pwSaving || !pwCurrent || !pwNew || !pwConfirm}
                      className="bg-indigo-600 hover:bg-indigo-500 flex-1 sm:flex-none">
                      {pwSaving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                      Update password
                    </Button>
                    <Button type="button" variant="outline"
                      onClick={() => { setPwOpen(false); setPwCurrent(''); setPwNew(''); setPwConfirm(''); setPwMsg(null); }}
                      className="border-[#2d2d4e] text-slate-300 bg-transparent hover:bg-[#252544]">
                      Cancel
                    </Button>
                  </div>
                </form>
              )}
            </motion.div>

            {/* Quick actions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.15 }}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <h3 className="text-white font-semibold text-lg mb-4">Quick actions</h3>
              <div className="space-y-2">
                <a href="/my-orders" className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#0d0f1a] hover:bg-[#0d0f1a]/70 border border-[#2d2d4e] transition-colors group">
                  <div className="flex items-center gap-3">
                    <Package className="w-5 h-5 text-indigo-400" />
                    <div>
                      <div className="text-white font-medium text-sm">View my orders</div>
                      <div className="text-slate-500 text-xs">
                        {state.stats.totalOrders === 0
                          ? 'Track rebuild progress'
                          : `${state.stats.totalOrders} order${state.stats.totalOrders === 1 ? '' : 's'}, ${state.stats.activeOrders} active`}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 group-hover:translate-x-0.5 transition-all" />
                </a>
                {state.profile.isAdmin && (
                  <a href="/admin/orders" className="flex items-center justify-between gap-3 p-4 rounded-lg bg-[#0d0f1a] hover:bg-[#0d0f1a]/70 border border-[#2d2d4e] transition-colors group">
                    <div className="flex items-center gap-3">
                      <Crown className="w-5 h-5 text-fuchsia-400" />
                      <div>
                        <div className="text-white font-medium text-sm">Admin panel</div>
                        <div className="text-slate-500 text-xs">Manage all orders and credentials</div>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-fuchsia-400 group-hover:translate-x-0.5 transition-all" />
                  </a>
                )}
                <button
                  onClick={() => void handleSignOut()}
                  className="w-full flex items-center justify-between gap-3 p-4 rounded-lg bg-[#0d0f1a] hover:bg-red-500/5 border border-[#2d2d4e] hover:border-red-500/30 transition-colors group text-left"
                >
                  <div className="flex items-center gap-3">
                    <LogOut className="w-5 h-5 text-slate-400 group-hover:text-red-400 transition-colors" />
                    <div>
                      <div className="text-white font-medium text-sm">Sign out</div>
                      <div className="text-slate-500 text-xs">End your session on this device</div>
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-red-400 group-hover:translate-x-0.5 transition-all" />
                </button>
              </div>
            </motion.div>

            {/* Audit history */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
                <div>
                  <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-indigo-400" /> Audit history
                  </h3>
                  <p className="text-slate-500 text-xs mt-0.5">
                    {auditTotal.all === 0
                      ? 'You haven\u2019t run any audits yet.'
                      : `${auditTotal.all} total \u00b7 ${auditTotal.single} single-page \u00b7 ${auditTotal.site} site audit${auditTotal.site === 1 ? '' : 's'}`}
                  </p>
                </div>
                <button
                  onClick={() => void loadAudits()}
                  className="text-slate-500 hover:text-slate-300 transition-colors p-1.5 rounded-lg"
                  aria-label="Refresh audits"
                >
                  <RefreshCw className={`w-4 h-4 ${auditsLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {auditsLoading && audits.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading audits&hellip;
                </div>
              ) : audits.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-[#2d2d4e] rounded-lg">
                  <Globe2 className="w-8 h-8 text-slate-600 mx-auto mb-3" />
                  <p className="text-slate-400 text-sm font-medium">No audits yet</p>
                  <p className="text-slate-600 text-xs mt-1 mb-4">Run your first scan to start building your history.</p>
                  <a href="/#hero-input"
                    className="inline-flex items-center gap-2 h-9 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold transition-colors">
                    Run a scan <ArrowRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              ) : (
                <div className="space-y-2">
                  {audits.map((a, idx) => {
                    // Find a prior single-page audit of the SAME URL — required
                    // for a meaningful diff. Site audits aren't comparable here
                    // (no overall score on a per-page basis exposed in the list).
                    // We look at later items in the array because `audits` is
                    // sorted newest-first by the API.
                    const normalise = (u: string) => u.toLowerCase().replace(/\/$/, '');
                    const priorIndex = a.kind === 'single'
                      ? audits.findIndex((x, j) => j > idx && x.kind === 'single' && normalise(x.url) === normalise(a.url))
                      : -1;
                    const prior = priorIndex >= 0 ? audits[priorIndex] : null;
                    return (
                    <div
                      key={`${a.kind}-${a.id}`}
                      className="rounded-lg bg-[#0d0f1a] border border-[#2d2d4e] hover:border-indigo-500/40 transition-all group"
                    >
                      <a
                        href={a.reportUrl}
                        className="flex items-center justify-between gap-3 p-3"
                      >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                          style={{ background: a.kind === 'site' ? 'rgba(167,99,241,0.12)' : 'rgba(99,102,241,0.12)',
                                   border: `1px solid ${a.kind === 'site' ? 'rgba(167,99,241,0.3)' : 'rgba(99,102,241,0.3)'}` }}>
                          {a.kind === 'site' ? <Globe2 className="w-4 h-4 text-fuchsia-400" /> : <BarChart3 className="w-4 h-4 text-indigo-400" />}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-white text-sm font-medium truncate flex items-center gap-2">
                            {a.url}
                            {a.kind === 'site' && a.pagesAudited && (
                              <span className="text-[10px] text-fuchsia-400 bg-fuchsia-500/10 border border-fuchsia-500/20 px-1.5 py-0.5 rounded shrink-0">
                                {a.pagesAudited} pages
                              </span>
                            )}
                          </div>
                          <div className="text-slate-500 text-xs mt-0.5">
                            {relTime(a.scannedAt)}
                            {a.expiresAt && ` \u00b7 expires ${fmtDate(a.expiresAt)}`}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        {a.kind === 'single' && a.overallScore != null && (
                          <div className="text-right">
                            <div className={`text-xl font-bold tabular-nums ${scoreColor(a.overallScore)}`}>{a.overallScore}</div>
                            <div className="text-[9px] text-slate-600 uppercase tracking-wider">score</div>
                          </div>
                        )}
                        <ExternalLink className="w-4 h-4 text-slate-600 group-hover:text-indigo-400 transition-colors" />
                      </div>
                      </a>
                      {prior && (
                        <a
                          href={`/audit-compare?prev=${encodeURIComponent(prior.id)}&curr=${encodeURIComponent(a.id)}`}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium border-t border-[#2d2d4e] hover:bg-[#1a1a2e] transition-colors"
                          style={{ color: '#a5b4fc' }}
                        >
                          <span>
                            Compare with audit from {relTime(prior.scannedAt)}
                            {prior.overallScore != null && a.overallScore != null && (
                              <span className="ml-2" style={{ color: a.overallScore > prior.overallScore ? '#86efac' : a.overallScore < prior.overallScore ? '#fca5a5' : '#94a3b8' }}>
                                {a.overallScore > prior.overallScore ? '+' : ''}{a.overallScore - prior.overallScore}
                              </span>
                            )}
                          </span>
                          <ArrowRight className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* Active sessions */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.22 }}
              className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
            >
              <div className="flex items-center justify-between mb-5 flex-wrap gap-2">
                <div>
                  <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                    <Activity className="w-4 h-4 text-indigo-400" /> Active sessions
                  </h3>
                  <p className="text-slate-500 text-xs mt-0.5">
                    Devices currently signed into your account.
                  </p>
                </div>
                <button
                  onClick={() => void loadSessions()}
                  className="text-slate-500 hover:text-slate-300 transition-colors p-1.5 rounded-lg"
                  aria-label="Refresh sessions"
                >
                  <RefreshCw className={`w-4 h-4 ${sessionsLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>

              {sessionsLoading && sessions.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                  Loading sessions&hellip;
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-slate-500 text-sm text-center py-4">No active sessions found.</p>
              ) : (
                <div className="space-y-2">
                  {sessions.map(s => {
                    const Icon = s.ua.device === 'mobile' ? Smartphone : s.ua.device === 'tablet' ? Tablet : Monitor;
                    return (
                      <div
                        key={s.id}
                        className={`flex items-center justify-between gap-3 p-3 rounded-lg border ${
                          s.current
                            ? 'bg-indigo-500/5 border-indigo-500/30'
                            : 'bg-[#0d0f1a] border-[#2d2d4e]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-9 h-9 rounded-lg bg-[#1a1a2e] border border-[#2d2d4e] flex items-center justify-center shrink-0">
                            <Icon className="w-4 h-4 text-indigo-400" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-white text-sm font-medium flex items-center gap-2 flex-wrap">
                              {s.ua.browser} on {s.ua.os}
                              {s.current && (
                                <span className="text-[10px] text-green-400 bg-green-500/10 border border-green-500/30 px-1.5 py-0.5 rounded">
                                  This device
                                </span>
                              )}
                            </div>
                            <div className="text-slate-500 text-xs mt-0.5">
                              {s.ipAddress ?? 'Unknown IP'} \u00b7 last active {relTime(s.updatedAt)}
                            </div>
                          </div>
                        </div>
                        {!s.current && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => void revokeSession(s.id)}
                            disabled={revokingId === s.id}
                            className="h-8 px-3 text-xs border-[#2d2d4e] text-slate-400 hover:text-red-400 hover:border-red-500/30 bg-[#0d0f1a] shrink-0"
                          >
                            {revokingId === s.id ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Revoke'}
                          </Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>

            {/* Danger zone */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.26 }}
              className="bg-red-500/[0.02] border border-red-500/20 rounded-xl p-6 sm:p-8"
            >
              <h3 className="text-white font-semibold text-lg flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-red-400" /> Danger zone
              </h3>
              <p className="text-slate-400 text-sm mt-1.5 mb-5">
                Permanently delete your account and all associated sessions. Your existing
                orders will remain in our system for legal and accounting purposes.
              </p>
              <Button
                onClick={() => { setDeleteOpen(true); setDeleteConfirm(''); setDeleteErr(null); }}
                variant="outline"
                className="border-red-500/30 text-red-400 hover:bg-red-500/10 hover:text-red-300 bg-transparent"
                disabled={state.profile.isAdmin}
                title={state.profile.isAdmin ? 'Admin accounts cannot be self-deleted.' : ''}
              >
                <Trash2 className="w-4 h-4 mr-2" /> Delete my account
              </Button>
              {state.profile.isAdmin && (
                <p className="text-slate-600 text-xs mt-2">
                  Admin accounts cannot be self-deleted. Ask another admin to remove the role first.
                </p>
              )}
            </motion.div>

            <p className="text-center text-xs text-slate-600 mt-4">
              Need help? Email{' '}
              <a href="mailto:admin@scanoraai.com" className="text-indigo-400 hover:underline">admin@scanoraai.com</a>
            </p>
          </div>
        )}

        {/* Delete account confirm */}
        <AlertDialog open={deleteOpen} onOpenChange={open => { if (!open) { setDeleteOpen(false); setDeleteConfirm(''); setDeleteErr(null); } }}>
          <AlertDialogContent className="bg-[#1a1a2e] border-red-500/30 text-white">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-red-400" /> Delete account
              </AlertDialogTitle>
              <AlertDialogDescription className="text-slate-400 text-sm">
                This will permanently delete your user account, all sessions, and any saved
                preferences. Past orders will remain in our system for legal and accounting purposes.
                <br /><br />
                Type <span className="font-mono text-red-300">{state.kind === 'ok' ? state.profile.email : ''}</span>
                {' '}to confirm.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder={state.kind === 'ok' ? state.profile.email : 'your email'}
              className="bg-[#0d0f1a] border-[#2d2d4e] text-white placeholder:text-slate-600"
            />
            {deleteErr && (
              <p className="text-red-400 text-xs flex items-center gap-1.5 -mt-2">
                <AlertCircle className="w-3.5 h-3.5" /> {deleteErr}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel className="bg-[#0d0f1a] border-[#2d2d4e] text-slate-300 hover:bg-[#252544]">
                Cancel
              </AlertDialogCancel>
              <AlertDialogAction
                onClick={(e) => { e.preventDefault(); void handleDeleteAccount(); }}
                disabled={deleting || (state.kind === 'ok' && deleteConfirm !== state.profile.email)}
                className="bg-red-600 hover:bg-red-500 text-white"
              >
                {deleting ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Trash2 className="w-4 h-4 mr-2" />}
                Permanently delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, iconColor, label, value }: {
  icon: React.ComponentType<{ className?: string }>;
  iconColor: string;
  label: string;
  value: number;
}) {
  return (
    <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-5">
      <div className={`flex items-center gap-2 ${iconColor} mb-2`}>
        <Icon className="w-4 h-4" />
        <span className="text-xs font-medium uppercase tracking-wide">{label}</span>
      </div>
      <div className="text-white text-3xl font-bold">{value}</div>
    </div>
  );
}
