import { PLUGIN_TYPES } from './constants.js';

// The arguments that are passed to the CLI when generating a new plugin.
// (Either via user prompts or CLI arguments)
export type GenerateCliArgs = {
  pluginName: string;
  orgName: string;
  pluginType: PLUGIN_TYPES;
  hasBackend: boolean;
};

export type TemplateData = {
  pluginId: string;
  pluginName: string;
  hasBackend: boolean;
  orgName: string;
  pluginType: PLUGIN_TYPES;
  packageManagerName: string;
  packageManagerInstallCmd: string;
  packageManagerVersion: string;
  isAppType: boolean;
  isNPM: boolean;
  // pnpm and yarn berry link workspace packages through the `workspace:` protocol, npm and yarn 1 link them automatically.
  supportsWorkspaceProtocol: boolean;
  // Set when rendering files for a plugin monorepo, where the shared .config enforces module boundaries.
  isMonorepo?: boolean;
  // The name of the monorepo, used by the root README.
  monorepoName?: string;
  version: string;
  bundleGrafanaUI: boolean;
  scenesVersion: string;
  useRspack: boolean;
  pluginExecutable?: string;
  frontendBundler: 'webpack' | 'rspack';
};
