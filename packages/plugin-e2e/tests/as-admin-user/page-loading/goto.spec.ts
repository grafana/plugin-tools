import { test, expect } from '../../../src';

test.describe('gotoDashboardPage', () => {
  test('should display elements when waitUntil `load` (default) is used', async ({
    gotoDashboardPage,
    readProvisionedDashboard,
  }) => {
    const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
    const dashboardPage = await gotoDashboardPage({ ...dashboard });
    await expect(dashboardPage.getPanelByTitle('Table data').locator).toBeVisible();
  });

  test('should keep the query params when a time range is set', async ({
    gotoDashboardPage,
    readProvisionedDashboard,
    page,
  }) => {
    const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
    await gotoDashboardPage({
      ...dashboard,
      queryParams: new URLSearchParams({ 'var-var1': 'B' }),
      timeRange: { from: 'now-6h', to: 'now-1h' },
    });
    await expect(page).toHaveURL(/[?&]var-var1=B(&|$)/);
    await expect(page).toHaveURL(/[?&]from=now-6h(&|$)/);
    await expect(page).toHaveURL(/[?&]to=now-1h(&|$)/);
  });
});

test.describe('gotoPanelEditPage', () => {
  test('should display elements when waitUntil `load` (default) is used', async ({
    gotoPanelEditPage,
    readProvisionedDashboard,
  }) => {
    const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
    const panelEditPage = await gotoPanelEditPage({ dashboard, id: '3' });
    await expect(panelEditPage.panel.locator).toBeVisible();
  });
});
