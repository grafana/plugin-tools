import { basename, dirname, join, posix } from 'node:path';
import { createRequire } from 'node:module';
import { Context } from './context.js';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { glob } from 'glob';
import { styleText } from 'node:util';
import { output } from '../utils/utils.console.js';
import { getPackageManagerSilentInstallCmd, getPackageManagerWithFallback } from '../utils/utils.packageManager.js';
import { execSync } from 'node:child_process';
import which from 'which';
import { clean, coerce, gt, gte } from 'semver';
import { debug } from '../utils/utils.cli.js';
import { renderHandlebarsTemplate } from '../utils/utils.handlebars.js';
import { buildTemplateData } from '../utils/utils.templates.js';
import { getConfig } from '../utils/utils.config.js';
import { getExportFileName } from '../utils/utils.files.js';
import type { TemplateData } from '../types.js';

export function printChanges(context: Context, key: string, description: string) {
  const changes = context.listChanges();
  const lines = [];

  for (const [filePath, { changeType }] of Object.entries(changes)) {
    if (changeType === 'add') {
      lines.push(`${styleText(['green'], 'ADD')} ${filePath}`);
    } else if (changeType === 'update') {
      lines.push(`${styleText(['yellow'], 'UPDATE')} ${filePath}`);
    } else if (changeType === 'delete') {
      lines.push(`${styleText(['red'], 'DELETE')} ${filePath}`);
    }
  }

  output.addHorizontalLine('gray');
  output.logSingleLine(`${key} (${description})`);

  if (lines.length === 0) {
    output.logSingleLine('No changes were made');
  } else {
    output.log({ title: 'Changes:', withPrefix: false, body: output.bulletList(lines) });
  }
}

export function flushChanges(context: Context) {
  const basePath = context.basePath;
  const changes = context.listChanges();

  for (const [filePath, { changeType, content }] of Object.entries(changes)) {
    const resolvedPath = join(basePath, filePath);
    if (changeType === 'add') {
      mkdirSync(dirname(resolvedPath), { recursive: true });
      writeFileSync(resolvedPath, content!);
    } else if (changeType === 'update') {
      writeFileSync(resolvedPath, content!);
    } else if (changeType === 'delete') {
      rmSync(resolvedPath);
    }
  }
}

/**
 * Formats the files in the context using the version of prettier found in the local node_modules.
 * If prettier isn't installed or the file is ignored or has no parser, it will not be formatted.
 *
 * @param context - The context to format.
 */
export async function formatFiles(context: Context) {
  let prettier;
  const require = createRequire(import.meta.url);
  try {
    // import.meta.resolve parent arg doesn't change base path for bare specifiers so need to use require.resolve
    // Fall back to cwd so a codemod run outside an installed project still formats its changes.
    const localPrettierPath = require.resolve('prettier', { paths: [context.basePath, process.cwd()] });
    prettier = await import(localPrettierPath);
  } catch (error) {
    // don't do anything if prettier is not installed
  }

  if (!prettier) {
    return;
  }

  if (prettier.default) {
    prettier = prettier.default;
  }

  const files = context.listChanges();
  for (const [filePath, { content, changeType }] of Object.entries(files)) {
    if (changeType !== 'delete' && content) {
      const absoluteFilePath = join(context.basePath, filePath);
      const prettierOptions = await prettier.resolveConfig(absoluteFilePath);
      // resolveConfig returns null when no prettier config exists above the file.
      const supported = await prettier.getFileInfo(absoluteFilePath, (prettierOptions ?? {}) as any);

      if (filePath.endsWith('.eslintrc')) {
        supported.inferredParser = 'json';
      }
      if (supported.ignored || !supported.inferredParser) {
        continue;
      }

      files[filePath] = {
        ...files[filePath],
        content: await prettier.format(content, {
          ...prettierOptions,
          parser: supported.inferredParser,
        }),
      };
    }
  }
}

