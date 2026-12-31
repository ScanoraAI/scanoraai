// Source-level contract checks for the homepage SEO/trust copy. Run with node.
import { readFileSync } from 'node:fs';

function verify(read) {
 const files = {
 root: read("src/layouts/RootLayout.tsx"), home: read("src/pages/index.tsx"), faq:read("src/components/FaqSection.tsx"), b:read("src/components/HeroVariantB.tsx"), c:read("src/components/HeroVariantC.tsx"), trust:read("src/components/TrustLogosStrip.tsx"), methodology:read("src/pages/methodology.tsx"), shell:read("index.html")
 };
 const checks=[];
 function check(name,condition){ if(!condition) throw new Error(name); checks.push(name)}
 const title=files.root.match(/const defaultTitle = '([^']+)'/)?.[1], desc=files.root.match(/const defaultDescription =\s*'([^']+)'/)?.[1];
 check("search-focused title is concise", title?.length>=30 && title.length<=60 && title.includes("Website Audit") && title.includes("ScanoraAI"));
 check("description concise and qualified",desc?.length>=100&&desc.length<=160&&desc.includes("when available")&&desc.includes("No signup"));
 check("root shares title with OG and X",files.root.includes('property="og:title" content={defaultTitle}')&&files.root.includes('name="twitter:title" content={defaultTitle}'));
 check("root shares description with OG and X",files.root.includes('property="og:description" content={defaultDescription}')&&files.root.includes('name="twitter:description" content={defaultDescription}'));
 check("homepage does not override title/description inconsistently",!/<title>|<meta name="description"|<meta property="og:title"|<meta name="twitter:title"/.test(files.home));
 check("root noindex policy retained",files.root.includes("isPreviewHostname(host)")&&files.root.includes("privatePrefixes.some(")&&files.root.includes('content="noindex,nofollow"'));
 check("source main is native without redundant role",files.home.includes('<main id="main-content" className="bx-scope">')&&!files.home.includes('role="main"'));
 check("FAQ schema reads exact display answers",files.home.includes("FAQS.map(({ q, a })")&&files.home.includes('"acceptedAnswer": { "@type": "Answer", "text": a }')&&files.faq.includes("export const FAQS = [")&&files.faq.includes("FAQS.map((faq, i)"));
 check("free offer does not claim paid report is free",files.home.includes('Free audit overview and top findings; Lighthouse data when available.')&&!files.home.includes("entire report at no cost")&&files.faq.includes("optional paid upgrades"));
 check("paid services schema separates optimization from rebuild",files.home.includes('"name": "Site Optimization", "price": String(siteClaims.pricing.siteOptimization)')&&files.home.includes('"name": "Full Rebuild", "price": String(siteClaims.pricing.fullRebuild)'));
 check("no fake site search markup",!files.home.includes('"@type": "SearchAction"')&&!files.home.includes('"potentialAction"')&&files.home.includes('"@type": "WebSite"'));
 check("home page copy conditions provider measurements",files.home.includes("Core Web Vitals when available")&&files.home.includes("Lighthouse scores when available"));
 check("no universal seconds-based headline in A/mobile",!files.home.includes(">In Seconds.</span>")&&(files.home.match(/>For Free\.<\/span>/g)||[]).length===2);
 check("variant B no unverified revenue or traffic claims",!files.b.includes("'Avg. +31 pts score lift'")&&!files.b.includes("'Traffic up in 6 weeks'")&&!files.b.includes("'Conversions +22% avg.'")&&!files.b.includes(">+31 pts</div>"));
 check("variant B unverified rating removed",!files.b.includes("{['MK','TR','SL','JD'][i]}")&&!files.b.includes("<Star key="));
 check("variant B valid provider availability",files.b.includes("Lighthouse scores when available")&&files.b.includes("Review the top fixes for free"));
 check("variant C no 94 percent claim or guaranteed instant result",!files.c.includes(">94% of sites")&&!files.c.includes(">in Seconds</span>")&&files.c.includes("Lighthouse scores when available"));
 check("variant C clearly distinguishes free overview and paid managed service",files.c.includes("Free overview · No card required")&&files.c.includes("Optional managed services"));
 check("trust strip labels sources and checks accurately",files.trust.includes("3 counted runtime probes, plus 5 supplementary checks.")&&files.trust.includes("Availability varies"));
 check("all homepage verification links resolve to real methodology anchors",["third-party","verification","limits"].every(anchor=>files.trust.includes(`to="/methodology#${anchor}"`)&&files.methodology.includes(`id="${anchor}"`)));
 check("trust section references valid heading id",files.trust.includes('aria-labelledby="audit-sources-heading"')&&files.trust.includes('id="audit-sources-heading"'));
 check("no claims of automatic ranking or traffic boost in FAQ",files.faq.includes("not a guarantee of ranking or traffic improvements")&&!files.faq.includes("accessibility as ranking signals"));
 check("no unconditional verified scores in FAQ",files.faq.includes("labels estimated or unavailable data")&&!files.faq.includes("Every score is sourced from a verified third-party provider"));
 return checks;
}

const checks = verify(path => readFileSync(new URL('../' + path, import.meta.url), 'utf8'));
for (const check of checks) console.log('PASS ' + check);
console.log(checks.length + ' homepage SEO/trust source checks passed');
