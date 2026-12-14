import type { RuleRunner } from '../types.js';
import { checkAssets } from './assets.js';
import { checkContentLength } from './content-length.js';
import { checkCrossFile } from './cross-file.js';
import { checkDocsPathSetting, checkFilesystem } from './filesystem.js';
import { checkFrontmatter } from './frontmatter.js';
import { checkDistManifest } from './dist.js';
import { checkManifest, checkManifestSize } from './manifest.js';
import { checkMarkdown } from './markdown.js';
import { checkRequiredPages } from './required-pages.js';
import { checkRequiredSections } from './required-sections.js';
import { checkSnippets } from './snippets.js';
import { checkStubContent } from './stub-content.js';
import { checkWritingStyle } from './style.js';

export const allRules: RuleRunner[] = [
  checkDocsPathSetting,
  checkFilesystem,
  checkRequiredPages,
  checkRequiredSections,
  checkFrontmatter,
  checkAssets,
  checkMarkdown,
  checkStubContent,
  checkContentLength,
  checkSnippets,
  checkCrossFile,
  checkManifest,
  checkManifestSize,
  checkDistManifest,
  // last, so writing-style advice renders below the findings an author has to act on
  checkWritingStyle,
];