// Cache the package.json contents to avoid re-installing dependencies if the package.json hasn't changed
// (This runs for each codemod used in an update)
let packageJsonInstallCache: string;

export function installNPMDependencies(context: Context) {
  // In a monorepo a plugin's package.json can change too; one install from the project root covers them all.
  const changedPackageJsonPaths = Object.entries(context.listChanges())
    .filter(([filePath, { changeType }]) => basename(filePath) === 'package.json' && changeType === 'update')
    .map(([filePath]) => filePath)
    .sort();

  if (changedPackageJsonPaths.length === 0) {
    return;
  }

  const packageJsonContents = changedPackageJsonPaths.map((filePath) => context.getFile(filePath) ?? '').join('\n');

  if (!packageJsonContents.trim()) {
    return;
  }

  if (packageJsonContents !== packageJsonInstallCache) {
    packageJsonInstallCache = packageJsonContents;
    output.logSingleLine('Installing NPM dependencies...');
    const packageManager = getPackageManagerWithFallback(context.basePath);
    const installCmd = getPackageManagerSilentInstallCmd(
      packageManager.packageManagerName,
      packageManager.packageManagerVersion
    );
    execSync(installCmd, { cwd: context.basePath, stdio: 'inherit' });
  }
}

// Cache the go.mod contents to avoid re-running `go mod tidy` if go.mod hasn't changed
// (This runs for each codemod used in an update)
let goModTidyCache: string;

/**
 * Runs `go mod tidy` when a codemod has updated go.mod, mirroring installNPMDependencies. Skipped
 * when there is no `go` binary on PATH, since a Go backend is optional for plugins that use this repo's
 * tooling from a machine without a Go toolchain.
 */
export function runGoModTidy(context: Context) {
  const hasGoModChanges = Object.entries(context.listChanges()).some(
    ([filePath, { changeType }]) => filePath === 'go.mod' && changeType === 'update'
  );

  if (!hasGoModChanges) {
    return;
  }

  const goModContents = context.getFile('go.mod');

  if (!goModContents) {
    return;
  }

  if (goModContents === goModTidyCache) {
    return;
  }

  if (!which.sync('go', { nothrow: true })) {
    additionsDebug('No `go` binary found on PATH. Skipping `go mod tidy`.');
    return;
  }

  goModTidyCache = goModContents;
  output.logSingleLine('Running `go mod tidy`...');
  execSync('go mod tidy', { cwd: context.basePath, stdio: 'inherit' });
}

export function readJsonFile<T extends object = any>(context: Context, path: string): T {
  if (!context.doesFileExist(path)) {
    throw new Error(`Cannot find ${path}`);
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(context.getFile(path) || '');
  } catch (e) {
    throw new Error(`Cannot parse ${path}: ${e}`);
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`${path} does not contain a JSON object.`);
  }
  return parsed as T;
}

