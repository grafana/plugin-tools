import { describe, it, expect, vi } from 'vitest';
import { DataSourceConfigPage } from './DataSourceConfigPage';
import { MIN_GRAFANA_VERSION } from '../../selectors/minGrafanaVersion';
import { versionedAPIs } from '../../selectors/versionedAPIs';
import { DataSourceSettings, PluginTestCtx } from '../../types';

const ORIGIN = 'http://localhost:3000';
const UID = 'abc';
const DATA_SOURCE_URL = `${ORIGIN}/api/datasources/uid/${UID}`;
const HEALTH_URL = `${ORIGIN}/api/datasources/uid/${UID}/health`;
const SAVE_AND_TEST = 'data-testid Data source settings page Save and Test button';

type Predicate = (response: FakeResponse) => boolean;
type RouteMatcher = (url: URL) => boolean;
type RouteHandler = (route: FakeRoute) => Promise<void>;

interface FakeResponse {
  url: () => string;
}

interface FakeRoute {
  request: () => { method: () => string; url: () => string; headers: () => Record<string, string> };
  fallback: () => Promise<void>;
  fulfill: (options: { response: unknown }) => Promise<void>;
}

function createPage(visibleButton: 'Save & test' | 'Test', { clickError }: { clickError?: Error } = {}) {
  const clicks: string[] = [];
  const waits: Array<{ predicate: Predicate; resolve: (response: FakeResponse) => void }> = [];
  const routes: Array<{ matcher: RouteMatcher; handler: RouteHandler }> = [];
  const unroutes: Array<{ matcher: RouteMatcher; handler: RouteHandler }> = [];

  // Grafana answers the save, when the button saves, and then the health check
  const respond = (url: string) => {
    const response = { url: () => url };
    waits.filter(({ predicate }) => predicate(response)).forEach(({ resolve }) => resolve(response));
  };
  const button = (name: string, isShown: boolean) => ({
    isVisible: () => Promise.resolve(isShown),
    click: () => {
      clicks.push(name);
      if (clickError) {
        return Promise.reject(clickError);
      }
      if (name === 'Save & test') {
        respond(DATA_SOURCE_URL);
      }
      respond(HEALTH_URL);
      return Promise.resolve();
    },
  });
  const saveAndTestButton = button('Save & test', visibleButton === 'Save & test');
  const testButton = button('Test', visibleButton === 'Test');
  const storedSettings = { status: () => 200 };

  const page = {
    locator: vi.fn((selector: string) =>
      selector === `[data-testid="${SAVE_AND_TEST}"]` ? saveAndTestButton : button('unknown', false)
    ),
    getByRole: vi.fn(() => ({ last: () => testButton })),
    waitForResponse: vi.fn(
      (predicate: Predicate) => new Promise<FakeResponse>((resolve) => waits.push({ predicate, resolve }))
    ),
    route: vi.fn(async (matcher: RouteMatcher, handler: RouteHandler) => void routes.push({ matcher, handler })),
    unroute: vi.fn(async (matcher: RouteMatcher, handler: RouteHandler) => void unroutes.push({ matcher, handler })),
    request: { get: vi.fn(async () => storedSettings) },
    isClosed: vi.fn(() => false),
  };
  const { DataSource } = versionedAPIs;
  const ctx = {
    page,
    grafanaVersion: '13.4.0',
    selectors: {
      pages: { DataSource: { saveAndTest: SAVE_AND_TEST } },
      constants: { DataSource: { testButton: 'Test' } },
      apis: {
        DataSource: {
          datasourceByUID: DataSource.datasourceByUID[MIN_GRAFANA_VERSION],
          health: DataSource.health['9.4.0'],
          appPlatformDataSourcePattern: DataSource.appPlatformDataSourcePattern[MIN_GRAFANA_VERSION],
          appPlatformHealthPattern: DataSource.appPlatformHealthPattern[MIN_GRAFANA_VERSION],
        },
      },
    },
  } as unknown as PluginTestCtx;
  const configPage = new DataSourceConfigPage(ctx, { uid: UID, id: 1 } as DataSourceSettings);

  return { configPage, page, clicks, routes, unroutes, storedSettings };
}

function createRoute(method: string, url: string) {
  return {
    request: () => ({ method: () => method, url: () => url, headers: () => ({ 'x-grafana-org-id': '2' }) }),
    fallback: vi.fn(async () => {}),
    fulfill: vi.fn(async () => {}),
  };
}

describe('DataSourceConfigPage.saveAndTest', () => {
  it('clicks "Test" and only waits for the health check when the page shows "Test"', async () => {
    const { configPage, page, clicks } = createPage('Test');

    const response = await configPage.saveAndTest();

    expect(clicks).toEqual(['Test']);
    expect(response.url()).toBe(HEALTH_URL);
    expect(page.waitForResponse).toHaveBeenCalledTimes(1);
  });

  it('clicks "Save & test" and waits for the save and then the health check', async () => {
    const { configPage, page, clicks, routes } = createPage('Save & test');

    const response = await configPage.saveAndTest();

    expect(clicks).toEqual(['Save & test']);
    expect(response.url()).toBe(HEALTH_URL);
    expect(page.waitForResponse).toHaveBeenCalledTimes(2);
    expect(routes).toHaveLength(0);
  });

  it('answers the save with the stored settings when skipSave is set, and stops afterwards', async () => {
    const { configPage, page, routes, unroutes, storedSettings } = createPage('Save & test');

    await configPage.saveAndTest({ skipSave: true });

    expect(routes).toHaveLength(1);
    const [{ matcher, handler }] = routes;
    expect(matcher(new URL(DATA_SOURCE_URL))).toBe(true);
    expect(
      matcher(
        new URL(
          `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/${UID}`
        )
      )
    ).toBe(true);
    // the health check must still reach Grafana
    expect(matcher(new URL(HEALTH_URL))).toBe(false);

    const save = createRoute('PUT', DATA_SOURCE_URL);
    await handler(save);
    expect(page.request.get).toHaveBeenCalledWith(DATA_SOURCE_URL, { headers: { 'X-Grafana-Org-Id': '2' } });
    expect(save.fulfill).toHaveBeenCalledWith({ response: storedSettings });

    // Grafana reloads the data source after it saves, and that read goes to the server
    const reload = createRoute('GET', DATA_SOURCE_URL);
    await handler(reload);
    expect(reload.fallback).toHaveBeenCalled();
    expect(reload.fulfill).not.toHaveBeenCalled();

    expect(unroutes).toEqual([{ matcher, handler }]);
  });

  it('reports the error of the click, and not of removing the route, when the page has closed', async () => {
    const clickError = new Error('Target page, context or browser has been closed');
    const { configPage, page, routes, unroutes } = createPage('Save & test', { clickError });
    page.isClosed.mockReturnValue(true);

    await expect(configPage.saveAndTest({ skipSave: true })).rejects.toBe(clickError);
    expect(routes).toHaveLength(1);
    expect(unroutes).toHaveLength(0);
  });

  it('does not route the save when the page shows "Test", because nothing is saved', async () => {
    const { configPage, clicks, routes } = createPage('Test');

    await configPage.saveAndTest({ skipSave: true });

    expect(clicks).toEqual(['Test']);
    expect(routes).toHaveLength(0);
  });
});
