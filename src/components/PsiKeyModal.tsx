/**
 * PsiKeyModal — Optional PageSpeed Insights API key configuration
 *
 * Stores the key in localStorage so it persists across sessions.
 * The key is sent with every audit request and forwarded to the PSI API,
 * raising the daily quota from ~400 (keyless) to 25,000 requests.
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Key, ExternalLink, CheckCircle, AlertCircle, Trash2 } from 'lucide-react';

const LS_KEY = 'scanora_psi_api_key';

export function getPsiApiKey(): string | null {
  try {
    return localStorage.getItem(LS_KEY) || null;
  } catch {
    return null;
  }
}

interface Props {
  open: boolean;
  onClose: () => void;
}

export default function PsiKeyModal({ open, onClose }: Props) {
  const [value, setValue] = useState('');
  const [saved, setSaved] = useState(false);
  const [hasKey, setHasKey] = useState(false);

  useEffect(() => {
    if (open) {
      const existing = getPsiApiKey();
      setHasKey(!!existing);
      setValue(existing ?? '');
      setSaved(false);
    }
  }, [open]);

  function handleSave() {
    const trimmed = value.trim();
    if (!trimmed) return;
    try {
      localStorage.setItem(LS_KEY, trimmed);
      setHasKey(true);
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    } catch {
      // localStorage unavailable — silently ignore
    }
  }

  function handleRemove() {
    try {
      localStorage.removeItem(LS_KEY);
      setValue('');
      setHasKey(false);
    } catch {
      // ignore
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50"
            style={{ background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(6px)' }}
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 16 }}
            transition={{ duration: 0.25, ease: 'easeOut' as const }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div
              className="w-full max-w-md rounded-2xl border pointer-events-auto"
              style={{
                background: '#0d0f1a',
                borderColor: 'rgba(99,102,241,0.25)',
                boxShadow: '0 24px 80px rgba(0,0,0,0.6), 0 0 0 1px rgba(99,102,241,0.1)',
              }}
            >
              {/* Header */}
              <div
                className="flex items-center justify-between px-5 py-4 border-b"
                style={{ borderColor: 'rgba(99,102,241,0.12)' }}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className="w-7 h-7 rounded-lg flex items-center justify-center"
                    style={{ background: 'rgba(99,102,241,0.15)' }}
                  >
                    <Key size={13} style={{ color: '#818cf8' }} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-foreground">PageSpeed API Key</p>
                    <p className="text-xs text-muted-foreground">Optional — increases Lighthouse quota</p>
                  </div>
                </div>
                <button
                  onClick={onClose}
                  aria-label="Close settings"
                  className="w-7 h-7 rounded-lg flex items-center justify-center transition-colors"
                  style={{ color: '#64748b' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#94a3b8')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#64748b')}
                >
                  <X size={14} />
                </button>
              </div>

              {/* Body */}
              <div className="px-5 py-5 space-y-4">
                {/* Explanation */}
                <div
                  className="rounded-xl p-3.5 text-xs leading-relaxed"
                  style={{ background: 'rgba(99,102,241,0.06)', border: '1px solid rgba(99,102,241,0.15)', color: '#94a3b8' }}
                >
                  <p className="font-semibold mb-1" style={{ color: '#a5b4fc' }}>Why this exists</p>
                  <p>
                    Scanora uses Google PageSpeed Insights to fetch real Lighthouse scores. The free
                    keyless endpoint is limited to ~400 requests/day. Under heavy demo load this quota
                    can be exhausted, causing audits to fall back to estimated metrics.
                  </p>
                  <p className="mt-2">
                    Providing your own API key raises the limit to 25,000 requests/day and ensures
                    every audit returns verified Lighthouse data.
                  </p>
                </div>

                {/* Status badge */}
                {hasKey && (
                  <div
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                    style={{ background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.2)', color: '#10b981' }}
                  >
                    <CheckCircle size={12} />
                    API key configured — authenticated requests active
                  </div>
                )}

                {!hasKey && (
                  <div
                    className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold"
                    style={{ background: 'rgba(245,158,11,0.06)', border: '1px solid rgba(245,158,11,0.18)', color: '#f59e0b' }}
                  >
                    <AlertCircle size={12} />
                    No key configured — using keyless endpoint (~400 req/day)
                  </div>
                )}

                {/* Input */}
                <div>
                  <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
                    Google PageSpeed Insights API Key
                  </label>
                  <input
                    type="password"
                    value={value}
                    onChange={e => { setValue(e.target.value); setSaved(false); }}
                    onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && handleSave()}
                    placeholder="AIza..."
                    autoComplete="off"
                    spellCheck={false}
                    className="w-full rounded-xl px-3.5 py-2.5 text-sm font-mono outline-none transition-all"
                    style={{
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(99,102,241,0.25)',
                      color: '#e2e8f0',
                    }}
                    onFocus={e => (e.currentTarget.style.borderColor = 'rgba(99,102,241,0.6)')}
                    onBlur={e => (e.currentTarget.style.borderColor = 'rgba(99,102,241,0.25)')}
                  />
                </div>

                {/* Get key link */}
                <a
                  href="https://developers.google.com/speed/docs/insights/v5/get-started"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold transition-colors"
                  style={{ color: '#818cf8' }}
                  onMouseEnter={e => (e.currentTarget.style.color = '#a5b4fc')}
                  onMouseLeave={e => (e.currentTarget.style.color = '#818cf8')}
                >
                  <ExternalLink size={11} />
                  Get a free API key from Google Cloud Console
                </a>

                {/* Actions */}
                <div className="flex items-center gap-2 pt-1">
                  <motion.button
                    onClick={handleSave}
                    disabled={!value.trim() || saved}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-opacity"
                    style={{
                      background: saved ? 'rgba(16,185,129,0.8)' : 'linear-gradient(135deg, #6366F1, #a763f1)',
                      opacity: !value.trim() ? 0.5 : 1,
                    }}
                  >
                    {saved ? (
                      <><CheckCircle size={13} /> Saved</>
                    ) : (
                      <><Key size={13} /> Save Key</>
                    )}
                  </motion.button>

                  {hasKey && (
                    <button
                      onClick={handleRemove}
                      aria-label="Remove API key"
                      className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border transition-colors"
                      style={{ borderColor: 'rgba(239,68,68,0.25)', color: '#ef4444', background: 'rgba(239,68,68,0.06)' }}
                      onMouseEnter={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.12)')}
                      onMouseLeave={e => (e.currentTarget.style.background = 'rgba(239,68,68,0.06)')}
                    >
                      <Trash2 size={12} /> Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
