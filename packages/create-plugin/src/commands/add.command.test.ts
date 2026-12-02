import { vi } from 'vitest';

import { runCodemod } from '../codemods/runner.js';
import { output } from '../utils/utils.console.js';
import { resolveProject } from '../utils/utils.project.js';
import { add } from './add.command.js';

// No built-in plugin-scoped addition supports monorepos yet, so the --plugin targeting needs a stand-in.
vi.mock('../codemods/additions/additions.js', async (importOriginal) => {
  const original: typeof import('../codemods/additions/additions.js') = await importOriginal();
  const pluginScoped = {
    name: 'plugin-scoped-thing',
    description: '',
    scriptPath: 'plugin-scoped-thing.js',
    scope: 'plugin' as const,
    supportsMonorepo: true,
  };
  return { ...original, default: [...original.default, pluginScoped] };
});
vi.mock('../codemods/runner.js', () => ({ runCodemod: vi.fn() }));
vi.mock('../codemods/agentic/index.js', () => ({
  prepareAgenticAddition: vi.fn().mockResolvedValue(undefined),
  buildAdditionTodosWarning: vi.fn(),
  runAgenticStep: vi.fn(),
}));
vi.mock('../utils/utils.checks.js', () => ({ performPreCodemodChecks: vi.fn() }));
vi.mock('../utils/utils.project.js', () => ({ resolveProject: vi.fn() }));
vi.mock('../utils/utils.console.js', () => ({
  output: { error: vi.fn(), warning: vi.fn(), success: vi.fn(), bulletList: vi.fn(), formatUrl: vi.fn() },
}));

const monorepo = {
  root: '/repo',
  kind: 'monorepo' as const,
  plugins: [
    { dir: 'plugins/a', id: 'myorg-a-panel' },
    { dir: 'plugins/b', id: 'myorg-b-app' },
  ],
};

// A repo-scoped addition that supports monorepos, so it runs once against every plugin.
const REPO_SCOPED_ADDITION = 'externalize-jsx-runtime';

describe('add command / running an addition', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(resolveProject).mockReturnValue(monorepo);
    vi.mocked(runCodemod).mockResolvedValue({ getMessage: () => undefined } as Awaited<ReturnType<typeof runCodemod>>);
    vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
      throw new Error(`process.exit(${code})`);
    }) as typeof process.exit);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('runs the addition against every plugin of the monorepo', async () => {
    await add({ _: ['add', REPO_SCOPED_ADDITION] });

    expect(runCodemod).toHaveBeenCalledWith(
      expect.objectContaining({ name: REPO_SCOPED_ADDITION }),
      {},
      expect.objectContaining({ root: '/repo', plugins: monorepo.plugins })
    );
  });

  it('keeps the CLI-only flags out of the options the addition receives', async () => {
    await add({ _: ['add', REPO_SCOPED_ADDITION], $0: 'create-plugin', yes: true, agent: false, someOption: 'value' });

    expect(runCodemod).toHaveBeenCalledWith(expect.anything(), { someOption: 'value' }, expect.anything());
  });

  it.each([
    ['directory', 'plugins/b'],
    ['plugin id', 'myorg-b-app'],
  ])('runs a plugin-scoped addition against only the plugin picked with --plugin <%s>', async (_kind, value) => {
    await add({ _: ['add', 'plugin-scoped-thing'], plugin: value });

    expect(runCodemod).toHaveBeenCalledWith(
      expect.anything(),
      {},
      expect.objectContaining({ plugins: [{ dir: 'plugins/b', id: 'myorg-b-app' }] })
    );
  });

  it('refuses --plugin for an addition that applies to every plugin', async () => {
    await expect(add({ _: ['add', REPO_SCOPED_ADDITION], plugin: 'plugins/a' })).rejects.toThrow('process.exit(1)');

    expect(runCodemod).not.toHaveBeenCalled();
    expect(output.error).toHaveBeenCalledWith(expect.objectContaining({ body: [expect.stringContaining('--plugin')] }));
  });

  it('refuses a bare --plugin instead of ignoring it', async () => {
    await expect(add({ _: ['add', REPO_SCOPED_ADDITION], plugin: '' })).rejects.toThrow('process.exit(1)');

    expect(runCodemod).not.toHaveBeenCalled();
    expect(output.error).toHaveBeenCalledWith(
      expect.objectContaining({ body: [expect.stringContaining('--plugin needs a plugin id')] })
    );
  });

  it('refuses an addition that does not support monorepos', async () => {
    await expect(add({ _: ['add', 'rspack'] })).rejects.toThrow('process.exit(1)');

    expect(runCodemod).not.toHaveBeenCalled();
    expect(output.error).toHaveBeenCalledWith(
      expect.objectContaining({ body: [expect.stringContaining('not supported in plugin monorepos')] })
    );
  });
});
