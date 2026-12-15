import { gte, lt } from '../../utils/version';
import { expect } from '@playwright/test';
import { DashboardPageArgs, NavigateOptions, PluginTestCtx } from '../../types';
import { DataSourcePicker } from '../components/DataSourcePicker';
import { GrafanaPage } from './GrafanaPage';
import { PanelEditPage } from './PanelEditPage';
import { TimeRange } from '../components/TimeRange';
import { Panel } from '../components/Panel';
import { isLegacyFeatureEnabled } from '../../fixtures/isFeatureToggleEnabled';
import { isDataQueryUrl } from '../../utils/dataSourceRequests';

const ADD_PANE_OPEN_TIMEOUT = 2000;

export class DashboardPage extends GrafanaPage {
  dataSourcePicker: any;
  timeRange: TimeRange;
  private pendingQueryCount = 0;
  private hasSeenQuery = false;

  constructor(
    readonly ctx: PluginTestCtx,
    readonly dashboard?: DashboardPageArgs
  ) {
    super(ctx, dashboard);
    this.dataSourcePicker = new DataSourcePicker(ctx);
    this.timeRange = new TimeRange(ctx);
  }

  /**
   * Navigates to the dashboard page. If a dashboard uid was not provided, it's assumed that it's a new dashboard.
   */
  async goto(options: NavigateOptions = {}) {
    // arm listeners before navigation to capture responses from panels that load instantly
    this.ctx.page.on('request', (req) => {
      if (isDataQueryUrl(req.url(), this.ctx.selectors.apis.DataSource)) {
        this.pendingQueryCount++;
        this.hasSeenQuery = true;
      }
    });
    this.ctx.page.on('response', (res) => {
      if (isDataQueryUrl(res.url(), this.ctx.selectors.apis.DataSource)) {
        this.pendingQueryCount = Math.max(0, this.pendingQueryCount - 1);
      }
    });

    let url = this.dashboard?.uid
      ? this.ctx.selectors.pages.Dashboard.url(this.dashboard.uid)
      : this.ctx.selectors.pages.AddDashboard.url;

    if (this.dashboard?.timeRange) {
      // navigate prefers the options' query params over the page's, so start from the ones navigate would use.
      // copy them, so the caller's URLSearchParams doesn't change
      const queryParams = new URLSearchParams(options.queryParams ?? this.pageArgs.queryParams);
      // set, not append, so the time range replaces a from or to already in the params instead of repeating it
      queryParams.set('from', this.dashboard.timeRange.from);
      queryParams.set('to', this.dashboard.timeRange.to);
      options = { ...options, queryParams };
    }

    return super.navigate(url, options);
  }

  /**
   * Returns a locator for the dashboard toolbar area that contains the time range controls.
   *
   * The thresholds are the versions at which each toolbar became the *default*, not the versions
   * at which its selector first existed. Both toolbars shipped behind a feature toggle that was
   * still off by default for two minor releases, so gating on first availability resolves to an
   * element that Grafana never renders:
   *
   * - `dashboard controls` is declared from 11.1.0 but belongs to the scenes dashboard, and
   *   `dashboardScene` is only default-on from 11.3.0.
   * - `Nav toolbar` is declared from 9.4.0 but belongs to the top nav, and `topnav` is only
   *   default-on from 9.5.0 — the same threshold `addPanel` already uses below.
   *
   * - Grafana ≥ 11.3.0: resolves to `Dashboard.Controls` (scenes-based dashboard controls bar)
   * - Grafana 9.5.0–11.2.x: resolves to `NavToolbar.container`
   * - Grafana < 9.5.0: falls back to `.page-toolbar`
   */
  get toolbar() {
    const { components, pages } = this.ctx.selectors;
    if (gte(this.ctx.grafanaVersion, '11.3.0')) {
      return this.getByGrafanaSelector(pages.Dashboard.Controls);
    }
    return gte(this.ctx.grafanaVersion, '9.5.0')
      ? this.getByGrafanaSelector(components.NavToolbar.container)
      : this.ctx.page.locator('.page-toolbar');
  }

  /**
   * Scrolls the page viewport-by-viewport to trigger below-fold panel queries.
   *
   * In Grafana 13.x with scenes, panels are lazy-rendered: VizPanel content isn't mounted
   * until the grid container enters the viewport. Scrolling by viewport height ensures
   * IntersectionObserver fires for each row before moving on. The 500ms pause is required
   * for the observer to fire and lazy panels to initiate their queries.
   */
  private async scrollToRevealAllPanels(): Promise<void> {
    const viewportHeight = await this.ctx.page.evaluate(() => window.innerHeight);
    let scrollY = 0;

    while (true) {
      const scrollHeight = await this.ctx.page.evaluate(() => document.documentElement.scrollHeight);
      if (scrollY >= scrollHeight) {
        break;
      }
      scrollY = Math.min(scrollY + viewportHeight, scrollHeight);
      await this.ctx.page.evaluate((y) => window.scrollTo(0, y), scrollY);
      // 500ms allows IntersectionObserver to fire and lazy-rendered panels to mount and start queries
      await this.ctx.page.waitForTimeout(500);
    }
  }

