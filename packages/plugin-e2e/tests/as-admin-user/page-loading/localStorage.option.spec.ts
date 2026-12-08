import { test, expect } from '../../../src';

const MEGAMENU_GUIDE = 'grafana-assistant-megamenu-conversations-guide-done';
const NATIVE_CANVAS_GUIDE = 'grafana-assistant-native-canvas-guide-done';
const CUSTOM_KEY = 'plugin-e2e-localstorage-option';

test.use({ localStorage: { [MEGAMENU_GUIDE]: 'false', [CUSTOM_KEY]: 'set' } });

test('should merge the localStorage option over the defaults', async ({ page }) => {
  const values = await page.evaluate(
    (keys) => keys.map((key) => window.localStorage.getItem(key)),
    [MEGAMENU_GUIDE, NATIVE_CANVAS_GUIDE, CUSTOM_KEY]
  );
  // the option overrides one default, keeps the other and adds its own key
  expect(values).toEqual(['false', 'true', 'set']);
});
