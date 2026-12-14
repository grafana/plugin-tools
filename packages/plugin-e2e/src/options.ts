import path = require('path');
import { Fixtures } from '@playwright/test';
import { PluginOptions, User } from './types';

export const DEFAULT_ADMIN_USER: User = {
  user: process.env.GRAFANA_ADMIN_USER || 'admin',
  password: process.env.GRAFANA_ADMIN_PASSWORD || 'admin',
};

export const DEFAULT_OPEN_FEATURE_FLAGS = {
  // disable the splash screen by default for all consumers of plugin-e2e
  splashScreen: false,
  // keep the variables and annotations tabs on the dashboard settings page.
  // when this flag is enabled (default since Grafana 13.2.0), the tabs only show
  // an alert pointing to the dashboard sidebar, which breaks VariableEditPage and AnnotationEditPage
  'grafana.dashboardSettingsRedesign': false,
};

// Grafana Assistant shows onboarding guides over the page until the user dismisses them, and keeps the
// dismissal only in localStorage, which every test starts without. A guide can intercept clicks on page
// controls, such as the data source "Save & test" button, so every test starts with the guides dismissed.
// The localStorage option is merged over these keys.
//
// These are defaults rather than opt-in because on Grafana Cloud the guides are part of Grafana's own UI and show
// on every page, whatever plugin is under test, like the splash screen above. Without a default, every plugin team
// would have to trace the failure back from an "intercepts pointer events" error themselves. Only add Grafana-wide
// overlays here. A plugin's own onboarding belongs in that plugin's localStorage option. The key names belong to the
// Assistant: if it renames one, this default stops working, and CI won't notice because the test Grafana has no
// Assistant.
export const DEFAULT_LOCAL_STORAGE: Record<string, string> = {
  'grafana-assistant-megamenu-conversations-guide-done': 'true',
  'grafana-assistant-native-canvas-guide-done': 'true',
};

export const options: Fixtures<{}, PluginOptions> = {
  userPreferences: [{}, { option: true, scope: 'worker' }],
  featureToggles: [{}, { option: true, scope: 'worker' }],
  openFeature: [
    { flags: {}, latency: 0 },
    { option: true, scope: 'worker' },
  ],
  localStorage: [{}, { option: true, scope: 'worker' }],
  provisioningRootDir: [path.join(process.cwd(), 'provisioning'), { option: true, scope: 'worker' }],
  user: [DEFAULT_ADMIN_USER, { option: true, scope: 'worker' }],
  grafanaAPICredentials: [DEFAULT_ADMIN_USER, { option: true, scope: 'worker' }],
};
