import { expect, test, waitForHydration, type Page } from "./environment.ts";
import { EDITOR_OVERVIEWS, EDITOR_PAGES, ENGINE_PAGES, GET_STARTED_PAGES, LAYOUT_PAGES } from "./pages.ts";

const pageOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const layout of [...LAYOUT_PAGES, ...GET_STARTED_PAGES, ...EDITOR_PAGES, ...ENGINE_PAGES]) {
  test(`${layout.name}: at 375 px the page does not scroll sideways and the navigation collapses`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(layout.path);
    expect(await pageOverflow(page)).toBeLessThanOrEqual(0);
    await expect(page.getByRole("button", { name: "Toggle navigation bar" })).toBeVisible();
    await expect(page.locator(".navbar__items .navbar__link").first()).toBeHidden();
  });
}

test("the home page names each product's kind and gives each a starting action", async ({ page }) => {
  await page.goto("/ngne-docs/");
  await expect(page.getByText("Engine · TypeScript package")).toHaveCount(1);
  await expect(page.getByText("Editor · browser app")).toHaveCount(2);
  for (const product of ["@ngne/core", "NGNE Sprite Editor", "NGNE Tilemap Editor"]) {
    await expect(page.getByRole("heading", { level: 3, name: product })).toBeVisible();
    await expect(page.getByRole("list", { name: `${product} links` }).locator(".button--primary")).toHaveCount(1);
  }
});

/** The home page's two actions under the lead, with the address each leads to. */
const LEAD_ACTIONS = [
  { label: "Build your first project", href: "/ngne-docs/get-started/first-project" },
  { label: "Explore examples", href: "/ngne-docs/examples/first-scene" },
];

/** Each home page card's two actions, the primary first, with the address each leads to. */
const HOME_ACTIONS = [
  {
    product: "@ngne/core",
    actions: [
      { label: "Start a project", href: "/ngne-docs/get-started/first-project" },
      { label: "Run the first scene", href: "/ngne-docs/examples/first-scene" },
    ],
  },
  {
    product: "NGNE Sprite Editor",
    actions: [
      { label: "Open Sprite Editor", href: "https://that-webdev-dude.github.io/ngne-sprite-editor/" },
      { label: "Create an animation", href: "/ngne-docs/sprite-editor/first-sprite" },
    ],
  },
  {
    product: "NGNE Tilemap Editor",
    actions: [
      { label: "Open Tilemap Editor", href: "https://that-webdev-dude.github.io/ngne-tilemap-editor/" },
      { label: "Build a map", href: "/ngne-docs/tilemap-editor/first-tilemap" },
    ],
  },
];

for (const width of [1280, 375]) {
  test(`the home page at ${width} px: the lead with two actions, both captures, then two actions on each product card`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await page.goto("/ngne-docs/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Build retro 2D games with TypeScript");
    const lead = page.getByRole("list", { name: "Start here" }).getByRole("link");
    await expect(lead).toHaveText(LEAD_ACTIONS.map(({ label }) => label));
    for (const [index, { href }] of LEAD_ACTIONS.entries()) {
      await expect(lead.nth(index)).toHaveAttribute("href", href);
      await expect(lead.nth(index)).toBeInViewport({ ratio: 1 });
    }
    await expect(lead.nth(0)).toHaveClass(/button--primary/);
    await expect(lead.nth(1)).toHaveClass(/button--outline/);
    for (const name of [/sample character/, /sample map/]) {
      const capture = page.getByRole("main").getByRole("img", { name });
      await capture.scrollIntoViewIfNeeded();
      await expect(capture).toBeVisible();
      await expect.poll(() => capture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    }

    const rows: { primary: number; secondary: number }[] = [];
    for (const { product, actions } of HOME_ACTIONS) {
      const links = page.getByRole("list", { name: `${product} links` }).getByRole("link");
      await expect(links).toHaveText(actions.map(({ label }) => label));
      for (const [index, { href }] of actions.entries()) await expect(links.nth(index)).toHaveAttribute("href", href);
      await expect(links.nth(0)).toHaveClass(/button--primary/);
      await expect(links.nth(1)).not.toHaveClass(/button/);
      const [primary, secondary] = await Promise.all([links.nth(0).boundingBox(), links.nth(1).boundingBox()]);
      expect(secondary!.y, `${product}: the text link is below the button`).toBeGreaterThanOrEqual(primary!.y + primary!.height);
      rows.push({ primary: primary!.y, secondary: secondary!.y });
    }
    // Side by side, the cards' actions share two lines.
    if (width === 1280) {
      for (const row of rows) {
        expect(Math.abs(row.primary - rows[0].primary)).toBeLessThan(1);
        expect(Math.abs(row.secondary - rows[0].secondary)).toBeLessThan(1);
      }
    }
  });
}

