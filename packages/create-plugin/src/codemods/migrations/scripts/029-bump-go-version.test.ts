import { describe, expect, it } from 'vitest';
import { Context } from '../../context.js';
import migrate from './029-bump-go-version.js';

const DOCKERFILE_PATH = '.config/Dockerfile';

function dockerfileWith(goVersionLine: string): string {
  return `ARG development=false
${goVersionLine}
ARG GO_ARCH=\${TARGETARCH:-amd64}

RUN echo "keep go\${GO_VERSION}"
`;
}

function createContext(dockerfile = dockerfileWith('ARG GO_VERSION=1.21.6')): Context {
  const context = new Context('/virtual');
  context.addFile(DOCKERFILE_PATH, dockerfile);
  return context;
}

describe('029-bump-go-version', () => {
  it.each(['1.21.6', '1.22', '1.27.4'])('should raise Go %s to the new default', (version) => {
    const context = migrate(createContext(dockerfileWith(`ARG GO_VERSION=${version}`)));

    expect(context.getFile(DOCKERFILE_PATH)).toBe(dockerfileWith('ARG GO_VERSION=1.27.5'));
  });

  it.each([
    'ARG GO_VERSION=1.27.5',
    'ARG GO_VERSION=1.28.0',
    'ARG GO_VERSION=2.0',
    'ARG GO_VERSION=1.28rc1',
    'ARG GO_VERSION="1.21.6"',
    'ARG GO_VERSION=${CUSTOM_GO_VERSION}',
    'ARG GO_VERSION',
  ])('should keep "%s"', (line) => {
    const context = migrate(createContext(dockerfileWith(line)));

    expect(context.getFile(DOCKERFILE_PATH)).toBe(dockerfileWith(line));
  });

  it('should preserve CRLF line endings', () => {
    const dockerfile = dockerfileWith('ARG GO_VERSION=1.21.6').replaceAll('\n', '\r\n');

    const context = migrate(createContext(dockerfile));

    expect(context.getFile(DOCKERFILE_PATH)).toBe(dockerfile.replace('1.21.6', '1.27.5'));
  });

  it('should not change plugins without a backend', () => {
    const dockerfile = 'ARG development=false\n';

    const context = migrate(createContext(dockerfile));

    expect(context.getFile(DOCKERFILE_PATH)).toBe(dockerfile);
  });

  it('should skip a missing Dockerfile', () => {
    expect(migrate(new Context('/virtual')).hasChanges()).toBe(false);
  });

  it('should be idempotent', async () => {
    await expect(migrate).toBeIdempotent(createContext());
  });
});
