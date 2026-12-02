import { LEGACY_UPDATE_CUTOFF_VERSION } from '../../constants.js';
import { Codemod } from '../types.js';

export interface Migration extends Codemod {
  /** The create-plugin release that shipped this migration, or UNRELEASED if it has not shipped yet. */
  version: string;
  /**
   * Whether the migration has been checked against a monorepo, where it runs once for the whole project.
   * Migrations that only touch files at the project root (.config, the root docker-compose.yaml) can say true.
   * One that edits files a plugin owns, or assumes a single plugin, must say false: it is skipped in a monorepo.
   */
  supportsMonorepo?: boolean;
}

export default [
  {
    name: '001-update-grafana-compose-extend',
    version: LEGACY_UPDATE_CUTOFF_VERSION,
    description: 'Update ./docker-compose.yaml to extend from ./.config/docker-compose-base.yaml.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/001-update-grafana-compose-extend.js'),
  },
  {
    name: '002-update-is-compatible-workflow',
    version: LEGACY_UPDATE_CUTOFF_VERSION,
    description:
      'Update ./.github/workflows/is-compatible.yml to use is-compatible github action instead of calling levitate directly',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/002-update-is-compatible-workflow.js'),
  },
  {
    name: '003-update-eslint-deprecation-rule',
    version: LEGACY_UPDATE_CUTOFF_VERSION,
    description: 'Replace deprecated eslint-plugin-deprecation with @typescript-eslint/no-deprecated rule.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/003-update-eslint-deprecation-rule.js'),
  },
  {
    name: '004-eslint9-flat-config',
    version: LEGACY_UPDATE_CUTOFF_VERSION,
    description: 'Migrate eslint config to flat config format and update devDependencies to latest versions.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/004-eslint9-flat-config.js'),
  },
  {
    name: '005-react-18-3',
    version: '6.1.9',
    description: 'Update React and ReactDOM 18.x versions to ^18.3.0 to surface React 19 compatibility issues.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/005-react-18-3.js'),
  },
  {
    name: '006-webpack-nested-fix',
    version: '6.1.11',
    description: 'Fix webpack variable replacement in nested plugins files.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/006-webpack-nested-fix.js'),
  },
  {
    name: '007-remove-testing-library-types',
    version: '6.1.13',
    description:
      'Add setupTests.d.ts for @testing-library/jest-dom types and remove @types/testing-library__jest-dom npm package.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/007-remove-testing-library-types.js'),
  },
  {
    name: '008-bundle-stats-permissions',
    version: '7.3.2',
    description:
      'Harden bundle-stats/bundle-size workflow permissions: contents permission was set to write but only read access is required; restricted to read for least-privilege.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/008-bundle-stats-permissions.js'),
  },
  {
    name: '009-remove-tsconfig-baseurl',
    version: '7.4.1',
    description:
      'Fix TypeScript 6 compatibility: baseUrl is deprecated in TS6 (error TS5101) and must be replaced with an equivalent paths entry to preserve non-relative import resolution.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/009-remove-tsconfig-baseurl.js'),
  },
  {
    name: '010-ts-node-nodenext',
    version: '7.4.1',
    description:
      'Fix ts-node compatibility with the latest @grafana/tsconfig: outdated module/moduleResolution/target overrides break TypeScript 5/6 builds, replaced with nodenext/nodenext/es2022.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/010-ts-node-nodenext.js'),
  },
  {
    name: '011-secure-sign-script',
    version: '7.6.3',
    description:
      'Security: replace insecure inline `npx --yes @grafana/sign-plugin@latest` sign script with a locked @grafana/sign-plugin devDependency to prevent arbitrary code execution from a compromised @latest publish.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/011-secure-sign-script.js'),
  },
  {
    name: '012-terser-license-file',
    version: '7.8.2',
    description: 'Emit a single LICENSE.txt file for all licenses in bundled code.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/012-terser-license-file.js'),
  },
  {
    name: '013-jest-esmodules',
    version: '7.10.1',
    description:
      'Support @grafana/ui@13.2.0 in Jest by transforming @react-hookz/web and @ver0/deep-equal ESM dependencies.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/013-jest-esmodules.js'),
  },
  {
    name: '014-eslint-config-v10',
    version: '7.11.1',
    description:
      'Update @grafana/eslint-config to v10: drop the removed ./flat.js subpath import and swap @stylistic/eslint-plugin-ts for @stylistic/eslint-plugin.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/014-eslint-config-v10.js'),
  },
  {
    name: '015-jest-canvas-mock',
    version: '7.12.2',
    description:
      'Fix @grafana/ui Combobox crashing in Jest: replace the scaffolded no-op HTMLCanvasElement.getContext stub with jest-canvas-mock, which returns a spec-shaped CanvasRenderingContext2D (and TextMetrics) so measureText() no longer throws.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/015-jest-canvas-mock.js'),
  },
  {
    name: '016-jest-intersection-observer',
    version: '7.12.2',
    description:
      'Fix @grafana/ui Combobox dropdown crashing in Jest: add an IntersectionObserver polyfill stub so ScrollIndicators (mounted when the dropdown opens) no longer throws ReferenceError in jsdom.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/016-jest-intersection-observer.js'),
  },
  {
    name: '017-jest-30',
    version: '7.13.0',
    description:
      'Update Jest to v30, which replaces micromatch with picomatch and drops the braces dependency flagged by vulnerability scanners.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/017-jest-30.js'),
  },
  {
    name: '018-replace-eslint-webpack-plugin',
    version: '7.13.0',
    description:
      'Replace eslint-webpack-plugin with diagnostics-webpack-plugin in the webpack config. eslint-webpack-plugin depends on micromatch, which pulls in the braces dependency flagged by vulnerability scanners.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/018-replace-eslint-webpack-plugin.js'),
  },
  {
    name: '019-remove-glob-dependency',
    version: '7.17.0',
    description: 'Replace the glob package with the Node.js built-in fs.glob in bundler utils.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/019-remove-glob-dependency.js'),
  },
  {
    name: '020-rename-rspack-feature-flag',
    version: '7.18.0',
    description:
      'Rename the useExperimentalRspack feature flag to useRspack in .config/.cprc.json, and remove it from the plugin .cprc.json.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/020-rename-rspack-feature-flag.js'),
  },
  {
    name: '021-jest-transform-mjs',
    version: '8.0.0',
    description: 'Fix ESM import errors in Jest for .mjs files',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/021-jest-transform-mjs.js'),
  },
  {
    name: '022-rspack-jsx-runtime',
    version: '9.0.4',
    description: 'Fix JSX runtime mismatch in rspack dev builds.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/022-rspack-jsx-runtime.js'),
  },
  {
    name: '023-fix-rspack-typecheck',
    version: '10.0.0',
    description: 'Guard Rspack asset and regex access for strict TypeScript checks.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/023-fix-rspack-typecheck.js'),
  },
  {
    name: '024-grafana-repository-input',
    version: '10.0.0',
    description:
      'Allow the Grafana Docker image to come from registries other than Docker Hub. The Dockerfile hard-coded the `grafana/` prefix, so add a `GRAFANA_REPOSITORY` build arg that overrides it.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/024-grafana-repository-input.js'),
  },
  {
    name: '025-config-docs',
    version: '10.0.0',
    description: 'Replace the generated configuration README with links to official documentation.',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/025-config-docs.js'),
  },
  {
    name: '026-oss-grafana-image',
    version: '10.0.0',
    description:
      'The grafana-enterprise nightly image on Docker Hub is no longer updated, so e2e tests against nightly ran a stale build. Switch the local Docker environment and the e2e-version action to the Grafana OSS image.',
    supportsMonorepo: true,
    scriptPath: import.meta.resolve('./scripts/026-oss-grafana-image.js'),
  },
  {
    name: '027-inlinesvg-mock-regex',
    version: '10.1.0',
    description:
      'Fix slow regex in the react-inlinesvg Jest mock that could time out tests rendering large inline SVG strings.',
    supportsMonorepo: true,
    scriptPath: import.meta.resolve('./scripts/027-inlinesvg-mock-regex.js'),
  },
  {
    name: '028-tsconfig-config-dir',
    version: '0.0.0-unreleased', // x-release-please-version
    description:
      'Resolve .config/tsconfig.json paths from the extending tsconfig with ${configDir} and drop the typeRoots override so hoisted @types are found.',
    supportsMonorepo: true,
    scriptPath: import.meta.resolve('./scripts/028-tsconfig-config-dir.js'),
  },
  {
    name: '029-config-workspace-package',
    version: '0.0.0-unreleased', // x-release-please-version
    description:
      'Make .config the @grafana/create-plugin-configs workspace package: root config files import it by name instead of by relative path, so they keep working when .config moves (for example into a monorepo root).',
    supportsMonorepo: false,
    scriptPath: import.meta.resolve('./scripts/029-config-workspace-package.js'),
  },
  // Do not use LEGACY_UPDATE_CUTOFF_VERSION for new migrations. It is only used above to force migrations to run
  // for those written before the switch to updates as migrations.
  //
  // New migrations should never specify a version: copy the unreleased version line from ../AGENTS.md exactly.
  // Do not paste it into a comment in this file, as release-please rewrites every line that carries it.
] satisfies Migration[];
