/**
 * The stored record does not say which measurement method produced a report
 * unless an explicit marker was persisted. These tests pin the three states
 * and, more importantly, the two tempting wrong answers: a date before the
 * change is not evidence of the old method, and engineVersion "10.0" is not
 * evidence of any method, because the orchestrator stamps that literal on
 * every report it writes.
 */
import { describe, it, expect } from 'vitest';
import {
  REVISION_FIELD,
  REVISION_MARKERS,
  classifyReportRevision,
  revisionLabel,
} from '../report-revision';

const reportWith = (metadata: Record<string, unknown> | undefined, extra: Record<string, unknown> = {}) => ({
  url: 'https://example.com/',
  scores: { performance: 72, seo: 88, accessibility: 90, overall: 83 },
  ...(metadata === undefined ? {} : { metadata }),
  ...extra,
});

describe('explicit markers decide', () => {
  it('classifies a post-change marker as post', () => {
    const result = classifyReportRevision(
      reportWith({ [REVISION_FIELD]: REVISION_MARKERS.post }, { scannedAt: '2026-06-01T00:00:00Z' }),
    );
    expect(result.revision).toBe('post');
    expect(result.marker).toBe(REVISION_MARKERS.post);
    expect(result.evidence).toContain('explicit-marker');
  });

  it('classifies a pre-change marker as pre', () => {
    const result = classifyReportRevision(
      reportWith({ [REVISION_FIELD]: REVISION_MARKERS.pre }, { scannedAt: '2027-03-01T00:00:00Z' }),
    );
    expect(result.revision).toBe('pre');
    expect(result.marker).toBe(REVISION_MARKERS.pre);
  });

  it('lets an explicit marker outrank the date in both directions', () => {
    expect(
      classifyReportRevision(reportWith({ [REVISION_FIELD]: REVISION_MARKERS.post }, { scannedAt: '2020-01-01T00:00:00Z' }))
        .revision,
    ).toBe('post');
    expect(
      classifyReportRevision(reportWith({ [REVISION_FIELD]: REVISION_MARKERS.pre }, { scannedAt: '2030-01-01T00:00:00Z' }))
        .revision,
    ).toBe('pre');
  });
});

describe('what must stay unknown', () => {
  it('a report scanned before the change with no marker is unknown, not pre', () => {
    const result = classifyReportRevision(reportWith({}, { scannedAt: '2026-11-30T00:00:00Z' }));
    expect(result.revision).toBe('unknown');
    expect(result.evidence).toContain('scannedAt-present-not-decisive');
  });

  it('engineVersion "10.0" with no marker is unknown, not post', () => {
    const result = classifyReportRevision(
      reportWith({ engineVersion: '10.0' }, { scannedAt: '2027-02-01T00:00:00Z' }),
    );
    expect(result.revision).toBe('unknown');
    expect(result.evidence.some((e) => e.startsWith('engineVersion-10.0'))).toBe(true);
  });

  it('a report with no metadata at all is unknown', () => {
    const result = classifyReportRevision(reportWith(undefined, { scannedAt: '2027-02-01T00:00:00Z' }));
    expect(result.revision).toBe('unknown');
    expect(result.evidence).toContain('no-metadata');
  });

  it('an unrecognised or empty marker is unknown', () => {
    expect(classifyReportRevision(reportWith({ [REVISION_FIELD]: 'v9' })).revision).toBe('unknown');
    expect(classifyReportRevision(reportWith({ [REVISION_FIELD]: '   ' })).revision).toBe('unknown');
    expect(classifyReportRevision(reportWith({ [REVISION_FIELD]: 42 })).revision).toBe('unknown');
  });

  it('malformed input is unknown and never throws', () => {
    for (const input of [null, undefined, 'report', 42, [], true]) {
      const result = classifyReportRevision(input);
      expect(result.revision).toBe('unknown');
      expect(result.marker).toBeNull();
    }
  });
});

describe('the label never claims a method it cannot prove', () => {
  it('says not recorded for unknown', () => {
    const label = revisionLabel(classifyReportRevision(reportWith({ engineVersion: '10.0' })));
    expect(label).toMatch(/not recorded/i);
    expect(label).not.toMatch(/desktop/i);
    expect(label).not.toMatch(/current method/i);
  });

  it('names the old method only for pre', () => {
    const label = revisionLabel(classifyReportRevision(reportWith({ [REVISION_FIELD]: REVISION_MARKERS.pre })));
    expect(label).toMatch(/previous method/i);
    expect(label).toMatch(/desktop/i);
    expect(label).toMatch(/8-96/);
  });

  it('names the current method only for post', () => {
    const label = revisionLabel(classifyReportRevision(reportWith({ [REVISION_FIELD]: REVISION_MARKERS.post })));
    expect(label).toMatch(/current method/i);
    expect(label).toMatch(/mobile Lighthouse/i);
  });
});
