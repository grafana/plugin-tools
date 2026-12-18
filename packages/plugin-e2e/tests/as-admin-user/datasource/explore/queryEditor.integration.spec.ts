import { lt } from 'semver';
import { expect, test } from '../../../../src';

test('should return data and not display panel error when a valid query is provided', async ({
  explorePage,
  readProvisionedDataSource,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await explorePage.datasource.set(ds.name);
  const editorRow = await explorePage.getQueryEditorRow('A');
  await editorRow.getByRole('textbox', { name: 'Query Text' }).fill('query');
  await expect(explorePage.runQuery()).toBeOK();
});
test('should return an error and display panel error when query is invalid', async ({
  explorePage,
  readProvisionedDataSource,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await explorePage.datasource.set(ds.name);
  const editorRow = await explorePage.getQueryEditorRow('A');
  await editorRow.getByRole('textbox', { name: 'Query Text' }).fill('error');
  await expect(explorePage.runQuery()).not.toBeOK();
});

test('waitForQueryDataResponseWithBody exposes the parsed response body', async ({
  explorePage,
  readProvisionedDataSource,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await explorePage.datasource.set(ds.name);
  const editorRow = await explorePage.getQueryEditorRow('A');
  await editorRow.getByRole('textbox', { name: 'Query Text' }).fill('query');

  const responseWithBody = explorePage.waitForQueryDataResponseWithBody<{ results?: Record<string, unknown> }>();
  await explorePage.runQuery();
  const { response, body } = await responseWithBody;

  expect(response.ok()).toBe(true);
  expect(body?.results?.A).toBeDefined();
});

test('waitForQueryDataResponseWithBody filters by the parsed body', async ({
  explorePage,
  readProvisionedDataSource,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await explorePage.datasource.set(ds.name);
  const editorRow = await explorePage.getQueryEditorRow('A');
  await editorRow.getByRole('textbox', { name: 'Query Text' }).fill('query');

  const responseWithBody = explorePage.waitForQueryDataResponseWithBody<{ results?: Record<string, unknown> }>(
    (_response, body) => body?.results?.A !== undefined
  );
  await explorePage.runQuery();
  const { body } = await responseWithBody;

  expect(body?.results?.A).toBeDefined();
});

test('query data waits reject when nothing matches before the timeout', async ({ explorePage }) => {
  const neverMatches = () => false;

  await expect(explorePage.waitForQueryDataRequest(neverMatches, { timeout: 500 })).rejects.toThrow(
    'Timeout 500ms exceeded'
  );
  await expect(explorePage.waitForQueryDataResponse(neverMatches, { timeout: 500 })).rejects.toThrow(
    'Timeout 500ms exceeded'
  );
  await expect(explorePage.waitForQueryDataResponseWithBody(neverMatches, { timeout: 500 })).rejects.toThrow(
    'Timeout 500ms exceeded'
  );
});

test('waitForQueryDataResponseWithBody with a timeout can be retried in toPass', async ({
  explorePage,
  readProvisionedDataSource,
}) => {
  const ds = await readProvisionedDataSource({ fileName: 'testdatasource.yaml' });
  await explorePage.datasource.set(ds.name);
  const editorRow = await explorePage.getQueryEditorRow('A');
  await editorRow.getByRole('textbox', { name: 'Query Text' }).fill('query');

  // the first attempt filters out every response, so it only passes if its wait times out and toPass retries
  let attempts = 0;
  await expect(async () => {
    attempts++;
    const responseWithBody = explorePage.waitForQueryDataResponseWithBody<{ results?: Record<string, unknown> }>(
      (_response, body) => attempts > 1 && body?.results?.A !== undefined,
      { timeout: 2_000 }
    );
    await explorePage.runQuery();
    const { body } = await responseWithBody;
    expect(body?.results?.A).toBeDefined();
  }).toPass({ intervals: [100], timeout: 20_000 });

  expect(attempts).toBe(2);
});

test('explore page should display table and time series panel only for certain query', async ({
  explorePage,
  grafanaVersion,
}) => {
  const params = lt(grafanaVersion, '10.0.0')
    ? 'left=%7B"datasource":"grafana","queries":%5B%7B"queryType":"randomWalk","refId":"A","datasource":%7B"type":"datasource","uid":"grafana"%7D%7D%5D,"range":%7B"from":"1547161200000","to":"1576364400000"%7D%7D&orgId=1'
    : `panes=%7B"_t4":%7B"datasource":"grafana","queries":%5B%7B"queryType":"randomWalk","refId":"A","datasource":%7B"type":"datasource","uid":"grafana"%7D%7D%5D,"range":%7B"from":"now-6h","to":"now"%7D%7D%7D&orgId=1&left=%7B"datasource":"grafana","queries":%5B%7B"refId":"A","datasource":%7B"type":"datasource","uid":"grafana"%7D,"queryType":"randomWalk"%7D%5D,"range":%7B"from":"now-1h","to":"now"%7D%7D`;

  await explorePage.goto({ queryParams: new URLSearchParams(params) });

  await expect(explorePage.timeSeriesPanel.locator).toBeVisible();
  await expect(explorePage.tablePanel.locator).toBeVisible();
});
