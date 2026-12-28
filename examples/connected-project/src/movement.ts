// SPDX-License-Identifier: MIT
// How the character moves: the arrow keys, its speed and the limits. It imports neither export, so
// it also runs without a browser, in a unit test.
import { clamp, down, type InputSnapshot } from "@ngne/core";

/** Size of the canvas, in the game's own pixels: the whole map, 20 × 12 tiles of 16 × 16 pixels. */
export const WIDTH = 320;
export const HEIGHT = 192;

/** How far the character moves along each axis in one second, in pixels. */
export const SPEED = 80;
/** Width and height of the character's frames, in pixels. */
export const SIZE = 16;

/** The position of the character's centre, now and before the last tick. */
export interface Position {
  x: number;
  y: number;
  previousX: number;
  previousY: number;
}

/** The position at the start: on the map's marker, or in the middle of a map without one. */
export function startPosition(marker?: { readonly x: number; readonly y: number }): Position {
  const { x, y } = marker ?? { x: WIDTH / 2, y: HEIGHT / 2 };
  return { x, y, previousX: x, previousY: y };
}

/** Moves the character by one tick of `dt` seconds. The edges of the map stop it, and nothing else. */
export function move(position: Position, input: InputSnapshot, dt: number): void {
  const right = Number(down(input, "ArrowRight")) - Number(down(input, "ArrowLeft"));
  const downwards = Number(down(input, "ArrowDown")) - Number(down(input, "ArrowUp"));
  position.previousX = position.x;
  position.previousY = position.y;
  position.x = clamp(position.x + right * SPEED * dt, SIZE / 2, WIDTH - SIZE / 2);
  position.y = clamp(position.y + downwards * SPEED * dt, SIZE / 2, HEIGHT - SIZE / 2);
}
