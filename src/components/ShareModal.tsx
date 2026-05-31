/**
 * ShareModal
 *
 * Reports are session-only (no backend persistence).
 * The share link points to the homepage pre-filled with the audited domain
 * so recipients can run their own free audit. A formatted text summary is
 * also provided for copy/paste into Slack, email, or docs.
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Link2, Copy, CheckCheck, ExternalLink, Twitter,
  Linkedin, Mail, Globe, Clock, AlertCircle, Info,
} from 'lucide-react';
import type { AuditReport } from '@/lib/ai-engine';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Build a shareable homepage URL pre-filled with the audited domain */
function buildShareUrl(report: AuditReport): string {
  const base = typeof window !== 'undefined' ? window.location.origin : '';
  return `${base}/?ref=share&site=${encodeURIComponent(report.domain)}`;
}

/** Build a plain-text summary suitable for copy/paste */
function buildTextSummary(report: AuditReport): string {
  const displayUrl = report.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const mediumCount = report.signals.filter(s => s.severity === 'Medium').length;
  return [
    `Website Audit Report — ${displayUrl}`,
    `Overall Score: ${report.scores.overall}/100 (Grade ${report.grades.overall})`,
    `SEO: ${report.scores.seo}  Performance: ${report.scores.performance}  UX: ${report.scores.ux}  Design: ${report.scores.design}`,
    `Critical issues: ${report.metrics.criticalCount}  Medium: ${mediumCount}`,
    ``,
    `Run a free audit at ${typeof window !== 'undefined' ? window.location.origin : 'scanoraai.com'}`,
  ].join('\n');
}

