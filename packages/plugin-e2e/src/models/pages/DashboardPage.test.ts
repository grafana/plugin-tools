import { describe, it, expect, vi } from 'vitest';
import { DashboardPage } from './DashboardPage';
import { PluginTestCtx } from '../../types';

const NAV_TOOLBAR = 'data-testid Nav toolbar';
const DASHBOARD_CONTROLS = 'data-testid dashboard controls';

/**
 * Returns the selector `toolbar` passes to `page.locator`, by standing in a locator factory that
 * hands back the selector it was given.
 */
function resolveToolbarSelector(grafanaVersion: string): string {
  const ctx = {
    page: { locator: vi.fn((selector: string) => selector) },
    grafanaVersion,
    selectors: {
      components: { NavToolbar: { container: NAV_TOOLBAR } },
      pages: { Dashboard: { Controls: DASHBOARD_CONTROLS } },
    },
  } as unknown as PluginTestCtx;

  return new DashboardPage(ctx).toolbar as unknown as string;
}

describe('DashboardPage.toolbar', () => {
  // Each threshold is the version at which that toolbar became the default, not the version at
  // which its selector first existed. Both toolbars shipped behind a feature toggle that stayed
  // off by default for two more minor releases, so gating on first availability resolved to an
  // element Grafana never renders, and a scoped locator then waited out the whole test timeout.
  it.each([
    ['8.5.27', '.page-toolbar'],
    // topnav exists from 9.4.0 but is only default-on from 9.5.0
    ['9.4.17', '.page-toolbar'],
    ['9.5.0', `[data-testid="${NAV_TOOLBAR}"]`],
    ['11.0.11', `[data-testid="${NAV_TOOLBAR}"]`],
    // dashboardScene exists from 11.1.0 but is only default-on from 11.3.0
    ['11.1.13', `[data-testid="${NAV_TOOLBAR}"]`],
    ['11.2.10', `[data-testid="${NAV_TOOLBAR}"]`],
    ['11.3.0', `[data-testid="${DASHBOARD_CONTROLS}"]`],
    ['13.2.0', `[data-testid="${DASHBOARD_CONTROLS}"]`],
  ])('resolves the toolbar on Grafana %s to %s', (grafanaVersion, expected) => {
    expect(resolveToolbarSelector(grafanaVersion)).toBe(expected);
  });
});

describe('DashboardPage.enterEditMode', () => {
  // a Grafana build without the mode picker selectors serves a tree without them, so touching one throws
  function createPage(hasModePickerSelectors: boolean, visible: Record<string, boolean>) {
    const clicks: string[] = [];
    const locator = vi.fn((selector: string) => ({
      isVisible: () => Promise.resolve(visible[selector] ?? false),
      click: () => {
        clicks.push(selector);
        return Promise.resolve();
      },
    }));
    const ctx = {
      page: { locator },
      grafanaVersion: '13.4.0',
      selectors: {
        components: {
          NavToolbar: {
            editDashboard: {
              editButton: 'data-testid Edit dashboard button',
              ...(hasModePickerSelectors && {
                modePickerButton: 'data-testid Dashboard mode picker button',
                modeEditingOption: 'data-testid Dashboard mode editing option',
              }),
            },
          },
        },
      },
    } as unknown as PluginTestCtx;
    const enterEditMode = () =>
      (new DashboardPage(ctx) as unknown as { enterEditMode(): Promise<void> }).enterEditMode();
    return { enterEditMode, clicks };
  }

  it('clicks the edit button on a Grafana build without the mode picker selectors', async () => {
    const { enterEditMode, clicks } = createPage(false, {
      '[data-testid="data-testid Edit dashboard button"]': true,
    });

    await enterEditMode();

    expect(clicks).toEqual(['[data-testid="data-testid Edit dashboard button"]']);
  });

  it('clicks the edit button when it is rendered on a Grafana with the mode picker selectors', async () => {
    const { enterEditMode, clicks } = createPage(true, {
      '[data-testid="data-testid Edit dashboard button"]': true,
    });

    await enterEditMode();

    expect(clicks).toEqual(['[data-testid="data-testid Edit dashboard button"]']);
  });

  it('opens the mode picker and chooses editing when the edit button is not rendered', async () => {
    const { enterEditMode, clicks } = createPage(true, {
      '[data-testid="data-testid Dashboard mode picker button"]': true,
      '[data-testid="data-testid Dashboard mode editing option"]': true,
    });

    await enterEditMode();

    expect(clicks).toEqual([
      '[data-testid="data-testid Dashboard mode picker button"]',
      '[data-testid="data-testid Dashboard mode editing option"]',
    ]);
  });
});

