import { Request } from '@playwright/test';
import { describe, expect, it } from 'vitest';

import {
  findDataQuery,
  isAppPlatformQueryUrl,
  isDashboardSaveUrl,
  isDataQueryUrl,
  isDataSourceSaveUrl,
  isHealthCheckUrl,
} from './requests';

const ORIGIN = 'http://localhost:3000';
const LEGACY_QUERY_URL = `${ORIGIN}/api/ds/query?ds_type=grafana-test-datasource&requestId=SQR102`;
const QUERY_SERVICE_URL = `${ORIGIN}/apis/query.grafana.app/v0alpha1/namespaces/default/query?ds_type=grafana-test-datasource`;

describe('isDataQueryUrl', () => {
  it.each([
    LEGACY_QUERY_URL,
    `${ORIGIN}/api/ds/query`,
    `${ORIGIN}/grafana/api/ds/query?ds_type=prometheus`,
    '/api/ds/query?ds_type=prometheus',
    QUERY_SERVICE_URL,
    `${ORIGIN}/apis/query.grafana.app/v0alpha1/namespaces/stacks-1/query`,
    `${ORIGIN}/apis/datasource.grafana.app/v0alpha1/namespaces/default/query?ds_type=prometheus&expression=true`,
  ])('matches %s', (url) => {
    expect(isDataQueryUrl(url)).toBe(true);
  });

  it('accepts a URL object', () => {
    expect(isDataQueryUrl(new URL(QUERY_SERVICE_URL))).toBe(true);
  });

  it.each([
    `${ORIGIN}/api/ds/query/extra`,
    `${ORIGIN}/api/datasources/uid/abc/health`,
    `${ORIGIN}/apis/dashboard.grafana.app/v1/namespaces/default/dashboards/abc`,
    `${ORIGIN}/apis/query.grafana.app/v0alpha1/namespaces/default/querytemplates`,
    `${ORIGIN}/apis/prometheus.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc/resources/query`,
    `${ORIGIN}/d/abc?query=/api/ds/query`,
  ])('does not match %s', (url) => {
    expect(isDataQueryUrl(url)).toBe(false);
  });
});

describe('isAppPlatformQueryUrl', () => {
  it('matches a query to the query service', () => {
    expect(isAppPlatformQueryUrl(QUERY_SERVICE_URL)).toBe(true);
    expect(isAppPlatformQueryUrl(`${ORIGIN}/apis/datasource.grafana.app/v0alpha1/namespaces/default/query`)).toBe(true);
  });

  it('does not match a query to the legacy API', () => {
    expect(isAppPlatformQueryUrl(LEGACY_QUERY_URL)).toBe(false);
  });
});

