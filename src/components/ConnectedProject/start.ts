import { HEIGHT, WIDTH } from "../../../examples/connected-project/src/movement";
import { loadScene } from "../../../examples/connected-project/src/scene";
import type { ExampleSceneProps } from "../ExampleScene";
import { runScene } from "../ExampleScene/run-scene";

export const startConnectedProject: ExampleSceneProps["start"] = async (canvas, diagnostic) =>
  runScene(canvas, diagnostic, await loadScene(), { name: "connected-project", width: WIDTH, height: HEIGHT });
