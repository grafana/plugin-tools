import { styleText } from 'node:util';
import { glob } from 'glob';
import minimist from 'minimist';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { EXTRA_TEMPLATE_VARIABLES, IS_DEV, PLUGIN_TYPES, TEMPLATE_PATHS } from '../constants.js';
import { TemplateData } from '../types.js';
import { output } from '../utils/utils.console.js';
import { directoryExists, getExportFileName, isFile } from '../utils/utils.files.js';
import { updateGoSdkAndModules } from '../utils/utils.goSdk.js';
import { configureYarn } from '../utils/utils.packageManager.js';
import { getExportPath } from '../utils/utils.path.js';
import { prettifyFiles } from '../utils/utils.prettifyFiles.js';
import { checkGenerateLocation } from '../utils/utils.project.js';
import { getTemplateData, renderTemplateFromFile } from '../utils/utils.templates.js';
import {
  printGenerateSuccessMessage,
  printMonorepoCreatedMessage,
  printMonorepoSuccessMessage,
} from './generate/print-success-message.js';
import {
  DEFAULT_MONOREPO_NAME,
  getMonorepoTemplateData,
  planMonorepoGeneration,
  planMonorepoRoot,
  writeFiles,
} from './generate/monorepo.js';
import Enquirer from 'enquirer';
import { lt } from 'semver';
import { getMonorepoNameError, resolveMonorepoName } from './generate/monorepo-name.js';
import { promptUser } from './generate/prompt-user.js';

export const generate = async (argv: minimist.ParsedArgs) => {
  const location = checkGenerateLocation();
  if (location.error && !argv.force) {
    output.error({
      ...location.error,
      body: [
        ...location.error.body,
        `(In case you want to proceed as is please use the ${output.formatCode('--force')} flag.)`,
      ],
    });
    process.exit(1);
  }

  // --monorepo creates an empty monorepo; plugins are added by running create-plugin inside it.
  if (argv.monorepo && !location.monorepoRoot) {
    await generateMonorepoRoot(argv);
    return;
  }

  const answers = await promptUser(argv);
  const templateData = getTemplateData(answers);

  if (location.monorepoRoot) {
    await generateMonorepoPlugin({ templateData, monorepoRoot: location.monorepoRoot });
    return;
  }

  const exportPath = getExportPath(templateData.pluginName, templateData.orgName, templateData.pluginType);
  const exportPathExists = await directoryExists(exportPath);
  const exportPathIsPopulated = exportPathExists ? (await readdir(exportPath)).length > 0 : false;

  // Prevent generation from writing to an existing, populated directory unless in DEV mode.
  if (exportPathIsPopulated && !IS_DEV) {
    output.error({
      title: 'Aborting plugin scaffold.',
      body: [`Directory ${styleText(['bold'], exportPath)} exists and contains files.`],
    });
    process.exit(1);
  }
  // This is only possible when a user passes both flags via the command line.
  if (answers.hasBackend && answers.pluginType === PLUGIN_TYPES.panel) {
    output.warning({ title: `Backend ignored as incompatible with plugin type: ${PLUGIN_TYPES.panel}.` });
  }

  const actions = getTemplateActions({ templateData, exportPath });
  const failures = await generateFiles({ actions });
  const changes = output.statusList('success', [
    `Scaffolded ${templateData.pluginId} ${templateData.pluginType} plugin ${
      templateData.hasBackend ? '(with Go backend)' : ''
    }`,
    'Added basic E2E test (Playwright)',
    `${provisioningMsg[templateData.pluginType]}`,
    'Configured development environment (Docker)',
    'Added default GitHub actions for CI, releases and Grafana compatibility',
  ]);

  output.success({ title: 'Scaffolding plugin...', body: changes });

  if (failures.length > 0) {
    output.error({
      withPrefix: false,
      title: 'Failed to scaffold the following files:',
      body: failures.map((f) => f.path),
    });
  }

  if (templateData.packageManagerName === 'yarn') {
    await execPostScaffoldFunction(configureYarn, exportPath, templateData.packageManagerVersion);
  }

  if (templateData.hasBackend) {
    await execPostScaffoldFunction(updateGoSdkAndModules, exportPath);
  }

  await execPostScaffoldFunction(prettifyFiles, { targetPath: exportPath });

  output.addHorizontalLine('gray');

  printGenerateSuccessMessage(templateData);
};

function exitIfYarnClassic(templateData: TemplateData) {
  if (templateData.packageManagerName === 'yarn' && lt(templateData.packageManagerVersion, '2.0.0')) {
    output.error({
      title: 'Yarn 1 is not supported in plugin monorepos.',
      body: ['Use npm, pnpm, or yarn 2 or later instead.'],
    });
    process.exit(1);
  }
}

