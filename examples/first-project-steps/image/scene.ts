// SPDX-License-Identifier: MIT
// The game's one scene: the character's image, standing still.
import { imageAsset, type SceneDefinition } from "@ngne/core";

/** Size of the canvas, in the game's own pixels. */
export const WIDTH = 320;
export const HEIGHT = 180;

const character = imageAsset("character", new URL("../assets/character.png", import.meta.url).href);

export const scene: SceneDefinition = {
  id: "first-project",
  // The engine loads these images before the scene starts.
  assets: [character],
  setup(scene) {
    scene.render((frame) => {
      frame.sprite({ x: 160, y: 90, width: 16, height: 16, texture: character.id });
    });
  },
};
