import * as semver from 'semver';
import { expect, test } from '../../../src';

test.use({
  openFeature: { flags: { 'grafana.mobileEditDeprecation': true } },
  viewport: { width: 500, height: 900 },
  hasTouch: true,
});

test.describe('grafana.mobileEditDeprecation on', () => {
  test.skip(({ grafanaVersion }) => semver.lt(grafanaVersion, '13.4.0'), 'these specs run on Grafana 13.4.0+ only');

  test('hides the edit controls below 576px', async ({ gotoDashboardPage, readProvisionedDashboard, selectors }) => {
    const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
    const dashboardPage = await gotoDashboardPage(dashboard);
    await expect(dashboardPage.getPanelByTitle('Table data').locator).toBeVisible();
    await expect(
      dashboardPage.getByGrafanaSelector(selectors.components.NavToolbar.editDashboard.editButton)
    ).toBeHidden();
  });
});
