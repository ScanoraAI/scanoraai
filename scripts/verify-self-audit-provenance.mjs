// Local, zero-network regression proof for the actual source page and parser.
// Requires the repository's locked npm dependencies; no audit APIs are called.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { HelmetProvider } from 'react-helmet-async';
import { createStaticHandler, createStaticRouter, StaticRouterProvider } from 'react-router-dom';
import { JSDOM } from 'jsdom';

const root = process.cwd();
const temp = await fs.mkdtemp(path.join(root, '.self-audit-fixture-'));
let checks = 0;
function check(ok, message) { assert.ok(ok, message); checks++; console.log('PASS', message); }

try {
  await build({
    absWorkingDir: root, entryPoints: ['src/pages/self-audit.tsx', 'src/lib/self-audit-provenance.ts', 'src/lib/self-audit-hydration.ts'],
    outdir: temp, outbase: 'src', bundle: true, platform: 'node', format: 'esm',
    jsx: 'automatic', packages: 'external', alias: { '@': path.join(root, 'src') },
    logLevel: 'silent',
  });
  const { default: SelfAuditPage } = await import(pathToFileURL(path.join(temp, 'pages/self-audit.js')).href);
  const { parsePublishedSelfAudit } = await import(pathToFileURL(path.join(temp, 'lib/self-audit-provenance.js')).href);
  const { serializeSelfAuditHydration } = await import(pathToFileURL(path.join(temp, 'lib/self-audit-hydration.js')).href);
  const complete = {
    url: 'https://scanoraai.com/',
    scannedAt: '2026-12-30T09:15:00.000Z',
    metadata: { engineVersion: '12.99', pagesScanned: 3, signalsAnalyzed: 42 },
    auditFingerprint: 'actual-test-fingerprint',
    scores: { overall: 72, seo: 65, performance: 80, ux: 75, design: 0 },
    dataSources: {
      seo: { probe: true, lighthouse: true, verified: true },
      performance: { probe: false, lighthouse: true, verified: true },
      ux: { probe: true, lighthouse: false, verified: true },
      design: { probe: true, lighthouse: false, verified: true },
      mobileLighthouse: true,
    },
    stability: { runCount: 4, median: 80, min: 77, max: 84 },
    mobilePerfScore: { score: 53, scoreMin: 50, scoreMax: 55, runCount: 2 },
    thirdPartyResults: [
      { providerName: 'Fixture provider', available: true, grade: { letter: 'B' },
        facts: [{ label: 'Fixture observation', value: 'true', observedAt: '2026-12-30T09:15:02.000Z' }],
        source: { citationUrl: 'https://example.org/evidence' } },
      { providerName: 'Unavailable fixture', available: false, grade: { letter: 'A+' },
        facts: [{ label: 'Should not surface stale fact', value: 'old', observedAt: '2026-04-01T00:00:00Z' }] },
    ],
    signals: [{ id: 'actual', title: 'Actual fixture finding', severity: 'High', source: 'Fixture provider',
      evidenceLabel: 'lab', category: 'performance', scoreDeduction: 5, description: 'Actual fixture description' }],
  };

  async function render(data) {
    const routes = [{ path: '/self-audit', element: React.createElement(SelfAuditPage), loader: () => parsePublishedSelfAudit(data) }];
    const handler = createStaticHandler(routes);
    const context = await handler.query(new Request('https://fixtures.invalid/self-audit'));
    assert.ok(!(context instanceof Response));
    const router = createStaticRouter(handler.dataRoutes, context);
    const markup = renderToStaticMarkup(React.createElement(HelmetProvider, null,
      React.createElement(StaticRouterProvider, { router, context, hydrate: false })));
    return new JSDOM(markup).window.document;
  }

  const doc = await render(complete);
  const current = doc.querySelector('[aria-labelledby="current-report-heading"]').textContent;
  const currentSources = doc.querySelector('[aria-labelledby="current-sources-heading"]').textContent;
  const currentVariance = doc.querySelector('[aria-labelledby="current-variance-heading"]').textContent;
  const currentFindings = doc.querySelector('[aria-labelledby="current-findings-heading"]').textContent;
  const arch = doc.querySelector('details:has(> summary)').parentElement.textContent;
  check(current.includes('https://scanoraai.com/'), 'actual target');
  check(current.includes('2026-12-30 09:15:00 UTC'), 'actual stored run time');
  check(current.includes('12.99') && current.includes('actual-test-fingerprint'), 'actual engine/fingerprint');
  check(current.includes('72/100') && current.includes('0/100'), 'real zero remains zero when verified');
  check(!current.includes('89/100') && !current.includes('test.scanoraai.com'), 'no archive score/target in current');
  check(currentSources.includes('Fixture provider') && currentSources.includes('2026-12-30 09:15:02 UTC'), 'actual provider fact timestamp');
  check(!currentSources.includes('Mozilla Observatory') && !currentSources.includes('A+') && !currentSources.includes('stale fact'), 'no archived or unavailable-provider stale evidence');
  check(currentVariance.includes('Median 80/100') && currentVariance.includes('range 77–84') && currentVariance.includes('Median 53/100'), 'actual desktop/mobile distribution');
  check(currentFindings.includes('Actual fixture finding') && !currentFindings.includes('Large JavaScript bundle'), 'only actual findings');
  const archive = doc.querySelector('[aria-labelledby="archive-staging-heading"]').parentElement;
  check(archive.textContent.includes('89/100') && archive.textContent.includes('test.scanoraai.com'), 'separate staging archive retained');
  const obs = [...doc.querySelectorAll('[aria-labelledby="archive-apex-heading"] li')].find(li => li.textContent.includes('Mozilla Observatory'));
  check(obs.textContent.includes('Timestamp unavailable') && !obs.textContent.includes('2026-12-30') && obs.textContent.includes('Unverified archived claim'), 'no fabricated archived Observatory timestamp');
  check(doc.querySelector('main') && doc.querySelectorAll('h1').length === 1, 'single primary page heading and main landmark');

  const partial = { ...complete, scannedAt: 'garbage', metadata: {}, auditFingerprint: null,
    scores: { overall: 99, seo: 99, performance: 100 },
    dataSources: { seo: { probe: false, lighthouse: false, verified: false } },
    thirdPartyResults: undefined, signals: undefined, fingerprint: undefined };
  const parsed = parsePublishedSelfAudit(partial);
  check(parsed.scannedAt === null && parsed.engineVersion === null && parsed.fingerprint === null && parsed.pagesScanned === null && parsed.checksRun === null, 'unknown metadata not fabricated');
  check(Object.values(parsed.scores).every(score => score.value === null), 'missing/unverified categories unavailable');
  check(parsed.providers === null && parsed.findings === null && parsed.stability === null && parsed.mobileLighthouse === null, 'partial evidence unavailable');
  const partialDoc = await render(partial);
  const partialCurrent = partialDoc.querySelector('[aria-labelledby="current-report-heading"]').textContent;
  check(partialCurrent.includes('Timestamp unavailable') && !partialCurrent.includes('99/100') && !partialCurrent.includes('0/100'), 'partial report renders unavailable instead of default scores');
  check(partialDoc.querySelector('[aria-labelledby="current-sources-heading"]').textContent.includes('Provider results unavailable'), 'missing provider data explicitly unavailable');
  check(partialDoc.querySelector('[aria-labelledby="current-findings-heading"]').textContent.includes('Findings unavailable'), 'missing findings distinct from empty findings');
  check(parsePublishedSelfAudit({ ...complete, url:'https://other.example/' }) === null, 'reject unrelated target');
  check(parsePublishedSelfAudit({ ...complete, url:'javascript:alert(1)' }) === null, 'reject unsafe target');
  check(parsePublishedSelfAudit({ ...complete, pending:true }) === null, 'pending not full report');
  const pending = await render({ pending: true, scannedAt: '2026-12-31T00:00:00Z', scores:{ overall: 0 } });
  check(pending.querySelector('[aria-labelledby="unavailable-heading"]').textContent.includes('Latest full report unavailable'), 'summary placeholder is unavailable');
  check(!pending.querySelector('[aria-labelledby="current-report-heading"]') && !pending.querySelector('[aria-labelledby="current-report-heading"]')?.textContent.includes('0/100'), 'pending not rendered as current score');
  const missing = await render(null);
  check(missing.querySelector('[aria-labelledby="unavailable-heading"]') && missing.querySelector('[aria-labelledby="archive-staging-heading"]'), 'missing report keeps separately labeled archive');
  const hostile = parsePublishedSelfAudit({ ...complete, internalSecret: 'FIXTURE_SECRET_MUST_NOT_SERIALIZE',
    signals: [{ title: '</script><script>window.FIXTURE_XSS=1</script>' }],
    thirdPartyResults: [{ providerName:'Unavailable', available:false, error:'FIXTURE_PRIVATE_PROVIDER_ERROR',
      source:{citationUrl:'https://example.org/?api_key=FIXTURE_PRIVATE_API_KEY'} }] });
  const serialized=serializeSelfAuditHydration(hostile);
  check(!serialized.includes('FIXTURE_SECRET_MUST_NOT_SERIALIZE') && !serialized.includes('FIXTURE_PRIVATE_PROVIDER_ERROR') && !serialized.includes('FIXTURE_PRIVATE_API_KEY'), 'serialized seed excludes raw/private provider fields and credential URL');
  check(serialized.match(/<script/g).length===1 && serialized.match(/<\/script>/g).length===1 && serialized.includes('\\u003c'), 'safe non-executable hydration JSON escapes script termination');
  check(serializeSelfAuditHydration(null).includes('"self-audit":null') && serializeSelfAuditHydration(undefined)==='', 'null pending seed distinguished from no route seed');
  const challengedDoc=await render({...complete, psiAccessChallenge:{desktop:'partial',mobile:'unavailable',desktopRunsRejected:1,mobileRunsRejected:1},mobilePerfScore:undefined,dataSources:{...complete.dataSources,mobileLighthouse:false}});
  check(challengedDoc.querySelector('[aria-labelledby="current-report-heading"]').textContent.includes('Verification interstitials excluded'), 'current self-audit records filtered PSI evidence');
  check(challengedDoc.querySelector('[aria-labelledby="current-variance-heading"]').textContent.includes('Run distribution unavailable'), 'blocked mobile does not borrow archived or desktop variance');
  console.log(`\n${checks} self-audit provenance assertions passed. No network or model requests.`);
} finally {
  await fs.rm(temp, { recursive: true, force: true });
}
