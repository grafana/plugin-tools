import { gt } from 'semver';
import type { Context } from '../../context.js';
import { migrationsDebug } from '../../utils.js';

const DOCKERFILE_PATH = '.config/Dockerfile';
const GO_VERSION = '1.27.5';
// Only a plain version number. Quoted values, variables and pre-releases are left to the plugin author.
const LITERAL_GO_VERSION = /^(ARG GO_VERSION=)(\d+\.\d+(?:\.\d+)?)(?=[ \t]*\r?$)/gm;

export default function migrate(context: Context): Context {
  const dockerfile = context.doesFileExist(DOCKERFILE_PATH) ? context.getFile(DOCKERFILE_PATH) : undefined;

  if (!dockerfile) {
    migrationsDebug(`${DOCKERFILE_PATH} not found, skipping`);
    return context;
  }

  context.updateFile(DOCKERFILE_PATH, raiseGoVersion(dockerfile));

  return context;
}

function raiseGoVersion(dockerfile: string): string {
  return dockerfile.replace(LITERAL_GO_VERSION, (line, declaration: string, version: string) =>
    gt(GO_VERSION, toSemver(version)) ? `${declaration}${GO_VERSION}` : line
  );
}

function toSemver(version: string): string {
  return version.split('.').length === 2 ? `${version}.0` : version;
}
