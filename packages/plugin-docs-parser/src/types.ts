/**
 * Core types for the plugin documentation renderer.
 *
 * These types define the structure of documentation manifests and pages.
 */

/**
 * Represents a documentation page in the manifest.
 */
export interface Page {
  /**
   * The display title of the page.
   */
  title: string;

  /**
   * The URL slug for the page.
   */
  slug: string;

  /**
   * The relative path to the markdown file (e.g., "installation.md").
   */
  file: string;

  /**
   * Optional headings (h2, h3) extracted from the page's markdown body.
   * Present only on pages backed by a real file; omitted on category nodes.
   */
  headings?: Heading[];

  /**
   * Optional nested child pages.
   */
  children?: Page[];

  /**
   * Parsed frontmatter metadata. Present in self-contained manifests, where page content is
   * inlined rather than fetched separately from the file the manifest points at.
   */
  frontmatter?: Frontmatter;

  /**
   * Raw markdown body with frontmatter stripped. Present in self-contained manifests.
   */
  content?: string;
}

/**
 * The documentation manifest that defines the structure and navigation.
 */
export interface Manifest {
  /**
   * The manifest schema version. Readers that are never redeployed depend on the shape, so only add
   * optional fields. Never remove, rename or retype one.
   */
  version: string;

  /**
   * The title of the documentation.
   */
  title: string;

  /**
   * The list of documentation pages.
   */
  pages: Page[];
}

/**
 * A collection of markdown files indexed by their file path.
 */
export interface MarkdownFiles {
  [filePath: string]: string;
}

/**
 * A heading extracted from parsed markdown content.
 */
export interface Heading {
  /** The heading text content (HTML tags stripped). */
  text: string;
  /** The heading level (2 for h2, 3 for h3). */
  level: number;
  /** The heading's id attribute for anchor linking. */
  id: string;
}

/**
 * Frontmatter metadata from a markdown file.
 */
export interface Frontmatter {
  /**
   * The display title of the page.
   */
  title: string;

  /**
   * A brief description of the page content.
   */
  description: string;

  /**
   * The position of this page in the sidebar navigation (used for sorting).
   * Pages with lower numbers appear first.
   */
  sidebar_position?: number;

  /**
   * Optional custom URL slug. If not provided, generated from file path.
   */
  slug?: string;

  /**
   * Optional search keywords for the page.
   */
  keywords?: string[];
}