describe('isHealthCheckUrl', () => {
  it.each([
    `${ORIGIN}/api/datasources/uid/abc/health`,
    `${ORIGIN}/grafana/api/datasources/uid/abc/health`,
    `${ORIGIN}/api/datasources/uid/abc/health/`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc/health`,
  ])('matches %s', (url) => {
    expect(isHealthCheckUrl(url, 'abc')).toBe(true);
  });

  it.each([
    `${ORIGIN}/api/datasources/uid/abcd/health`,
    `${ORIGIN}/api/datasources/uid/abc`,
    `${ORIGIN}/api/datasources/uid/abc/resources/health`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/other/health`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc/resources/health`,
  ])('does not match %s', (url) => {
    expect(isHealthCheckUrl(url, 'abc')).toBe(false);
  });

  it('escapes the uid before matching', () => {
    expect(isHealthCheckUrl(`${ORIGIN}/api/datasources/uid/aXc/health`, 'a.c')).toBe(false);
  });
});

describe('isDataSourceSaveUrl', () => {
  it.each([
    `${ORIGIN}/api/datasources/uid/abc`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc`,
  ])('matches %s', (url) => {
    expect(isDataSourceSaveUrl(url, 'abc')).toBe(true);
  });

  it.each([
    `${ORIGIN}/api/datasources/uid/abcd`,
    `${ORIGIN}/api/datasources/uid/abc/health`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/other`,
    `${ORIGIN}/apis/grafana-test-datasource.datasource.grafana.app/v0alpha1/namespaces/default/datasources/abc/health`,
    `${ORIGIN}/apis/dashboard.grafana.app/v1/namespaces/default/datasources/abc`,
  ])('does not match %s', (url) => {
    expect(isDataSourceSaveUrl(url, 'abc')).toBe(false);
  });
});

describe('isDashboardSaveUrl', () => {
  const legacy = `${ORIGIN}/api/dashboards/db`;
  const update = (version: string, uid: string) =>
    `${ORIGIN}/apis/dashboard.grafana.app/${version}/namespaces/default/dashboards/${uid}`;
  const create = `${ORIGIN}/apis/dashboard.grafana.app/v2/namespaces/default/dashboards`;

  describe('with a dashboard uid', () => {
    // Grafana's frontend saves through the legacy API with a trailing slash
    it.each([legacy, `${legacy}/`, update('v1beta1', 'abc'), update('v2', 'abc')])('matches %s', (url) => {
      expect(isDashboardSaveUrl(url, 'abc')).toBe(true);
    });

    it.each([
      update('v2', 'other'),
      update('v2', 'abcd'),
      `${update('v2', 'abc')}/dto`,
      create,
      `${ORIGIN}/api/dashboards/uid/abc`,
    ])('does not match %s', (url) => {
      expect(isDashboardSaveUrl(url, 'abc')).toBe(false);
    });
  });

  describe('without a dashboard uid', () => {
    it.each([legacy, `${legacy}/`, update('v2', 'abc'), update('v1', 'other'), create])('matches %s', (url) => {
      expect(isDashboardSaveUrl(url)).toBe(true);
    });

    it.each([
      `${update('v2', 'abc')}/dto`,
      `${ORIGIN}/apis/dashboard.grafana.app/v0alpha1/namespaces/default/search?type=dashboard`,
      `${ORIGIN}/apis/folder.grafana.app/v1beta1/namespaces/default/folders/abc`,
      `${ORIGIN}/api/dashboards/uid/abc`,
    ])('does not match %s', (url) => {
      expect(isDashboardSaveUrl(url)).toBe(false);
    });
  });
});

describe('findDataQuery', () => {
  // the body has the same shape on the legacy API and on the query service
  const body = {
    queries: [
      { refId: 'A', datasource: { type: 'grafana-test-datasource', uid: 'test-ds' }, queryText: 'first' },
      { refId: 'B', datasource: { type: 'grafana-test-datasource', uid: 'test-ds' }, queryText: 'second' },
      { refId: 'A', datasource: { type: 'prometheus', uid: 'other-ds' }, expr: 'up' },
    ],
    from: '1797262196803',
    to: '1797283796803',
  };

  function fakeRequest(url: string, postDataJSON: () => unknown): Request {
    return { url: () => url, postDataJSON } as unknown as Request;
  }

  describe.each([
    ['the legacy API', LEGACY_QUERY_URL],
    ['the query service', QUERY_SERVICE_URL],
  ])('on %s', (_, url) => {
    const request = fakeRequest(url, () => body);

    it('finds the query by refId and data source uid', () => {
      expect(findDataQuery(request, { refId: 'A', dataSourceUid: 'other-ds' })).toEqual(body.queries[2]);
      expect(findDataQuery(request, { refId: 'B', dataSourceUid: 'test-ds' })).toEqual(body.queries[1]);
    });

    it('finds the first query that matches the options it is given', () => {
      expect(findDataQuery(request, { refId: 'A' })).toEqual(body.queries[0]);
      expect(findDataQuery(request, { dataSourceUid: 'other-ds' })).toEqual(body.queries[2]);
      expect(findDataQuery(request)).toEqual(body.queries[0]);
    });

    it('returns undefined when no query matches', () => {
      expect(findDataQuery(request, { refId: 'C' })).toBeUndefined();
      expect(findDataQuery(request, { refId: 'B', dataSourceUid: 'other-ds' })).toBeUndefined();
    });
  });

  it('types the query with the type it is given', () => {
    const request = fakeRequest(LEGACY_QUERY_URL, () => body);
    const query = findDataQuery<{ refId: string; expr: string }>(request, { dataSourceUid: 'other-ds' });

    expect(query?.expr).toBe('up');
  });

  it('returns undefined for a request that is not a data query request', () => {
    const request = fakeRequest(`${ORIGIN}/api/datasources/uid/test-ds/resources/query`, () => body);

    expect(findDataQuery(request)).toBeUndefined();
  });

  it('returns undefined when the body is not JSON', () => {
    const request = fakeRequest(LEGACY_QUERY_URL, () => {
      throw new SyntaxError('Unexpected token');
    });

    expect(findDataQuery(request)).toBeUndefined();
  });

  it.each([null, {}, { queries: 'A' }, { queries: [null, 'A'] }])('returns undefined for the body %j', (value) => {
    const request = fakeRequest(LEGACY_QUERY_URL, () => value);

    expect(findDataQuery(request)).toBeUndefined();
  });

  it('skips a query without a data source when it filters by data source uid', () => {
    const request = fakeRequest(LEGACY_QUERY_URL, () => ({ queries: [{ refId: 'A' }] }));

    expect(findDataQuery(request, { dataSourceUid: 'test-ds' })).toBeUndefined();
    expect(findDataQuery(request, { refId: 'A' })).toEqual({ refId: 'A' });
  });
});
