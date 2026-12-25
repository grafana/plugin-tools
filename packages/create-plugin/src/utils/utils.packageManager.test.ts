import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { findUpSync } from '@libs/find-up';
import { dirSync } from 'tmp';
import { vi } from 'vitest';
import { getPackageManagerWithFallback } from './utils.packageManager.js';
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
