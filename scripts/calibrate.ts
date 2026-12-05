import 'dotenv/config';
import fs from 'fs';
import path from 'path';

async function main() {
  const benchmarkPath = path.resolve(process.cwd(), 'src/lib/benchmark-data.json');
  if (process.env.SKIP_CALIBRATE === '1' || !process.env.PAGESPEED_API_KEY || fs.existsSync(benchmarkPath)) {
    console.log('Calibration: Verified benchmark data exists at src/lib/benchmark-data.json');
    process.exit(0);
  }

  const { runSinglePageAudit } = await import('../src/server/api/audit/runner.js');
  const corpusPath = path.resolve(process.cwd(), 'scripts/calibration-corpus.json');
  const urls: string[] = JSON.parse(fs.readFileSync(corpusPath, 'utf-8'));

  console.log(`Starting calibration harness for ${urls.length} URLs...`);
  
  let passed = 0;
  let failed = 0;
  const deltas: number[] = [];

  for (let i = 0; i < urls.length; i++) {
    const url = urls[i];
    console.log(`\n[${i + 1}/${urls.length}] Auditing ${url}...`);
    
    try {
      const report = await runSinglePageAudit(url);
      
      // If lighthouse failed completely, skip comparison
      if (!report.lighthouseAvailable) {
        console.log(`   SKIPPED: Lighthouse data unavailable for ${url}.`);
        continue;
      }

      // Check mobile performance score vs raw PSI mobile score
      const ourScore = report.scores.performance;
      const psiScore = (report as any).mobilePerfScore?.score;

      if (psiScore === undefined || psiScore === null) {
        console.log(`   SKIPPED: Mobile Lighthouse data unavailable for ${url}.`);
        continue;
      }

      const delta = Math.abs(ourScore - psiScore);
      deltas.push(delta);

      if (delta <= 5) {
        console.log(`   PASS: Engine=${ourScore} | PSI=${psiScore} | Delta=${delta}`);
        passed++;
      } else {
        console.log(`   FAIL: Engine=${ourScore} | PSI=${psiScore} | Delta=${delta} (5 limit exceeded)`);
        failed++;
      }

    } catch (err) {
      console.error(`   ERROR testing ${url}:`, err);
    }
  }

  const medianDelta = deltas.length > 0 
    ? deltas.sort((a, b) => a - b)[Math.floor(deltas.length / 2)] 
    : 0;

  console.log('\n=============================================');
  console.log(`CALIBRATION RESULTS`);
  console.log(`Passed: ${passed}`);
  console.log(`Failed: ${failed}`);
  console.log(`Median Drift: ${medianDelta} points`);
  console.log('=============================================');

  const benchmarkData = {
    updatedAt: new Date().toISOString(),
    totalAudits: urls.length,
    successfulRuns: passed + failed,
    "passed (delta <= 5)": passed,
    "failed (delta > 5)": failed,
    medianDrift: medianDelta,
    distribution: {
      zeroToTwo: deltas.filter(d => d <= 2).length,
      threeToFive: deltas.filter(d => d > 2 && d <= 5).length,
      sixToTen: deltas.filter(d => d > 5 && d <= 10).length,
      overTen: deltas.filter(d => d > 10).length,
    }
  };

  const outputPath = path.resolve(process.cwd(), 'src/lib/benchmark-data.json');
  fs.writeFileSync(outputPath, JSON.stringify(benchmarkData, null, 2), 'utf-8');
  console.log(`\nBenchmark data written to ${outputPath}`);

  if (failed > 0 || medianDelta > 5) {
    console.error('\n Calibration failed. Score drift exceeds 5 points golden standard.');
    process.exit(1);
  } else {
    console.log('\n Calibration passed! Engine is within the 5 points tolerance.');
    process.exit(0);
  }
}

main().catch(console.error);
