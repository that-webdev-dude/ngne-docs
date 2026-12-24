import { expect, requireAdapter, test } from "./environment.ts";
import { events, expectFramesRunning, expectFramesStopped, instrument, waitForFrames } from "./scene-probe.ts";

const SCENE = "/ngne-docs/examples/first-scene";

test.beforeEach(async ({ page }, testInfo) => {
  await instrument(page);
  await page.goto(SCENE);
  await requireAdapter(page, testInfo);
});

test("the scene waits for Start, runs, and Stop releases it, all by keyboard", async ({ page }) => {
  const start = page.getByRole("button", { name: "Start" });
  const stop = page.getByRole("button", { name: "Stop" });
  const canvas = page.getByRole("img", { name: /First scene/ }).or(page.locator("canvas"));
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
  await waitForFrames(page, 20);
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

  await page.getByRole("link", { name: "Engine", exact: true }).click();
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
