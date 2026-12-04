import fs from 'node:fs';
import path from 'node:path';
import { dirSync } from 'tmp';
import { vi } from 'vitest';

import { Context } from '../../context.js';
import externalizeJSXRuntime from './externalize-jsx-runtime.js';

const tmpObj = dirSync({ unsafeCleanup: true });

const pluginJson = {
  id: 'myorg-root-panel',
  name: 'Root',
  type: 'panel',
  info: { author: { name: 'Myorg' } },
  dependencies: { grafanaDependency: '>=12.2.5' },
};

// The addition must read from the project root the context points at, not from the current working directory.
describe('externalize-jsx-runtime addition / explicit project root', () => {
  let projectRoot: string;

  beforeEach(() => {
    // Point cwd at an empty sandbox so a regression can't read from or write to this package.
    vi.spyOn(process, 'cwd').mockReturnValue(fs.mkdtempSync(path.join(tmpObj.name, 'cwd-')));
    projectRoot = fs.mkdtempSync(path.join(tmpObj.name, 'root-'));

    writeProjectFile('src/plugin.json', JSON.stringify(pluginJson));
    writeProjectFile('.config/.cprc.json', JSON.stringify({ version: '7.9.0', features: {} }));
    writeProjectFile('package.json', JSON.stringify({ name: 'root-panel', packageManager: 'npm@11.0.0' }));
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

  test('renders the externals file from the context root when the cwd is somewhere else', () => {
    const context = new Context(projectRoot);

    const result = externalizeJSXRuntime(context);

    expect(result.doesFileExist('.config/bundler/externals.ts')).toBe(true);
    expect(result.getFile('.config/bundler/externals.ts')).toContain('react/jsx-runtime');
  });
});
