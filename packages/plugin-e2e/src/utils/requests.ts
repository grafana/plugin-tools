import { Request } from '@playwright/test';

import { FindDataQueryOptions, SentDataQuery } from '../types';
import { resolveSelectors } from '../selectors/vendored';
import { versionedAPIs } from '../selectors/versionedAPIs';
import { globToRegExp } from './glob';

// These are the public request matchers. A test calls them with only a url, so they match the API paths of the
// latest Grafana version. Page models match with the paths of the Grafana version under test instead, through
// the selectors fixture and the matchers in ./dataSourceRequests.
const { DataSource, Dashboard } = resolveSelectors(versionedAPIs);

function getPathname(url: string | URL): string {
  if (url instanceof URL) {
    return url.pathname;
  }
  try {
    return new URL(url).pathname;
  } catch {
    // a relative url, such as `/api/ds/query?ds_type=x`
    return url.split(/[?#]/)[0];
  }
}

// `**` in front of a legacy path lets Grafana be served from a sub path, such as `/grafana/api/ds/query`.
// A trailing slash is ignored, because Grafana's frontend sends some requests with one, such as `POST /api/dashboards/db/`.
function matchesPath(url: string | URL, pattern: string): boolean {
  const pathname = getPathname(url);
  return globToRegExp(pattern).test(pathname.length > 1 ? pathname.replace(/\/$/, '') : pathname);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

/**
 * Whether the url is a data source query request to the query service (`/apis/<group>/<version>/namespaces/<namespace>/query`).
 * Grafana sends a query there instead of `/api/ds/query` when the data source querier feature flags route it there.
 *
 * @param url the request or response url, such as `request.url()`
 */
export function isAppPlatformQueryUrl(url: string | URL): boolean {
  return matchesPath(url, DataSource.appPlatformQueryPattern);
}

/**
 * Whether the url is a data source query request, sent to either `/api/ds/query` or the query service.
 *
 * @example
 * ```ts
 * const responsePromise = page.waitForResponse((response) => isDataQueryUrl(response.url()));
 * ```
 *
 * @param url the request or response url, such as `request.url()`
 */
export function isDataQueryUrl(url: string | URL): boolean {
  return matchesPath(url, `**${DataSource.query}`) || isAppPlatformQueryUrl(url);
}

/**
 * Whether the url is the health check of the data source, sent to either the legacy API
 * (`/api/datasources/uid/<uid>/health`) or the data source apiserver.
 *
 * @param url the request or response url, such as `request.url()`
 * @param dataSourceUid the uid of the data source
 */
export function isHealthCheckUrl(url: string | URL, dataSourceUid: string): boolean {
  return (
    matchesPath(url, `**${DataSource.health(dataSourceUid, '')}`) ||
    matchesPath(url, DataSource.appPlatformHealthPattern(dataSourceUid))
  );
}

/**
 * Whether the url is the route that saves the data source, on either the legacy API (`/api/datasources/uid/<uid>`)
 * or the data source apiserver.
 *
 * Grafana also reads the data source from this route, so check `request.method()` if a test can see both.
 *
 * @param url the request or response url, such as `request.url()`
 * @param dataSourceUid the uid of the data source
 */
export function isDataSourceSaveUrl(url: string | URL, dataSourceUid: string): boolean {
  return (
    matchesPath(url, `**${DataSource.datasourceByUID(dataSourceUid)}`) ||
    matchesPath(url, DataSource.appPlatformDataSourcePattern(dataSourceUid))
  );
}

/**
 * Whether the url is the route that saves a dashboard, on either the legacy API (`POST /api/dashboards/db`) or the
 * dashboard apiserver (`/apis/dashboard.grafana.app/<version>/namespaces/<namespace>/dashboards/<uid>`), which
 * Grafana 13 saves through.
 *
 * - Without `dashboardUid`, the url of any dashboard save matches, including the dashboard apiserver collection
 *   that a new dashboard is created on.
 * - With `dashboardUid`, only the dashboard apiserver route of that dashboard matches. The legacy API sends the uid in
 *   the request body, so `/api/dashboards/db` always matches.
 *
 * The dashboard apiserver also reads dashboards from these routes, so check `request.method()` if a test can see both.
 *
 * @param url the request or response url, such as `request.url()`
 * @param dashboardUid the uid of the dashboard. Leave it out to match a save of any dashboard.
 */
export function isDashboardSaveUrl(url: string | URL, dashboardUid?: string): boolean {
  const appPlatformPatterns =
    dashboardUid === undefined
      ? [Dashboard.appPlatformDashboardsPattern, Dashboard.appPlatformDashboardPattern('*')]
      : [Dashboard.appPlatformDashboardPattern(dashboardUid)];
  return matchesPath(url, `**${Dashboard.save}`) || appPlatformPatterns.some((pattern) => matchesPath(url, pattern));
}

/**
 * Finds a query in the body of a data query request. The body has the same shape on `/api/ds/query` and on the query
 * service, so this works for both.
 *
 * Returns `undefined` when the request isn't a data query request, when its body can't be read as JSON, or when no
 * query matches the options. Without options, the first query in the request is returned.
 *
 * @example
 * ```ts
 * const requestPromise = panelEditPage.waitForQueryDataRequest(
 *   (request) => findDataQuery(request, { refId: 'A', dataSourceUid: ds.uid })?.expr === 'up'
 * );
 * ```
 *
 * @param request the data query request, such as the one `waitForQueryDataRequest` resolves or `response.request()`
 * @param options the `refId` and data source uid the query must have
 */
export function findDataQuery<T = SentDataQuery>(request: Request, options: FindDataQueryOptions = {}): T | undefined {
  if (!isDataQueryUrl(request.url())) {
    return undefined;
  }

  let body: unknown;
  try {
    body = request.postDataJSON();
  } catch {
    return undefined;
  }

  if (!isRecord(body) || !Array.isArray(body.queries)) {
    return undefined;
  }

  const { refId, dataSourceUid } = options;
  const query = body.queries.find(
    (candidate: unknown) =>
      isRecord(candidate) &&
      (refId === undefined || candidate.refId === refId) &&
      (dataSourceUid === undefined || (isRecord(candidate.datasource) && candidate.datasource.uid === dataSourceUid))
  );
  return query as T | undefined;
}
