import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { globSync } from 'glob';
import { applyEdits, modify, parse, type JSONPath } from 'jsonc-parser';
import { coerce, lt, minVersion } from 'semver';
import type { Context } from '../../context.js';

const TSCONFIG_PATH = '.config/tsconfig.json';
const ROOT_TSCONFIG_PATH = 'tsconfig.json';
// the first TypeScript release that supports ${configDir}
const MIN_CONFIG_DIR_TS_VERSION = '5.5.0';

// Paths in .config/tsconfig.json used to be relative to .config itself, which ties the config to living
// inside the plugin. `${configDir}` resolves to the directory of the tsconfig that extends it instead.
const SCAFFOLDED_SRC = '../src';
const CONFIG_DIR_SRC = '${configDir}/src';
const SCAFFOLDED_PATHS = ['../src/*'];
const SCAFFOLDED_TYPE_ROOTS = ['../node_modules/@types'];

type TsConfig = {
  compilerOptions?: {
    rootDir?: unknown;
    paths?: Record<string, unknown>;
    typeRoots?: unknown;
  };
  include?: unknown;
};

function isEqualJson(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// the installed TypeScript wins, and the declared range is the fallback when dependencies are not installed
function getTypeScriptVersion(context: Context): string | undefined {
  try {
    const requireFromProject = createRequire(path.join(context.basePath, 'package.json'));
    const installed = JSON.parse(readFileSync(requireFromProject.resolve('typescript/package.json'), 'utf-8'));
    return coerce(installed.version)?.version;
  } catch {
    // not installed, so look at what package.json declares
  }

  if (!context.doesFileExist('package.json')) {
    return undefined;
  }

  const packageJson = parse(context.getFile('package.json') || '') ?? {};
  const declaredRange = packageJson.devDependencies?.typescript ?? packageJson.dependencies?.typescript;
  if (typeof declaredRange !== 'string') {
    return undefined;
  }

  try {
    return minVersion(declaredRange)?.version;
  } catch {
    return undefined;
  }
}

function resolveExtends(fromDir: string, config: { extends?: unknown }): string[] {
  const entries = Array.isArray(config.extends) ? config.extends : [config.extends];

  return entries
    .filter((entry): entry is string => typeof entry === 'string' && entry.startsWith('.'))
    .map((entry) => path.resolve(fromDir, entry.endsWith('.json') ? entry : `${entry}.json`));
}

// ${configDir} resolves against the tsconfig being compiled, so a tsconfig outside the plugin root that
// extends .config/tsconfig.json (directly or through the root tsconfig) now points at its own src directory.
function findTsConfigsInOtherDirectories(context: Context): string[] {
  const configPath = path.join(context.basePath, TSCONFIG_PATH);
  const rootTsConfigPath = path.join(context.basePath, ROOT_TSCONFIG_PATH);
  const readConfig = (filePath: string): { extends?: unknown } => {
    try {
      return parse(readFileSync(filePath, 'utf-8')) ?? {};
    } catch {
      return {};
    }
  };
  const rootExtendsConfig = resolveExtends(context.basePath, readConfig(rootTsConfigPath)).includes(configPath);

  const candidates = globSync('**/tsconfig*.json', {
    cwd: context.basePath,
    ignore: ['**/node_modules/**', '**/dist/**', '.git/**', '.config/**'],
  });

  return candidates
    .filter((candidate) => path.dirname(candidate) !== '.')
    .filter((candidate) => {
      const targets = resolveExtends(
        path.dirname(path.join(context.basePath, candidate)),
        readConfig(path.join(context.basePath, candidate))
      );
      return targets.includes(configPath) || (rootExtendsConfig && targets.includes(rootTsConfigPath));
    })
    .sort();
}

export default function migrate(context: Context) {
  if (!context.doesFileExist(TSCONFIG_PATH)) {
    return context;
  }

  const typeScriptVersion = getTypeScriptVersion(context);
  if (typeScriptVersion && lt(typeScriptVersion, MIN_CONFIG_DIR_TS_VERSION)) {
    context.setMessage({
      level: 'warning',
      title: 'The .config/tsconfig.json paths were not updated.',
      body: [
        `Your project uses TypeScript ${typeScriptVersion}, and the new paths need TypeScript ${MIN_CONFIG_DIR_TS_VERSION} or later.`,
        'Upgrade TypeScript and run the update again.',
      ],
    });
    return context;
  }

  const original = context.getFile(TSCONFIG_PATH) || '';
  const config: TsConfig = parse(original) ?? {};
  const compilerOptions = config.compilerOptions ?? {};
  const edits: Array<{ path: JSONPath; value: unknown }> = [];

  if (compilerOptions.rootDir === SCAFFOLDED_SRC) {
    edits.push({ path: ['compilerOptions', 'rootDir'], value: CONFIG_DIR_SRC });
  }

  if (isEqualJson(compilerOptions.paths?.['*'], SCAFFOLDED_PATHS)) {
    edits.push({ path: ['compilerOptions', 'paths', '*'], value: [`${CONFIG_DIR_SRC}/*`] });
  }

  // The default typeRoots walk up every enclosing node_modules/@types, which also finds hoisted types.
  if (isEqualJson(compilerOptions.typeRoots, SCAFFOLDED_TYPE_ROOTS)) {
    edits.push({ path: ['compilerOptions', 'typeRoots'], value: undefined });
  }

  if (Array.isArray(config.include) && config.include.includes(SCAFFOLDED_SRC)) {
    const include = config.include.map((entry) => (entry === SCAFFOLDED_SRC ? CONFIG_DIR_SRC : entry));
    edits.push({ path: ['include'], value: include });
  }

  if (edits.length === 0) {
    return context;
  }

  const formattingOptions = { formattingOptions: { insertSpaces: true, tabSize: 2 } };
  // Apply edits one at a time so each offset is computed against the content it changes.
  const updated = edits.reduce(
    (content, edit) => applyEdits(content, modify(content, edit.path, edit.value, formattingOptions)),
    original
  );

  context.updateFile(TSCONFIG_PATH, updated);

  const otherTsConfigs = findTsConfigsInOtherDirectories(context);
  if (otherTsConfigs.length > 0) {
    context.setMessage({
      level: 'warning',
      title: 'Some tsconfig files extend .config/tsconfig.json from another directory.',
      body: [
        'rootDir, paths and include in .config/tsconfig.json now resolve against the tsconfig that extends it, so these files point at their own src directory:',
        ...otherTsConfigs.map((tsConfigPath) => `- ${tsConfigPath}`),
        'Set rootDir, paths and include in each of them if they should keep using the plugin src directory.',
      ],
    });
  }

  return context;
}
