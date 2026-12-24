// Runs the first project's scene on this site: what the project's own src/main.ts does, for a
// canvas that starts and stops on the page.
import { BrowserGame } from "@ngne/core";
import { HEIGHT, scene, WIDTH } from "../../../examples/first-project/src/scene";
import type { RunningScene } from "../ExampleScene";

export async function startControllableSprite(
  canvas: HTMLCanvasElement,
  diagnostic: (report: unknown) => void,
): Promise<RunningScene> {
  const app = new BrowserGame({
    canvas,
    diagnostic,
    width: WIDTH,
    height: HEIGHT,
    clear: 0x566c86,
    seed: "first-project",
    state: {},
    transition: (state) => state,
  });
  try {
    await app.start(await app.game.prepare(scene, { key: "first-project" }));
  } catch (error) {
    await app.dispose();
    throw error;
  }
  return app;
}
