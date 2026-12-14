// SPDX-License-Identifier: MIT
// A minimal @ngne/core scene: a square drifts across the canvas and wraps around; the arrow
// keys steer it while the canvas has focus.
import { BrowserGame, clamp, component, down, f64, lerp, type SceneDefinition } from "@ngne/core";

export const WIDTH = 320;
export const HEIGHT = 180;
const SIZE = 16;
const SPEED = 60;

const Mover = component("mover", {
  x: f64(WIDTH / 2),
  y: f64(HEIGHT / 2),
  previousX: f64(WIDTH / 2),
  previousY: f64(HEIGHT / 2),
});

export const firstScene: SceneDefinition = {
  id: "first-scene",
  setup(scene) {
    scene.world.spawn(Mover.of());
    const movers = scene.world.query(Mover);

    scene.system(({ dt, input }) => {
      const dx = (down(input, "ArrowRight") ? 1 : 0) - (down(input, "ArrowLeft") ? 1 : 0);
      const dy = (down(input, "ArrowDown") ? 1 : 0) - (down(input, "ArrowUp") ? 1 : 0);
      movers.eachChunk((chunk) => {
        const mover = chunk.views.mover;
        for (let row = 0, count = chunk.count; row < count; row++) {
          mover.previousX[row] = mover.x[row];
          mover.previousY[row] = mover.y[row];
          mover.x[row] += SPEED * (dx === 0 && dy === 0 ? 1 : dx) * dt;
          mover.y[row] = clamp(mover.y[row] + SPEED * dy * dt, SIZE / 2, HEIGHT - SIZE / 2);
          if (mover.x[row] > WIDTH + SIZE) mover.x[row] = mover.previousX[row] = -SIZE;
          if (mover.x[row] < -SIZE) mover.x[row] = mover.previousX[row] = WIDTH + SIZE;
        }
      });
    });
    scene.resetInterpolation(() => {
      movers.eachChunk((chunk) => {
        const mover = chunk.views.mover;
        for (let row = 0, count = chunk.count; row < count; row++) {
          mover.previousX[row] = mover.x[row];
          mover.previousY[row] = mover.y[row];
        }
      });
    });
    scene.render((frame, alpha) => {
      movers.eachChunk((chunk) => {
        const mover = chunk.views.mover;
        for (let row = 0, count = chunk.count; row < count; row++) {
          const x = lerp(mover.previousX[row], mover.x[row], alpha);
          const y = lerp(mover.previousY[row], mover.y[row], alpha);
          frame.rect(x, y, SIZE, SIZE, 0x83e8e1);
        }
      });
    });
  },
};

export type FirstSceneGame = BrowserGame<Record<string, never>, never>;

/** Creates the browser host on a canvas and starts the scene. Dispose the result to release it. */
export async function startFirstScene(
  canvas: HTMLCanvasElement,
  diagnostic: (error: unknown) => void,
): Promise<FirstSceneGame> {
  const app: FirstSceneGame = new BrowserGame<Record<string, never>, never>({
    canvas,
    diagnostic,
    width: WIDTH,
    height: HEIGHT,
    seed: "first-scene",
    state: {},
    transition: (state) => state,
  });
  try {
    await app.start(await app.game.prepare(firstScene, { key: "first-scene" }));
  } catch (error) {
    await app.dispose();
    throw error;
  }
  return app;
}
