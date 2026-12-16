import { join } from 'path';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { execSync } from 'child_process';
import { randomUUID } from 'crypto';
import { lt, gte, minVersion, validRange } from 'semver';
import { getExportInfo } from './tscUtils';
import { PackageExportInfo } from './types';

const packages = ['@grafana/data', '@grafana/ui', '@grafana/runtime'];
const DOWNLOAD_COMPLETE_MARKER = '.download-complete';

export function getUIVersionFromRuntimeDependencies(dependencies: unknown): string | undefined {
  if (typeof dependencies !== 'object' || dependencies === null) {
    return undefined;
  }

  const range = (dependencies as Record<string, unknown>)['@grafana/ui'];
  if (typeof range !== 'string' || !validRange(range)) {
    return undefined;
  }

  return minVersion(range)?.version;
}

function getUIVersion(grafanaVersion: string, cwd: string): string {
  try {
    // Runs from the same directory as the install, so both commands use the same npm registry.
    const output = execSync(`npm view @grafana/runtime@${grafanaVersion} dependencies --json`, {
      cwd,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    return getUIVersionFromRuntimeDependencies(JSON.parse(output)) ?? grafanaVersion;
  } catch {
    return grafanaVersion;
  }
}

// This function needs to be async to block eslint until the types files for the Grafana packages are downloaded.
// Before Grafana 9.2 bundles didn't have a dist directory and types files were scattered across the package. For
// this reason we need to install the packages to get all the types files. Starting from Grafana 9.2, types files
// are bundled in the dist directory as a single file so we can download only the index.d.ts file to speed up the process.

export function downloadPackages(tempDir: string, version: string) {
  console.log(`Please wait... downloading Grafana types information for version ${version}.`);
  mkdirSync(tempDir, { recursive: true });

  if (lt(version, '9.2.0') || gte(version, '12.1.0')) {
    const uiVersion = gte(version, '12.1.0') ? getUIVersion(version, tempDir) : version;
    const packageSpecs = packages.map((pkgName) => `${pkgName}@${pkgName === '@grafana/ui' ? uiVersion : version}`);

    execSync(
      `npm install ${packageSpecs.join(
        ' '
      )} --legacy-peer-deps --ignore-scripts --no-save --omit=optional --omit=dev --omit=peer --loglevel=error`,
      {
        cwd: tempDir,
      }
    );
  } else {
    packages.forEach((pkgName) => {
      let typesFileUrl = getPackageDownloadUrl(pkgName, version);
      let downloadPath = join(tempDir, 'node_modules', pkgName);
      mkdirSync(downloadPath, { recursive: true });

      try {
        execSync(
          `node -e "const https = require('https'); https.get('${typesFileUrl}', (res) => {
            let data = '';
            res.on('data', chunk => data += chunk);
            res.on('end', () => {
              if (res.statusCode === 200) {
                require('fs').writeFileSync('${join(downloadPath, `index.d.ts`)}', data);
                process.exit(0);
              }
              console.error('Failed to download ${pkgName}: HTTP status ' + res.statusCode);
              process.exit(1);
            });
          }).on('error', (e) => {
            console.error('Failed to download ${pkgName}: ' + e.message);
            process.exit(1);
          })"`
        );
      } catch (error) {
        if (error instanceof Error) {
          throw new Error(`Failed to download types for ${pkgName}@${version}: ${error.message}`);
        }
      }
    });
  }
}

function getPackageDownloadUrl(pkgName: string, version: string) {
  if (gte(version, '11.6.0')) {
    return `https://cdn.jsdelivr.net/npm/${pkgName}@${version}/dist/cjs/index.d.cts`;
  }

  return `https://cdn.jsdelivr.net/npm/${pkgName}@${version}/dist/index.d.ts`;
}

function getPackageExportPaths(tempDir: string, minGrafanaVersion: string): Record<string, string> {
  if (gte(minGrafanaVersion, '12.1.0')) {
    try {
      return packages.reduce<Record<string, string>>((acc, pkg) => {
        const packagePath = join(tempDir, 'node_modules', pkg);
        const packageJson = JSON.parse(readFileSync(join(packagePath, 'package.json'), 'utf8'));
        const typesPath = packageJson.types;
        if (typeof typesPath !== 'string' || !typesPath) {
          throw new Error(`Missing or invalid "types" field in ${pkg}'s package.json`);
        }
        return {
          ...acc,
          [pkg]: join(packagePath, typesPath),
        };
      }, {});
    } catch (error) {
      throw new Error(`Failed to get package export paths: ${error}`);
    }
  }
  return packages.reduce(
    (acc, pkg) => ({
      ...acc,
      [pkg]: join(tempDir, 'node_modules', pkg, 'index.d.ts'),
    }),
    {}
  );
}

function getInstalledVersion(tempDir: string, pkg: string, fallbackVersion: string): string {
  try {
    const packageJson = JSON.parse(readFileSync(join(tempDir, 'node_modules', pkg, 'package.json'), 'utf8'));
    return typeof packageJson.version === 'string' ? packageJson.version : fallbackVersion;
  } catch {
    return fallbackVersion;
  }
}

function moveDownloadIntoPlace(downloadDir: string, tempDir: string) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      renameSync(downloadDir, tempDir);
      return;
    } catch {
      // Never remove a completed directory: another process may be reading it. Only one without the marker is replaced.
      if (existsSync(join(tempDir, DOWNLOAD_COMPLETE_MARKER))) {
        rmSync(downloadDir, { recursive: true, force: true });
        return;
      }
      try {
        const staleDir = `${tempDir}-stale-${randomUUID()}`;
        renameSync(tempDir, staleDir);
        rmSync(staleDir, { recursive: true, force: true });
      } catch {
        // Another process moved the stale directory first.
      }
    }
  }

  rmSync(downloadDir, { recursive: true, force: true });
  throw new Error(`Failed to move the downloaded Grafana packages to ${tempDir}`);
}

export function getPackageExports(
  minGrafanaVersion: string,
  cacheRoot: string = tmpdir()
): Record<string, PackageExportInfo> {
  const tempDir = join(cacheRoot, `gf-eslint-plugin-compatible-${minGrafanaVersion}`);

  // The marker separates a finished download from a directory left by a failed or interrupted one, or by an earlier
  // version of this rule that installed the wrong package versions.
  if (!existsSync(join(tempDir, DOWNLOAD_COMPLETE_MARKER))) {
    // Download into a private directory and move it into place, so other processes never see a partial download.
    const downloadDir = mkdtempSync(`${tempDir}-download-`);
    try {
      downloadPackages(downloadDir, minGrafanaVersion);
      writeFileSync(join(downloadDir, DOWNLOAD_COMPLETE_MARKER), '');
    } catch (error) {
      rmSync(downloadDir, { recursive: true, force: true });
      // Another process finished the same download first.
      if (!existsSync(join(tempDir, DOWNLOAD_COMPLETE_MARKER))) {
        throw error;
      }
    }
    if (existsSync(downloadDir)) {
      moveDownloadIntoPlace(downloadDir, tempDir);
    }
  }

  const packagePaths = getPackageExportPaths(tempDir, minGrafanaVersion);

  return Object.entries(packagePaths).reduce(
    (acc, [pkg, path]) => ({
      ...acc,
      [pkg]: { ...getExportInfo(path), version: getInstalledVersion(tempDir, pkg, minGrafanaVersion) },
    }),
    {}
  );
}
