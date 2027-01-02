const{readFileSync,existsSync}=require("fs");
const{resolve}=require("path");
const p=resolve(__dirname,".env");
if(existsSync(p)){readFileSync(p,"utf-8").split(String.fromCharCode(10)).forEach(l=>{const t=l.trim();if(t&&t[0]!=="#"){const i=t.indexOf("=");if(i>0){const k=t.slice(0,i).trim();if(!(k in process.env))process.env[k]=t.slice(i+1).trim()}}})}
const tls=require("tls");const caFile="/home/zfr6rwssd45a/certs/isrg-root-yr.pem";if(existsSync(caFile)){if(typeof tls.setDefaultCACertificates!=="function"){console.error("[fatal] Node lacks setDefaultCACertificates; refusing to start");process.exit(1)}try{tls.setDefaultCACertificates([...tls.rootCertificates,readFileSync(caFile,"utf-8")])}catch(e){console.error("[fatal] CA bundle install failed");process.exit(1)}}
if(process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0'){console.error("[fatal] TLS certificate verification is disabled; refusing to start");process.exit(1)}
process.env.NODE_ENV="production";
process.env.BETTER_AUTH_URL=process.env.BETTER_AUTH_URL||"https://scanoraai.com";
// No hardcoded auth secret. Sessions and credential encryption both derive
// from BETTER_AUTH_SECRET, so a fallback value would mean a known key could
// sign sessions on a live site. Fail closed instead.
if(!process.env.BETTER_AUTH_SECRET){console.error("[fatal] BETTER_AUTH_SECRET is not set; refusing to start");process.exit(1)}
import(resolve(__dirname,"dist/server.bundle.mjs")).catch(e=>{console.error(e);process.exit(1)});
