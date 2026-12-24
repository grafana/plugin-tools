import { Response } from '@playwright/test';
import { gte, lt } from '../../utils/version';
import { DataSourcePicker } from '../components/DataSourcePicker';
import { DashboardEditViewArgs, NavigateOptions, PluginTestCtx, RequestOptions } from '../../types';
import { GrafanaPage } from './GrafanaPage';
import { isDataQueryUrl } from '../../utils/dataSourceRequests';

export class AnnotationEditPage extends GrafanaPage {
  datasource: DataSourcePicker;
  constructor(
    readonly ctx: PluginTestCtx,
    readonly args: DashboardEditViewArgs<string>
  ) {
    super(ctx, args);
    this.datasource = new DataSourcePicker(ctx);
  }

  /**
   * Navigates to the annotation edit page. If a dashboard uid was not provided, it's assumed that it's a new dashboard.
   */
  async goto(options?: NavigateOptions) {
    const { Dashboard, AddDashboard } = this.ctx.selectors.pages;
    const url = this.args.dashboard?.uid
      ? `${Dashboard.url(this.args.dashboard.uid)}?${Dashboard.Settings.Annotations.Edit.urlParams(this.args.id)}`
      : AddDashboard.Settings.Annotations.Edit.url(this.args.id);

    await super.navigate(url, options);

    // In versions before 9.2.0, the annotation index is not part of the URL so there's no way to navigate to it directly.
    // Instead, we have to click the nth row in the variable list to navigate to the edit page for a given annotation index.
    if (lt(this.ctx.grafanaVersion, '9.2.0') && this.args.id) {
      const list = this.ctx.page.locator('tbody tr');
      const variables = await list.all();
      await variables[Number(this.args.id)].click();
    }
  }

  /**
   * Executes the annotation query defined in the annotation page and returns the response promise
   *
   * By default, this method will wait for any data query response, sent to either '/api/ds/query' or the query apiserver.
   * The annotation editor also runs the query when the annotation changes, so the first response may belong to another
   * run of the query. If you need to wait for a specific response, you can pass a callback to the
   * `waitForResponsePredicateCallback` option.
   *
   * @example
   * ```ts
   * annotationEditPage.runQuery({
   *   waitForResponsePredicateCallback: (r) =>
   *     isDataQueryUrl(r.url()) && findDataQuery(r.request(), { dataSourceUid: ds.uid })?.queryText === 'my query',
   * });
   * ```
   *
   * @param options - Optional. RequestOptions to pass to waitForResponse
   */
  async runQuery(options?: RequestOptions) {
    const defaultPredicate = (resp: Response) => isDataQueryUrl(resp.url(), this.ctx.selectors.apis.DataSource);
    const responsePromise = this.ctx.page.waitForResponse(
      options?.waitForResponsePredicateCallback ?? defaultPredicate,
      options
    );

    const testButton = gte(this.ctx.grafanaVersion, '11.0.0')
      ? this.getByGrafanaSelector(this.ctx.selectors.components.Annotations.editor.testButton)
      : this.ctx.page.getByRole('button', { name: 'TEST' });
    await testButton.click();
    return responsePromise;
  }
}
