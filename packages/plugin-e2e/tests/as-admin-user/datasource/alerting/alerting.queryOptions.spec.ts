import * as semver from 'semver';
import { test, expect, AlertRuleEditPage, AlertRuleQueryOptions } from '../../../../src';

const skipMsg = 'The alert rule query Options popover is only available in Grafana 10.1.0 and later';

interface EvalRequest {
  data: Array<{
    refId: string;
    relativeTimeRange?: { from: number; to: number };
    model: { maxDataPoints?: number; intervalMs?: number };
  }>;
}

const invalidOptions: Array<{ description: string; options: AlertRuleQueryOptions; error: RegExp }> = [
  { description: 'max data points of 0', options: { maxDataPoints: 0 }, error: /must be a positive integer/ },
  { description: 'fractional max data points', options: { maxDataPoints: 1.5 }, error: /must be a positive integer/ },
  { description: 'an empty interval', options: { interval: '' }, error: /isn't an interval/ },
  { description: 'an interval without a valid unit', options: { interval: '5 minutes' }, error: /isn't an interval/ },
  { description: 'an interval of 0', options: { interval: '0' }, error: /must be greater than 0/ },
  {
    description: 'a time range that is not relative to now',
    options: { timeRange: { from: '2020-01-01 00:00:00', to: 'now' } },
    error: /isn't a time relative to now/,
  },
];

async function evaluateQueryA(alertRuleEditPage: AlertRuleEditPage) {
  const evaluation = alertRuleEditPage.evaluate();
  await expect(evaluation).toBeOK();
  const request = (await evaluation).request().postDataJSON() as EvalRequest;
  return request.data.find(({ refId }) => refId === 'A');
}

test.describe('Alert rule query options', () => {
  test.beforeEach(({ grafanaVersion }) => {
    test.skip(semver.lt(grafanaVersion, '10.1.0'), skipMsg);
  });

  test('should set max data points, interval and time range', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ maxDataPoints: 100, interval: '5m', timeRange: { from: 'now-1h', to: 'now' } });

    await expect(queryA.queryOptionsSummary).toContainText('MD = 100');
    await expect(queryA.queryOptionsSummary).toContainText('Min. Interval = 5m');
    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.relativeTimeRange).toEqual({ from: 3600, to: 0 });
    expect(query?.model.maxDataPoints).toBe(100);
    expect(query?.model.intervalMs).toBe(300_000);
  });

  test('should only change the options that are passed', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ maxDataPoints: 100 });

    await expect(queryA.queryOptionsSummary).toContainText('MD = 100');
    await expect(queryA.queryOptionsSummary).not.toContainText('Min. Interval');
  });

  test('should find the summary while the Options popover is open', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');
    await queryA.setQueryOptions({ maxDataPoints: 100 });

    // From Grafana 13, the open popover hides the rest of the page from assistive technology.
    await queryA.locator.getByRole('button', { name: 'Options', exact: true }).first().click();
    await expect(page.getByTestId('toggletip-content')).toBeVisible();

    await expect(queryA.queryOptionsSummary).toContainText('MD = 100');
  });

  test('should update one option and keep the others', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ maxDataPoints: 100, interval: '5m', timeRange: { from: 'now-2h', to: 'now' } });
    await queryA.setQueryOptions({ maxDataPoints: 10 });

    await expect(queryA.queryOptionsSummary).toContainText(/MD = 10(?!\d)/);
    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.relativeTimeRange).toEqual({ from: 7200, to: 0 });
    expect(query?.model.maxDataPoints).toBe(10);
    expect(query?.model.intervalMs).toBe(300_000);
  });

  test('should set an interval that Grafana shows in another unit', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ interval: '60s' });

    await expect(queryA.queryOptionsSummary).toContainText('Min. Interval = 1m');
    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.model.intervalMs).toBe(60_000);
  });

  test('should set the options of its own row while another row has the Options popover open', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    // From Grafana 11.6, adding a query row requires advanced mode.
    await alertRuleEditPage.enableAdvancedQueryMode();
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    const queryB = await alertRuleEditPage.clickAddQueryRow();
    await queryB.locator.getByRole('button', { name: 'Options', exact: true }).first().click();
    await expect(page.getByTestId('toggletip-content')).toBeVisible();

    await queryA.setQueryOptions({ maxDataPoints: 100 });

    await expect(queryA.queryOptionsSummary).toContainText('MD = 100');
    await expect(queryB.queryOptionsSummary).not.toContainText('MD = 100');
  });

  test('should stop trying an option after the timeout', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    // Every attempt fails while the popover is hidden.
    await page.addStyleTag({ content: '[data-testid="toggletip-content"] { display: none !important; }' });

    const start = Date.now();
    await expect(queryA.setQueryOptions({ maxDataPoints: 100 }, { timeout: 1_000 })).rejects.toThrow(
      /Set max data points to 100/
    );
    expect(Date.now() - start).toBeLessThan(10_000);
  });

  test('should accept a time range in any unit', async ({ page, alertRuleEditPage, readProvisionedDataSource }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    // The picker shows now-60m as now-1h.
    await queryA.setQueryOptions({ timeRange: { from: 'now-60m', to: 'now-5m' } });

    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.relativeTimeRange).toEqual({ from: 3600, to: 300 });
  });

  test('should accept a time in the future', async ({
    grafanaVersion,
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    test.skip(semver.lt(grafanaVersion, '11.2.0'), 'Grafana accepts a time in the future from 11.2.0');
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ timeRange: { from: 'now-1h', to: 'now+5m' } });

    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.relativeTimeRange).toEqual({ from: 3600, to: -300 });
  });

  test('should reject a time in the future before Grafana 11.2.0', async ({
    grafanaVersion,
    page,
    alertRuleEditPage,
  }) => {
    test.skip(semver.gte(grafanaVersion, '11.2.0'), 'Grafana accepts a time in the future from 11.2.0');
    const queryA = await alertRuleEditPage.getQueryRow();

    await expect(queryA.setQueryOptions({ timeRange: { from: 'now-1h', to: 'now+5m' } })).rejects.toThrow(
      /requires Grafana 11.2.0 or later/
    );
    await expect(page.getByTestId('toggletip-content')).toBeHidden();
  });

  for (const { description, options, error } of invalidOptions) {
    test(`should reject ${description} without opening the popover`, async ({ page, alertRuleEditPage }) => {
      const queryA = await alertRuleEditPage.getQueryRow();

      await expect(queryA.setQueryOptions(options)).rejects.toThrow(error);
      await expect(page.getByTestId('toggletip-content')).toBeHidden();
    });
  }
});

test.describe('Alert rule query options before Grafana 10.1.0', () => {
  test('should reject setting the query options', async ({ grafanaVersion, page, alertRuleEditPage }) => {
    test.skip(
      semver.gte(grafanaVersion, '10.1.0') || semver.lt(grafanaVersion, '9.5.0'),
      'Only runs on the Grafana versions with alert rule tests and without the Options popover'
    );
    const queryA = await alertRuleEditPage.getQueryRow();

    await expect(queryA.setQueryOptions({ maxDataPoints: 100 })).rejects.toThrow(/requires Grafana 10.1.0 or later/);
    await expect(page.getByTestId('toggletip-content')).toBeHidden();
  });
});
