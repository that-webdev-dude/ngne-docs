// Automated accessibility scan of a page with axe-core. It complements the manual keyboard,
// focus, zoom and narrow-screen pass; it does not replace it.
import AxeBuilder from "@axe-core/playwright";
import type { TestInfo } from "@playwright/test";
import { expect, waitForHydration, type Page } from "./environment.ts";

/** The axe rule tags that make up WCAG 2.0, 2.1 and 2.2 at levels A and AA. No rule is excluded. */
export const WCAG_22_AA = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

export const THEMES = ["dark", "light"] as const;
export type Theme = (typeof THEMES)[number];

/** The annotation that records what a scan ran and what axe could not decide. */
export const SCAN_ANNOTATION = "accessibility";

/** Opens the page in the given colour theme, the way a reader's saved choice would. */
export async function openInTheme(page: Page, path: string, theme: Theme): Promise<void> {
  await page.addInitScript((choice) => window.localStorage.setItem("theme", choice), theme);
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await waitForHydration(page);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

/** Opens the page's collapsed sections: axe does not scan what a closed one hides. */
export async function openCollapsedSections(page: Page): Promise<void> {
  const closed = page.locator("main details:not([open])");
  for (let left = await closed.count(); left > 0; left--) {
    await closed.first().locator("> summary").click();
    await expect(closed).toHaveCount(left - 1);
  }
  // While a section opens, its content is cut off at a growing height.
  await expect(page.locator('main details > div[style*="hidden"]')).toHaveCount(0);
}

/** Scans the page as it is now against WCAG 2.2 AA and fails on any violation. */
export async function expectNoViolations(page: Page, testInfo: TestInfo): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_22_AA).analyze();
  const rules = results.passes.length + results.violations.length + results.incomplete.length + results.inapplicable.length;
  testInfo.annotations.push({
    type: SCAN_ANNOTATION,
    description: JSON.stringify({ rules, needsReview: results.incomplete.map(({ id }) => id) }),
  });
  const violations = results.violations.map(
    ({ id, impact, help, nodes }) => `${id} (${impact}): ${help}\n${nodes.map(({ target }) => `  ${target.join(" ")}`).join("\n")}`,
  );
  expect(violations, "WCAG 2.2 AA violations").toEqual([]);
}
