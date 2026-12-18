// The pages the browser checks visit. layouts.spec.ts and the accessibility scans share these
// lists, so a page added, moved or retired here changes every check that covers it.

export interface SitePage {
  name: string;
  path: string;
}

/** The navigation sections in their fixed order, each with its pages; the section link opens the first. */
export const SECTIONS: readonly { label: string; pages: readonly string[] }[] = [
  { label: "Editors", pages: ["/ngne-docs/sprite-editor/guide"] },
  { label: "Engine", pages: ["/ngne-docs/engine/architecture"] },
  { label: "Examples", pages: ["/ngne-docs/examples/first-scene", "/ngne-docs/examples/sprite-on-map"] },
  { label: "API", pages: ["/ngne-docs/engine/api/browser-game", "/ngne-docs/engine/api/frame"] },
];

/** The home page, the Contributing page and the layout samples: the parts every reading page shares. */
export const LAYOUT_PAGES: readonly SitePage[] = [
  { name: "home", path: "/ngne-docs/" },
  { name: "contributing", path: "/ngne-docs/contributing" },
  { name: "tutorial", path: "/ngne-docs/layouts/tutorial/change-a-setting" },
  { name: "editor guide", path: "/ngne-docs/layouts/editor-guide" },
  { name: "API entry", path: "/ngne-docs/layouts/api-entry" },
  { name: "interactive example", path: "/ngne-docs/layouts/interactive-example" },
];

/** The example pages, each with a WebGPU scene and its static fallback. */
export const EXAMPLE_PAGES: readonly SitePage[] = [
  { name: "first scene", path: "/ngne-docs/examples/first-scene" },
  { name: "sprite on a map", path: "/ngne-docs/examples/sprite-on-map" },
];

/** Imported pages with Mermaid diagrams: how many each draws, and the generated Markdown it is built from. */
export const DIAGRAM_PAGES: readonly (SitePage & { diagrams: number; source: string })[] = [
  {
    name: "engine architecture",
    path: "/ngne-docs/engine/architecture",
    diagrams: 6,
    source: "docs/engine/generated/architecture.md",
  },
];
