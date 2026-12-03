import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { ParsedArgs } from 'minimist';

export function generateSettings(argv: ParsedArgs): void {
  if (!argv.schema || !argv.output || (!argv['plugin-id'] && !argv['plugin-json'])) {
    console.error('Usage: create-plugin generate-settings --schema <path> --output <path> (--plugin-id <id> | --plugin-json <path>)');
    process.exitCode = 1;
    return;
  }

  const generator = fileURLToPath(new URL('../../templates/plugin-settings/generate-settings.mjs', import.meta.url));
  const commandIndex = process.argv.indexOf('generate-settings', 2);
  const result = spawnSync(process.execPath, [generator, ...process.argv.slice(commandIndex + 1)], { stdio: 'inherit' });
  if (result.error) {
    console.error(result.error.message);
  }
  process.exitCode = result.status ?? 1;
}
