import {
  Locator,
  PlaywrightTestArgs,
  PlaywrightTestOptions,
  PlaywrightWorkerArgs,
  PlaywrightWorkerOptions,
  Response,
  TestInfo,
} from '@playwright/test';
import type { AxeResults, RunOptions as AxeRunOptions, SerialFrameSelector } from 'axe-core';
import { SelectorsOf, versionedComponents, versionedPages } from './selectors/vendored';

import { AlertRuleEditPage } from './models/pages/AlertRuleEditPage';
import { AnnotationEditPage } from './models/pages/AnnotationEditPage';
import { AppConfigPage } from './models/pages/AppConfigPage';
import { AppPage } from './models/pages/AppPage';
import { Components } from './models/Components';
import { DashboardPage } from './models/pages/DashboardPage';
import { DataSourceConfigPage } from './models/pages/DataSourceConfigPage';
import { ExplorePage } from './models/pages/ExplorePage';
import { GrafanaAPIClient } from './models/GrafanaAPIClient';
import { PanelEditPage } from './models/pages/PanelEditPage';
import { VariableEditPage } from './models/pages/VariableEditPage';
import { VariablePage } from './models/pages/VariablePage';
import { VersionedAPIs } from './selectors/versionedAPIs';
import { VersionedConstants } from './selectors/versionedConstants';

/**
 * Value types supported by OpenFeature flags.
 * Aligns with the OpenFeature specification.
 */
export type FeatureFlagValue = boolean | string | number | object;

export type PluginOptions = {
  /**
   * When using the readProvisioning fixture, files will be read from this directory. If no directory is provided,
   * the 'provisioning' directory in the current working directory will be used.
   *
   * eg.
   * export default defineConfig({
      use: {
        provisioningRootDir: 'path/to/provisioning',
      },
    });
   *
   */
  provisioningRootDir: string;
  /**
   * Optionally, you can add or override feature toggles.
   * This option only supports boolean values and is primarily used for legacy feature toggles
   * (via `window.grafanaBootData.settings.featureToggles`).
   *
   * **For OpenFeature-based flags, use the `openFeature` option instead.**
   * Toggles that Grafana has migrated to OpenFeature (`dashboardNewLayouts` from Grafana 13.3) are also applied
   * through OpenFeature automatically, unless the same key is set in `openFeature.flags`.
   * The `openFeature` option supports multi-type values (boolean, string, number, object)
   * as required by the OpenFeature specification.
   *
   * If you need a feature toggle to work across the entire stack, you need to enable the feature in the Grafana config.
   * Also see https://grafana.com/developers/plugin-tools/e2e-test-a-plugin/feature-toggles
   *
   * @example
   * ```typescript
   * // Override feature toggles globally in playwright.config.ts
   * export default defineConfig({
   *   use: {
   *     featureToggles: {
   *       exploreMixedDatasource: true,
   *       redshiftAsyncQueryDataSupport: false
   *     },
   *   },
   * });
   *
   * // Override feature toggles for tests in a specific file
   * test.use({
   *   featureToggles: {
   *     exploreMixedDatasource: true,
   *   },
   * });
   * ```
   */
  featureToggles: Record<string, boolean>;

  /**
   * OpenFeature configuration for flag overrides and network simulation.
   * Flags will be intercepted via OFREP API and merged with backend flags.
   *
   * Use this for any feature flags that use the OpenFeature system in Grafana.
   * This option supports all OpenFeature value types: boolean, string, number and object.
   *
   * This only affects frontend flag evaluation via OFREP API. It does not affect
   * backend feature flags (GOFF) or server-side behavior. If you need feature flags to work
   * across the entire stack, you must enable them in the Grafana configuration.
   *
   * For legacy feature toggles (window.grafanaBootData.settings.featureToggles),
   * use the `featureToggles` option instead.
   *
   * @example
   * ```typescript
   * test.use({
   *   openFeature: {
   *     flags: {
   *       enableNewUI: true,              // boolean
   *       themeColor: "blue",             // string
   *       maxRetries: 3,                  // number
   *       apiConfig: { tier: "premium" }, // object
   *     },
   *     latency: 200, // optional: artificial latency in ms for OFREP responses
   *   },
   * });
   * ```
   */
  openFeature: {
    flags: Record<string, FeatureFlagValue>;
    latency?: number;
  };

  /**
   * Optionally, you can add localStorage values that each test starts with, or override the defaults.
   *
   * By default, plugin-e2e sets the keys that mark the Grafana Assistant onboarding guides as dismissed, so the
   * guides don't cover page controls. Your values are merged over these defaults, and yours win when a key is in both.
   *
   * The values are written before Grafana's scripts run, on every page load in the test's browser context, including
   * pages the test opens itself. Only keys that aren't set yet are written, so a value the test writes itself, or one
   * Grafana writes, survives navigation.
   *
   * @example
   * ```typescript
   * test.use({
   *   localStorage: {
   *     'myorg-myapp-onboarding-done': 'true',
   *   },
   * });
   * ```
   */
  localStorage: Record<string, string>;

  /**
   * Optionally, you can add or override user preferences for the Grafana user.
   * The user preferences you specify here will be applied to window.grafanaBootData.user.preferences object.
   * Since all tests receive a new, isolated browser context, the user preferences will be reset for each test.
   *
   * This is only supported for Grafana 11 and later.
   *
   * @example
   * ```typescript
   * export default defineConfig({
   *   use: {
   *     userPreferences: {
   *       theme: 'dark',
   *       timezone: 'browser',
   *       weekStart: 'monday',
   *       language: 'en-US',
   *       regionalFormat: 'en',
   *     },
   *   },
   * });
   * ```
   */
  userPreferences: UserPreferences;

  /**
   * The Grafana user to use for the tests. If no user is provided, the default admin/admin user will be used.
   *
   * You can use different users for different projects. See the fixture createUser for more information on how to create a user,
   * and the fixture login for more information on how to authenticate. Also see https://grafana.com/developers/plugin-tools/e2e-test-a-plugin/use-authentication
   */
  user?: User;

  /**
   * The credentials to use when making requests to the Grafana API. For example when creating users, fetching data sources etc.
   * If no credentials are provided, the server default admin:admin credentials will be used.
   */
  grafanaAPICredentials: Credentials;
};

