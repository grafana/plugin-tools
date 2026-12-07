import type { Heading, Manifest, Page } from './types.js';

/**
 * The manifest schema version this package reads and writes, stored in the manifest's `version` field.
 *
 * Bump it only when an older reader can no longer read the manifest, such as page content moving out
 * of it. New markdown syntax does not bump it: older parsers drop what they don't know.
 */
export const MANIFEST_SCHEMA_VERSION = '1';

/** The slug of the page served at the docs root. */
export const DOCS_INDEX_SLUG = 'index';

/** The fields of a manifest page that the helpers read, so callers can pass their own page type. */
export interface DocsPage {
  title: string;
  slug: string;
  file: string;
  headings?: Heading[];
  children?: DocsPage[];
}

/** Whether this parser can render a manifest. False when the manifest is newer than `MANIFEST_SCHEMA_VERSION`. */
export function isSupportedManifest(manifest: Pick<Manifest, 'version'>): boolean {
  const version = String(manifest.version);
  return /^\d+$/.test(version) && Number(version) <= Number(MANIFEST_SCHEMA_VERSION);
}

/** Percent-encodes a manifest slug's segments while leaving the `/` separators intact. */
export function encodeDocSlug(pageSlug: string): string {
  return pageSlug.split('/').map(encodeURIComponent).join('/');
}

/** Depth-first lookup by manifest slug, which is the full path, for example `configuration/permissions`. */
export function findDocPage<T extends DocsPage>(pages: T[], slug: string): T | null {
  for (const page of pages) {
    if (page.slug === slug) {
      return page;
    }
    const found = page.children ? findDocPage(page.children as T[], slug) : null;
    if (found) {
      return found;
    }
  }
  return null;
}

/**
 * The page served at the docs root, which the author writes as `index.md`. Null when the manifest has
 * none to serve. Readers use it to decide whether the docs can be shown at all.
 */
export function docsLandingPage<T extends DocsPage>(pages: T[]): T | null {
  const index = findDocPage(pages, DOCS_INDEX_SLUG);
  return index?.file ? index : null;
}

/** Every page backed by a file, depth first. Empty without a landing page. */
export function servedDocPages<T extends DocsPage>(pages: T[]): T[] {
  if (!docsLandingPage(pages)) {
    return [];
  }
  const walk = (nodes: T[]): T[] =>
    nodes.flatMap((node) => [...(node.file ? [node] : []), ...walk((node.children ?? []) as T[])]);
  return walk(pages);
}

/**
 * The first node in a subtree that is backed by a file. A directory without an `index.md` is a category
 * node with `file: ''`, so there is nothing to render for it. Null when nothing below it is renderable.
 */
export function firstRenderablePage<T extends DocsPage>(page: T): T | null {
  if (page.file) {
    return page;
  }
  for (const child of (page.children ?? []) as T[]) {
    const found = firstRenderablePage(child);
    if (found) {
      return found;
    }
  }
  return null;
}

/** The chain of nodes from the docs root down to `pageSlug`, inclusive. Empty when the slug is unknown. */
export function findDocAncestors<T extends DocsPage>(pages: T[], pageSlug: string): T[] {
  const walk = (nodes: T[], trail: T[]): T[] | null => {
    for (const node of nodes) {
      const next = [...trail, node];
      if (node.slug === pageSlug) {
        return next;
      }
      const found = node.children ? walk(node.children as T[], next) : null;
      if (found) {
        return found;
      }
    }
    return null;
  };

  return walk(pages, []) ?? [];
}

export interface DocTrailItem {
  title: string;
  /** Slug of the page this crumb links to, or null when the section has no page to link to. */
  targetSlug: string | null;
}

/** The section chain from the docs root down to `pageSlug`. The landing page is left out. */
export function docBreadcrumbTrail<T extends DocsPage>(pages: T[], pageSlug: string): DocTrailItem[] {
  return findDocAncestors(pages, pageSlug)
    .filter((node) => node.slug !== DOCS_INDEX_SLUG)
    .map((node) => ({ title: node.title, targetSlug: (node.file ? node : firstRenderablePage(node))?.slug ?? null }));
}

export interface DocsTreeNode<T extends DocsPage = Page> {
  title: string;
  /** The page this node links to. For a category without a file, its first renderable descendant. */
  page: T;
  /** The h2 and h3 headings of `page`. */
  headings: Heading[];
  children: Array<DocsTreeNode<T>>;
}

/**
 * Turns the manifest page tree into a navigation tree that carries no URLs.
 *
 * A category without a file links to its first renderable descendant, and that descendant is left out of
 * the children, so no two nodes share a page. That descendant's own children take its place. A subtree
 * with nothing renderable is dropped. Each node's `page` is the manifest's own page object.
 */
