import { describe, it, expect } from 'vitest';
import { extractRenderedMeta } from '../pagespeed';

describe('extractRenderedMeta honesty', () => {
  it('missing audits are unknown (undefined), never false', () => {
    const m = extractRenderedMeta({}, {});
    expect(m.hasViewportMeta).toBeUndefined();
    expect(m.hasCanonical).toBeUndefined();
    expect(m.hasSchema).toBeUndefined();
    expect(m.hasLang).toBeUndefined();
    expect(m.robotsNoindex).toBeUndefined();
    expect(m.hasImagesWithoutAlt).toBeUndefined();
  });
  it('unscored audits are unknown', () => {
    const m = extractRenderedMeta({ viewport: { score: null } as never }, {});
    expect(m.hasViewportMeta).toBeUndefined();
  });
  it('scored audits still report truthfully', () => {
    const m = extractRenderedMeta(
      { viewport: { score: 1 } as never, canonical: { score: 0 } as never },
      {},
    );
    expect(m.hasViewportMeta).toBe(true);
    expect(m.hasCanonical).toBe(false);
  });
});
