import { findColours } from "./canvas-colours.ts";
import { expect, test, type Page } from "./environment.ts";
import { expectArrowKeysMove, expectLeavingReleases, expectStopReleases, startScene } from "./moving-character.ts";
import { waitForFrames } from "./scene-probe.ts";

/** Width of the scene, in its own pixels. */
const WIDTH = 320;
/** Colours of the sample art. The character's blue is in no tile. */
const COLOURS = {
  character: [0x3b, 0x5d, 0xc9],
  grass: [0x38, 0xb7, 0x64],
  path: [0xef, 0x7d, 0x57],
} as const;
/** The blue covers 9 and 5 pixels in the two frames of the animation. */
const LEAST_BLUE = 5;

/** Finds the character: the first column and the last row of its blue, the same in both frames. */
async function findCharacter(page: Page): Promise<{ x: number; y: number }> {
  const { character } = await findColours(page, { character: COLOURS.character }, WIDTH);
  expect(character.pixels, "the character is drawn").toBeGreaterThanOrEqual(LEAST_BLUE);
  return { x: character.left, y: character.bottom };
}

test.beforeEach(({ page }, testInfo) => startScene(page, "/ngne-docs/examples/connected-project", testInfo));

test("the character moves while an arrow key is held and stops on release", async ({ page }) => {
  await expectArrowKeysMove(page, findCharacter);
});

test("Stop releases the scene", async ({ page }) => {
  await expectStopReleases(page);
});

test("leaving the page releases the scene", async ({ page }) => {
  await expectLeavingReleases(page);
});

test("a drawn frame shows the map and the character above it, on the map's marker", async ({ page }, testInfo) => {
  await waitForFrames(page, 2);
  const { character, grass, path, canvasPixels } = await findColours(page, COLOURS, WIDTH);
  testInfo.annotations.push({ type: "colours", description: JSON.stringify({ character, grass, path, canvasPixels }) });

  expect(grass.pixels + path.pixels, "the map covers most of the canvas").toBeGreaterThan(canvasPixels / 2);
  expect(grass.pixels, "grass tiles are drawn").toBeGreaterThan(16);
  // The character has 33 pixels of the path's colour in its two frames.
  expect(path.pixels, "path tiles are drawn").toBeGreaterThan(16 * 16);
  // The map's tiles are opaque: the character shows only if it is drawn above them.
  expect(character.pixels, "the character is drawn above the map").toBeGreaterThanOrEqual(LEAST_BLUE);
  // The marker is at 56, 152, and the blue starts 3 pixels to the left of the character's centre.
  expect(character.left, "the character stands on the marker").toBe(56 - 3);

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expect(page.getByRole("alert")).toHaveText("");
});
