import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyInput, Game } from "@ngne/core";
import { HEIGHT, scene, SIZE, SPEED, START_X, START_Y, WIDTH } from "../../../examples/first-project/src/scene.ts";

/** Runs the finished project's scene without a browser. */
async function startScene() {
  const game = new Game({
    seed: "first-project",
    state: {},
    transition: (state) => state,
    diagnostic: (error) => {
      throw error;
    },
  });
  // Without a browser there is no image to decode, and nothing is drawn.
  await game.start(await game.prepare({ ...scene, assets: [] }, { key: "first-project" }));
  return {
    /** Runs whole simulation ticks for this long, with these keys held. */
    hold(seconds: number, ...held: string[]): void {
      for (let tick = 0; tick < Math.round(seconds / game.dt); tick++) game.tick({ ...emptyInput(), held });
    },
    /** The position the engine lists among the scene's resources. */
    position(): { x: number; y: number } {
      const { position } = game.enumerate().scenes[0].resources as unknown as { position: { x: number; y: number } };
      return { x: position.x, y: position.y };
    },
  };
}

function assertAt(actual: { x: number; y: number }, x: number, y: number): void {
  assert.ok(Math.abs(actual.x - x) < 1e-6 && Math.abs(actual.y - y) < 1e-6, `at ${actual.x}, ${actual.y}, not ${x}, ${y}`);
}

test("the character starts at the constants' position and stays there without a key", async () => {
  const game = await startScene();
  game.hold(1);
  assertAt(game.position(), START_X, START_Y);
});

for (const { key, x, y } of [
  { key: "ArrowRight", x: 1, y: 0 },
  { key: "ArrowLeft", x: -1, y: 0 },
  { key: "ArrowDown", x: 0, y: 1 },
  { key: "ArrowUp", x: 0, y: -1 },
]) {
  test(`${key} moves the character at the constant's speed while held, stops on release and at the canvas edge`, async () => {
    const game = await startScene();
    const distance = SPEED / 2;
    game.hold(0.5, key);
    assertAt(game.position(), START_X + x * distance, START_Y + y * distance);

    game.hold(0.5);
    assertAt(game.position(), START_X + x * distance, START_Y + y * distance);

    // Longer than the canvas is wide: the whole image stays inside.
    game.hold((2 * WIDTH) / SPEED, key);
    const edge = (start: number, direction: number, size: number) =>
      direction === 0 ? start : direction > 0 ? size - SIZE / 2 : SIZE / 2;
    assertAt(game.position(), edge(START_X, x, WIDTH), edge(START_Y, y, HEIGHT));
  });
}
