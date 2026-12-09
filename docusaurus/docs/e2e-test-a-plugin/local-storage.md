---
id: local-storage
title: Local storage
description: How to set browser local storage values in end-to-end tests, and the values that plugin-e2e sets by default.
keywords:
  - grafana
  - plugins
  - plugin
  - testing
  - e2e
  - end-to-end
  - local storage
  - localStorage
  - onboarding
sidebar_position: 55
---

## Introduction

Every Playwright test starts with a new browser context, so the browser's `localStorage` is empty when the test starts. Grafana and its plugins keep some state in `localStorage`, such as whether a user has dismissed an onboarding guide. `@grafana/plugin-e2e` sets a few keys by default so that Grafana's own interface doesn't get in the way of your tests. You can also set keys of your own with the `localStorage` option.

## Default values

By default, `@grafana/plugin-e2e` marks the Grafana Assistant onboarding guides as dismissed:

| Key                                                   | Value  |
| ----------------------------------------------------- | ------ |
| `grafana-assistant-megamenu-conversations-guide-done` | `true` |
| `grafana-assistant-native-canvas-guide-done`          | `true` |

On Grafana Cloud, these guides show on every page until the user dismisses them, and they can cover page controls such as the **Save & test** button. Without these keys, a test that selects a covered control times out, and Playwright reports that an element `intercepts pointer events`. Grafana instances without the Assistant ignore these keys.

## Set values for all tests

Use the `localStorage` option to add keys or to override the default values. Your values are merged over the defaults, and your value wins when a key is in both. Values are strings, because `localStorage` only stores strings.

To set values for all tests, add the option to the Playwright configuration file:

```typescript
// playwright.config.ts
import { defineConfig } from '@playwright/test';
import { PluginOptions } from '@grafana/plugin-e2e';

export default defineConfig<PluginOptions>({
  testDir: './tests',
  use: {
    baseURL: 'http://localhost:3000',
    localStorage: {
      'myorg-myapp-onboarding-done': 'true',
    },
  },
  ...
});
```

## Set values in a specific test file

To set values for the tests in one file, call `test.use` at the top level of the file. For example, to show the Grafana Assistant mega menu guide in a test that covers it, set its key to `false`:

```typescript
import { test, expect } from '@grafana/plugin-e2e';

test.use({
  localStorage: {
    'grafana-assistant-megamenu-conversations-guide-done': 'false',
  },
});
```

:::note

`localStorage` is a worker option, like `featureToggles` and `openFeature`. Playwright doesn't allow `test.use` to set a worker option inside a `test.describe` block, so call it at the top level of the file. The values you set in a test file replace the values from the configuration file, rather than merging with them. The default values still apply unless you override them.

:::

## When the values are written

`@grafana/plugin-e2e` writes the values before Grafana's scripts run, every time a page loads in the test's browser context. This includes the `page` fixture, the pages that other fixtures open, and any page that your test opens with `context.newPage()`.

Only keys that aren't set yet are written. A value that your test or Grafana writes survives the next navigation, so you can change a value in the middle of a test:

```typescript
import { test, expect } from '@grafana/plugin-e2e';

const MEGA_MENU_GUIDE = 'grafana-assistant-megamenu-conversations-guide-done';

test('keeps a value the test sets after navigating', async ({ page }) => {
  await page.evaluate((key) => window.localStorage.setItem(key, 'false'), MEGA_MENU_GUIDE);
  await page.goto('/dashboards');
  expect(await page.evaluate((key) => window.localStorage.getItem(key), MEGA_MENU_GUIDE)).toBe('false');
});
```

:::note

If your test removes a key with `localStorage.removeItem`, the key is written again on the next page load. To keep a guide visible, set its key to `false` instead of removing it. A browser context that your test creates with `browser.newContext()` doesn't get these values.

:::