describe('DashboardPage.goto', () => {
  function createCtx() {
    const gotoUrls: string[] = [];
    const ctx = {
      page: {
        on: vi.fn(),
        goto: vi.fn(async (url: string) => void gotoUrls.push(url)),
      },
      grafanaVersion: '13.4.0',
      selectors: {
        pages: { Dashboard: { url: (uid: string) => `/d/${uid}` }, AddDashboard: { url: '/dashboard/new' } },
        apis: { DataSource: {} },
      },
    } as unknown as PluginTestCtx;
    return { ctx, gotoUrls };
  }

  const timeRange = { from: 'now-1h', to: 'now' };

  it('keeps the query params of the page when a time range is set', async () => {
    const { ctx, gotoUrls } = createCtx();
    const queryParams = new URLSearchParams({ 'var-job': 'node' });

    await new DashboardPage(ctx, { uid: 'abc', queryParams, timeRange }).goto();

    expect(gotoUrls).toEqual(['/d/abc?var-job=node&from=now-1h&to=now']);
  });

  it('prefers the query params passed to goto over those of the page', async () => {
    const { ctx, gotoUrls } = createCtx();
    const page = new DashboardPage(ctx, {
      uid: 'abc',
      queryParams: new URLSearchParams({ 'var-job': 'node' }),
      timeRange,
    });

    await page.goto({ queryParams: new URLSearchParams({ 'var-job': 'api' }) });

    expect(gotoUrls).toEqual(['/d/abc?var-job=api&from=now-1h&to=now']);
  });

  it('does not change the query params or options of the caller', async () => {
    const { ctx, gotoUrls } = createCtx();
    const pageQueryParams = new URLSearchParams({ 'var-job': 'node' });
    const options = { queryParams: new URLSearchParams({ 'var-job': 'api' }) };
    const page = new DashboardPage(ctx, { uid: 'abc', queryParams: pageQueryParams, timeRange });

    await page.goto(options);
    await page.goto(options);
    await page.goto();

    expect(pageQueryParams.toString()).toBe('var-job=node');
    expect(options.queryParams.toString()).toBe('var-job=api');
    expect(gotoUrls).toEqual([
      '/d/abc?var-job=api&from=now-1h&to=now',
      '/d/abc?var-job=api&from=now-1h&to=now',
      '/d/abc?var-job=node&from=now-1h&to=now',
    ]);
  });

  it('replaces a from and to already in the query params with the time range', async () => {
    const { ctx, gotoUrls } = createCtx();
    const page = new DashboardPage(ctx, {
      uid: 'abc',
      queryParams: new URLSearchParams({ from: 'now-1d', to: 'now-2h', 'var-job': 'node' }),
      timeRange,
    });

    await page.goto();
    await page.goto({ queryParams: new URLSearchParams({ from: 'now-1d', 'var-job': 'api' }) });

    expect(gotoUrls).toEqual(['/d/abc?from=now-1h&to=now&var-job=node', '/d/abc?from=now-1h&var-job=api&to=now']);
  });

  it('adds the time range to a new dashboard without query params', async () => {
    const { ctx, gotoUrls } = createCtx();

    await new DashboardPage(ctx, { timeRange }).goto();

    expect(gotoUrls).toEqual(['/dashboard/new?from=now-1h&to=now']);
  });
});
