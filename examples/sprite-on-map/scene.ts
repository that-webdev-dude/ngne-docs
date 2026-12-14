// SPDX-License-Identifier: MIT
// The two sample exports drawn together: the map exported by NGNE Tilemap Editor, and the
// walking sprite exported by NGNE Sprite Editor, standing on the map's `player` marker above it.
// map/ and sprite/ hold the exports exactly as the editors wrote them; never edit them.
import { BrowserGame, imageAsset, type SceneDefinition } from "@ngne/core";
import { assetsFor, drawTilemap, loadTilemap, markers, type Tilemap } from "./map/ngne-tilemap";
import { drawWalker, walkerAnimationFrame, walkerImage } from "./sprite/walker.sprites";

export const WIDTH = 320;
export const HEIGHT = 180;
/** The map's one layer is drawn at depth 0, so the sprite at depth 1 is above it. */
const SPRITE_DEPTH = 1;

/** The scene for a loaded map: the map, and the sprite's `walk` animation on the `player` marker. */
export function spriteOnMap(tilemap: Tilemap): SceneDefinition<Record<string, never>, never> {
  const spawn = markers(tilemap, { name: "player" })[0];
  if (!spawn) throw new Error('The map has no marker named "player".');
  return {
    id: "sprite-on-map",
    // NGNE loads and uploads every image before the scene is mounted.
    assets: [...assetsFor(tilemap, imageAsset), walkerImage],
    setup(scene) {
      let elapsedMs = 0;
      scene.camera.pixelSnap = true;
      scene.system(({ dt }) => {
        elapsedMs += dt * 1000;
      });
      scene.render((frame) => {
        drawTilemap(frame, tilemap, scene.camera, {
          elapsedMs,
          viewWidth: WIDTH,
          viewHeight: HEIGHT,
          assets: scene.assets,
        });
        drawWalker(frame, walkerAnimationFrame("walk", elapsedMs), spawn.x, spawn.y, { depth: SPRITE_DEPTH });
      });
    },
  };
}

export type SpriteOnMapGame = BrowserGame<Record<string, never>, never>;

/** Loads the map, creates the browser host on a canvas and starts the scene. Dispose the result to release it. */
export async function startSpriteOnMap(
  canvas: HTMLCanvasElement,
  diagnostic: (error: unknown) => void,
): Promise<SpriteOnMapGame> {
  const scene = spriteOnMap(await loadTilemap("meadow"));
  const app: SpriteOnMapGame = new BrowserGame<Record<string, never>, never>({
    canvas,
    diagnostic,
    width: WIDTH,
    height: HEIGHT,
    seed: "sprite-on-map",
    state: {},
    transition: (state) => state,
  });
  try {
    await app.start(await app.game.prepare(scene, { key: "sprite-on-map" }));
  } catch (error) {
    await app.dispose();
    throw error;
  }
  return app;
}
