import { gte } from 'semver';
import { test, expect, findDataQuery, isDataQueryUrl } from '../../../../src';

test('create new, successful annotation query', async ({
  grafanaVersion,
  annotationEditPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await annotationEditPage.datasource.set(ds.name);
  await page.getByRole('textbox', { name: 'Query Text' }).fill('annotationQuery');
  await expect(annotationEditPage.runQuery()).toBeOK();
  if (gte(grafanaVersion, '11.0.0')) {
    await expect(annotationEditPage).toHaveAlert('success');
  }
});

test('create new, unsuccessful annotation query', async ({
  grafanaVersion,
  annotationEditPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await annotationEditPage.datasource.set(ds.name);
  await page.getByRole('textbox', { name: 'Query Text' }).fill('error');
  await expect(annotationEditPage.runQuery()).not.toBeOK();
  if (gte(grafanaVersion, '11.0.0')) {
    await expect(annotationEditPage).toHaveAlert('error');
  }
});

test('open provisioned, successful annotation query', async ({
  grafanaVersion,
  gotoAnnotationEditPage,
  readProvisionedDashboard,
}) => {
  const dashboard = await readProvisionedDashboard({ fileName: 'testdatasource-annotations.json' });
  const annotationEditPage = await gotoAnnotationEditPage({ dashboard, id: '1' });
  await expect(annotationEditPage.runQuery()).toBeOK();
  if (gte(grafanaVersion, '11.0.0')) {
    await expect(annotationEditPage).toHaveAlert('success');
  }
});

test('runQuery waits for the response that matches the predicate', async ({
  annotationEditPage,
  readProvisionedDataSource,
  grafanaAPIClient,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  // the provisioned data source has no uid in its file, so read the one Grafana gave it
  const { uid } = await (await grafanaAPIClient.getDataSourceByName(ds.name)).json();
  expect(uid, 'uid of the provisioned data source').toBeTruthy();
  await annotationEditPage.datasource.set(ds.name);
  await page.getByRole('textbox', { name: 'Query Text' }).fill('annotationQuery');

  const response = await annotationEditPage.runQuery({
    waitForResponsePredicateCallback: (r) =>
      isDataQueryUrl(r.url()) && findDataQuery(r.request(), { dataSourceUid: uid })?.queryText === 'annotationQuery',
  });

  expect(response.ok()).toBe(true);
  expect(findDataQuery(response.request(), { dataSourceUid: uid })?.queryText).toBe('annotationQuery');
});

test('runQuery does not resolve on a response that the predicate rejects', async ({
  annotationEditPage,
  readProvisionedDataSource,
  page,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await annotationEditPage.datasource.set(ds.name);
  await page.getByRole('textbox', { name: 'Query Text' }).fill('annotationQuery');

  await expect(
    annotationEditPage.runQuery({ waitForResponsePredicateCallback: () => false, timeout: 1_000 })
  ).rejects.toThrow('Timeout 1000ms exceeded');
});
