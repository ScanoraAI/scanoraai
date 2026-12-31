// Local browser regression for the built self-audit route. Run after a clean
// client + SSR build. In isolated server processes, intercept ONLY the public
// self-audit file read (no production storage writes). No paid API calls.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { randomBytes } from 'node:crypto';
import { chromium, devices } from '@playwright/test';

const root = new URL('../', import.meta.url);
const fixture = {
  url: 'https://scanoraai.com/', scannedAt: '2026-12-30T09:15:00.000Z',
  metadata: { engineVersion: '12.99', pagesScanned: 3, signalsAnalyzed: 42 },
  auditFingerprint: 'integrated-test-fingerprint',
  scores: { overall: 72, seo: 65, performance: 80, ux: 75, design: 0 },
  dataSources: Object.fromEntries(['seo','performance','ux','design'].map(key=>[key,{verified:true,probe:true,lighthouse:false}])),
  thirdPartyResults: [{ providerName:'Fixture unavailable provider', available:false,
    error:'PRIVATE_PROVIDER_ERROR_FIXTURE', source:{citationUrl:'https://example.org/?api_key=PRIVATE_PROVIDER_KEY_FIXTURE'} }],
  signals: [{id:'fixture', title:'</script><script>window.fixtureXssExecuted=true</script>', evidenceLabel:'observed', description:'Fixture observation'}],
  internalSecret:'RAW_PRIVATE_REPORT_FIXTURE',
};
const fixtureRaw = JSON.stringify(fixture);
const temp = await fs.mkdtemp(path.join(os.tmpdir(),'scanora-self-audit-browser-'));
const preload = path.join(temp,'fixture.mjs');
await fs.writeFile(preload, `
  import fs from 'node:fs';
  import { syncBuiltinESMExports } from 'node:module';
  const target='/shared-storage/public/assets/self-audit-full.json';
  const mode=process.env.SELF_AUDIT_FIXTURE_MODE;
  const json=${JSON.stringify(fixtureRaw)};
  const originalRead=fs.readFileSync;
  const originalExists=fs.existsSync;
  fs.existsSync=function(file){return String(file)===target ? mode==='full' : originalExists.apply(this,arguments)};
  fs.readFileSync=function(file,options){
    if(String(file)!==target) return originalRead.apply(this,arguments);
    if(mode!=='full') throw Object.assign(new Error('Fixture unavailable'),{code:'ENOENT'});
    return typeof options==='string'||options?.encoding ? json : Buffer.from(json);
  };
  syncBuiltinESMExports();
  const actualFetch=globalThis.fetch;
  globalThis.fetch=(input,options)=>{
    const url=new URL(typeof input==='string'||input instanceof URL ? input : input.url);
    if(url.hostname!=='127.0.0.1' && url.hostname!=='localhost') return Promise.reject(new Error('External fetch disabled in local fixture'));
    return actualFetch(input,options);
  };
`);
let count = 0;
function check(label, condition) { assert.ok(condition,label); count++; console.log('PASS',label); }
async function getPort() {
  const probe = createServer();
  await new Promise((resolve,reject)=>{probe.once('error',reject);probe.listen(0,'127.0.0.1',resolve)});
  const port=probe.address().port;
  await new Promise((resolve,reject)=>probe.close(err=>err?reject(err):resolve()));
  return port;
}
async function stop(server) {
  if(server.exitCode!==null)return;
  server.kill('SIGTERM');
  await Promise.race([new Promise(resolve=>server.once('exit',resolve)),new Promise(resolve=>setTimeout(resolve,4000))]);
  if(server.exitCode===null)server.kill('SIGKILL');
}
let browser;
try {
  const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser=await chromium.launch({headless:true,...(executablePath?{executablePath}:{})});
  for(const mode of ['pending','full']) {
    const port=await getPort(),base='http://127.0.0.1:'+port;
    const server=spawn(process.execPath,['--import',preload,'app.cjs'],{
      cwd:root,env:{PATH:process.env.PATH,NODE_ENV:'production',HOST:'127.0.0.1',PORT:String(port),
        BETTER_AUTH_URL:base,BETTER_AUTH_SECRET:randomBytes(32).toString('hex'),
        DB_HOST:'127.0.0.1',DB_PORT:'1',DB_USER:'local_test',DB_PASSWORD:'local_test',DB_NAME:'local_test',SELF_AUDIT_FIXTURE_MODE:mode},
      stdio:['ignore','pipe','pipe'],
    });
    let log='';
    for(const stream of [server.stdout,server.stderr])stream.on('data',chunk=>{log=(log+chunk).slice(-8000)});
    try {
      let response;
      for(let n=0;n<40;n++){
        if(server.exitCode!==null)throw new Error('Fixture server exited');
        try{response=await fetch(base+'/self-audit',{signal:AbortSignal.timeout(5000)});if(response.status===200)break;}catch{}
        await new Promise(resolve=>setTimeout(resolve,250));
      }
      check(mode+' built SSR HTTP 200',response?.status===200);
      const html=await response.text();
      check(mode+' HTML has only one hydration seed',html.split('id="ssr-self-audit-route-data"').length===2);
      check(mode+' HTML contains no raw report private fields',!['RAW_PRIVATE_REPORT_FIXTURE','PRIVATE_PROVIDER_ERROR_FIXTURE','PRIVATE_PROVIDER_KEY_FIXTURE'].some(marker=>html.includes(marker)));
      for(const [name,options] of [['mobile',{viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true}],['desktop',{...devices['Desktop Chrome'],viewport:{width:1366,height:850}}]]) {
        const label=mode+' '+name,context=await browser.newContext(options);
        try{
          let initialLoaderCalls=0;
          await context.route('**/*',route=>{
            const u=new URL(route.request().url());
            if(u.origin===base && u.pathname==='/api/transparency/full')initialLoaderCalls++;
            return u.origin===base||['data:','blob:'].includes(u.protocol)?route.continue():route.abort();
          });
          const page=await context.newPage(), errors=[];
          page.on('pageerror',error=>errors.push(error.message));
          page.on('console',msg=>{if(/HydrateFallback|hydration|#418|#423|#425/i.test(msg.text()) && ['warning','error'].includes(msg.type()))errors.push(msg.text())});
          const direct=await page.goto(base+'/self-audit',{waitUntil:'networkidle'});
          const heading=mode==='full'?'Latest published full report':'Latest full report unavailable';
          const locator=page.getByRole('heading',{name:heading,exact:true});
          check(label+' direct HTTP 200',direct?.status()===200);
          check(label+' exactly one current-report heading',await locator.count()===1 && await locator.isVisible());
          check(label+' one main and one H1',await page.getByRole('main').count()===1 && await page.getByRole('heading',{level:1}).count()===1);
          check(label+' no hydration warning/page error: '+errors.join('; '),errors.length===0);
          check(label+' client did not rerun initial full report loader',initialLoaderCalls===0);
          check(label+' script injection not executed',await page.evaluate(()=>window.fixtureXssExecuted===undefined));
          if(mode==='full'){
            const section=page.locator('[aria-labelledby="current-report-heading"]');
            check(label+' actual target/date/version/fingerprint',/https:\/\/scanoraai\.com\//.test(await section.innerText()) && (await section.innerText()).includes('2026-12-30 09:15:00 UTC') && (await section.innerText()).includes('12.99') && (await section.innerText()).includes('integrated-test-fingerprint'));
            check(label+' verified zero preserved', (await section.innerText()).includes('0/100'));
          }
          const archive=page.getByText('Historical archive — May 2026 (separate snapshots)',{exact:true});
          check(label+' historical archive starts collapsed',!(await archive.evaluate(el=>el.parentElement.open)));
          await archive.click();
          check(label+' historical score accessible after expanding',await page.getByRole('heading',{name:'Archived staging score · May 29, 2026'}).isVisible());
          check(label+' archived Observatory has unavailable timestamp',await page.getByText(/Timestamp unavailable.*Archived A\+ claim/).isVisible());
        } finally { await context.close(); }
      }
    } catch(error) { console.error('Isolated server log tail:\n'+log); throw error; }
    finally{await stop(server);}
  }
  console.log('RESULT: '+count+' built self-audit browser assertions passed');
} finally{
  await browser?.close();
  await fs.rm(temp,{recursive:true,force:true});
}
