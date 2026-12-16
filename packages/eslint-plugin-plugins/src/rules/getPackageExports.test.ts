import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { execSync } from 'child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { downloadPackages, getPackageExports, getUIVersionFromRuntimeDependencies } from './getPackageExports';

vi.mock('child_process', () => ({ execSync: vi.fn() }));

const mockedExecSync = vi.mocked(execSync);

function mockNpm({ view }: { view: string | Error }) {
  mockedExecSync.mockImplementation((command: string) => {
    if (command.startsWith('npm view')) {
      if (view instanceof Error) {
        throw view;
      }
      return view;
    }
    return '';
  });
}

function getInstallCommand() {
  const commands = mockedExecSync.mock.calls.map(([command]) => String(command));
  return commands.find((command) => command.startsWith('npm install'));
}

describe('getUIVersionFromRuntimeDependencies', () => {
  it.each([
    { range: '13.4.0', expected: '13.4.0' },
    { range: '^100.2.0', expected: '100.2.0' },
    { range: '~100.2.0', expected: '100.2.0' },
    { range: '>=100.2.0 <101.0.0', expected: '100.2.0' },
    { range: '100.2.0-123456', expected: '100.2.0-123456' },
  ])('should use the lowest version of $range', ({ range, expected }) => {
    expect(getUIVersionFromRuntimeDependencies({ '@grafana/ui': range })).toBe(expected);
  });

  it.each([
    { name: 'no dependencies', dependencies: undefined },
    { name: 'null dependencies', dependencies: null },
    { name: 'an array of dependencies', dependencies: [{ '@grafana/ui': '100.0.0' }] },
    { name: 'no @grafana/ui dependency', dependencies: { '@grafana/data': '13.4.0' } },
    { name: 'a non-string range', dependencies: { '@grafana/ui': 100 } },
    { name: 'an unresolvable range', dependencies: { '@grafana/ui': 'workspace:^' } },
  ])('should return undefined for $name', ({ dependencies }) => {
    expect(getUIVersionFromRuntimeDependencies(dependencies)).toBeUndefined();
  });
});

describe('downloadPackages', () => {
  let tempDir: string;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    mockedExecSync.mockReset();
    tempDir = mkdtempSync(join(tmpdir(), 'gf-eslint-plugin-test-'));
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('should install the @grafana/ui version that the Grafana release depends on', () => {
    mockNpm({ view: JSON.stringify({ '@grafana/ui': '^100.2.0', '@grafana/data': '14.0.0' }) });

    downloadPackages(tempDir, '14.0.0');

    expect(mockedExecSync).toHaveBeenCalledWith(
      'npm view @grafana/runtime@14.0.0 dependencies --json',
      expect.objectContaining({ cwd: tempDir })
    );
    expect(mockedExecSync).toHaveBeenCalledWith(
      expect.stringMatching(/^npm install /),
      expect.objectContaining({ cwd: tempDir })
    );
    expect(getInstallCommand()).toContain(
      'npm install @grafana/data@14.0.0 @grafana/ui@100.2.0 @grafana/runtime@14.0.0 '
    );
  });

  it('should install the same version of all packages when the dependency is the Grafana version', () => {
    mockNpm({ view: JSON.stringify({ '@grafana/ui': '13.4.0' }) });

    downloadPackages(tempDir, '13.4.0');

    expect(getInstallCommand()).toContain(
      'npm install @grafana/data@13.4.0 @grafana/ui@13.4.0 @grafana/runtime@13.4.0 '
    );
  });

  it.each([
    { name: 'the dependency is missing', view: JSON.stringify({ '@grafana/data': '13.4.0' }) },
    { name: 'the output is empty', view: '' },
    { name: 'the output is not JSON', view: 'not json' },
    { name: 'the lookup fails', view: new Error('E404') },
  ])('should use the Grafana version for @grafana/ui when $name', ({ view }) => {
    mockNpm({ view });

    downloadPackages(tempDir, '13.4.0');

    expect(getInstallCommand()).toContain(
      'npm install @grafana/data@13.4.0 @grafana/ui@13.4.0 @grafana/runtime@13.4.0 '
    );
  });

  it('should not look up the @grafana/ui version for Grafana versions older than 9.2.0', () => {
    mockNpm({ view: new Error('should not be called') });

    downloadPackages(tempDir, '9.1.0');

    expect(mockedExecSync).toHaveBeenCalledTimes(1);
    expect(getInstallCommand()).toContain('npm install @grafana/data@9.1.0 @grafana/ui@9.1.0 @grafana/runtime@9.1.0 ');
  });
});

describe('getPackageExports', () => {
  const version = '99.0.0-import-is-compatible-test';
  let cacheRoot: string;
  let cacheDir: string;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    mockedExecSync.mockReset();
    cacheRoot = mkdtempSync(join(tmpdir(), 'gf-eslint-plugin-test-'));
    cacheDir = join(cacheRoot, `gf-eslint-plugin-compatible-${version}`);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(cacheRoot, { recursive: true, force: true });
  });

  function getInstallCount() {
    return mockedExecSync.mock.calls.filter(([command]) => String(command).startsWith('npm install')).length;
  }

  it('should not leave a download behind when it fails', () => {
    mockedExecSync.mockImplementation((command: string) => {
      if (command.startsWith('npm install')) {
        throw new Error('ETARGET');
      }
      return '{}';
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('ETARGET');
    expect(readdirSync(cacheRoot)).toEqual([]);
  });

  it('should keep the previous directory when a download fails', () => {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(join(cacheDir, 'stale-file'), '');
    mockedExecSync.mockImplementation((command: string) => {
      if (command.startsWith('npm install')) {
        throw new Error('ETARGET');
      }
      return '{}';
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('ETARGET');
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-${version}`]);
    expect(existsSync(join(cacheDir, '.download-complete'))).toBe(false);
  });

  it('should replace a directory that has no completion marker', () => {
    mkdirSync(join(cacheDir, 'node_modules'), { recursive: true });
    writeFileSync(join(cacheDir, 'stale-file'), '');
    mockNpm({ view: '{}' });

    // The mocked install writes no packages, so reading the exports fails after the download.
    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(getInstallCount()).toBe(1);
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-${version}`]);
    expect(existsSync(join(cacheDir, 'stale-file'))).toBe(false);
    expect(existsSync(join(cacheDir, '.download-complete'))).toBe(true);
  });

  it('should keep a directory that another process completed during the download', () => {
    mockedExecSync.mockImplementation((command: string) => {
      if (command.startsWith('npm install')) {
        mkdirSync(cacheDir, { recursive: true });
        writeFileSync(join(cacheDir, 'other-process'), '');
        writeFileSync(join(cacheDir, '.download-complete'), '');
      }
      return '{}';
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(existsSync(join(cacheDir, 'other-process'))).toBe(true);
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-${version}`]);
  });

  it('should not download again when the directory has a completion marker', () => {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(join(cacheDir, '.download-complete'), '');
    mockNpm({ view: '{}' });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(mockedExecSync).not.toHaveBeenCalled();
  });
});
