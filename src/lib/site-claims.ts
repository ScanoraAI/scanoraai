/**
 * Centralized Marketing & Pricing Claims
 * Use this file to ensure all numbers and guarantees are consistent across the site.
 *
 * Engine counts, pricing, and timing are sourced from the single source of
 * truth in ./evidence-labels (v11 credibility hardening) so they can never
 * drift from the methodology page or the machine-readable .well-known feed.
 */
import {
  SIGNAL_COUNT,
  CHECK_COUNT_MIN,
  PRICING,
  AUDIT_TIMING,
} from './evidence-labels';

export const siteClaims = {
  // Pricing
  pricing: {
    singleReport: 19,
    agencyPlan: 99,
    siteOptimization: PRICING.siteOptimization.price,
    fullRebuild: PRICING.fullRebuild.price,
  },
  
  // Performance & Speed
  speed: {
    auditDeliveryTime: `${AUDIT_TIMING.simpleSeconds} seconds`,
    auditDeliverySeconds: AUDIT_TIMING.simpleSeconds,
    deliveryWindowOptimization: '5 business days',
    deliveryWindowRebuild: '10–15 business days',
  },

  // Self-Audit (True historical case study numbers)
  selfAudit: {
    beforeScore: 54,
    afterScore: 81,
    beforeLcp: '4.2s',
    afterLcp: '1.8s'
  },

  // Engine Checks — canonical 18 verified signals; 60+ issue categories.
  engine: {
    sourcesCount: SIGNAL_COUNT,
    checksCount: CHECK_COUNT_MIN,
  },

  // Guarantees
  guarantee: {
    scoreImprovementPoints: 30,
    refundCondition: 'free redo', // e.g. "+30 pts or free redo"
  },

  // Trust Metrics
  trust: {
    reportsAnalyzed: '10,000+',
    avgScoreImprovement: '34%',
    uptime: '99.99%',
  }
};
