import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { dirSync } from 'tmp';
import { parse as parseYaml } from 'yaml';

import {
  addGomodToDependabot,
  createComposeFile,
  createPluginPackageJson,
  createRootPackageJson,
  ESLINT_PLUGIN_PLUGINS_VERSION,
  getMonorepoTemplateData,
  mergeProvisioning,
  planMonorepoGeneration,
  planMonorepoRoot,
  renderMonorepoTemplates,
  splitPluginFiles,
  useTopLevelBins,
  writeFiles,
} from './monorepo.js';
import { getTemplateActions } from '../generate.command.js';
import { resolveProject } from '../../utils/utils.project.js';
import { renderTemplateFromFile } from '../../utils/utils.templates.js';
import { PLUGIN_TYPES, TEMPLATE_PATHS } from '../../constants.js';
import { TemplateData } from '../../types.js';

function templateData(packageManagerName: string, packageManagerVersion: string): TemplateData {
  return {
    pluginId: 'myorg-a-panel',
    pluginName: 'a',
    hasBackend: false,
    orgName: 'myorg',
    pluginType: 'panel',
    packageManagerName,
    packageManagerVersion,
    packageManagerInstallCmd: 'npm ci',
    isAppType: false,
    isNPM: packageManagerName === 'npm',
    supportsWorkspaceProtocol: packageManagerName !== 'npm',
    version: '7.12.0',
    bundleGrafanaUI: false,
    scenesVersion: '',
    useRspack: false,
    frontendBundler: 'webpack',
  } as TemplateData;
}

const pluginPackageJson = {
  name: 'a',
  version: '1.0.0',
  private: true,
  workspaces: ['.config'],
  scripts: {
    build: 'webpack -c ./webpack.config.ts --env production',
    'lint:fix': 'yarn run lint --fix && prettier --write --list-different .',
    server: 'docker compose up --build',
  },
  devDependencies: { '@grafana/create-plugin-configs': 'workspace:*', webpack: '^5.0.0', jest: '^29.0.0' },
  dependencies: { '@grafana/data': '^12.0.0' },
  packageManager: 'yarn@4.10.3',
};

