// Actual orchestrator/axe entrypoints, with every other provider mocked.
// No browser launch, network request or AI call is permitted.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import {build} from 'esbuild';
import {pathToFileURL} from 'node:url';
const root=process.cwd(),temp=await fs.mkdtemp(path.join(root,'.axe-gate-'));
const prior=process.env.SCANORA_AXE_HEADLESS, originalFetch=globalThis.fetch;
let network=0,checks=0;
globalThis.fetch=async()=>{network++;throw Error('Outbound prohibited');};
const check=(label,condition)=>{assert.ok(condition,label);checks++;console.log('PASS',label);};
const mocks=new Map([
  ['./mozilla-observatory.js', `export const mozillaObservatoryProvider={id:'mozilla-obs',name:'mozilla-obs',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./w3c-validator.js', `export const w3cValidatorProvider={id:'w3c',name:'w3c',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./ssl-labs.js', `export const sslLabsProvider={id:'ssl-labs',name:'ssl-labs',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./safe-browsing.js', `export const safeBrowsingProvider={id:'safe-browsing',name:'safe-browsing',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./website-carbon.js', `export const websiteCarbonProvider={id:'website-carbon',name:'website-carbon',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./tech-detector.js', `export const techDetectorProvider={id:'tech-detector',name:'tech-detector',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./wappalyzer-provider.js', `export const wappalyzerProvider={id:'wappalyzer',name:'wappalyzer',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./wp-stack-health.js', `export const wpStackHealthProvider={id:'wp-stack-health',name:'wp-stack-health',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./crux-field.js', `export const cruxFieldProvider={id:'crux',name:'crux',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./tls-cert-health.js', `export const tlsCertHealthProvider={id:'tls-cert-health',name:'tls-cert-health',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./dns-health.js', `export const dnsHealthProvider={id:'dns-health',name:'dns-health',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./image-audit.js', `export const imageAuditProvider={id:'image-audit',name:'image-audit',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./wayback.js', `export const waybackProvider={id:'wayback',name:'wayback',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./content-seo-provider.js', `export const contentSeoProvider={id:'content-seo',name:'content-seo',defaultTimeoutMs:1000,run:async(_url,probe)=>({signals:[],facts:[{label:'original source markup',value:probe.rawHtml,observedAt:'2026-01-01T00:00:00Z'}],source:{name:'static HTML',homepage:'',citationUrl:'',licenseNote:''},durationMs:1,raw:{},category:'seo'})}`],
  ['./schema-validator-provider.js', `export const schemaValidatorProvider={id:'schema-validator',name:'schema-validator',defaultTimeoutMs:1000,run:async()=>null}`],
  ['./robots-sitemap.js', `export const robotsSitemapProvider={id:'robots-sitemap',name:'robots-sitemap',defaultTimeoutMs:1000,run:async()=>null}`],

  ['./ai-explanations.js', 'export const generateAiExplanations=async()=>new Map();export const buildVerifiedFix=()=>undefined;'],
  ['../ai-engine.js', "export const deriveEvidenceLabel=()=>'measured';"],
  ['playwright','throw Error("Browser import prohibited");'],
]);
try {
 await build({absWorkingDir:root,entryPoints:['src/lib/providers/orchestrator.ts','src/lib/providers/axe-accessibility.ts','src/lib/providers/axe-headless.ts','src/lib/signal-registry.ts'],outdir:temp,bundle:true,platform:'node',format:'esm',splitting:true,outExtension:{'.js':'.mjs'},plugins:[{name:'mock-other-providers',setup(b){b.onResolve({filter:/.*/},args=>mocks.has(args.path)?{path:args.path,namespace:'fixture'}:undefined);b.onLoad({filter:/.*/,namespace:'fixture'},args=>({contents:mocks.get(args.path),loader:'js'}));}}]});
 const load=name=>import(pathToFileURL(path.join(temp,name+'.mjs')).href);
 const {runProviders}=await load('providers/orchestrator');
 const {axeAccessibilityProvider}=await load('providers/axe-accessibility');
 const {runHeadlessAxe,isHeadlessAxeEnabled}=await load('providers/axe-headless');
 const {SIGNAL_SOURCES,SOURCE_COUNT_HEADLINE}=await load('signal-registry');
 const probe={rawHtml:'<html><body>Original input</body></html>',jsRendered:true,lighthouse:{strategy:'desktop'}};
 for(const flag of ['1','true','0']){
  process.env.SCANORA_AXE_HEADLESS=flag;
  check('flag '+flag+' cannot enable headless browser',!isHeadlessAxeEnabled());
  check('augmentation returns unavailable',await runHeadlessAxe('https://example.invalid',new AbortController().signal,probe)===null);
  check('main provider returns unavailable',await axeAccessibilityProvider.run('https://example.invalid',probe,new AbortController().signal)===null);
 }
 const report={signals:[{id:'psi:accessibility',title:'Lighthouse measured accessibility'}],scores:{overall:81,seo:80,design:80,ux:80,performance:84},grades:{overall:'B'},metadata:{signalsAnalyzed:1,dataPoints:[]}};
 const result=await runProviders('https://example.invalid',probe,report);
 const source=result.thirdPartyResults.find(r=>r.providerId==='axe-core');
 check('actual orchestrator marks provider deliberately disabled',source.available===false&&source.failureReason==='disabled');
 check('no axe grade, points, facts or time fabricated',source.grade===undefined&&source.signalCount===0&&source.facts.length===0&&source.durationMs===0);
 check('unavailable reason retained',source.error.includes('Independent rendered accessibility')&&result.metadata.dataPoints.join(' ').includes(source.error));
 const staticSource=result.thirdPartyResults.find(r=>r.providerId==='content-seo');
 check('static parser still receives original markup',staticSource.available===true&&staticSource.facts[0].value===probe.rawHtml);
 check('existing PSI signal preserved',result.signals.length===1&&result.signals[0].id==='psi:accessibility');
 check('valid baseline score preserved',result.scores.overall===81);
 check('probe not mislabeled as rendered',!('renderedHtml' in probe));
 check('registry discloses inactive source',SIGNAL_SOURCES.find(s=>s.id==='axe-core').note.includes('disabled')&&SOURCE_COUNT_HEADLINE.includes('availability varies'));
 check('no outbound fetches',network===0);
 console.log(checks+' no-network rendered accessibility regressions passed.');
} finally {
 if(prior===undefined)delete process.env.SCANORA_AXE_HEADLESS;else process.env.SCANORA_AXE_HEADLESS=prior;
 globalThis.fetch=originalFetch;
 await fs.rm(temp,{recursive:true,force:true});
}
