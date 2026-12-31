import { DataSourcePicker } from './DataSourcePicker';
import { AlertRuleQueryOptions, getByGrafanaSelectorOptions, PluginTestCtx } from '../../types';
import { GrafanaPage } from '../pages/GrafanaPage';
import { expect, Locator } from '@playwright/test';
import { lt } from '../../utils/version';
import { toRelativeTimeLabel } from '../../utils/relativeTime';
import { toIntervalLabel } from '../../utils/interval';

const QUERY_OPTIONS_MIN_GRAFANA_VERSION = '10.1.0';
const FUTURE_TIME_MIN_GRAFANA_VERSION = '11.2.0';
// Before Grafana 13.3, the rule editor remounts the Options popover on every change to the query row, which
// closes it. Setting an option can then take a few attempts, so each one gets a generous retry window by default.
const QUERY_OPTION_TIMEOUT = 20_000;
const QUERY_OPTION_STEP_TIMEOUT = 2_000;

/**
 * Returns `named` when it matches an element, otherwise `unnamed`. Before Grafana 13.1, the inputs of the query
 * options aren't associated with their labels, so they have no accessible name.
 */
async function namedOrUnnamed(named: Locator, unnamed: Locator): Promise<Locator> {
  return (await named.count()) > 0 ? named : unnamed;
}

export class AlertRuleQuery extends GrafanaPage {
  datasource: DataSourcePicker;
  constructor(
    readonly ctx: PluginTestCtx,
    public readonly locator: Locator
  ) {
    super(ctx);
    this.datasource = new DataSourcePicker(ctx, locator);
  }

  getByGrafanaSelector(selector: string, options: getByGrafanaSelectorOptions = {}): Locator {
    return super.getByGrafanaSelector(selector, {
      root: this.locator,
      ...options,
    });
  }

  /**
   * Returns a locator for the summary of the query options next to the Options button in the query row header,
   * for example "1h to now, MD = 100, Min. Interval = 5m". Max data points and interval only appear once they're set.
   *
   * The interval appears in the largest unit, up to hours, that divides it, for example "60s" as "1m". Before
   * Grafana 12.3, the summary shows the time range as a duration, for example "an hour".
   *
   * Only available in Grafana 10.1.0 and later.
   */
  get queryOptionsSummary(): Locator {
    // The summary follows the Options button. From Grafana 11 until the popover moved to a portal in 13, the open
    // popover renders between them, so it's skipped.
    return this.queryOptionsButton.locator('xpath=following-sibling::div[not(@data-testid="toggletip-content")][1]');
  }

  /**
   * Sets the query options of the alert rule query: max data points, interval and time range. Options that
   * aren't passed keep their current value. Each option is confirmed in the query row before the method returns.
   *
   * Only available in Grafana 10.1.0 and later. The alert rule editor only accepts a time range relative to now. A
   * time in the future, such as `now+5m`, requires Grafana 11.2.0 or later. Grafana reads an interval without a
   * unit as seconds and drops the decimal part of the number, so `1.5m` sets an interval of 1 minute.
   *
   * @param options - The query options to set.
   * @param config - Optional. `timeout` is how long to keep trying each option, in milliseconds. It defaults to 20
   * seconds. Raise it for a slow instance, such as a shared Grafana Cloud stack.
   *
   * @example
   * await queryRow.setQueryOptions({
   *   maxDataPoints: 100,
   *   interval: '5m',
   *   timeRange: { from: 'now-1h', to: 'now' },
   * });
   */
  async setQueryOptions(
    { maxDataPoints, interval, timeRange }: AlertRuleQueryOptions,
    { timeout = QUERY_OPTION_TIMEOUT }: { timeout?: number } = {}
  ): Promise<void> {
    if (lt(this.ctx.grafanaVersion, QUERY_OPTIONS_MIN_GRAFANA_VERSION)) {
      throw new Error(
        `setQueryOptions requires Grafana ${QUERY_OPTIONS_MIN_GRAFANA_VERSION} or later. Earlier versions don't have the query Options popover.`
      );
    }
    if (maxDataPoints !== undefined && (!Number.isInteger(maxDataPoints) || maxDataPoints <= 0)) {
      throw new Error(`maxDataPoints must be a positive integer, but it's ${maxDataPoints}.`);
    }
    const intervalLabel = interval !== undefined ? toIntervalLabel(interval) : undefined;
    const timeRangeLabel = timeRange
      ? `${toRelativeTimeLabel(timeRange.from)} to ${toRelativeTimeLabel(timeRange.to)}`
      : undefined;
    if (
      timeRange &&
      lt(this.ctx.grafanaVersion, FUTURE_TIME_MIN_GRAFANA_VERSION) &&
      [timeRange.from, timeRange.to].some((value) => value.startsWith('now+'))
    ) {
      throw new Error(
        `A time in the future, such as "now+5m", requires Grafana ${FUTURE_TIME_MIN_GRAFANA_VERSION} or later.`
      );
    }

    // The popover lookup is page-wide, so an Options popover that's open in another query row would be used instead.
    await this.closeQueryOptions();

    if (timeRange && timeRangeLabel) {
      await this.setQueryOption(
        `Set the time range from "${timeRange.from}" to "${timeRange.to}"`,
        (popover) => this.fillTimeRange(popover, timeRange.from, timeRange.to),
        async () => {
          // Before Grafana 12.3, the summary shows the time range as a duration, so check the picker's button.
          const popover = await this.openQueryOptions();
          await expect(popover.getByRole('button', { name: timeRangeLabel, exact: true })).toBeVisible({
            timeout: QUERY_OPTION_STEP_TIMEOUT,
          });
        },
        timeout
      );
    }

    if (maxDataPoints !== undefined) {
      await this.setQueryOption(
        `Set max data points to ${maxDataPoints}`,
        (popover) => this.fillQueryOption(popover, 'maxDataPoints', String(maxDataPoints)),
        () =>
          expect(this.queryOptionsSummary).toContainText(new RegExp(`MD = ${maxDataPoints}(?!\\d)`), {
            timeout: QUERY_OPTION_STEP_TIMEOUT,
          }),
        timeout
      );
    }

    if (interval !== undefined && intervalLabel) {
      await this.setQueryOption(
        `Set the interval to "${interval}"`,
        (popover) => this.fillQueryOption(popover, 'interval', interval),
        // Grafana shows the interval in its own format, for example "60s" as "1m".
        () =>
          expect(this.queryOptionsSummary).toContainText(new RegExp(`Min\\. Interval = ${intervalLabel}(?!\\w)`), {
            timeout: QUERY_OPTION_STEP_TIMEOUT,
          }),
        timeout
      );
    }
  }

