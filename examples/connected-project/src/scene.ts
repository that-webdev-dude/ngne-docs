// SPDX-License-Identifier: MIT
// The game's one scene: the map exported by NGNE Tilemap Editor and, above it, the character
// exported by NGNE Sprite Editor, which the arrow keys move.
import { imageAsset, lerp, type SceneDefinition } from "@ngne/core";
import { drawHero, heroAnimationFrame, heroImage } from "./hero/hero.sprites";
import { assetsFor, drawTilemap, loadTilemap, markers } from "./map/ngne-tilemap";
import { HEIGHT, move, startPosition, WIDTH } from "./movement";

/** Loads the map, then gives the scene that draws it. Fails when the map cannot be read. */
export async function loadScene(): Promise<SceneDefinition> {
  const tilemap = await loadTilemap("shrine");
  const [marker] = markers(tilemap, { name: "player" });

  return {
    id: "connected-project",
    // The engine loads these images before the scene starts.
    assets: [...assetsFor(tilemap, imageAsset), heroImage],
    setup(scene) {
      // Both belong to the scene, so the engine can list them with the rest of the game's state.
      const position = scene.resource("position", startPosition(marker));
      const animation = scene.resource("animation", { ageMs: 0 });
      scene.camera.pixelSnap = true;

      // Runs on every simulation tick; `dt` is the length of a tick in seconds.
      scene.system(({ dt, input }) => {
        move(position, input, dt);
        animation.ageMs += dt * 1000;
      });

      scene.resetInterpolation(() => {
        position.previousX = position.x;
        position.previousY = position.y;
      });

      // Runs on every frame, which can fall between two ticks: `alpha` says how far.
      scene.render((frame, alpha) => {
        drawTilemap(frame, tilemap, scene.camera, {
          elapsedMs: animation.ageMs,
          viewWidth: WIDTH,
          viewHeight: HEIGHT,
          assets: scene.assets,
        });
        drawHero(
          frame,
          heroAnimationFrame("idle", animation.ageMs),
          lerp(position.previousX, position.x, alpha),
          lerp(position.previousY, position.y, alpha),
          // Map layer 0 is drawn at depth 0, layer 1 at depth 1 and so on: this is above them all.
          { depth: tilemap.layers.length },
        );
      });
    },
  };
}