export type PluginFixture = {
  /**
   * The Grafana version that was detected when the test runner was started.
   *
   * If a GRAFANA_VERSION environment variable is set, this will be used. Otherwise,
   * the version will be picked from window.grafanaBootData.settings.buildInfo.version.
   */
  grafanaVersion: string;

  /**
   * The Grafana namespace/tenant id that was detected when the test runner was started.
   *
   * The namespace will be picked from window.grafanaBootData.settings.namespace.
   * Defaults to 'default' if not available.
   */
  namespace: string;

  /**
   * The E2E selectors to use for the current version of Grafana.
   * See https://grafana.com/developers/plugin-tools/e2e-test-a-plugin/selecting-elements#grafana-end-to-end-selectors for more information.
   */
  selectors: E2ESelectorGroups;

  /**
   * Fixture command that creates a data source via the Grafana API.
   *
   * If you have tests that depend on the the existance of a data source,
   * you may use this command in a setup project. Read more about setup projects
   * here: https://playwright.dev/docs/auth#basic-shared-account-in-all-tests
   */
  createDataSource: (args: CreateDataSourceArgs) => Promise<DataSourceSettings>;

  /**
   * Fixture command that creates a user via the Grafana API and assigns a role to it if a role is provided
   * This may be useful if your plugin supports RBAC and you need to create a user with a specific role. See login fixture for more information.
   */
  createUser: () => Promise<void>;

  /**
   * Fixture command that login to Grafana using the Grafana API and stores the cookie state on disk.
   * The file name for the storage state will be `playwright/.auth/<username>.json`, so it's important that the username is unique.
   * 
   * If you have not specified a user, the default admin/admin credentials will be used. 
   * 
   * e.g
   * projects: [
      {
        name: 'authenticate',
        testDir: './src/auth',
        testMatch: [/.*auth\.setup\.ts/],
      },
      {
        name: 'run tests as admin user',
        testDir: './tests',
        use: {
          ...devices['Desktop Chrome'],
          storageState: 'playwright/.auth/admin.json',
        },
        dependencies: ['authenticate'],
      }
    }
   *
   * If your plugin supports RBAC, you may want to use different projects for different roles. 
   * In the following example, a new user with the role `Viewer` gets created and authenticated in a `createUserAndAuthenticate` project.
   * In the `viewer` project, authentication state from the previous project is used in all tests in the ./tests/viewer folder.
   * projects: [
      {
        name: 'createUserAndAuthenticate',
        testDir: 'node_modules/@grafana/plugin-e2e/dist/auth',
        testMatch: [/.*auth\.setup\.ts/],
        use: {
          user: {
            user: 'viewer',
            password: 'password',
            role: 'Viewer',
          },
        },
      },
      {
        name: 'viewer',
        testDir: './tests/viewer',
        use: {
          ...devices['Desktop Chrome'],
          storageState: 'playwright/.auth/viewer.json',
        },
        dependencies: ['createUserAndAuthenticate'],
      }
    }
   *
   * To override credentials in a single test:
   * test.use({ storageState: 'playwright/.auth/admin.json', user: { user: 'admin', password: 'admin' } });
   * To avoid authentication in a single test:
   * test.use({ storageState: { cookies: [], origins: [] } });
   */
  login: () => Promise<void>;

  /**
   * Fixture command that reads a yaml file in the provisioning/datasources directory.
   *
   * The file name should be the name of the file with the .yaml|.yml extension.
   * If a data source name is provided, the first data source that matches the name will be returned.
   * If no name is provided, the first data source in the list of data sources will be returned.
   */
  readProvisionedDataSource<T = {}, S = {}>(args: ReadProvisionedDataSourceArgs): Promise<DataSourceSettings<T, S>>;

  /**
   * Fixture command that reads a yaml file in the provisioning/alerting directory.
   *
   * The file name should be the name of the file with the .yaml|.yml extension.
   * If a group name is provided, the first group that matches the name will be returned.
   * If no group name is provided, the first group in the list of groups will be returned.
   * If a rule title is provided, the first rule that matches the title will be returned.
   * If no rule title is provided, the first rule in the group will be returned.
   */
  readProvisionedAlertRule(args: ReadProvisionedAlertRuleArgs): Promise<AlertRule>;

  /**
   * Fixture command that reads a dashboard json file in the provisioning/dashboards directory.
   *
   * Can be useful when navigating to a provisioned dashboard and you don't want to hard code the dashboard UID.
   */
  readProvisionedDashboard(args: ReadProvisionedDashboardArgs): Promise<Dashboard>;

  /**
   * Function that checks if a feature toggle is enabled. Only works for frontend feature toggles.
   * Only works for legacy feature toggles (window.grafanaBootData.settings.featureToggles).
   * @deprecated Use isLegacyFeatureToggleEnabled instead. For OpenFeature flags, use getBooleanOpenFeatureFlag.
   */
  isFeatureToggleEnabled<T = object>(featureToggle: keyof T): Promise<boolean>;

  /**
   * Checks if a legacy feature toggle is enabled.
   * This only checks window.grafanaBootData.settings.featureToggles (legacy system).
   * For OpenFeature flags, use getBooleanOpenFeatureFlag instead.
   */
  isLegacyFeatureToggleEnabled<T = object>(featureToggle: keyof T): Promise<boolean>;

  /**
   * Gets the value of a boolean OpenFeature flag by calling the OFREP API.
   * This retrieves the current flag value from Grafana's OpenFeature system.
   *
   * Note: This requires Grafana >= 12.1.0 (when OpenFeature OFREP was introduced).
   *
   * @example
   * ```typescript
   * test('should check OpenFeature flag', async ({ getBooleanOpenFeatureFlag }) => {
   *   const isEnabled = await getBooleanOpenFeatureFlag('myFeatureFlag');
   *   expect(isEnabled).toBe(true);
   * });
   * ```
   */
  getBooleanOpenFeatureFlag(flagKey: string): Promise<boolean>;

  /**
   * Client that allows you to use certain endpoints in the Grafana http API.
   *
   The GrafanaAPIClient doesn't call the Grafana HTTP API on behalf of the logged in user -
   * it uses the {@link types.grafanaAPICredentials} credentials. grafanaAPICredentials defaults to admin:admin, but you may override this
   * by specifying grafanaAPICredentials in the playwright config options.
   *
   * Note that storage state for the admin client is not persisted throughout the test suite. For every test where the grafanaAPICredentials fixtures is used,
   * new storage state is created.
   */

  grafanaAPIClient: GrafanaAPIClient;

  /**
   * Isolated {@link DashboardPage} instance for each test.
   *
   * When using this fixture in a test, you will get a new, empty dashboard page.
   * To load an existing dashboard, use the {@link gotoDashboardPage} fixture.
   */
  dashboardPage: DashboardPage;

  /**
   * Isolated {@link PanelEditPage} instance for each test.
   *
   * Navigates to a new dashboard page and adds a new panel.
   *
   * When using this fixture in a test, you will get a new dashboard page with a new empty panel edit page
   * To load an existing dashboard with an existing panel, use the {@link gotoPanelEditPage} fixture.
   */
  panelEditPage: PanelEditPage;

  /**
   * Isolated {@link VariableEditPage} instance for each test.
   *
   * When using this fixture in a test, you will get a new dashboard page with a new empty variable edit page
   * To load an existing dashboard with an existing variable, use the {@link gotoVariableEditPage} fixture.
   */
  variableEditPage: VariableEditPage;

  /**
   * Isolated {@link VariablePage} instance for each test.
   *
   * When using this fixture in a test, you will get a new dashboard page with a new empty variable edit page
   * To load an existing dashboard with an existing variable, use the {@link gotoVariableEditPage} fixture.
   */
  variablePage: VariablePage;

  /**
   * Isolated {@link AnnotationEditPage} instance for each test.
   *
   * When using this fixture in a test, you will get a new dashboard page with a new empty annotation edit page
   * To load an existing dashboard with an existing annotation, use the {@link gotoAnnotationEditPage} fixture.
   */
  annotationEditPage: AnnotationEditPage;

  /**
   * Isolated {@link AlertRuleEditPage} instance for each test.
   *
   * When using this fixture in a test, you will get an empty alert rule page form
   * To load an existing alert rule, use the {@link gotoAlertRulePage} fixture.
   */
  alertRuleEditPage: AlertRuleEditPage;

  /**
   * Isolated {@link ExplorePage} instance for each test.
   */
  explorePage: ExplorePage;

  /**
   * Fixture command that will create an isolated DataSourceConfigPage instance for a given data source type.
   *
   * The data source config page cannot be navigated to without a data source uid, so this fixture will create a new
   * data source using the Grafana API, create a new DataSourceConfigPage instance and navigate to the page.
   */
  createDataSourceConfigPage: (args: CreateDataSourcePageArgs) => Promise<DataSourceConfigPage>;

  /**
   * Fixture command that navigates to an already exist dashboard. Returns a DashboardPage instance.
   */
  gotoDashboardPage: (args: DashboardPageArgs) => Promise<DashboardPage>;

  /**
   * Fixture command that navigates a panel edit page for an already existing panel in a dashboard.
   */
  gotoPanelEditPage: (args: DashboardEditViewArgs<string>) => Promise<PanelEditPage>;

  /**
   * Fixture command that navigates a variable edit page for an already existing variable query in a dashboard.
   */
  gotoVariableEditPage: (args: DashboardEditViewArgs<string>) => Promise<VariableEditPage>;

  /**
   * Fixture command that navigates a variable edit page for an already existing variable query in a dashboard.
   */
  gotoVariablePage: (args: DashboardPageArgs) => Promise<VariablePage>;

  /**
   * Fixture command that navigates an annotation edit page for an already existing annotation query in a dashboard.
   */
  gotoAnnotationEditPage: (args: DashboardEditViewArgs<string>) => Promise<AnnotationEditPage>;

  /**
   * Fixture command that navigates to an alert rule edit page for an already existing alert query.
   */
  gotoAlertRuleEditPage: (args: AlertRuleArgs) => Promise<AlertRuleEditPage>;

  /**
   * Fixture command that navigates a configuration page for an already existing data source instance.
   */
  gotoDataSourceConfigPage: (uid: string) => Promise<DataSourceConfigPage>;

  /**
   * Fixture command that navigates to the AppConfigPage for a given plugin.
   */
  gotoAppConfigPage: (args: GotoAppConfigPageArgs) => Promise<AppConfigPage>;

  /**
   * Fixture command that navigates to an AppPage for a given plugin.
   */
  gotoAppPage: (args: GotoAppPageArgs) => Promise<AppPage>;

  /**
   * Fixture command that scans the current page for accessibility violations using axe-core.
   * By default, it checks for WCAG 2.0 A and AA level violations, as well as WCAG 2.1 A and AA.
   * You can customize the rules that are checked by passing options to the command.
   *
   * You can use this in conjunction with the .toHaveNoA11yViolations matcher to assert that there are no accessibility violations on the page.
   */
  scanForA11yViolations: (context?: AxeScanContext) => Promise<AxeResults>;

  /**
   * Factory for components that are not attached to a specific page.
   *
   * Use this fixture to interact with a Grafana UI component on a page that is
   * not covered by other page fixtures (e.g. {@link PanelEditPage} or {@link ExplorePage}).
   *
   * @example
   * ```typescript
   * test('my test', async ({ components }) => {
   *   await components.dataSourcePicker.set('gdev-prometheus');
   *   await components.dataSourcePicker.within(someLocator).set('gdev-tempo');
   * });
   * ```
   */
  components: Components;
};