describe('monorepo generation', () => {
  describe('splitPluginFiles', () => {
    it('sorts files into shared root files, plugin files and provisioning', () => {
      const files = new Map([
        ['.config/tsconfig.json', 'config'],
        ['.nvmrc', '24'],
        ['.cprc.json', '{}'],
        ['.claude/skills/build-plugin/SKILL.md', 'skill'],
        ['.github/workflows/ci.yml', 'ci'],
        ['docker-compose.yaml', 'compose'],
        ['AGENTS.md', 'agents'],
        ['pnpm-workspace.yaml', 'pnpm'],
        ['provisioning/datasources/datasources.yml', 'ds'],
        ['.gitignore', 'node_modules'],
        ['package.json', '{}'],
        ['src/module.ts', 'module'],
        ['webpack.config.ts', 'wrapper'],
      ]);

      const { rootFiles, pluginFiles, provisioningFiles } = splitPluginFiles(files);

      expect([...rootFiles.keys()].sort()).toEqual(
        ['.claude/skills/build-plugin/SKILL.md', '.config/tsconfig.json', '.cprc.json', '.gitignore', '.nvmrc'].sort()
      );
      expect([...pluginFiles.keys()].sort()).toEqual([
        '.gitignore',
        'package.json',
        'src/module.ts',
        'webpack.config.ts',
      ]);
      expect([...provisioningFiles.keys()]).toEqual(['provisioning/datasources/datasources.yml']);
    });
  });

  describe('package.json files', () => {
    it('names the plugin package after the plugin id and keeps only its runtime dependencies', () => {
      const result = createPluginPackageJson(pluginPackageJson, templateData('npm', '11.12.1'));

      expect(result.name).toBe('myorg-a-panel');
      expect(result.dependencies).toEqual({ '@grafana/data': '^12.0.0' });
      expect(result.devDependencies).toEqual({ '@grafana/create-plugin-configs': 'workspace:*' });
      expect(result).not.toHaveProperty('workspaces');
      expect(result).not.toHaveProperty('packageManager');
      expect(result.scripts?.build).toBe('webpack -c ./webpack.config.ts --env production');
    });

    it('runs root tooling with yarn run -T in a yarn berry monorepo', () => {
      const result = createPluginPackageJson(pluginPackageJson, templateData('yarn', '4.10.3'));

      expect(result.scripts?.build).toBe('yarn run -T webpack -c ./webpack.config.ts --env production');
      expect(result.scripts?.['lint:fix']).toBe(
        'yarn run lint --fix && yarn run -T prettier --write --list-different .'
      );
      expect(result.scripts?.server).toBe('docker compose -f ../../docker-compose.yaml up --build');
    });

    it("starts the shared Grafana from a plugin's server script", () => {
      const result = createPluginPackageJson(pluginPackageJson, templateData('npm', '11.12.1'));

      expect(result.scripts?.server).toBe('docker compose -f ../../docker-compose.yaml up --build');
    });

    it('only prefixes known tooling binaries', () => {
      expect(useTopLevelBins('tsc --noEmit')).toBe('yarn run -T tsc --noEmit');
      expect(useTopLevelBins('docker compose up')).toBe('docker compose up');
    });

    it.each([
      ['npm', '11.12.1', 'npm run build --workspaces --if-present', true],
      ['pnpm', '9.15.0', 'pnpm -r --if-present run build', false],
      ['yarn', '4.10.3', "yarn workspaces foreach --all --exclude 'my-plugins' run build", true],
    ])(
      'gives the %s root package.json the tooling and recursive scripts',
      (name, version, buildScript, hasWorkspaces) => {
        const result = createRootPackageJson(pluginPackageJson, templateData(name, version), 'my-plugins');

        expect(result.scripts?.build).toBe(buildScript);
        expect(result.devDependencies).toEqual({
          webpack: '^5.0.0',
          jest: '^29.0.0',
          '@grafana/eslint-plugin-plugins': ESLINT_PLUGIN_PLUGINS_VERSION,
        });
        expect(result.packageManager).toBe(`${name}@${version}`);
        expect('workspaces' in result).toBe(hasWorkspaces);
      }
    );
  });

  describe('mergeProvisioning', () => {
    it('gives each plugin its own dashboards folder and prefixes other files', () => {
      const merged = mergeProvisioning(
        new Map(),
        new Map([
          ['provisioning/dashboards/default.yaml', 'options:\n  path: /etc/grafana/provisioning/dashboards'],
          ['provisioning/dashboards/dashboard.json', '{}'],
          ['provisioning/datasources/datasources.yml', 'testdata'],
          ['provisioning/README.md', 'readme'],
          ['provisioning/dashboards/.gitkeep', ''],
        ]),
        'myorg-a-panel'
      );

      expect(Object.fromEntries(merged)).toEqual({
        'provisioning/dashboards/myorg-a-panel.yaml':
          'options:\n  path: /etc/grafana/provisioning/dashboards/myorg-a-panel',
        'provisioning/dashboards/myorg-a-panel/dashboard.json': '{}',
        'provisioning/datasources/myorg-a-panel-datasources.yml': 'testdata',
      });
    });

    it('skips a file that is already provisioned with the same content', () => {
      const merged = mergeProvisioning(
        new Map([['provisioning/datasources/myorg-a-panel-datasources.yml', 'testdata']]),
        new Map([['provisioning/datasources/datasources.yml', 'testdata']]),
        'myorg-b-panel'
      );

      expect(merged.size).toBe(0);
    });
  });

  describe('createComposeFile', () => {
    it('runs one Grafana that loads every plugin', () => {
      const composeBase = `services:
  grafana:
    build:
      context: .
      args:
        grafana_version: \${GRAFANA_VERSION:-13.2.2}
        development: \${DEVELOPMENT:-false}
`;

      const compose = parseYaml(
        createComposeFile(
          composeBase,
          [
            { dir: 'plugins/a', id: 'myorg-a-panel' },
            { dir: 'plugins/b', id: 'myorg-b-app' },
          ],
          'my-plugins'
        )
      );

      const grafana = compose.services.grafana;
      expect(grafana.build).toEqual({
        context: './.config',
        args: { grafana_version: '${GRAFANA_VERSION:-13.2.2}', development: 'false' },
      });
      expect(grafana.volumes).toEqual([
        './plugins/a/dist:/var/lib/grafana/plugins/myorg-a-panel',
        './plugins/b/dist:/var/lib/grafana/plugins/myorg-b-app',
        './provisioning:/etc/grafana/provisioning',
      ]);
      expect(grafana.environment.GF_PLUGINS_ALLOW_LOADING_UNSIGNED_PLUGINS).toBe('myorg-a-panel,myorg-b-app');
    });
  });

  describe('addGomodToDependabot', () => {
    const base = `version: 2
updates:
  - package-ecosystem: 'npm'
    # One lockfile covers every plugin.
    directory: '/'
    schedule:
      interval: 'weekly'
`;

    it('adds a gomod entry for the plugins directory and keeps the rest', () => {
      const updated = parseYaml(addGomodToDependabot(base));

      expect(updated.updates).toHaveLength(2);
      expect(updated.updates[1]).toEqual({
        'package-ecosystem': 'gomod',
        directories: ['/plugins/*'],
        schedule: { interval: 'weekly' },
      });
      expect(addGomodToDependabot(base)).toContain('# One lockfile covers every plugin.');
    });

    it('leaves a file that already has a gomod entry as it is', () => {
      const once = addGomodToDependabot(base);

      expect(addGomodToDependabot(once)).toBe(once);
    });
  });

  describe('creating a monorepo and adding plugins', () => {
    const tmpObj = dirSync({ unsafeCleanup: true });

    afterAll(() => {
      tmpObj.removeCallback();
    });

    async function createRoot(name: string) {
      const root = path.join(tmpObj.name, name);
      const data = getMonorepoTemplateData(templateData('npm', '11.12.1'));
      const files = planMonorepoRoot({
        templateData: data,
        actions: getTemplateActions({ templateData: data, exportPath: '' }),
        root,
      });
      await writeFiles(root, files);
      return { root, files };
    }

    function addPlugin(data: TemplateData, monorepoRoot: string) {
      const monorepoData = { ...data, isMonorepo: true };
      return planMonorepoGeneration({
        templateData: monorepoData,
        actions: getTemplateActions({ templateData: monorepoData, exportPath: '' }),
        monorepoRoot,
      });
    }

    it('creates the workspace root without a plugin', async () => {
      const { files } = await createRoot('my-plugins');
      const paths = [...files.keys()];

      expect(paths).toEqual(
        expect.arrayContaining([
          '.config/package.json',
          '.config/tsconfig.json',
          '.config/eslint.config.mjs',
          'package.json',
          '.github/workflows/ci.yml',
          'packages/README.md',
          'AGENTS.md',
        ])
      );
      expect(paths.some((filePath) => filePath.startsWith('plugins/'))).toBe(false);
      expect(paths).not.toContain('docker-compose.yaml');
      expect(paths).not.toContain('release-please-config.json');
      expect(JSON.parse(files.get('package.json') ?? '{}').name).toBe('my-plugins');
      expect(files.get('.config/eslint.config.mjs')).toContain('no-cross-plugin-imports');
    });

    it('refuses to create a monorepo in a directory that has files', async () => {
      const { root } = await createRoot('not-empty');
      const data = getMonorepoTemplateData(templateData('npm', '11.12.1'));

      expect(() =>
        planMonorepoRoot({
          templateData: data,
          actions: getTemplateActions({ templateData: data, exportPath: '' }),
          root,
        })
      ).toThrow(/contains files/);
    });

    it('adds the first plugin with the development server', async () => {
      const { root } = await createRoot('first-plugin');

      const { files, pluginDir } = addPlugin(templateData('npm', '11.12.1'), root);
      const paths = [...files.keys()];

      expect(pluginDir).toBe('plugins/myorg-a-panel');
      expect(paths).toEqual(
        expect.arrayContaining([
          'plugins/myorg-a-panel/package.json',
          'plugins/myorg-a-panel/src/plugin.json',
          'plugins/myorg-a-panel/webpack.config.ts',
          'docker-compose.yaml',
        ])
      );
      // Releases are made by pushing a <plugin-id>-v<version> tag, so there is no release tooling to configure.
      expect(paths.some((filePath) => filePath.includes('release-please'))).toBe(false);
      expect(paths.some((filePath) => filePath.startsWith('.config/'))).toBe(false);
      expect(paths).not.toContain('package.json');
      expect(paths).not.toContain('plugins/myorg-a-panel/docker-compose.yaml');
      expect(files.get('docker-compose.yaml')).toContain('/var/lib/grafana/plugins/myorg-a-panel');
    });

    it('adds further plugins next to the existing ones', async () => {
      const { root } = await createRoot('second-plugin');
      const first = addPlugin(templateData('npm', '11.12.1'), root);
      await writeFiles(root, first.files);

      const second = addPlugin({ ...templateData('npm', '11.12.1'), pluginId: 'myorg-b-panel', pluginName: 'b' }, root);

      expect(second.files.get('docker-compose.yaml')).toContain('/var/lib/grafana/plugins/myorg-a-panel');
      expect(second.files.get('docker-compose.yaml')).toContain('/var/lib/grafana/plugins/myorg-b-panel');
    });

    // Provisioning of every plugin is merged into one folder at the repository root with the plugin id as a prefix,
    // so the tests the template ships must ask for the prefixed names or they cannot find their files.
    it.each([
      [PLUGIN_TYPES.panel, 'myorg-a-panel'],
      [PLUGIN_TYPES.datasource, 'myorg-b-datasource'],
    ])('has the %s plugin e2e tests read provisioning files that exist at the root', async (pluginType, pluginId) => {
      const { root } = await createRoot(`provisioning-${pluginType}`);

      const { files } = addPlugin(
        { ...templateData('npm', '11.12.1'), pluginType, pluginId, pluginName: pluginType },
        root
      );

      const specs = [...files].filter(([filePath]) => filePath.startsWith(`plugins/${pluginId}/tests/`));
      const requested = specs.flatMap(([, content]) =>
        [...content.matchAll(/readProvisioned(DataSource|Dashboard)(?:<[^>(]*>)?\(\s*\{\s*fileName:\s*'([^']+)'/g)].map(
          ([, kind, fileName]) => `provisioning/${kind === 'Dashboard' ? 'dashboards' : 'datasources'}/${fileName}`
        )
      );

      expect(requested.length).toBeGreaterThan(0);
      for (const requestedPath of requested) {
        expect(files.has(requestedPath), requestedPath).toBe(true);
      }
    });

    it.each([
      ['npm', '11.12.1'],
      ['pnpm', '10.0.0'],
    ])('gives a %s monorepo a README that names it and only shows scripts that exist', async (manager, version) => {
      const { files } = await createRoot(`readme-${manager}`);
      const data = getMonorepoTemplateData(templateData(manager, version));
      const rootFiles = planMonorepoRoot({
        templateData: data,
        actions: getTemplateActions({ templateData: data, exportPath: '' }),
        root: path.join(tmpObj.name, `readme-named-${manager}`),
      });
      const readme = rootFiles.get('README.md') ?? '';
      const scripts = Object.keys(JSON.parse(files.get('package.json') ?? '{}').scripts);

      expect(readme).toContain(`# readme-named-${manager}`);
      const shownScripts = [...readme.matchAll(new RegExp(`${manager} run ([\\w:-]+)`, 'g'))].map(
        ([, script]) => script
      );
      expect(shownScripts.length).toBeGreaterThan(0);
      for (const script of shownScripts) {
        expect(scripts, script).toContain(script);
      }
    });

    it('tells people and agents how to build backends, since the shared server does not', async () => {
      const { files } = await createRoot('backend-docs');

      for (const file of ['README.md', 'AGENTS.md', '.config/AGENTS/instructions.md']) {
        expect(files.get(file), file).toContain('npm run build:backend');
      }
      expect(files.get('README.md')).toContain('work in progress');
    });

    it('gives the shared agent instructions the monorepo wording', async () => {
      const { files } = await createRoot('agent-instructions');

      expect(files.get('.config/AGENTS/instructions.md')).toContain('monorepo of **Grafana plugins**');
      expect(files.get('.config/AGENTS/e2e-testing.md')).toContain('<plugin-id>-datasources.yml');
      expect(files.get('.config/AGENTS/skills/build-plugin.md')).toContain('plugins/<plugin-id>');
    });

    it('points the shared playwright config at the root provisioning folder only in a monorepo', async () => {
      const { files } = await createRoot('playwright-root');
      const single = renderTemplateFromFile(
        path.join(TEMPLATE_PATHS.common, '.config/playwright.config.ts'),
        templateData('npm', '11.12.1')
      );

      expect(files.get('.config/playwright.config.ts')).toContain(
        "provisioningRootDir: join(process.cwd(), '../../provisioning')"
      );
      expect(single).not.toContain('provisioningRootDir');
      expect(single).toContain("import { dirname } from 'node:path';");
    });

    // Dependabot fails a gomod entry whose glob matches no directory, so the entry only exists once a backend does.
    it('adds Go module updates to dependabot only when a backend plugin is added, and only once', async () => {
      const { root, files: rootFiles } = await createRoot('dependabot');
      const gomodEntries = (content: string | undefined) =>
        (parseYaml(content ?? '').updates as Array<{ 'package-ecosystem': string }>).filter(
          (update) => update['package-ecosystem'] === 'gomod'
        );
      expect(gomodEntries(rootFiles.get('.github/dependabot.yml'))).toHaveLength(0);

      const panel = addPlugin(templateData('npm', '11.12.1'), root);
      await writeFiles(root, panel.files);
      expect(panel.files.has('.github/dependabot.yml')).toBe(false);

      const backend = addPlugin(
        {
          ...templateData('npm', '11.12.1'),
          pluginType: PLUGIN_TYPES.datasource,
          pluginId: 'myorg-b-datasource',
          hasBackend: true,
        },
        root
      );
      await writeFiles(root, backend.files);
      expect(gomodEntries(backend.files.get('.github/dependabot.yml'))).toHaveLength(1);

      const second = addPlugin(
        {
          ...templateData('npm', '11.12.1'),
          pluginType: PLUGIN_TYPES.datasource,
          pluginId: 'myorg-c-datasource',
          hasBackend: true,
        },
        root
      );
      // the entry is already there, so the file is not written again
      expect(second.files.has('.github/dependabot.yml')).toBe(false);
    });

    it('scaffolds a pnpm monorepo that pnpm and create-plugin both see as one', async () => {
      const pnpm = {
        ...templateData('pnpm', '10.0.0'),
        packageManagerInstallCmd: 'pnpm install --frozen-lockfile --prefer-offline',
      };
      const root = path.join(tmpObj.name, 'pnpm-end-to-end');
      const rootData = getMonorepoTemplateData(pnpm);
      const rootFiles = planMonorepoRoot({
        templateData: rootData,
        actions: getTemplateActions({ templateData: rootData, exportPath: '' }),
        root,
      });
      await writeFiles(root, rootFiles);
      const plugin = addPlugin(pnpm, root);
      await writeFiles(root, plugin.files);

      // pnpm reads its workspaces from pnpm-workspace.yaml, so the root package.json must not declare any
      expect(parseYaml(rootFiles.get('pnpm-workspace.yaml') ?? '').packages).toEqual([
        '.config',
        'plugins/*',
        'packages/*',
      ]);
      expect(JSON.parse(rootFiles.get('package.json') ?? '{}').workspaces).toBeUndefined();
      expect(JSON.parse(rootFiles.get('package.json') ?? '{}').packageManager).toBe('pnpm@10.0.0');

      // the plugin links the shared config through the workspace protocol
      const pluginPackageJson = JSON.parse(plugin.files.get('plugins/myorg-a-panel/package.json') ?? '{}');
      expect(pluginPackageJson.devDependencies['@grafana/create-plugin-configs']).toBe('workspace:*');

      // every workflow sets pnpm up and installs with pnpm
      for (const workflow of ['ci', 'e2e', 'release']) {
        const content = rootFiles.get(`.github/workflows/${workflow}.yml`) ?? '';
        expect(content, workflow).toContain('pnpm/action-setup');
        expect(content, workflow).toContain('pnpm install --frozen-lockfile');
        expect(content, workflow).not.toContain('npm ci');
      }

      // and create-plugin finds the plugin from the files that were written
      expect(resolveProject(root)).toMatchObject({ kind: 'monorepo', plugins: [{ dir: 'plugins/myorg-a-panel' }] });
    });

    it('refuses to overwrite an existing plugin directory', async () => {
      const { root } = await createRoot('duplicate');
      const first = addPlugin(templateData('npm', '11.12.1'), root);
      await writeFiles(root, first.files);

      expect(() => addPlugin(templateData('npm', '11.12.1'), root)).toThrow(/already exists/);
    });
  });

  describe('renderMonorepoTemplates', () => {
    it('renders the root workflows and agent files', () => {
      const files = renderMonorepoTemplates(templateData('npm', '11.12.1'));

      expect([...files.keys()]).toEqual(
        expect.arrayContaining([
          '.github/workflows/ci.yml',
          '.github/workflows/e2e.yml',
          '.github/workflows/release.yml',
          '.github/dependabot.yml',
          'README.md',
          'AGENTS.md',
          'CLAUDE.md',
          'GEMINI.md',
          'packages/README.md',
        ])
      );
      expect(files.get('.github/workflows/ci.yml')).toContain('${{ fromJson(needs.discover.outputs.plugins) }}');
      expect(files.get('.github/workflows/ci.yml')).not.toContain('$\\{{');
    });

    // The one Grafana loads every plugin's dist and the provisioning of every plugin. Grafana exits when
    // provisioning refers to an app plugin that is not installed, so a plugin's e2e run needs all of them.
    it('has the e2e workflow put every plugin in place before it starts Grafana', () => {
      const files = renderMonorepoTemplates(templateData('npm', '11.12.1'));
      const workflow = parseYaml(files.get('.github/workflows/e2e.yml') ?? '');
      const steps: Array<{ name?: string; uses?: string; run?: string; with?: Record<string, unknown> }> =
        workflow.jobs['playwright-tests'].steps;
      const indexOf = (name: string) => steps.findIndex((step) => step.name === name);

      const downloadAll = steps.find((step) => step.uses?.startsWith('actions/download-artifact'));
      expect(downloadAll?.with?.name).toBeUndefined();

      const placePlugins = indexOf('Put every plugin in place');
      expect(placePlugins).toBeGreaterThan(steps.indexOf(downloadAll!));
      expect(placePlugins).toBeLessThan(indexOf('Start Grafana'));
      expect(steps[placePlugins].run).toContain('plugins/*/src/plugin.json');
    });

    describe('plugin discovery in ci.yml', () => {
      const hasJq = spawnSync('jq', ['--version']).status === 0;
      const tmpDiscover = dirSync({ unsafeCleanup: true });
      const renderedCi = () =>
        parseYaml(renderMonorepoTemplates(templateData('npm', '11.12.1')).get('.github/workflows/ci.yml') ?? '');

      afterAll(() => {
        tmpDiscover.removeCallback();
      });

      // Runs the script the workflow runs, with the files of a repository, and returns what it writes to GITHUB_OUTPUT.
      function discover(pluginIds: string[]) {
        const dir = fs.mkdtempSync(path.join(tmpDiscover.name, 'repo-'));
        for (const id of pluginIds) {
          fs.mkdirSync(path.join(dir, 'plugins', id, 'src'), { recursive: true });
          fs.writeFileSync(path.join(dir, 'plugins', id, 'src', 'plugin.json'), JSON.stringify({ id }));
        }
        const script = renderedCi().jobs.discover.steps.find((step: { id?: string }) => step.id === 'list').run;
        const output = path.join(dir, 'github-output');
        execFileSync('bash', ['-e', '-c', script], { cwd: dir, env: { ...process.env, GITHUB_OUTPUT: output } });
        return fs.readFileSync(output, 'utf-8').trim();
      }

      it.skipIf(!hasJq)('finds no plugins in a monorepo that has none, instead of listing the glob itself', () => {
        expect(discover([])).toBe('plugins=[]');
      });

      it.skipIf(!hasJq)('lists the directory and id of every plugin', () => {
        expect(discover(['myorg-a-panel', 'myorg-b-app'])).toBe(
          'plugins=[{"dir":"plugins/myorg-a-panel","id":"myorg-a-panel"},{"dir":"plugins/myorg-b-app","id":"myorg-b-app"}]'
        );
      });

      // A matrix with no values is an error, so the jobs that use one have to be skipped, not left to expand it.
      it('skips the jobs that need a plugin matrix when there are no plugins', () => {
        const { jobs } = renderedCi();

        expect(jobs.build.if).toContain("needs.discover.outputs.plugins != '[]'");
        expect(jobs.e2e.if).toContain("needs.discover.outputs.plugins != '[]'");
      });
    });

    describe('build:backend script', () => {
      const tmpBackend = dirSync({ unsafeCleanup: true });
      const script = () =>
        renderMonorepoTemplates(templateData('npm', '11.12.1')).get(path.join('scripts', 'build-backend.sh')) ?? '';

      afterAll(() => {
        tmpBackend.removeCallback();
      });

      // Runs the script the scaffold writes, in a repository with the given plugins, with fake uname and mage programs
      // on the path so it needs no Go toolchain. Returns what it printed and the mage calls it made.
      function run({
        machine,
        backends,
        others = [],
        withMage = true,
      }: {
        machine: string;
        backends: string[];
        others?: string[];
        withMage?: boolean;
      }) {
        const repo = fs.mkdtempSync(path.join(tmpBackend.name, 'repo-'));
        const bin = path.join(repo, 'bin');
        const calls = path.join(repo, 'mage-calls.txt');
        fs.mkdirSync(bin);
        fs.writeFileSync(path.join(bin, 'uname'), `#!/bin/sh\necho ${machine}\n`, { mode: 0o755 });
        if (withMage) {
          fs.writeFileSync(path.join(bin, 'mage'), `#!/bin/sh\necho "$(basename "$PWD") $*" >> "${calls}"\n`, {
            mode: 0o755,
          });
        }
        for (const id of backends) {
          fs.mkdirSync(path.join(repo, 'plugins', id), { recursive: true });
          fs.writeFileSync(path.join(repo, 'plugins', id, 'Magefile.go'), '');
        }
        for (const id of others) {
          fs.mkdirSync(path.join(repo, 'plugins', id), { recursive: true });
        }
        fs.mkdirSync(path.join(repo, 'scripts'));
        fs.writeFileSync(path.join(repo, 'scripts', 'build-backend.sh'), script());

        const result = spawnSync('sh', ['scripts/build-backend.sh'], {
          cwd: repo,
          // only the fake programs and the system ones, so a mage installed on this machine cannot be found
          env: { PATH: `${bin}:/usr/bin:/bin` },
          encoding: 'utf-8',
        });
        const mageCalls = fs.existsSync(calls) ? fs.readFileSync(calls, 'utf-8').trim().split('\n') : [];
        return { status: result.status, output: `${result.stdout}${result.stderr}`, mageCalls };
      }

      it('adds the script to the root package.json', () => {
        const root = createRootPackageJson(pluginPackageJson, templateData('npm', '11.12.1'), 'my-plugins');

        expect(root.scripts?.['build:backend']).toBe('sh ./scripts/build-backend.sh');
      });

      it('builds every backend for the Linux container an Apple Silicon machine runs', () => {
        const result = run({
          machine: 'arm64',
          backends: ['myorg-a-datasource', 'myorg-b-app'],
          others: ['myorg-c-panel'],
        });

        expect(result.status).toBe(0);
        expect(result.mageCalls).toEqual(['myorg-a-datasource -v build:linuxARM64', 'myorg-b-app -v build:linuxARM64']);
      });

      it.each(['aarch64'])('treats %s as arm64 too', (machine) => {
        expect(run({ machine, backends: ['myorg-a-datasource'] }).mageCalls).toEqual([
          'myorg-a-datasource -v build:linuxARM64',
        ]);
      });

      it('builds amd64 binaries on an Intel machine', () => {
        expect(run({ machine: 'x86_64', backends: ['myorg-a-datasource'] }).mageCalls).toEqual([
          'myorg-a-datasource -v build:linux',
        ]);
      });

      it('says so, and succeeds, when no plugin has a backend', () => {
        const result = run({ machine: 'arm64', backends: [], others: ['myorg-c-panel'] });

        expect(result.status).toBe(0);
        expect(result.output).toContain('No plugin has a backend');
        expect(result.mageCalls).toEqual([]);
      });

      it('fails with a pointer to mage when a backend exists and mage is not installed', () => {
        const result = run({ machine: 'arm64', backends: ['myorg-a-datasource'], withMage: false });

        expect(result.status).not.toBe(0);
        expect(result.output).toContain('mage');
      });
    });

    it('releases the plugin named by a <plugin-id>-v<version> tag', () => {
      const files = renderMonorepoTemplates(templateData('npm', '11.12.1'));
      const workflow = parseYaml(files.get('.github/workflows/release.yml') ?? '');
      const steps: Array<{ name?: string; run?: string }> = workflow.jobs.release.steps;

      expect(workflow.on.push.tags).toEqual(['*-v*']);
      expect(files.has('.github/workflows/release-please.yml')).toBe(false);

      const findPlugin = steps.find((step) => step.name === 'Find the plugin')?.run ?? '';
      expect(findPlugin).toContain('plugins/*/src/plugin.json');
      expect(findPlugin).toContain('${TAG%-v*}');

      // The tag is the only release record, so the workflow creates the GitHub release itself.
      const publish = steps.find((step) => step.name === 'Create the release')?.run ?? '';
      expect(publish).toContain('gh release create');
    });

    it('refuses to release when the tag version differs from the version the plugin is built with', () => {
      const files = renderMonorepoTemplates(templateData('npm', '11.12.1'));
      const workflow = parseYaml(files.get('.github/workflows/release.yml') ?? '');
      const steps: Array<{ name?: string; run?: string }> = workflow.jobs.release.steps;

      const names = steps.map((step) => step.name);
      const check = steps.find((step) => step.name === 'Check the tag matches the plugin version')?.run ?? '';
      expect(check).toContain('.info.version');
      expect(names.indexOf('Check the tag matches the plugin version')).toBeLessThan(
        names.indexOf('Create the release')
      );
    });

    // The Grafana images an e2e run uses come from this action, so a stale pin tests against retired images.
    it('pins the same e2e-version action as the single plugin workflows', () => {
      const pinOf = (workflow: string) => /e2e-version@(\S+)/.exec(workflow)?.[1];
      const monorepoE2e =
        renderMonorepoTemplates(templateData('npm', '11.12.1')).get('.github/workflows/e2e.yml') ?? '';
      const singlePluginCi = fs.readFileSync(path.join(TEMPLATE_PATHS.ciWorkflows, 'workflows/ci.yml'), 'utf-8');

      expect(pinOf(monorepoE2e)).toBeDefined();
      expect(pinOf(monorepoE2e)).toBe(pinOf(singlePluginCi));
    });

    it('has ci.yml pass the e2e workflow exactly the inputs it declares', () => {
      const files = renderMonorepoTemplates(templateData('npm', '11.12.1'));
      const ci = parseYaml(files.get('.github/workflows/ci.yml') ?? '');
      const e2e = parseYaml(files.get('.github/workflows/e2e.yml') ?? '');

      expect(Object.keys(ci.jobs.e2e.with).sort()).toEqual(Object.keys(e2e.on.workflow_call.inputs).sort());
    });
  });
});
