import { applyEdits, findNodeAtLocation, modify, parseTree } from 'jsonc-parser';
import type { Context } from '../../context.js';
import { addDependenciesToPackageJson, readJsonFile } from '../../utils.js';
import { output } from '../../../utils/utils.console.js';

const TSCONFIG_PATH = '.config/tsconfig.json';

const FORMATTING_OPTIONS = {
  formattingOptions: { insertSpaces: true, tabSize: 2 },
};

const TYPESCRIPT_6_VERSION = '^6.0.3';
// TypeScript 6 errors on deprecated options removed in @grafana/tsconfig@2.1.0 (downlevelIteration, moduleResolution: "node")
// and requires @typescript-eslint/* >= 8.58.0 for TS 6 peer-dependency support.
const TS_6_COMPATIBLE_DEPENDENCIES: Record<string, string> = {
  '@grafana/tsconfig': '^2.2.0',
  '@typescript-eslint/eslint-plugin': '^8.58.0',
  '@typescript-eslint/parser': '^8.58.0',
};
const DEFAULT_TYPES = ['jest', 'node'];

export default function migrate(context: Context): Context {
  const didUpdateTypeScript = updatePackageJson(context);
  const didUpdateTsConfig = updateTsConfig(context);

  if (didUpdateTypeScript || didUpdateTsConfig) {
    output.warning({
      title: didUpdateTypeScript ? 'TypeScript was updated to v6' : `Updated ${TSCONFIG_PATH} for TypeScript 6`,
      body: didUpdateTsConfig
        ? [
            `TypeScript 6 defaults \`compilerOptions.types\` to \`[]\`, so \`"types": ["jest", "node"]\` was added to \`${TSCONFIG_PATH}\`.`,
            'If your plugin relies on other global `@types/*` packages, add them to `compilerOptions.types` in your root `tsconfig.json` and run `typecheck`.',
          ]
        : [
            'TypeScript 6 defaults `compilerOptions.types` to `[]`.',
            'If your plugin relies on global `@types/*` packages, make sure they are listed in `compilerOptions.types` in your `tsconfig.json` and run `typecheck`.',
          ],
    });
  }

  return context;
}

function updatePackageJson(context: Context): boolean {
  if (!context.doesFileExist('package.json')) {
    return false;
  }

  const packageJson = readJsonFile<{
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  }>(context, 'package.json');
  const installed = { ...packageJson.dependencies, ...packageJson.devDependencies };
  const existingTypeScript = installed.typescript;

  // Leave plugins without typescript or already using an npm: alias (e.g. @typescript/typescript6) untouched.
  if (!existingTypeScript || existingTypeScript.startsWith('npm:')) {
    return false;
  }

  const devDependencies: Record<string, string> = {
    typescript: TYPESCRIPT_6_VERSION,
  };

  for (const [name, version] of Object.entries(TS_6_COMPATIBLE_DEPENDENCIES)) {
    if (installed[name] && !installed[name].startsWith('npm:')) {
      devDependencies[name] = version;
    }
  }

  addDependenciesToPackageJson(context, {}, devDependencies);

  const updatedPackageJson = readJsonFile<{
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  }>(context, 'package.json');
  const updatedTypeScript =
    updatedPackageJson.devDependencies?.typescript ?? updatedPackageJson.dependencies?.typescript;

  return updatedTypeScript !== existingTypeScript;
}

function updateTsConfig(context: Context): boolean {
  if (!context.doesFileExist(TSCONFIG_PATH)) {
    return false;
  }

  const original = context.getFile(TSCONFIG_PATH) || '';
  const tree = parseTree(original);
  if (!tree) {
    return false;
  }

  if (findNodeAtLocation(tree, ['compilerOptions', 'types'])) {
    return false;
  }

  const updated = applyEdits(
    original,
    modify(original, ['compilerOptions', 'types'], DEFAULT_TYPES, FORMATTING_OPTIONS)
  );

  if (updated !== original) {
    context.updateFile(TSCONFIG_PATH, updated);
    return true;
  }

  return false;
}