/**
 * @alpha - the API for accessibility scanning is still being finalized and may change in future releases. Feedback is welcome!
 */
export interface AxeScanContext {
  /**
   * axe-core run options used to customize which rules and checks are executed.
   */
  options?: AxeRunOptions;
  /**
   * A CSS selector or Playwright Locator (or an array of them) that defines which part
   * of the page should be included in the accessibility scan.
   */
  include?: SerialFrameSelector;
  /**
   * A CSS selector or Playwright Locator (or an array of them) that defines what should be
   * excluded from the accessibility scan.
   */
  exclude?: SerialFrameSelector;
}

/**
 * The context object passed to page object models
 */
export type PluginTestCtx = { grafanaVersion: string; selectors: E2ESelectorGroups; testInfo: TestInfo } & Pick<
  PlaywrightTestArgs,
  'page' | 'request'
>;

/**
 * Internal fixtures that are not exposed in the test API.
 * These fixtures can be used by other fixtures but not by tests directly.
 */
export type InternalFixtures = {
  /**
   * Boot data fetched from Grafana.
   * Used internally by grafanaVersion and namespace fixtures.
   * @internal
   */
  bootData: {
    version: string | undefined;
    namespace: string | undefined;
    selectorsUrl: string | undefined;
  };
};

/**
 * Playwright args used when defining fixtures
 */
