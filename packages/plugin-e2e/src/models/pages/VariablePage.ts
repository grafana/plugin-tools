import { expect } from '@playwright/test';
import { DashboardPageArgs, NavigateOptions, PluginTestCtx } from '../../types';
import { GrafanaPage } from './GrafanaPage';
import { VariableEditPage } from './VariableEditPage';

export class VariablePage extends GrafanaPage {
  constructor(
    readonly ctx: PluginTestCtx,
    public readonly dashboard?: DashboardPageArgs
  ) {
    super(ctx, dashboard);
  }

  /**
   * Navigates to the variable list page. If a dashboard uid was not provided, it's assumed that it's a new dashboard.
   */
  async goto(options?: NavigateOptions) {
    const { Dashboard, AddDashboard } = this.ctx.selectors.pages;
    let url = this.dashboard?.uid
      ? Dashboard.Settings.Variables.List.url(this.dashboard.uid)
      : AddDashboard.Settings.Variables.List.url;

    return super.navigate(url, options);
  }

  /**
   * Clicks the add new variable button and returns the variable edit page
   *
   * A dashboard without variables, whether it's new or saved, shows a call to action instead of the new variable button.
   * This method clicks whichever of the two the page shows.
   */
  async clickAddNew() {
    const { addVariableCTAV2, newButton } = this.ctx.selectors.pages.Dashboard.Settings.Variables.List;
    const addVariableCTA = this.getByGrafanaSelector(addVariableCTAV2);
    const newVariableButton = this.getByGrafanaSelector(newButton);
    // the variable list of scenes dashboards puts the selector in data-testid, but the selector only starts with
    // "data-testid" from Grafana 13.1.0. Before that, getByGrafanaSelector looks for the aria-label of the legacy list
    const scenesNewVariableButton = this.ctx.page.getByTestId(newButton);

    // `.or().first()` can resolve to a hidden element, so poll each one
    await expect(async () => {
      expect(
        (await addVariableCTA.isVisible()) ||
          (await newVariableButton.isVisible()) ||
          (await scenesNewVariableButton.isVisible()),
        'expected the add variable call to action or the new variable button to be visible'
      ).toBe(true);
    }).toPass();

    if (await addVariableCTA.isVisible()) {
      await addVariableCTA.click();
    } else if (await newVariableButton.isVisible()) {
      await newVariableButton.click();
    } else {
      await scenesNewVariableButton.click();
    }

    const editIndex = await this.ctx.page.evaluate(() => {
      const urlParams = new URLSearchParams(window.location.search);
      return urlParams.get('editIndex');
    });

    return new VariableEditPage(this.ctx, { dashboard: this.dashboard, id: editIndex || '1' });
  }
}
