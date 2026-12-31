import * as semver from 'semver';
import { expect, test } from '../../../src';

test.use({
  openFeature: { flags: { 'datasources.config.ui.useNewDatasourceCRUDAPIs': true } },
});

test.describe('datasources.config.ui.useNewDatasourceCRUDAPIs on', () => {
  test.skip(({ grafanaVersion }) => semver.lt(grafanaVersion, '13.0.0'), 'flag is only relevant on Grafana 13+');

  test('saveAndTest saves the data source and waits for the health check response', async ({
    createDataSourceConfigPage,
    readProvisionedDataSource,
    request,
    page,
  }) => {
    const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
    // the frontend reads and saves through the datasource apiserver, which the backend serves behind its own toggles
    const group = await request.get(`/apis/${ds.type}.datasource.grafana.app/v0alpha1`);
    test.skip(!group.ok(), 'the backend does not serve the datasource apiserver');

    const configPage = await createDataSourceConfigPage({ type: ds.type });
    await page.getByLabel('Path').fill('example.com');

    await expect(configPage.saveAndTest()).toBeOK();
    await expect(configPage).toHaveAlert('success');
  });

  test('saveAndTest with skipSave answers the save with the stored settings', async ({
    createDataSourceConfigPage,
    grafanaAPIClient,
    request,
    page,
  }) => {
    // the apiserver only serves groups for core data sources, so this uses Prometheus, whose health check runs in the
    // backend
    const type = 'prometheus';
    const group = await request.get(`/apis/${type}.datasource.grafana.app/v0alpha1`);
    test.skip(!group.ok(), 'the backend does not serve the datasource apiserver');

    const configPage = await createDataSourceConfigPage({ type });
    const getStoredVersion = async () =>
      (await grafanaAPIClient.getDataSourceSettingsByUID(configPage.datasource.uid)).version;
    const storedVersion = await getStoredVersion();
    const saveResponse = page.waitForResponse((response) => response.request().method() === 'PUT');

    // the data source has no URL, so the health check, which still reaches the backend, fails
    await expect(configPage.saveAndTest({ skipSave: true })).not.toBeOK();
    expect(new URL((await saveResponse).url()).pathname).toContain(`/apis/${type}.datasource.grafana.app/`);
    // every save bumps the stored version, so an unchanged version shows that nothing was written
    expect(await getStoredVersion()).toBe(storedVersion);
  });
});
