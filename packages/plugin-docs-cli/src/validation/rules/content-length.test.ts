import { describe, it, expect } from 'vitest';
import { join } from 'node:path';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { MAX_CONTENT_LENGTH, checkContentLength, countReadableCharacters } from './content-length.js';
import { Rule } from '../types.js';

const input = (docsPath: string) => ({ docsPath });

const md = (body: string) => `---\ntitle: Page\ndescription: A page\n---\n${body}`;

// a paragraph of `length` readable characters
const prose = (length: number) => 'a'.repeat(length);

async function docsWith(files: Record<string, string>): Promise<string> {
  const tmp = await mkdtemp(join(tmpdir(), 'content-length-test-'));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(join(tmp, name, '..'), { recursive: true });
    await writeFile(join(tmp, name), content);
  }
  return tmp;
}

describe('countReadableCharacters', () => {
  it('counts prose, lists and tables', () => {
    const raw = md('Some text.\n\n- one\n- two\n\n| A | B |\n| - | - |\n| c | d |\n');
    expect(countReadableCharacters(raw)).toBe('Some text. one two A B c d'.length);
  });

  it('leaves out collapsible sections', () => {
    const raw = md(`Visible.\n\n<details>\n<summary>More</summary>\n\n${prose(500)}\n\n</details>\n`);
    expect(countReadableCharacters(raw)).toBe('Visible.'.length);
  });

  it('leaves out fenced code blocks but counts inline code', () => {
    const raw = md(`Run \`npm test\`.\n\n\`\`\`json\n${prose(500)}\n\`\`\`\n`);
    expect(countReadableCharacters(raw)).toBe('Run npm test.'.length);
  });

  it('leaves out comments, link addresses and image paths', () => {
    const raw = md(
      `<!-- section-brief\n${prose(500)}\n-->\n\n[a link](https://example.com/${prose(500)})\n\n![alt](img/${prose(500)}.png)\n`
    );
    expect(countReadableCharacters(raw)).toBe('a link'.length);
  });

  it('counts callouts', () => {
    const raw = md('> [!NOTE]\n> Careful here.\n');
    expect(countReadableCharacters(raw)).toBeGreaterThanOrEqual('Careful here.'.length);
  });

  it('keeps words on either side of a line break apart', () => {
    expect(countReadableCharacters(md('one<br>two'))).toBe('one two'.length);
  });

  it('counts text after a collapsible section', () => {
    const raw = md('<details>\n<summary>More</summary>\n\nHidden.\n\n</details>\n\nAfter.\n');
    expect(countReadableCharacters(raw)).toBe('After.'.length);
  });
});

describe('checkContentLength', () => {
  it('returns nothing for a path that does not exist', async () => {
    expect(await checkContentLength(input('/nonexistent/path'))).toHaveLength(0);
  });

  it('accepts a page at the limit', async () => {
    const tmp = await docsWith({ 'index.md': md(prose(MAX_CONTENT_LENGTH)) });
    expect(await checkContentLength(input(tmp))).toHaveLength(0);
  });

  it('warns about a page over the limit', async () => {
    const tmp = await docsWith({ 'configure.md': md(prose(MAX_CONTENT_LENGTH + 1)) });
    const findings = await checkContentLength(input(tmp));
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({ rule: Rule.MaxContentLength, severity: 'warning', file: 'configure.md' });
  });

  it('checks pages in subfolders', async () => {
    const tmp = await docsWith({ 'guides/long.md': md(prose(MAX_CONTENT_LENGTH + 1)) });
    const findings = await checkContentLength(input(tmp));
    expect(findings.map((f) => f.file)).toEqual([join('guides', 'long.md')]);
  });

  it('does not count a long example in a collapsible section or a code block', async () => {
    const body = `Intro.\n\n<details>\n<summary>Full example</summary>\n\n${prose(MAX_CONTENT_LENGTH)}\n\n</details>\n\n\`\`\`json\n${prose(MAX_CONTENT_LENGTH)}\n\`\`\`\n`;
    const tmp = await docsWith({ 'examples.md': md(body) });
    expect(await checkContentLength(input(tmp))).toHaveLength(0);
  });

  it('skips meta files and excluded folders', async () => {
    const tmp = await docsWith({
      'README.md': md(prose(MAX_CONTENT_LENGTH + 1)),
      'node_modules/pkg/long.md': md(prose(MAX_CONTENT_LENGTH + 1)),
    });
    expect(await checkContentLength(input(tmp))).toHaveLength(0);
  });

  it('counts the values of snippets', async () => {
    const page = md(
      `${prose(MAX_CONTENT_LENGTH - 10)}\n\n<!-- snippet:add-data-source -->\nfallback\n<!-- /snippet:add-data-source -->\n`
    );
    const tmp = await docsWith({ 'index.md': page });
    expect(await checkContentLength(input(tmp))).toHaveLength(0);
    expect(
      await checkContentLength({ docsPath: tmp, snippetValues: { pluginName: 'My plugin', pluginId: 'my-plugin' } })
    ).toHaveLength(1);
  });

  it('skips a page whose frontmatter does not parse', async () => {
    const tmp = await docsWith({ 'broken.md': `---\ntitle: [unclosed\n---\n${prose(MAX_CONTENT_LENGTH + 1)}` });
    expect(await checkContentLength(input(tmp))).toHaveLength(0);
  });
});
