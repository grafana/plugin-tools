import { describe, it, expect } from 'vitest';
import { VariablePage } from './VariablePage';
import { PluginTestCtx } from '../../types';

// stands in for the Playwright locator methods that clickAddNew uses. It holds the selectors it matches, in order
interface FakeLocator {
  selectors: string[];
  or(other: FakeLocator): FakeLocator;
  filter(options: { visible: boolean }): FakeLocator;
  first(): FakeLocator;
  click(): Promise<void>;
}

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
    { newButton = 'data-testid Variable editor New variable button' } = {}
  ) {
    const clicks: string[] = [];
    function createLocator(selectors: string[]): FakeLocator {
      return {
        selectors,
        // like Playwright, a union matches an element once, even if both locators match it
        or: (other) => createLocator([...new Set([...selectors, ...other.selectors])]),
        filter: (options) =>
          createLocator(selectors.filter((selector) => (visible[selector] ?? false) === options.visible)),
        first: () => createLocator(selectors.slice(0, 1)),
        click: () => {
          // Playwright times out when nothing matches, and throws a strict mode error when more than one element does
          if (selectors.length !== 1) {
            return Promise.reject(new Error(`expected one element to click, found ${selectors.length}`));
          }
          clicks.push(selectors[0]);
          return Promise.resolve();
        },
      };
    }
    const ctx = {
      page: {
        locator: (selector: string) => createLocator([selector]),
        getByTestId: (testId: string) => createLocator([`[data-testid="${testId}"]`]),
        evaluate: () => Promise.resolve('1'),
      },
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
    const { variablePage, clicks } = createPage('abc', { [button]: true }, { newButton: NEW_BUTTON_BEFORE_13_1 });

    await variablePage.clickAddNew();

    expect(clicks).toEqual([button]);
  });

  it('fails when the page shows neither the call to action nor the new variable button', async () => {
    const { variablePage, clicks } = createPage('abc', { [CTA]: false, [NEW_BUTTON]: false });

    await expect(variablePage.clickAddNew()).rejects.toThrow();
    expect(clicks).toEqual([]);
  });
});