export function addDependenciesToPackageJson(
  context: Context,
  dependencies: Record<string, string>,
  devDependencies: Record<string, string> = {},
  packageJsonPath = 'package.json'
) {
  const currentPackageJson = readJsonFile(context, packageJsonPath);
  const currentDeps = { ...(currentPackageJson.dependencies || {}) };
  const currentDevDeps = { ...(currentPackageJson.devDependencies || {}) };

  // Handle dependencies
  for (const [dep, newVersion] of Object.entries(dependencies)) {
    if (currentDeps[dep]) {
      if (isVersionGreater(newVersion, currentDeps[dep])) {
        currentDeps[dep] = newVersion;
      }
    } else if (currentDevDeps[dep]) {
      if (isVersionGreater(newVersion, currentDevDeps[dep])) {
        currentDevDeps[dep] = newVersion;
      }
    } else {
      // Not present, add to dependencies
      currentDeps[dep] = newVersion;
    }
  }

  // Handle devDependencies
  for (const [dep, newVersion] of Object.entries(devDependencies)) {
    if (currentDeps[dep]) {
      if (isVersionGreater(newVersion, currentDeps[dep])) {
        currentDeps[dep] = newVersion;
      }
    } else if (currentDevDeps[dep]) {
      if (isVersionGreater(newVersion, currentDevDeps[dep])) {
        currentDevDeps[dep] = newVersion;
      }
    } else {
      // Not present, add to devDependencies
      currentDevDeps[dep] = newVersion;
    }
  }

  // Only update if there are actual changes
  const hasChanges =
    JSON.stringify(currentDeps) !== JSON.stringify(currentPackageJson.dependencies || {}) ||
    JSON.stringify(currentDevDeps) !== JSON.stringify(currentPackageJson.devDependencies || {});

  if (!hasChanges) {
    return;
  }

  // Sort dependencies alphabetically for consistency
  const sortedDeps = sortObjectByKeys(currentDeps);
  const sortedDevDeps = sortObjectByKeys(currentDevDeps);

  const updatedPackageJson = {
    ...currentPackageJson,
    ...(Object.keys(sortedDeps).length > 0 && { dependencies: sortedDeps }),
    ...(Object.keys(sortedDevDeps).length > 0 && { devDependencies: sortedDevDeps }),
  };

  context.updateFile(packageJsonPath, JSON.stringify(updatedPackageJson, null, 2));
}

export function removeDependenciesFromPackageJson(
  context: Context,
  dependencies: string[],
  devDependencies: string[] = [],
  packageJsonPath = 'package.json'
) {
  const currentPackageJson = readJsonFile(context, packageJsonPath);

  let hasChanges = false;

  for (const dep of dependencies) {
    if (currentPackageJson.dependencies?.[dep]) {
      delete currentPackageJson.dependencies[dep];
      hasChanges = true;
    }
  }

  for (const dep of devDependencies) {
    if (currentPackageJson.devDependencies?.[dep]) {
      delete currentPackageJson.devDependencies[dep];
      hasChanges = true;
    }
  }

  if (!hasChanges) {
    return;
  }

  context.updateFile(packageJsonPath, JSON.stringify(currentPackageJson, null, 2));
}

// Handle special version strings like "latest", "next", etc.
const DIST_TAGS = {
  '*': 2,
  next: 1,
  latest: 0,
};

/**
 * Compares two version strings to determine if the incoming version is greater
 *
 * @param incomingVersion - The incoming version to compare.
 * @param existingVersion - The existing version to compare.
 * @param orEqualTo - Whether to check for greater than or equal to (>=) instead of just greater than (>).
 *
 */
export function isVersionGreater(incomingVersion: string, existingVersion: string, orEqualTo = false) {
  const incomingIsDistTag = incomingVersion in DIST_TAGS;
  const existingIsDistTag = existingVersion in DIST_TAGS;

  if (incomingIsDistTag && existingIsDistTag) {
    return DIST_TAGS[incomingVersion as keyof typeof DIST_TAGS] > DIST_TAGS[existingVersion as keyof typeof DIST_TAGS];
  }

  // We can't determine the exact version the dist tag pointed to so we force an update so the migration changes and expected
  // dependency versions are aligned. This should mean the codebase is more likely to continue working post-migration, even if
  // it potentially downgrades from a newer version to the specific version the migration expects.
  if (incomingIsDistTag || existingIsDistTag) {
    return true;
  }

  // Both are semver versions, use standard semver comparison
  const incomingSemver = cleanSemver(incomingVersion);
  const existingSemver = cleanSemver(existingVersion);

  // If either version can't be parsed as semver, default to treating the incoming version as greater.
  if (!incomingSemver || !existingSemver) {
    return true;
  }

  if (orEqualTo) {
    return gte(incomingSemver, existingSemver);
  }

  return gt(incomingSemver, existingSemver);
}

/**
 * Cleans and coerces a semver version string
 */
