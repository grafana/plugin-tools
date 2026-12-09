import { vi } from 'vitest';

import { getMonorepoNameError, resolveMonorepoName } from './monorepo-name.js';

describe('getMonorepoNameError', () => {
  it.each(['grafana-plugins', 'my.plugins', 'my_plugins', 'plugins2', 'a'])('accepts %s', (name) => {
    expect(getMonorepoNameError(name)).toBeUndefined();
  });

  it.each([
    ['an empty name', ''],
    ['a name of spaces', '   '],
    ['a name with a space', 'my plugins'],
    ['uppercase letters', 'MyPlugins'],
    ['a parent directory', '..'],
    ['a path out of the current directory', '../plugins'],
    ['a nested path', 'team/plugins'],
    ['a Windows path', 'team\\plugins'],
    ['a scoped name, which is not a directory name', '@myorg/plugins'],
    ['a leading dot', '.plugins'],
    ['a leading underscore', '_plugins'],
    ['a shell metacharacter', 'plugins;ls'],
    ['a reserved name', 'node_modules'],
    ['a name over 214 characters', 'a'.repeat(215)],
  ])('rejects %s', (_description, name) => {
    expect(getMonorepoNameError(name)).toEqual(expect.any(String));
  });

  it('says what a valid name looks like', () => {
    expect(getMonorepoNameError('My Plugins')).toMatch(/lowercase letters, numbers/);
  });
});

describe('resolveMonorepoName', () => {
  const prompt = vi.fn();

  beforeEach(() => {
    prompt.mockReset().mockResolvedValue('prompted-name');
  });

  it('asks for the name when the flag is not passed', async () => {
    await expect(resolveMonorepoName(undefined, prompt)).resolves.toBe('prompted-name');
  });

  it('uses the flag without asking, trimmed', async () => {
    await expect(resolveMonorepoName('  my-plugins  ', prompt)).resolves.toBe('my-plugins');
    expect(prompt).not.toHaveBeenCalled();
  });

  it.each(['../escape', 'a/b', '', '   ', 'My Plugins'])(
    'throws for the flag value %j instead of scaffolding',
    async (flag) => {
      await expect(resolveMonorepoName(flag, prompt)).rejects.toThrow(/monorepo name/i);
      expect(prompt).not.toHaveBeenCalled();
    }
  );
});
