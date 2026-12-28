import { findColours } from "./canvas-colours.ts";
import { expect, test, type Page } from "./environment.ts";
import { expectArrowKeysMove, expectLeavingReleases, expectStopReleases, startScene } from "./moving-character.ts";

/** The red of the character's hood, which nothing else in the scene has. */
const HOOD = [0xb1, 0x3e, 0x53] as const;

/** Finds the character: the top left corner of its hood. */
async function findCharacter(page: Page): Promise<{ x: number; y: number }> {
  const { hood } = await findColours(page, { hood: HOOD }, 320);
  expect(hood.pixels, "the character is drawn").toBeGreaterThan(0);
  return { x: hood.left, y: hood.top };
}

test.beforeEach(({ page }, testInfo) => startScene(page, "/ngne-docs/examples/controllable-sprite", testInfo));

test("the character moves while an arrow key is held and stops on release", async ({ page }) => {
  await expectArrowKeysMove(page, findCharacter);
});

test("Stop releases the scene", async ({ page }) => {
  await expectStopReleases(page);
});

test("leaving the page releases the scene", async ({ page }) => {
  await expectLeavingReleases(page);
});
