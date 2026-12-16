// The pages the browser checks visit. layouts.spec.ts and the accessibility scans share these
// lists, so a page added, moved or retired here changes every check that covers it.

export interface SitePage {
  name: string;
  path: string;
}

/** The home page and the layout samples: the parts every reading page shares. */
export const LAYOUT_PAGES: readonly SitePage[] = [
  { name: "home", path: "/ngne-docs/" },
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
