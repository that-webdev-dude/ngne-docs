import { expect, test, waitForHydration, type Page } from "./environment.ts";
import { EDITOR_OVERVIEWS, EDITOR_PAGES, GET_STARTED_PAGES, LAYOUT_PAGES } from "./pages.ts";

const pageOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);

for (const layout of [...LAYOUT_PAGES, ...GET_STARTED_PAGES, ...EDITOR_PAGES]) {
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
