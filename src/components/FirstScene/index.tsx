import type { ReactNode } from "react";
import ExampleScene, { type ExampleSceneProps } from "../ExampleScene";

const start: ExampleSceneProps["start"] = async (canvas, diagnostic) => {
  const { startFirstScene } = await import("../../../examples/first-scene/scene");
  return startFirstScene(canvas, diagnostic);
};

export default function FirstScene(): ReactNode {
  return (
    <ExampleScene
      headingId="first-scene-heading"
      start={start}
      canvasLabel="Example scene: a turquoise square drifting across a dark canvas. The arrow keys steer it."
      running="The scene is running. The arrow keys steer the square while the canvas has focus."
      fallback={{
        src: "/img/first-scene-fallback.svg",
        alt: "A dark canvas with a small turquoise square in the middle, drawn by the example scene.",
      }}
    />
  );
}