// ─── Types ────────────────────────────────────────────────────────────────────
interface Props {
  open: boolean;
  onClose: () => void;
  report: AuditReport;
  /**
   * When provided, this is the canonical persistent /report/:id URL.
   * Takes priority over the generated homepage pre-fill URL.
   */
  persistentUrl?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────
export default function ShareModal({ open, onClose, report, persistentUrl }: Props) {
  const [copied, setCopied] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [activeTab, setActiveTab] = useState<'link' | 'social'>('link');

  const shareUrl    = persistentUrl ?? buildShareUrl(report);
  const isPersistent = !!persistentUrl;
  const textSummary = buildTextSummary(report);
  const displayUrl  = report.url.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const scoreColor  = report.scores.overall >= 80 ? '#10b981' : report.scores.overall >= 60 ? '#f59e0b' : '#ef4444';

  useEffect(() => {
    if (open) { setCopied(false); setCopiedSummary(false); setActiveTab('link'); }
  }, [open]);

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open, onClose]);

  function legacyCopy(text: string, onDone: () => void) {
    try {
      const el = document.createElement('textarea');
      el.value = text;
      el.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
      onDone();
    } catch { /* silent */ }
  }

  function handleCopy() {
    const done = () => { setCopied(true); setTimeout(() => setCopied(false), 2500); };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).then(done).catch(() => legacyCopy(shareUrl, done));
    } else { legacyCopy(shareUrl, done); }
  }

  function handleCopySummary() {
    const done = () => { setCopiedSummary(true); setTimeout(() => setCopiedSummary(false), 2500); };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(textSummary).then(done).catch(() => legacyCopy(textSummary, done));
    } else { legacyCopy(textSummary, done); }
  }

  const tweetText   = encodeURIComponent(`Just ran a free AI audit on ${displayUrl} — scored ${report.scores.overall}/100. ${report.metrics.criticalCount} critical issues found. Run yours free:`);
  const twitterUrl  = `https://x.com/intent/tweet?text=${tweetText}&url=${encodeURIComponent(shareUrl)}`;
  const linkedInUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`;
  const mailSubject = encodeURIComponent(`Website Audit Report: ${displayUrl}`);
  const mailBody    = encodeURIComponent(`Hi,\n\nI ran a free AI audit on ${report.url} and wanted to share the results.\n\n${textSummary}\n\nRun your own free audit at ${shareUrl}`);
  const mailUrl     = `mailto:?subject=${mailSubject}&body=${mailBody}`;

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="share-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            style={{ position: 'fixed', inset: 0, zIndex: 50, background: 'rgba(0,0,0,0.65)', backdropFilter: 'blur(4px)' }}
          />

          {/* Modal */}
          <motion.div
            key="share-modal"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            style={{ position: 'fixed', inset: 0, zIndex: 51, display: 'flex', alignItems: 'flex-start', justifyContent: 'center', padding: '16px', pointerEvents: 'none', overflowY: 'auto' }}
          >
            <div
              onClick={e => e.stopPropagation()}
              role="dialog"
              aria-modal="true"
              aria-labelledby="share-modal-title"
              style={{ pointerEvents: 'auto', width: '100%', maxWidth: 480, background: '#13151f', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 16, overflow: 'hidden', boxShadow: '0 24px 64px rgba(0,0,0,0.6)', display: 'flex', flexDirection: 'column', margin: 'auto' }}
            >
              {/* Header */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid rgba(99,102,241,0.1)', background: 'rgba(99,102,241,0.04)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div style={{ width: 32, height: 32, borderRadius: 8, background: 'linear-gradient(135deg, #6366f1, #a763f1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Link2 size={14} color="white" />
                  </div>
                  <div>
                    <p id="share-modal-title" style={{ margin: 0, fontSize: 14, fontWeight: 700, color: '#f1f5f9' }}>Share Results</p>
                    <p style={{ margin: 0, fontSize: 11, color: '#64748b' }}>Share your audit findings</p>
                  </div>
                </div>
                <button onClick={onClose} aria-label="Close share dialog" style={{ width: 28, height: 28, borderRadius: 6, border: 'none', background: 'rgba(255,255,255,0.06)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#64748b' }}>
                  <X size={14} />
                </button>
              </div>

              {/* Scrollable body */}
              <div>

              {/* Report summary strip */}
              <div style={{ margin: '16px 20px 0', padding: '12px 14px', background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.12)', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, flexShrink: 0, background: `${scoreColor}12`, border: `1.5px solid ${scoreColor}30`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                  <span style={{ fontSize: 16, fontWeight: 800, color: scoreColor, lineHeight: 1, fontFamily: 'monospace' }}>{report.scores.overall}</span>
                  <span style={{ fontSize: 8, color: '#64748b' }}>/100</span>
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#e2e8f0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{report.pageTitle ?? displayUrl}</p>
                  <p style={{ margin: 0, fontSize: 11, color: '#64748b', fontFamily: 'monospace' }}>{displayUrl}</p>
                </div>
                <div style={{ flexShrink: 0, textAlign: 'right' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 2 }}>
                    <AlertCircle size={10} color="#ef4444" />
                    <span style={{ fontSize: 10, color: '#ef4444', fontWeight: 600 }}>{report.metrics.criticalCount} critical</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    <Clock size={10} color="#64748b" />
                    <span style={{ fontSize: 10, color: '#64748b' }}>{new Date(report.scannedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              </div>

              {/* Session note */}
              <div style={{ margin: '10px 20px 0', padding: '8px 12px', background: isPersistent ? 'rgba(16,185,129,0.05)' : 'rgba(245,158,11,0.05)', border: `1px solid ${isPersistent ? 'rgba(16,185,129,0.18)' : 'rgba(245,158,11,0.18)'}`, borderRadius: 8, display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                <Info size={11} color={isPersistent ? '#10b981' : '#f59e0b'} style={{ flexShrink: 0, marginTop: 1 }} />
                <p style={{ margin: 0, fontSize: 10, color: '#94a3b8', lineHeight: 1.5 }}>
                  {isPersistent
                    ? 'This is a permanent link — anyone with it can view the full report at any time.'
                    : 'Reports are session-only and not stored on a server. Share the link below so recipients can run their own free audit, or copy the text summary to paste anywhere.'}
                </p>
              </div>

              {/* Tabs */}
              <div style={{ display: 'flex', gap: 0, padding: '12px 20px 0', borderBottom: '1px solid rgba(99,102,241,0.1)' }}>
                {([{ id: 'link', label: 'Share Link', icon: Link2 }, { id: 'social', label: 'Social', icon: Globe }] as const).map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', fontSize: 12, fontWeight: 600, border: 'none', background: 'transparent', cursor: 'pointer', color: activeTab === tab.id ? '#e2e8f0' : '#64748b', borderBottom: activeTab === tab.id ? '2px solid #6366f1' : '2px solid transparent', marginBottom: -1, transition: 'color 0.15s' }}>
                    <tab.icon size={12} />{tab.label}
                  </button>
                ))}
              </div>

              {/* Tab content */}
              <div style={{ padding: '16px 20px 20px' }}>

                {/* ── Link tab ── */}
                {activeTab === 'link' && (
                  <div>
                    <p style={{ margin: '0 0 10px', fontSize: 11, color: '#64748b' }}>
                      {isPersistent
                        ? 'Permanent link — anyone with this URL can view the full report.'
                        : 'Share this link — recipients can audit the same site for free.'}
                    </p>

                    {/* URL row */}
                    <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(99,102,241,0.2)', borderRadius: 10, overflow: 'hidden', padding: 4 }}>
                      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px', minWidth: 0 }}>
                        <Link2 size={12} color="#6366f1" style={{ flexShrink: 0 }} />
                        <span style={{ fontSize: 11, color: '#94a3b8', fontFamily: 'monospace', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>{shareUrl}</span>
                      </div>
                      <motion.button onClick={handleCopy} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '8px 14px', borderRadius: 7, border: 'none', background: copied ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #6366f1, #a763f1)', color: 'white', fontSize: 11, fontWeight: 700, cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s' }}>
                        {copied ? <CheckCheck size={12} /> : <Copy size={12} />}
                        {copied ? 'Copied!' : 'Copy'}
                      </motion.button>
                    </div>

                    {/* Text summary */}
                    <div style={{ marginTop: 12 }}>
                      <p style={{ margin: '0 0 6px', fontSize: 11, color: '#64748b' }}>Or copy a text summary to paste in Slack, email, or a doc:</p>
                      <div style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(99,102,241,0.15)', borderRadius: 8, padding: '10px 12px', fontFamily: 'monospace', fontSize: 10, color: '#64748b', lineHeight: 1.6, whiteSpace: 'pre-wrap', wordBreak: 'break-word', maxHeight: 100, overflow: 'hidden' }}>
                        {textSummary}
                      </div>
                      <motion.button onClick={handleCopySummary} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.98 }} style={{ marginTop: 6, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, padding: '8px 14px', borderRadius: 8, border: '1px solid rgba(99,102,241,0.2)', background: copiedSummary ? 'rgba(16,185,129,0.08)' : 'rgba(99,102,241,0.06)', color: copiedSummary ? '#10b981' : '#818cf8', fontSize: 11, fontWeight: 600, cursor: 'pointer', transition: 'all 0.2s' }}>
                        {copiedSummary ? <CheckCheck size={12} /> : <Copy size={12} />}
                        {copiedSummary ? 'Summary copied!' : 'Copy text summary'}
                      </motion.button>
                    </div>
                  </div>
                )}

                {/* ── Social tab ── */}
                {activeTab === 'social' && (
                  <div>
                    <p style={{ margin: '0 0 12px', fontSize: 11, color: '#64748b' }}>
                      Share your score and invite others to audit their sites.
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>

                      {/* Twitter / X */}
                      <a href={twitterUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, textDecoration: 'none', background: 'rgba(29,161,242,0.06)', border: '1px solid rgba(29,161,242,0.2)', transition: 'background 0.15s' }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: 'rgba(29,161,242,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Twitter size={15} color="#1da1f2" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>Share on X / Twitter</p>
                          <p style={{ margin: 0, fontSize: 10, color: '#64748b' }}>Post your score and invite followers to audit their sites</p>
                        </div>
                        <ExternalLink size={11} color="#64748b" />
                      </a>

                      {/* LinkedIn */}
                      <a href={linkedInUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, textDecoration: 'none', background: 'rgba(10,102,194,0.06)', border: '1px solid rgba(10,102,194,0.2)', transition: 'background 0.15s' }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: 'rgba(10,102,194,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Linkedin size={15} color="#0a66c2" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>Share on LinkedIn</p>
                          <p style={{ margin: 0, fontSize: 10, color: '#64748b' }}>Share with your professional network</p>
                        </div>
                        <ExternalLink size={11} color="#64748b" />
                      </a>

                      {/* Email */}
                      <a href={mailUrl} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 10, textDecoration: 'none', background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.18)', transition: 'background 0.15s' }}>
                        <div style={{ width: 32, height: 32, borderRadius: 8, flexShrink: 0, background: 'rgba(16,185,129,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Mail size={15} color="#10b981" />
                        </div>
                        <div style={{ flex: 1 }}>
                          <p style={{ margin: '0 0 2px', fontSize: 12, fontWeight: 600, color: '#e2e8f0' }}>Send via Email</p>
                          <p style={{ margin: 0, fontSize: 10, color: '#64748b' }}>Email the summary to a client or colleague</p>
                        </div>
                        <ExternalLink size={11} color="#64748b" />
                      </a>
                    </div>
                  </div>
                )}
              </div>
              </div>{/* end scrollable body */}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
