/**
 * analytics-loader.js
 *
 * Defers /analytics.js until the browser is idle so it never blocks
 * interactivity. Lives in /public/ as an external script so `script-src 'self'`
 * in our CSP covers it without needing 'unsafe-inline' or a hash.
 *
 * Single load path — see index.html. Idempotence guards below make this
 * structurally safe even if the IIFE re-runs (HMR, repeat injection, etc.).
 */
(function () {
  if (window.__analyticsLoaded) return;
  window.__analyticsLoaded = true;

  function loadAnalytics() {
    // Defence in depth: if a script tag for /analytics.js already
    // exists in the DOM, don't append a second one.
    if (document.querySelector('script[src="/analytics.js"]')) return;
    var s = document.createElement('script');
    s.src = '/analytics.js';
    s.async = true;
    document.body.appendChild(s);
  }

  if ('requestIdleCallback' in window) {
    requestIdleCallback(loadAnalytics, { timeout: 4000 });
  } else {
    window.addEventListener('load', function () {
      setTimeout(loadAnalytics, 2000);
    });
  }
})();
