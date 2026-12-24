import { expect, Locator, Response, Route } from '@playwright/test';
import { DataSourceSettings, NavigateOptions, PluginTestCtx, TriggerRequestOptions } from '../../types';
import { GrafanaPage } from './GrafanaPage';
import { isDataSourceSaveUrl, isDataSourceUrl, isHealthCheckUrl } from '../../utils/dataSourceRequests';

export class DataSourceConfigPage extends GrafanaPage {
  constructor(
    ctx: PluginTestCtx,
    public datasource: DataSourceSettings
  ) {
    super(ctx);
  }
  async deleteDataSource() {
    await this.ctx.request.delete(this.ctx.selectors.apis.DataSource.datasourceByUID(this.datasource.uid));
  }

  /**
   * Navigates to the datasource edit page for an existing datasource
   */
  async goto(options?: NavigateOptions) {
    return super.navigate(this.ctx.selectors.pages.EditDataSource.url(this.datasource.uid), options);
  }

  /**
   * Mocks the response of the datasource health check call
   * @param json the json response to return
   * @param status the HTTP status code to return. Defaults to 200
   */
  async mockHealthCheckResponse<T = any>(json: T, status = 200) {
    await this.ctx.page.route(
      `${this.ctx.selectors.apis.DataSource.health(this.datasource.uid, this.datasource.id.toString())}`,
      async (route) => {
        await route.fulfill({ json, status });
      }
    );
    // the health check goes to the datasource apiserver instead when the apiserver feature flags are on
    await this.ctx.page.route(
      this.ctx.selectors.apis.DataSource.appPlatformHealthPattern(this.datasource.uid),
      async (route) => {
        await route.fulfill({ json, status });
      }
    );
  }

  /**
   * Clicks the save and test button and waits for the response
   *
   * By default, this will return the response of the health check call to /api/datasources/uid/<pluginUid>/health.
   * Optionally, if your plugin uses a custom health check endpoint, you can provide the {@link TriggerRequestOptions.path } of this url.
   * May be useful for data source plugins that don't have a backend.
   *
   * When the user can't save the data source, for example a provisioned data source that isn't editable, the page
   * shows a "Test" button instead of "Save & test". This method then clicks "Test" and only waits for the health check.
   * To test an editable data source without changing it, pass {@link TriggerRequestOptions.skipSave}.
   */
  async saveAndTest(options?: TriggerRequestOptions): Promise<Response> {
    const { datasourceByUID, health, appPlatformDataSourcePattern, appPlatformHealthPattern } =
      this.ctx.selectors.apis.DataSource;
    const { uid, id } = this.datasource;
    const customHealthPath = options?.path;
    const { button, saves } = await this.getTestButton();
    const stopAnsweringSave = saves && options?.skipSave ? await this.answerSaveWithStoredSettings() : undefined;
    // "Test" doesn't save, so there's no save response to wait for
    const saveResponsePromise = saves
      ? this.ctx.page.waitForResponse((resp) =>
          isDataSourceSaveUrl(resp.url(), datasourceByUID(uid), appPlatformDataSourcePattern(uid))
        )
      : undefined;
    // a custom health path is the one the plugin calls, so only the default health check can move to the apiserver
    const healthResponsePromise = customHealthPath
      ? this.ctx.page.waitForResponse((resp) => resp.url().includes(customHealthPath))
      : this.ctx.page.waitForResponse((resp) =>
          isHealthCheckUrl(resp.url(), health(uid, id.toString()), appPlatformHealthPattern(uid))
        );

    try {
      await button.click();
      await saveResponsePromise;
    } finally {
      // once the save is answered, later saves go to Grafana again. A closed page has no routes left to remove
      if (stopAnsweringSave && !this.ctx.page.isClosed()) {
        await stopAnsweringSave();
      }
    }
    return healthResponsePromise;
  }

  /**
   * Returns the button that tests the data source, and whether it saves the data source first.
   *
   * Grafana shows "Save & test" when the user can save the data source, and "Test" otherwise.
   */
  private async getTestButton(): Promise<{ button: Locator; saves: boolean }> {
    const { pages, constants } = this.ctx.selectors;
    const saveAndTestButton = this.getByGrafanaSelector(pages.DataSource.saveAndTest);
    // "Test" has no e2e selector. The settings form ends with Grafana's buttons, so the last button with that name is
    // Grafana's, and not one of the plugin's config editor
    const testButton = this.ctx.page.getByRole('button', { name: constants.DataSource.testButton, exact: true }).last();

    // `.or().first()` can resolve to a hidden element, so poll each one
    await expect(async () => {
      expect(
        (await saveAndTestButton.isVisible()) || (await testButton.isVisible()),
        'expected the "Save & test" or the "Test" button of the data source settings page to be visible'
      ).toBe(true);
    }).toPass();

    if (await saveAndTestButton.isVisible()) {
      return { button: saveAndTestButton, saves: true };
    }
    return { button: testButton, saves: false };
  }

  /**
   * Answers the save request of the data source with its stored settings, so that "Save & test" doesn't change it.
   * Other requests to the data source, such as its health check, still reach Grafana.
   *
   * Returns a function that stops answering the save request.
   */
  private async answerSaveWithStoredSettings(): Promise<() => Promise<void>> {
    const { datasourceByUID, appPlatformDataSourcePattern } = this.ctx.selectors.apis.DataSource;
    const { uid } = this.datasource;
    const isOwnUrl = (url: URL) => isDataSourceUrl(url.href, datasourceByUID(uid), appPlatformDataSourcePattern(uid));
    const handler = async (route: Route) => {
      const request = route.request();
      if (request.method() !== 'PUT') {
        await route.fallback();
        return;
      }
      // a GET of the same url returns the stored settings, in the legacy API and the datasource apiserver alike
      const orgId = request.headers()['x-grafana-org-id'];
      const stored = await this.ctx.page.request.get(request.url(), {
        headers: orgId ? { 'X-Grafana-Org-Id': orgId } : undefined,
      });
      await route.fulfill({ response: stored });
    };

    await this.ctx.page.route(isOwnUrl, handler);
    return () => this.ctx.page.unroute(isOwnUrl, handler);
  }
}
