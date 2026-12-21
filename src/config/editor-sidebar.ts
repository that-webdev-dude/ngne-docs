import type { PluginOptions } from "@docusaurus/plugin-content-docs";
import { GENERATED } from "../build/generate.ts";
import type { SuiteProduct } from "../build/pins.ts";

type Sidebar = Awaited<ReturnType<PluginOptions["sidebarItemsGenerator"]>>;

interface EditorPage {
  slug: string;
  id: string;
  label: string;
}

/** The pages written here for each editor, in order: an overview, then its tutorial if it has one. */
const OVERVIEW: EditorPage = { slug: "overview", id: "overview", label: "Overview" };
const TUTORIALS: Readonly<Record<string, EditorPage>> = {
  "sprite-editor": { slug: "first-sprite", id: "first-sprite", label: "Your first sprite" },
  "tilemap-editor": { slug: "first-tilemap", id: "first-tilemap", label: "Your first tilemap" },
};

/** The pages imported from every editor. They follow the pages written here. */
const IMPORTED: readonly EditorPage[] = [
  { slug: "guide", id: `${GENERATED}/guide`, label: "Guide" },
  { slug: "formats", id: `${GENERATED}/formats`, label: "File formats" },
];

function pagesOf(editor: SuiteProduct): EditorPage[] {
  const tutorial = TUTORIALS[editor.id];
  return [OVERVIEW, ...(tutorial ? [tutorial] : []), ...IMPORTED];
}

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
    items: pagesOf(editor).map(({ slug, id, label }) =>
      editor === current ? { type: "doc", id, label } : { type: "link", href: `/${editor.id}/${slug}`, label },
    ),
  }));
}
