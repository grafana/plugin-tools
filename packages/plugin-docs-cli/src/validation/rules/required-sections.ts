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

export async function checkRequiredSections(input: ValidationInput): Promise<Diagnostic[]> {
  if (!input.pluginType || !Object.hasOwn(REQUIRED_SECTIONS_BY_TYPE, input.pluginType)) {
    return [];
  }

  const diagnostics: Diagnostic[] = [];
  for (const [page, sections] of Object.entries(REQUIRED_SECTIONS_BY_TYPE[input.pluginType])) {
    const file = `${page}.md`;
    let raw: string;
    try {
      raw = await readFile(join(input.docsPath, file), 'utf-8');
    } catch {
      // required-pages reports a missing page, and a page that is a folder has no single place for the section
      continue;
    }

    let ids: Set<string>;
    try {
      // the manifest lists these ids, so a section counts only if it is in them
      ids = new Set(parseMarkdown(raw).headings.map((heading) => heading.id));
    } catch {
      // frontmatter-valid-yaml reports a page that does not parse
      continue;
    }

    for (const { id, heading } of sections) {
      if (!ids.has(id)) {
        diagnostics.push({
          rule: Rule.RequiredSections,
          severity: 'warning',
          file,
          title: `Section "${heading}" is missing`,
          detail: `Add an H2 or H3 heading "${heading}" to ${file}, outside any collapsed block. Plugins of type "${input.pluginType}" keep this section under a fixed heading, so users and agents can link to it as "#${id}" in every plugin. If the heading is already there, another heading on the page with the same text, such as one in a collapsed block or an H4, is taking that ID first.`,
        });
      }
    }
  }

  return diagnostics;
}
