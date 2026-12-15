import { describe, it, expect } from 'vitest';
import { PanelEditPage } from './PanelEditPage';
import { PluginTestCtx } from '../../types';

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
    isEditorShown,
    redirectedUrl,
    queryParams,
  }: {
    isEditorShown: boolean;
    redirectedUrl?: string;
    queryParams?: URLSearchParams;
  }) {
    const gotoUrls: string[] = [];
    const pending = new Promise<void>(() => {});
    const ctx = {
      page: {
        goto: async (url: string) => void gotoUrls.push(url),
        locator: () => ({ waitFor: () => (isEditorShown ? Promise.resolve() : pending) }),
        waitForURL: (predicate: (url: URL) => boolean) =>
          redirectedUrl && predicate(new URL(redirectedUrl)) ? Promise.resolve() : pending,
      },
      grafanaVersion: '13.4.0',
      selectors: {
        pages: { Dashboard: { url: (uid: string) => `/d/${uid}` } },
        components: {
          PanelEditor: { General: { content: 'data-testid Panel editor content' } },
          Panels: { Panel: { title: (title: string) => `data-testid Panel header ${title}` } },
        },
      },
    } as unknown as PluginTestCtx;

    return { page: new PanelEditPage(ctx, { id: '999', dashboard: { uid: 'abc' }, queryParams }), gotoUrls };
  }

  it('resolves once the panel editor is visible', async () => {
    await expect(createPage({ isEditorShown: true }).page.goto()).resolves.toBeUndefined();
  });

  it('resolves when Grafana redirects away from an unknown panel id', async () => {
    await expect(
      createPage({ isEditorShown: false, redirectedUrl: 'http://localhost:3000/d/abc' }).page.goto()
    ).resolves.toBeUndefined();
  });

  it('keeps the query params of the page', async () => {
    const { page, gotoUrls } = createPage({
      isEditorShown: true,
      queryParams: new URLSearchParams({ 'var-job': 'node' }),
    });

    await page.goto();

    expect(gotoUrls).toEqual(['/d/abc?var-job=node&editPanel=999']);
  });

  it('prefers the query params passed to goto over those of the page', async () => {
    const { page, gotoUrls } = createPage({
      isEditorShown: true,
      queryParams: new URLSearchParams({ 'var-job': 'node' }),
    });

    await page.goto({ queryParams: new URLSearchParams({ 'var-job': 'api' }) });

    expect(gotoUrls).toEqual(['/d/abc?var-job=api&editPanel=999']);
  });

  it('does not change the query params or options of the caller', async () => {
    const pageQueryParams = new URLSearchParams({ 'var-job': 'node' });
    const { page, gotoUrls } = createPage({ isEditorShown: true, queryParams: pageQueryParams });
    const options = { queryParams: new URLSearchParams({ 'var-job': 'api' }) };
    const optionsWithoutQueryParams = { waitUntil: 'load' as const };

    await page.goto(options);
    await page.goto(options);
    await page.goto(optionsWithoutQueryParams);

    expect(pageQueryParams.toString()).toBe('var-job=node');
    expect(options.queryParams.toString()).toBe('var-job=api');
    expect(optionsWithoutQueryParams).toEqual({ waitUntil: 'load' });
    expect(gotoUrls).toEqual([
      '/d/abc?var-job=api&editPanel=999',
      '/d/abc?var-job=api&editPanel=999',
      '/d/abc?var-job=node&editPanel=999',
    ]);
  });

  it('replaces an editPanel already in the query params with the panel id', async () => {
    const { page, gotoUrls } = createPage({
      isEditorShown: true,
      queryParams: new URLSearchParams({ editPanel: '1', 'var-job': 'node' }),
    });

    await page.goto();

    expect(gotoUrls).toEqual(['/d/abc?editPanel=999&var-job=node']);
  });
});