export type PlaywrightArgs = PluginFixture &
  PluginOptions &
  InternalFixtures &
  PlaywrightTestArgs &
  PlaywrightTestOptions &
  PlaywrightWorkerArgs &
  PlaywrightWorkerOptions;

/**
 * The data source settings
 */
export interface DataSourceSettings<T = {}, S = {}> {
  id: number;
  editable?: boolean;
  uid: string;
  orgId?: number;
  name: string;
  type: string;
  access?: string;
  url?: string;
  database?: string;
  isDefault?: boolean;
  jsonData: T;
  secureJsonData?: S;
}

export interface AlertRule {
  uid: string;
  title: string;
  data: Array<{ refId: string; datasourceUid: string; model: any }>;
}

/**
 * The dashboard object
 */
export interface Dashboard {
  uid: string;
  title?: string;
}

export type User = {
  /**
   * The username of the user
   */
  user: string;
  password: string;
  role?: OrgRole;
};

export type Credentials = {
  /**
   * The username of the user
   */
  user: string;
  password: string;
};

export type CreateDataSourceArgs<T = any> = {
  /**
   * The data source to create
   */
  id?: number;
  editable?: boolean;
  uid?: string;
  orgId?: number;
  name?: string;
  type: string;
  access?: string;
  url?: string;
  database?: string;
  isDefault?: boolean;
  jsonData?: T;
  secureJsonData?: T;
};

