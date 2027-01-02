/**
 * A page we could not decode must not become a normal audit.
 *
 * The probe reports failureReason 'decode' when the response body could not be
 * decoded. The pre-scan gate turns that into a rejection with its own message,
 * so the job ends as an error the user can read rather than a scored report
 * built from bytes nobody read.
 */
import { describe, it, expect } from 'vitest';
import { evaluatePreScanGate } from '../pre-scan-gate';

const base = {
  originalHost: 'scanoraai.com',
  finalUrl: 'https://scanoraai.com/',
  statusCode: 200,
  pageTitle: 'ScanoraAI',
  html: '<html><head><title>ScanoraAI</title></head><body><h1>ScanoraAI</h1><p>We audit your website in seconds and tell you exactly what to fix, in plain language, with the evidence behind every finding.</p></body></html>',
  contentLength: 240,
};

describe('pre-scan gate: decode failure', () => {
  it('rejects the scan when the body could not be decoded', () => {
    const out = evaluatePreScanGate({ ...base, failureReason: 'decode' });
    expect(out.go).toBe(false);
    if (!out.go) {
      expect(out.gate).toBe('decode');
      expect(out.message).toMatch(/could not decode/i);
      expect(out.message).toMatch(/no scores were generated/i);
    }
  });

  it('still goes ahead when there is no failure reason', () => {
    const out = evaluatePreScanGate({ ...base, failureReason: null });
    expect(out.go).toBe(true);
  });
});
