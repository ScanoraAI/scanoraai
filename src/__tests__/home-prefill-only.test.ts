/**
 * A share link must prefill and stop there.
 *
 * The homepage used to read ?site= or ?url= and then call handleRunAudit after
 * a short timeout, so merely opening a link started a real scan: a PageSpeed
 * Insights call spent, and a measurement asserted about somebody's site that
 * nobody asked for. It also listened for a `scanora:auto-audit` window event
 * that could start a scan the same way.
 *
 * These are source-level guards, like report-containment.test.ts: they fail if
 * either path comes back.
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// A plain filesystem path: under vitest the module URL is not a file: URL, so
// resolving it through import.meta.url throws before the test can read.
const home = readFileSync(join(process.cwd(), 'src/pages/index.tsx'), 'utf8');

describe('the homepage prefills and never scans on arrival', () => {
  it('does not start a scan from a share link', () => {
    expect(home).not.toMatch(/handleRunAudit\(decoded\)/);
    expect(home).not.toMatch(/scanora:auto-audit/);
  });

  it('still prefills from ?site= and ?url=', () => {
    expect(home).toMatch(/params\.get\('site'\) \?\? params\.get\('url'\)/);
    expect(home).toMatch(/setUrl\(decoded\)/);
  });
});
