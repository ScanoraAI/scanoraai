/**
 * Field Data vs Lab Data toggle (Layer 1 / Layer 3)
 * Shows CrUX real-user measurements alongside Lighthouse lab data.
 */

import { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';

interface LabMetrics {
  lcpSeconds: string;
  fcpSeconds: string;
  /** null when Lighthouse never reported TBT for this run. */
  tbtMs: number | null;
  clsScore: string;
}

interface FieldData {
  available: boolean;
  lcpMs?: number;
  fcpMs?: number;
  clsScore?: number;
  inpMs?: number;
  lcpCategory?: string;
  fcpCategory?: string;
  clsCategory?: string;
  labFieldDivergence?: boolean;
  labFieldDivergenceNote?: string;
}

interface Props {
  lab: LabMetrics;
  field?: FieldData;
}

type DataMode = 'lab' | 'field';

function categoryColor(cat?: string): string {
  if (cat === 'good') return '#22c55e';
  if (cat === 'needs-improvement') return '#eab308';
  if (cat === 'poor') return '#ef4444';
  return '#64748b';
}

function categoryLabel(cat?: string): string {
  if (cat === 'good') return 'Good';
  if (cat === 'needs-improvement') return 'Needs work';
  if (cat === 'poor') return 'Poor';
  return '—';
}

export default function FieldLabToggle({ lab, field }: Props) {
  const [mode, setMode] = useState<DataMode>('lab');
  const hasField = field?.available;

  return (
    <div className="space-y-3">
      {/* Toggle */}
      <div className="flex items-center gap-2 flex-wrap">
        <div
          className="flex rounded-lg p-0.5"
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.08)' }}
        >
          {(['lab', 'field'] as DataMode[]).map(m => (
            <button
              key={m}
              onClick={() => setMode(m)}
              disabled={m === 'field' && !hasField}
              className="px-3 py-1.5 rounded-md text-xs font-semibold transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              style={mode === m ? {
                background: 'rgba(99,102,241,0.2)',
                color: '#818cf8',
                border: '1px solid rgba(99,102,241,0.3)',
              } : { color: '#64748b' }}
              title={m === 'field' && !hasField ? 'No CrUX real-user data available for this URL' : undefined}
              aria-label={m === 'field' && !hasField ? 'Field data unavailable — see notice below' : undefined}
            >
              {m === 'lab' ? '🔬 Lab data' : '👥 Field data'}
            </button>
          ))}
        </div>
        <span className="text-[10px]" style={{ color: '#475569' }}>
          {mode === 'lab'
            ? 'Controlled Lighthouse test — what we measured'
            : 'Real Chrome users — last 28 days (CrUX)'}
        </span>
      </div>

      {/*
        Honesty notice: when CrUX has no data for this URL, we say so
        explicitly and ALWAYS — not only when the user toggles to the
        field tab (which is disabled in that state and most users will
        never click). Otherwise the absence of field data looks like an
        engine omission rather than a known property of the URL.
      */}
      {!hasField && (
        <div className="flex items-start gap-2 p-3 rounded-lg text-[11px]" style={{
          background: 'rgba(99,102,241,0.04)',
          border: '1px solid rgba(99,102,241,0.15)',
          color: '#94a3b8',
        }}>
          <Info size={12} className="mt-0.5 flex-shrink-0" style={{ color: '#818cf8' }} />
          <span>
            <strong style={{ color: '#cbd5e1' }}>No real-user (CrUX) data available for this URL.</strong>{' '}
            Chrome's User Experience Report only publishes field metrics for pages
            with enough opted-in Chrome traffic in the last 28 days. New pages,
            low-traffic pages, and intranet/staging URLs typically aren't covered.
            Lab data above is still a faithful Lighthouse measurement — it just
            represents one synthetic test run, not your actual visitors.
          </span>
        </div>
      )}

      {/* Divergence warning */}
      {field?.labFieldDivergence && (
        <div className="flex items-start gap-2 p-3 rounded-lg text-[11px]" style={{
          background: 'rgba(234,179,8,0.06)',
          border: '1px solid rgba(234,179,8,0.2)',
          color: '#ca8a04',
        }}>
          <AlertTriangle size={12} className="mt-0.5 flex-shrink-0" />
          <span>{field.labFieldDivergenceNote}</span>
        </div>
      )}

      {/* Metrics grid */}
      {mode === 'lab' ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'LCP', value: `${lab.lcpSeconds}s`, note: 'Largest Contentful Paint', confidence: '🟢 VERIFIED' },
            { label: 'FCP', value: `${lab.fcpSeconds}s`, note: 'First Contentful Paint', confidence: '🟢 VERIFIED' },
            {
              label: 'TBT',
              value: lab.tbtMs != null ? `${lab.tbtMs}ms` : '—',
              note: 'Total Blocking Time',
              // An unmeasured metric is not "verified": say so rather than
              // stamping a confidence badge on an absent number.
              confidence: lab.tbtMs != null ? '🟢 VERIFIED' : '∅ NOT MEASURED',
            },
            { label: 'CLS', value: lab.clsScore, note: 'Cumulative Layout Shift', confidence: '🟢 VERIFIED' },
          ].map(m => (
            <div key={m.label} className="rounded-lg p-3 text-center" style={{
              background: 'rgba(255,255,255,0.03)',
              border: '1px solid rgba(255,255,255,0.07)',
            }}>
              <div className="text-[10px] mb-1" style={{ color: '#64748b' }}>{m.label}</div>
              <div className="text-lg font-bold font-mono" style={{ color: '#e2e8f0' }}>{m.value}</div>
              <div className="text-[9px] mt-1" style={{ color: '#475569' }}>{m.note}</div>
              <div className="text-[9px] mt-1" style={{ color: '#22c55e' }}>{m.confidence}</div>
            </div>
          ))}
        </div>
      ) : hasField ? (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {[
            { label: 'LCP', value: field?.lcpMs ? `${(field.lcpMs / 1000).toFixed(1)}s` : '—', cat: field?.lcpCategory },
            { label: 'FCP', value: field?.fcpMs ? `${(field.fcpMs / 1000).toFixed(1)}s` : '—', cat: field?.fcpCategory },
            { label: 'INP', value: field?.inpMs ? `${field.inpMs}ms` : '—', cat: undefined },
            { label: 'CLS', value: field?.clsScore != null ? field.clsScore.toFixed(3) : '—', cat: field?.clsCategory },
          ].map(m => (
            <div key={m.label} className="rounded-lg p-3 text-center" style={{
              background: 'rgba(255,255,255,0.03)',
              border: `1px solid ${m.cat ? categoryColor(m.cat) + '33' : 'rgba(255,255,255,0.07)'}`,
            }}>
              <div className="text-[10px] mb-1" style={{ color: '#64748b' }}>{m.label}</div>
              <div className="text-lg font-bold font-mono" style={{ color: m.cat ? categoryColor(m.cat) : '#e2e8f0' }}>
                {m.value}
              </div>
              <div className="text-[9px] mt-1 font-semibold" style={{ color: categoryColor(m.cat) }}>
                {categoryLabel(m.cat)}
              </div>
              <div className="text-[9px] mt-0.5" style={{ color: '#475569' }}>p75 real users</div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex items-center gap-2 p-3 rounded-lg text-[11px]" style={{
          background: 'rgba(255,255,255,0.03)',
          border: '1px solid rgba(255,255,255,0.07)',
          color: '#64748b',
        }}>
          <Info size={12} />
          Not enough real-world traffic data available. Showing lab data only.
          Field data requires sufficient Chrome user visits to this URL in the last 28 days.
        </div>
      )}
    </div>
  );
}
