// The site's font: Inter, served by the site itself under /ngne-docs/, with its licence beside it,
// and the rest of the font stack in its place when the file does not load.
import { expect, test, waitForHydration, type Page } from "./environment.ts";
import { LAYOUT_PAGES, type SitePage } from "./pages.ts";

/** The one font file the site serves: Inter's Latin subset, upright, every weight. */
const INTER_FILE = /^\/ngne-docs\/assets\/fonts\/inter-latin-wght-normal-\w+\.woff2$/;

/** Every page with shared parts, and a page with a character outside the Latin subset (→). */
const FONT_PAGES: readonly SitePage[] = [...LAYOUT_PAGES, { name: "sprite editor guide", path: "/ngne-docs/sprite-editor/guide" }];

/** The URLs of the fonts and style sheets the page requests from now on. */
function recordRequests(page: Page): { fonts: string[]; styles: string[] } {
  const seen = { fonts: [] as string[], styles: [] as string[] };
  page.on("request", (request) => {
    if (request.resourceType() === "font") seen.fonts.push(request.url());
    if (request.resourceType() === "stylesheet") seen.styles.push(request.url());
  });
  return seen;
}

async function openAndWaitForFonts(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await waitForHydration(page);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
}

/** The prose samples: the first heading and the first paragraph in main with no code inside. */
const SAMPLES = ['[data-font-sample="heading"]', '[data-font-sample="paragraph"]'] as const;

async function markSamples(page: Page): Promise<void> {
  const marked = await page.evaluate(() => {
    const plain = (selector: string) =>
      [...document.querySelectorAll(selector)].find((element) => element.textContent!.trim() && !element.querySelector("code, kbd, pre, svg"));
    const heading = plain("main h1, main h2, main h3");
    const paragraph = plain("main p");
    heading?.setAttribute("data-font-sample", "heading");
    paragraph?.setAttribute("data-font-sample", "paragraph");
    return Boolean(heading && paragraph);
  });
  expect(marked, "the page has a heading and a paragraph without code").toBe(true);
}

/** The fonts Chrome drew the element's text with (its descendants' too), as its DevTools report them. */
async function renderedFonts(page: Page, selector: string): Promise<{ familyName: string; isCustomFont: boolean }[]> {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send("DOM.enable");
    await cdp.send("CSS.enable");
    const { root } = await cdp.send("DOM.getDocument", { depth: -1 });
    const { nodeId } = await cdp.send("DOM.querySelector", { nodeId: root.nodeId, selector });
    expect(nodeId, `${selector} is on the page`).toBeGreaterThan(0);
    const { fonts } = await cdp.send("CSS.getPlatformFontsForNode", { nodeId });
    return fonts;
  } finally {
    await cdp.detach();
  }
}

/** The load status of each Inter face the page declares. */
const interStatus = (page: Page) =>
  page.evaluate(() => [...document.fonts].filter((face) => face.family.replace(/"/g, "") === "Inter").map((face) => face.status));

for (const target of FONT_PAGES) {
  test(`${target.name}: text is drawn in Inter, loaded from this site only`, async ({ page, baseURL }) => {
    const requests = recordRequests(page);
    await openAndWaitForFonts(page, target.path);

    const origin = new URL(baseURL!).origin;
    for (const url of [...requests.fonts, ...requests.styles]) {
      expect(new URL(url).origin, url).toBe(origin);
      expect(new URL(url).pathname, url).toMatch(/^\/ngne-docs\//);
    }
    const files = [...new Set(requests.fonts.map((url) => new URL(url).pathname))];
    expect(files).toHaveLength(1);
    expect(files[0]).toMatch(INTER_FILE);
    expect(await interStatus(page)).toEqual(["loaded"]);

    // A heading (weight 650) and body text (400) are both drawn with the bundled file.
    await markSamples(page);
    for (const selector of SAMPLES) {
      const fonts = await renderedFonts(page, selector);
      expect(fonts.length, selector).toBeGreaterThan(0);
      for (const font of fonts) {
        expect(font.isCustomFont, `${selector}: ${font.familyName}`).toBe(true);
        expect(font.familyName, selector).toMatch(/^Inter\b/);
      }
    }
  });
}

test("when the font file fails to load, the rest of the font stack draws the text", async ({ page }) => {
  await page.route("**/*.woff2", (route) => route.abort());
  await openAndWaitForFonts(page, "/ngne-docs/");

  expect(await interStatus(page)).toEqual(["error"]);
  const stack = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
  expect(stack).toMatch(/^Inter, system-ui, /);
  await markSamples(page);
  for (const selector of SAMPLES) {
    const fonts = await renderedFonts(page, selector);
    expect(fonts.length, selector).toBeGreaterThan(0);
    for (const font of fonts) {
      expect(font.isCustomFont, `${selector}: ${font.familyName}`).toBe(false);
      expect(font.familyName, selector).not.toMatch(/^Inter\b/);
    }
  }
});

test("the font's licence text is served beside the font file", async ({ page }) => {
  const requests = recordRequests(page);
  await openAndWaitForFonts(page, "/ngne-docs/");
  expect(requests.fonts).toHaveLength(1);
  const licence = await page.request.get(new URL("inter-LICENSE.txt", requests.fonts[0]).href);
  expect(licence.status()).toBe(200);
  const text = await licence.text();
  expect(text).toContain("SIL OPEN FONT LICENSE Version 1.1");
  expect(text).toMatch(/Copyright .*Inter Project Authors/);
});
