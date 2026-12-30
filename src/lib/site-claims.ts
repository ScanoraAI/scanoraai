/**
 * Centralized Marketing & Pricing Claims
 *
 * Engine-specific numbers (source count, signal count, prices) are imported
 * from src/lib/engine-config.ts — the single source of truth. This file
 * holds non-engine marketing claims (delivery windows, guarantees, trust).
 */

import { engineConfig } from './engine-config';

export const siteClaims = {
  // Pricing — sourced from engineConfig
  pricing: {
    singleReport: engineConfig.prices.singleReport,
    agencyPlan: engineConfig.prices.agencyPlan,
    siteOptimization: engineConfig.prices.siteOptimization,
    fullRebuild: engineConfig.prices.fullRebuild,
  },
  
  // Performance & Speed — sourced from engineConfig
  speed: {
    auditDeliveryTime: engineConfig.auditTiming.typical,
    auditDeliverySeconds: engineConfig.auditTiming.typicalSeconds,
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

  // Engine Checks — sourced from engineConfig
  engine: {
    sourcesCount: engineConfig.signalCount,
    checksCount: engineConfig.signalCount,
  },

  // Guarantees — one target rule used by /guarantee, /terms and every CTA.
  // Target = baseline + scoreImprovementPoints, capped at scoreCap, never
  // below baseline. The remedy is one full second pass at no charge.
  guarantee: {
    scoreImprovementPoints: 30,
    scoreCap: 90,
    remedy: 'one full second pass at no charge',
  },

};
