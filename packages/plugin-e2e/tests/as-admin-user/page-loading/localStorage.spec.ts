import { test, expect } from '../../../src';

// listed here rather than imported, so that removing a key from the defaults fails this test
const DISMISSED_ONBOARDING_GUIDES = [
  'grafana-assistant-megamenu-conversations-guide-done',
  'grafana-assistant-native-canvas-guide-done',
];

test.describe('default localStorage', () => {
  test('should start with Grafana Assistant onboarding guides dismissed', async ({ page }) => {
    const values = await page.evaluate(
      (keys) => keys.map((key) => window.localStorage.getItem(key)),
      DISMISSED_ONBOARDING_GUIDES
    );
    expect(values).toEqual(DISMISSED_ONBOARDING_GUIDES.map(() => 'true'));
  });

  test('should keep the guides dismissed after navigating to another page', async ({ page }) => {
    await page.goto('/connections/datasources');
    const values = await page.evaluate(
      (keys) => keys.map((key) => window.localStorage.getItem(key)),
      DISMISSED_ONBOARDING_GUIDES
    );
    expect(values).toEqual(DISMISSED_ONBOARDING_GUIDES.map(() => 'true'));
  });

  test('should keep a value the test sets after navigating to another page', async ({ page }) => {
    const [key] = DISMISSED_ONBOARDING_GUIDES;
    await page.evaluate((key) => window.localStorage.setItem(key, 'false'), key);
    await page.goto('/connections/datasources');
    expect(await page.evaluate((key) => window.localStorage.getItem(key), key)).toBe('false');
  });
});
