import { applyEdits, findNodeAtLocation, modify, parseTree } from 'jsonc-parser';
import type { Context } from '../../context.js';
import { addDependenciesToPackageJson, readJsonFile } from '../../utils.js';
import { output } from '../../../utils/utils.console.js';

const TSCONFIG_PATH = '.config/tsconfig.json';

const FORMATTING_OPTIONS = {
  formattingOptions: { insertSpaces: true, tabSize: 2 },
};

const TYPESCRIPT_6_VERSION = '^6.0.3';
const DEFAULT_TYPES = ['jest', 'node'];

export default function migrate(context: Context): Context {
  const didUpdatePackageJson = updatePackageJson(context);
  updateTsConfig(context);

  if (didUpdatePackageJson) {
    output.warning({
      title: 'TypeScript was updated to v6',
      body: [
        'TypeScript 6 defaults `compilerOptions.types` to `[]`, so `"types": ["jest", "node"]` was added to `.config/tsconfig.json`.',
        'If your plugin relies on other global `@types/*` packages, add them to `compilerOptions.types` in your root `tsconfig.json` and run `typecheck`.',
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
  const existingTypeScript = packageJson.devDependencies?.typescript ?? packageJson.dependencies?.typescript;

  // Leave plugins without typescript or already using an npm: alias (e.g. @typescript/typescript6) untouched.
  if (!existingTypeScript || existingTypeScript.startsWith('npm:')) {
    return false;
  }

  const before = context.getFile('package.json');
  addDependenciesToPackageJson(context, {}, { typescript: TYPESCRIPT_6_VERSION });

  return context.getFile('package.json') !== before;
}

function updateTsConfig(context: Context): void {
  if (!context.doesFileExist(TSCONFIG_PATH)) {
    return;
  }

  const original = context.getFile(TSCONFIG_PATH) || '';
  const tree = parseTree(original);
  if (!tree) {
    return;
  }

  if (findNodeAtLocation(tree, ['compilerOptions', 'types'])) {
    return;
  }

  const updated = applyEdits(
    original,
    modify(original, ['compilerOptions', 'types'], DEFAULT_TYPES, FORMATTING_OPTIONS)
  );

  if (updated !== original) {
    context.updateFile(TSCONFIG_PATH, updated);
  }
}
