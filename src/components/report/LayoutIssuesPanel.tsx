/**
 * LayoutIssuesPanel — CLS-causing elements + render-blocking resources.
 *
 * Two collapsible sub-panels in one card. Both are "proof-of-work" signals
 * that show the user exactly what Lighthouse found, not generic advice.
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, ChevronUp, AlertTriangle, Zap, Code2 } from 'lucide-react';
import type { AuditReport } from '@/lib/ai-engine';

interface Props {
  clsElements?: AuditReport['clsElements'];
  siteFacts?: AuditReport['siteFacts'];
  clsScore: string; // e.g. "0.12"
}

function SubPanel({
  title,
  subtitle,
  icon,
  iconColor,
  badgeText,
  badgeColor,
  children,
  defaultOpen,
}: {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconColor: string;
  badgeText: string;
  badgeColor: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen ?? false);
  return (
    <div className="border-b last:border-b-0" style={{ borderColor: 'rgba(255,255,255,0.05)' }}>
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-white/[0.015]"
        aria-expanded={open}
      >
        <div
          className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
          style={{ background: `${iconColor}15` }}
        >
          {icon}
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-foreground">{title}</p>
          <p className="text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <span
          className="text-[10px] font-bold px-2 py-0.5 rounded-full flex-shrink-0"
          style={{
            background: `${badgeColor}12`,
            border: `1px solid ${badgeColor}30`,
            color: badgeColor,
          }}
        >
          {badgeText}
        </span>
        {open ? (
          <ChevronUp size={14} style={{ color: '#64748b', flexShrink: 0 }} />
        ) : (
          <ChevronDown size={14} style={{ color: '#64748b', flexShrink: 0 }} />
        )}
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function LayoutIssuesPanel({ clsElements, siteFacts, clsScore }: Props) {
  const hasClsElements = clsElements && clsElements.length > 0;
  const renderBlocking = siteFacts?.renderBlocking;
  const hasRenderBlocking =
    renderBlocking &&
    (renderBlocking.stylesheets > 0 || renderBlocking.blockingScripts > 0);

  if (!hasClsElements && !hasRenderBlocking) return null;

  const clsNum = parseFloat(clsScore);
  const clsBadgeColor = clsNum > 0.25 ? '#ef4444' : clsNum > 0.1 ? '#f59e0b' : '#10b981';

  const totalBlocking =
    (renderBlocking?.stylesheets ?? 0) + (renderBlocking?.blockingScripts ?? 0);
  const blockingColor = totalBlocking > 5 ? '#ef4444' : totalBlocking > 2 ? '#f59e0b' : '#f59e0b';

  return (
    <div
      className="rounded-2xl border overflow-hidden"
      style={{
        borderColor: 'rgba(99,102,241,0.15)',
        background: 'rgba(255,255,255,0.01)',
      }}
    >
      {/* Card header */}
      <div
        className="px-5 py-3 border-b flex items-center gap-2"
        style={{
          borderColor: 'rgba(99,102,241,0.1)',
          background: 'rgba(99,102,241,0.04)',
        }}
      >
        <Zap size={14} style={{ color: '#6366F1' }} />
        <span className="text-sm font-bold text-foreground">Layout &amp; Render Issues</span>
        <span className="ml-auto text-xs text-muted-foreground">
          Directly from Lighthouse audit
        </span>
      </div>

      {/* CLS elements sub-panel */}
      {hasClsElements && (
        <SubPanel
          title="Cumulative Layout Shift (CLS) Elements"
          subtitle={`${clsElements.length} element${clsElements.length !== 1 ? 's' : ''} causing layout shifts · CLS score: ${clsScore}`}
          icon={<AlertTriangle size={13} style={{ color: '#f59e0b' }} />}
          iconColor="#f59e0b"
          badgeText={`CLS ${clsScore}`}
          badgeColor={clsBadgeColor}
          defaultOpen={clsNum > 0.1}
        >
          <div className="space-y-2">
            <p className="text-xs text-muted-foreground mb-3 leading-relaxed">
              These DOM elements shifted position during page load, causing a poor visual
              experience. Fix by adding explicit <code className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>width</code> and{' '}
              <code className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>height</code> attributes on images and reserving space for ads/embeds.
            </p>
            {clsElements.map((el, i) => (
              <div
                key={i}
                className="flex items-center gap-3 px-3 py-2.5 rounded-lg"
                style={{
                  background: 'rgba(245,158,11,0.04)',
                  border: '1px solid rgba(245,158,11,0.12)',
                }}
              >
                <div
                  className="w-6 h-6 rounded flex items-center justify-center flex-shrink-0 text-[10px] font-bold font-mono"
                  style={{ background: 'rgba(245,158,11,0.12)', color: '#f59e0b' }}
                >
                  {i + 1}
                </div>
                <div className="flex-1 min-w-0">
                  {el.selector ? (
                    <code
                      className="text-[11px] font-mono block truncate"
                      style={{ color: '#fbbf24' }}
                    >
                      {el.selector}
                    </code>
                  ) : (
                    <span className="text-xs text-muted-foreground italic">Unknown element</span>
                  )}
                </div>
                <div
                  className="text-[10px] font-bold font-mono px-2 py-0.5 rounded flex-shrink-0"
                  style={{
                    background: 'rgba(245,158,11,0.1)',
                    color: '#f59e0b',
                    border: '1px solid rgba(245,158,11,0.2)',
                  }}
                >
                  shift {(el.shiftValue ?? 0).toFixed(4)}
                </div>
              </div>
            ))}
          </div>
        </SubPanel>
      )}

      {/* Render-blocking sub-panel */}
      {hasRenderBlocking && (
        <SubPanel
          title="Render-Blocking Resources"
          subtitle={`${totalBlocking} resource${totalBlocking !== 1 ? 's' : ''} blocking first paint — ${renderBlocking!.stylesheets} CSS, ${renderBlocking!.blockingScripts} JS`}
          icon={<Code2 size={13} style={{ color: '#ef4444' }} />}
          iconColor="#ef4444"
          badgeText={`${totalBlocking} blocking`}
          badgeColor={blockingColor}
          defaultOpen={totalBlocking > 3}
        >
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Resources in <code className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>&lt;head&gt;</code> without{' '}
              <code className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>async</code> or{' '}
              <code className="font-mono text-[10px] px-1 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.1)', color: '#818cf8' }}>defer</code> block the browser from rendering
              until they finish downloading. This directly delays First Contentful Paint (FCP).
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div
                className="rounded-lg p-3 text-center"
                style={{
                  background: 'rgba(239,68,68,0.04)',
                  border: '1px solid rgba(239,68,68,0.15)',
                }}
              >
                <p
                  className="text-2xl font-black font-mono mb-0.5"
                  style={{ color: renderBlocking!.stylesheets > 0 ? '#ef4444' : '#10b981' }}
                >
                  {renderBlocking!.stylesheets}
                </p>
                <p className="text-[10px] text-muted-foreground">Blocking stylesheets</p>
                <p className="text-[9px] mt-1" style={{ color: '#64748b' }}>
                  Use <code className="font-mono">media="print"</code> trick or inline critical CSS
                </p>
              </div>
              <div
                className="rounded-lg p-3 text-center"
                style={{
                  background: 'rgba(239,68,68,0.04)',
                  border: '1px solid rgba(239,68,68,0.15)',
                }}
              >
                <p
                  className="text-2xl font-black font-mono mb-0.5"
                  style={{ color: renderBlocking!.blockingScripts > 0 ? '#ef4444' : '#10b981' }}
                >
                  {renderBlocking!.blockingScripts}
                </p>
                <p className="text-[10px] text-muted-foreground">Blocking scripts</p>
                <p className="text-[9px] mt-1" style={{ color: '#64748b' }}>
                  Add <code className="font-mono">defer</code> or <code className="font-mono">async</code> attribute
                </p>
              </div>
            </div>
            {/* Quick fix snippet */}
            {renderBlocking!.blockingScripts > 0 && (
              <div
                className="rounded-lg overflow-hidden"
                style={{ border: '1px solid rgba(34,197,94,0.2)' }}
              >
                <div
                  className="px-3 py-1.5 text-[10px] font-semibold"
                  style={{ background: 'rgba(34,197,94,0.08)', color: '#22c55e' }}
                >
                  ✓ Quick fix — add defer to your scripts
                </div>
                <pre
                  className="px-3 py-2 text-[10px] overflow-x-auto"
                  style={{ background: 'rgba(0,0,0,0.3)', color: '#94a3b8' }}
                >
{`<!-- Before (blocking) -->
<script src="your-script.js"></script>

<!-- After (non-blocking) -->
<script src="your-script.js" defer></script>`}
                </pre>
              </div>
            )}
          </div>
        </SubPanel>
      )}
    </div>
  );
}
