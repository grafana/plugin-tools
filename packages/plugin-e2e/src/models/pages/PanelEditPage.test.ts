import { describe, it, expect } from 'vitest';
import { PanelEditPage } from './PanelEditPage';
import { DashboardEditViewArgs, PluginTestCtx } from '../../types';

describe('PanelEditPage.getQueryEditorRow', () => {
  it('only needs the query editor row selectors', () => {
    const ctx = {
      page: { locator: (selector: string) => ({ selector, filter: () => ({ selector }) }) },
      grafanaVersion: '13.4.0',
      selectors: {
        components: {
          QueryEditorRows: { rows: 'data-testid Query editor row' },
          QueryEditorRow: { title: (refId: string) => `data-testid Query editor row title ${refId}` },
          PanelEditor: { General: { content: 'data-testid Panel editor content' } },
          Panels: { Panel: { title: (title: string) => `data-testid Panel header ${title}` } },
        },
      },
    } as unknown as PluginTestCtx;

    expect(() => new PanelEditPage(ctx, { id: '1' }).getQueryEditorRow('A')).not.toThrow();
  });
});

describe('PanelEditPage.goto', () => {
  function createPage({
    isEditorShown = true,
    redirectedUrl,
    args = { id: '999', dashboard: { uid: 'abc' } },
  }: {
    isEditorShown?: boolean;
    redirectedUrl?: string;
    args?: DashboardEditViewArgs<string>;
  } = {}) {
    const pending = new Promise<void>(() => {});
    const gotoUrls: string[] = [];
    const ctx = {
      page: {
        goto: async (url: string) => {
          gotoUrls.push(url);
        },
        locator: () => ({ waitFor: () => (isEditorShown ? Promise.resolve() : pending) }),
        waitForURL: (predicate: (url: URL) => boolean) =>
          redirectedUrl && predicate(new URL(redirectedUrl)) ? Promise.resolve() : pending,
      },
      grafanaVersion: '13.4.0',
      selectors: {
        pages: { Dashboard: { url: (uid: string) => `/d/${uid}` }, AddDashboard: { url: '/dashboard/new' } },
        components: {
          PanelEditor: { General: { content: 'data-testid Panel editor content' } },
          Panels: { Panel: { title: (title: string) => `data-testid Panel header ${title}` } },
        },
      },
    } as unknown as PluginTestCtx;

    return { page: new PanelEditPage(ctx, args), gotoUrls };
  }

  it('resolves once the panel editor is visible', async () => {
    await expect(createPage({ isEditorShown: true }).page.goto()).resolves.toBeUndefined();
  });

  it('resolves when Grafana redirects away from an unknown panel id', async () => {
    await expect(
      createPage({ isEditorShown: false, redirectedUrl: 'http://localhost:3000/d/abc' }).page.goto()
    ).resolves.toBeUndefined();
  });

  it('keeps the query params from the page args', async () => {
    const { page, gotoUrls } = createPage({
      args: { id: '1', dashboard: { uid: 'abc' }, queryParams: new URLSearchParams({ 'var-job': 'node' }) },
    });

    await page.goto();

    expect(gotoUrls).toEqual(['/d/abc?var-job=node&editPanel=1']);
  });

  it('merges queryParams across dashboard, page args, and caller options with caller winning on conflicts', async () => {
    const { page, gotoUrls } = createPage({
      args: {
        id: '1',
        dashboard: {
          uid: 'abc',
          queryParams: new URLSearchParams([
            ['var-env', 'prod'],
            ['var-job', 'dash'],
            ['var-host', 'a'],
            ['var-host', 'b'],
          ]),
        },
        queryParams: new URLSearchParams({ 'var-job': 'node', 'var-region': 'us' }),
      },
    });

    await page.goto({ queryParams: new URLSearchParams({ 'var-job': 'api', 'var-extra': '1' }) });

    expect(gotoUrls).toEqual([
      '/d/abc?var-env=prod&var-host=a&var-host=b&var-region=us&var-job=api&var-extra=1&editPanel=1',
    ]);
  });

  it('reads queryParams and timeRange from dashboard args', async () => {
    const { page, gotoUrls } = createPage({
      args: {
        id: '2',
        dashboard: {
          uid: 'abc',
          queryParams: new URLSearchParams({ 'var-env': 'prod', from: 'now-1d' }),
          timeRange: { from: 'now-1h', to: 'now' },
        },
      },
    });

    await page.goto();

    expect(gotoUrls).toEqual(['/d/abc?var-env=prod&from=now-1h&to=now&editPanel=2']);
  });

  it('does not mutate caller options or queryParams across repeated goto calls', async () => {
    const pageQueryParams = new URLSearchParams({ 'var-job': 'node' });
    const dashboardQueryParams = new URLSearchParams({ 'var-env': 'prod' });
    const options = { queryParams: new URLSearchParams({ 'var-job': 'api' }) };
    const { page, gotoUrls } = createPage({
      args: {
        id: '1',
        dashboard: { uid: 'abc', queryParams: dashboardQueryParams, timeRange: { from: 'now-6h', to: 'now' } },
        queryParams: pageQueryParams,
      },
    });

    await page.goto(options);
    await page.goto(options);
    await page.goto();

    expect(options.queryParams.toString()).toBe('var-job=api');
    expect(pageQueryParams.toString()).toBe('var-job=node');
    expect(dashboardQueryParams.toString()).toBe('var-env=prod');
    expect(gotoUrls).toEqual([
      '/d/abc?var-env=prod&from=now-6h&to=now&var-job=api&editPanel=1',
      '/d/abc?var-env=prod&from=now-6h&to=now&var-job=api&editPanel=1',
      '/d/abc?var-env=prod&from=now-6h&to=now&var-job=node&editPanel=1',
    ]);
  });

  it('adds editPanel to a new dashboard when dashboard uid is omitted', async () => {
    const { page, gotoUrls } = createPage({
      args: { id: '5', queryParams: new URLSearchParams({ 'var-host': 'web' }) },
    });

    await page.goto();

    expect(gotoUrls).toEqual(['/dashboard/new?var-host=web&editPanel=5']);
  });
});
