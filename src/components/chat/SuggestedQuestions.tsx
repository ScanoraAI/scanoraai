/**
 * SuggestedQuestions — contextual question chips generated from the audit data.
 *
 * Shows 4–6 smart suggestions based on the actual issues and scores found,
 * so every user sees questions relevant to their specific site.
 */

import type { AuditReport, AuditSignal } from '@/lib/ai-engine';

interface Props {
  result: AuditReport;
  onSelect: (question: string) => void;
  disabled?: boolean;
}

function buildSuggestions(result: AuditReport): string[] {
  const suggestions: string[] = [];

  // Always include a summary question
  suggestions.push(`Why did ${result.domain} score ${result.scores.overall}/100?`);

  // Honesty: only suggest vitals questions when we actually have measurements.
  // When Lighthouse didn't run, the metric fields are empty sentinels — asking
  // "how do I improve my LCP of ?" would be nonsense.
  const hasVitals = !!result.lighthouseAvailable;

  // Performance-specific
  if (hasVitals && result.scores.performance < 80 && result.metrics.lcpSeconds) {
    const lcp = result.metrics.lcpSeconds;
    suggestions.push(`How do I improve my LCP of ${lcp}s?`);
  }

  // Top critical issue
  const critical = result.signals.find((i: AuditSignal) => i.severity === 'Critical');
  if (critical) {
    suggestions.push(`Give me the exact fix for: ${critical.title}`);
  }

  // SEO-specific
  if (result.scores.seo < 85) {
    suggestions.push(`What's hurting my SEO score the most?`);
  }

  // Top recommendation
  const topRec = result.recommendations[0];
  if (topRec) {
    suggestions.push(`Show me the code to fix "${topRec.title}"`);
  }

  // Accessibility — only ask when we actually measured it via Lighthouse.
  if (hasVitals && result.metrics.accessibilityScore != null && result.metrics.accessibilityScore < 90) {
    suggestions.push(`How do I improve my accessibility score?`);
  }

  // Quick wins
  const quickWins = result.recommendations.filter(r => r.effort === 'Low');
  if (quickWins.length > 0) {
    suggestions.push(`What are the quickest wins I can implement today?`);
  }

  // CLS — only when measured.
  if (hasVitals && result.metrics.clsScore) {
    const clsNum = parseFloat(result.metrics.clsScore);
    if (!isNaN(clsNum) && clsNum > 0.1) {
      suggestions.push(`My CLS is ${result.metrics.clsScore} — how do I fix layout shift?`);
    }
  }

  // TBT — only when measured. A null TBT means Lighthouse never reported it;
  // `null > 200` is false in JS, but the guard is explicit so a future refactor
  // cannot turn an unmeasured metric into a suggestion quoting "nullms".
  if (hasVitals && result.metrics.tbtMs != null && result.metrics.tbtMs > 200) {
    suggestions.push(`How do I reduce my Total Blocking Time of ${result.metrics.tbtMs}ms?`);
  }

  // Generic always-useful
  suggestions.push(`Which fix will have the biggest impact on my Google ranking?`);
  suggestions.push(`Explain my overall score in plain English`);

  // Return a curated set of 5 (no duplicates)
  return [...new Set(suggestions)].slice(0, 5);
}

export default function SuggestedQuestions({ result, onSelect, disabled }: Props) {
  const questions = buildSuggestions(result);

  return (
    <div className="px-4 pb-3">
      <p className="text-[10px] font-semibold mb-2 uppercase tracking-wider" style={{ color: 'rgba(148,163,184,0.4)' }}>
        Suggested questions
      </p>
      <div className="flex flex-wrap gap-1.5">
        {questions.map((q, i) => (
          <button
            key={i}
            onClick={() => onSelect(q)}
            disabled={disabled}
            className="text-[11px] px-3 py-1.5 rounded-full text-left transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'rgba(99,102,241,0.08)',
              border: '1px solid rgba(99,102,241,0.2)',
              color: '#a5b4fc',
              lineHeight: 1.3,
            }}
          >
            {q}
          </button>
        ))}
      </div>
    </div>
  );
}