  /**
   * The button that opens the Options popover. It's the row's first button named "Options": a data source query
   * editor can have its own group with the same name further down the row. From Grafana 13, the open popover
   * hides the rest of the page from assistive technology, so the lookup includes hidden elements.
   */
  private get queryOptionsButton(): Locator {
    return this.locator.getByRole('button', { name: 'Options', exact: true, includeHidden: true }).first();
  }

  private get queryOptionsPopover(): Locator {
    return this.ctx.page.getByTestId('toggletip-content');
  }

  private async openQueryOptions(): Promise<Locator> {
    const popover = this.queryOptionsPopover;
    if (!(await popover.isVisible())) {
      await this.queryOptionsButton.click({ timeout: QUERY_OPTION_STEP_TIMEOUT });
    }
    await expect(popover).toBeVisible({ timeout: QUERY_OPTION_STEP_TIMEOUT });
    return popover;
  }

  private async closeQueryOptions(): Promise<void> {
    const popover = this.queryOptionsPopover;
    await expect(async () => {
      if (await popover.isVisible()) {
        await popover.getByTestId('toggletip-header-close').click({ timeout: 1_000 });
      }
      await expect(popover).toBeHidden({ timeout: 1_000 });
    }).toPass({ timeout: 10_000 });
  }

  /**
   * Sets one option, then confirms it. Before Grafana 13.3, the popover can close while an option is set, so
   * the whole step runs again until the option is confirmed. The description becomes the step title and starts the
   * error message.
   */
  private async setQueryOption(
    description: string,
    set: (popover: Locator) => Promise<void>,
    confirm: () => Promise<void>,
    timeout: number
  ): Promise<void> {
    await expect(async () => {
      await set(await this.openQueryOptions());
      await confirm();
    }, description).toPass({ timeout });
    await this.closeQueryOptions();
  }

  /**
   * Fills the max data points or interval input and commits it. From Grafana 13.3, the popover holds the values
   * until Apply. Earlier versions commit on blur, but moving focus out of the popover closes it before the input
   * commits, so focus moves to the other input. That commit unmounts the popover while the focus action runs,
   * which makes locator.focus() retry, so the focus goes through evaluate().
   */
  private async fillQueryOption(popover: Locator, option: 'maxDataPoints' | 'interval', value: string): Promise<void> {
    const maxDataPointsInput = await namedOrUnnamed(
      popover.getByRole('spinbutton', { name: 'Max data points', exact: true }),
      popover.locator('input[type="number"]')
    );
    const intervalInput = await namedOrUnnamed(
      popover.getByRole('textbox', { name: 'Interval', exact: true }),
      popover.locator('input[type="text"]').first()
    );
    const [input, otherInput] =
      option === 'interval' ? [intervalInput, maxDataPointsInput] : [maxDataPointsInput, intervalInput];

    await input.fill(value, { timeout: QUERY_OPTION_STEP_TIMEOUT });
    const applyButton = popover.getByRole('button', { name: 'Apply', exact: true });
    if (await applyButton.isVisible()) {
      await applyButton.click({ timeout: QUERY_OPTION_STEP_TIMEOUT });
      return;
    }
    await otherInput.evaluate((element: HTMLElement) => element.focus(), undefined, {
      timeout: QUERY_OPTION_STEP_TIMEOUT,
    });
  }

  private async fillTimeRange(popover: Locator, from: string, to: string): Promise<void> {
    const timeRangePicker = popover.getByRole('dialog');
    // A step that ran again can find the picker still open, with its backdrop over the button that opens it.
    if (!(await timeRangePicker.isVisible())) {
      await popover.getByRole('button', { name: / to / }).click({ timeout: QUERY_OPTION_STEP_TIMEOUT });
    }

    // Without accessible names, From and To are the picker's first two inputs that aren't quick range
    // checkboxes. They have no type attribute.
    const textInputs = timeRangePicker.locator('input:not([type="checkbox"])');
    const fromInput = await namedOrUnnamed(
      timeRangePicker.getByRole('textbox', { name: 'From', exact: true }),
      textInputs.nth(0)
    );
    const toInput = await namedOrUnnamed(
      timeRangePicker.getByRole('textbox', { name: 'To', exact: true }),
      textInputs.nth(1)
    );
    await fromInput.fill(from, { timeout: QUERY_OPTION_STEP_TIMEOUT });
    await toInput.fill(to, { timeout: QUERY_OPTION_STEP_TIMEOUT });
    await timeRangePicker
      .getByRole('button', { name: 'TimePicker submit button' })
      .click({ timeout: QUERY_OPTION_STEP_TIMEOUT });
  }
}
