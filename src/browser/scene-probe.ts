// What the scene checks observe of a running example: the animation frames it requests, and the
// state events its component fires on window.
import { expect, type Page } from "./environment.ts";

/** Counts animation frame requests and records the scene's state events on window. */
export async function instrument(page: Page): Promise<void> {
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
export const events = (page: Page) => page.evaluate(() => (window as unknown as { sceneEvents: string[] }).sceneEvents);

/** Waits until the running scene has requested this many more frames. */
export async function waitForFrames(page: Page, count: number): Promise<void> {
  const before = await frames(page);
  await expect.poll(() => frames(page), "the scene keeps requesting frames").toBeGreaterThanOrEqual(before + count);
}

export async function expectFramesStopped(page: Page): Promise<void> {
  const before = await frames(page);
  await page.waitForTimeout(500);
  expect(await frames(page), "no frames are requested after release").toBeLessThanOrEqual(before + 1);
}

export async function expectFramesRunning(page: Page): Promise<void> {
  const before = await frames(page);
  await page.waitForTimeout(500);
  expect(await frames(page), "frames are requested while running").toBeGreaterThan(before + 10);
}