async function promptMonorepoName(): Promise<string> {
  const answer: unknown = await new Enquirer().prompt({
    type: 'input',
    name: 'monorepoName',
    message: 'Enter a name for your plugin monorepo',
    initial: DEFAULT_MONOREPO_NAME,
    validate: (value: string) => getMonorepoNameError(value.trim()) ?? true,
  });

  return typeof answer === 'object' &&
    answer !== null &&
    'monorepoName' in answer &&
    typeof answer.monorepoName === 'string'
    ? answer.monorepoName.trim()
    : DEFAULT_MONOREPO_NAME;
}

/**
 * Creates an empty plugin monorepo in the current directory: the shared .config, root package.json, CI and
 * agent files. Plugins are added afterwards by running create-plugin inside it.
 */
async function generateMonorepoRoot(argv: minimist.ParsedArgs) {
  // The root belongs to no plugin, so render the shared files from neutral plugin answers.
  const templateData = getMonorepoTemplateData(
    getTemplateData({ pluginName: 'plugin', orgName: 'org', pluginType: PLUGIN_TYPES.panel, hasBackend: false })
  );
  exitIfYarnClassic(templateData);

  let monorepoName: string;
  try {
    monorepoName = await resolveMonorepoName(argv['monorepo-name'], promptMonorepoName);
  } catch (error) {
    output.error({
      title: 'Aborting monorepo scaffold.',
      body: [error instanceof Error ? error.message : String(error)],
    });
    process.exit(1);
  }
  const root = path.join(process.cwd(), monorepoName);

  let files;
  try {
    files = planMonorepoRoot({ templateData, actions: getTemplateActions({ templateData, exportPath: '' }), root });
  } catch (error) {
    output.error({
      title: 'Aborting monorepo scaffold.',
      body: [error instanceof Error ? error.message : String(error)],
    });
    process.exit(1);
  }

  await writeFiles(root, files);

  output.success({
    title: 'Creating plugin monorepo...',
    body: output.statusList('success', [
      `Created plugin monorepo ${monorepoName}`,
      'Added the shared configuration for every plugin (.config)',
      'Added GitHub actions for CI, e2e tests and releases',
    ]),
  });

  if (templateData.packageManagerName === 'yarn') {
    await execPostScaffoldFunction(configureYarn, root, templateData.packageManagerVersion);
  }

  await execPostScaffoldFunction(prettifyFiles, { targetPath: root });

  output.addHorizontalLine('gray');

  printMonorepoCreatedMessage({ templateData, root });
}

/**
 * Adds a plugin to the monorepo the command runs in. Plugins live in plugins/<plugin-id>, sharing the root
 * .config, CI and Grafana.
 */
async function generateMonorepoPlugin({
  templateData,
  monorepoRoot,
}: {
  templateData: TemplateData;
  monorepoRoot: string;
}) {
  exitIfYarnClassic(templateData);

  let generation;
  try {
    const monorepoTemplateData = { ...templateData, isMonorepo: true };
    generation = planMonorepoGeneration({
      templateData: monorepoTemplateData,
      // Rendered relative to the plugin root, then placed into the monorepo.
      actions: getTemplateActions({ templateData: monorepoTemplateData, exportPath: '' }),
      monorepoRoot,
    });
  } catch (error) {
    output.error({
      title: 'Aborting plugin scaffold.',
      body: [error instanceof Error ? error.message : String(error)],
    });
    process.exit(1);
  }

  const { root, pluginDir, files } = generation;
  await writeFiles(root, files);

  output.success({
    title: 'Scaffolding plugin...',
    body: output.statusList('success', [
      `Scaffolded ${templateData.pluginId} ${templateData.pluginType} plugin in ${pluginDir} ${
        templateData.hasBackend ? '(with Go backend)' : ''
      }`,
      'Added provisioning and the plugin to the shared Grafana development server (Docker)',
    ]),
  });

  if (templateData.hasBackend) {
    await execPostScaffoldFunction(updateGoSdkAndModules, path.join(root, pluginDir));
  }

  await execPostScaffoldFunction(prettifyFiles, { targetPath: root });

  output.addHorizontalLine('gray');

  printMonorepoSuccessMessage({ templateData, root, pluginDir });
}

type TemplateAction = {
  templateFile: string;
  path: string;
  data: TemplateData;
};

