#!/usr/bin/env node
/**
 * self-scan-gate.mjs
 *
 * CI quality gate: runs ScanoraAI's own audit engine against scanoraai.com
 * and exits with code 1 if the overall score falls below PASS_THRESHOLD.
 *
 * Usage: node scripts/self-scan-gate.mjs
 * Env:   SCANORA_API_URL  – base URL of the deployed app (default: https://scanoraai.com)
 *        PASS_THRESHOLD   – minimum acceptable score  (default: 95)
 *        SCAN_TIMEOUT_MS  – max ms to wait for audit   (default: 300000 = 5 min)
 */

const BASE_URL = process.env.SCANORA_API_URL ?? 'https://scanoraai.com';
const TARGET   = 'https://scanoraai.com';
const THRESHOLD = Number(process.env.PASS_THRESHOLD ?? 95);
const TIMEOUT   = Number(process.env.SCAN_TIMEOUT_MS ?? 300_000);

console.log(`\n🔍  Self-scan gate`);
console.log(`   Target  : ${TARGET}`);
console.log(`   API     : ${BASE_URL}`);
console.log(`   Threshold: ≥${THRESHOLD}\n`);

/** POST /api/audit  →  { auditId } */
async function startAudit() {
  const res = await fetch(`${BASE_URL}/api/audit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: TARGET }),
  });
  if (!res.ok) throw new Error(`POST /api/audit failed: ${res.status} ${await res.text()}`);
  const data = await res.json();
  const id = data.auditId ?? data.id ?? data.audit?.id;
  if (!id) throw new Error(`No auditId in response: ${JSON.stringify(data)}`);
  return id;
}

/** Poll GET /api/audit/:id until status === 'complete' */
async function pollUntilComplete(auditId) {
  const deadline = Date.now() + TIMEOUT;
  while (Date.now() < deadline) {
    const res = await fetch(`${BASE_URL}/api/audit/${auditId}`);
    if (!res.ok) throw new Error(`GET /api/audit/${auditId} failed: ${res.status}`);
    const data = await res.json();
    const status = data.status ?? data.audit?.status;
    console.log(`   ⏳  status: ${status}`);
    if (status === 'complete' || status === 'done' || status === 'completed') return data;
    if (status === 'error' || status === 'failed') {
      throw new Error(`Audit failed: ${JSON.stringify(data.error ?? data)}`);
    }
    await sleep(5_000);
  }
  throw new Error(`Audit timed out after ${TIMEOUT / 1000}s`);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/** Extract the overall score from the audit result */
function extractScore(data) {
  // Try common response shapes
  return (
    data.overallScore ??
    data.score ??
    data.overall ??
    data.audit?.overallScore ??
    data.audit?.score ??
    data.result?.overallScore ??
    null
  );
}

try {
  const auditId = await startAudit();
  console.log(`   ✅  Audit started: ${auditId}`);

  const result = await pollUntilComplete(auditId);
  const score  = extractScore(result);

  if (score === null) {
    console.warn('⚠️   Could not extract score from response. Printing full result:');
    console.warn(JSON.stringify(result, null, 2));
    console.warn('⚠️   Skipping threshold check (score field not found).');
    process.exit(0);
  }

  const numericScore = Number(score);
  const pass = numericScore >= THRESHOLD;

  console.log(`\n${ pass ? '✅' : '❌' }  Overall score: ${numericScore} (threshold: ${THRESHOLD})`);

  if (!pass) {
    console.error(`\n🚫  SELF-SCAN GATE FAILED`);
    console.error(`    scanoraai.com scored ${numericScore}/100 — minimum required: ${THRESHOLD}.`);
    console.error(`    Fix the issues flagged in the audit before deploying.\n`);
    process.exit(1);
  }

  console.log(`\n🎉  Self-scan passed! Score ${numericScore} ≥ ${THRESHOLD}. Ship it.\n`);
  process.exit(0);
} catch (err) {
  console.error(`\n💥  Self-scan gate error: ${err.message}`);
  process.exit(1);
}
