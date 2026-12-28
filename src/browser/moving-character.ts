// What the checks of an example page share when the arrow keys move its character.
import { expect, requireAdapter, type Page } from "./environment.ts";
import { events, expectFramesRunning, expectFramesStopped, instrument, waitForFrames } from "./scene-probe.ts";

/** Finds a point of the character that its animation does not move, in the scene's own pixels. */
export type FindCharacter = (page: Page) => Promise<{ x: number; y: number }>;

/** Opens the page and starts its scene. */
export async function startScene(page: Page, path: string, testInfo: Parameters<typeof requireAdapter>[1]): Promise<void> {
  await instrument(page);
  await page.goto(path);
  await requireAdapter(page, testInfo);
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText(/running/);
  await expect(page.locator("canvas")).toBeFocused();
  await expectFramesRunning(page);
}

/** Each arrow key moves the character its way while it is held, and the character stands still on release. */
export async function expectArrowKeysMove(page: Page, find: FindCharacter): Promise<void> {
  for (const { key, x, y } of [
    { key: "ArrowRight", x: 1, y: 0 },
    { key: "ArrowUp", x: 0, y: -1 },
    { key: "ArrowLeft", x: -1, y: 0 },
    { key: "ArrowDown", x: 0, y: 1 },
  ]) {
    const before = await find(page);
    const moved = { x: 0, y: 0 };
    await page.keyboard.down(key);
    await expect
      .poll(async () => {
        const held = await find(page);
        moved.x = held.x - before.x;
        moved.y = held.y - before.y;
        return moved.x * x + moved.y * y;
      }, `${key} moves the character its way`)
      .toBeGreaterThan(5);
    await page.keyboard.up(key);
    // The release reaches the scene on its next tick.
    await waitForFrames(page, 10);
    const released = await find(page);
    await waitForFrames(page, 20);

    expect(Math.abs(moved.x * y) + Math.abs(moved.y * x), `${key} moves it on one axis only`).toBeLessThan(1);
    expect(await find(page), `the character stands still after ${key}`).toEqual(released);
  }
  await expect(page.getByRole("alert")).toHaveText("");
}

export async function expectStopReleases(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
  await expect(page.getByRole("alert")).toHaveText("");
}

export async function expectLeavingReleases(page: Page): Promise<void> {
  await page.getByRole("link", { name: "First scene", exact: true }).click();
  await expect(page).toHaveURL(/\/ngne-docs\/examples\/first-scene$/);
  await expect.poll(() => events(page)).toContain("released");
  await expectFramesStopped(page);
}
