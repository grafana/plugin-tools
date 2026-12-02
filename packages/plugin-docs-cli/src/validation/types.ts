import type { SnippetValues } from '@grafana/plugin-docs-parser';

export type Severity = 'error' | 'warning' | 'info';

export const Rule = {
  // filesystem rules
  HasMarkdown: 'has-markdown-files',
  RootIndex: 'root-index-exists',
  NestedDirIndex: 'nested-dir-has-index',
  NoSpaces: 'no-spaces-in-names',
  ValidNaming: 'valid-file-naming',
  NoEmptyDir: 'no-empty-directories',
  NoSymlinks: 'no-symlinks',
  AllowedFileTypes: 'allowed-file-types',
  MaxNestingDepth: 'max-nesting-depth',
  DocsPathExists: 'docs-path-exists',
  ValidDocsPath: 'docs-path-valid',
  MaxTotalDocsSize: 'max-total-docs-size',
  MaxTotalPages: 'max-total-pages',
  // plugin-type rules
  RequiredPages: 'required-pages',
  RequiredSections: 'required-sections',
  // frontmatter rules
  BlockExists: 'frontmatter-block-exists',
  ValidYaml: 'frontmatter-valid-yaml',
  RequiredFields: 'frontmatter-required-fields',
  FieldTypes: 'frontmatter-field-types',
  ValidSlug: 'frontmatter-valid-slug',
  RootIndexSlug: 'root-index-no-custom-slug',
  NoH1: 'no-h1-heading',
  DuplicatePosition: 'no-duplicate-sidebar-position',
  DuplicateSlug: 'no-duplicate-slugs',
  TitleLength: 'frontmatter-title-length',
  DescriptionLength: 'frontmatter-description-length',
  DuplicateDescription: 'no-duplicate-descriptions',
  MinContentLength: 'min-content-length',
  MaxContentLength: 'max-content-length',
  // content-completeness rules
  UnfilledSectionBrief: 'unfilled-section-brief',
  EmptySection: 'empty-section',
  MissingScreenshot: 'missing-screenshot',
  // asset rules
  NoSvg: 'no-svg-files',
  ReferencedImagesExist: 'referenced-images-exist',
  MaxImageSize: 'max-image-size',
  MaxTotalImagesSize: 'max-total-images-size',
  ImageFileNaming: 'image-file-naming',
  NoOrphanedImages: 'no-orphaned-images',
  MaxVideoSize: 'max-video-size',
  // markdown + security rules
  NoRawHtml: 'no-raw-html',
  ImageRefsRelative: 'image-refs-relative',
  InternalLinksRelative: 'internal-links-relative',
  NoDangerousUrls: 'no-dangerous-urls',
  NoScriptTags: 'no-script-tags',
  NoPathTraversal: 'no-path-traversal',
  NoBase64Images: 'no-base64-images',
  NoExternalImages: 'no-external-images',
  NoHugoShortcodes: 'no-hugo-shortcodes',
  NoUrlPlaceholders: 'no-url-placeholders',
  ValidCalloutMarker: 'valid-callout-marker',
  ValidYoutubeLink: 'valid-youtube-link',
  ValidDetailsBlock: 'valid-details-block',
  // snippet rules
  KnownSnippet: 'known-snippet',
  ValidSnippetBlock: 'valid-snippet-block',
  SnippetTextCurrent: 'snippet-text-current',
  // cross-file rules
  InternalLinksResolve: 'internal-links-resolve',
  AnchorLinksResolve: 'anchor-links-resolve',
  // manifest rules
  ManifestValid: 'manifest-valid',
  ManifestRefsExist: 'manifest-refs-exist',
  MaxManifestSize: 'max-manifest-size',
  // built-docs rules, only run with `validate --dist`
  DistManifestExists: 'dist-manifest-exists',
  DistManifestValid: 'dist-manifest-valid',
  DistManifestMatchesDocs: 'dist-manifest-matches-docs',
  DistManifestStale: 'dist-manifest-stale',
} as const;

export type Rule = (typeof Rule)[keyof typeof Rule];

/**
 * Id of a writing-style rule, always `style-` plus the kebab-case name of the Grafana Writers'
 * Toolkit rule it comes from, so `Grafana.ReferTo` is reported as `style-refer-to`. These are
 * derived from the vendored rule definitions rather than enumerated in `Rule`, so `ALLOWED_RULES`
 * in `rules/style.ts` stays the single source of truth for which ones exist.
 */
export type StyleRuleId = `style-${string}`;

/**
 * A diagnostic reported by a rule runner.
 */
export interface Diagnostic {
  rule: Rule | StyleRuleId;
  severity: Severity;
  file?: string;
  line?: number;
  title: string;
  detail: string;
  /**
   * Authoritative documentation for this rule. Set on writing-style diagnostics so a reader - or
   * an agent fixing them - can look up the full guidance for a rule only once they have tripped it.
   */
  url?: string;
}

/**
 * The screenshots that `info.screenshots` in `plugin.json` lists. A docs page may show one from where the
 * plugin keeps it, instead of from the docs folder.
 */
export interface PluginScreenshots {
  /** The absolute path of the folder the screenshot paths resolve against: `src` in the repository, the plugin root in built docs. */
  root: string;
  /** The `path` of each screenshot, as written in `plugin.json`. */
  paths: string[];
}

/**
 * Data available to rule runners. Grows as slices add more rule categories.
 */
export interface ValidationInput {
  docsPath: string;
  /**
   * `source` checks the docs folder in the plugin repository. `dist` checks the built docs that ship
   * in the plugin archive, where `docsPath` is the folder `build` wrote the pages and `manifest.json`
   * to. Defaults to `source`.
   */
  mode?: 'source' | 'dist';
  /**
   * The `docsPath` exactly as written in `plugin.json`. Drives the `docs-path-valid` rule, which reports
   * nothing when this is unset.
   */
  docsPathSetting?: string;
  /**
   * The plugin's `type` from `plugin.json`, such as `panel` or `datasource`. Drives the
   * `required-pages` rule, which reports nothing when this is unset.
   */
  pluginType?: string;
  /**
   * Values from `plugin.json` that snippets show. When this is unset, `snippet-text-current` skips
   * the snippets that need a value.
   */
  snippetValues?: SnippetValues;
  /**
   * The plugin's screenshots. Image references to them may leave the docs folder. When this is unset,
   * every reference outside the docs folder is reported.
   */
  screenshots?: PluginScreenshots;
}

/**
 * The result of running validation.
 */
export interface ValidationResult {
  valid: boolean;
  diagnostics: Diagnostic[];
}

/**
 * A function that checks rules and returns diagnostics.
 */
export type RuleRunner = (input: ValidationInput) => Diagnostic[] | Promise<Diagnostic[]>;
