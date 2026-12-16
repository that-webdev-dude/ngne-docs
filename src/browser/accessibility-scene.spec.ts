import { expectNoViolations, openInTheme, THEMES } from "./accessibility.ts";
import { expect, requireAdapter, test } from "./environment.ts";
import { EXAMPLE_PAGES } from "./pages.ts";

// Runs with a WebGPU adapter, so the example pages show the canvas and its Start and Stop
// buttons. Without an adapter these checks are skipped: accessibility.spec.ts covers the fallback.
for (const theme of THEMES) {
  for (const target of EXAMPLE_PAGES) {
    test(`${target.name} with the scene's controls, ${theme} theme: no WCAG 2.2 AA violations`, async ({ page }, testInfo) => {
      await openInTheme(page, target.path, theme);
      await requireAdapter(page, testInfo);
      await expect(page.getByRole("button", { name: "Start" })).toBeEnabled();
      await expectNoViolations(page, testInfo);
    });
  }
}
