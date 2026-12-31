// Deterministic PSI-only challenge regression against actual source. No paid
// requests: every PSI fetch is mocked, and the runner gate uses local fixtures.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const root=process.cwd(), temp=await fs.mkdtemp(path.join(root,'.psi-challenge-fixture-'));
const originalFetch=globalThis.fetch;
let checks=0;
function check(label, condition){assert.ok(condition,label);checks++;console.log('PASS',label)}
try{
  await build({
    absWorkingDir:root,
    entryPoints:['src/lib/pagespeed.ts','src/lib/psi-access-challenge.ts','src/server/api/audit/measurements.ts','src/server/api/audit/lighthouse-retry.ts'],
    outdir:temp,outbase:'src',bundle:true,platform:'node',format:'esm',packages:'external',
    alias:{'@':path.join(root,'src')},logLevel:'silent',
    splitting:true,
  });
  const load=async p=>import(pathToFileURL(path.join(temp,p)).href);
  const {detectPsiAccessChallenge}=await load('lib/psi-access-challenge.js');
  const {fetchLighthouseOutcome,fetchLighthouse}=await load('lib/pagespeed.js');
  const {collectAuditMeasurements,applyPsiChallengeProvenance}=await load('server/api/audit/measurements.js');
  const {fetchLighthouseWithRetryOutcome}=await load('server/api/audit/lighthouse-retry.js');
  const target='https://example.test/';
  const challengePath='https://example.test/cdn-cgi/challenge-platform/h/g/orchestrate/chl_page/v1';
  function genuine(score=.7, title='Acme Plumbing', requests=[], observation=2000){
    return {
      lighthouseResult:{
        finalDisplayedUrl:target,
        categories:{performance:{score},accessibility:{score:.8},seo:{score:.9},'best-practices':{score:.95}},
        audits:{'document-title':{id:'document-title',score:1,displayValue:title},
          'network-requests':{details:{items:requests.map(url=>({url}))}},
          'largest-contentful-paint':{numericValue:observation},
          'first-contentful-paint':{numericValue:1200},
          'cumulative-layout-shift':{numericValue:.03}},
      },
      loadingExperience:{metrics:{LARGEST_CONTENTFUL_PAINT_MS:{percentile:observation,category:'FAST'}}},
    };
  }
  const challenge=genuine(.99,'Security Verification',[challengePath],99999);
  check('exact rendered title + dedicated provider interstitial path',detectPsiAccessChallenge(challenge)==='challenge-heading-and-provider-path');
  check('generic HTTP 503 not a challenge',detectPsiAccessChallenge({lighthouseResult:{runtimeError:{message:'503 Service unavailable'}}})===null);
  check('ordinary contact form with CAPTCHA not a challenge',detectPsiAccessChallenge(genuine(.8,'Contact us',['https://www.google.com/recaptcha/api.js','https://challenges.cloudflare.com/turnstile/v0/api.js']))===null);
  check('substantive security article with marker words not a challenge',detectPsiAccessChallenge(genuine(.8,'Security Verification: webdriverCheck explained',[challengePath]))===null);
  check('title alone not enough',detectPsiAccessChallenge(genuine(.8,'Security Verification'))===null);
  check('ordinary Cloudflare JS detection asset not dedicated interstitial',detectPsiAccessChallenge(genuine(.8,'Security Verification',['https://example.test/cdn-cgi/challenge-platform/scripts/jsd/main.js']))===null);
  const instruction=genuine(.9,'Security Verification');
  instruction.lighthouseResult.audits['largest-contentful-paint-element']={details:{items:[{node:{snippet:'<p>Verify that you are human to continue.</p>',nodeLabel:'Verify that you are human to continue.'}}]}};
  check('title + distinct actual browser instruction corroborate',detectPsiAccessChallenge(instruction)==='challenge-heading-and-verified-instruction');
  const heading=genuine(.9,'');heading.lighthouseResult.audits['heading-order']={details:{items:[{node:{snippet:'<h1>Security Verification</h1>',selector:'h1'}},{node:{snippet:'<p>Enable JavaScript and cookies to continue.</p>'}}]}};
  check('two distinct observed nodes corroborate without title',detectPsiAccessChallenge(heading)==='challenge-heading-and-verified-instruction');
  const one=genuine(.9,'');one.lighthouseResult.audits['heading-order']={details:{items:[{node:{snippet:'<h1>Verify that you are human to continue.</h1>'}}]}};
  check('single node alone not corroboration',detectPsiAccessChallenge(one)===null);
  const runtime={lighthouseResult:{runtimeError:{message:'Browser verification required'},finalDisplayedUrl:challengePath}};
  check('explicit runtime verification + provider path corroborate',detectPsiAccessChallenge(runtime)==='challenge-runtime-and-provider-path');

  let requests=0;
  function mockResponses(responses){
    requests=0;
    globalThis.fetch=async url=>{
      assert.equal(new URL(String(url)).hostname,'www.googleapis.com');
      assert.ok(requests<responses.length,'unexpected retry or real network call');
      const data=responses[requests++];
      return new Response(JSON.stringify(data),{status:200,headers:{'Content-Type':'application/json'}});
    };
  }
  const key='fixture-key-not-real';
  mockResponses([challenge]);
  let outcome=await fetchLighthouseOutcome(target,'desktop',key);
  check('sentinel challenge returns typed unavailable result',outcome.kind==='access_challenge' && outcome.challengeRunsRejected===1);
  check('no additional PSI calls after confirmed sentinel challenge',requests===1);
  mockResponses([challenge]);
  outcome=await fetchLighthouseWithRetryOutcome(target,key);
  check('desktop retry wrapper does not retry a challenge',outcome.kind==='access_challenge' && requests===1);
  mockResponses([challenge]);
  check('legacy benchmark path returns null rather than challenge score',await fetchLighthouse(target,'mobile',key)===null && requests===1);

  mockResponses([genuine(.7,'Site title',[],2000),challenge,genuine(.8,'Site title',[],2300),genuine(.6,'Site title',[],1800),genuine(.4,'Site title',[],1500)]);
  outcome=await fetchLighthouseOutcome(target,'desktop',key);
  check('mixed outcome retains actual measurements',outcome.kind==='measured' && outcome.challengeRunsRejected===1 && outcome.metrics.runCount===4);
  const desktop=outcome.metrics;
  check('challenge score excluded from median and variation',desktop.performanceScore===65 && desktop.scoreMin===40 && desktop.scoreMax===80 && desktop.allPerformanceScores.length===4 && !desktop.allPerformanceScores.includes(99));
  check('challenge vitals excluded from median and raw primary record',desktop.lcpMs===1900 && desktop.rawPsiResponse.loadingExperience.metrics.LARGEST_CONTENTFUL_PAINT_MS.percentile!==99999);
  check('valid CrUX remains actual separate field evidence',desktop.crux.available===true && desktop.crux.lcpMs===2000);
  mockResponses(Array.from({length:5},()=>genuine(0)));
  outcome=await fetchLighthouseOutcome(target,'mobile',key);
  check('real zero performance preserved, not unknown or challenge',outcome.kind==='measured' && outcome.metrics.performanceScore===0 && outcome.metrics.runCount===5);
  const mobile=outcome.metrics;

  const goodProbe={finalUrl:target,statusCode:200,failureReason:null,pageTitle:'Acme Plumbing',
    rawHtml:'<html><body><h1>Acme Plumbing</h1><main><p>We fix leaking taps and install plumbing fixtures. Contact our licensed team for service and repairs.</p></main></body></html>',contentLength:160};
  const blockedProbe={...goodProbe,pageTitle:'Security Verification',rawHtml:'<h1>Security Verification</h1><p>Verify that you are human to continue.</p><script>var webdriverCheck=true;</script>'};
  let measurements=0;
  const measured=(metrics,challengeRunsRejected=0)=>async()=>{measurements++;return {kind:'measured',metrics,challengeRunsRejected}};
  const denied=async()=>{measurements++;return {kind:'access_challenge',challengeRunsRejected:1}};
  const unavailable=async()=>{measurements++;return {kind:'unavailable'}};
  let collected=await collectAuditMeasurements(target,{probe:async()=>blockedProbe,desktop:measured(desktop),mobile:measured(mobile)});
  check('raw pre-gate rejects before any PSI work',!collected.go&&collected.gate==='access_challenge'&&measurements===0);
  collected=await collectAuditMeasurements(target,{probe:async()=>goodProbe,desktop:denied,mobile:denied});
  check('PSI-only both strategies blocked: no score/provider stage',!collected.go&&collected.gate==='access_challenge'&&measurements===2&&collected.message.includes('no scores'));
  collected=await collectAuditMeasurements(target,{probe:async()=>goodProbe,desktop:denied,mobile:unavailable});
  check('one challenge and other unavailable: no structural-only score presented',!collected.go&&collected.gate==='access_challenge');
  collected=await collectAuditMeasurements(target,{probe:async()=>goodProbe,desktop:measured(desktop,1),mobile:denied});
  check('valid desktop, blocked mobile: partial provenance and no mobile lab',collected.go&&collected.lh===desktop&&collected.lhMobile===null&&collected.challenge.desktop==='partial'&&collected.challenge.mobile==='unavailable');
  let report={metrics:{mobileScore:83},fieldData:{available:true,lcpMs:2000}};
  applyPsiChallengeProvenance(report,collected.challenge,collected.lh,collected.lhMobile);
  check('blocked mobile score explicitly null, desktop field data unchanged',report.metrics.mobileScore===null&&report.fieldData.lcpMs===2000);
  collected=await collectAuditMeasurements(target,{probe:async()=>goodProbe,desktop:denied,mobile:measured(mobile)});
  check('blocked desktop with genuine mobile remains separately measurable',collected.go&&collected.lh===null&&collected.lhMobile===mobile&&collected.challenge.desktop==='unavailable');
  report={metrics:{mobileScore:83}};
  applyPsiChallengeProvenance(report,collected.challenge,collected.lh,collected.lhMobile);
  check('mobile zero and actual mobile CrUX preserved, no fabricated desktop substitute',report.metrics.mobileScore===0&&report.fieldData.available===true&&report.fieldData.lcpMs===2000);
  collected=await collectAuditMeasurements(target,{probe:async()=>goodProbe,desktop:unavailable,mobile:unavailable});
  check('ordinary unavailable PSI still allows explicitly structural-only result',collected.go&&collected.lh===null&&collected.lhMobile===null&&collected.challenge===null);
  console.log(`RESULT: ${checks} deterministic PSI challenge assertions passed (mocked fetch only)`);
}finally{
  globalThis.fetch=originalFetch;await fs.rm(temp,{recursive:true,force:true});
}
