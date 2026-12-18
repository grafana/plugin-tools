import { expect, test } from '../../../../src';

test('should render config editor', async ({ createDataSourceConfigPage, readProvisionedDataSource, page }) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await createDataSourceConfigPage({ type: ds.type });
  await expect(page.getByLabel('Path')).toBeVisible();
});

test('should be successful if config is valid', async ({
  createDataSourceConfigPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  const datasourceConfigPage = await createDataSourceConfigPage({ type: ds.type });
  await page.getByLabel('Path').fill('example.com');
  await expect(datasourceConfigPage.saveAndTest()).toBeOK();
  await expect(datasourceConfigPage).toHaveAlert('success');
});

test('should return error if API key is missing', async ({
  createDataSourceConfigPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  const datasourceConfigPage = await createDataSourceConfigPage({ type: ds.type });
  await page.getByLabel('Path').fill('');
  await expect(datasourceConfigPage.saveAndTest()).not.toBeOK();
  await expect(datasourceConfigPage).toHaveAlert('error', { hasText: 'API key is missing' });
});

test('should call a custom health endpoint when healthCheckPath is provided', async ({
  createDataSourceConfigPage,
  page,
  selectors,
}) => {
  const configPage = await createDataSourceConfigPage({ type: 'marcusolsson-json-datasource' });
  const healthCheckPath = selectors.apis.DataSource.proxy(
    configPage.datasource.uid,
    configPage.datasource.id.toString()
  );
  await page.route(healthCheckPath, async (route) => {
    await route.fulfill({ status: 200, body: 'OK' });
  });
  await page.getByPlaceholder('http://localhost:8080').fill('http://localhost:8080');
  await expect(configPage.saveAndTest({ path: healthCheckPath })).toBeOK();
  await expect(configPage).toHaveAlert('success', { hasNotText: 'Datasource updated' });
});

test('should test a provisioned data source that is not editable', async ({
  gotoDataSourceConfigPage,
  readProvisionedDataSource,
  page,
  selectors,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource-read-only.yaml' });
  const configPage = await gotoDataSourceConfigPage(ds.uid);
  // the page can't save this data source, so it shows "Test" instead of "Save & test"
  await expect(page.getByRole('button', { name: 'Test', exact: true })).toBeVisible();
  await expect(configPage.getByGrafanaSelector(selectors.pages.DataSource.saveAndTest)).toBeHidden();
  const saveRequests: string[] = [];
  page.on('request', (request) => {
    if (request.method() === 'PUT') {
      saveRequests.push(request.url());
    }
  });

  await expect(configPage.saveAndTest()).toBeOK();
  await expect(configPage).toHaveAlert('success');
  expect(saveRequests).toEqual([]);
});

test('should test the stored settings without saving them when skipSave is set', async ({
  createDataSourceConfigPage,
  readProvisionedDataSource,
  grafanaAPIClient,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  const configPage = await createDataSourceConfigPage({ type: ds.type });
  const getStoredPath = async () => {
    const { jsonData } = await grafanaAPIClient.getDataSourceSettingsByUID(configPage.datasource.uid);
    return (jsonData as { path?: string }).path;
  };
  // the new data source has no stored path, so its health check only passes once the path in the form is saved
  await page.getByLabel('Path').fill('example.com');

  // the save is answered with the stored settings, and the health check reaches the backend and tests them
  await expect(configPage.saveAndTest({ skipSave: true })).not.toBeOK();
  await expect(configPage).toHaveAlert('error', { hasText: 'API key is missing' });
  expect(await getStoredPath()).toBeFalsy();

  // the next "Save & test" saves again. The test plugin's input keeps the value it showed, so it gets a new one
  await page.getByLabel('Path').fill('example.org');
  await expect(configPage.saveAndTest()).toBeOK();
  expect(await getStoredPath()).toBe('example.org');
});
