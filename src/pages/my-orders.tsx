/**
 * /my-orders — Customer order portal
 *
 * Logged-in customers see all of their paid orders, current fulfillment
 * status, and a progress timeline. Calls GET /api/my/orders.
 */
import { useEffect, useState } from 'react';
import { Helmet } from '@dr.pogodin/react-helmet';
import { motion } from 'motion/react';
import {
  Lock, CheckCircle, AlertCircle, Clock, Hammer, Sparkles,
  ExternalLink, Package, ArrowRight, RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

interface MyOrder {
  id: number;
  razorpayOrderId: string;
  siteUrl: string;
  tierName: string | null;
  amountPaid: number | null;
  currency: string | null;
  formattedAmount: string | null;
  status: 'awaiting_credentials' | 'in_progress' | 'delivered' | 'refunded';
  statusLabel: string;
  progressPercent: number;
  credentialsReceived: boolean;
  credentialsSubmittedAt: string | null;
  paidAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

type LoadState =
  | { kind: 'loading' }
  | { kind: 'unauthorized' }
  | { kind: 'error'; message: string }
  | { kind: 'ok'; orders: MyOrder[] };

function fmtDate(iso: string | null): string {
  if (!iso) return '—';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch { return iso; }
}

function ProgressTimeline({ order }: { order: MyOrder }) {
  // Build a 4-stage timeline: paid → credentials → in_progress → delivered.
  const stages = [
    { label: 'Payment received',     done: true,                                                    active: false },
    { label: 'Credentials submitted', done: order.credentialsReceived,                              active: order.status === 'awaiting_credentials' && !order.credentialsReceived },
    { label: 'Rebuild in progress',   done: order.status === 'in_progress' || order.status === 'delivered', active: order.status === 'in_progress' },
    { label: 'Delivered',             done: order.status === 'delivered',                          active: false },
  ];
  const Icons = [CheckCircle, Lock, Hammer, Sparkles];

  return (
    <div className="relative">
      <div className="flex items-start justify-between gap-2">
        {stages.map((stage, i) => {
          const Icon = Icons[i]!;
          return (
            <div key={i} className="flex-1 flex flex-col items-center text-center">
              <div
                className={[
                  'w-10 h-10 rounded-full flex items-center justify-center mb-2 border-2 transition-colors',
                  stage.done
                    ? 'bg-green-500/20 border-green-500 text-green-400'
                    : stage.active
                    ? 'bg-indigo-500/20 border-indigo-500 text-indigo-400 animate-pulse'
                    : 'bg-[#1a1a2e] border-[#2d2d4e] text-slate-600',
                ].join(' ')}
              >
                <Icon className="w-5 h-5" />
              </div>
              <div className={`text-xs font-medium ${stage.done || stage.active ? 'text-slate-200' : 'text-slate-500'}`}>
                {stage.label}
              </div>
            </div>
          );
        })}
      </div>
      {/* Connecting line behind icons */}
      <div className="absolute top-5 left-[12.5%] right-[12.5%] h-0.5 bg-[#2d2d4e] -z-10" />
      <div
        className="absolute top-5 left-[12.5%] h-0.5 bg-gradient-to-r from-green-500 to-indigo-500 -z-10 transition-all duration-500"
        style={{
          width: `${stages.filter(s => s.done).length === 0
            ? 0
            : (stages.filter(s => s.done).length - 1) / (stages.length - 1) * 75}%`,
        }}
      />
    </div>
  );
}

function statusBadgeClass(status: MyOrder['status']): string {
  switch (status) {
    case 'awaiting_credentials':
      return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
    case 'in_progress':
      return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
    case 'delivered':
      return 'bg-green-500/10 text-green-400 border-green-500/30';
    case 'refunded':
      return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
  }
}

export default function MyOrdersPage() {
  const [state, setState] = useState<LoadState>({ kind: 'loading' });

  async function load() {
    setState({ kind: 'loading' });
    try {
      const res = await fetch('/api/my/orders', { credentials: 'include' });
      if (res.status === 401) {
        setState({ kind: 'unauthorized' });
        return;
      }
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        setState({ kind: 'error', message: body.error || `Request failed (${res.status}).` });
        return;
      }
      const body = await res.json() as { orders: MyOrder[] };
      setState({ kind: 'ok', orders: body.orders ?? [] });
    } catch (err) {
      setState({ kind: 'error', message: err instanceof Error ? err.message : 'Network error.' });
    }
  }

  useEffect(() => { void load(); }, []);

  return (
    <div className="min-h-screen bg-[#0d0f1a] py-12 px-4">
      <Helmet>
        <title>My Orders — ScanoraAI</title>
        <meta name="robots" content="noindex" />
      </Helmet>

      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 flex-wrap gap-4">
          <div>
            <h1 className="text-3xl font-bold text-white flex items-center gap-3">
              <Package className="w-7 h-7 text-indigo-400" />
              My Orders
            </h1>
            <p className="text-slate-400 mt-1 text-sm">Track the progress of your site rebuild requests.</p>
          </div>
          <Button
            variant="outline"
            onClick={() => void load()}
            disabled={state.kind === 'loading'}
            className="border-[#2d2d4e] bg-[#1a1a2e] text-slate-300 hover:bg-[#22223a] hover:text-white"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${state.kind === 'loading' ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Body */}
        {state.kind === 'loading' && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-12 text-center">
            <div className="w-8 h-8 border-2 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-slate-400 text-sm">Loading your orders…</p>
          </div>
        )}

        {state.kind === 'unauthorized' && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-10 text-center">
            <div className="w-16 h-16 rounded-full bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8 text-indigo-400" />
            </div>
            <h2 className="text-white text-xl font-bold mb-2">Sign in to view your orders</h2>
            <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Log in with the email you used at checkout to see your rebuild progress, payment history, and credential status.
            </p>
            <a
              href="/login"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors"
            >
              Sign in <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        )}

        {state.kind === 'error' && (
          <div className="bg-red-500/5 border border-red-500/20 rounded-xl p-6 flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 mt-0.5 shrink-0" />
            <div>
              <p className="text-red-300 font-medium">Couldn't load your orders</p>
              <p className="text-red-400/80 text-sm mt-1">{state.message}</p>
            </div>
          </div>
        )}

        {state.kind === 'ok' && state.orders.length === 0 && (
          <div className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-500/10 flex items-center justify-center mx-auto mb-4">
              <Package className="w-8 h-8 text-slate-500" />
            </div>
            <h2 className="text-white text-xl font-bold mb-2">No orders yet</h2>
            <p className="text-slate-400 text-sm mb-6 max-w-md mx-auto">
              Once you book a Starter or Full Rebuild, you'll see it here with live status updates.
            </p>
            <a
              href="/pricing"
              className="inline-flex items-center gap-2 h-11 px-6 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition-colors"
            >
              View pricing <ArrowRight className="w-4 h-4" />
            </a>
          </div>
        )}

        {state.kind === 'ok' && state.orders.length > 0 && (
          <div className="space-y-6">
            {state.orders.map((order, i) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="bg-[#1a1a2e] border border-[#2d2d4e] rounded-xl p-6 sm:p-8"
              >
                {/* Top row: tier + status + amount */}
                <div className="flex items-start justify-between gap-4 flex-wrap mb-5">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <h2 className="text-white text-lg font-bold">
                        {order.tierName ?? 'Site rebuild'}
                      </h2>
                      <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border ${statusBadgeClass(order.status)}`}>
                        <Clock className="w-3 h-3" />
                        {order.statusLabel}
                      </span>
                    </div>
                    <p className="text-slate-400 text-sm mt-1 flex items-center gap-1.5">
                      <ExternalLink className="w-3.5 h-3.5" />
                      <a href={order.siteUrl.startsWith('http') ? order.siteUrl : `https://${order.siteUrl}`} target="_blank" rel="noopener noreferrer" className="hover:text-indigo-400 truncate max-w-[280px]">
                        {order.siteUrl}
                      </a>
                    </p>
                  </div>
                  <div className="text-right">
                    {order.formattedAmount && (
                      <div className="text-white font-bold text-lg">{order.formattedAmount}</div>
                    )}
                    <div className="text-slate-500 text-xs mt-0.5">
                      Paid {fmtDate(order.paidAt)}
                    </div>
                  </div>
                </div>

                {/* Timeline */}
                <div className="bg-[#0d0f1a] border border-[#2d2d4e] rounded-lg p-5 mb-4">
                  <ProgressTimeline order={order} />
                </div>

                {/* Action area depending on status */}
                {order.status === 'awaiting_credentials' && !order.credentialsReceived && (
                  <div className="bg-amber-500/5 border border-amber-500/20 rounded-lg p-4 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-amber-300 text-sm font-medium">Action needed: send site access</p>
                      <p className="text-amber-400/80 text-xs mt-1">
                        We can't start the rebuild until you submit your hosting credentials.
                      </p>
                    </div>
                    <a
                      href={`/credentials?order=${encodeURIComponent(order.razorpayOrderId)}`}
                      className="shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-amber-500 hover:bg-amber-400 text-amber-950 font-semibold text-xs transition-colors"
                    >
                      Submit now <ArrowRight className="w-3.5 h-3.5" />
                    </a>
                  </div>
                )}

                {order.credentialsReceived && order.status === 'awaiting_credentials' && (
                  <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
                    <CheckCircle className="w-4 h-4 text-green-400 shrink-0" />
                    <p className="text-green-300 text-sm">
                      Credentials received {fmtDate(order.credentialsSubmittedAt)}. Our team will start work shortly.
                    </p>
                  </div>
                )}

                {order.status === 'in_progress' && (
                  <div className="bg-indigo-500/5 border border-indigo-500/20 rounded-lg p-4 flex items-center gap-3">
                    <Hammer className="w-4 h-4 text-indigo-400 shrink-0" />
                    <p className="text-indigo-300 text-sm">
                      Our team is rebuilding your site. We'll email you when it's ready for review.
                    </p>
                  </div>
                )}

                {order.status === 'delivered' && (
                  <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-4 flex items-center gap-3">
                    <Sparkles className="w-4 h-4 text-green-400 shrink-0" />
                    <p className="text-green-300 text-sm">
                      Delivered {fmtDate(order.deliveredAt)}. Check your email for the handover details.
                    </p>
                  </div>
                )}

                {order.status === 'refunded' && (
                  <div className="bg-slate-500/5 border border-slate-500/20 rounded-lg p-4 flex items-center gap-3">
                    <AlertCircle className="w-4 h-4 text-slate-400 shrink-0" />
                    <p className="text-slate-300 text-sm">
                      This order was refunded. If you have questions, email{' '}
                      <a href="mailto:admin@scanoraai.com" className="text-indigo-400 hover:underline">admin@scanoraai.com</a>.
                    </p>
                  </div>
                )}

                {/* Footer meta */}
                <div className="mt-4 pt-4 border-t border-[#2d2d4e] flex items-center justify-between text-xs text-slate-500 flex-wrap gap-2">
                  <span>Order #{order.id}</span>
                  <span className="font-mono">{order.razorpayOrderId}</span>
                  <span>Last updated {fmtDate(order.updatedAt)}</span>
                </div>
              </motion.div>
            ))}
          </div>
        )}

        {/* Support */}
        <p className="text-center text-xs text-slate-600 mt-10">
          Need help with an order? Email{' '}
          <a href="mailto:admin@scanoraai.com" className="text-indigo-400 hover:underline">admin@scanoraai.com</a>
        </p>
      </div>
    </div>
  );
}
