/**
 * Contract test for deriveEvidenceLabel.
 *
 * This function is central to the product's transparency claims — every
 * signal in every audit gets its label here, and the label is what the
 * UI shows next to each finding ("Field data", "Measured", "Observed",
 * "Inferred"). A regression that quietly demotes a measured signal to
 * "inferred" would weaken the credibility of the audit without anyone
 * noticing in code review.
 *
 * One representative signal ID per provider namespace, plus the
 * order-sensitive CrUX-vs-Lighthouse case, plus the inferred fallback.
 * If you change the prefix list or category keywords in
 * deriveEvidenceLabel, this test must stay green.
 */
import { describe, it, expect } from 'vitest';
import { deriveEvidenceLabel } from '../ai-engine';

describe('deriveEvidenceLabel — provider prefix mappings', () => {
  it('labels CrUX field-data signals as field, even when ID contains lcp/fcp', () => {
    // Order matters in the function: this MUST come before the
    // Lighthouse/PSI block, because 'crux:lcp-poor' contains 'lcp' and
    // would otherwise get tagged as a synthetic lab measurement.
    expect(deriveEvidenceLabel('crux:lcp-poor', 'verified')).toBe('field');
    expect(deriveEvidenceLabel('crux:fcp-needs-improvement', 'verified')).toBe('field');
  });

  it('labels Lighthouse / PSI lab measurements as lab', () => {
    expect(deriveEvidenceLabel('lcp-slow', 'verified')).toBe('lab');
    expect(deriveEvidenceLabel('cls-high', 'verified')).toBe('lab');
    expect(deriveEvidenceLabel('unused-javascript', 'verified')).toBe('lab');
  });

  it('labels axe-core accessibility signals as measured', () => {
    expect(deriveEvidenceLabel('axe:color-contrast', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('a11y:missing-alt', 'verified')).toBe('measured');
  });

  it('labels SSL/TLS signals as measured', () => {
    expect(deriveEvidenceLabel('ssl:weak-cipher', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('tls:cert-expiring', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('hsts-missing', 'verified')).toBe('measured');
  });

  it('labels Mozilla Observatory signals as measured', () => {
    expect(deriveEvidenceLabel('observatory:csp-missing', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('csp-weak', 'verified')).toBe('measured');
  });

  it('labels W3C validator signals as measured', () => {
    expect(deriveEvidenceLabel('w3c:html-error', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('html-valid-fail', 'verified')).toBe('measured');
  });

  // ─── Live-API providers added in the prefix-hardening round ───────────
  // These were previously relying on the `confidence === 'verified'`
  // fallback at the bottom of the function. Locking each to its prefix
  // means a future provider author who forgets to set confidence='verified'
  // doesn't silently demote the signal to 'inferred'.

  it('labels Safe Browsing signals as measured', () => {
    // Both the clean Pass and the threat-match Critical use the same prefix.
    expect(deriveEvidenceLabel('safe-browsing:clean', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('safe-browsing:malware', 'verified')).toBe('measured');
  });

  it('labels Wayback Machine signals as measured', () => {
    expect(deriveEvidenceLabel('wayback:new-domain', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('wayback:established-domain', 'verified')).toBe('measured');
  });

  it('labels Website Carbon signals as measured', () => {
    expect(deriveEvidenceLabel('website-carbon:cleaner-than', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('website-carbon:green-host', 'verified')).toBe('measured');
  });

  it('labels Wappalyzer / tech-detector stack signals as measured', () => {
    expect(deriveEvidenceLabel('wappalyzer:stack', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('tech-detector:stack', 'verified')).toBe('measured');
  });

  it('labels WordPress Stack Health signals as measured', () => {
    expect(deriveEvidenceLabel('wp-stack:healthy', 'verified')).toBe('measured');
  });

  it('labels DNS health signals as measured (note: prefix is dns: not dns-health:)', () => {
    // The provider ID is 'dns-health' but the *signal* IDs are 'dns:*'.
    // This was caught and corrected in the prefix-hardening round.
    expect(deriveEvidenceLabel('dns:spf-missing', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('dns:dmarc-missing', 'verified')).toBe('measured');
    expect(deriveEvidenceLabel('dns:healthy', 'verified')).toBe('measured');
  });

  // ─── In-house parsers ──────────────────────────────────────────────────

  it('labels in-house parser signals (meta, robots, schema, image, link) as observed', () => {
    expect(deriveEvidenceLabel('meta-description-missing', 'verified')).toBe('observed');
    expect(deriveEvidenceLabel('robots-txt-missing', 'verified')).toBe('observed');
    expect(deriveEvidenceLabel('schema-invalid', 'verified')).toBe('observed');
    expect(deriveEvidenceLabel('image-no-alt', 'verified')).toBe('observed');
    expect(deriveEvidenceLabel('orphan-page', 'verified')).toBe('observed');
  });

  // ─── Fallbacks ─────────────────────────────────────────────────────────

  it('falls back to measured for verified-confidence signals with no matching prefix', () => {
    // This is the safety net for any new provider whose ID we haven't
    // explicitly listed yet. Verified confidence implies a direct probe.
    expect(deriveEvidenceLabel('some-future-provider:result', 'verified')).toBe('measured');
  });

  it('falls back to inferred for non-verified signals with no matching prefix', () => {
    expect(deriveEvidenceLabel('some-unknown:thing', 'estimated')).toBe('inferred');
    expect(deriveEvidenceLabel('some-unknown:thing', 'partial')).toBe('inferred');
  });

  // ─── Defensive minimums ────────────────────────────────────────────────
  // The function should never crash on degenerate inputs. A new provider
  // integrated without all fields populated, or a malformed cached signal
  // surfaced from disk, should produce a safe fallback rather than a
  // production exception. These cases shouldn't happen in normal flow but
  // the cost of the safety net is one branch.

  it('does not throw on empty signal ID with undefined source', () => {
    expect(() => deriveEvidenceLabel('', 'verified')).not.toThrow();
    // Empty string + verified confidence → no prefix matches, falls
    // through to the verified-confidence fallback → 'measured'.
    expect(deriveEvidenceLabel('', 'verified')).toBe('measured');
  });

  it('does not throw on empty signal ID with non-verified confidence', () => {
    expect(() => deriveEvidenceLabel('', 'estimated')).not.toThrow();
    expect(deriveEvidenceLabel('', 'estimated')).toBe('inferred');
  });

  it('handles undefined source explicitly (default parameter)', () => {
    // The `source?: string` parameter is optional — the function uses
    // `(source ?? '').toLowerCase()`. Confirm this contract holds.
    expect(deriveEvidenceLabel('some-id', 'verified', undefined)).toBe('measured');
    expect(deriveEvidenceLabel('some-id', 'estimated', undefined)).toBe('inferred');
  });
});
