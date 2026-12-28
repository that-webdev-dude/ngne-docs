import { copyFileSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import { darkCodeTheme, lightCodeTheme } from "./src/config/code-themes.ts";
import { CONNECTED_DIR, connectedProject } from "./src/build/connected-project.ts";
import { FINISHED, STARTER, writeDownloads } from "./src/build/first-project.ts";
import { apiSlug, generate } from "./src/build/generate.ts";
import { editorSidebar } from "./src/config/editor-sidebar.ts";
import { loadPins, loadSuite, PINS_PATH, SUITE_PATH } from "./src/build/pins.ts";

// Docusaurus runs from the site folder; it loads this file as CommonJS, without import.meta.
const siteDir = process.cwd();
const BASE_URL = "/ngne-docs/";
const REUSE_TERMS = "https://github.com/that-webdev-dude/ngne-docs/blob/main/README.md#licence";

// Docusaurus loads this file more than once per build; generate once per set of inputs.
const memo = globalThis as { ngneDocsGenerated?: { key: string; done: Promise<unknown> } };

async function generateOnce(): Promise<void> {
  const key = readFileSync(path.join(siteDir, PINS_PATH), "utf8") + readFileSync(path.join(siteDir, SUITE_PATH), "utf8");
  if (memo.ngneDocsGenerated?.key === key) {
    await memo.ngneDocsGenerated.done;
    return;
  }
  const done = generate(siteDir).then((report) => {
    console.log(`[ngne-docs] generated ${report.pages.length} pages`);
    const { missingExports, unlisted, undocumented } = report.inventory;
    console.log(
      `[ngne-docs] API inventory: ${missingExports.length} listed but not exported, ` +
        `${unlisted.length} exported but not listed, ${undocumented.length} without TSDoc`,
    );
  });
  memo.ngneDocsGenerated = { key, done };
  await done;
}

/** A module of Mermaid, its packages or the Mermaid theme. */
const MERMAID_MODULE = /[\\/]node_modules[\\/](mermaid|@mermaid-js[\\/][^\\/]+|@docusaurus[\\/]theme-mermaid)[\\/]/;

/** The parts of a webpack chunk that tell where it is loaded from. */
interface LoadedChunk {
  groupsIterable: Iterable<{ origins: { module?: { nameForCondition(): string | null } | null }[] }>;
}

/** True when every import that loads the chunk is in Mermaid's own code. */
function loadedByMermaid(chunk: LoadedChunk): boolean {
  return [...chunk.groupsIterable].every((group) =>
    group.origins.every((origin) => MERMAID_MODULE.test(origin.module?.nameForCondition() ?? "")),
  );
}

/** True when the module is only in chunks that Mermaid loads itself. */
function usedOnlyByMermaid<Module>(
  module: Module,
  { chunkGraph }: { chunkGraph: { getModuleChunksIterable(module: Module): Iterable<LoadedChunk> } },
): boolean {
  const chunks = [...chunkGraph.getModuleChunksIterable(module)];
  return chunks.length > 0 && chunks.every(loadedByMermaid);
}

export default async function createConfig(): Promise<Config> {
  await generateOnce();

  const pins = loadPins(siteDir);
  const suite = loadSuite(siteDir);
  const documented = suite.products.filter((product) => product.route !== null);
  const engine = documented.find((product) => product.id === pins.engine.id);
  const editors = documented.filter((product) => product.id !== pins.engine.id);
  if (!engine || editors.length === 0) throw new Error(`${SUITE_PATH} needs a route for the engine and for an editor`);

  // The sections of the top navigation, in their fixed order: Get started, Editors, Engine,
  // Examples, API. Each link opens the section's first page and is marked as current on every page
  // of the section.
  const sections = [
    { label: "Get started", to: "/get-started/is-ngne-right-for-me", activeBaseRegex: `^${BASE_URL}get-started/` },
    { label: "Editors", to: editors[0].route!, activeBaseRegex: `^${BASE_URL}(${editors.map(({ id }) => id).join("|")})/` },
    { label: "Engine", to: engine.route!, activeBaseRegex: `^${BASE_URL}${engine.id}/(?!api/)` },
    { label: "Examples", to: "/examples/first-scene", activeBaseRegex: `^${BASE_URL}examples/` },
    {
      label: "API",
      to: `/${pins.api.product}/api/${apiSlug(pins.api.symbols[0])}`,
      activeBaseRegex: `^${BASE_URL}${pins.api.product}/api/`,
    },
  ];

  // The docs folders that search covers: each is served under its own name.
  const searchable = ["get-started", ...documented.map((product) => product.id), "examples"];

  return {
    title: "NGNE Docs",
    tagline: "Documentation for the NGNE engine and editors",
    url: "https://that-webdev-dude.github.io",
    baseUrl: BASE_URL,
    organizationName: "that-webdev-dude",
    projectName: "ngne-docs",
    trailingSlash: false,
    onBrokenLinks: "throw",
    onBrokenAnchors: "throw",
    onDuplicateRoutes: "throw",
    markdown: {
      format: "detect",
      // A `mermaid` code block is drawn as a diagram by src/theme/Mermaid, in Markdown and MDX
      // alike, so imported pages keep their source untouched.
      mermaid: true,
      hooks: { onBrokenMarkdownLinks: "throw", onBrokenMarkdownImages: "throw" },
    },
    i18n: { defaultLocale: "en", locales: ["en"] },
    customFields: { engineVersion: pins.engine.version },

    presets: [
      [
        "classic",
        {
          docs: false,
          blog: false,
          theme: { customCss: "./src/css/custom.css" },
        } satisfies Preset.Options,
      ],
    ],

    plugins: [
      ...documented.map((product) => [
        "@docusaurus/plugin-content-docs",
        {
          id: product.id,
          path: path.join("docs", product.id),
          routeBasePath: product.id,
          ...(product === engine
            ? { sidebarPath: "./src/config/engine-sidebars.ts" }
            : { sidebarPath: "./sidebars.ts", sidebarItemsGenerator: () => editorSidebar(product, editors) }),
        },
      ]),
      // The Get started pages and the example pages. Each sidebar is generated from the folder.
      ["@docusaurus/plugin-content-docs", { id: "get-started", path: path.join("docs", "get-started"), routeBasePath: "get-started" }],
      ["@docusaurus/plugin-content-docs", { id: "examples", path: path.join("docs", "examples"), routeBasePath: "examples" }],
      // One sample of each page layout, with placeholder content. Its sidebar is generated from
      // the folder. It is left out of search.
      [
        "@docusaurus/plugin-content-docs",
        { id: "layouts", path: path.join("docs", "layouts"), routeBasePath: "layouts" },
      ],
      // A page shows code from a compiled file by importing it with `?raw`, as a string.
      () => ({
        name: "ngne-docs-raw-source",
        configureWebpack: (config) => {
          for (const rule of config.module?.rules ?? []) {
            if (rule && typeof rule === "object" && rule.resourceQuery === undefined) rule.resourceQuery = { not: [/^\?raw$/] };
          }
          return { module: { rules: [{ resourceQuery: /^\?raw$/, type: "asset/source" }] } };
        },
      }),
      // package.json declares "type": "module", so webpack would parse the files Docusaurus
      // generates in .docusaurus/ as strict ES modules, which reject their require.resolveWeak.
      () => ({
        name: "ngne-docs-generated-modules",
        configureWebpack: () => ({
          module: { rules: [{ test: /[\\/]\.docusaurus[\\/].*\.js$/, type: "javascript/auto" }] },
        }),
      }),
      // The Mermaid theme imports the optional @mermaid-js/layout-elk package behind a flag that is
      // false when the package is not installed. The build compiles that async code for older
      // browsers, which keeps the import where webpack can no longer drop it, so webpack fails to
      // resolve the package. The alias resolves it to an empty module; the code never runs.
      () => ({
        name: "ngne-docs-mermaid-without-elk",
        configureWebpack: () => ({ resolve: { alias: { "@mermaid-js/layout-elk": false } } }),
      }),
      // Mermaid loads its parsers and diagram types in many small chunks. Docusaurus moves modules
      // shared by half as many chunks as the site has pages into one `common` chunk that every docs
      // page loads, and on a site this small Mermaid's own chunks pass that bar. This group keeps a
      // module that only Mermaid's lazily loaded chunks use out of `common`, so it loads with a
      // diagram and nowhere else.
      () => ({
        name: "ngne-docs-mermaid-chunks",
        configureWebpack: (_config, isServer) =>
          isServer
            ? {}
            : {
                optimization: {
                  splitChunks: {
                    cacheGroups: {
                      mermaid: { priority: 45, chunks: "async", reuseExistingChunk: true, test: usedOnlyByMermaid },
                    },
                  },
                },
              },
      }),
      // Generated editor modules reference their files with `new URL("./x.png", import.meta.url)`.
      // Docusaurus's url-loader and file-loader rules would turn such a file into a JavaScript
      // module; leaving `new URL()` to webpack emits the file itself.
      () => ({
        name: "ngne-docs-asset-urls",
        configureWebpack: (config) => {
          for (const rule of config.module?.rules ?? []) {
            if (!rule || typeof rule !== "object" || !Array.isArray(rule.use)) continue;
            const legacy = rule.use.some(
              (use) => typeof use === "object" && use !== null && /[\\/](url|file)-loader[\\/]/.test(String(use.loader)),
            );
            if (legacy) rule.dependency = { not: ["url"] };
          }
          return {};
        },
      }),
      // The Inter font file ships with the site, so its licence does too: the build copies the
      // package's licence text beside the font file and fails if the font file is not there.
      () => ({
        name: "ngne-docs-font-licence",
        postBuild: ({ outDir }) => {
          const fonts = path.join(outDir, "assets", "fonts");
          const inter = readdirSync(fonts).filter((file) => /^inter-latin-wght-normal-\w+\.woff2$/.test(file));
          if (inter.length !== 1) throw new Error(`Expected one Inter font file in ${fonts}, found ${inter.length}`);
          copyFileSync(
            path.join(siteDir, "node_modules", "@fontsource-variable", "inter", "LICENSE"),
            path.join(fonts, "inter-LICENSE.txt"),
          );
        },
      }),
      // The connected project's export folders are the sample art's, which its ZIP puts in place. The
      // same folders are joined for the type check by `rootDirs` in tsconfig.json.
      () => ({
        name: "ngne-docs-connected-project-exports",
        configureWebpack: () => ({
          resolve: {
            alias: {
              [path.join(siteDir, CONNECTED_DIR, "src", "hero")]: path.join(siteDir, "examples", "sample-art", "hero"),
              [path.join(siteDir, CONNECTED_DIR, "src", "map")]: path.join(siteDir, "examples", "sample-art", "map"),
            },
          },
        }),
      }),
      // The projects' ZIPs, written from the files in examples/ and not committed.
      () => ({
        name: "ngne-docs-project-downloads",
        postBuild: ({ outDir }) => writeDownloads(siteDir, outDir, [STARTER, FINISHED, connectedProject(pins)]),
      }),
    ],

    themes: [
      "@docusaurus/theme-mermaid",
      [
        "@easyops-cn/docusaurus-search-local",
        {
          hashed: true,
          language: ["en"],
          indexBlog: false,
          indexPages: true,
          docsRouteBasePath: searchable,
          docsDir: searchable.map((dir) => path.join("docs", dir)),
          docsPluginIdForPreferredVersion: pins.engine.id,
          highlightSearchTermsOnTargetPage: false,
          ignoreFiles: [/^layouts(\/|$)/],
        },
      ],
    ],

    themeConfig: {
      colorMode: { defaultMode: "dark", disableSwitch: false, respectPrefersColorScheme: false },
      docs: { sidebar: { hideable: false } },
      navbar: {
        title: "NGNE Docs",
        items: sections.map((section) => ({ ...section, position: "left" as const })),
      },
      footer: {
        style: "dark",
        links: [
          ...suite.products.map((product) => ({
            title: product.name,
            items: [
              { label: "Source", href: product.source },
              ...(product.app ? [{ label: "Open the app", href: product.app }] : []),
              ...(product.package ? [{ label: "npm package", href: product.package }] : []),
            ],
          })),
          {
            title: "This site",
            items: [
              { label: "Help", to: "/help" },
              { label: "Contributing", to: "/contributing" },
              { label: "Layout samples", to: "/layouts" },
            ],
          },
        ],
        // The short form; README.md states the terms in full.
        copyright:
          "Text: CC BY 4.0. Code: MIT. Sample artwork: CC0 1.0. Product documentation, exported code and the " +
          `Inter font keep their own terms. <a href="${REUSE_TERMS}">Reuse terms in full</a>`,
      },
      prism: { theme: lightCodeTheme, darkTheme: darkCodeTheme },
    } satisfies Preset.ThemeConfig,
  };
}
