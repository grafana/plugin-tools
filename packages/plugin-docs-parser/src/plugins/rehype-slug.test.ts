import { describe, it, expect } from 'vitest';
import type { Root, Element, Text, Properties } from 'hast';
import { createHeadingSlugger, rehypeSlug } from './rehype-slug.js';

function el(tag: string, text: string, properties: Properties = {}): Element {
  const child: Text = { type: 'text', value: text };
  return { type: 'element', tagName: tag, properties, children: [child] };
}

function tree(...children: Element[]): Root {
  return { type: 'root', children };
}

function getEl(root: Root, index: number): Element {
  const child = root.children[index];
  if (child.type !== 'element') {
    throw new Error(`expected element at index ${index}, got ${child.type}`);
  }
  return child;
}

describe('rehypeSlug', () => {
  const transform = rehypeSlug();

  it('should add id attributes to headings', () => {
    const root = tree(el('h2', 'Getting Started'), el('h3', 'Prerequisites'));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'getting-started' });
    expect(getEl(root, 1).properties).toMatchObject({ id: 'prerequisites' });
  });

  it('should lowercase and strip punctuation when slugifying', () => {
    const root = tree(el('h2', "What's New?"));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'whats-new' });
  });

  it('should suffix duplicate headings with -1, -2, ...', () => {
    const root = tree(el('h2', 'Setup'), el('h2', 'Setup'), el('h2', 'Setup'));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'setup' });
    expect(getEl(root, 1).properties).toMatchObject({ id: 'setup-1' });
    expect(getEl(root, 2).properties).toMatchObject({ id: 'setup-2' });
  });

  it('should replace pre-existing ids', () => {
    const root = tree(el('h2', 'Setup', { id: 'dataLayer' }), el('h2', 'Setup'));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'setup' });
    expect(getEl(root, 1).properties).toMatchObject({ id: 'setup-1' });
  });

  it('should remove a pre-existing id when the heading has no usable slug', () => {
    const root = tree(el('h2', '🎉', { id: 'dataLayer' }));
    transform(root);

    expect(getEl(root, 0).properties).not.toHaveProperty('id');
  });

  it('should keep the footnotes heading id', () => {
    const root = tree(el('h2', 'Footnotes', { id: 'footnote-label' }));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'footnote-label' });
  });

  it('should skip headings that slugify to empty (emoji or punctuation only)', () => {
    const root = tree(el('h2', '🎉'), el('h2', '!!!'));
    transform(root);

    expect(getEl(root, 0).properties).not.toHaveProperty('id');
    expect(getEl(root, 1).properties).not.toHaveProperty('id');
  });

  it('should slugify across all h1-h6 levels', () => {
    const root = tree(el('h1', 'Title'), el('h4', 'Deep'), el('h6', 'Deeper'));
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'title' });
    expect(getEl(root, 1).properties).toMatchObject({ id: 'deep' });
    expect(getEl(root, 2).properties).toMatchObject({ id: 'deeper' });
  });

  it('should ignore non-heading elements', () => {
    const root = tree(el('p', 'A paragraph'), el('div', 'A div'));
    transform(root);

    expect(getEl(root, 0).properties).not.toHaveProperty('id');
    expect(getEl(root, 1).properties).not.toHaveProperty('id');
  });

  it('should concatenate text from nested children', () => {
    const inner: Element = {
      type: 'element',
      tagName: 'code',
      properties: {},
      children: [{ type: 'text', value: 'parseMarkdown' } as Text],
    };
    const heading: Element = {
      type: 'element',
      tagName: 'h2',
      properties: {},
      children: [{ type: 'text', value: 'The ' } as Text, inner, { type: 'text', value: ' function' } as Text],
    };
    const root = tree(heading);
    transform(root);

    expect(getEl(root, 0).properties).toMatchObject({ id: 'the-parsemarkdown-function' });
  });

  it('should handle an empty tree', () => {
    const root = tree();
    transform(root);

    expect(root.children).toHaveLength(0);
  });
});

describe('createHeadingSlugger', () => {
  it('slugs heading text', () => {
    const slug = createHeadingSlugger();

    expect(slug('Verify the connection')).toBe('verify-the-connection');
    expect(slug('What is `x`?')).toBe('what-is-x');
  });

  it('suffixes a repeated heading', () => {
    const slug = createHeadingSlugger();

    expect([slug('Setup'), slug('Setup'), slug('Setup')]).toEqual(['setup', 'setup-1', 'setup-2']);
  });

  it('drops non-ASCII letters like the manifest does', () => {
    const slug = createHeadingSlugger();

    expect(slug('Über uns')).toBe('ber-uns');
  });

  it('returns undefined when nothing is left, without counting it as a repeat', () => {
    const slug = createHeadingSlugger();

    expect(slug('🚀')).toBeUndefined();
    expect(slug('!!!')).toBeUndefined();
    expect(slug('Setup')).toBe('setup');
  });
});
