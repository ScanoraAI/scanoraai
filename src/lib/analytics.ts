/**
 * analytics.ts — lightweight client-side event tracking.
 *
 * Uses the browser's native sendBeacon / fetch to POST events to /api/analytics.
 * Falls back silently if the endpoint is unavailable (no errors thrown to users).
 *
 * Usage:
 *   import { trackEvent, trackPageView } from '@/lib/analytics';
 *   trackPageView('/pricing');
 *   trackEvent('cta_click', { label: 'hero_audit_button' });
 */

import { shouldSuppressAnalytics } from '@/lib/private-routes';

interface EventPayload {
  event: string;
  page?: string;
  label?: string;
  value?: string | number;
  timestamp?: number;
  [key: string]: unknown;
}

function getSessionId(): string {
  const key = 'rvr_sid';
  let sid = sessionStorage.getItem(key);
  if (!sid) {
    sid = Math.random().toString(36).slice(2) + Date.now().toString(36);
    sessionStorage.setItem(key, sid);
  }
  return sid;
}

export function trackEvent(event: string, extra: Omit<EventPayload, 'event'> = {}): void {
  try {
    const page = typeof window !== 'undefined' ? window.location.pathname : undefined;
    // Report URLs are access tokens. An event fired on one is dropped here,
    // before the outbound data layer or the beacon, so the token never reaches
    // the sink. Dropping (not masking) is deliberate: there is no analytics
    // value in a report view that is worth keeping the path for.
    if (shouldSuppressAnalytics(page)) return;
    const payload: EventPayload = {
      event,
      ...(page !== undefined ? { page } : {}),
      timestamp: Date.now(),
      session: getSessionId(),
      ...extra,
    };

    // Push to GoDaddy Signals data layer
    if (typeof window !== 'undefined') {
      (window as any)._signalsDataLayer = (window as any)._signalsDataLayer || [];
      (window as any)._signalsDataLayer.push({
        schema: 'add_event',
        version: 'v1',
        data: {
          eid: `paas.website.${event}`,
          type: 'custom',
          event_label: event,
          custom_properties: {
            page_path: page,
            timestamp: new Date().toISOString(),
            source: 'paas-user-app',
            ...extra,
          },
        },
      });
    }

    // Also beacon to internal /api/analytics endpoint
    const body = JSON.stringify(payload);
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics', new Blob([body], { type: 'application/json' }));
    } else {
      fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body,
        keepalive: true,
      }).catch(() => {/* silent */});
    }
  } catch {
    // Never throw — analytics must never break the app
  }
}

export function trackPageView(path?: string): void {
  trackEvent('page_view', { page: path ?? (typeof window !== 'undefined' ? window.location.pathname : '/') });
}

export function trackCTAClick(label: string, destination?: string): void {
  trackEvent('cta_click', { label, destination });
}

export function trackAuditStart(url: string): void {
  trackEvent('audit_start', { label: 'audit_form', value: url });
}

export function trackWaitlistSignup(email?: string): void {
  trackEvent('waitlist_signup', { label: 'lead_capture', value: email ? 'provided' : 'unknown' });
}

export function trackAuditComplete(domain: string, score: number): void {
  trackEvent('audit_complete', { label: 'audit_result', value: score, domain });
}

export function trackPricingCTA(plan: string): void {
  trackEvent('pricing_cta_click', { label: plan });
}

export function trackAIChatOpen(domain: string): void {
  trackEvent('ai_chat_open', { label: 'audit_chat', domain });
}

export function trackCheckoutStart(plan?: string): void {
  trackEvent('checkout_start', { label: plan ?? 'checkout' });
}

export function trackContactEnquiry(reason?: string): void {
  trackEvent('contact_enquiry', { label: reason ?? 'general' });
}
