// Mermaid diagrams on imported pages: drawn in both colour themes, readable on a narrow screen,
// and replaced by a note and their Mermaid source without JavaScript.
import { readFileSync } from "node:fs";
import path from "node:path";
import { openInTheme, THEMES } from "./accessibility.ts";
import { expect, test, waitForHydration, type Page } from "./environment.ts";
import { DIAGRAM_PAGES } from "./pages.ts";

const siteDir = path.join(import.meta.dirname, "..", "..");

const drawn = (page: Page) => page.locator(".docusaurus-mermaid-container > svg");
const notes = (page: Page) => page.getByText("This diagram is drawn with JavaScript.");

/** The Mermaid code blocks of the page's generated Markdown, in order. */
function mermaidSources(file: string): string[] {
  const text = readFileSync(path.join(siteDir, file), "utf8").replace(/\r\n/g, "\n");
  return [...text.matchAll(/^```mermaid\n([\s\S]*?)\n```$/gm)].map((match) => match[1]!);
}

/** Relative luminance of the first node label's text colour: high on a dark theme, low on a light one. */
const labelLuminance = (page: Page) =>
  drawn(page)
    .first()
    .evaluate((svg) => {
      const label = svg.querySelector(".nodeLabel") ?? svg.querySelector("text");
      if (!label) throw new Error("The diagram has no node label");
      const style = getComputedStyle(label);
      const colour = label instanceof SVGTextElement ? style.fill : style.color;
      const channels = colour.match(/[\d.]+/g)!.slice(0, 3).map((value) => {
        const c = Number(value) / 255;
        return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
      });
      return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
    });

async function expectDrawn(page: Page, count: number): Promise<void> {
  await expect(drawn(page)).toHaveCount(count);
  await expect(notes(page)).toHaveCount(0);
  await expect(page.locator(".language-mermaid")).toHaveCount(0);
  for (const svg of await drawn(page).all()) {
    expect(await svg.evaluate((element: SVGSVGElement) => element.getBBox().width)).toBeGreaterThan(0);
  }
}

for (const target of DIAGRAM_PAGES) {
  test.describe(target.name, () => {
    for (const theme of THEMES) {
      test(`${theme} theme: draws all ${target.diagrams} diagrams in the theme's colours, with no code block left`, async ({ page }) => {
        await openInTheme(page, target.path, theme);
        await expectDrawn(page, target.diagrams);
        const luminance = await labelLuminance(page);
        if (theme === "dark") expect(luminance).toBeGreaterThan(0.5);
        else expect(luminance).toBeLessThan(0.5);
      });
    }

    test("switching the colour theme redraws every diagram in the new theme", async ({ page }) => {
      await openInTheme(page, target.path, "dark");
      await expectDrawn(page, target.diagrams);
      await page.getByRole("button", { name: /dark mode/i }).click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await expectDrawn(page, target.diagrams);
      expect(await labelLuminance(page)).toBeLessThan(0.5);
    });

    test("at 375 px the page does not scroll sideways; a wide diagram scrolls in its box, by keyboard too", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto(target.path);
      await waitForHydration(page);
      await expectDrawn(page, target.diagrams);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);

      // Diagrams keep their natural size: none is scaled down to the column.
      for (const svg of await drawn(page).all()) {
        const { shown, natural } = await svg.evaluate((element: SVGSVGElement) => ({
          shown: element.getBoundingClientRect().width,
          natural: element.viewBox.baseVal.width,
        }));
        expect(Math.abs(shown - natural)).toBeLessThanOrEqual(1);
      }

      const boxes = page.getByRole("group", { name: "Diagram, scrolls sideways" });
      expect(await boxes.count()).toBeGreaterThan(0);
      const box = boxes.first();
      for (const handle of await boxes.all()) {
        const bounds = (await handle.boundingBox())!;
        expect(bounds.x + bounds.width).toBeLessThanOrEqual(375);
      }
      await box.focus();
      expect(await box.evaluate((element) => getComputedStyle(element).outlineStyle)).toBe("solid");
      await page.keyboard.press("ArrowRight");
      await expect.poll(() => box.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
    });

    test("without JavaScript each diagram's place shows a note and its Mermaid source", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(target.path);
      await expect(notes(page)).toHaveCount(target.diagrams);
      const summaries = page.getByText("Mermaid source of the diagram");
      await expect(summaries).toHaveCount(target.diagrams);
      const shown = await page.locator("details pre code").allTextContents();
      expect(shown).toEqual(mermaidSources(target.source));
      // The source opens by keyboard, with no script.
      await summaries.first().focus();
      await page.keyboard.press("Enter");
      await expect(page.locator("details pre code").first()).toBeVisible();
      await context.close();
    });
  });
}
