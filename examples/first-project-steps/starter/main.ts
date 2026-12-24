// SPDX-License-Identifier: MIT
// Asks the browser for a WebGPU adapter, which the game will need, and reports the result.
import { showError } from "./errors";

// The page's static text says that the game is not running. This script runs, so remove it.
document.querySelector("#not-running")?.remove();

try {
  // Without WebGPU support, or on an insecure address, `navigator.gpu` is missing.
  const adapter = await navigator.gpu?.requestAdapter();
  if (!adapter) throw new Error("No WebGPU adapter: this browser cannot run the game.");
  const ready = document.createElement("p");
  ready.textContent = "WebGPU is available. The project is ready for its first scene.";
  document.querySelector("canvas")?.before(ready);
} catch (error) {
  showError(error);
}
