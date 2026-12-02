import { readFile, readdir } from 'node:fs/promises';
import type { Dirent } from 'node:fs';
import { join, relative } from 'node:path';
import { parseMarkdown, type SnippetValues } from '@grafana/plugin-docs-parser';
import { type Diagnostic, type ValidationInput, Rule } from '../types.js';
import { isInExcludedFolder, isMetaFile } from './utils.js';

export const MAX_CONTENT_LENGTH = 15000;

// a reader skips these, or opens them only when they want the detail
const SKIPPED_TAGS = new Set(['details', 'pre']);

// text on either side of one of these is never one word, even with no whitespace between them, as in `a<br>b`
const BLOCK_TAGS = new Set([
  'p',
  'li',
  'td',
  'th',
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'blockquote',
  'div',
  'br',
  'hr',
]);

interface HastNode {
  type: string;
  tagName?: string;
  value?: string;
  children?: HastNode[];
}

function collectText(node: HastNode, parts: string[]): void {
  if (node.type === 'text' && node.value !== undefined) {
    parts.push(node.value);
    return;
  }
  if (node.tagName && SKIPPED_TAGS.has(node.tagName)) {
    return;
  }
  for (const child of node.children ?? []) {
    collectText(child, parts);
  }
  if (node.tagName && BLOCK_TAGS.has(node.tagName)) {
    parts.push(' ');
  }
}

/**
 * Counts the characters a reader reads on a page: prose, lists, tables and callouts. Collapsed sections and code
 * blocks are left out, as are HTML comments, link addresses and image paths, which never show as text.
 */
export function countReadableCharacters(raw: string, snippetValues?: SnippetValues): number {
  const parts: string[] = [];
  collectText(parseMarkdown(raw, { snippetValues }).hast, parts);
  return parts.join('').replace(/\s+/g, ' ').trim().length;
}

/**
 * Checks that no page is so long that it is hard to read or to find an answer in:
 *
 * - `max-content-length`: a page with more than `MAX_CONTENT_LENGTH` characters of readable text.
 *
 * A warning, since a long page is not grounds to refuse a release.
 */
export async function checkContentLength(input: ValidationInput): Promise<Diagnostic[]> {
  const diagnostics: Diagnostic[] = [];

  let entries: Dirent[] = [];
  try {
    entries = await readdir(input.docsPath, { recursive: true, withFileTypes: true });
  } catch {
    return diagnostics;
  }

  const mdFiles = entries.filter(
    (e) =>
      e.isFile() &&
      e.name.endsWith('.md') &&
      !isMetaFile(e.name) &&
      !isInExcludedFolder(relative(input.docsPath, e.parentPath))
  );

  for (const file of mdFiles) {
    const relativePath = relative(input.docsPath, join(file.parentPath, file.name));
    let length: number;
    try {
      length = countReadableCharacters(await readFile(join(file.parentPath, file.name), 'utf-8'), input.snippetValues);
    } catch {
      // a page whose frontmatter does not parse is reported by the frontmatter rules
      continue;
    }

    if (length > MAX_CONTENT_LENGTH) {
      diagnostics.push({
        rule: Rule.MaxContentLength,
        severity: 'warning',
        file: relativePath,
        title: 'Page is very long',
        detail: `This page has ${length.toLocaleString('en-US')} characters of text outside code blocks and collapsible sections, over the ${MAX_CONTENT_LENGTH.toLocaleString('en-US')}-character guideline. Split it into pages that each cover one task, or move long examples into a collapsible <details> block.`,
      });
    }
  }

  return diagnostics;
}
