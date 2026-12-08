import { BrowserContext, TestFixture } from '@playwright/test';

import { DEFAULT_LOCAL_STORAGE } from '../options';
import { PlaywrightArgs } from '../types';
import { seedLocalStorage } from './scripts/seedLocalStorage';

type ContextFixture = TestFixture<BrowserContext, PlaywrightArgs>;

/**
 * This fixture seeds localStorage with DEFAULT_LOCAL_STORAGE, so onboarding guides that cover page controls start
 * dismissed. The `localStorage` option is merged over the defaults and wins on conflict.
 *
 * The script is added to the browser context rather than to a page, so it runs before Grafana's scripts in every page
 * of the test: the page fixture, the temporary page that reads boot data, and any page the test opens itself. Only
 * keys that aren't set yet are written, so a value the test or Grafana writes survives navigation.
 */
export const context: ContextFixture = async ({ context, localStorage }, use) => {
  await context.addInitScript(seedLocalStorage, { ...DEFAULT_LOCAL_STORAGE, ...localStorage });
  await use(context);
};