export type CreateDataSourcePageArgs = {
  /**
   * The data source type to create. This corresponds to the unique id of the data source plugin (`id` in `plugin.json`).
   */
  type: string;
  /**
   * The data source name to create
   */
  name?: string;

  /**
   * Set this to false to delete the data source via Grafana API after the test. Defaults to true.
   */
  deleteDataSourceAfterTest?: boolean;
};

export interface TimeRangeArgs {
  /**
   * The from time
   * @example 'now-6h'
   * @example '2020-01-01 00:00:00'
   */
  from: string;
  /**
   * The to time
   * @example 'now'
   * @example '2020-01-01 00:00:00'
   */
  to: string;
  /**
   * The time zone
   * @example 'utc'
   * @example 'browser'
   */
  zone?: string;
}

export type GrafanaPageArgs = NavigateOptions;

export type DashboardPageArgs = GrafanaPageArgs & {
  /**
   * The uid of the dashboard to go to
   */
  uid?: string;
  /**
   * The time range to set
   */
  timeRange?: TimeRangeArgs;
  /**
   * Query parameters to add to the url
   */
  queryParams?: URLSearchParams;
};

/**
 * DashboardEditViewArgs is used to pass arguments to the page object models that represent a dashboard edit view,
 * such as {@link PanelEditPage}, {@link VariableEditPage} and {@link AnnotationEditPage}.
 *
 * If dashboard is not specified, it's assumed that it's a new dashboard. Otherwise, the dashboard uid is used to
 * navigate to an already existing dashboard.
 */
