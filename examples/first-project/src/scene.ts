// SPDX-License-Identifier: MIT
// The game's one scene: a character that the arrow keys move inside the canvas.
import { clamp, down, imageAsset, lerp, type SceneDefinition } from "@ngne/core";

/** Size of the canvas, in the game's own pixels. */
export const WIDTH = 320;
export const HEIGHT = 180;

/** Where the character starts: the position of its centre. */
export const START_X = 160;
export const START_Y = 90;
/** How far the character moves along each axis in one second, in pixels. */
export const SPEED = 80;
/** Width and height of the character's image, in pixels. */
export const SIZE = 16;

const character = imageAsset("character", new URL("../assets/character.png", import.meta.url).href);

export const scene: SceneDefinition = {
  id: "first-project",
  assets: [character],
  setup(scene) {
    // The position belongs to the scene, so the engine can list it with the rest of the game's state.
    const position = scene.resource("position", {
      x: START_X,
      y: START_Y,
      previousX: START_X,
      previousY: START_Y,
    });
    scene.camera.pixelSnap = true;

    // Runs on every simulation tick; `dt` is the length of a tick in seconds.
    scene.system(({ dt, input }) => {
      const right = Number(down(input, "ArrowRight")) - Number(down(input, "ArrowLeft"));
      const downwards = Number(down(input, "ArrowDown")) - Number(down(input, "ArrowUp"));
      position.previousX = position.x;
      position.previousY = position.y;
      position.x = clamp(position.x + right * SPEED * dt, SIZE / 2, WIDTH - SIZE / 2);
      position.y = clamp(position.y + downwards * SPEED * dt, SIZE / 2, HEIGHT - SIZE / 2);
    });

    scene.resetInterpolation(() => {
      position.previousX = position.x;
      position.previousY = position.y;
    });

    // Runs on every frame, which can fall between two ticks: `alpha` says how far.
    scene.render((frame, alpha) => {
      frame.sprite({
        x: lerp(position.previousX, position.x, alpha),
        y: lerp(position.previousY, position.y, alpha),
        width: SIZE,
        height: SIZE,
        texture: character.id,
      });
    });
  },
};
