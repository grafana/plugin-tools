import type { Root, Element } from 'hast';
import { visit } from 'unist-util-visit';
import type { Node } from 'unist';

// headings ranked h1-h6
const HEADING_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6']);

// the id remark-rehype gives the hidden footnotes heading, which footnote references point at
const FOOTNOTE_LABEL_ID = 'footnote-label';

function nodeToString(node: Node): string {
  if ('value' in node) {
    return node.value as string;
  }
  if ('children' in node) {
    return (node.children as Node[]).map(nodeToString).join('');
  }
  return '';
}

// lowercases, strips non-word chars (preserving hyphens), collapses whitespace to hyphens.
// matches github-slugger behaviour for ASCII content.
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s]+/g, '-');
}

/**
 * Creates a function that turns heading text into the heading id the parser gives it. Call it once per
 * page, in document order: a repeated heading gets a numeric suffix (-1, -2, ...). Returns `undefined` for
 * text that has no usable id, such as an emoji or punctuation only, and that heading does not count as a repeat.
 */
export function createHeadingSlugger(): (text: string) => string | undefined {
  const seen = new Map<string, number>();
  return (text) => {
    const base = slugify(text);
    if (!base) {
      return undefined;
    }
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    return count === 0 ? base : `${base}-${count}`;
  };
}

/**
 * Rehype plugin that adds `id` attributes to heading elements.
 * Duplicate headings get a numeric suffix (-1, -2, ...).
 * An existing id, such as one from raw HTML, is replaced, except the footnotes heading's.
 */
export function rehypeSlug() {
  return (tree: Root) => {
    const slug = createHeadingSlugger();

    visit(tree, 'element', (node: Element) => {
      if (!HEADING_TAGS.has(node.tagName) || node.properties?.id === FOOTNOTE_LABEL_ID) {
        return;
      }

      node.properties = node.properties ?? {};
      delete node.properties.id;
      const id = slug(nodeToString(node));
      if (id) {
        node.properties.id = id;
      }
    });
  };
}
