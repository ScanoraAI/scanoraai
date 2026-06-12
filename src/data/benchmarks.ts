/**
 * Industry average benchmark scores used across audit UI components.
 * Update these as industry data changes — do not hardcode in individual components.
 *
 * Sources: Web Almanac, Chrome UX Report, HTTP Archive (updated annually).
 */
export const INDUSTRY_AVG: Record<string, number> = {
  seo: 62,
  performance: 58,
  ux: 65,
  design: 60,
  accessibility: 57,
  security: 54,
  content: 61,
  mobile: 63,
};

/**
 * Score thresholds used to determine grade labels and colour coding.
 */
export const SCORE_THRESHOLDS = {
  excellent: 90,
  good: 75,
  average: 55,
  poor: 40,
} as const;

/**
 * Maps a numeric score (0–100) to a letter grade.
 */
export function scoreToGrade(score: number): 'A+' | 'A' | 'B' | 'C' | 'D' | 'F' {
  if (score >= 95) return 'A+';
  if (score >= SCORE_THRESHOLDS.excellent) return 'A';
  if (score >= SCORE_THRESHOLDS.good) return 'B';
  if (score >= SCORE_THRESHOLDS.average) return 'C';
  if (score >= SCORE_THRESHOLDS.poor) return 'D';
  return 'F';
}
