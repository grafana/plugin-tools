import { describe, expect, it } from 'vitest';
import {
  MANIFEST_SCHEMA_VERSION,
  docBreadcrumbTrail,
  docsLandingPage,
  encodeDocSlug,
  findDocAncestors,
  findDocPage,
  firstRenderablePage,
  isSupportedManifest,
  resolveDocLink,
  servedDocPages,
  toDocsTree,
} from './manifest.js';
import type { Page } from './types.js';

const PAGES: Page[] = [
  { title: 'Overview', slug: 'index', file: 'index.md' },
  {
    title: 'Configuration',
    slug: 'configuration',
    file: 'configuration/index.md',
    children: [
      {
        title: 'Permissions',
        slug: 'configuration/permissions',
        file: 'configuration/permissions.md',
        headings: [
          { text: 'Required roles', level: 2, id: 'required-roles' },
          { text: 'Creating an API key', level: 3, id: 'creating-an-api-key' },
          { text: 'Skipped', level: 4, id: 'skipped' },
        ],
      },
      { title: 'Provisioning', slug: 'configuration/provisioning', file: 'configuration/provisioning.md' },
    ],
  },
  { title: 'Troubleshooting', slug: 'troubleshooting', file: 'troubleshooting.md' },
];

const EXAMPLES: Page[] = [
  {
    title: 'Examples',
    slug: 'examples',
    file: '',
    children: [{ title: 'AWS', slug: 'examples/aws', file: 'examples/aws.md' }],
  },
];

describe('isSupportedManifest', () => {
  it('accepts the current version', () => {
    expect(isSupportedManifest({ version: MANIFEST_SCHEMA_VERSION })).toBe(true);
  });

  it('accepts an older version', () => {
    expect(isSupportedManifest({ version: '0' })).toBe(true);
  });

  it('rejects a newer version', () => {
    expect(isSupportedManifest({ version: String(Number(MANIFEST_SCHEMA_VERSION) + 1) })).toBe(false);
  });

  it.each([[''], ['next'], [undefined as unknown as string]])('rejects the unreadable version %s', (version) => {
    expect(isSupportedManifest({ version })).toBe(false);
  });
});

describe('encodeDocSlug', () => {
  it('encodes each segment and keeps the separators', () => {
    expect(encodeDocSlug('a & b/c d')).toBe('a%20%26%20b/c%20d');
  });
});

describe('findDocPage', () => {
  it('finds a nested page by its full slug', () => {
    expect(findDocPage(PAGES, 'configuration/permissions')?.title).toBe('Permissions');
  });

  it('returns null for an unknown slug', () => {
    expect(findDocPage(PAGES, 'nope')).toBeNull();
  });
});

describe('findDocAncestors', () => {
  it('returns the trail from the top level down to the page itself', () => {
    expect(findDocAncestors(PAGES, 'configuration/permissions').map((node) => node.slug)).toEqual([
      'configuration',
      'configuration/permissions',
    ]);
  });

  it('includes a category that has no page of its own', () => {
    expect(findDocAncestors(EXAMPLES, 'examples/aws').map((node) => node.title)).toEqual(['Examples', 'AWS']);
  });

  it('returns an empty trail for an unknown slug rather than a partial one', () => {
    expect(findDocAncestors(PAGES, 'configuration/nope')).toEqual([]);
  });
});

describe('docBreadcrumbTrail', () => {
  it('leaves out the landing page and borrows a descendant for a fileless category', () => {
    expect(docBreadcrumbTrail([...PAGES, ...EXAMPLES], 'examples/aws')).toEqual([
      { title: 'Examples', targetSlug: 'examples/aws' },
      { title: 'AWS', targetSlug: 'examples/aws' },
    ]);
  });
});

describe('firstRenderablePage', () => {
  it('returns the node itself when it has a file', () => {
    expect(firstRenderablePage(PAGES[1])?.slug).toBe('configuration');
  });

  it('descends past a category node that has no index.md', () => {
    expect(firstRenderablePage(EXAMPLES[0])?.slug).toBe('examples/aws');
  });

  it('returns null when nothing in the subtree is renderable', () => {
    expect(firstRenderablePage({ title: 'Empty', slug: 'empty', file: '' })).toBeNull();
  });
});

describe('docsLandingPage', () => {
  it('returns the root index page', () => {
    expect(docsLandingPage(PAGES)?.slug).toBe('index');
  });

  it('returns null when the manifest has pages but no root index', () => {
    expect(docsLandingPage([{ title: 'Setup', slug: 'setup', file: 'setup.md' }])).toBeNull();
  });

  it('ignores a nested page that has the index slug', () => {
    const pages: Page[] = [
      {
        title: 'Guides',
        slug: 'guides',
        file: 'guides/index.md',
        children: [{ title: 'Other', slug: 'index', file: 'guides/other.md' }],
      },
    ];
    expect(docsLandingPage(pages)).toBeNull();
  });

  it('returns null when the root index node has no file of its own', () => {
    expect(docsLandingPage([{ title: 'Overview', slug: 'index', file: '' }])).toBeNull();
  });
});

