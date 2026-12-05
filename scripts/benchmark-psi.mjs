#!/usr/bin/env node
/**
 * benchmark-psi.mjs — PSI variance benchmark harness  (SCAFFOLD · REQUIRES NETWORK)
 *
 * Purpose: empirically validate the honest PSI comparison claim in
 * src/lib/evidence-labels.ts (PSI_COMPARISON.variancePhrase). It measures, over
 * a fixed corpus, how far our 5-run Lighthouse median sits from a single live
 * PageSpeed Insights run — the number we should publish instead of an
 * unverified "±5 points" assertion.
 *
 * ─────────────────────────────────────────────────────────────────────────────
 * ⚠️  REQUIRES NETWORK + a Google PSI API key. It CANNOT run in the offline
 *     build sandbox (no outbound network, no registry). Run it from a networked
 *     machine / CI job that has the key:
 *
 *        PSI_API_KEY=xxxxx node scripts/benchmark-psi.mjs
 *        PSI_API_KEY=xxxxx node scripts/benchmark-psi.mjs --strategy=mobile --runs=5
 *
 * Output: a per-URL table (single-run score, 5-run median, delta) plus the
 * aggregate mean/p95 absolute delta across the corpus — the real, defensible
 * variance window to cite on /methodology and in PSI_COMPARISON.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 * This is intentionally a standalone harness, not wired into the build. It
 * documents the methodology so the 50-site benchmark (see
 * docs/LAUNCH-READINESS-v11.md) can be run and the claim tightened with data.
 */

const PSI_ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';

// Fixed corpus — a spread of stacks/sizes so the variance figure is representative.
// Extend toward 50 sites for the launch benchmark (see LAUNCH-READINESS-v11.md).
const CORPUS = [
  'https://example.com',
  'https://www.wikipedia.org',
  'https://developer.mozilla.org',
  'https://www.bbc.com',
  'https://news.ycombinator.com',
  'https://web.dev',
  'https://www.gov.uk',
  'https://wordpress.org',
  'https://vercel.com',
  'https://stripe.com',
];

function parseArgs(argv) {
  const args = { strategy: 'desktop', runs: 5 };
  for (const a of argv.slice(2)) {
    const m = a.match(/^--([^=]+)=(.*)$/);
    if (!m) continue;
    if (m[1] === 'strategy') args.strategy = m[2];
    if (m[1] === 'runs') args.runs = Math.max(1, parseInt(m[2], 10) || 5);
  }
  return args;
}

function median(nums) {
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

async function fetchPsiScore(url, strategy, apiKey) {
  const qs = new URLSearchParams({ url, strategy, category: 'performance', key: apiKey });
  const res = await fetch(`${PSI_ENDPOINT}?${qs}`);
  if (!res.ok) throw new Error(`PSI ${res.status} for ${url}`);
  const json = await res.json();
  const score = json?.lighthouseResult?.categories?.performance?.score;
  if (typeof score !== 'number') throw new Error(`No performance score for ${url}`);
  return Math.round(score * 100);
}

async function benchmarkUrl(url, { strategy, runs }, apiKey) {
  // Single "naive" run — what a visitor sees if they paste into pagespeed.web.dev once.
  const single = await fetchPsiScore(url, strategy, apiKey);

  // Our approach: N independent runs, take the median.
  const samples = [];
  for (let i = 0; i < runs; i++) {
    samples.push(await fetchPsiScore(url, strategy, apiKey));
    await new Promise((r) => setTimeout(r, 1200)); // be polite to the PSI quota
  }
  const med = median(samples);
  return { url, single, median: med, samples, delta: Math.abs(med - single) };
}

async function main() {
  const apiKey = process.env.PSI_API_KEY;
  if (!apiKey) {
    console.error(
      '\n  ✗ PSI_API_KEY is required (this harness needs network + a Google PSI key).\n' +
        '    Usage: PSI_API_KEY=xxxxx node scripts/benchmark-psi.mjs [--strategy=mobile] [--runs=5]\n',
    );
    process.exit(2);
  }
  const opts = parseArgs(process.argv);
  console.log(`\n  PSI variance benchmark — strategy=${opts.strategy}, runs=${opts.runs}, corpus=${CORPUS.length}\n`);

  const rows = [];
  for (const url of CORPUS) {
    try {
      const r = await benchmarkUrl(url, opts, apiKey);
      rows.push(r);
      console.log(
        `  ${url.padEnd(40)} single=${String(r.single).padStart(3)}  median=${String(r.median).padStart(3)}  Δ=${r.delta}`,
      );
    } catch (err) {
      console.warn(`  ${url.padEnd(40)} SKIPPED — ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  if (rows.length === 0) {
    console.error('\n  No successful measurements — check network / API key / quota.\n');
    process.exit(1);
  }

  const deltas = rows.map((r) => r.delta).sort((a, b) => a - b);
  const mean = deltas.reduce((s, d) => s + d, 0) / deltas.length;
  const p95 = deltas[Math.min(deltas.length - 1, Math.ceil(deltas.length * 0.95) - 1)];
  const max = deltas[deltas.length - 1];

  console.log('\n  ── Aggregate (|median − single| across corpus) ──');
  console.log(`  mean Δ: ${mean.toFixed(1)} pts   p95 Δ: ${p95} pts   max Δ: ${max} pts`);
  console.log(
    '\n  → Use these figures to state an HONEST variance window in\n' +
      '    src/lib/evidence-labels.ts (PSI_COMPARISON) and /methodology —\n' +
      '    replacing any unverified "±5 points" assertion.\n',
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
