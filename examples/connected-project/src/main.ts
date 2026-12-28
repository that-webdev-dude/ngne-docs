// SPDX-License-Identifier: MIT
// The browser host: loads the scene of scene.ts and runs it on the page's canvas.
import { BrowserGame } from "@ngne/core";
import { showError } from "./errors";
import { HEIGHT, WIDTH } from "./movement";
import { loadScene } from "./scene";

// The page's static text says that the game is not running. This script runs, so remove it.
document.querySelector("#not-running")?.remove();

const canvas = document.querySelector("canvas")!;

try {
  // A map that does not load fails here, and its error appears on the page.
  const scene = await loadScene();
  const app = new BrowserGame({
    canvas,
    diagnostic: showError,
    width: WIDTH,
    height: HEIGHT,
    seed: "connected-project",
    state: {},
    transition: (state) => state,
  });
  // Preparing the scene loads its images.
  await app.start(await app.game.prepare(scene, { key: "connected-project" }));
  // The game reads the keyboard only while the canvas has focus.
  canvas.focus();
} catch (error) {
  showError(error);
}