export type DashboardEditViewArgs<T> = GrafanaPageArgs & {
  dashboard?: DashboardPageArgs;
  id: T;
};

export type AlertRuleArgs = GrafanaPageArgs & {
  uid: string;
};

export type ReadProvisionedDashboardArgs = {
  /**
   * The path, relative to the provisioning folder, to the dashboard json file
   */
  fileName: string;
};

export type ReadProvisionedAlertRuleArgs = {
  /**
   * The name of the yaml file in the provisioning/alerting folder
   */
  fileName: string;

  /**
   * The name of the alert group in the groups list. Will use the first group if not provided
   */
  groupName?: string;

  /**
   * The name of the alert rule in the rules list. Will use the first rule in the group if not provided
   */
  ruleTitle?: string;
};

export type ReadProvisionedDataSourceArgs = {
  /**
   * The name of the yaml file in the provisioning/datasources folder
   */
  fileName: string;

  /**
   * The name of the data source in the datasources list. Will use the first data source if not provided
   */
  name?: string;
};

export type PluginPageArgs = GrafanaPageArgs & {
  pluginId: string;
};

export type GotoAppConfigPageArgs = PluginPageArgs;

export type GotoAppPageArgs = PluginPageArgs & {
  path?: string;
};

export type RequestOptions = {
  /**
   * Maximum wait time in milliseconds, defaults to 30 seconds, pass `0` to disable the timeout. The default value can
   * be changed by using the
   * [browserContext.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-default-timeout)
   * or [page.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-page#page-set-default-timeout) methods.
   */
  timeout?: number;

  waitForResponsePredicateCallback?: string | RegExp | ((response: Response) => boolean | Promise<boolean>);
};

export interface WaitForQueryDataOptions {
  /**
   * Maximum wait time in milliseconds, defaults to 30 seconds, pass `0` to disable the timeout. The default value can
   * be changed by using the
   * [browserContext.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-default-timeout)
   * or [page.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-page#page-set-default-timeout) methods.
   */
  timeout?: number;
}

/**
 * A query as Grafana sends it in the body of a data query request. Pass your own query type to `findDataQuery` to
 * type the fields of your data source's query.
 */
export interface SentDataQuery {
  refId: string;
  datasource?: { type?: string; uid?: string };
  [key: string]: unknown;
}

export interface FindDataQueryOptions {
  /**
   * The `refId` of the query. Leave it out to match a query with any `refId`.
   */
  refId?: string;

  /**
   * The uid of the data source the query is sent to. Leave it out to match a query to any data source.
   */
  dataSourceUid?: string;
}

export type NavigateOptions = {
  /**
   * Referer header value.
   */
  referer?: string;

  /**
   * Maximum operation time in milliseconds. Defaults to `0` - no timeout.
   */
  timeout?: number;

  /**
   * When to consider operation succeeded, defaults to `load`. Events can be either:
   * - `'domcontentloaded'` - consider operation to be finished when the `DOMContentLoaded` event is fired.
   * - `'load'` - consider operation to be finished when the `load` event is fired.
   * - `'networkidle'` - **DISCOURAGED** consider operation to be finished when there are no network connections for
   *   at least `500` ms. Don't use this method for testing, rely on web assertions to assess readiness instead.
   * - `'commit'` - consider operation to be finished when network response is received and the document started
   *   loading.
   */
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' | 'commit';

  /**
   * Query parameters to add to the url. Optional
   */
  queryParams?: URLSearchParams;
};

export type AppPageNavigateOptions = NavigateOptions & {
  path?: string;
};

export type getByGrafanaSelectorOptions = {
  /**
   *Optional root locator to search within. If no locator is provided, the page will be used
   */
  root?: Locator;

  /**
   * Set to true to find locator that resolves elements that starts with a given string
   * Defaults to false
   */
  startsWith?: boolean;
};

export type TriggerRequestOptions = {
  /**
   * The path to the endpoint to trigger
   */
  path?: string;
};

