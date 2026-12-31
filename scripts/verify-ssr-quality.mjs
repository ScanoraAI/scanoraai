// Regression checks against the actual built SSR entry point. Run after a
// clean client/server rebuild: node scripts/verify-ssr-quality.mjs
// Requires the declared Playwright dependency and an installed Chromium.
// Optional: PLAYWRIGHT_CHROMIUM_EXECUTABLE=/path/to/chromium.
// No production credentials, external HTTP requests, payments, or real ads.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createServer } from 'node:net';
import { chromium, devices } from '@playwright/test';

const root = new URL('../', import.meta.url);
const portProbe = createServer();
await new Promise((resolve, reject) => {
  portProbe.once('error', reject);
  portProbe.listen(0, '127.0.0.1', resolve);
});
const port = portProbe.address().port;
await new Promise((resolve, reject) => portProbe.close(err => err ? reject(err) : resolve()));
const base = 'http://127.0.0.1:' + port;
const server = spawn(process.execPath, ['app.cjs'], {
  cwd: root,
  env: {
    PATH: process.env.PATH, NODE_ENV: 'production', HOST: '127.0.0.1',
    PORT: String(port), BETTER_AUTH_URL: base,
    BETTER_AUTH_SECRET: randomBytes(32).toString('hex'),
    DB_HOST: '127.0.0.1', DB_PORT: '1', DB_USER: 'local_test',
    DB_PASSWORD: 'local_test', DB_NAME: 'local_test',
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let output = '';
for (const stream of [server.stdout, server.stderr]) {
  stream.on('data', chunk => { output = (output + chunk).slice(-8000); });
}
let browser;
let count = 0;
function check(label, condition) {
  assert.ok(condition, label);
  count++;
  console.log('PASS', label);
}
async function get(path) {
  const response = await fetch(base + path, { signal: AbortSignal.timeout(8000) });
  return { status: response.status, headers: response.headers, html: await response.text() };
}
async function waitForServer() {
  for (let attempt = 0; attempt < 40; attempt++) {
    if (server.exitCode !== null) throw new Error('SSR server exited before startup');
    try {
      const result = await get('/robots.txt');
      if (result.status === 200) return;
    } catch { /* wait for the isolated server */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('SSR server did not become ready');
}
try {
  await waitForServer();
  const robots = await get('/robots.txt');
  check('robots responds as text', robots.status === 200 && robots.headers.get('content-type')?.includes('text/plain'));
  const wildcard = robots.html.split('User-agent: *', 2)[1]?.split(/\n(?:\s*#|User-agent:)/, 1)[0] ?? '';
  for (const prefix of ['/audit-results', '/dashboard', '/report', '/api/', '/admin', '/profile', '/login', '/signup', '/my-orders', '/cart', '/checkout', '/forgot-password', '/reset-password']) {
    check('robots wildcard disallow ' + prefix, wildcard.split(/\r?\n/).includes('Disallow: ' + prefix));
  }
  check('robots sitemap directive', /^Sitemap:/m.test(robots.html));
  const ad = 'pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=';
  const routes = [
    ['/', 200, 1], ['/blog', 200, 1], ['/privacy', 200, 0],
    ['/terms', 200, 0], ['/contact', 200, 0], ['/pricing', 200, 0],
    ['/login', 200, 0], ['/not-a-real-route-smoke-404', 404, 0],
  ];
  for (const [path, status, ads] of routes) {
    const result = await get(path);
    check(path + ' SSR HTTP status', result.status === status);
    check(path + ' SSR AdSense script count', result.html.split(ad).length - 1 === ads);
    if (path === '/') check('SSR skip target', /id="page-content"/.test(result.html));
    if (path === '/privacy') check('SSR advertising disclosure', result.html.includes('Google AdSense'));
  }
  const llms = await get('/llms.txt');
  check('llms Markdown link', llms.status === 200 && llms.html.includes('[Website Audit & Fix Plan]('));
  const ads = await get('/ads.txt');
  check('ads.txt publisher record', ads.status === 200 && ads.html.includes('pub-6655342237063251'));

  const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
  browser = await chromium.launch({ headless: true, ...(executablePath ? { executablePath } : {}) });
  let errors = [];
  async function createDevice(options) {
    const context = await browser.newContext(options);
    await context.route('**/*', route => {
      const url = new URL(route.request().url());
      return url.origin === base || ['data:', 'blob:'].includes(url.protocol) ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && /hydration|#418|#423|#425/i.test(message.text())) errors.push(message.text());
    });
    return { context, page };
  }
  const mobile = await createDevice({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  let page = mobile.page;
  async function visit(path, status, description = path) {
    errors = [];
    const response = await page.goto(base + path, { waitUntil: 'networkidle' });
    check(description + ' browser status', response?.status() === status);
    check(description + ' no hydration or page errors: ' + errors.join('; '), errors.length === 0);
  }
  await visit('/', 200, 'mobile home');
  const skip = page.getByRole('link', { name: 'Skip to main content' });
  check('skip link points to main target', await skip.getAttribute('href') === '#page-content');
  await skip.focus();
  await page.keyboard.press('Enter');
  check('skip link moves focus', await page.locator('#page-content').evaluate(el => document.activeElement === el));
  check('newsletter accessible name', await page.getByRole('textbox', { name: 'Email address for newsletter' }).count() === 1);
  await visit('/privacy', 200);
  check('privacy disclosure visible', await page.getByText(/Google AdSense/i).first().isVisible());
  for (const [path, status] of [['/blog', 200], ['/pricing', 200], ['/contact', 200], ['/not-a-real-route-smoke-404', 404]]) {
    await visit(path, status);
  }
  await page.setViewportSize({ width: 1366, height: 850 });
  await visit('/', 200, 'wide mobile context home');
  await mobile.context.close();

  // A new non-touch desktop context tests a different client device, not just
  // a wide viewport on the mobile context.
  const desktop = await createDevice({ ...devices['Desktop Chrome'], viewport: { width: 1366, height: 850 } });
  page = desktop.page;
  check('desktop context is non-touch', await page.evaluate(() => navigator.maxTouchPoints === 0));
  await visit('/', 200, 'desktop home');
  const desktopSkip = page.getByRole('link', { name: 'Skip to main content' });
  check('desktop skip link points to main target', await desktopSkip.getAttribute('href') === '#page-content');
  await desktopSkip.focus();
  await page.keyboard.press('Enter');
  check('desktop skip link moves focus', await page.locator('#page-content').evaluate(el => document.activeElement === el));
  check('desktop newsletter accessible name', await page.getByRole('textbox', { name: 'Email address for newsletter' }).count() === 1);
  await visit('/privacy', 200, 'desktop privacy');
  check('desktop privacy disclosure visible', await page.getByText(/Google AdSense/i).first().isVisible());
  for (const [path, status] of [['/blog', 200], ['/pricing', 200], ['/contact', 200], ['/not-a-real-route-smoke-404', 404]]) {
    await visit(path, status, 'desktop ' + path);
  }
  await desktop.context.close();
  console.log('RESULT: ' + count + ' assertions passed');
} catch (error) {
  console.error(error);
  console.error('Isolated server log tail:\n' + output);
  process.exitCode = 1;
} finally {
  await browser?.close();
  if (server.exitCode === null) {
    server.kill('SIGTERM');
    await Promise.race([
      new Promise(resolve => server.once('exit', resolve)),
      new Promise(resolve => setTimeout(resolve, 4000)),
    ]);
    if (server.exitCode === null) server.kill('SIGKILL');
  }
}

