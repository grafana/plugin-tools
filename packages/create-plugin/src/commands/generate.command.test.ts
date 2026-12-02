import { vi } from 'vitest';

import { output } from '../utils/utils.console.js';
import { checkGenerateLocation } from '../utils/utils.project.js';
import { promptUser } from './generate/prompt-user.js';
import { generate } from './generate.command.js';

vi.mock('../utils/utils.console.js', () => ({
  output: { error: vi.fn(), warning: vi.fn(), formatCode: (text: string) => text },
}));
vi.mock('../utils/utils.project.js', () => ({ checkGenerateLocation: vi.fn() }));
vi.mock('./generate/prompt-user.js', () => ({ promptUser: vi.fn() }));

const STOP_AFTER_GUARD = new Error('stop after the location guard');

describe('generate / location guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(process, 'exit').mockImplementation(((code?: number) => {
      throw new Error(`exit ${code}`);
    }) as never);
    vi.mocked(promptUser).mockRejectedValue(STOP_AFTER_GUARD);
    vi.mocked(checkGenerateLocation).mockReturnValue({
      error: { title: 'You are already inside a plugin.', body: ['Found /plugin/src/plugin.json.'] },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refuses to generate in a location that is not supported, and says how to override it', async () => {
    await expect(generate({ _: [] })).rejects.toThrow('exit 1');

    expect(output.error).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'You are already inside a plugin.',
        body: expect.arrayContaining([expect.stringContaining('--force')]),
      })
    );
    expect(promptUser).not.toHaveBeenCalled();
  });

  it('carries on past the guard when --force is passed', async () => {
    await expect(generate({ _: [], force: true })).rejects.toBe(STOP_AFTER_GUARD);

    expect(output.error).not.toHaveBeenCalled();
    expect(promptUser).toHaveBeenCalled();
  });
});