function cleanSemver(version: string) {
  return clean(version) ?? coerce(version);
}

/**
 * Sorts object keys alphabetically for consistent package.json formatting
 */
function sortObjectByKeys<T extends Record<string, any>>(obj: T): T {
  return Object.keys(obj)
    .sort()
    .reduce((acc, key) => ({ ...acc, [key]: obj[key] }), {} as T);
}

export const migrationsDebug = debug.extend('migrations');
export const additionsDebug = debug.extend('additions');
// for helpers that migrations and additions share
export const codemodsDebug = debug.extend('codemods');

/**
 * Whether a root bundler config (webpack.config.ts or rspack.config.ts) is the wrapper create-plugin scaffolds,
 * which only re-exports the shared config, so there is nothing of the plugin author's in it.
 */
export function isScaffoldedBundlerWrapper(content: string, bundler: 'webpack' | 'rspack'): boolean {
  const codeLines = content
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '' && !line.startsWith('//'));

  return (
    codeLines.length === 1 &&
    codeLines[0].replace(/["']/g, "'").replace(/;$/, '') ===
      `export { default } from '@grafana/create-plugin-configs/${bundler}'`
  );
}

export function renderTemplate(templatePath: string, includeWarning = false, data: Record<string, unknown>): string {
  let rendered = renderHandlebarsTemplate(readFileSync(templatePath, 'utf-8'), data);
  const regex = /DO NOT EDIT THIS FILE DIRECTLY\./g;
  if (includeWarning && !regex.test(rendered)) {
    rendered = `${warningComment}\n\n${rendered}`;
  }
  return rendered;
}

/**
 * The same data `getTemplateData` gives scaffold templates, with plugin.json read from the context, so it
 * includes changes the codemod has made but not yet written.
 */
export function getTemplateDataFromContext(context: Context): TemplateData {
  return buildTemplateData({
    pluginJson: readJsonFile(context, 'src/plugin.json'),
    packageManager: getPackageManagerWithFallback(context.basePath),
    features: getConfig(context.basePath).features,
  });
}

/**
 * Renders every file under `folderPath` into `targetPath`, the way `generate` scaffolds a template folder:
 * `.hbs` is stripped and config file names are mapped. Files that already exist are left alone, and so are
 * files `include` rejects, given each file's output path relative to `targetPath` with `/` separators.
 * Returns the paths it added.
 */
export function addTemplateFolder(
  context: Context,
  {
    folderPath,
    targetPath,
    data,
    include = () => true,
  }: {
    folderPath: string;
    targetPath: string;
    data: Record<string, unknown>;
    include?: (relativeFile: string) => boolean;
  }
): string[] {
  if (!existsSync(folderPath)) {
    throw new Error(
      `Cannot find templates at ${folderPath}. This is a bug in @grafana/create-plugin - please report it.`
    );
  }

  const added: string[] = [];
  // relative to `cwd`, so glob characters in the install path (such as Windows backslashes) can't break the pattern
  for (const relativeFile of glob.sync('**', { cwd: folderPath, dot: true, nodir: true, posix: true })) {
    const file = join(folderPath, relativeFile);
    const outputFile = posix.join(posix.dirname(relativeFile), getExportFileName(file));
    if (!include(outputFile)) {
      continue;
    }
    const filePath = join(targetPath, outputFile);
    if (context.doesFileExist(filePath)) {
      codemodsDebug(`${filePath} already exists, skipping`);
      continue;
    }
    context.addFile(filePath, renderHandlebarsTemplate(readFileSync(file, 'utf-8'), data));
    added.push(filePath);
  }
  return added;
}

const warningComment = `/*
 * ⚠️⚠️⚠️ THIS FILE WAS SCAFFOLDED BY \`@grafana/create-plugin\`. DO NOT EDIT THIS FILE DIRECTLY. ⚠️⚠️⚠️
 *
 */`;