  /**
   * Waits until all initiated panel queries have received responses.
   *
   * By default only waits for queries already triggered (panels in the viewport at navigation
   * time or explicitly scrolled into view). Pass `scrollAll: true` to first scroll the full
   * dashboard so that below-fold panels are also triggered before waiting.
   *
   * @alpha - the API is not yet stable and may change without a major version bump. Use with caution.
   */
  async waitForPanelsQueriesToComplete({
    timeout = 30_000,
    scrollAll = false,
  }: { timeout?: number; scrollAll?: boolean } = {}): Promise<void> {
    // brief grace period for the first query to initiate on slow CI machines
    await expect
      .poll(() => this.hasSeenQuery, { timeout: 2_000 })
      .toBe(true)
      .catch(() => {}); // dashboards with no data source panels are valid

    // wait for the initially-visible panels to settle before scrolling; Grafana resets
    // the scroll position during initial layout, so scrolling too early has no effect
    await expect.poll(() => this.pendingQueryCount === 0, { timeout }).toBe(true);

    if (scrollAll) {
      await this.scrollToRevealAllPanels();
      // wait for newly-revealed below-fold panel queries to complete
      await expect.poll(() => this.pendingQueryCount === 0, { timeout }).toBe(true);
    }
  }

  /**
   * Navigates to the panel edit page for the given panel id
   *
   * If the panel id does not exist in the dashboard, Grafana will redirect to the dashboard page
   */
  async gotoPanelEditPage(panelId: string) {
    const panelEditPage = new PanelEditPage(this.ctx, { dashboard: this.dashboard, id: panelId });
    await panelEditPage.goto();
    return panelEditPage;
  }

  /**
   * Returns a Panel object for the panel with the given title. Only works for panels that currently are in the viewport.
   *
   * Note that this won't navigate to the panel edit page, it will only return the Panel object, which
   * points to the locator for the panel in the dashboard page. Can be used to assert on the panel data, eg.
   * const panel = await dashboardPage.getPanelByTitle('Table panel');
   * await expect(panel.fieldNames).toContainText(['time', 'temperature']);
   */
  getPanelByTitle(title: string): Panel {
    let locator = this.getByGrafanaSelector(this.ctx.selectors.components.Panels.Panel.title(title));
    // in older versions, the panel selector is added to a child element, so we need to go up two levels to get the wrapper
    if (lt(this.ctx.grafanaVersion, '9.5.0')) {
      locator = locator.locator('..').locator('..');
    }
    return new Panel(this.ctx, locator);
  }

  /**
   * Returns a Panel object for the panel with the given id. Only works for panels that currently are in the viewport.
   *
   * Note that this won't navigate to the panel edit page, it will only return the Panel object, which
   * points to the locator for the panel in the dashboard page. Can be used to assert on the panel data, eg.
   * const panel = await dashboardPage.getPanelByTitle('2');
   * await expect(panel.fieldNames()).toContainText(['time', 'temperature']);
   */
  getPanelById(panelId: string): Panel {
    if (lt(this.ctx.grafanaVersion, '11.3.0')) {
      return new Panel(this.ctx, this.ctx.page.locator(`[data-panelid="${panelId}"]`));
    }

    return new Panel(this.ctx, this.ctx.page.locator(`[data-viz-panel-key="panel-${panelId}"]`));
  }

  /**
   * Switches an existing dashboard to edit mode, either with the edit button or with the dashboard mode picker
   * that replaces it when grafana.dashboardPreviewMode is on.
   */
  private async enterEditMode() {
    const { editButton, modePickerButton, modeEditingOption } = this.ctx.selectors.components.NavToolbar.editDashboard;
    const editButtonLocator = this.getByGrafanaSelector(editButton);

    // the selectors come with the Grafana build, and a build can report 13.4.0 before it ships them
    if (!modePickerButton || !modeEditingOption) {
      await editButtonLocator.click();
      return;
    }

    const modePickerLocator = this.getByGrafanaSelector(modePickerButton);

    await expect(async () => {
      expect(
        (await editButtonLocator.isVisible()) || (await modePickerLocator.isVisible()),
        'expected the edit dashboard button or the dashboard mode picker to be visible'
      ).toBe(true);
    }).toPass();

    if (await editButtonLocator.isVisible()) {
      await editButtonLocator.click();
      return;
    }

    await modePickerLocator.click();
    await this.getByGrafanaSelector(modeEditingOption).click();
  }

