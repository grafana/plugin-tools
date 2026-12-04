import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { findUpSync } from '@libs/find-up';
import { dirSync } from 'tmp';
import { vi } from 'vitest';
import {
  getPackageManagerExecCmd,
  getPackageManagerInstallCmd,
  getPackageManagerSilentInstallCmd,
  getPackageManagerWithFallback,
} from './utils.packageManager.js';
import { getPackageJson } from './utils.packagejson.js';

vi.mock(import('./utils.packagejson.js'), () => ({
  getPackageJson: vi.fn(),
}));

vi.mock(import('@libs/find-up'), () => ({
  findUpSync: vi.fn(() => undefined),
}));

vi.mock(import('node:child_process'), async (importOriginal) => ({
  ...(await importOriginal()),
  spawnSync: vi.fn(),
}));

const tmpObj = dirSync({ unsafeCleanup: true });

afterAll(() => {
  tmpObj.removeCallback();
});

describe('getPackageManagerWithFallback', () => {
  it('reads the packageManager field', () => {
    vi.mocked(getPackageJson).mockReturnValue({ packageManager: 'pnpm@10.4.1' } as never);
    expect(getPackageManagerWithFallback()).toEqual({ packageManagerName: 'pnpm', packageManagerVersion: '10.4.1' });
  });

  it('ignores a packageManager field without a version', () => {
    vi.mocked(getPackageJson).mockReturnValue({ packageManager: 'yarn' } as never);
    expect(getPackageManagerWithFallback()).toEqual({ packageManagerName: 'npm', packageManagerVersion: '10.9.0' });
  });

  it('falls back to the lockfile when the root has no package.json', () => {
    // tmpObj has no package.json, so reading it must be skipped rather than throw
    vi.mocked(getPackageJson).mockClear();
    vi.mocked(findUpSync).mockReturnValueOnce(path.join(tmpObj.name, 'pnpm-lock.yaml'));
    vi.mocked(spawnSync).mockReturnValueOnce({ stdout: Buffer.from('10.4.1\n') } as never);

    expect(getPackageManagerWithFallback(tmpObj.name)).toEqual({
      packageManagerName: 'pnpm',
      packageManagerVersion: '10.4.1',
    });
    expect(getPackageJson).not.toHaveBeenCalled();
  });
});

// A yarn whose version can't be read (for example when yarn isn't on the PATH) is treated as a modern yarn,
// because yarn 1 is no longer supported for new plugins.
describe('yarn commands for versions that cannot be compared', () => {
  it.each(['', 'not-a-version'])('uses the modern yarn commands for version %j', (version) => {
    expect(getPackageManagerInstallCmd('yarn', version)).toBe('yarn install --immutable');
    expect(getPackageManagerExecCmd('yarn', version)).toBe('yarn dlx @grafana/create-plugin');
    expect(getPackageManagerSilentInstallCmd('yarn', version)).toBe('yarn install --mode update-lockfile --silent');
  });

  it('still uses the classic yarn commands for yarn 1', () => {
    expect(getPackageManagerInstallCmd('yarn', '1.22.22')).toBe('yarn install --immutable --prefer-offline');
    expect(getPackageManagerExecCmd('yarn', '1.22.22')).toBe('npx -y @grafana/create-plugin');
  });
});
