import * as semver from 'semver';
import { expect, test } from '../../../../src';

export function mobileEditDeprecationScenarios() {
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
}