  /**
   * Returns the add panel UI the page renders. Boot data toggles can disagree with the UI (#3016).
   */
  private async detectDashboardLayout(): Promise<'sidebar' | 'toolbar'> {
    const { components, constants } = this.ctx.selectors;
    const sidebar = this.getByGrafanaSelector(components.Sidebar.container);
    // small viewports collapse the sidebar and leave only its toggle
    const sidebarToggle = this.getByGrafanaSelector(components.Sidebar.showHideToggle);
    const toolbarAddButton = this.getByGrafanaSelector(
      components.PageToolbar.itemButton(constants.PageToolBar.itemButtonTitle)
    );

    // `.or().first()` can resolve to a hidden element, so poll each one
    await expect(async () => {
      expect(
        (await sidebar.isVisible()) || (await sidebarToggle.isVisible()) || (await toolbarAddButton.isVisible())
      ).toBe(true);
    }).toPass();

    if ((await sidebar.isVisible()) || (await sidebarToggle.isVisible())) {
      return 'sidebar';
    }
    return 'toolbar';
  }

  /**
   * Clicks the buttons to add a new panel and returns the panel edit page for the new panel
   */
  async addPanel(): Promise<PanelEditPage> {
    const { components, pages, constants } = this.ctx.selectors;

    // scenes feature toggle deprecated in v13 (no longer possible to disable)
    let scenesEnabled = true;

    if (lt(this.ctx.grafanaVersion, '13.0.0')) {
      scenesEnabled = await isLegacyFeatureEnabled(this.ctx.page, 'dashboardScene');
    }

    // In scenes powered dashboards, one needs to click the edit button before adding a new panel in already existing dashboards
    if (scenesEnabled && this.dashboard?.uid) {
      await this.enterEditMode();
    }
    // on small screens, the toolbar buttons are hidden behind a "Show more items" button
    const viewportDimensions = await this.ctx.page.viewportSize();
    let toolbarButtonsHidden = false;

    if (viewportDimensions && viewportDimensions.width <= 620) {
      const showMoreItems = await this.ctx.page.getByLabel('Show more items');
      toolbarButtonsHidden = !scenesEnabled && (await showMoreItems.count()) > 0;
      if (toolbarButtonsHidden) {
        await showMoreItems.click();
      }
    }

    // Grafana 13.0+ uses a new sidebar UI when the dashboardNewLayouts toggle is on.
    // When the toggle is off, Grafana 13 still renders the legacy toolbar UI, so we
    // fall through to the >= 9.5.0 branch below.
    const useNewSidebarLayout =
      gte(this.ctx.grafanaVersion, '13.0.0') && (await this.detectDashboardLayout()) === 'sidebar';

    if (useNewSidebarLayout) {
      if (!(await this.getByGrafanaSelector(components.Sidebar.container).isVisible())) {
        await this.getByGrafanaSelector(components.Sidebar.showHideToggle).click();
      }
      const newPanelButton = this.getByGrafanaSelector(components.Sidebar.newPanelButton);
      // new dashboards open the add pane themselves; toggling it too early closes it
      const isAddPaneOpen = this.dashboard?.uid
        ? await newPanelButton.isVisible()
        : await newPanelButton.waitFor({ state: 'visible', timeout: ADD_PANE_OPEN_TIMEOUT }).then(
            () => true,
            () => false
          );
      if (!isAddPaneOpen) {
        await this.getByGrafanaSelector(pages.Dashboard.Sidebar.addButton).click();
      }
      await this.getByGrafanaSelector(components.Sidebar.newPanelButton).click();

      const configureButton = lt(this.ctx.grafanaVersion, '13.1.0')
        ? this.getByGrafanaSelector(components.Sidebar.container).getByRole('button', { name: 'Configure' })
        : this.getByGrafanaSelector(components.Sidebar.configurePanelButton);

      await configureButton.click();
    } else if (gte(this.ctx.grafanaVersion, '9.5.0')) {
      let addButton = this.getByGrafanaSelector(
        components.PageToolbar.itemButton(constants.PageToolBar.itemButtonTitle)
      );
      toolbarButtonsHidden ? await addButton.last().click() : await addButton.click();
      await this.getByGrafanaSelector(pages.AddDashboard.itemButton(pages.AddDashboard.itemButtonAddViz)).click();
    } else {
      if (this.dashboard?.uid) {
        const addPanelButton = this.getByGrafanaSelector(components.PageToolbar.item('Add panel'));
        toolbarButtonsHidden ? await addPanelButton.last().click() : await addPanelButton.click();
      }
      await this.getByGrafanaSelector(pages.AddDashboard.addNewPanel).click();
    }

    const panelId = await this.ctx.page.evaluate(() => {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('editPanel');
    });

    return new PanelEditPage(this.ctx, { dashboard: this.dashboard, id: panelId ?? '1' });
  }

  /**
   * Deletes the dashboard
   */
  async deleteDashboard() {
    if (this.dashboard?.uid) {
      await this.ctx.request.delete(this.ctx.selectors.apis.Dashboard.delete(this.dashboard.uid));
    }
  }

  /**
   * Clicks the run button in the refresh picker to refresh the dashboard
   */
  async refreshDashboard() {
    await this.ctx.page.getByTestId(this.ctx.selectors.components.RefreshPicker.runButtonV2).click();
  }
}
