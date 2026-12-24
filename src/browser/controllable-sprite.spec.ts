import { expect, requireAdapter, test, type Page } from "./environment.ts";
import { events, expectFramesRunning, expectFramesStopped, instrument, waitForFrames } from "./scene-probe.ts";

/** Logical width of the scene; the canvas is shown scaled up with nearest-neighbour sampling. */
const WIDTH = 320;
/** The red of the character's hood, which nothing else in the scene has. */
const HOOD = [0xb1, 0x3e, 0x53];

/** Finds the character on the canvas: the top left corner of its hood, in the scene's own pixels. */
async function findCharacter(page: Page): Promise<{ x: number; y: number }> {
  const screenshot = await page.locator("canvas").screenshot();
  const corner = await page.evaluate(
    async ({ url, hood, sceneWidth }) => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const found = { x: Infinity, y: Infinity };
      for (let pixel = 0; pixel < data.length / 4; pixel++) {
        if (hood.some((value, channel) => Math.abs(data[pixel * 4 + channel] - value) > 6)) continue;
        found.x = Math.min(found.x, pixel % image.width);
        found.y = Math.min(found.y, Math.floor(pixel / image.width));
      }
      const scale = image.width / sceneWidth;
      return { x: found.x / scale, y: found.y / scale };
    },
    { url: `data:image/png;base64,${screenshot.toString("base64")}`, hood: HOOD, sceneWidth: WIDTH },
  );
  expect(Number.isFinite(corner.x), "the character is drawn").toBe(true);
  return corner;
}

test.beforeEach(async ({ page }, testInfo) => {
  await instrument(page);
  await page.goto("/ngne-docs/examples/controllable-sprite");
  await requireAdapter(page, testInfo);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText(/running/);
  await expect(page.locator("canvas")).toBeFocused();
  await expectFramesRunning(page);
});

test("the character moves while an arrow key is held and stops on release", async ({ page }) => {
  for (const { key, x, y } of [
    { key: "ArrowRight", x: 1, y: 0 },
    { key: "ArrowUp", x: 0, y: -1 },
    { key: "ArrowLeft", x: -1, y: 0 },
    { key: "ArrowDown", x: 0, y: 1 },
  ]) {
    const before = await findCharacter(page);
    const moved = { x: 0, y: 0 };
    await page.keyboard.down(key);
    await expect
      .poll(async () => {
        const held = await findCharacter(page);
        moved.x = held.x - before.x;
        moved.y = held.y - before.y;
        return moved.x * x + moved.y * y;
      }, `${key} moves the character its way`)
      .toBeGreaterThan(5);
    await page.keyboard.up(key);
    // The release reaches the scene on its next tick.
    await waitForFrames(page, 10);
    const released = await findCharacter(page);
    await waitForFrames(page, 20);

    expect(Math.abs(moved.x * y) + Math.abs(moved.y * x), `${key} moves it on one axis only`).toBeLessThan(1);
    expect(await findCharacter(page), `the character stands still after ${key}`).toEqual(released);
  }
  await expect(page.getByRole("alert")).toHaveText("");
});

test("Stop releases the scene", async ({ page }) => {
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
  await expect(page.getByRole("alert")).toHaveText("");
});

test("leaving the page releases the scene", async ({ page }) => {
  await page.getByRole("link", { name: "First scene", exact: true }).click();
  await expect(page).toHaveURL(/\/ngne-docs\/examples\/first-scene$/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
});
