import { coerce, lt } from 'semver';

import { basename, join } from 'node:path';
import { existsSync } from 'node:fs';
import { findUpSync } from '@libs/find-up';
import { getPackageJson } from './utils.packagejson.js';
import { spawnSync } from 'node:child_process';

const NPM_LOCKFILE = 'package-lock.json';
const PNPM_LOCKFILE = 'pnpm-lock.yaml';
const YARN_LOCKFILE = 'yarn.lock';
const SUPPORTED_PACKAGE_MANAGERS = ['npm', 'yarn', 'pnpm'];
const DEFAULT_PACKAGE_MANAGER = { packageManagerName: 'npm', packageManagerVersion: '10.9.0' };

export type PackageManager = {
  packageManagerName: string;
  packageManagerVersion: string;
};

export async function configureYarn(cwd: string) {
  try {
    spawnSync('yarn', ['set', 'version', 'stable'], {
      shell: true,
      cwd,
    });
    spawnSync('yarn', ['config', 'set', 'nodeLinker', 'node-modules'], {
      shell: true,
      cwd,
    });
    spawnSync('yarn', ['config', 'set', 'enableScripts', 'false'], {
      shell: true,
      cwd,
    });
    // TODO: Remove this once grafana/react-data-grid is published to NPM.
    spawnSync('yarn', ['config', 'set', 'approvedGitRepositories', '--json', `'["https://github.com/grafana/*"]'`], {
      shell: true,
      cwd,
    });
    return 'Configured Yarn Berry to use node_modules, disabled script execution, and set approved Git repositories.';
  } catch (error) {
    throw new Error(
      'There was an error configuring Yarn. Please run `yarn set version stable && yarn config set nodeLinker node-modules && yarn config set enableScripts false` in your plugin directory.'
    );
  }
}

export function getPackageManagerFromUserAgent(): PackageManager {
  const agent = process.env.npm_config_user_agent;

  if (!agent) {
    return DEFAULT_PACKAGE_MANAGER;
  }

  const [name, versionWithText] = agent.split('/');
  const [version] = versionWithText.split(' ');

  if (SUPPORTED_PACKAGE_MANAGERS.includes(name)) {
    return { packageManagerName: name, packageManagerVersion: version.trimEnd() };
  }

  return DEFAULT_PACKAGE_MANAGER;
}

export function getPackageManagerWithFallback(cwd = process.cwd()) {
  const packageManagerFromPackageJson = getPackageManagerFromPackageJson(cwd);
  if (packageManagerFromPackageJson) {
    return packageManagerFromPackageJson;
  }

  const packageManagerFromLockFile = getPackageManagerFromLockFile(cwd);
  if (packageManagerFromLockFile) {
    return packageManagerFromLockFile;
  }

  return DEFAULT_PACKAGE_MANAGER;
}

/**
 * Yarn 1 predates the commands Yarn Berry uses. A version that cannot be parsed, for example when yarn is not on
 * the PATH, counts as Berry because Yarn 1 is no longer supported for new plugins.
 */
export function isYarnClassic(packageManagerVersion: string): boolean {
  const version = coerce(packageManagerVersion);
  return version !== null && lt(version, '2.0.0');
}

export function getPackageManagerInstallCmd(packageManagerName: string, packageManagerVersion: string) {
  switch (packageManagerName) {
    case 'yarn':
      if (isYarnClassic(packageManagerVersion)) {
        return 'yarn install --immutable --prefer-offline';
      }
      // Yarn Berry does not support prefer-offline
      return 'yarn install --immutable';

    case 'pnpm':
      return 'pnpm install --frozen-lockfile --prefer-offline';

    default:
      return 'npm ci';
  }
}

export function getPackageManagerExecCmd(packageManagerName: string, packageManagerVersion: string) {
  switch (packageManagerName) {
    case 'yarn':
      if (!isYarnClassic(packageManagerVersion)) {
        return 'yarn dlx @grafana/create-plugin';
      }
      // Yarn 1 doesn't have an exec command so we use npx as a fallback
      return 'npx -y @grafana/create-plugin';

    case 'pnpm':
      return 'pnpm dlx @grafana/create-plugin';

    default:
      return 'npx -y @grafana/create-plugin';
  }
}

export function getPackageManagerSilentInstallCmd(packageManagerName: string, packageManagerVersion: string) {
  switch (packageManagerName) {
    case 'yarn':
      if (isYarnClassic(packageManagerVersion)) {
        return 'yarn install --silent --ignore-scripts --ignore-engines';
      }
      // Yarn Berry: --mode update-lockfile allows lockfile updates in CI
      return 'yarn install --mode update-lockfile --silent';

    case 'pnpm':
      return 'pnpm install --no-frozen-lockfile --silent --ignore-scripts';

    default:
      return 'npm install --silent --ignore-scripts';
  }
}

function getPackageManagerFromLockFile(cwd: string): PackageManager | undefined {
  const closestLockfilePath = findUpSync([YARN_LOCKFILE, PNPM_LOCKFILE, NPM_LOCKFILE], { cwd });
  if (!Boolean(closestLockfilePath)) {
    return undefined;
  }

  const closestLockfile = closestLockfilePath && basename(closestLockfilePath);

  try {
    if (closestLockfile === NPM_LOCKFILE) {
      const npmVersionCommand = spawnSync('npm', ['--version'], {
        shell: true,
      });
      const packageManagerVersion = npmVersionCommand.stdout.toString().trimEnd();
      return { packageManagerName: 'npm', packageManagerVersion };
    }

    if (closestLockfile === PNPM_LOCKFILE) {
      const pnpmVersionCommand = spawnSync('pnpm', ['--version'], {
        shell: true,
      });
      const packageManagerVersion = pnpmVersionCommand.stdout.toString().trimEnd();
      return { packageManagerName: 'pnpm', packageManagerVersion };
    }

    if (closestLockfile === YARN_LOCKFILE) {
      const yarnVersionCommand = spawnSync('yarn', ['--version'], {
        shell: true,
      });
      const packageManagerVersion = yarnVersionCommand.stdout.toString().trimEnd();
      return { packageManagerName: 'yarn', packageManagerVersion };
    }

    return undefined;
  } catch (error) {
    console.error('Failed to find package manager from lock file. Have you installed dependencies?');
    if (error instanceof Error) {
      throw error;
    }
    return undefined;
  }
}

function getPackageManagerFromPackageJson(cwd: string): PackageManager | undefined {
  if (!existsSync(join(cwd, 'package.json'))) {
    return undefined;
  }

  const packageJson = getPackageJson(cwd);
  // without a version there's nothing to pick the install command by, so the lockfile decides
  const [packageManagerName, packageManagerVersion] = packageJson?.packageManager?.split('@') ?? [];
  if (packageManagerName && packageManagerVersion) {
    return { packageManagerName, packageManagerVersion };
  }

  return undefined;
}