export function getTemplateActions({ exportPath, templateData }: { exportPath: string; templateData: any }) {
  const commonActions = getActionsForTemplateFolder({
    folderPath: TEMPLATE_PATHS.common,
    exportPath,
    templateData,
  });

  // Copy over files from the plugin type specific folder, e.g. "templates/app" for "app" plugins ("app" | "panel" | "datasource").
  const pluginTypeSpecificActions = getActionsForTemplateFolder({
    folderPath: TEMPLATE_PATHS[templateData.pluginType],
    exportPath,
    templateData,
  });

  // Copy over backend-specific files (if selected)
  const backendFolderPath = templateData.isAppType ? TEMPLATE_PATHS.backendApp : TEMPLATE_PATHS.backend;
  const backendActions = templateData.hasBackend
    ? getActionsForTemplateFolder({ folderPath: backendFolderPath, exportPath, templateData })
    : [];

  // Common, pluginType and backend actions can contain different templates for the same destination.
  // This filtering removes the duplicate file additions to make sure the correct template is scaffolded.
  // Note that the order is reversed so backend > pluginType > common
  const pluginActions = [...backendActions, ...pluginTypeSpecificActions, ...commonActions].reduce<TemplateAction[]>(
    (acc, file) => {
      const actionExists = acc.find((f) => f.path === file.path);
      // return early to prevent duplicate file additions
      if (actionExists) {
        return acc;
      }
      acc.push(file);
      return acc;
    },
    []
  );

  // Copy over Github workflow files
  const ciWorkflowActions = getActionsForTemplateFolder({
    folderPath: TEMPLATE_PATHS.ciWorkflows,
    exportPath: path.join(exportPath, '.github'),
    templateData,
  });

  return [...pluginActions, ...ciWorkflowActions];
}

export function getActionsForTemplateFolder({
  folderPath,
  exportPath,
  templateData,
}: {
  folderPath: string;
  exportPath: string;
  templateData: TemplateData;
}) {
  let files = glob.sync(`${folderPath}/**`, { dot: true });

  // If the user selected yarn as their package manager, filter out npmrc file from templates since it's only needed for npm/pnpm.
  if (templateData.packageManagerName === 'yarn') {
    files = files.filter((file) => path.basename(file) !== 'npmrc');
  }

  // pnpm declares workspaces in pnpm-workspace.yaml, npm and yarn use the "workspaces" field in package.json.
  if (templateData.packageManagerName !== 'pnpm') {
    files = files.filter((file) => path.basename(file) !== 'pnpm-workspace.yaml');
  }

  // new plugins always use webpack. the rspack templates are only rendered by `add rspack`
  files = files.filter((file) => !file.includes('rspack'));

  function getFileExportPath(f: string) {
    return path.relative(folderPath, path.dirname(f));
  }

  return files.filter(isFile).map<TemplateAction>((f) => ({
    templateFile: f,
    // The target path where the compiled template is saved to
    path: path.join(exportPath, getFileExportPath(f), getExportFileName(f)),
    data: {
      ...EXTRA_TEMPLATE_VARIABLES,
      ...templateData,
    },
  }));
}

async function generateFiles({ actions }: { actions: any[] }) {
  const failures = [];
  for (const action of actions) {
    try {
      const rootDir = path.dirname(action.path);
      const pathExists = await directoryExists(rootDir);
      if (!pathExists) {
        await mkdir(rootDir, { recursive: true });
      }

      const rendered = renderTemplateFromFile(action.templateFile, action.data);
      await writeFile(action.path, rendered);
    } catch (error) {
      let message;
      if (error instanceof Error) {
        message = error.message;
      } else {
        message = String(error);
      }
      failures.push({
        path: action.path,
        error: message,
      });
    }
  }
  return failures;
}

type AsyncFunction<T> = (...args: any[]) => Promise<T>;

async function execPostScaffoldFunction<T>(fn: AsyncFunction<T>, ...args: Parameters<AsyncFunction<T>>) {
  try {
    const resultMsg = await fn.apply(undefined, args);
    if (resultMsg) {
      console.log(`${styleText(['green'], '✔︎')} ${resultMsg}`);
    }
  } catch (error) {
    if (error instanceof Error) {
      output.error({
        title: 'An error occurred while executing a post-scaffold function.',
        body: [error.message],
      });
    }
  }
}

const provisioningMsg = {
  [PLUGIN_TYPES.app]: 'Set up provisioning for app',
  [PLUGIN_TYPES.datasource]: 'Set up provisioning for data source instance',
  [PLUGIN_TYPES.panel]: 'Set up provisioning for basic dashboard and TestData data source instance',
  [PLUGIN_TYPES.scenes]: 'Set up provisioning for app and TestData data source instance',
};
