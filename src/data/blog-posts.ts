export interface BlogPost {
  slug: string;
  title: string;
  description: string;
  date: string;           // ISO date string
  readingTime: number;    // minutes
  tags: string[];
  content: string;        // HTML string (safe — authored by us)
}

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'what-is-core-web-vitals',
    title: 'What Are Core Web Vitals? The Complete 2026 Guide',
    description: 'Core Web Vitals are Google\'s official page-experience signals used directly in search ranking. Learn what LCP, INP, and CLS mean and how to improve each one.',
    date: '2026-05-12',
    readingTime: 8,
    tags: ['Core Web Vitals', 'SEO', 'Page Speed'],
    content: `
<h2>Why Core Web Vitals matter for SEO</h2>
<p>Google officially incorporated Core Web Vitals into its ranking algorithm in 2021 as part of the Page Experience update. In 2024, Interaction to Next Paint (INP) replaced First Input Delay (FID) as the third metric. Together, these three signals measure how real users <em>experience</em> your pages — not just how fast they technically load.</p>
<p>A poor Core Web Vitals score doesn't just hurt ranking — it hurts conversion. Google's own research shows that pages meeting Core Web Vitals thresholds see a 24% lower abandonment rate than those that don't.</p>

<h2>The three Core Web Vitals explained</h2>

<h3>Largest Contentful Paint (LCP)</h3>
<p>LCP measures how long it takes for the largest visible content element — usually a hero image or heading — to render on screen. Google's threshold:</p>
<ul>
  <li><strong>Good:</strong> under 2.5 seconds</li>
  <li><strong>Needs improvement:</strong> 2.5 – 4.0 seconds</li>
  <li><strong>Poor:</strong> over 4.0 seconds</li>
</ul>
<p>The most common LCP killers are render-blocking resources, slow server response times (TTFB), and unoptimised images without <code>loading="eager"</code> and explicit width/height attributes on the above-the-fold image.</p>

<h3>Interaction to Next Paint (INP)</h3>
<p>INP replaced First Input Delay in March 2024. Where FID only measured the delay before the browser started processing an interaction, INP measures the full duration from user interaction to the next visual update. Good INP is under 200 ms. Over 500 ms is poor. Heavy JavaScript on the main thread — especially third-party scripts — is the leading cause of poor INP.</p>

<h3>Cumulative Layout Shift (CLS)</h3>
<p>CLS quantifies how much the page layout shifts unexpectedly during load. A score of 0.1 or lower is good; above 0.25 is poor. The most common cause is images or embeds without declared dimensions, and web fonts that cause text to reflow once they load (FOUT).</p>

<h2>How to measure Core Web Vitals</h2>
<p>There are two types of data: lab data (simulated, instant) and field data (real users, collected over 28 days). Google uses <strong>field data</strong> for ranking — specifically the 75th percentile of all page loads on your site.</p>
<ul>
  <li><strong>PageSpeed Insights</strong> — shows both lab and field data for any URL</li>
  <li><strong>Google Search Console</strong> — Core Web Vitals report across your whole site</li>
  <li><strong>Chrome DevTools</strong> — Performance panel for lab debugging</li>
  <li><strong>ScanoraAI</strong> — runs a live PSI audit and surfaces the exact elements causing each metric to fail</li>
</ul>

<h2>Quick wins to improve each metric</h2>
<p><strong>LCP:</strong> Preload the hero image (<code>&lt;link rel="preload" as="image"&gt;</code>), use a CDN, and compress images to WebP. Aim for TTFB under 800 ms.</p>
<p><strong>INP:</strong> Defer non-critical JavaScript, move heavy work off the main thread with Web Workers, and audit third-party tag payloads.</p>
<p><strong>CLS:</strong> Add explicit width and height to every image and embed, use <code>font-display: optional</code> or preload fonts, and avoid inserting DOM nodes above existing content.</p>

<h2>The bottom line</h2>
<p>Core Web Vitals are measurable, fixable, and directly tied to both ranking and revenue. Run a free audit on ScanoraAI to see exactly where your site stands and get a prioritised fix list in under 60 seconds.</p>
`,
  },
  {
    slug: 'improve-lcp-score',
    title: 'How to Fix a Poor LCP Score: 9 Proven Techniques',
    description: 'Largest Contentful Paint is the Core Web Vital most sites fail first. Here are nine specific, actionable techniques to get your LCP under 2.5 seconds.',
    date: '2026-05-20',
    readingTime: 7,
    tags: ['LCP', 'Core Web Vitals', 'Performance'],
    content: `
<h2>Why LCP is the hardest Core Web Vital to fix</h2>
<p>Cumulative Layout Shift has a clear set of causes. INP is usually a JavaScript problem. But LCP is the result of your entire delivery pipeline — server speed, network, render-blocking resources, and image handling — all adding up. A single slow step anywhere in that chain pushes LCP above 2.5 s.</p>
<p>Here are the nine highest-impact changes you can make, ordered roughly by effort.</p>

<h2>1. Eliminate render-blocking resources</h2>
<p>Any <code>&lt;link rel="stylesheet"&gt;</code> or <code>&lt;script&gt;</code> in <code>&lt;head&gt;</code> without <code>async</code> or <code>defer</code> blocks the browser from rendering anything. Use Chrome DevTools' Coverage tab to find CSS that isn't used above the fold, inline it, and load the rest asynchronously with <code>media="print" onload="this.media='all'"</code>.</p>

<h2>2. Preload the LCP image</h2>
<p>If your LCP element is an image, the browser doesn't discover it until it parses the DOM. A preload hint moves discovery to the very start of the request waterfall:</p>
<pre><code>&lt;link rel="preload" as="image" href="/hero.webp" fetchpriority="high"&gt;</code></pre>
<p>Combine this with <code>fetchpriority="high"</code> on the <code>&lt;img&gt;</code> tag itself — never use <code>loading="lazy"</code> on the LCP element.</p>

<h2>3. Reduce Time to First Byte (TTFB)</h2>
<p>LCP can't start until the first byte arrives. If TTFB is above 800 ms, fix it before anything else. Options: switch to a faster host, enable server-side caching, move to edge/CDN rendering, or reduce database query time on the critical path.</p>

<h2>4. Serve images in modern formats</h2>
<p>WebP is typically 25–35% smaller than JPEG at the same quality. AVIF is 40–50% smaller but has slightly lower browser support. Use the <code>&lt;picture&gt;</code> element to serve AVIF with WebP fallback:</p>
<pre><code>&lt;picture&gt;
  &lt;source srcset="hero.avif" type="image/avif"&gt;
  &lt;source srcset="hero.webp" type="image/webp"&gt;
  &lt;img src="hero.jpg" alt="..." width="1200" height="630"&gt;
&lt;/picture&gt;</code></pre>

<h2>5. Use a CDN</h2>
<p>A content delivery network serves your static assets from the edge node closest to each user. This alone can cut LCP by 300–800 ms for users who are geographically far from your origin server. Cloudflare's free tier is sufficient for most small to medium sites.</p>

<h2>6. Enable compression</h2>
<p>Brotli compresses text assets (HTML, CSS, JS) 15–20% more efficiently than gzip. If your server returns <code>Content-Encoding: gzip</code>, switching to Brotli is a free win. On nginx: <code>brotli on; brotli_comp_level 6;</code>.</p>

<h2>7. Remove unused CSS and JavaScript</h2>
<p>Every byte of CSS and JS the browser downloads, parses, and executes delays first render. Use a bundler like Vite or Rollup with tree-shaking and dynamic imports. Run PageSpeed Insights to see exactly how many KBs of unused code are being loaded.</p>

<h2>8. Declare image dimensions explicitly</h2>
<p>Without <code>width</code> and <code>height</code> attributes, the browser doesn't know how much space to reserve for an image. It can't start layout until the image loads, which delays LCP. Always set both attributes — even on responsive images, since the browser uses the aspect ratio, not the pixel values.</p>

<h2>9. Use resource hints for third-party origins</h2>
<p>If your LCP element depends on a font or image from a third-party domain (e.g. Google Fonts, a CMS image CDN), add a preconnect hint to eliminate the DNS + TCP + TLS handshake from the critical path:</p>
<pre><code>&lt;link rel="preconnect" href="https://fonts.gstatic.com" crossorigin&gt;</code></pre>

<h2>Next step</h2>
<p>Run a free ScanoraAI audit to see your current LCP score, what your LCP element actually is, and which of the above fixes will have the biggest impact on your specific site.</p>
`,
  },
  {
    slug: 'seo-audit-checklist',
    title: 'The Complete SEO Audit Checklist for 2026 (32 Points)',
    description: 'A step-by-step technical SEO audit checklist covering crawlability, Core Web Vitals, on-page signals, structured data, and mobile usability — with tools for each check.',
    date: '2026-06-01',
    readingTime: 11,
    tags: ['SEO Audit', 'Technical SEO', 'Checklist'],
    content: `
<h2>How to use this checklist</h2>
<p>Work through each section in order — crawlability issues at the top of the list can mask problems further down, so there's no point optimising page speed on a URL that's accidentally blocked from indexing. Tools needed: Google Search Console, ScanoraAI (free), Chrome DevTools, and Screaming Frog (free up to 500 URLs).</p>

<h2>Section 1: Crawlability &amp; Indexation (8 checks)</h2>
<ol>
  <li><strong>robots.txt exists and is correct</strong> — visit <code>/robots.txt</code>. Confirm it doesn't accidentally disallow <code>/</code> and that your sitemap URL is declared.</li>
  <li><strong>XML sitemap submitted</strong> — in Google Search Console, go to Sitemaps. Confirm your sitemap is submitted and shows no errors.</li>
  <li><strong>No noindex on important pages</strong> — check your templates for <code>&lt;meta name="robots" content="noindex"&gt;</code>. Run Screaming Frog and filter by "Indexability: Non-Indexable".</li>
  <li><strong>Canonical tags are correct</strong> — every page should either self-canonical or point to the preferred version. Canonicals to 404s or redirects are a common bug.</li>
  <li><strong>No orphan pages</strong> — pages with no internal links are hard for Google to discover. Use Screaming Frog's "Orphan Pages" report.</li>
  <li><strong>Redirect chains are short</strong> — more than one redirect hop wastes crawl budget and loses link equity. Audit with Screaming Frog and flatten chains to a single 301.</li>
  <li><strong>No broken internal links (4xx)</strong> — Screaming Frog's "Response Codes" filter. Fix or redirect every broken link.</li>
  <li><strong>HTTP redirects to HTTPS</strong> — test with <code>curl -I http://yourdomain.com</code>. Should return 301 immediately.</li>
</ol>

<h2>Section 2: Core Web Vitals &amp; Page Speed (6 checks)</h2>
<ol start="9">
  <li><strong>LCP under 2.5 s</strong> — run a ScanoraAI or PageSpeed Insights audit. Field data in Google Search Console is the ranking signal.</li>
  <li><strong>INP under 200 ms</strong> — check PageSpeed Insights "Diagnostics" for long tasks and heavy JavaScript.</li>
  <li><strong>CLS under 0.1</strong> — look for images without explicit dimensions and layout-shifting ads or embeds.</li>
  <li><strong>TTFB under 800 ms</strong> — measure with WebPageTest. If above 800 ms, investigate server response time before other optimisations.</li>
  <li><strong>No render-blocking resources</strong> — PageSpeed Insights "Eliminate render-blocking resources" opportunity.</li>
  <li><strong>Total page weight</strong> — aim for under 1 MB on mobile. Check with Chrome DevTools Network tab, disable cache, throttle to "Fast 4G".</li>
</ol>

<h2>Section 3: On-Page SEO (7 checks)</h2>
<ol start="15">
  <li><strong>Unique, descriptive title tags</strong> — 50–60 characters, contains primary keyword near the start. No duplicates across pages.</li>
  <li><strong>Meta descriptions present and unique</strong> — 120–160 characters, compelling and keyword-rich. Not ranking signals, but affect click-through rate.</li>
  <li><strong>One H1 per page</strong> — should match or be closely related to the title tag. No pages with zero or multiple H1s.</li>
  <li><strong>Heading hierarchy is logical</strong> — H2s under H1, H3s under H2s. Don't skip levels.</li>
  <li><strong>Images have descriptive alt text</strong> — not keyword-stuffed. Describes the image for screen readers and image search.</li>
  <li><strong>Internal linking uses descriptive anchor text</strong> — avoid "click here" and "read more". Use the target page's keyword as anchor text.</li>
  <li><strong>Content is at least 300 words on key pages</strong> — thin content is a negative signal. For competitive queries, aim for depth and comprehensiveness.</li>
</ol>

<h2>Section 4: Structured Data (4 checks)</h2>
<ol start="22">
  <li><strong>Schema markup present on key page types</strong> — at minimum: Organization on homepage, Article on blog posts, Product on product pages, FAQPage on FAQ sections.</li>
  <li><strong>No structured data errors</strong> — test with Google's Rich Results Test. Errors prevent rich snippets.</li>
  <li><strong>Breadcrumb schema on deep pages</strong> — helps Google understand site structure and enables breadcrumb display in SERPs.</li>
  <li><strong>LocalBusiness schema if applicable</strong> — include name, address, phone, opening hours for local SEO.</li>
</ol>

<h2>Section 5: Mobile &amp; UX (4 checks)</h2>
<ol start="26">
  <li><strong>Mobile-friendly test passes</strong> — use Google's Mobile-Friendly Test or ScanoraAI. Text should be readable without zooming, tap targets should be at least 44×44 px.</li>
  <li><strong>No intrusive interstitials</strong> — full-screen popups on mobile that appear immediately are a negative ranking signal. Sticky headers and banners are fine.</li>
  <li><strong>Viewport meta tag is set</strong> — <code>&lt;meta name="viewport" content="width=device-width, initial-scale=1"&gt;</code> must be present.</li>
  <li><strong>Font size is readable on mobile</strong> — body text should be at least 16 px on mobile. Google flags text smaller than 12 px.</li>
</ol>

<h2>Section 6: Security &amp; Technical (3 checks)</h2>
<ol start="30">
  <li><strong>HTTPS with valid certificate</strong> — check expiry date and that there are no mixed-content warnings in the browser console.</li>
  <li><strong>No sensitive pages indexed</strong> — search Google for <code>site:yourdomain.com inurl:admin</code> and similar. Add noindex to any admin, checkout, or user-specific pages.</li>
  <li><strong>Hreflang if multi-language</strong> — if you serve multiple languages or regions, hreflang attributes prevent duplicate content issues across versions.</li>
</ol>

<h2>Automate the technical checks</h2>
<p>Many of the above checks — especially sections 1, 2, 3, and 5 — can be run automatically in under 60 seconds with a ScanoraAI audit. You'll get a scored report with exact line-level fixes rather than having to interpret tool output yourself.</p>
`,
  },
  {
    slug: 'page-speed-affects-conversion',
    title: 'How Page Speed Affects Conversion Rate: The Data',
     description: "Slower pages don't just rank lower — they convert less. Here's the research linking load time to bounce rate, revenue, and conversion rate, with benchmarks by industry.",
    date: '2026-06-05',
    readingTime: 6,
    tags: ['Page Speed', 'Conversion Rate', 'Business Impact'],
    content: `
<h2>The business case for page speed</h2>
<p>Most conversations about page speed focus on SEO ranking. But the more immediate business impact is on conversion rate. A faster page means more visitors who were going to convert actually do — without any change to your offer, pricing, or copy.</p>

<h2>Key research findings</h2>
<p>The data here comes from Google, Akamai, Deloitte, and Cloudflare studies — all using large sample sizes of real users, not lab simulations.</p>

<h3>The 100 ms rule</h3>
<p>Akamai's research on retail sites found that a 100 ms improvement in page load time corresponded to a 1% increase in conversion rate. That sounds small, but at $10 M annual revenue it's $100 K from a single performance optimisation.</p>

<h3>The 1-second threshold</h3>
<p>Google's research shows that as page load time increases from 1 second to 3 seconds, the probability of a mobile visitor bouncing increases by 32%. From 1 second to 5 seconds, bounce probability increases 90%. From 1 to 10 seconds, it's 123%.</p>

<h3>Deloitte's retail study</h3>
<p>Deloitte's 2020 "Milliseconds Make Millions" study across retail, travel, luxury, and lead generation sites found that a 0.1-second improvement in load time increased conversion rates by 8.4% for retail sites and 10.1% for travel sites, and increased average order value by 9.2% on retail.</p>

<h3>The mobile gap</h3>
<p>Mobile users are significantly less tolerant of slow pages than desktop users. Google data shows 53% of mobile site visits are abandoned if pages take longer than 3 seconds to load. Yet the median mobile page takes 15.3 seconds to fully load — a dramatic gap between what users will tolerate and what most sites deliver.</p>

<h2>Industry benchmarks</h2>
<p>Good and acceptable LCP thresholds by industry (75th percentile of field data):</p>
<ul>
  <li><strong>E-commerce:</strong> Good = under 2.0 s (users expect speed; competitors are fast)</li>
  <li><strong>SaaS / B2B:</strong> Good = under 2.5 s (technical buyers tolerate slightly more)</li>
  <li><strong>Publishing / Content:</strong> Good = under 3.0 s (readers will wait for content they want)</li>
  <li><strong>Local / Small Business:</strong> Good = under 3.0 s (direct intent visitors are more patient)</li>
</ul>
<p>These are competitive benchmarks, not Google's thresholds. To outrank competitors, aim for the top quartile of your industry, not just "good" by Google's standard.</p>

<h2>The compounding effect</h2>
<p>Page speed affects multiple parts of the funnel simultaneously: Google ranks you higher (more traffic), the landing page loads faster (lower bounce rate), the checkout or form loads faster (higher conversion), and the confirmation page loads faster (better first impression). A site that improves from the 3rd to 1st quartile in speed in its niche could see 30–50% more revenue from organic traffic through compounding gains across these stages.</p>

<h2>Where to start</h2>
<p>The highest-ROI improvements are almost always: eliminating render-blocking resources, optimising the LCP image, and improving TTFB with server-side caching or a CDN. Run a free ScanoraAI audit to see your current scores and get a prioritised fix list — sorted by impact, not just severity.</p>
`,
  },
];

export function getPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find(p => p.slug === slug);
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}
