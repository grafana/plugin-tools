import { flushChanges, formatFiles, printChanges } from '../utils.js';
import { getMigrationsToRun, isUpToDate, runMigrations } from './manager.js';

import { Context } from '../context.js';
import { UNRELEASED } from '../../constants.js';
import { Migration } from './migrations.js';
import { gitCommitNoVerify, isGitDirectoryClean } from '../../utils/utils.git.js';
import migrationFixtures from './fixtures/migrations.js';
import { setRootConfig } from '../../utils/utils.config.js';
import { output } from '../../utils/utils.console.js';
import { vi } from 'vitest';

vi.mock('../utils.js', async (importOriginal) => {
  const actual: typeof import('../utils.js') = await importOriginal();
  return {
    ...actual,
    flushChanges: vi.fn(),
    formatFiles: vi.fn(),
    installNPMDependencies: vi.fn(),
    printChanges: vi.fn(),
  };
});

// Silence terminal output during tests.
vi.mock('../../utils/utils.console.js', () => ({
  output: {
    log: vi.fn(),
    warning: vi.fn(),
    addHorizontalLine: vi.fn(),
    logSingleLine: vi.fn(),
    bulletList: vi.fn().mockReturnValue(['']),
  },
}));

vi.mock('../../utils/utils.config.js', () => ({
  setRootConfig: vi.fn(),
}));
vi.mock('../../utils/utils.git.js', () => ({
  gitCommitNoVerify: vi.fn(),
  isGitDirectoryClean: vi.fn(),
}));

vi.mock('@libs/version', () => ({
  getVersion: vi.fn().mockReturnValue('2.0.0'),
}));

