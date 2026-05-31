import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Settings2, Zap, SkipForward, RotateCcw, Play, Monitor,
  ChevronDown, ChevronUp, FastForward,
} from 'lucide-react';

// ─── Types ────────────────────────────────────────────────────────────────────
export type DemoStep = 'input' | 'scanning' | 'results' | 'before-after' | 'rebuilding' | 'done';

export interface DemoControlsProps {
  currentStep: DemoStep;
  fastMode: boolean;
  presenterMode: boolean;
  autoRun: boolean;
  onToggleFastMode: () => void;
  onTogglePresenterMode: () => void;
  onToggleAutoRun: () => void;
  onSkipToResults: () => void;
  onSkipToTransformation: () => void;
  onSkipToFinal: () => void;
  onRestart: () => void;
}

// ─── Step order for skip logic ────────────────────────────────────────────────
const STEP_ORDER: DemoStep[] = ['input', 'scanning', 'results', 'before-after', 'rebuilding', 'done'];
function stepIndex(s: DemoStep) { return STEP_ORDER.indexOf(s); }

// ─── Small toggle pill ────────────────────────────────────────────────────────
function TogglePill({
  label, icon: Icon, active, onClick, color = '#6366F1', description,
}: {
  label: string;
  icon: React.ElementType;
  active: boolean;
  onClick: () => void;
  color?: string;
  description?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={description}
      className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left transition-all"
      style={{
        background: active ? `${color}18` : 'rgba(255,255,255,0.03)',
        border: `1px solid ${active ? `${color}40` : 'rgba(255,255,255,0.07)'}`,
      }}
    >
      <div className="flex-shrink-0 w-5 h-5 rounded flex items-center justify-center"
        style={{ background: active ? `${color}25` : 'rgba(255,255,255,0.06)' }}>
        <Icon size={11} style={{ color: active ? color : '#6b7280' }} />
      </div>
      <span className="text-xs font-medium flex-1" style={{ color: active ? '#e5e7eb' : '#9ca3af' }}>
        {label}
      </span>
      {/* Toggle track */}
      <div className="relative w-7 h-4 rounded-full flex-shrink-0 transition-colors"
        style={{ background: active ? color : 'rgba(255,255,255,0.1)' }}>
        <motion.div
          animate={{ x: active ? 14 : 2 }}
          transition={{ type: 'spring', stiffness: 500, damping: 30 }}
          className="absolute top-0.5 w-3 h-3 rounded-full bg-white"
        />
      </div>
    </button>
  );
}

