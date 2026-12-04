import fs from 'node:fs';
import path from 'node:path';
import { dirSync } from 'tmp';
import { vi } from 'vitest';

import { getTemplateData } from '../utils.templates.js';

const tmpObj = dirSync({ unsafeCleanup: true });

describe('getTemplateData / reading the plugin of an existing project', () => {
  let root: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpObj.name, 'root-'));
    vi.spyOn(process, 'cwd').mockReturnValue(fs.mkdtempSync(path.join(tmpObj.name, 'cwd-')));
    writeFile('.config/.cprc.json', JSON.stringify({ version: '9.0.0', features: {} }));
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(() => {
    tmpObj.removeCallback();
  });

  function writeFile(relativePath: string, content: string) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }

  test('reads the plugin.json of a single plugin', () => {
    writeFile('package.json', JSON.stringify({ name: 'plugin', packageManager: 'npm@11.0.0' }));
    writeFile('src/plugin.json', JSON.stringify({ id: 'myorg-one-panel', name: 'One', type: 'panel' }));

    expect(getTemplateData(undefined, root).pluginId).toBe('myorg-one-panel');
  });

  test('fails on a plugin.json that cannot be parsed instead of scaffolding from empty data', () => {
    writeFile('package.json', JSON.stringify({ name: 'plugin', packageManager: 'npm@11.0.0' }));
    writeFile('src/plugin.json', '{ not json');

    expect(() => getTemplateData(undefined, root)).toThrow(/Cannot parse the "plugin.json"/);
  });

  test('fails on a plugin that has no plugin.json', () => {
    writeFile('package.json', JSON.stringify({ name: 'plugin', packageManager: 'npm@11.0.0' }));

    expect(() => getTemplateData(undefined, root)).toThrow(/no "plugin.json" file/);
  });

  test('allows the missing plugin.json of a monorepo root, which has none of its own', () => {
    writeFile(
      'package.json',
      JSON.stringify({ name: 'monorepo', packageManager: 'npm@11.0.0', workspaces: ['.config', 'plugins/*'] })
    );
    writeFile('plugins/a/src/plugin.json', JSON.stringify({ id: 'myorg-a-panel', type: 'panel' }));

    expect(() => getTemplateData(undefined, root)).not.toThrow();
  });

  test('still fails on a monorepo root whose own plugin.json cannot be parsed', () => {
    writeFile(
      'package.json',
      JSON.stringify({ name: 'monorepo', packageManager: 'npm@11.0.0', workspaces: ['.config', 'plugins/*'] })
    );
    writeFile('plugins/a/src/plugin.json', JSON.stringify({ id: 'myorg-a-panel', type: 'panel' }));
    writeFile('src/plugin.json', '{ not json');

    expect(() => getTemplateData(undefined, root)).toThrow(/Cannot parse/);
  });
});