export interface ContainTextOptions {
  /**
   * Whether to perform case-insensitive match. `ignoreCase` option takes precedence over the corresponding regular
   * expression flag if specified.
   */
  ignoreCase?: boolean;

  /**
   * Time to retry the assertion for in milliseconds. Defaults to `timeout` in `TestConfig.expect`.
   */
  timeout?: number;

  /**
   * Whether to use `element.innerText` instead of `element.textContent` when retrieving DOM node text.
   */
  useInnerText?: boolean;
}

export interface AlertPageOptions {
  /**
   * Maximum wait time in milliseconds, defaults to 30 seconds, pass `0` to disable the timeout. The default value can
   * be changed by using the
   * [browserContext.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-default-timeout)
   * or [page.setDefaultTimeout(timeout)](https://playwright.dev/docs/api/class-page#page-set-default-timeout) methods.
   */
  timeout?: number;
  /**
   * Matches elements containing an element that matches an inner locator. Inner locator is queried against the outer
   * one. For example, `article` that has `text=Playwright` matches `<article><div>Playwright</div></article>`.
   *
   * Note that outer and inner locators must belong to the same frame. Inner locator must not contain {@link
   * FrameLocator}s.
   */
  has?: Locator;

  /**
   * Matches elements that do not contain an element that matches an inner locator. Inner locator is queried against the
   * outer one. For example, `article` that does not have `div` matches `<article><span>Playwright</span></article>`.
   *
   * Note that outer and inner locators must belong to the same frame. Inner locator must not contain {@link
   * FrameLocator}s.
   */
  hasNot?: Locator;

  /**
   * Matches elements that do not contain specified text somewhere inside, possibly in a child or a descendant element.
   * When passed a [string], matching is case-insensitive and searches for a substring.
   */
  hasNotText?: string | RegExp;

  /**
   * Matches elements containing specified text somewhere inside, possibly in a child or a descendant element. When
   * passed a [string], matching is case-insensitive and searches for a substring. For example, `"Playwright"` matches
   * `<article><div>Playwright</div></article>`.
   */
  hasText?: string | RegExp;
}

export type OrgRole = 'None' | 'Viewer' | 'Editor' | 'Admin';

/**
 * User preferences configuration for tests.
 *
 * These preferences control various aspects of the Grafana user's
 * appearance and behavior during test execution.
 */
export interface UserPreferences {
  /**
   * The theme to use for the user.
   *
   * @default 'dark'
   * @example 'dark' | 'light'
   */
  theme?: 'dark' | 'light';

  /**
   * The timezone setting for the organization.
   *
   * @default 'browser'
   * @example 'browser' | 'utc' | 'America/New_York'
   */
  timezone?: string;

  /**
   * The first day of the week for date pickers and calendars.
   *
   * @default 'sunday'
   * @example 'sunday' | 'monday'
   */
  weekStart?: 'sunday' | 'monday';

  /**
   * The language/locale for the organization's UI.
   *
   * @default 'en-US'
   * @example 'en-US' | 'sv-SE' | 'de-DE'
   */
  language?: string;

  /**
   * The regional format for numbers, dates, and currencies.
   *
   * @default 'en'
   * @example 'en' | 'sv' | 'de'
   */
  regionalFormat?: string;
}

/**
 * @alpha - the API for accessibility scanning is still being finalized and may change in future releases. Feedback is welcome!
 * Accessibility violations options
 */
export interface A11yViolationsOptions {
  threshold?: number;
  ignoredRules?: string[];
}

/**
 * Panel visualization types
 */
export type Visualization =
  | 'Alert list'
  | 'Bar gauge'
  | 'Clock'
  | 'Dashboard list'
  | 'Gauge'
  | 'Graph'
  | 'Heatmap'
  | 'Logs'
  | 'News'
  | 'Pie Chart'
  | 'Plugin list'
  | 'Polystat'
  | 'Stat'
  | 'Table'
  | 'Text'
  | 'Time series'
  | 'Worldmap Panel';

export type AlertVariant = 'success' | 'warning' | 'error' | 'info';

export type E2ESelectorGroups = {
  constants: SelectorsOf<VersionedConstants>;
  apis: SelectorsOf<VersionedAPIs>;
  pages: SelectorsOf<typeof versionedPages>;
  components: SelectorsOf<typeof versionedComponents>;
};
