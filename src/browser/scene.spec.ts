import { expect, test, type Page } from "./environment.ts";

const SCENE = "/ngne-docs/examples/first-scene";

/** Counts animation frame requests and records the scene's state events on window. */
async function instrument(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const record = window as unknown as { frames: number; sceneEvents: string[] };
    record.frames = 0;
    record.sceneEvents = [];
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) => {
      record.frames++;
      return request(callback);
    };
    window.addEventListener("ngne-docs:scene", (event) => {
      record.sceneEvents.push((event as CustomEvent<{ state: string }>).detail.state);
    });
  });
}

const frames = (page: Page) => page.evaluate(() => (window as unknown as { frames: number }).frames);
const events = (page: Page) => page.evaluate(() => (window as unknown as { sceneEvents: string[] }).sceneEvents);

async function expectFramesStopped(page: Page): Promise<void> {
  const before = await frames(page);
  await page.waitForTimeout(500);
  expect(await frames(page), "no frames are requested after release").toBeLessThanOrEqual(before + 1);
}

async function expectFramesRunning(page: Page): Promise<void> {
  const before = await frames(page);
  await page.waitForTimeout(500);
  expect(await frames(page), "frames are requested while running").toBeGreaterThan(before + 10);
}

test.beforeEach(async ({ page }, testInfo) => {
  await instrument(page);
  await page.goto(SCENE);
  const adapter = await page.evaluate(async () => {
    const found = await navigator.gpu?.requestAdapter();
    if (!found) return null;
    const { vendor, architecture, isFallbackAdapter } = found.info;
    return { vendor, architecture, isFallbackAdapter };
  });
  testInfo.annotations.push({ type: "adapter", description: JSON.stringify(adapter) });
  test.skip(adapter === null, "This browser has no WebGPU adapter; the fallback project covers it");
});

test("the scene waits for Start, runs, and Stop releases it, all by keyboard", async ({ page }) => {
  const start = page.getByRole("button", { name: "Start" });
  const stop = page.getByRole("button", { name: "Stop" });
  const canvas = page.getByRole("img", { name: /Example scene/ }).or(page.locator("canvas"));
  await expect(start).toBeEnabled();
  await expect(stop).toBeDisabled();
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expectFramesStopped(page);

  // Reach Start with Tab only.
  for (let presses = 0; presses < 40; presses++) {
    if (await start.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(start).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText(/running/);
  await expect(canvas).toBeFocused();
  await expect(page.getByRole("alert")).toHaveText("");
  await expectFramesRunning(page);

  // The arrow keys belong to the scene while the canvas has focus: the page does not scroll.
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout(300);
  await page.keyboard.up("ArrowDown");
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);

  // Start is disabled while running, so Tab goes from the canvas to Stop.
  await page.keyboard.press("Tab");
  await expect(stop).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
  expect(await events(page)).toEqual(["idle", "starting", "running", "stopping", "released", "idle"]);
});

test("leaving the page releases a running scene", async ({ page }) => {
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText(/running/);
  await expectFramesRunning(page);

  await page.getByRole("link", { name: "@ngne/core" }).first().click();
  await expect(page).toHaveURL(/\/ngne-docs\/engine\/architecture$/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
});

test("the scene can start again after Stop", async ({ page }) => {
  const start = page.getByRole("button", { name: "Start" });
  for (let round = 0; round < 2; round++) {
    await start.click();
    await expect(page.getByRole("status")).toHaveText(/running/);
    await page.getByRole("button", { name: "Stop" }).click();
    await expect(page.getByRole("status")).toHaveText(/stopped/);
  }
  await expect.poll(async () => (await events(page)).filter((state) => state === "released").length).toBe(2);
  await expect(page.getByRole("alert")).toHaveText("");
});
