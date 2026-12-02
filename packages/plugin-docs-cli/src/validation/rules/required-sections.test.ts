import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { checkRequiredSections } from './required-sections.js';
import { Rule } from '../types.js';

async function makeDocsDir() {
  return mkdtemp(join(tmpdir(), 'required-sections-test-'));
}

async function addPage(docsPath: string, name: string, body: string) {
  await writeFile(join(docsPath, `${name}.md`), `---\ntitle: X\ndescription: Y\n---\n\n${body}\n`);
}

const CONFIGURE = '## Before you begin\n\n## Verify the connection\n\n## Provision the data source\n';

describe('checkRequiredSections', () => {
  it('reports nothing when every section is there', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'configure', CONFIGURE);
    await addPage(docsPath, 'query-editor', '## Query examples\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings).toEqual([]);
  });

  it('warns about each missing section on a data source page', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'configure', '## Before you begin\n\n## Check it works\n');
    await addPage(docsPath, 'query-editor', '## Examples\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings.map((f) => f.title)).toEqual([
      'Section "Verify the connection" is missing',
      'Section "Provision the data source" is missing',
      'Section "Query examples" is missing',
    ]);
    expect(findings.every((f) => f.rule === Rule.RequiredSections && f.severity === 'error')).toBe(true);
    expect(findings.map((f) => f.file)).toEqual(['configure.md', 'configure.md', 'query-editor.md']);
  });

  it('checks the panel examples page', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '## Common variations\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toHaveLength(1);
    expect(findings[0].title).toBe('Section "Basic example" is missing');
  });

  it('accepts a heading with inline formatting', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '## Basic `example`\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toEqual([]);
  });

  it('does not count an H3', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '## Examples\n\n### Basic example\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toHaveLength(1);
    expect(findings[0].detail).toContain('Add an H2 heading');
  });

  it('does not count a heading inside a collapsed block', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '<details>\n<summary>More</summary>\n\n## Basic example\n\n</details>');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toHaveLength(1);
  });

  it('does not count a heading inside a code block', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '```md\n## Basic example\n```');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toHaveLength(1);
  });

  it('leaves a missing page to required-pages', async () => {
    const docsPath = await makeDocsDir();

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings).toEqual([]);
  });

  it('checks the index.md of a page that is a folder', async () => {
    const docsPath = await makeDocsDir();
    await mkdir(join(docsPath, 'query-editor'));
    await addPage(docsPath, 'query-editor/index', '## Query types\n');
    await addPage(docsPath, 'query-editor/query-examples', '## Query examples\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings).toHaveLength(1);
    expect(findings[0].title).toBe('Section "Query examples" is missing');
    expect(findings[0].file).toBe('query-editor/index.md');
  });

  it('accepts the section in the index.md of a page that is a folder', async () => {
    const docsPath = await makeDocsDir();
    await mkdir(join(docsPath, 'query-editor'));
    await addPage(docsPath, 'query-editor/index', '## Query examples\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings).toEqual([]);
  });

  it('leaves a folder without an index.md to nested-dir-has-index', async () => {
    const docsPath = await makeDocsDir();
    await mkdir(join(docsPath, 'query-editor'));
    await addPage(docsPath, 'query-editor/examples', '## Other\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'datasource' });

    expect(findings).toEqual([]);
  });

  it('warns when an earlier heading with the same text takes the id', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'examples', '#### Basic example\n\n## Basic example\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toHaveLength(1);
    expect(findings[0].detail).toContain('taking that ID first');
  });

  it('leaves a page with invalid frontmatter to the frontmatter rules', async () => {
    const docsPath = await makeDocsDir();
    await writeFile(join(docsPath, 'examples.md'), '---\ntitle: [unclosed\n---\n\n## Basic example\n');

    const findings = await checkRequiredSections({ docsPath, pluginType: 'panel' });

    expect(findings).toEqual([]);
  });

  it('reports nothing for plugin types without required sections or when pluginType is unset', async () => {
    const docsPath = await makeDocsDir();
    await addPage(docsPath, 'configure', '## Other\n');

    expect(await checkRequiredSections({ docsPath, pluginType: 'app' })).toEqual([]);
    expect(await checkRequiredSections({ docsPath })).toEqual([]);
  });
});
