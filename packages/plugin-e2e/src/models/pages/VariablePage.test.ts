import { describe, it, expect, vi } from 'vitest';
import { VariablePage } from './VariablePage';
import { PluginTestCtx } from '../../types';

const CTA = '[data-testid="data-testid Call to action button Add variable"]';
const NEW_BUTTON = '[data-testid="data-testid Variable editor New variable button"]';
// before Grafana 13.1.0 the selector has no "data-testid" prefix. The legacy variable list puts it in aria-label, and
// the variable list of scenes dashboards in data-testid
const NEW_BUTTON_BEFORE_13_1 = 'Variable editor New variable button';
const LEGACY_NEW_BUTTON = `[aria-label="${NEW_BUTTON_BEFORE_13_1}"]`;
const SCENES_NEW_BUTTON = `[data-testid="${NEW_BUTTON_BEFORE_13_1}"]`;

describe('VariablePage.clickAddNew', () => {
  function createPage(
    uid: string | undefined,
    visible: Record<string, boolean>,
    { grafanaVersion = '13.4.0', newButton = 'data-testid Variable editor New variable button' } = {}
  ) {
    const clicks: string[] = [];
    const locator = vi.fn((selector: string) => ({
      isVisible: () => Promise.resolve(visible[selector] ?? false),
      click: () => {
        clicks.push(selector);
        return Promise.resolve();
      },
    }));
    const ctx = {
      page: {
        locator,
        getByTestId: (testId: string) => locator(`[data-testid="${testId}"]`),
        evaluate: () => Promise.resolve('1'),
      },
      grafanaVersion,
      selectors: {
        pages: {
          Dashboard: {
            Settings: {
              Variables: {
                List: {
                  addVariableCTAV2: 'data-testid Call to action button Add variable',
                  newButton,
                },
              },
            },
          },
        },
      },
    } as unknown as PluginTestCtx;
    return { variablePage: new VariablePage(ctx, uid ? { uid } : undefined), clicks };
  }

  it('clicks the call to action on a new dashboard', async () => {
    const { variablePage, clicks } = createPage(undefined, { [CTA]: true });

    await variablePage.clickAddNew();

    expect(clicks).toEqual([CTA]);
  });

  it('clicks the call to action on a saved dashboard without variables', async () => {
    const { variablePage, clicks } = createPage('abc', { [CTA]: true });

    await variablePage.clickAddNew();

    expect(clicks).toEqual([CTA]);
  });

  it('clicks the new variable button on a saved dashboard with variables', async () => {
    const { variablePage, clicks } = createPage('abc', { [NEW_BUTTON]: true });

    await variablePage.clickAddNew();

    expect(clicks).toEqual([NEW_BUTTON]);
  });

  it.each([
    ['the legacy variable list', LEGACY_NEW_BUTTON],
    ['the variable list of scenes dashboards', SCENES_NEW_BUTTON],
  ])('clicks the new variable button of %s before Grafana 13.1.0', async (_, button) => {
    const { variablePage, clicks } = createPage(
      'abc',
      { [button]: true },
      { grafanaVersion: '12.3.0', newButton: NEW_BUTTON_BEFORE_13_1 }
    );

    await variablePage.clickAddNew();

    expect(clicks).toEqual([button]);
  });
});
