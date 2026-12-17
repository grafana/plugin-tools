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

  it.each(['13.4.0', '12.1.0'])(
    'should install @grafana/ui at the Grafana version %s without a lookup, as releases up to 13.4.0 did',
    (version) => {
      mockNpm({ view: new Error('should not be called') });

      expect(downloadPackages(tempDir, version)).toBe(true);

      expect(mockedExecSync).toHaveBeenCalledTimes(1);
      expect(getInstallCommand()).toContain(
        `npm install @grafana/data@${version} @grafana/ui@${version} @grafana/runtime@${version} `
      );
    }
  );

  it.each([
    { name: 'the dependency is missing', view: JSON.stringify({ '@grafana/data': '14.0.0' }) },
    { name: 'the output is empty', view: '' },
    { name: 'the output is not JSON', view: 'not json' },
    { name: 'the lookup fails', view: new Error('E404') },
  ])('should leave out @grafana/ui with a warning, and report it, when $name after 13.4.0', ({ view }) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockNpm({ view });

    expect(downloadPackages(tempDir, '14.0.0')).toBe(false);

    expect(getInstallCommand()).toContain('npm install @grafana/data@14.0.0 @grafana/runtime@14.0.0 ');
    expect(getInstallCommand()).not.toContain('@grafana/ui');
    expect(warn).toHaveBeenCalledWith(
      'import-is-compatible: could not find which @grafana/ui version Grafana 14.0.0 includes, because ' +
        '`npm view @grafana/runtime@14.0.0` failed or lists no @grafana/ui dependency. ' +
        'Imports from @grafana/ui are not checked in this run.'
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
  const uiDependency = JSON.stringify({ '@grafana/ui': '^100.0.0' });
  let cacheRoot: string;
  let cacheDir: string;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    mockedExecSync.mockReset();
    cacheRoot = mkdtempSync(join(tmpdir(), 'gf-eslint-plugin-test-'));
    cacheDir = join(cacheRoot, `gf-eslint-plugin-compatible-v2-${version}`);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    rmSync(cacheRoot, { recursive: true, force: true });
  });

  function mockInstall(install: () => void) {
    mockedExecSync.mockImplementation((command: string) => {
      if (command.startsWith('npm install')) {
        install();
      }
      return uiDependency;
    });
  }

  it('should not leave a download behind when it fails', () => {
    mockInstall(() => {
      throw new Error('ETARGET');
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('ETARGET');
    expect(readdirSync(cacheRoot)).toEqual([]);
  });

  it('should mark a complete download and move it into place', () => {
    mockInstall(() => {});

    // The mocked install writes no packages, so reading the exports fails after the download.
    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-v2-${version}`]);
    expect(existsSync(join(cacheDir, '.download-complete'))).toBe(true);
  });

  it('should leave caches written by earlier versions of the rule untouched', () => {
    const oldCacheDir = join(cacheRoot, `gf-eslint-plugin-compatible-${version}`);
    mkdirSync(join(oldCacheDir, 'node_modules'), { recursive: true });
    mockInstall(() => {});

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(readdirSync(cacheRoot).sort()).toEqual([
      `gf-eslint-plugin-compatible-${version}`,
      `gf-eslint-plugin-compatible-v2-${version}`,
    ]);
    expect(readdirSync(oldCacheDir)).toEqual(['node_modules']);
  });

  it('should keep a directory that another process completed during the download', () => {
    mockInstall(() => {
      mkdirSync(cacheDir, { recursive: true });
      writeFileSync(join(cacheDir, 'other-process'), '');
      writeFileSync(join(cacheDir, '.download-complete'), '');
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(existsSync(join(cacheDir, 'other-process'))).toBe(true);
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-v2-${version}`]);
  });

  it('should never move or remove a directory it did not complete, and say how to fix it', () => {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(join(cacheDir, 'unknown-file'), '');
    mockInstall(() => {});

    expect(() => getPackageExports(version, cacheRoot)).toThrow(
      `Failed to move the downloaded Grafana packages to ${cacheDir}. Remove it and run ESLint again.`
    );
    expect(readdirSync(cacheDir)).toEqual(['unknown-file']);
    expect(readdirSync(cacheRoot)).toEqual([`gf-eslint-plugin-compatible-v2-${version}`]);
  });

  it('should not download again when the directory has a completion marker', () => {
    mkdirSync(cacheDir, { recursive: true });
    writeFileSync(join(cacheDir, '.download-complete'), '');
    mockInstall(() => {});

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    expect(mockedExecSync).not.toHaveBeenCalled();
  });

  it('should not cache a download without @grafana/ui, and remove it when the process exits', () => {
    const once = vi.spyOn(process, 'once');
    mockedExecSync.mockImplementation((command: string) => {
      if (command.startsWith('npm view')) {
        throw new Error('E404');
      }
      return '';
    });

    expect(() => getPackageExports(version, cacheRoot)).toThrow('Failed to get package export paths');
    const [downloadDir] = readdirSync(cacheRoot);
    expect(downloadDir).toMatch(new RegExp(`^gf-eslint-plugin-compatible-v2-${version}-download-`));

    const exitHandler = once.mock.calls.find(([event]) => event === 'exit')?.[1] as () => void;
    exitHandler();
    expect(readdirSync(cacheRoot)).toEqual([]);
  });
});
