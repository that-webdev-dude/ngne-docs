// Runs a project's scene on this site: what the project's own src/main.ts does, for a canvas that
// starts and stops on the page.
import { BrowserGame, type SceneDefinition } from "@ngne/core";
import type { RunningScene } from "./index";

export interface SceneOptions {
  width: number;
  height: number;
  /** Background colour, 0xRRGGBB. */
  clear?: number;
  /** The scene's key and the game's seed. */
  name: string;
}

/** Starts the scene on the canvas. Dispose the result to release it. */
export async function runScene(
  canvas: HTMLCanvasElement,
  diagnostic: (report: unknown) => void,
  scene: SceneDefinition,
  { name, ...options }: SceneOptions,
): Promise<RunningScene> {
  const app = new BrowserGame({
    canvas,
    diagnostic,
    ...options,
    seed: name,
    state: {},
    transition: (state) => state,
  });
  try {
    await app.start(await app.game.prepare(scene, { key: name }));
  } catch (error) {
    await app.dispose();
    throw error;
  }
  return app;
}
