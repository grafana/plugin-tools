import fs from 'node:fs';
import path from 'node:path';
import { dirSync } from 'tmp';
import { vi } from 'vitest';

import { TEMPLATE_PATHS } from '../../constants.js';
import { ProjectLayout } from '../../utils/utils.project.js';
import { Context } from '../context.js';
import migrateOssGrafanaImage from './scripts/026-oss-grafana-image.js';
import migrateInlineSvgMock from './scripts/027-inlinesvg-mock-regex.js';
import migrateTsconfigConfigDir from './scripts/028-tsconfig-config-dir.js';
import migrateConfigWorkspacePackage from './scripts/029-config-workspace-package.js';

const tmpObj = dirSync({ unsafeCleanup: true });

const oldInlineSvgMock = fs
  .readFileSync(path.join(TEMPLATE_PATHS.common, '.config/jest/mocks/react-inlinesvg.tsx'), 'utf-8')
  .replace(
    'const SVG_FILE_NAME_REGEX = /.\\/([^/]+)\\.svg$/;',
    () => 'const SVG_FILE_NAME_REGEX = /(.+)\\/(.+)\\.svg$/;'
  )
  .replace(
    'const testId = src.match(SVG_FILE_NAME_REGEX)?.[1] ?? src;',
    () => "const testId = src.replace(SVG_FILE_NAME_REGEX, '$2');"
  );

// The migrations run once for the whole monorepo, so they must change the shared root files and leave every plugin alone.
describe('migrations against a monorepo with two plugins', () => {
  let root: string;
  let project: ProjectLayout;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(tmpObj.name, 'monorepo-'));
    project = { root, kind: 'monorepo', plugins: [{ dir: 'plugins/a' }, { dir: 'plugins/b' }] };
    vi.spyOn(process, 'cwd').mockReturnValue(fs.mkdtempSync(path.join(tmpObj.name, 'cwd-')));

    write('package.json', JSON.stringify({ name: 'monorepo', private: true, workspaces: ['.config', 'plugins/*'] }));
    write('.config/.cprc.json', JSON.stringify({ version: '9.0.0', features: {} }));
    write('.config/package.json', JSON.stringify({ name: '@grafana/create-plugin-configs', version: '1.0.0' }));
    write('.config/Dockerfile', 'ARG grafana_version=latest\nARG grafana_image=grafana-enterprise\n');
    write(
      '.config/docker-compose-base.yaml',
      'services:\n  grafana:\n    build:\n      args:\n        grafana_image: ${GRAFANA_IMAGE:-grafana-enterprise}\n'
    );
    write('.config/jest/mocks/react-inlinesvg.tsx', oldInlineSvgMock);
    write(
      '.config/tsconfig.json',
      '{\n  "compilerOptions": {\n    "rootDir": "../src",\n    "paths": { "*": ["../src/*"] },\n    "typeRoots": ["../node_modules/@types"]\n  },\n  "include": ["../src", "./types"],\n  "extends": "@grafana/tsconfig"\n}\n'
    );
    for (const dir of ['plugins/a', 'plugins/b']) {
      write(`${dir}/src/plugin.json`, JSON.stringify({ id: `myorg-${path.basename(dir)}-panel`, type: 'panel' }));
      write(`${dir}/package.json`, JSON.stringify({ name: path.basename(dir) }));
      write(`${dir}/tsconfig.json`, JSON.stringify({ extends: '../../.config/tsconfig.json' }));
    }
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(() => {
    tmpObj.removeCallback();
  });

  function write(relativePath: string, content: string) {
    const filePath = path.join(root, relativePath);
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, content);
  }

  function changedPaths(context: Context) {
    return Object.keys(context.listChanges()).sort();
  }

  test('026 switches the shared Grafana image files and nothing in a plugin', () => {
    const changed = changedPaths(migrateOssGrafanaImage(new Context(root, project)));

    expect(changed).toEqual(['.config/Dockerfile', '.config/docker-compose-base.yaml']);
  });

  test('027 fixes the shared inline SVG mock and nothing in a plugin', () => {
    const changed = changedPaths(migrateInlineSvgMock(new Context(root, project)));

    expect(changed).toEqual(['.config/jest/mocks/react-inlinesvg.tsx']);
  });

  test('028 rewrites only the shared tsconfig, which every plugin extends', () => {
    const changed = changedPaths(migrateTsconfigConfigDir(new Context(root, project)));

    expect(changed).toEqual(['.config/tsconfig.json']);
  });

  test('029 leaves a monorepo root alone, even when the shared .config is not yet the config package', () => {
    fs.unlinkSync(path.join(root, '.config/package.json'));
    write('package.json', JSON.stringify({ name: 'monorepo', private: true, workspaces: ['plugins/*'] }));

    const result = migrateConfigWorkspacePackage(new Context(root, project));

    expect(changedPaths(result)).toEqual([]);
    // A monorepo root always declares workspaces, so this must not be reported as a plugin that opted out.
    expect(result.getMessage()).toBeUndefined();
  });
});
