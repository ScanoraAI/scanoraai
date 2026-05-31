/**
 * Shared audit types — used by both frontend and backend.
 * The canonical type definitions live in src/lib/ai-engine.ts.
 * This file re-exports them for backward compatibility.
 */

export type {
  AuditSignal as AuditIssue,
  AuditReport as AuditResult,
  AuditMetadata,
  CategoryAnalysis,
  Severity,
  Category,
} from './ai-engine';

// Legacy shape used by audit-results page — kept for compatibility
export interface LegacyAuditIssue {
  id: string;
  category: 'seo' | 'design' | 'ux' | 'performance';
  title: string;
  description: string;
  severity: 'Critical' | 'Medium' | 'Low' | 'Pass';
  impact: string;
}