describe('servedDocPages', () => {
  it('lists every file-backed page depth first', () => {
    expect(servedDocPages(PAGES).map((page) => page.slug)).toEqual([
      'index',
      'configuration',
      'configuration/permissions',
      'configuration/provisioning',
      'troubleshooting',
    ]);
  });

  it('skips a fileless category node but keeps its children', () => {
    expect(servedDocPages([PAGES[0], ...EXAMPLES]).map((page) => page.slug)).toEqual(['index', 'examples/aws']);
  });

  it('serves nothing without a landing page', () => {
    expect(servedDocPages([{ title: 'Setup', slug: 'setup', file: 'setup.md' }])).toEqual([]);
  });
});

describe('toDocsTree', () => {
  const slugs = (nodes: ReturnType<typeof toDocsTree>): unknown[] =>
    nodes.map((node) => (node.children.length ? [node.page.slug, slugs(node.children)] : node.page.slug));

  it('maps the page tree and leads with the root index page', () => {
    expect(slugs(toDocsTree(PAGES))).toEqual([
      'index',
      ['configuration', ['configuration/permissions', 'configuration/provisioning']],
      'troubleshooting',
    ]);
  });

  it('points a category without a file at its first renderable descendant', () => {
    const [node] = toDocsTree(EXAMPLES);
    expect(node.title).toBe('Examples');
    expect(node.page.slug).toBe('examples/aws');
  });

  it('does not list the page a category borrows below the category', () => {
    const pages: Page[] = [
      {
        title: 'Configuration',
        slug: 'configuration',
        file: '',
        children: [
          { title: 'Permissions', slug: 'configuration/permissions', file: 'configuration/permissions.md' },
          { title: 'TLS', slug: 'configuration/tls', file: 'configuration/tls.md' },
        ],
      },
    ];
    const [node] = toDocsTree(pages);

    expect(node.page.slug).toBe('configuration/permissions');
    expect(node.children.map((child) => child.page.slug)).toEqual(['configuration/tls']);
  });

  it('keeps a nested category reachable when the outer one borrows from it', () => {
    const pages: Page[] = [
      {
        title: 'Examples',
        slug: 'examples',
        file: '',
        children: [
          {
            title: 'Cloud',
            slug: 'examples/cloud',
            file: '',
            children: [
              { title: 'AWS', slug: 'examples/cloud/aws', file: 'examples/cloud/aws.md' },
              { title: 'GCP', slug: 'examples/cloud/gcp', file: 'examples/cloud/gcp.md' },
            ],
          },
        ],
      },
    ];

    expect(slugs(toDocsTree(pages))).toEqual([['examples/cloud/aws', ['examples/cloud/gcp']]]);
  });

  it('drops a nested category whose only page the parent already links to', () => {
    const pages: Page[] = [
      {
        title: 'Examples',
        slug: 'examples',
        file: '',
        children: [
          {
            title: 'Cloud',
            slug: 'examples/cloud',
            file: '',
            children: [{ title: 'AWS', slug: 'examples/cloud/aws', file: 'examples/cloud/aws.md' }],
          },
        ],
      },
    ];
    const tree = toDocsTree(pages);

    expect(tree).toHaveLength(1);
    expect(tree[0].page.slug).toBe('examples/cloud/aws');
    expect(tree[0].children).toEqual([]);
  });

  it('keeps the children of the page a category borrows', () => {
    const pages: Page[] = [
      {
        title: 'Examples',
        slug: 'examples',
        file: '',
        children: [
          {
            title: 'Cloud',
            slug: 'examples/cloud',
            file: 'examples/cloud/index.md',
            children: [
              { title: 'AWS', slug: 'examples/cloud/aws', file: 'examples/cloud/aws.md' },
              { title: 'GCP', slug: 'examples/cloud/gcp', file: 'examples/cloud/gcp.md' },
            ],
          },
        ],
      },
    ];

    expect(slugs(toDocsTree(pages))).toEqual([['examples/cloud', ['examples/cloud/aws', 'examples/cloud/gcp']]]);
  });

  it('links each node to the manifest page itself rather than a copy', () => {
    const permissions: Page = { title: 'Permissions', slug: 'config/permissions', file: 'config/permissions.md' };
    const tls: Page = { title: 'TLS', slug: 'config/tls', file: 'config/tls.md' };
    const [node] = toDocsTree([{ title: 'Config', slug: 'config', file: '', children: [permissions, tls] }]);

    expect(node.page).toBe(permissions);
    expect(node.children[0].page).toBe(tls);
  });

  it('keeps every child when the category has its own file', () => {
    const [node] = toDocsTree([PAGES[1]]);
    expect(node.children).toHaveLength(2);
  });

  it('drops a subtree with nothing renderable', () => {
    const pages: Page[] = [
      { title: 'Setup', slug: 'setup', file: 'setup.md' },
      { title: 'Empty', slug: 'empty', file: '', children: [{ title: 'Deep', slug: 'empty/deep', file: '' }] },
    ];
    expect(toDocsTree(pages).map((node) => node.title)).toEqual(['Setup']);
  });

  it('carries only the h2 and h3 headings of the page a node links to', () => {
    const permissions = toDocsTree(PAGES)[1].children[0];
    expect(permissions.headings).toEqual([
      { text: 'Required roles', level: 2, id: 'required-roles' },
      { text: 'Creating an API key', level: 3, id: 'creating-an-api-key' },
    ]);
  });

  it('takes the headings of the borrowed page for a category without a file', () => {
    const pages: Page[] = [
      {
        title: 'Examples',
        slug: 'examples',
        file: '',
        children: [
          {
            title: 'AWS',
            slug: 'examples/aws',
            file: 'examples/aws.md',
            headings: [{ text: 'Setup', level: 2, id: 'setup' }],
          },
        ],
      },
    ];
    expect(toDocsTree(pages)[0].headings).toEqual([{ text: 'Setup', level: 2, id: 'setup' }]);
  });

  it('has no headings for a page from a manifest that predates heading extraction', () => {
    expect(toDocsTree(PAGES)[1].headings).toEqual([]);
  });
});

