import { getMigrationsToRun, isUpToDate, runMigrations } from '../codemods/migrations/manager.js';
import {
  getPackageManagerExecCmd,
  getPackageManagerSilentInstallCmd,
  getPackageManagerWithFallback,
} from '../utils/utils.packageManager.js';
import { lt } from 'semver';
import { performPreCodemodChecks } from '../utils/utils.checks.js';

import { CURRENT_APP_VERSION } from '../utils/utils.version.js';
import { LEGACY_UPDATE_CUTOFF_VERSION } from '../constants.js';
import { getConfig } from '../utils/utils.config.js';
import minimist from 'minimist';
import { output } from '../utils/utils.console.js';
import { spawnSync } from 'node:child_process';
import { resolveProject } from '../utils/utils.project.js';

export const update = async (argv: minimist.ParsedArgs) => {
  const project = resolveProject();
  await performPreCodemodChecks(argv, project.root);
  const { version } = getConfig(project.root);

  if (lt(version, LEGACY_UPDATE_CUTOFF_VERSION)) {
    const isPrepared = preparePluginForMigrations(argv, project.root);
    if (!isPrepared) {
      return;
    }
  }

  try {
    if (isUpToDate(version, CURRENT_APP_VERSION)) {
      output.log({
        title: 'Nothing to update, exiting.',
      });

      return;
    }

    const migrations = getMigrationsToRun(version, CURRENT_APP_VERSION);

    if (migrations.length === 0) {
      output.log({
        title: 'No migrations to run, exiting.',
      });

      return;
    }

    // filter out minimist internal properties (_ and $0) before passing to codemod
    const { _, $0, ...codemodOptions } = argv;
    const didMigrationsChangeFiles = await runMigrations(migrations, {
      commitEachMigration: !!argv.commit,
      codemodOptions,
      project,
    });

    if (!didMigrationsChangeFiles) {
      output.log({
        title: 'No migrations resulted in changes.',
      });
      return;
    }

    output.success({
      title: `Successfully updated create-plugin from ${version} to ${CURRENT_APP_VERSION}.`,
    });
  } catch (error) {
    if (error instanceof Error) {
      output.error({
        title: 'Update failed',
        body: [error.message],
      });
    }
    process.exitCode = 1;
    return;
  }
};

/**
 * Prepares a plugin for migrations by running the legacy update command and installing dependencies.
 * This is a one time operation that ensures the plugin configs are "as expected" by the new migration system.
 * Returns false, with a failing exit code set, when a command fails.
 */
function preparePluginForMigrations(argv: minimist.ParsedArgs, rootPath: string): boolean {
  const { packageManagerName, packageManagerVersion } = getPackageManagerWithFallback(rootPath);
  const packageManagerExecCmd = getPackageManagerExecCmd(packageManagerName, packageManagerVersion);
  const installCmd = getPackageManagerSilentInstallCmd(packageManagerName, packageManagerVersion);

  const updateCmdList = [
    `${packageManagerExecCmd}@${LEGACY_UPDATE_CUTOFF_VERSION} update${argv.force ? ' --force' : ''}`,
    installCmd,
  ];
  const gitCmdList = [
    'git add -A',
    `git commit -m 'chore: run create-plugin@${LEGACY_UPDATE_CUTOFF_VERSION} update' --no-verify`,
  ];

  try {
    output.warning({
      title: `Update to create-plugin ${LEGACY_UPDATE_CUTOFF_VERSION} required.`,
      body: ['Running additional commands before updating your plugin to create-plugin v6+.'],
    });

    for (const cmd of updateCmdList) {
      output.log({
        title: `Running ${output.formatCode(cmd)}`,
      });
      const spawn = spawnSync(cmd, { shell: true, stdio: 'inherit', cwd: rootPath });
      if (spawn.status !== 0) {
        throw new Error(spawn.stderr.toString());
      }
    }

    if (argv.commit) {
      for (const cmd of gitCmdList) {
        output.log({
          title: `Running ${output.formatCode(cmd)}`,
        });
        const spawn = spawnSync(cmd, { shell: true, cwd: rootPath });
        if (spawn.status !== 0) {
          throw new Error(spawn.stderr.toString());
        }
      }
    }

    return true;
  } catch (error) {
    output.error({
      title: `Update to create-plugin ${LEGACY_UPDATE_CUTOFF_VERSION} failed.`,
      body: [
        'Please run the following commands manually and try again.',
        ...updateCmdList,
        ...(argv.commit ? gitCmdList : []),
        'error:',
        error instanceof Error ? error.message : String(error),
      ],
    });
    process.exitCode = 1;
    return false;
  }
}
