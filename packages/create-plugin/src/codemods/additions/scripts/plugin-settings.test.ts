import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { Context } from '../../context.js';
import pluginSettings from './plugin-settings.js';

function context() {
  const ctx = new Context('/virtual');
  ctx.addFile('src/plugin.json', JSON.stringify({ type: 'app', id: 'test-app' }));
  ctx.addFile('src/schema/v0alpha1.json', JSON.stringify({ settings: { spec: { type: 'object' } } }));
  ctx.addFile('package.json', JSON.stringify({ scripts: {} }));
  return ctx;
}

describe('plugin-settings addition', () => {
  it('scaffolds a repeatable script and is idempotent', () => {
    const ctx = context();
    pluginSettings(ctx);
    expect(ctx.getFile('.config/plugin-settings/generate-settings.mjs')).toContain('generate:settings');
    expect(JSON.parse(ctx.getFile('package.json')!).scripts['generate:settings']).toBe('node ./.config/plugin-settings/generate-settings.mjs');
    const changes = JSON.stringify(ctx.listChanges());
    pluginSettings(ctx);
    expect(JSON.stringify(ctx.listChanges())).toBe(changes);
  });

  it('rejects conflicting scripts before staging any changes', () => {
    const ctx = context();
    ctx.updateFile('package.json', JSON.stringify({ scripts: { 'generate:settings': 'custom command' } }));
    const changes = JSON.stringify(ctx.listChanges());
    expect(() => pluginSettings(ctx)).toThrow('different generate:settings script');
    expect(JSON.stringify(ctx.listChanges())).toBe(changes);
    expect(ctx.doesFileExist('.config/plugin-settings/generate-settings.mjs')).toBe(false);
  });

  it('rejects conflicting generator files before staging any changes', () => {
    const ctx = context();
    ctx.addFile('.config/plugin-settings/generate-settings.mjs', 'custom generator');
    const changes = JSON.stringify(ctx.listChanges());
    expect(() => pluginSettings(ctx)).toThrow('already exists and differs from the generated script');
    expect(JSON.stringify(ctx.listChanges())).toBe(changes);
    expect(JSON.parse(ctx.getFile('package.json')!).scripts['generate:settings']).toBeUndefined();
  });

  it('rejects non-app plugins and missing schemas', () => {
    const ctx = context();
    ctx.updateFile('src/plugin.json', JSON.stringify({ type: 'datasource', id: 'test' }));
    expect(() => pluginSettings(ctx)).toThrow('requires an app plugin');
    ctx.updateFile('src/plugin.json', JSON.stringify({ type: 'app', id: 'test' }));
    ctx.deleteFile('src/schema/v0alpha1.json');
    expect(() => pluginSettings(ctx)).toThrow('v0alpha1.json is missing');
  });

  it('generates typed readers and protects non-generated output', () => {
    const dir = mkdtempSync(join(tmpdir(), 'settings-typegen-'));
    try {
      const ctx = context();
      pluginSettings(ctx);
      mkdirSync(join(dir, 'src/schema'), { recursive: true });
      writeFileSync(join(dir, 'src/plugin.json'), ctx.getFile('src/plugin.json')!);
      const schema = { settings: { secureValues: [{ key: 'password' }], spec: {
        type: 'object', required: ['name', 'password'], additionalProperties: false,
        properties: {
          name: { type: 'string' }, password: { type: 'string', writeOnly: true },
          nested: { type: 'object', required: ['count'], properties: { count: { type: 'integer' } }, additionalProperties: { type: 'boolean' } },
          choices: { type: 'array', items: { oneOf: [{ const: 'a' }, { const: 'b' }] } },
        },
      } } };
      writeFileSync(join(dir, 'src/schema/v0alpha1.json'), JSON.stringify(schema));
      const generator = join(dir, 'generate.mjs');
      writeFileSync(generator, ctx.getFile('.config/plugin-settings/generate-settings.mjs')!);
      const run = () => spawnSync(process.execPath, [generator], { cwd: dir, encoding: 'utf8' });
      expect(run().status).toBe(0);
      const output = join(dir, 'src/generated/pluginSettings.ts');
      const generated = readFileSync(output, 'utf8');
      expect(generated).toContain('"name": string;');
      expect(generated).not.toContain('"password": string;');
      expect(generated).toContain('PluginSecureKey = "password"');
      expect(generated).toContain('"count": number;');
      expect(generated).toContain('[key: string]: boolean | number;');
      expect(generated).toContain('Array<"a" | "b">');
      expect(generated).toContain('getRuntimePluginSettings<PluginJsonData>("test-app", showErrorAlert)');
      expect(generated).toContain('useRuntimePluginSettings<PluginJsonData>("test-app")');
      expect(run().status).toBe(0);
      writeFileSync(output, 'user code');
      const failed = run();
      expect(failed.status).not.toBe(0);
      expect(failed.stderr).toContain('Refusing to overwrite');
      expect(readFileSync(output, 'utf8')).toBe('user code');
      writeFileSync(join(dir, 'src/schema/v0alpha1.json'), '{}');
      expect(run().stderr).toContain('settings.spec');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('standalone generate-settings command (built CLI)', () => {
  it('generates readers from explicit monorepo paths and protects user files', () => {
    const dir = mkdtempSync(join(tmpdir(), 'settings-cli-'));
    try {
      const cli = fileURLToPath(new URL('../../../../dist/bin/run.js', import.meta.url));
      mkdirSync(join(dir, 'plugins/example/schema'), { recursive: true });
      const schema = join(dir, 'plugins/example/schema/settings.json');
      const plugin = join(dir, 'plugins/example/plugin.json');
      const output = join(dir, 'plugins/example/generated/settings.ts');
      writeFileSync(schema, JSON.stringify({ settings: { secureValues: [{ key: 'token' }], spec: {
        type: 'object', additionalProperties: false, properties: { endpoint: { type: 'string' }, token: { type: 'string' } },
      } } }));
      writeFileSync(plugin, JSON.stringify({ type: 'app', id: 'example-app' }));
      const run = (...args: string[]) => spawnSync(process.execPath, [cli, 'generate-settings', ...args], { cwd: dir, encoding: 'utf8' });
      const args = ['--schema', 'plugins/example/schema/settings.json', '--plugin-id', 'explicit-app', '--output', output];
      expect(run(...args).status).toBe(0);
      const generated = readFileSync(output, 'utf8');
      expect(generated).toContain('"endpoint"?: string;');
      expect(generated).not.toContain('"token"?: string;');
      expect(generated).toContain('PluginSecureKey = "token"');
      expect(generated).toContain('getRuntimePluginSettings<PluginJsonData>("explicit-app", showErrorAlert)');
      expect(generated).toContain('useRuntimePluginSettings<PluginJsonData>("explicit-app")');
      expect(run('--schema', schema, '--plugin-json', 'plugins/example/plugin.json', '--output', output).status).toBe(0);
      expect(readFileSync(output, 'utf8')).toContain('useRuntimePluginSettings<PluginJsonData>("example-app")');
      writeFileSync(output, 'user code');
      const failed = run(...args);
      expect(failed.status).not.toBe(0);
      expect(failed.stderr).toContain('Refusing to overwrite');
      expect(readFileSync(output, 'utf8')).toBe('user code');
      expect(run('--schema', schema, '--output', output).status).not.toBe(0);
      expect(run('--schema', schema, '--output', output, '--plugin-id', 'x', '--plugin-json', plugin).status).not.toBe(0);
      expect(run('--schema', 'missing.json', '--output', output, '--plugin-id', 'x').stderr).toContain('Cannot read');
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
