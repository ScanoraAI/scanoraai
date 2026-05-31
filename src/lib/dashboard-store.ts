/**
 * Dashboard store — persists saved audits in localStorage via Zustand.
 * Audits are auto-saved when a result arrives from the API.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AuditReport } from './ai-engine';

export interface SavedAudit {
  id: string;           // unique ID (timestamp + domain)
  savedAt: string;      // ISO timestamp when saved
  report: AuditReport;
  pinned: boolean;
  label?: string;       // optional user-set label
}

interface DashboardState {
  audits: SavedAudit[];
  // Actions
  saveAudit: (report: AuditReport) => string;
  removeAudit: (id: string) => void;
  togglePin: (id: string) => void;
  setLabel: (id: string, label: string) => void;
  clearAll: () => void;
}

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      audits: [],

      saveAudit: (report) => {
        const id = `${Date.now()}-${report.domain.replace(/\W/g, '')}`;
        const entry: SavedAudit = {
          id,
          savedAt: new Date().toISOString(),
          report,
          pinned: false,
        };
        // Avoid exact duplicates within 5 seconds (double-submit guard)
        const recent = get().audits.find(
          a => a.report.url === report.url && Date.now() - new Date(a.savedAt).getTime() < 5000
        );
        if (recent) return recent.id;

        set(s => ({ audits: [entry, ...s.audits].slice(0, 50) }));
        return id;
      },

      removeAudit: (id) =>
        set(s => ({ audits: s.audits.filter(a => a.id !== id) })),

      togglePin: (id) =>
        set(s => ({
          audits: s.audits.map(a => a.id === id ? { ...a, pinned: !a.pinned } : a),
        })),

      setLabel: (id, label) =>
        set(s => ({
          audits: s.audits.map(a => a.id === id ? { ...a, label } : a),
        })),

      clearAll: () => set({ audits: [] }),
    }),
    {
      name: 'scanora-dashboard',
      version: 1,
    }
  )
);
