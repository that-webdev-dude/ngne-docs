import { expectNoViolations, openCollapsedSections, openInTheme, THEMES } from "./accessibility.ts";
import { expect, test } from "./environment.ts";
import { DIAGRAM_PAGES, EDITOR_PAGES, ENGINE_PAGES, EXAMPLE_PAGES, GET_STARTED_PAGES, LAYOUT_PAGES } from "./pages.ts";

// Runs without a WebGPU adapter, so the example pages show their static fallback.
// accessibility-scene.spec.ts scans them with the scene's controls.
for (const theme of THEMES) {
  for (const target of [...LAYOUT_PAGES, ...GET_STARTED_PAGES, ...EDITOR_PAGES, ...ENGINE_PAGES]) {
    test(`${target.name}, ${theme} theme: no WCAG 2.2 AA violations`, async ({ page }, testInfo) => {
      await openInTheme(page, target.path, theme);
      await openCollapsedSections(page);
      await expectNoViolations(page, testInfo);
    });
  }

  for (const target of EXAMPLE_PAGES) {
    test(`${target.name} with the static fallback, ${theme} theme: no WCAG 2.2 AA violations`, async ({ page }, testInfo) => {
      await openInTheme(page, target.path, theme);
      await expect(page.getByText(/WebGPU is not available in this browser/)).toBeVisible();
      await expectNoViolations(page, testInfo);
    });
  }

  for (const target of DIAGRAM_PAGES) {
    test(`${target.name} with its diagrams drawn, ${theme} theme: no WCAG 2.2 AA violations`, async ({ page }, testInfo) => {
      await openInTheme(page, target.path, theme);
      await expect(page.locator(".docusaurus-mermaid-container > svg")).toHaveCount(target.diagrams);
      await expectNoViolations(page, testInfo);
    });
  }
}

// axe cannot decide whether a link set in code is told apart from the text around it; the
// underline settles it.
for (const target of EXAMPLE_PAGES) {
  test(`${target.name}: links in the text are underlined, not marked by colour alone`, async ({ page }) => {
    await page.goto(target.path);
    const links = page.locator("article p a");
    expect(await links.count()).toBeGreaterThan(0);
    for (const link of await links.all()) {
      expect(await link.evaluate((element) => getComputedStyle(element).textDecorationLine)).toBe("underline");
    }
  });
}
