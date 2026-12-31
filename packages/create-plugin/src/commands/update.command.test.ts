import { vi } from 'vitest';

import { spawnSync } from 'node:child_process';
import { update } from './update.command.js';
import { getMigrationsToRun, isUpToDate, runMigrations } from '../codemods/migrations/manager.js';
import { getConfig } from '../utils/utils.config.js';
import { output } from '../utils/utils.console.js';

vi.mock('../utils/utils.checks.js', () => ({ performPreCodemodChecks: vi.fn() }));
vi.mock('../utils/utils.config.js', () => ({ getConfig: vi.fn(() => ({ version: '7.0.0', features: {} })) }));
vi.mock('../utils/utils.console.js', () => ({
  output: { log: vi.fn(), success: vi.fn(), error: vi.fn(), warning: vi.fn() },
}));
vi.mock('node:child_process', () => ({ spawnSync: vi.fn() }));
vi.mock('../utils/utils.packageManager.js', () => ({
  getPackageManagerWithFallback: () => ({ packageManagerName: 'npm', packageManagerVersion: '11.0.0' }),
  getPackageManagerExecCmd: () => 'npx -y @grafana/create-plugin',
  getPackageManagerSilentInstallCmd: () => 'npm install --silent',
}));
vi.mock('../codemods/migrations/manager.js', () => ({
  getMigrationsToRun: vi.fn(() => []),
  isUpToDate: vi.fn(() => false),
  runMigrations: vi.fn(),
}));

describe('update', () => {
  let exitSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    exitSpy = vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
      throw new Error(`process.exit(${code})`);
    }) as typeof process.exit);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    // a test that sets a failing exit code must not make the test run itself exit non-zero
    process.exitCode = undefined;
  });

  it('returns without exiting when the plugin is up to date', async () => {
    vi.mocked(isUpToDate).mockReturnValueOnce(true);

    await expect(update({ _: ['update'] })).resolves.toBeUndefined();
    expect(exitSpy).not.toHaveBeenCalled();
    expect(runMigrations).not.toHaveBeenCalled();
  });

  it('returns without exiting when there are no migrations to run', async () => {
    vi.mocked(getMigrationsToRun).mockReturnValueOnce([]);

    await expect(update({ _: ['update'] })).resolves.toBeUndefined();
    expect(exitSpy).not.toHaveBeenCalled();
    expect(runMigrations).not.toHaveBeenCalled();
  });

  it('returns without exiting when the migrations changed nothing', async () => {
    vi.mocked(getMigrationsToRun).mockReturnValueOnce([{ name: 'm', version: '8.0.0' } as never]);
    vi.mocked(runMigrations).mockResolvedValueOnce(false);

    await expect(update({ _: ['update'] })).resolves.toBeUndefined();
    expect(exitSpy).not.toHaveBeenCalled();
    expect(output.success).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
  });

  it('reports the failure, sets a failing exit code and returns when a migration throws', async () => {
    vi.mocked(getMigrationsToRun).mockReturnValueOnce([{ name: 'm', version: '8.0.0' } as never]);
    vi.mocked(runMigrations).mockRejectedValueOnce(new Error('boom'));

    await expect(update({ _: ['update'] })).resolves.toBeUndefined();
    expect(exitSpy).not.toHaveBeenCalled();
    expect(output.error).toHaveBeenCalledWith(expect.objectContaining({ title: 'Update failed', body: ['boom'] }));
    expect(process.exitCode).toBe(1);
  });

  it('sets a failing exit code and skips the migrations when the legacy update fails', async () => {
    vi.mocked(getConfig).mockReturnValueOnce({ version: '5.0.0', features: {} });
    vi.mocked(spawnSync).mockReturnValueOnce({ status: 1, stderr: Buffer.from('legacy failed') } as never);

    await expect(update({ _: ['update'] })).resolves.toBeUndefined();
    expect(exitSpy).not.toHaveBeenCalled();
    expect(runMigrations).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });
});
