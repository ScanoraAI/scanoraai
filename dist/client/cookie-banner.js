// public/cookie-banner.js
// Self-contained analytics + cookie consent banner.
// Works with any Node.js app that serves HTML — no framework dependencies.
(function () {
  if (typeof window === 'undefined') return;

  var CONSENT_KEY = 'c2_analytics_consent';
  var CONSENT_EXPIRES_DAYS = 365;
  var SCC_URL = 'https://img1.wsimg.com/signals/js/clients/scc-c2/scc-c2.min.js';

  // ── Helpers ──────────────────────────────────────────────
  function getConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      var age = (Date.now() - data.timestamp) / (1000 * 60 * 60 * 24);
      if (age > CONSENT_EXPIRES_DAYS) {
        localStorage.removeItem(CONSENT_KEY);
        return null;
      }
      return data;
    } catch (_e) {
      localStorage.removeItem(CONSENT_KEY);
      return null;
    }
  }

  function saveConsent(analytics) {
    try {
      localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({ analytics: analytics, timestamp: Date.now() })
      );
    } catch (_e) {
      // localStorage disabled (Safari private mode, storage-blocked envs)
    }
  }

  // ── Tracking ─────────────────────────────────────────────
  var tracked = false;

  function track(eid, type, label, props) {
    window._signalsDataLayer = window._signalsDataLayer || [];
    window._signalsDataLayer.push({
      schema: 'add_event',
      version: 'v1',
      data: {
        eid: eid,
        type: type,
        event_label: label,
        custom_properties: Object.assign(
          {},
          props || {},
          { timestamp: new Date().toISOString(), source: 'paas-user-app' }
        )
      }
    });
  }

  function initTracking() {
    if (tracked) return;
    tracked = true;

    // Session + first pageview
    track('paas.website.session', 'session', 'start', {
      page_path: location.pathname,
      referrer: document.referrer
    });
    track('paas.website.pageview', 'pageview', document.title, {
      page_path: location.pathname,
      referrer: document.referrer
    });

    // Click tracking (capture phase)
    document.addEventListener(
      'click',
      function (e) {
        var el =
          e.target && e.target.closest
            ? e.target.closest('a, button, [role="button"]')
            : null;
        if (!el) return;
        var text = (el.textContent || '').trim().substring(0, 100);
        var elType = el.tagName.toLowerCase() === 'a' ? 'link' : 'button';
        var props = {
          element_type: elType,
          element_text: text,
          page_path: location.pathname
        };
        if (el.href) props.element_href = el.href;
        track('paas.website.click', 'click', text || elType, props);
      },
      true
    );

    // SPA route tracking
    var lastUrl = location.href;
    function trackPage() {
      if (location.href !== lastUrl) {
        track('paas.website.pageview', 'pageview', document.title, {
          page_path: location.pathname,
          referrer: lastUrl
        });
        lastUrl = location.href;
      }
    }
    window.addEventListener('popstate', trackPage);
    var origPush = history.pushState;
    var origReplace = history.replaceState;
    history.pushState = function () {
      origPush.apply(history, arguments);
      setTimeout(trackPage, 0);
    };
    history.replaceState = function () {
      origReplace.apply(history, arguments);
      setTimeout(trackPage, 0);
    };

    // Load SCC script
    var s = document.createElement('script');
    s.src = SCC_URL;
    s.async = true;
    document.head.appendChild(s);
  }

  // ── Cookie Banner UI ─────────────────────────────────────
  function showBanner() {
    var overlay = document.createElement('div');
    overlay.id = 'analytics-consent-banner';
    overlay.setAttribute('role', 'alertdialog');
    overlay.setAttribute('aria-live', 'polite');
    overlay.setAttribute('aria-label', 'Cookie consent');
    overlay.style.cssText =
      'position:fixed;bottom:0;left:0;right:0;z-index:99999;' +
      'background:#fff;border-top:1px solid #e5e7eb;box-shadow:0 -2px 8px rgba(0,0,0,.08);' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';

    overlay.innerHTML =
      '<div style="max-width:960px;margin:0 auto;padding:16px 20px;' +
      'display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap">' +
      '<p style="margin:0;font-size:14px;color:#374151;flex:1;min-width:200px">' +
      'We use cookies to collect analytics on how visitors interact with this site. ' +
      '<a href="https://www.godaddy.com/legal/agreements/privacy-policy" ' +
      'target="_blank" rel="noopener noreferrer" ' +
      'style="color:#1d4ed8;text-decoration:underline">Learn more</a>' +
      '</p>' +
      '<div style="display:flex;gap:8px;flex-shrink:0">' +
      '<button id="cb-decline" style="padding:6px 16px;font-size:13px;border-radius:6px;' +
      'border:1px solid #d1d5db;background:#fff;color:#374151;cursor:pointer">Decline</button>' +
      '<button id="cb-accept" style="padding:6px 16px;font-size:13px;border-radius:6px;' +
      'border:none;background:#111827;color:#fff;cursor:pointer">Accept</button>' +
      '</div></div>';

    document.body.appendChild(overlay);

    document.getElementById('cb-accept').addEventListener('click', function () {
      saveConsent(true);
      initTracking();
      overlay.remove();
    });
    document.getElementById('cb-decline').addEventListener('click', function () {
      saveConsent(false);
      overlay.remove();
    });
  }

  // ── Init ─────────────────────────────────────────────────
  var consent = getConsent();
  if (!consent) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', showBanner);
    } else {
      showBanner();
    }
  } else if (consent.analytics) {
    initTracking();
  }

  // Allow programmatic revocation
  window.revokeAnalyticsConsent = function () {
    localStorage.removeItem(CONSENT_KEY);
    var existing = document.getElementById('analytics-consent-banner');
    if (existing) existing.remove();
    showBanner();
  };
})();
