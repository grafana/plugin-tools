import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parseMarkdown } from '@grafana/plugin-docs-parser';
import { type Diagnostic, type ValidationInput, Rule } from '../types.js';

/**
 * Sections that the `create-plugin` scaffold writes as fixed text. Keeping the same heading in every plugin
 * gives readers and agents the same section ID to link to or fetch, whatever the plugin.
 */
const REQUIRED_SECTIONS_BY_TYPE: Record<string, Record<string, Array<{ id: string; heading: string }>>> = {
  datasource: {
    configure: [
      { id: 'before-you-begin', heading: 'Before you begin' },
      { id: 'verify-the-connection', heading: 'Verify the connection' },
      { id: 'provision-the-data-source', heading: 'Provision the data source' },
    ],
    'query-editor': [{ id: 'query-examples', heading: 'Query examples' }],
  },
  panel: {
    examples: [{ id: 'basic-example', heading: 'Basic example' }],
  },
};

async function readFirst(docsPath: string, files: string[]): Promise<{ file: string; raw: string } | undefined> {
  for (const file of files) {
    try {
      return { file, raw: await readFile(join(docsPath, file), 'utf-8') };
    } catch {
      continue;
    }
  }
  return undefined;
}

export async function checkRequiredSections(input: ValidationInput): Promise<Diagnostic[]> {
  if (!input.pluginType || !Object.hasOwn(REQUIRED_SECTIONS_BY_TYPE, input.pluginType)) {
    return [];
  }

  const diagnostics: Diagnostic[] = [];
  for (const [page, sections] of Object.entries(REQUIRED_SECTIONS_BY_TYPE[input.pluginType])) {
    // a folder's index.md is served at the same url as the single file, so the section keeps one address
    const found = await readFirst(input.docsPath, [`${page}.md`, `${page}/index.md`]);
    if (!found) {
      // required-pages reports a missing page, and nested-dir-has-index a folder without an index.md
      continue;
    }
    const { file, raw } = found;

    let ids: Set<string>;
    try {
      // the plugin llms.txt lists a page's h2 sections, so only an h2 counts
      ids = new Set(
        parseMarkdown(raw)
          .headings.filter((heading) => heading.level === 2)
          .map((heading) => heading.id)
      );
    } catch {
      // frontmatter-valid-yaml reports a page that does not parse
      continue;
    }

    for (const { id, heading } of sections) {
      if (!ids.has(id)) {
        diagnostics.push({
          rule: Rule.RequiredSections,
          severity: 'error',
          file,
          title: `Section "${heading}" is missing`,
          detail: `Add an H2 heading "${heading}" to ${file}, outside any collapsed block. Plugins of type "${input.pluginType}" keep this section under a fixed heading, so users and agents can link to it as "#${id}" in every plugin. If the heading is already there, another heading on the page with the same text, such as one in a collapsed block or a lower-level heading, is taking that ID first.`,
        });
      }
    }
  }

  return diagnostics;
}
