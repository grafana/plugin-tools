import { BrowserContext, TestFixture } from '@playwright/test';

import { DEFAULT_LOCAL_STORAGE } from '../options';
import { PlaywrightArgs } from '../types';
import { seedLocalStorage } from './scripts/seedLocalStorage';

type ContextFixture = TestFixture<BrowserContext, PlaywrightArgs>;

/**
 * This fixture seeds localStorage, as described on the `localStorage` option. The script is added to the browser
 * context rather than to a page, so it runs before Grafana's scripts in every page of the test: the page fixture, the
 * temporary page that reads boot data, and any page the test opens itself.
 */
export const context: ContextFixture = async ({ context, localStorage }, use) => {
  await context.addInitScript(seedLocalStorage, { ...DEFAULT_LOCAL_STORAGE, ...localStorage });
  await use(context);
};
