// SPDX-License-Identifier: MIT
// The game's one scene: a coloured rectangle.
import type { SceneDefinition } from "@ngne/core";

/** Size of the canvas, in the game's own pixels. */
export const WIDTH = 320;
export const HEIGHT = 180;

export const scene: SceneDefinition = {
  id: "first-project",
  setup(scene) {
    // Runs on every frame. The first two numbers are the position of the rectangle's centre.
    scene.render((frame) => {
      frame.rect(160, 90, 16, 16, 0x83e8e1);
    });
  },
};
