const {execSync, spawn} = require('child_process');
const fs = require('fs');
const ROOT = '/home/zfr6rwssd45a/repositories/scanoraai';
const LOG = '/home/zfr6rwssd45a/polish-scanoraai.log';
if (process.env.POLISH_CHILD !== '1') {
  const fd = fs.openSync(LOG, 'a');
  const child = spawn(process.execPath, [__filename], {cwd: ROOT, detached: true, stdio: ['ignore', fd, fd], env: Object.assign({}, process.env, {POLISH_CHILD: '1'})});
  child.unref();
  console.log('started ' + child.pid);
  process.exit(0);
}
const log = m => fs.appendFileSync(LOG, '[' + new Date().toISOString() + '] ' + m + '\n');
const NODEBIN = '/home/zfr6rwssd45a/nodevenv/repositories/scanoraai/24/bin';
const run = (c, t) => { log('$ ' + c); const o = execSync(c, {cwd: ROOT, shell: '/bin/bash', encoding: 'utf8', timeout: t || 900000, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], env: Object.assign({}, process.env, {PATH: NODEBIN + ':' + process.env.PATH})}); log((o || '').slice(-2500)); return o; };
const EDITS = [
 ['src/components/DemoModal.tsx', "import DemoControls from './DemoControls';", "import DemoControls from './DemoControls';\nimport { engineConfig } from '@/lib/engine-config';"],
 ['src/components/DemoModal.tsx', 'Our AI analyzes 10,000+ signals across design, SEO, performance, and UX — then rebuilds it.', 'Our engine checks {engineConfig.signalCount} signals across design, SEO, performance, and UX — then rebuilds it.'],
 ['src/components/home/CaseStudySection.tsx', ' and Google Search Console impressions climbed ${siteClaims.trust.avgScoreImprovement} in the following month.', ' on the same hosting.'],
 ['src/components/HeroBeforeAfterMorph.tsx', '✓ Trusted by 500+ businesses', '✓ Sample site preview'],
 ['src/pages/contact.tsx', "note: 'We respond within 24 hours',", "note: 'We aim to reply within one business day',"],
 ['src/pages/contact.tsx', 'Contact the ScanoraAI team. Questions about your audit, partnership enquiries, or bug reports — we respond within 24 hours.', 'Contact ScanoraAI. Questions about your audit, partnership enquiries, or bug reports — we aim to reply within one business day.'],
 ['src/pages/contact.tsx', 'Questions about your audit, partnership enquiries, or bug reports — we respond within 24 hours.', 'Questions about your audit, partnership enquiries, or bug reports — we aim to reply within one business day.'],
 ['src/pages/contact.tsx', 'Contact ScanoraAI — we respond within 24 hours', 'Contact ScanoraAI'],
 ['src/pages/contact.tsx', 'Questions, partnerships, or bug reports — we respond within 24 hours.', 'Questions, partnerships, or bug reports — we aim to reply within one business day.'],
 ['src/pages/contact.tsx', 'Expected reply: within 24 hours', 'Typical reply: within one business day'],
 ['src/pages/contact.tsx', "We'll respond within 24 hours.", 'We aim to reply within one business day.'],
 ['src/pages/contact.tsx', "we'll reply within 24 hours to schedule.", "we'll aim to reply within one business day to schedule."],
 ['src/pages/contact.tsx', 'Interested in ongoing optimisation, monthly performance reviews, and a dedicated account manager?', 'Interested in ongoing optimisation and monthly performance reviews?'],
 ['src/pages/contact.tsx', 'We typically respond within 24 hours on business days.', 'We aim to reply within one business day on business days.'],
 ['src/pages/contact.tsx', 'Get in touch with the ScanoraAI team. Questions, partnerships, or bug reports.', 'Get in touch with ScanoraAI. Questions, partnerships, or bug reports.'],
 ['src/pages/guarantee.tsx', '— we respond within 24 hours.', '— we aim to reply within one business day.'],
 ['src/pages/blog/index.tsx', 'Written by the ScanoraAI team.', 'Written by ScanoraAI.'],
 ['src/pages/blog/index.tsx', 'written by the ScanoraAI team.', 'written by ScanoraAI.'],
 ['src/server/api/contact/POST.ts', "we'll get back to you within 24 hours (usually faster).", 'we aim to reply within one business day (usually faster).'],
 ['src/server/api/contact/POST.ts', "We'll get back to you within 24 hours (usually faster).", 'We aim to reply within one business day (usually faster).'],
 ['src/server/order-emails.ts', '(Watch your inbox — usually within a few hours, definitely within 24 hours.)', '(Watch your inbox — usually within a few hours, within one business day at the latest.)'],
 ['src/server/order-emails.ts', '`— The ScanoraAI team`', '`— ScanoraAI`'],
 ['src/server/order-emails.ts', '— The ScanoraAI team</p>', '— ScanoraAI</p>'],
 ['src/server/welcome-email.ts', '— The ScanoraAI team</p>', '— ScanoraAI</p>'],
 ['src/server/welcome-email.ts', '`— The ScanoraAI team`', '`— ScanoraAI`'],
 ['src/components/ManagedRebuildModal.tsx', "we&apos;ll reach out within 24 hours to get started.", "we&apos;ll aim to reach out within one business day to get started."],
 ['src/components/ManagedRebuildModal.tsx', 'within 24 hours to confirm scope and pricing', 'within one business day to confirm scope and pricing'],
];
try {
  run('git fetch origin');
  run('git merge --ff-only origin/main');
  let fails = 0;
  const cache = {};
  for (const [f, a, b] of EDITS) {
    const t = cache[f] !== undefined ? cache[f] : fs.readFileSync(ROOT + '/' + f, 'utf8');
    if (t.indexOf(a) === -1) { if (t.indexOf(b) !== -1) { log('ALREADY ' + f); } else { log('MISS ' + f + ' :: ' + a.slice(0, 60)); fails++; } cache[f] = t; continue; }
    cache[f] = t.split(a).join(b);
    log('OK ' + f);
  }
  for (const f of Object.keys(cache)) fs.writeFileSync(ROOT + '/' + f, cache[f]);
  if (fails) { log('ABORT: ' + fails + ' replacements missed'); process.exit(1); }
  run('git rm -q public/scanoraai-deploy.tar.gz || true');
  if (!fs.existsSync(ROOT + '/node_modules/.bin/vite')) { log('no vite in node_modules - running npm ci'); run('npm ci --include=dev --no-audit --no-fund'); }
  run(process.execPath + ' --max-old-space-size=4096 scripts/build.mjs');
  run('git add -A');
  run('git -c user.name=ScanoraAI -c user.email=admin@scanoraai.com commit -m "polish(honesty+cwv): drop invented claims and team language, soften reply promises, non-blocking fonts, remove public deploy archive"');
  run('git push origin main');
  log('DONE ' + run('git rev-parse HEAD').trim());
} catch (e) {
  log('ABORT ' + (e.stderr || e.message || '').toString().slice(-1500));
}
