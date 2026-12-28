import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyInput } from "@ngne/core";
import { HEIGHT, move, SIZE, SPEED, startPosition, WIDTH, type Position } from "../../../examples/connected-project/src/movement.ts";

/** The engine's tick, in seconds. */
const DT = 1 / 60;

/** Moves the character for this long, with these keys held; no tick may leave the map. */
function hold(position: Position, seconds: number, ...held: string[]): void {
  for (let tick = 0; tick < Math.round(seconds / DT); tick++) {
    move(position, { ...emptyInput(), held }, DT);
    const { x, y } = position;
    assert.ok(x >= SIZE / 2 && x <= WIDTH - SIZE / 2 && y >= SIZE / 2 && y <= HEIGHT - SIZE / 2, `at ${x}, ${y}`);
  }
}

function assertAt({ x, y }: Position, expected: { x: number; y: number }): void {
  assert.ok(Math.hypot(x - expected.x, y - expected.y) < 1e-6, `at ${x}, ${y}, not ${expected.x}, ${expected.y}`);
}

test("the limits are the edges of a 320 × 192 map", () => {
  assert.deepEqual([WIDTH, HEIGHT], [320, 192]);
});

test("the character starts on the marker, or in the middle of a map without one", () => {
  assert.deepEqual(startPosition({ x: 56, y: 152 }), { x: 56, y: 152, previousX: 56, previousY: 152 });
  assert.deepEqual(startPosition(), { x: 160, y: 96, previousX: 160, previousY: 96 });
});

// Each key, where half a second takes the character from the middle, and the edge that stops it.
for (const [key, moved, edge] of [
  ["ArrowRight", { x: 160 + SPEED / 2, y: 96 }, { x: 312, y: 96 }],
  ["ArrowLeft", { x: 160 - SPEED / 2, y: 96 }, { x: 8, y: 96 }],
  ["ArrowDown", { x: 160, y: 96 + SPEED / 2 }, { x: 160, y: 184 }],
  ["ArrowUp", { x: 160, y: 96 - SPEED / 2 }, { x: 160, y: 8 }],
] as const) {
  test(`${key} moves the character at its speed while held, it stops on release and at the edge of the map`, () => {
    const position = startPosition();
    hold(position, 0.5, key);
    assertAt(position, moved);
    hold(position, 0.5);
    assertAt(position, moved);
    hold(position, (2 * WIDTH) / SPEED, key);
    assertAt(position, edge);
  });
}
