import { expect, test, type Page } from "./environment.ts";

/** Each example page with its static image and the source link the fallback keeps. */
const SCENES = [
  {
    path: "/ngne-docs/examples/first-scene",
    image: /A dark canvas with a small turquoise square/,
    source: "examples/first-scene/scene.ts",
  },
  {
    path: "/ngne-docs/examples/controllable-sprite",
    image: /A blue-grey background with a small figure in a red hood/,
    source: "examples/first-project/src/scene.ts",
  },
  {
    path: "/ngne-docs/examples/connected-project",
    image: /A grass map with trees and flowers, where a path leads to a small shrine/,
    source: "examples/connected-project/src/scene.ts",
  },
];

for (const scene of SCENES) {
  test.describe(scene.path, () => {
    async function expectFallback(page: Page, caption: RegExp): Promise<void> {
      const image = page.getByRole("img", { name: scene.image });
      await expect(image).toBeVisible();
      expect(
        await image.evaluate((element: HTMLImageElement) => element.complete && element.naturalWidth > 0),
      ).toBe(true);
      await expect(page.getByText(caption)).toBeVisible();
      await expect(page.locator("canvas")).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Start" })).toHaveCount(0);
      await expect(page.getByRole("link", { name: scene.source })).toBeVisible();
    }

    test("with no WebGPU adapter the page shows the static image and says why", async ({ page }, testInfo) => {
      await page.goto(scene.path);
      const adapter = await page.evaluate(async () => (await navigator.gpu?.requestAdapter()) ?? null);
      testInfo.annotations.push({ type: "adapter", description: String(adapter) });
      expect(adapter, "Chrome runs without a GPU adapter").toBeNull();
      await expectFallback(page, /WebGPU is not available in this browser/);
    });

    test("in a browser without navigator.gpu the page shows the static image", async ({ page }) => {
      await page.addInitScript(() => {
        Reflect.deleteProperty(Object.getPrototypeOf(navigator) as object, "gpu");
      });
      await page.goto(scene.path);
      expect(await page.evaluate(() => "gpu" in navigator)).toBe(false);
      await expectFallback(page, /WebGPU is not available in this browser/);
    });

    test("without JavaScript the page shows the static image", async ({ browser }) => {
      const context = await browser.newContext({ javaScriptEnabled: false });
      const page = await context.newPage();
      await page.goto(scene.path);
      await expect(page.getByRole("img", { name: scene.image })).toBeVisible();
      await expect(page.getByText(/needs JavaScript and WebGPU/)).toBeVisible();
      await context.close();
    });
  });
}
