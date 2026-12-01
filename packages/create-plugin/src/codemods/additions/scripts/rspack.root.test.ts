import fs from 'node:fs';
import path from 'node:path';
import { dirSync } from 'tmp';
import { vi } from 'vitest';

import { TEMPLATE_PATHS } from '../../../constants.js';
import { renderHandlebarsTemplate } from '../../../utils/utils.handlebars.js';
import { Context } from '../../context.js';
import migrateConfigWorkspacePackage from '../../migrations/scripts/029-config-workspace-package.js';
import addRspack from './rspack.js';

const tmpObj = dirSync({ unsafeCleanup: true });

const pluginJson = {
  id: 'myorg-root-panel',
  name: 'Root',
  type: 'panel',
  info: { author: { name: 'Myorg' } },
};

// The addition must read from the project root the context points at, not from the current working directory.
describe('rspack addition / explicit project root', () => {
  let projectRoot: string;

  beforeEach(() => {
    // Point cwd at an empty sandbox so a regression can't read from or write to this package.
    vi.spyOn(process, 'cwd').mockReturnValue(fs.mkdtempSync(path.join(tmpObj.name, 'cwd-')));
    projectRoot = fs.mkdtempSync(path.join(tmpObj.name, 'root-'));

    writeProjectFile('src/plugin.json', JSON.stringify(pluginJson));
    writeProjectFile('.config/.cprc.json', JSON.stringify({ version: '7.9.0', features: {} }));
    writeProjectFile('.config/webpack/webpack.config.ts', '');
    writeProjectFile('.config/bundler/externals.ts', '');
    writeProjectFile('.config/bundler/constants.ts', '');
    writeProjectFile('.config/bundler/copyFiles.ts', '');
    writeProjectFile('.config/bundler/utils.ts', '');
    writeProjectFile(
      'package.json',
      JSON.stringify({
        name: 'root-panel',
        packageManager: 'npm@11.0.0',
        scripts: {
          build: 'webpack -c ./.config/webpack/webpack.config.ts --env production',
          dev: 'webpack -w -c ./.config/webpack/webpack.config.ts --env development',
        },
        devDependencies: { webpack: '^5.94.0', 'webpack-cli': '^5.1.4' },
      })
    );
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(() => {
    tmpObj.removeCallback();
  });

  function writeProjectFile(relativePath: string, content: string): void {
    const filePath = path.join(projectRoot, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }

  test('renders the rspack config from the context root when the cwd is somewhere else', () => {
    const context = new Context(projectRoot);

    const result = addRspack(context);

    expect(result.doesFileExist('.config/rspack/rspack.config.ts')).toBe(true);
    expect(result.getFile('.config/rspack/rspack.config.ts')).toBeTruthy();
  });

  describe('with the root wrapper files scaffolded for the .config workspace package', () => {
    const readTemplate = (relativePath: string) =>
      fs.readFileSync(path.join(TEMPLATE_PATHS.common, relativePath), 'utf-8');

    beforeEach(() => {
      writeProjectFile('webpack.config.ts', readTemplate('webpack.config.ts'));
      writeProjectFile(
        '.config/package.json',
        renderHandlebarsTemplate(readTemplate('.config/_package.json'), { frontendBundler: 'webpack' })
      );
      writeProjectFile(
        'package.json',
        JSON.stringify({
          name: 'root-panel',
          packageManager: 'npm@11.0.0',
          scripts: {
            build: 'webpack -c ./webpack.config.ts --env production',
            dev: 'webpack -w -c ./webpack.config.ts --env development',
          },
          devDependencies: { webpack: '^5.94.0', 'webpack-cli': '^5.1.4', 'copy-webpack-plugin': '^12.0.0' },
        })
      );
    });

    test('swaps the webpack wrapper for the rspack wrapper instead of adding a stub that fails the build', () => {
      const result = addRspack(new Context(projectRoot));

      expect(result.getFile('rspack.config.ts')).toBe(readTemplate('rspack.config.ts'));
      expect(result.getFile('rspack.config.ts')).not.toContain('has not been ported');
      expect(result.listChanges()['webpack.config.ts']?.changeType).toBe('delete');
      expect(result.getMessage()?.body?.join('\n') ?? '').not.toContain('rspack.config.ts was added');
    });

    test('points the scripts at the rspack wrapper and drops the webpack-only packages', () => {
      const result = addRspack(new Context(projectRoot));
      const packageJson = JSON.parse(result.getFile('package.json') ?? '{}');

      expect(packageJson.scripts.build).toBe('rspack -c ./rspack.config.ts --env production');
      expect(packageJson.devDependencies).not.toHaveProperty('webpack-cli');
      expect(packageJson.devDependencies).not.toHaveProperty('copy-webpack-plugin');
      expect(result.getMessage()?.body?.join('\n') ?? '').not.toContain('still uses them');
    });

    test('exports the rspack config from the .config package instead of the webpack one', () => {
      const result = addRspack(new Context(projectRoot));
      const { exports } = JSON.parse(result.getFile('.config/package.json') ?? '{}');

      expect(exports['./rspack']).toBe('./rspack/rspack.config.ts');
      expect(exports).not.toHaveProperty('./webpack');
    });
  });

  test('moves a plugin migrated to the .config workspace package over to a working rspack setup', () => {
    const migrated = migrateConfigWorkspacePackage(new Context(projectRoot));
    const readTemplate = (relativePath: string) =>
      fs.readFileSync(path.join(TEMPLATE_PATHS.common, relativePath), 'utf-8');
    expect(migrated.getFile('webpack.config.ts')).toBe(readTemplate('webpack.config.ts'));

    const result = addRspack(migrated);
    const { scripts } = JSON.parse(result.getFile('package.json') ?? '{}');
    const { exports } = JSON.parse(result.getFile('.config/package.json') ?? '{}');

    expect(result.getFile('rspack.config.ts')).toBe(readTemplate('rspack.config.ts'));
    expect(result.getFile('webpack.config.ts')).toBeUndefined();
    expect(scripts.build).toBe('rspack -c ./rspack.config.ts --env production');
    expect(exports['./rspack']).toBe('./rspack/rspack.config.ts');
    expect(exports).not.toHaveProperty('./webpack');
  });
});