describe('resolveDocLink', () => {
  const resolve = (href: string, from: string) => resolveDocLink(href, from, PAGES);
  const pageSlug = (href: string, from: string) => {
    const link = resolve(href, from);
    return link.kind === 'page' ? link.page.slug : link;
  };

  it('returns a bare fragment as a fragment', () => {
    expect(resolve('#required-roles', 'index.md')).toEqual({ kind: 'fragment', hash: '#required-roles' });
  });

  it.each([
    ['https://grafana.com/docs'],
    ['//grafana.com/docs'],
    ['mailto:someone@grafana.com'],
    ['/grafana/plugins/other'],
    ['?v=2'],
    [''],
  ])('returns %s as it was written', (href) => {
    expect(resolve(href, 'index.md')).toEqual({ kind: 'other', href });
  });

  it('resolves a sibling link', () => {
    expect(pageSlug('provisioning', 'configuration/permissions.md')).toBe('configuration/provisioning');
  });

  it('resolves a parent-relative link', () => {
    expect(pageSlug('../troubleshooting', 'configuration/permissions.md')).toBe('troubleshooting');
  });

  it('reads a Windows-style current file path', () => {
    expect(pageSlug('../troubleshooting', 'configuration\\permissions.md')).toBe('troubleshooting');
  });

  it.each([['./configuration/'], ['configuration'], ['configuration/index']])(
    'resolves %s to the directory page',
    (href) => {
      expect(pageSlug(href, 'index.md')).toBe('configuration');
    }
  );

  it('keeps the fragment and the query', () => {
    expect(resolve('provisioning?v=2#tls', 'configuration/permissions.md')).toMatchObject({
      kind: 'page',
      suffix: '?v=2#tls',
    });
  });

  it('keeps the fragment on a directory link', () => {
    expect(resolve('./configuration/#roles', 'index.md')).toMatchObject({ kind: 'page', suffix: '#roles' });
  });

  it('reports a link up to the docs root as an unknown empty path', () => {
    expect(resolve('../', 'configuration/permissions.md')).toEqual({ kind: 'unknown', path: '', suffix: '' });
  });

  it('reports a target that is not in the manifest with its decoded path', () => {
    expect(resolve('./getting started', 'index.md')).toEqual({ kind: 'unknown', path: 'getting started', suffix: '' });
  });

  it.each([['../../..'], ['../../secret'], ['%2e%2e/%2e%2e/secret']])('clamps %s at the docs root', (href) => {
    const link = resolve(href, 'configuration/permissions.md');
    expect(link.kind).toBe('unknown');
  });

  it.each([['..%2f..%2fsecret'], ['%2e%2e%2f%2e%2e%2fsecret'], ['a%2f..%2f..%2fb']])(
    'returns %s as written rather than resolving it into the docs tree',
    (href) => {
      expect(resolve(href, 'configuration/permissions.md')).toEqual({ kind: 'other', href });
    }
  );
});
