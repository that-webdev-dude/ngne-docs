// SPDX-License-Identifier: MIT
// The browser host: runs the scene of scene.ts on the page's canvas.
import { BrowserGame } from "@ngne/core";
import { showError } from "./errors";
import { HEIGHT, scene, WIDTH } from "./scene";

// The page's static text says that the game is not running. This script runs, so remove it.
document.querySelector("#not-running")?.remove();

const canvas = document.querySelector("canvas")!;

try {
  const app = new BrowserGame({
    canvas,
    diagnostic: showError,
    width: WIDTH,
    height: HEIGHT,
    clear: 0x566c86,
    seed: "first-project",
    state: {},
    transition: (state) => state,
  });
  // Preparing the scene loads its images.
  await app.start(await app.game.prepare(scene, { key: "first-project" }));
  // The game reads the keyboard only while the canvas has focus.
  canvas.focus();
} catch (error) {
  showError(error);
}
