import { readFileSync } from 'node:fs';
import type { Context } from '../../context.js';

const generatorPath = '.config/plugin-settings/generate-settings.mjs';

export default function pluginSettings(context: Context): Context {
  const pluginRaw = context.getFile('src/plugin.json');
  if (!pluginRaw) {
    throw new Error('Cannot generate plugin settings: src/plugin.json is missing.');
  }
  const plugin = JSON.parse(pluginRaw);
  if (plugin.type !== 'app' || typeof plugin.id !== 'string' || !plugin.id) {
    throw new Error('Plugin settings generation requires an app plugin with an id in src/plugin.json.');
  }
  const schema = context.getFile('src/schema/v0alpha1.json');
  if (!schema) {
    throw new Error('Cannot generate plugin settings: src/schema/v0alpha1.json is missing.');
  }
  JSON.parse(schema);
  const rawPackage = context.getFile('package.json');
  if (!rawPackage) {
    throw new Error('Cannot generate plugin settings: package.json is missing.');
  }
  const packageJson = JSON.parse(rawPackage);
  const command = `node ./${generatorPath}`;
  const template = new URL('../../../../templates/plugin-settings/generate-settings.mjs', import.meta.url);
  const generator = readFileSync(template, 'utf8');
  const existingGenerator = context.getFile(generatorPath);
  if (context.doesFileExist(generatorPath) && existingGenerator !== generator) {
    throw new Error(`Cannot generate plugin settings: ${generatorPath} already exists and differs from the generated script.`);
  }
  if (Object.hasOwn(packageJson.scripts ?? {}, 'generate:settings') && packageJson.scripts['generate:settings'] !== command) {
    throw new Error('Cannot generate plugin settings: package.json already has a different generate:settings script.');
  }
  if (!context.doesFileExist(generatorPath)) {
    context.addFile(generatorPath, generator);
  }
  if (!Object.hasOwn(packageJson.scripts ?? {}, 'generate:settings')) {
    packageJson.scripts = { ...packageJson.scripts, 'generate:settings': command };
    context.updateFile('package.json', JSON.stringify(packageJson, null, 2));
  }
  context.setMessage({
    level: 'success',
    title: 'Plugin settings generation is ready',
    body: ['Run your package manager’s generate:settings script to generate src/generated/pluginSettings.ts.'],
  });
  return context;
}
