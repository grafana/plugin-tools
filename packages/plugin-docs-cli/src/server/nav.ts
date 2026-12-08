import {
  DOCS_INDEX_SLUG,
  docsLandingPage,
  encodeDocSlug,
  findDocAncestors,
  findDocPage,
  firstRenderablePage,
  resolveDocLink,
  toDocsTree,
  type DocsTreeNode,
  type Page,
} from '@grafana/plugin-docs-parser';

export { DOCS_INDEX_SLUG, docsLandingPage, encodeDocSlug, findDocAncestors, findDocPage, firstRenderablePage };

/** The docs root path (base for all doc urls). */
export const DOCS_BASE = '/docs';

/** Preview href for a manifest page. The index page lives at the docs root, not at `/docs/index`. */
export function docPageHref(pageSlug: string, docsBase: string = DOCS_BASE): string {
  if (pageSlug === DOCS_INDEX_SLUG) {
    return docsBase;
  }
  return `${docsBase}/${encodeDocSlug(pageSlug)}`;
}

/** Strip a trailing slash from a url path. */
export function stripTrailingSlash(path: string): string {
  return path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
}

export interface NavHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface NavItem {
  label: string;
  href: string;
  slug: string;
  children?: NavItem[];
}

export interface DocsNav {
  items: NavItem[];
  /** Build-time h2/h3 per page, keyed by the page's href with any trailing slash stripped. */
  headingsByHref: Record<string, NavHeading[]>;
}

/** Maps a manifest page tree onto the sidebar nav shape used by catalog-website. */
export function toDocsNav(pages: Page[], docsBase: string = DOCS_BASE): DocsNav {
  const headingsByHref: Record<string, NavHeading[]> = {};

  const toItems = (nodes: DocsTreeNode[]): NavItem[] =>
    nodes.map((node) => {
      const href = docPageHref(node.page.slug, docsBase);
      if (node.headings.length > 0) {
        headingsByHref[stripTrailingSlash(href)] = node.headings.map((heading) => ({
          id: heading.id,
          text: heading.text,
          level: heading.level === 2 ? 2 : 3,
        }));
      }
      const children = toItems(node.children);
      return { label: node.title, href, slug: node.page.slug, children: children.length ? children : undefined };
    });

  return { items: toItems(toDocsTree(pages)), headingsByHref };
}

/** Turns a relative doc link into a preview href, matching catalog-website. */
export function resolveDocHref(href: string, currentFile: string, pages: Page[], docsBase: string): string {
  const link = resolveDocLink(href, currentFile, pages);
  switch (link.kind) {
    case 'fragment':
      return link.hash;
    case 'other':
      return link.href;
    case 'page':
      return `${docPageHref(link.page.slug, docsBase)}${link.suffix}`;
    case 'unknown':
      return `${link.path ? `${docsBase}/${encodeDocSlug(link.path)}` : docsBase}${link.suffix}`;
  }
}
