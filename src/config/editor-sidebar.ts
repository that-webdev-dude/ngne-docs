import type { PluginOptions } from "@docusaurus/plugin-content-docs";
import { GENERATED } from "../build/generate.ts";
import type { SuiteProduct } from "../build/pins.ts";

type Sidebar = Awaited<ReturnType<PluginOptions["sidebarItemsGenerator"]>>;

/** The pages every editor has, in order: the overview is written here, the others are imported. */
const PAGES = [
  { slug: "overview", id: "overview", label: "Overview" },
  { slug: "guide", id: `${GENERATED}/guide`, label: "Guide" },
  { slug: "formats", id: `${GENERATED}/formats`, label: "File formats" },
];

/**
 * The sidebar of the Editors section: every editor's pages, grouped by editor, the same on all of
 * them. Each editor has a docs folder of its own, and a sidebar can only name the pages of its own
 * folder by ID, so the pages of the other editors are plain links.
 */
export function editorSidebar(current: SuiteProduct, editors: readonly SuiteProduct[]): Sidebar {
  return editors.map((editor) => ({
    type: "category",
    label: editor.name,
    collapsible: false,
    collapsed: false,
    items: PAGES.map(({ slug, id, label }) =>
      editor === current ? { type: "doc", id, label } : { type: "link", href: `/${editor.id}/${slug}`, label },
    ),
  }));
}
