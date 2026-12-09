const MAX_LENGTH = 214;
const RESERVED_NAMES = ['node_modules', 'favicon.ico'];
// The name is the directory, the package.json name of the root and, for yarn, an argument in a script.
const VALID_NAME = /^[a-z0-9][a-z0-9._-]*$/;

/**
 * The reason a monorepo name can't be used, or undefined if it can.
 */
export function getMonorepoNameError(name: string): string | undefined {
  if (name.trim() === '') {
    return 'Enter a name for the monorepo.';
  }
  if (name.length > MAX_LENGTH) {
    return `The monorepo name can't be longer than ${MAX_LENGTH} characters.`;
  }
  if (RESERVED_NAMES.includes(name)) {
    return `"${name}" is reserved. Choose another monorepo name.`;
  }
  if (!VALID_NAME.test(name)) {
    return `Use lowercase letters, numbers, hyphens, underscores and dots, and start with a letter or number. The monorepo name is the directory name and the root package name, so it can't contain spaces or path separators, like "${name}".`;
  }

  return undefined;
}

/**
 * Takes the name from the --monorepo-name flag when it is passed, and asks for it otherwise.
 * A flag value that can't be used throws rather than silently falling back to the prompt.
 */
export async function resolveMonorepoName(flag: unknown, prompt: () => Promise<string>): Promise<string> {
  if (flag === undefined) {
    return prompt();
  }

  const name = String(flag).trim();
  const error = getMonorepoNameError(name);
  if (error) {
    throw new Error(`Invalid monorepo name "${name}". ${error}`);
  }

  return name;
}
