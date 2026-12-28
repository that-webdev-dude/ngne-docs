import { HEIGHT, scene, WIDTH } from "../../../examples/first-project/src/scene";
import type { ExampleSceneProps } from "../ExampleScene";
import { runScene } from "../ExampleScene/run-scene";

export const startControllableSprite: ExampleSceneProps["start"] = (canvas, diagnostic) =>
  runScene(canvas, diagnostic, scene, { name: "first-project", width: WIDTH, height: HEIGHT, clear: 0x566c86 });