test("the home page lists the examples, and its links to this site open a page", async ({ page }) => {
  await page.goto("/ngne-docs/");
  await expect(page.getByRole("region", { name: "See it run" }).getByRole("link")).toHaveText([
    /^First scene/,
    /^Controllable sprite/,
    /^Connected project/,
  ]);
  const links = page.getByRole("main").locator('a[href^="/ngne-docs/"]:not([href*="/img/"])');
  const hrefs = await links.evaluateAll((elements) => elements.map((element) => element.getAttribute("href")!.split("#")[0]));
  expect(hrefs).toEqual(expect.arrayContaining(LEAD_ACTIONS.map(({ href }) => href)));
  for (const href of new Set(hrefs)) {
    expect((await page.goto(href))?.status(), href).toBe(200);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

for (const { name, path, editor, app } of EDITOR_OVERVIEWS) {
  test(`${name}: "Open app" is the page's one primary action and leads to the editor`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: editor })).toBeVisible();
    const action = page.locator("article .button--primary");
    await expect(action).toHaveCount(1);
    await expect(action).toHaveAccessibleName("Open app");
    await expect(action).toHaveAttribute("href", app);
  });
}

test("a code excerpt shows its file, line numbers, a marked line and copy buttons clear of the code", async ({ page }) => {
  await page.goto("/ngne-docs/layouts/tutorial/change-a-setting");
  await waitForHydration(page);
  const block = page.locator(".theme-code-block").first();
  await expect(block).toContainText("examples/layout-samples/tutorial/settings.ts");
  await expect(page.getByText("Line 9, marked with a bar: the line to change.")).toBeVisible();
  const marked = block.locator(".theme-code-block-highlighted-line");
  await expect(marked).toHaveCount(1);
  await expect(marked).toContainText("squareColour");
  // The mark is a bar on the line number, not only a background colour.
  const bar = await marked.locator("[class*='codeLineNumber']").evaluate((element) => getComputedStyle(element).boxShadow);
  expect(bar).toContain("inset");
  const copy = block.getByRole("button", { name: /copy/i });
  await expect(copy).toBeVisible();
  expect(await copy.evaluate((element) => getComputedStyle(element).opacity)).toBe("1");
  const [button, code] = await Promise.all([copy.boundingBox(), block.locator("pre").boundingBox()]);
  expect(button!.y + button!.height).toBeLessThanOrEqual(code!.y);
});

test("lessons link to the previous and next lesson; other layouts do not", async ({ page }) => {
  await page.goto("/ngne-docs/layouts/tutorial/change-a-setting");
  const pager = page.getByRole("navigation", { name: "Docs pages" });
  await expect(pager.getByRole("link", { name: /Get the file/ })).toBeVisible();
  await expect(pager.getByRole("link", { name: /Next steps/ })).toBeVisible();
  for (const path of ["/ngne-docs/layouts/editor-guide", "/ngne-docs/layouts/api-entry"]) {
    await page.goto(path);
    await expect(page.getByRole("navigation", { name: "Docs pages" }).getByRole("link")).toHaveCount(0);
  }
});

test("a screenshot enlarges and closes by keyboard, returning focus and keeping the reader's place", async ({ page }) => {
  await page.goto("/ngne-docs/layouts/editor-guide");
  const trigger = page.getByRole("link", { name: /File menu open.*enlarge the screenshot/ });
  await trigger.focus();
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog", { name: /Enlarged screenshot/ });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Close" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);

  await trigger.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).press("Enter");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("without JavaScript a screenshot links to the full image", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/ngne-docs/layouts/editor-guide");
  const trigger = page.getByRole("link", { name: /File menu open/ });
  await expect(trigger).toHaveAttribute("href", "/ngne-docs/img/layouts/editor-menu.svg");
  await context.close();
});

test("a menu path reads as one step after another", async ({ page }) => {
  await page.goto("/ngne-docs/layouts/editor-guide");
  const path = page.locator("li", { hasText: "Choose" }).first();
  expect(await path.evaluate((element) => element.textContent?.replace(/›/g, "").replace(/\s+/g, " ").trim())).toBe(
    "Choose File, then Export…, then Sample bundle.",
  );
});

test("with reduced motion the page does not animate scrolling", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/ngne-docs/layouts/editor-guide");
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
});
