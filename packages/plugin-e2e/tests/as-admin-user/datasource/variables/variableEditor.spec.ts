import * as semver from 'semver';
import { expect, test } from '../../../../src';

test('should render variable editor', async ({ variableEditPage, page, readProvisionedDataSource }) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await variableEditPage.datasource.set(ds.name);
  await expect(page.getByRole('textbox', { name: 'Query Text' })).toBeVisible();
});

test('create new variable and execute successful query', async ({
  variableEditPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await variableEditPage.datasource.set(ds.name);
  await page.getByRole('textbox', { name: 'Query Text' }).fill('annotationQuery');
  const queryDataRequest = variableEditPage.waitForQueryDataRequest();
  await variableEditPage.runQuery();
  await queryDataRequest;
  await expect(variableEditPage).toDisplayPreviews(['A', 'B']);
});

test('create new variable and preview values that carry additional properties', async ({
  variableEditPage,
  readProvisionedDataSource,
  selectors,
  page,
}) => {
  // a data frame field not named "value" or "text" becomes an option property.
  // since Grafana 13.1.0, options with properties are previewed in a table instead of labels.
  // the route is registered before the query editor is touched because versions before
  // scenes run the variable query eagerly on datasource selection and query changes
  await page.route(selectors.apis.DataSource.queryPattern, async (route) => {
    const refId = route.request().postDataJSON()?.queries?.[0]?.refId ?? 'A';
    await route.fulfill({
      json: {
        results: {
          [refId]: {
            status: 200,
            frames: [
              {
                schema: {
                  refId,
                  fields: [{ name: 'humidity', type: 'string', typeInfo: { frame: 'string' } }],
                },
                data: { values: [['25.3', '22.1', '19.5']] },
              },
            ],
          },
        },
      },
      status: 200,
    });
  });
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await variableEditPage.datasource.set(ds.name);
  const queryDataRequest = variableEditPage.waitForQueryDataRequest();
  await page.getByRole('textbox', { name: 'Query Text' }).fill('humidityQuery');
  await variableEditPage.runQuery();
  await queryDataRequest;
  await expect(variableEditPage).toDisplayPreviews(['25.3', '22.1', '19.5']);
});

test('open existing variable and execute successful query', async ({
  gotoVariableEditPage,
  readProvisionedDashboard,
}) => {
  const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
  const variableEditPage = await gotoVariableEditPage({ dashboard, id: '0' });
  const queryDataRequest = variableEditPage.waitForQueryDataRequest();
  await variableEditPage.runQuery();
  await queryDataRequest;
  await expect(variableEditPage).toDisplayPreviews(['A', 'B']);
});

test('add a new variable to a saved dashboard that has variables', async ({
  gotoVariablePage,
  readProvisionedDashboard,
  readProvisionedDataSource,
  page,
  selectors,
}) => {
  const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource.json' });
  const variablePage = await gotoVariablePage(dashboard);
  const variableEditPage = await variablePage.clickAddNew();
  // the dashboard's only variable is var1, so the editor must belong to a new variable at index 1
  await expect(
    variableEditPage.getByGrafanaSelector(selectors.pages.Dashboard.Settings.Variables.Edit.General.generalNameInputV2)
  ).not.toHaveValue('var1');
  expect(variableEditPage.args).toEqual({ dashboard, id: '1' });
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await variableEditPage.datasource.set(ds.name);
  await expect(page.getByRole('textbox', { name: 'Query Text' })).toBeVisible();
});

test('add a new variable to a saved dashboard that has no variables', async ({
  gotoVariablePage,
  readProvisionedDashboard,
  readProvisionedDataSource,
  page,
  grafanaVersion,
}) => {
  // a dashboard without variables shows a call to action instead of the new variable button
  const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource-annotations.json' });
  const variablePage = await gotoVariablePage(dashboard);
  const variableEditPage = await variablePage.clickAddNew();
  // the new variable is the dashboard's first. Before 9.2.0, the variable index isn't part of the URL
  if (semver.gte(grafanaVersion, '9.2.0')) {
    expect(variableEditPage.args.id).toBe('0');
  }
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await variableEditPage.datasource.set(ds.name);
  await expect(page.getByRole('textbox', { name: 'Query Text' })).toBeVisible();
});
