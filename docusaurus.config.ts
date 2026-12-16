import { readFileSync } from "node:fs";
import path from "node:path";
import type * as Preset from "@docusaurus/preset-classic";
import type { Config } from "@docusaurus/types";
import { darkCodeTheme, lightCodeTheme } from "./src/config/code-themes.ts";
import { generate } from "./src/build/generate.ts";
import { loadPins, loadSuite, PINS_PATH, SUITE_PATH } from "./src/build/pins.ts";

// Docusaurus runs from the site folder; it loads this file as CommonJS, without import.meta.
const siteDir = process.cwd();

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

export default async function createConfig(): Promise<Config> {
  await generateOnce();

  const pins = loadPins(siteDir);
  const suite = loadSuite(siteDir);
  const documented = suite.products.filter((product) => product.route !== null);

  return {
    title: "NGNE Docs",
    tagline: "Documentation for the NGNE engine and editors",
    url: "https://that-webdev-dude.github.io",
    baseUrl: "/ngne-docs/",
    organizationName: "that-webdev-dude",
    projectName: "ngne-docs",
    trailingSlash: false,
    onBrokenLinks: "throw",
    onBrokenAnchors: "throw",
    onDuplicateRoutes: "throw",
    markdown: {
      format: "detect",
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
          sidebarPath: "./sidebars.ts",
        },
      ]),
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
    ],

    themes: [
      [
        "@easyops-cn/docusaurus-search-local",
        {
          hashed: true,
          language: ["en"],
          indexBlog: false,
          indexPages: true,
          docsRouteBasePath: documented.map((product) => product.id),
          docsDir: documented.map((product) => path.join("docs", product.id)),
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
        items: [
          ...documented.map((product) => ({
            to: product.route!,
            label: product.name,
            position: "left" as const,
          })),
          { to: "/examples/first-scene", label: "Example scene", position: "left" },
        ],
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
          { title: "This site", items: [{ label: "Layout samples", to: "/layouts" }] },
        ],
      },
      prism: { theme: lightCodeTheme, darkTheme: darkCodeTheme },
    } satisfies Preset.ThemeConfig,
  };
}
