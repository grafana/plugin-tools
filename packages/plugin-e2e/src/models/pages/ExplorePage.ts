import { lt } from '../../utils/version';
import { Locator, Response } from '@playwright/test';
import { GrafanaPageArgs, NavigateOptions, PluginTestCtx, RequestOptions } from '../../types';
import { DataSourcePicker } from '../components/DataSourcePicker';
import { GrafanaPage } from './GrafanaPage';
import { TimeRange } from '../components/TimeRange';
import { Panel } from '../components/Panel';
import { isDataQueryUrl } from '../../utils/dataSourceRequests';

const TIME_SERIES_PANEL_SELECTOR_SUFFIX = 'Graph';
const TABLE_PANEL_SELECTOR_SUFFIX = 'Table';
const TIME_SERIES_PANEL_TEXT = 'Graph Lines Bars Points';
const TABLE_PANEL_TEXT = 'Table';

export class ExplorePage extends GrafanaPage {
  datasource: DataSourcePicker;
  timeRange: any;
  timeSeriesPanel: Panel;
  tablePanel: Panel;

  constructor(
    ctx: PluginTestCtx,
    readonly args?: GrafanaPageArgs
  ) {
    super(ctx, args);
    this.datasource = new DataSourcePicker(ctx);
    this.timeRange = new TimeRange(ctx);
    this.timeSeriesPanel = new Panel(
      this.ctx,
      this.getPanelLocators(TIME_SERIES_PANEL_SELECTOR_SUFFIX, TIME_SERIES_PANEL_TEXT)
    );
    this.tablePanel = new Panel(this.ctx, this.getPanelLocators(TABLE_PANEL_SELECTOR_SUFFIX, TABLE_PANEL_TEXT));
  }

  private getPanelLocators(suffix: string, text: string) {
    const page = this.ctx.page;
    let locator = this.getByGrafanaSelector(this.ctx.selectors.components.Panels.Panel.title(suffix), {
      startsWith: true,
    });

    // having to use these selectors is unfortunate, but the Explore page did not use data-testid on the panels before Grafana 10.
    if (lt(this.ctx.grafanaVersion, '9.3.0')) {
      locator = page.getByText(suffix).locator('..').locator('..').locator('..');
    } else if (lt(this.ctx.grafanaVersion, '10.0.0')) {
      locator = page.getByRole('button', { name: text }).locator('..');
    }

    return locator;
  }

  /**
   * Navigates to the explore page.
   */
  async goto(options?: NavigateOptions) {
    await super.navigate(this.ctx.selectors.pages.Explore.url, options);
  }

  /**
   * Returns the locator for the query editor row with the given refId
   */
  getQueryEditorRow(refId: string): Locator {
    return this.getByGrafanaSelector(this.ctx.selectors.components.QueryEditorRows.rows).filter({
      has: this.getByGrafanaSelector(this.ctx.selectors.components.QueryEditorRow.title(refId)),
    });
  }

  /**
   * Clicks the "Run Query" button in the refresh picker to run the query. Returns the response promise for the data query
   *
   * By default, this method will wait for any data query response, sent to either '/api/ds/query' or the query apiserver.
   * If you need to wait for a specific response, you can pass a callback to the `waitForResponsePredicateCallback` option.
   */
  async runQuery(options?: RequestOptions) {
    const components = this.ctx.selectors.components;
    const defaultPredicate = (resp: Response) => isDataQueryUrl(resp.url(), this.ctx.selectors.apis.DataSource);
    const responsePromise = this.ctx.page.waitForResponse(
      options?.waitForResponsePredicateCallback ?? defaultPredicate,
      options
    );
    try {
      await this.getByGrafanaSelector(components.RefreshPicker.runButtonV2).click({
        timeout: 1000,
      });
    } catch (_) {
      // handle the case when the run button is hidden behind the "Show more items" button
      const toolbarText = 'Show more items';
      await this.getByGrafanaSelector(components.PageToolbar.item(toolbarText)).click();
      await this.getByGrafanaSelector(components.RefreshPicker.runButtonV2).last().click();
    }
    return responsePromise;
  }
}
