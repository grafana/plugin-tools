---
id: alert-queries
title: Test alert queries
description: Test alert queries to ensure the plugin is compatible with alerting
keywords:
  - grafana
  - plugins
  - plugin
  - testing
  - e2e
  - data-source
  - alert queries
sidebar_position: 60
---

## Introduction

Backend data source plugins that have alerting [enabled](../../tutorials/build-a-data-source-backend-plugin.md#enable-grafana-alerting) can define alerts based on the data source queries. Before you can save an alert, the conditions for an alert definition are evalauted by the alert engine to ensure that the response from the data source is shaped correctly. If it is shaped correctly, then you can use the `alertRulePage` fixture to verify that alert rules can be created from the output of a query returned by the data source.

:::info
The APIs for end-to-end testing alert rules are only compatible with Grafana >=9.4.0.
:::

### Evaluating a new alert rule

The following example uses the `alertRulePage` fixture. With this fixture, the test starts in the page for adding a new alert rule. You then fill in the alert rule query and call the `evaluate` function. Evaluate clicks the `Preview` button which triggers a call to the `eval` endpoint to evaluate that the response of the data source query can be used to create an alert. The `toBeOK` matcher is used to verify that the evaluation was successful.

```ts
test('should evaluate to true if query is valid', async ({ page, alertRuleEditPage, selectors }) => {
  const queryA = alertRuleEditPage.getQueryRow();
  await queryA.datasource.set('gdev-prometheus');
  await queryA.locator.getByLabel('Code').click();
  await page.waitForFunction(() => window.monaco);
  await queryA.getByGrafanaSelector(selectors.components.CodeEditor.container).click();
  await page.keyboard.insertText('topk(5, max(scrape_duration_seconds) by (job))');
  await expect(alertRuleEditPage.evaluate()).toBeOK();
});
```

### Evaluating a provisioned alert rule

You can also use a provisioned alert rule to test that your data source is compatible with alerting. For example:

```ts
test('should evaluate to true when loading a provisioned query that is valid', async ({
  gotoAlertRuleEditPage,
  readProvisionedAlertRule,
}) => {
  const alertRule = await readProvisionedAlertRule({ fileName: 'alerts.yml' });
  const alertRuleEditPage = await gotoAlertRuleEditPage(alertRule);
  await expect(alertRuleEditPage.evaluate()).toBeOK();
});
```

### Setting the query options

Each alert rule query has query options: max data points, interval, and time range. To set them, call `setQueryOptions` on the query row. Options that you don't pass keep their current value. The method confirms each option in the query row before it returns.

The alert rule editor only accepts a time range relative to now, such as `now-1h`. A time in the future, such as `now+5m`, requires Grafana 11.2.0 or later.

```ts
test('should evaluate with query options', async ({ alertRuleEditPage }) => {
  const queryA = await alertRuleEditPage.getQueryRow();
  await queryA.datasource.set('gdev-prometheus');
  // fill in the query
  await queryA.setQueryOptions({
    maxDataPoints: 100,
    interval: '5m',
    timeRange: { from: 'now-1h', to: 'now' },
  });
  await expect(queryA.queryOptionsSummary).toContainText('MD = 100');
  await expect(alertRuleEditPage.evaluate()).toBeOK();
});
```

`setQueryOptions` keeps trying each option for up to 20 seconds. On a slow instance, such as a shared Grafana Cloud stack, pass a longer `timeout` in milliseconds:

```ts
await queryA.setQueryOptions({ maxDataPoints: 100 }, { timeout: 60_000 });
```

`queryOptionsSummary` returns a locator for the summary next to the **Options** button, for example `1h to now, MD = 100, Min. Interval = 5m`. Grafana shows the interval in the largest unit, up to hours, that divides it, so an interval of `60s` appears as `1m`. Before Grafana 12.3, the summary shows the time range as a duration, such as `an hour`.

Grafana reads an interval without a unit as seconds and drops the decimal part of the number, so `1.5m` sets an interval of 1 minute.

:::info
`setQueryOptions` and `queryOptionsSummary` are only compatible with Grafana >=10.1.0.
:::