export function toDocsTree<T extends DocsPage>(pages: T[]): Array<DocsTreeNode<T>> {
  return buildDocsTree(pages, new Set());
}

function buildDocsTree<T extends DocsPage>(pages: T[], linked: ReadonlySet<DocsPage>): Array<DocsTreeNode<T>> {
  return pages.flatMap((page) => {
    if (linked.has(page)) {
      return buildDocsTree((page.children ?? []) as T[], linked);
    }

    const target = firstUnlinkedPage(page, linked);
    if (!target) {
      return [];
    }

    const childLinked = page.file ? linked : new Set([...linked, target]);

    return [
      {
        title: page.title,
        page: target,
        headings: navHeadings(target),
        children: buildDocsTree((page.children ?? []) as T[], childLinked),
      },
    ];
  });
}

function firstUnlinkedPage<T extends DocsPage>(page: T, linked: ReadonlySet<DocsPage>): T | null {
  if (page.file && !linked.has(page)) {
    return page;
  }
  for (const child of (page.children ?? []) as T[]) {
    const found = firstUnlinkedPage(child, linked);
    if (found) {
      return found;
    }
  }
  return null;
}

function navHeadings(page: DocsPage): Heading[] {
  return (page.headings ?? []).filter((heading) => heading.level === 2 || heading.level === 3);
}

export type DocLink<T extends DocsPage = Page> =
  /** A link to another page of the docs, with the `?query` and `#fragment` it carried. */
  | { kind: 'page'; page: T; suffix: string }
  /**
   * A link to a path inside the docs that the manifest has no page for. An empty path is the docs root.
   * The path is decoded, so encode it with `encodeDocSlug` before putting it in a URL.
   */
  | { kind: 'unknown'; path: string; suffix: string }
  /** A link to a place on the current page. */
  | { kind: 'fragment'; hash: string }
  /** Anything else, to be used as written: absolute, root-relative, other schemes or unresolvable. */
  | { kind: 'other'; href: string };

// any `scheme:` url, such as http:, mailto:, data: or tel:, is the author's own absolute target
const SCHEME_RE = /^[a-z][a-z0-9+.-]*:/i;

// synthetic origin used only to borrow the URL parser's relative-path resolution
const RESOLVER_ORIGIN = 'https://resolver.invalid/';

/**
 * Classifies a link from parsed doc markdown.
 *
 * The parser strips the `.md` extension but leaves links relative, such as `permissions` or
 * `../troubleshooting#tls`. This resolves them against the directory of `currentFile` and looks the
 * target up by its file. Each site then builds its own URL from the result.
 */
export function resolveDocLink<T extends DocsPage>(href: string, currentFile: string, pages: T[]): DocLink<T> {
  if (href.startsWith('#')) {
    return { kind: 'fragment', hash: href };
  }
  if (!href || href.startsWith('/') || SCHEME_RE.test(href)) {
    return { kind: 'other', href };
  }

  const [, path, suffix] = /^([^#?]*)([\s\S]*)$/.exec(href) ?? [];
  if (!path) {
    return { kind: 'other', href };
  }

  const resolved = resolveRelativePath(path, currentFile);
  if (resolved === null) {
    return { kind: 'other', href };
  }

  const page = findPageByFile(pages, resolved);
  return page ? { kind: 'page', page, suffix } : { kind: 'unknown', path: resolved, suffix };
}

// the url parser clamps '..' at the root, so a link can't escape the docs tree
function resolveRelativePath(path: string, currentFile: string): string | null {
  const dir = currentFile.includes('/') ? currentFile.replace(/\/[^/]*$/, '/') : '';
  try {
    const url = new URL(path, new URL(dir, RESOLVER_ORIGIN));
    const decoded = decodeURIComponent(url.pathname).replace(/^\//, '').replace(/\/$/, '');

    // '%2f' is a literal to the url parser, so '..%2f..%2fx' only becomes '../../x' once decoded
    if (decoded.split('/').some((segment) => segment === '.' || segment === '..')) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

// match on `file`, not `slug`: frontmatter can change a page's slug but the link names its file
function findPageByFile<T extends DocsPage>(pages: T[], path: string): T | null {
  const candidates = [`${path}.md`, `${path}/index.md`];
  for (const page of pages) {
    if (page.file && candidates.includes(page.file)) {
      return page;
    }
    const found = page.children ? findPageByFile(page.children as T[], path) : null;
    if (found) {
      return found;
    }
  }
  return null;
}
