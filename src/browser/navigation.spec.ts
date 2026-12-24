// The site's navigation: its sections in their fixed order, the pages each one leads to, and the
// footer's Help and Contributing links and reuse terms.
import { expect, test, waitForHydration, type Page } from "./environment.ts";
import { SECTIONS } from "./pages.ts";

const LABELS = SECTIONS.map(({ label }) => label);

const topLinks = (page: Page) => page.locator(".navbar__items .navbar__link");
const drawer = (page: Page) => page.locator(".navbar-sidebar");
const searchBox = (page: Page) => page.getByRole("combobox", { name: "Search" }).or(page.getByRole("textbox", { name: "Search" }));

async function open(page: Page, path: string): Promise<void> {
  const response = await page.goto(path);
  expect(response?.status(), path).toBe(200);
  await waitForHydration(page);
}

test("the navigation bar shows all five sections in order", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await open(page, "/ngne-docs/");
  // The whole list, in order.
  expect(LABELS).toEqual(["Get started", "Editors", "Engine", "Examples", "API"]);
  await expect(topLinks(page)).toHaveText(LABELS);
  for (const link of await topLinks(page).all()) await expect(link).toBeVisible();
});

for (const { label, pages } of SECTIONS) {
  test(`${label}: the section link opens its first page, and every page of the section is linked there`, async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await open(page, "/ngne-docs/");
    await topLinks(page).filter({ hasText: label }).click();
    await expect(page).toHaveURL(new RegExp(`${pages[0]}$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

    const sidebar = page.getByRole("navigation", { name: "Docs sidebar" });
    const listed = await sidebar.getByRole("link").evaluateAll((links) => links.map((link) => link.getAttribute("href")));
    expect(listed).toEqual(pages);

    for (const path of pages) {
      await open(page, path);
      await expect(page.locator(".navbar__items .navbar__link--active")).toHaveText([label]);
    }
  });
}

test("at 375 px the menu lists the same sections in the same order, each opening its page", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  for (const { label, pages } of SECTIONS) {
    await open(page, "/ngne-docs/");
    await page.getByRole("button", { name: "Toggle navigation bar" }).click();
    const links = drawer(page).locator(".menu__link");
    await expect(links).toHaveText(LABELS);
    await links.filter({ hasText: label }).click();
    await expect(page).toHaveURL(new RegExp(`${pages[0]}$`));
  }
});

for (const width of [1280, 997, 996, 375]) {
  test(`at ${width} px the search box is visible and inside the window`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await open(page, "/ngne-docs/");
    await expect(searchBox(page)).toBeVisible();
    await expect(searchBox(page)).toBeInViewport({ ratio: 1 });
  });
}

test("the footer of every page links to the Help page", async ({ page }) => {
  await open(page, "/ngne-docs/");
  // The sitemap lists every page of the build; read each one's own HTML.
  const footers = await page.evaluate(async () => {
    const parse = async (url: string, type: DOMParserSupportedType) =>
      new DOMParser().parseFromString(await (await fetch(url)).text(), type);
    const sitemap = await parse("/ngne-docs/sitemap.xml", "text/xml");
    const paths = [...sitemap.querySelectorAll("loc")].map((loc) => new URL(loc.textContent).pathname);
    return Promise.all(
      paths.map(async (path) => {
        const links = (await parse(path, "text/html")).querySelectorAll('footer a[href="/ngne-docs/help"]');
        return { path, links: [...links].map((link) => link.textContent) };
      }),
    );
  });
  const paths = footers.map(({ path }) => path);
  expect(paths).toEqual(expect.arrayContaining(["/ngne-docs/", "/ngne-docs/help", ...SECTIONS.flatMap(({ pages }) => pages)]));
  expect(footers).toEqual(paths.map((path) => ({ path, links: ["Help"] })));

  await page.getByRole("contentinfo").getByRole("link", { name: "Help" }).click();
  await expect(page).toHaveURL(/\/ngne-docs\/help$/);
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
});

test("the footer links to the Contributing page and to the reuse terms", async ({ page }) => {
  await open(page, "/ngne-docs/");
  const footer = page.getByRole("contentinfo");
  for (const terms of ["Text: CC BY 4.0", "Code: MIT", "Sample artwork: CC0 1.0"]) await expect(footer).toContainText(terms);
  await expect(footer.getByRole("link", { name: "Reuse terms in full" })).toHaveAttribute(
    "href",
    "https://github.com/that-webdev-dude/ngne-docs/blob/main/README.md#licence",
  );
  await footer.getByRole("link", { name: "Contributing" }).click();
  await expect(page).toHaveURL(/\/ngne-docs\/contributing$/);
  await expect(page.getByRole("heading", { level: 1, name: "Contributing" })).toBeVisible();
});