describe('Migrations', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(isGitDirectoryClean).mockResolvedValue(false);
  });

  describe('isUpToDate', () => {
    const released: Migration = {
      name: '001-released',
      version: '5.0.0',
      description: 'Shipped in 5.0.0',
      scriptPath: './001-released.js',
    };
    const unreleased: Migration = {
      name: '002-unreleased',
      version: UNRELEASED,
      description: 'Not yet shipped',
      scriptPath: './002-unreleased.js',
    };

    it('should be up to date when the plugin is on the running version', () => {
      expect(isUpToDate('5.0.0', '5.0.0', [released])).toBe(true);
    });

    it('should not be up to date when the plugin is behind the running version', () => {
      expect(isUpToDate('4.0.0', '5.0.0', [released])).toBe(false);
    });

    it('should be up to date when the plugin is ahead of the running version', () => {
      expect(isUpToDate('6.0.0', '5.0.0', [released, unreleased])).toBe(true);
    });

    it('should not be up to date on the running version when there are unreleased migrations', () => {
      // Local and preview builds report the latest release version, so plugins already on it must still get
      // unreleased migrations.
      expect(isUpToDate('5.0.0', '5.0.0', [released, unreleased])).toBe(false);
    });
  });

  describe('getMigrationsToRun', () => {
    it('should return the migrations that need to be run', () => {
      const fromVersion = '3.0.0';
      const toVersion = '5.0.0';
      const migrations = getMigrationsToRun(fromVersion, toVersion, migrationFixtures);
      expect(migrations).toEqual([
        {
          name: 'migration-key1',
          version: '5.0.0',
          description: 'Update project to use new cache directory',
          scriptPath: './5-0-0-cache-directory.js',
        },
      ]);

      const fromVersion2 = '5.0.0';
      const toVersion2 = '5.5.0';
      const migrations2 = getMigrationsToRun(fromVersion2, toVersion2, migrationFixtures);
      expect(migrations2).toEqual([
        {
          name: 'migration-key1',
          version: '5.0.0',
          description: 'Update project to use new cache directory',
          scriptPath: './5-0-0-cache-directory.js',
        },
        {
          name: 'migration-key2',
          version: '5.4.0',
          description: 'Update project to use new cache directory',
          scriptPath: './5-4-0-cache-directory.js',
        },
      ]);

      const fromVersion3 = '5.5.0';
      const toVersion3 = '6.0.0';
      const migrations3 = getMigrationsToRun(fromVersion3, toVersion3, migrationFixtures);
      expect(migrations3).toEqual([
        {
          name: 'migration-key3',
          version: '6.0.0',
          description: 'Update project to use new cache directory',
          scriptPath: './5-4-0-cache-directory.js',
        },
      ]);
    });

    it('should sort migrations by version', () => {
      const fromVersion = '2.0.0';
      const toVersion = '6.0.0';
      const migrations = getMigrationsToRun(fromVersion, toVersion, [
        {
          name: 'migration-key1',
          version: '5.3.0',
          description: 'Update project to use new cache directory',
          scriptPath: './5.3.0-migration.js',
        },
        {
          name: 'migration-key2',
          version: '2.3.0',
          description: 'Update project to use new cache directory',
          scriptPath: './2.3.0-migration.js',
        },
        {
          name: 'migration-key3',
          version: '2.0.0',
          description: 'Update project to use new cache directory',
          scriptPath: './2.0.0-migration.js',
        },
        {
          name: 'migration-key4',
          version: '2.0.0',
          description: 'Update project to use new cache directory',
          scriptPath: './2.0.0-migration.js',
        },
      ]);

      expect(migrations.map((m) => m.name)).toEqual([
        'migration-key3',
        'migration-key4',
        'migration-key2',
        'migration-key1',
      ]);
    });

    it('should always include unreleased migrations', () => {
      const migrations = getMigrationsToRun('5.1.0', '5.5.0', [
        {
          name: 'released',
          version: '5.0.0',
          description: 'Already applied to plugins at 5.1.0',
          scriptPath: './released.js',
        },
        {
          name: 'unreleased',
          version: UNRELEASED,
          description: 'Not yet shipped',
          scriptPath: './unreleased.js',
        },
      ]);

      expect(migrations.map((m) => m.name)).toEqual(['unreleased']);
    });

    it('should run unreleased migrations after released ones', () => {
      const migrations = getMigrationsToRun('2.0.0', '6.0.0', [
        {
          name: 'unreleased',
          version: UNRELEASED,
          description: 'Not yet shipped',
          scriptPath: './unreleased.js',
        },
        {
          name: 'released',
          version: '5.3.0',
          description: 'Shipped in 5.3.0',
          scriptPath: './released.js',
        },
      ]);

      expect(migrations.map((m) => m.name)).toEqual(['released', 'unreleased']);
    });

    it('should keep declaration order for migrations with the same version', () => {
      const names = ['012-a', '013-b', '014-c', '015-d', '016-e', '017-f'];
      const unreleased = names.map((name) => ({
        name,
        version: UNRELEASED,
        description: 'Not yet shipped',
        scriptPath: `./${name}.js`,
      }));
      const released = {
        name: '011-released',
        version: '5.3.0',
        description: 'Shipped in 5.3.0',
        scriptPath: './011-released.js',
      };

      const migrations = getMigrationsToRun('2.0.0', '6.0.0', [released, ...unreleased]);

      expect(migrations.map((m) => m.name)).toEqual(['011-released', ...names]);
    });
  });

  describe('runMigrations', () => {
    const migrationOneFn = vi.fn();
    const migrationTwoFn = vi.fn();
    const consoleMock = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    vi.doMock('virtual-test-migration.js', async () => ({
      default: migrationOneFn,
    }));
    vi.doMock('virtual-test-migration2.js', async () => ({
      default: migrationTwoFn,
    }));

    const migrations: Migration[] = [
      {
        name: 'migration-one',
        version: '1.0.0',
        description: '...',
        scriptPath: 'virtual-test-migration.js',
      },
      {
        name: 'migration-two',
        version: '1.2.0',
        description: '...',
        scriptPath: 'virtual-test-migration2.js',
      },
    ];

    beforeEach(() => {
      migrationOneFn.mockImplementation(async (context: Context) => {
        await context.addFile('one.ts', '');

        return context;
      });
      migrationTwoFn.mockImplementation(async (context: Context) => {
        await context.addFile('two.ts', '');

        return context;
      });
    });

    afterAll(() => {
      consoleMock.mockReset();
    });

    it('should flush the changes for each migration', async () => {
      await runMigrations(migrations);

      expect(flushChanges).toHaveBeenCalledTimes(2);
    });

    it('should print the changes for each migration', async () => {
      await runMigrations(migrations);

      expect(printChanges).toHaveBeenCalledTimes(2);
    });

    it('should format the files for each migration', async () => {
      await runMigrations(migrations);

      expect(formatFiles).toHaveBeenCalledTimes(2);
    });

    it('should not commit the changes for each migration by default', async () => {
      await runMigrations(migrations);

      expect(gitCommitNoVerify).toHaveBeenCalledTimes(0);
    });

    it('should commit the changes for each migration if the CLI arg is present', async () => {
      await runMigrations(migrations, { commitEachMigration: true });

      // 2 migration commits + 1 version update commit = 3 total
      expect(gitCommitNoVerify).toHaveBeenCalledTimes(3);
    });

    it("should commit only each migration's changes and the version file from the project root", async () => {
      const project = { root: '/projects/my-plugin', kind: 'single' as const, plugins: [{ dir: '.' }] };

      await runMigrations(migrations, { commitEachMigration: true, project });

      expect(gitCommitNoVerify).toHaveBeenNthCalledWith(1, expect.stringContaining('migration-one'), {
        cwd: project.root,
        paths: ['one.ts'],
      });
      expect(gitCommitNoVerify).toHaveBeenNthCalledWith(2, expect.stringContaining('migration-two'), {
        cwd: project.root,
        paths: ['two.ts'],
      });
      expect(isGitDirectoryClean).toHaveBeenCalledWith({ cwd: project.root, paths: ['.config/.cprc.json'] });
      expect(gitCommitNoVerify).toHaveBeenNthCalledWith(3, expect.stringContaining('.cprc.json'), {
        cwd: project.root,
        paths: ['.config/.cprc.json'],
      });
    });

    it('should not create a commit for a migration that has no changes', async () => {
      migrationTwoFn.mockImplementation(async (context: Context) => context);

      await runMigrations(migrations, { commitEachMigration: true });

      // 1 migration commit (only migration-one has changes) + 1 version update commit = 2 total
      expect(gitCommitNoVerify).toHaveBeenCalledTimes(2);
    });

    describe('in a monorepo', () => {
      const monorepo = {
        root: '/projects/my-monorepo',
        kind: 'monorepo' as const,
        plugins: [{ dir: 'plugins/a' }, { dir: 'plugins/b' }],
      };

      it('runs migrations that support monorepos and skips the others with a warning', async () => {
        const supported: Migration[] = [{ ...migrations[0], supportsMonorepo: true }, { ...migrations[1] }];

        await runMigrations(supported, { project: monorepo });

        expect(migrationOneFn).toHaveBeenCalledTimes(1);
        expect(migrationTwoFn).not.toHaveBeenCalled();
        expect(output.warning).toHaveBeenCalledWith(
          expect.objectContaining({ title: expect.stringContaining('monorepo') })
        );
      });

      it('runs every migration for a single plugin, whatever it declares', async () => {
        const unsupported: Migration[] = migrations.map((migration) => ({ ...migration, supportsMonorepo: false }));

        await runMigrations(unsupported, {
          project: { root: '/projects/my-plugin', kind: 'single', plugins: [{ dir: '.' }] },
        });

        expect(migrationOneFn).toHaveBeenCalledTimes(1);
        expect(migrationTwoFn).toHaveBeenCalledTimes(1);
        expect(output.warning).not.toHaveBeenCalled();
      });
    });

    it('should not create a version update commit when nothing changed', async () => {
      // Re-running unreleased migrations on a plugin already on the running version leaves .cprc.json as it was.
      migrationOneFn.mockImplementation(async (context: Context) => context);
      migrationTwoFn.mockImplementation(async (context: Context) => context);
      vi.mocked(isGitDirectoryClean).mockResolvedValue(true);

      await runMigrations(migrations, { commitEachMigration: true });

      expect(gitCommitNoVerify).not.toHaveBeenCalled();
    });

    it('should update version in ".config/.cprc.json" on a successful update', async () => {
      await runMigrations(migrations);

      expect(setRootConfig).toHaveBeenCalledTimes(1);

      // The latest version in the migrations
      // (For `runMigrations()` this means the last key in the object according to `getMigrationsToRun()`)
      expect(setRootConfig).toHaveBeenCalledWith({ version: '2.0.0' }, process.cwd());
    });

    it("should print a migration's message", async () => {
      migrationOneFn.mockImplementation(async (context: Context) => {
        context.setMessage({ level: 'warning', title: 'Skipped a step.', body: ['Because reasons.'] });
        return context;
      });

      await runMigrations(migrations);

      expect(output.warning).toHaveBeenCalledWith({ title: 'Skipped a step.', body: ['Because reasons.'] });
    });

    it('should run migrations against the given project root', async () => {
      const project = { root: '/projects/my-plugin', kind: 'single' as const, plugins: [{ dir: '.' }] };

      await runMigrations(migrations, { project });

      expect(migrationOneFn).toHaveBeenCalledWith(expect.objectContaining({ basePath: project.root, project }), {});
      expect(setRootConfig).toHaveBeenCalledWith({ version: '2.0.0' }, project.root);
    });

    it('should NOT update version in ".config/.cprc.json" if any of the migrations fail', async () => {
      migrationTwoFn.mockImplementation(async () => {
        throw new Error('Unknown error.');
      });

      await expect(async () => {
        await runMigrations(migrations);
      }).rejects.toThrow();

      expect(setRootConfig).not.toHaveBeenCalled();
    });

    it('should NOT update version in ".config/.cprc.json" if no migrations made changes', async () => {
      migrationOneFn.mockImplementation(async (context: Context) => context);
      migrationTwoFn.mockImplementation(async (context: Context) => context);

      const didMigrationsChangeFiles = await runMigrations(migrations);

      expect(didMigrationsChangeFiles).toBe(false);
      expect(setRootConfig).not.toHaveBeenCalled();
    });
  });
});