// ─── Skip button ──────────────────────────────────────────────────────────────
function SkipBtn({
  label, onClick, disabled,
}: { label: string; onClick: () => void; disabled: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all w-full"
      style={{
        background: disabled ? 'rgba(255,255,255,0.02)' : 'rgba(99,102,241,0.1)',
        border: `1px solid ${disabled ? 'rgba(255,255,255,0.05)' : 'rgba(99,102,241,0.25)'}`,
        color: disabled ? '#4b5563' : '#818cf8',
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
    >
      <SkipForward size={10} />
      {label}
    </button>
  );
}

// ─── Main component ───────────────────────────────────────────────────────────
export default function DemoControls({
  currentStep,
  fastMode,
  presenterMode,
  autoRun,
  onToggleFastMode,
  onTogglePresenterMode,
  onToggleAutoRun,
  onSkipToResults,
  onSkipToTransformation,
  onSkipToFinal,
  onRestart,
}: DemoControlsProps) {
  const [expanded, setExpanded] = useState(false);
  const ci = stepIndex(currentStep);

  return (
    <div className="fixed bottom-5 right-5 z-[60] select-none">
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="panel"
            initial={{ opacity: 0, y: 12, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ duration: 0.2, ease: 'easeOut' as const }}
            className="mb-2 rounded-xl border overflow-hidden"
            style={{
              width: 240,
              background: 'rgba(10,11,22,0.97)',
              borderColor: 'rgba(99,102,241,0.25)',
              boxShadow: '0 8px 40px rgba(0,0,0,0.7), 0 0 0 1px rgba(99,102,241,0.08)',
              backdropFilter: 'blur(16px)',
            }}
          >
            {/* Panel header */}
            <div className="px-3 py-2.5 border-b flex items-center gap-2"
              style={{ borderColor: 'rgba(99,102,241,0.12)', background: 'rgba(99,102,241,0.06)' }}>
              <div className="w-5 h-5 rounded flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg,#6366F1,#a763f1)' }}>
                <Settings2 size={10} className="text-white" />
              </div>
              <span className="text-xs font-bold text-foreground">Demo Controls</span>
              <span className="ml-auto text-xs font-mono px-1.5 py-0.5 rounded"
                style={{ background: 'rgba(99,102,241,0.12)', color: '#818cf8', fontSize: '9px' }}>
                PRESENTER
              </span>
            </div>

            <div className="p-3 space-y-3">

              {/* ── Mode toggles ─────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2"
                  style={{ fontSize: '9px' }}>Modes</p>
                <div className="space-y-1.5">
                  <TogglePill
                    label="Fast Demo Mode"
                    icon={FastForward}
                    active={fastMode}
                    onClick={onToggleFastMode}
                    color="#f59e0b"
                    description="Speeds up all scan and rebuild animations"
                  />
                  <TogglePill
                    label="Presenter Mode"
                    icon={Monitor}
                    active={presenterMode}
                    onClick={onTogglePresenterMode}
                    color="#6366F1"
                    description="Clean UI optimised for screen sharing"
                  />
                  <TogglePill
                    label="Auto-Run Demo"
                    icon={Play}
                    active={autoRun}
                    onClick={onToggleAutoRun}
                    color="#10b981"
                    description="Automatically advances through every step"
                  />
                </div>
              </div>

              {/* ── Skip controls ─────────────────────────────────────────── */}
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2"
                  style={{ fontSize: '9px' }}>Jump To</p>
                <div className="space-y-1.5">
                  <SkipBtn
                    label="Skip to Results"
                    onClick={onSkipToResults}
                    disabled={ci >= stepIndex('results')}
                  />
                  <SkipBtn
                    label="Skip to Transformation"
                    onClick={onSkipToTransformation}
                    disabled={ci >= stepIndex('before-after')}
                  />
                  <SkipBtn
                    label="Skip to Final Output"
                    onClick={onSkipToFinal}
                    disabled={ci >= stepIndex('done')}
                  />
                </div>
              </div>

              {/* ── Restart ───────────────────────────────────────────────── */}
              <div className="pt-1 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
                <button
                  onClick={onRestart}
                  className="flex items-center gap-2 px-3 py-2 rounded-lg w-full text-left transition-all hover:bg-white/5"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                >
                  <RotateCcw size={11} style={{ color: '#9ca3af' }} />
                  <span className="text-xs font-medium" style={{ color: '#9ca3af' }}>Restart Demo</span>
                </button>
              </div>

              {/* ── Current step indicator ────────────────────────────────── */}
              <div className="flex items-center gap-2 px-2 py-1.5 rounded-lg"
                style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                  style={{ background: currentStep === 'done' ? '#10b981' : '#6366F1' }} />
                <span className="text-xs font-mono" style={{ color: '#6b7280', fontSize: '10px' }}>
                  step: <span style={{ color: '#818cf8' }}>{currentStep}</span>
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Floating trigger button ───────────────────────────────────────────── */}
      <motion.button
        onClick={() => setExpanded(v => !v)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold text-xs shadow-lg ml-auto"
        style={{
          background: expanded
            ? 'linear-gradient(135deg,#6366F1,#a763f1)'
            : 'rgba(10,11,22,0.95)',
          border: '1px solid rgba(99,102,241,0.35)',
          color: expanded ? '#fff' : '#818cf8',
          boxShadow: '0 4px 24px rgba(0,0,0,0.5), 0 0 0 1px rgba(99,102,241,0.1)',
          backdropFilter: 'blur(12px)',
        }}
      >
        <Zap size={12} fill={expanded ? 'white' : 'none'} />
        Demo Controls
        {expanded ? <ChevronDown size={11} /> : <ChevronUp size={11} />}
        {/* Active mode indicators */}
        {(fastMode || presenterMode || autoRun) && !expanded && (
          <div className="flex gap-1 ml-0.5">
            {fastMode && <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#f59e0b' }} />}
            {presenterMode && <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#6366F1' }} />}
            {autoRun && <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#10b981' }} />}
          </div>
        )}
      </motion.button>
    </div>
  );
}
