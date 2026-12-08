# AGENTS.md - plugin-docs-parser

Package-specific guidance. See the [repo-root AGENTS.md](../../AGENTS.md) for general conventions.

## What is in this package

- `src/` - `parseMarkdown`, the remark and rehype plugins it runs, the snippet text and the manifest helpers in
  `src/manifest.ts`. `src/index.ts` is the public API.

## Contracts

Other tools depend on what this package returns, so changing it is a breaking change for them:

- The HAST that `parseMarkdown` returns, and its `frontmatter` and `headings`, are rendered by the plugin
  catalog.
- `Manifest`, `Page` and `Frontmatter` describe the `manifest.json` that `plugin-docs-cli build` writes. GCOM
  and the catalog read it, so change the shape only by adding optional fields. See [Manifest schema](#manifest-schema).
- `plugin-docs-cli` depends on this package at an exact version, so a change here reaches it only after a release
  of both.

## Manifest schema

Every plugin release publishes a manifest, and old manifests stay in GCOM. Grafana installs read them and are never redeployed with this package, so old readers stay in use for years. The schema must not break.

- Only add. New fields are optional. Never remove, rename or retype a field, and never change what a field means.
- New content must degrade in an older reader instead of failing it. New markdown syntax is fine, because an older parser drops what it doesn't know.
- `MANIFEST_SCHEMA_VERSION` is a last resort and not a release tool. `plugin-docs-cli build` writes it into the `version` field. A reader that sees a higher number than it knows (`isSupportedManifest`) hides the docs and links to grafana.com, so a bump takes the docs away from every older Grafana. Don't bump it without the catalog team's agreement.

## Keep the guides in sync

The guides in `../plugin-docs-cli/docs/` are written for plugin authors. When the markdown the parser supports
changes, update [supported-markdown.md](../plugin-docs-cli/docs/supported-markdown.md) in the same change.

## Snippets

- Snippets are add-only. Never rename or remove one, because published docs use the name. Change its text instead.
- A snippet that needs a value shows its fallback text when the value is missing, so check the fallback in a page reads well on its own.
- Document a new snippet in [snippets.md](../plugin-docs-cli/docs/snippets.md).

## Sanitizing

Raw HTML is limited to `ALLOWED_HTML_TAGS`. Pick the side of `rehype-sanitize` in `src/parser.ts` by what a
plugin writes:

- A plugin that writes values from the page, such as ids or URLs, runs before it, so those values get sanitized.
  `rehypeSlug`, `rehypeRewriteAssetPaths` and `rehypeRewriteDocLinks` are examples.
- A plugin that adds the parser's own markup, such as callout classes or `<video>`, runs after it, so the
  markup survives and authors can't forge it. Anything it copies from the page must already be safe, the way
  `rehypeYouTube` builds its link from a validated video ID.
