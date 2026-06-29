import { test, expect } from '@playwright/test';
import { startAudit, waitForReport } from './helpers';

/**
 * Honesty contract — the most important guard in the suite.
 *
 * When a target can't be audited (DNS failure, unreachable host, or a provider
 * outage), ScanoraAI must say so explicitly. It must NEVER invent a score to
 * fill the gap — the whole product promise is "real numbers or an honest
 * 'unavailable', never a fabricated one."
 *
 * We drive a deterministic failure by auditing an unresolvable host. The engine
 * should either reject at the pre-scan gate with a named reason, or surface
 * "unavailable" / "not measured" evidence labels — but it must not present a
 * confident overall score as if the site were really measured.
 *
 * If the team adds a provider fault-injection flag (e.g. ?__faultInject=ssl-labs),
 * prefer that for a more surgical single-provider-failure assertion and extend
 * this spec to check the rest of the report still renders with one "unavailable"
 * label.
 */
test.describe('Deliberately failing audit shows an honest failure, not a fake score', () => {
  test('unreachable host → explicit failure / unavailable, never a fabricated score', async ({ page }) => {
    const deadHost = `https://nonexistent-${Date.now()}-scanora-e2e.invalid`;
    await startAudit(page, deadHost);

    // The flow resolves to EITHER an honest gate-reject/error screen OR a report
    // whose values are explicitly marked unavailable. Wait for whichever lands.
    await Promise.race([
      page.getByText(
        /could not|couldn'?t|unreachable|does not resolve|doesn'?t resolve|failed|unavailable|not measured|try a different|invalid (url|site)/i,
      ).first().waitFor({ timeout: 90_000 }),
      waitForReport(page).catch(() => undefined),
    ]);

    const body = await page.locator('body').innerText();

    // Must contain an explicit honesty signal.
    expect(
      /could not|couldn'?t|unreachable|does not resolve|doesn'?t resolve|failed|unavailable|not measured|invalid (url|site)|gate/i.test(
        body,
      ),
      'expected an explicit failure / unavailable message for an unreachable host',
    ).toBeTruthy();

    // Must NOT present a confident perfect/near-perfect overall score for a site
    // that was never actually reachable.
    expect(
      /overall[^0-9]{0,20}(100|9[0-9])\s*\/?\s*100/i.test(body),
      'an unreachable site must not yield a fabricated high overall score',
    ).toBeFalsy();
  });
});
