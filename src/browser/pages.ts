// The pages the browser checks visit. layouts.spec.ts and the accessibility scans share these
// lists, so a page added, moved or retired here changes every check that covers it.

export interface SitePage {
  name: string;
  path: string;
}

/** The navigation sections in their fixed order, each with its pages; the section link opens the first. */
export const SECTIONS: readonly { label: string; pages: readonly string[] }[] = [
  { label: "Get started", pages: ["/ngne-docs/get-started/is-ngne-right-for-me", "/ngne-docs/get-started/first-project"] },
  {
    label: "Editors",
    pages: [
      "/ngne-docs/sprite-editor/overview",
      "/ngne-docs/sprite-editor/first-sprite",
      "/ngne-docs/sprite-editor/guide",
      "/ngne-docs/sprite-editor/formats",
      "/ngne-docs/tilemap-editor/overview",
      "/ngne-docs/tilemap-editor/first-tilemap",
      "/ngne-docs/tilemap-editor/guide",
      "/ngne-docs/tilemap-editor/formats",
    ],
  },
  { label: "Engine", pages: ["/ngne-docs/engine/architecture", "/ngne-docs/engine/compatibility"] },
  { label: "Examples", pages: ["/ngne-docs/examples/first-scene", "/ngne-docs/examples/controllable-sprite", "/ngne-docs/examples/connected-project"] },
  { label: "API", pages: ["/ngne-docs/engine/api/browser-game", "/ngne-docs/engine/api/frame"] },
];

/** The home page, the Contributing and Help pages and the layout samples: the parts every reading page shares. */
export const LAYOUT_PAGES: readonly SitePage[] = [
  { name: "home", path: "/ngne-docs/" },
  { name: "contributing", path: "/ngne-docs/contributing" },
  { name: "help", path: "/ngne-docs/help" },
  { name: "tutorial", path: "/ngne-docs/layouts/tutorial/change-a-setting" },
  { name: "editor guide", path: "/ngne-docs/layouts/editor-guide" },
  { name: "API entry", path: "/ngne-docs/layouts/api-entry" },
  { name: "interactive example", path: "/ngne-docs/layouts/interactive-example" },
];

/** Every page of the Get started section. */
export const GET_STARTED_PAGES: readonly SitePage[] = [
  { name: "Is NGNE right for me?", path: "/ngne-docs/get-started/is-ngne-right-for-me" },
  { name: "Your first project", path: "/ngne-docs/get-started/first-project" },
];

/** Each editor's overview, with the address its "Open app" link leads to. */
export const EDITOR_OVERVIEWS: readonly (SitePage & { editor: string; app: string })[] = [
  {
    name: "Sprite Editor overview",
    path: "/ngne-docs/sprite-editor/overview",
    editor: "NGNE Sprite Editor",
    app: "https://that-webdev-dude.github.io/ngne-sprite-editor/",
  },
  {
    name: "Tilemap Editor overview",
    path: "/ngne-docs/tilemap-editor/overview",
    editor: "NGNE Tilemap Editor",
    app: "https://that-webdev-dude.github.io/ngne-tilemap-editor/",
  },
];

/** Every page of the Editors section: the overviews, the tutorials and the pages imported from each editor. */
export const EDITOR_PAGES: readonly SitePage[] = [
  ...EDITOR_OVERVIEWS,
  { name: "Your first sprite", path: "/ngne-docs/sprite-editor/first-sprite" },
  { name: "Sprite Editor guide", path: "/ngne-docs/sprite-editor/guide" },
  { name: "Sprite Editor formats", path: "/ngne-docs/sprite-editor/formats" },
  { name: "Your first tilemap", path: "/ngne-docs/tilemap-editor/first-tilemap" },
  { name: "Tilemap Editor guide", path: "/ngne-docs/tilemap-editor/guide" },
  { name: "Tilemap Editor formats", path: "/ngne-docs/tilemap-editor/formats" },
];

/** The example pages, each with a WebGPU scene and its static fallback. */
export const EXAMPLE_PAGES: readonly SitePage[] = [
  { name: "first scene", path: "/ngne-docs/examples/first-scene" },
  { name: "controllable sprite", path: "/ngne-docs/examples/controllable-sprite" },
  { name: "connected project", path: "/ngne-docs/examples/connected-project" },
];

/** The pages of the Engine section written here. The imported one is in DIAGRAM_PAGES. */
export const ENGINE_PAGES: readonly SitePage[] = [{ name: "Compatibility", path: "/ngne-docs/engine/compatibility" }];

/** Imported pages with Mermaid diagrams: how many each draws, and the generated Markdown it is built from. */
export const DIAGRAM_PAGES: readonly (SitePage & { diagrams: number; source: string })[] = [
  {
    name: "engine architecture",
    path: "/ngne-docs/engine/architecture",
    diagrams: 6,
    source: "docs/engine/generated/architecture.md",
  },
];
