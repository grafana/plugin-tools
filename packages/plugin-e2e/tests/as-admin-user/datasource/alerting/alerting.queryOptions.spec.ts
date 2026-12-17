import * as semver from 'semver';
import { test, expect, AlertRuleEditPage } from '../../../../src';

const skipMsg = 'The alert rule query Options popover is only available in Grafana 10.1.0 and later';

interface EvalRequest {
  data: Array<{
    refId: string;
    relativeTimeRange?: { from: number; to: number };
    model: { maxDataPoints?: number; intervalMs?: number };
  }>;
}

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

  test('should update an option that is already set', async ({
    page,
    alertRuleEditPage,
    readProvisionedDataSource,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    const queryA = await alertRuleEditPage.getQueryRow();
    await queryA.datasource.set(ds.name);
    await page.getByRole('textbox', { name: 'Query Text' }).fill('some query');

    await queryA.setQueryOptions({ maxDataPoints: 100 });
    await queryA.setQueryOptions({ maxDataPoints: 10 });

    await expect(queryA.queryOptionsSummary).toContainText(/MD = 10(?!\d)/);
    const query = await evaluateQueryA(alertRuleEditPage);
    expect(query?.model.maxDataPoints).toBe(10);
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

  test('should reject a time range that is not relative to now', async ({ page, alertRuleEditPage }) => {
    const queryA = await alertRuleEditPage.getQueryRow();

    await expect(queryA.setQueryOptions({ timeRange: { from: '2020-01-01 00:00:00', to: 'now' } })).rejects.toThrow(
      /isn't a time relative to now/
    );
    await expect(page.getByTestId('toggletip-content')).toBeHidden();
  });
});
