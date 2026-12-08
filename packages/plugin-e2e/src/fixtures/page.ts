import { Page, TestFixture } from '@playwright/test';
import { gte } from '../utils/version';

import { PlaywrightArgs } from '../types';
import { DEFAULT_LOCAL_STORAGE, DEFAULT_OPEN_FEATURE_FLAGS } from '../options';
import { setupOpenFeatureRoutes } from './openFeature';
import { overrideGrafanaBootData } from './scripts/overrideGrafanaBootData';
import { seedLocalStorage } from './scripts/seedLocalStorage';
import { handleMergedPreferencesRoute } from './userPreferencesRoute';
import { mirrorMigratedToggles } from './migratedFeatureToggles';

type PageFixture = TestFixture<Page, PlaywrightArgs>;

/**
 * This fixture ensures the feature toggles defined in the Playwright config are being used in Grafana frontend.
 *
 * Feature toggles are applied in two ways:
 * 1. Legacy: Added directly to the window.grafanaBootData.settings.featureToggles object via init script
 * 2. OpenFeature: Intercepted and merged into OFREP API responses (Grafana 12.1.0+)
 *
 * Legacy toggles that Grafana has since migrated to OpenFeature are also applied through OpenFeature, as the
 * frontend ignores them otherwise.
 *
 * The `featureToggles` option uses the legacy approach, apart from the migrated toggles above.
 * The `openFeature` option uses OFREP API interception and requires Grafana >= 12.1.0.
 *
 * The fixture also seeds localStorage with DEFAULT_LOCAL_STORAGE, so onboarding guides that cover page
 * controls start dismissed. The `localStorage` option is merged over the defaults and wins on conflict.
 * Only keys that aren't set yet are written, so a value the test or Grafana writes survives navigation.
 *
 * page.addInitScript adds a script which would be evaluated in one of the following scenarios:
 * - Whenever the page is navigated.
 * - Whenever the child frame is attached or navigated. In this case, the script is evaluated in the context of the
 *   newly attached frame.
 * The script is evaluated after the document was created but before any of its scripts were run.
 */
export const page: PageFixture = async (
  { page, featureToggles, openFeature, userPreferences, localStorage, grafanaVersion, selectors },
  use
) => {
  const hasFeatureToggles = Object.keys(featureToggles).length > 0;
  const mergedFlags = {
    ...DEFAULT_OPEN_FEATURE_FLAGS,
    ...mirrorMigratedToggles(featureToggles, openFeature.flags),
  };
  const hasOpenFeature = Object.keys(mergedFlags).length > 0;
  const hasUserPreferences = Object.keys(userPreferences).length > 0;

  // seed localStorage before any of Grafana's scripts read it. keys from the localStorage option win
  await page.addInitScript(seedLocalStorage, { ...DEFAULT_LOCAL_STORAGE, ...localStorage });

  // set up legacy feature toggle overrides via init script
  if (hasFeatureToggles || hasUserPreferences) {
    try {
      await page.addInitScript(overrideGrafanaBootData, { featureToggles, userPreferences });
      // override new k8s merged preferences API to ensure userPreferences are applied in the frontend
      await page.route('**/apis/preferences.grafana.app/*/namespaces/*/preferences/merged', (route) =>
        handleMergedPreferencesRoute(route, userPreferences)
      );
    } catch (error) {
      console.error('Failed to set feature toggles', error);
    }
  }

  // set up OpenFeature OFREP route interception BEFORE navigation
  // only runs if openFeature flags are provided and Grafana version >= 12.1.0
  if (hasOpenFeature && gte(grafanaVersion, '12.1.0')) {
    await setupOpenFeatureRoutes(page, mergedFlags, openFeature.latency ?? 0, selectors);
  }

  await page.goto('/');
  await use(page);
};
