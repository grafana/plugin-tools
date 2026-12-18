import { VersionedSelectorGroup } from './vendored';
import { MIN_GRAFANA_VERSION } from './minGrafanaVersion';

export const versionedAPIs = {
  Alerting: {
    eval: {
      [MIN_GRAFANA_VERSION]: '/api/v1/eval',
    },
  },
  DataSource: {
    resourcePattern: {
      [MIN_GRAFANA_VERSION]: '/api/datasources/*/resources',
    },
    resourceUIDPattern: {
      '9.4.4': '/api/datasources/uid/*/resources',
      [MIN_GRAFANA_VERSION]: '/api/datasources/*/resources',
    },
    queryPattern: {
      [MIN_GRAFANA_VERSION]: '*/**/api/ds/query*',
    },
    query: {
      [MIN_GRAFANA_VERSION]: '/api/ds/query',
    },
    appPlatformQueryPattern: {
      [MIN_GRAFANA_VERSION]: '**/apis/*.grafana.app/*/namespaces/*/query',
    },
    appPlatformResourcePattern: {
      [MIN_GRAFANA_VERSION]: '**/apis/*.datasource.grafana.app/*/namespaces/*/datasources/*/resources',
    },
    appPlatformHealthPattern: {
      [MIN_GRAFANA_VERSION]: (uid: string) =>
        `**/apis/*.datasource.grafana.app/*/namespaces/*/datasources/${uid}/health`,
    },
    appPlatformDataSourcePattern: {
      [MIN_GRAFANA_VERSION]: (uid: string) => `**/apis/*.datasource.grafana.app/*/namespaces/*/datasources/${uid}`,
    },
    health: {
      '9.4.0': (uid: string, _: string) => `/api/datasources/uid/${uid}/health`,
      [MIN_GRAFANA_VERSION]: (_: string, id: string) => `/api/datasources/${id}/health`,
    },
    datasourceByUID: {
      [MIN_GRAFANA_VERSION]: (uid: string) => `/api/datasources/uid/${uid}`,
    },
    proxy: {
      '9.4.0': (uid: string, _: string) => `api/datasources/proxy/uid/${uid}`,
      [MIN_GRAFANA_VERSION]: (_: string, id: string) => `/api/datasources/proxy/${id}`,
    },
  },
  Dashboard: {
    delete: {
      [MIN_GRAFANA_VERSION]: (uid: string) => `/api/dashboards/uid/${uid}`,
    },
    save: {
      [MIN_GRAFANA_VERSION]: '/api/dashboards/db',
    },
    // the dashboard apiserver creates a new dashboard on the collection and updates an existing one on its own path
    appPlatformDashboardsPattern: {
      [MIN_GRAFANA_VERSION]: '**/apis/dashboard.grafana.app/*/namespaces/*/dashboards',
    },
    appPlatformDashboardPattern: {
      [MIN_GRAFANA_VERSION]: (uid: string) => `**/apis/dashboard.grafana.app/*/namespaces/*/dashboards/${uid}`,
    },
  },
  Plugin: {
    settings: {
      [MIN_GRAFANA_VERSION]: (pluginId: string) => `/api/plugins/${pluginId}/settings`,
    },
  },
  OpenFeature: {
    ofrepBulkPattern: {
      '12.1.0': '**/ofrep/v*/evaluate/flags',
    },
    ofrepSinglePattern: {
      '12.1.0': '**/ofrep/v*/evaluate/flags/*',
    },
    ofrepBulkPath: {
      '12.1.0': (namespace = 'default') =>
        `/apis/features.grafana.app/v0alpha1/namespaces/${namespace}/ofrep/v1/evaluate/flags`,
    },
    ofrepBulkPathWithoutNamespace: {
      '12.1.0': () => '/ofrep/v1/evaluate/flags',
    },
    ofrepSinglePath: {
      '12.1.0': (namespace = 'default', flagKey: string) =>
        `/apis/features.grafana.app/v0alpha1/namespaces/${namespace}/ofrep/v1/evaluate/flags/${flagKey}`,
    },
    ofrepSinglePathWithoutNamespace: {
      '12.1.0': (flagKey: string) => `/ofrep/v1/evaluate/flags/${flagKey}`,
    },
  },
} satisfies VersionedSelectorGroup;

export type VersionedAPIs = typeof versionedAPIs;
