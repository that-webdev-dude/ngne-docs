import type { ReactNode } from "react";
import ExampleScene, { type ExampleSceneProps } from "../ExampleScene";

const start: ExampleSceneProps["start"] = async (canvas, diagnostic) => {
  const { startControllableSprite } = await import("./start");
  return startControllableSprite(canvas, diagnostic);
};

export default function ControllableSprite(): ReactNode {
  return (
    <ExampleScene
      headingId="controllable-sprite-heading"
      start={start}
      canvasLabel="Controllable sprite: a small figure in a red hood on a blue-grey background. The arrow keys move it."
      running="The scene is running. The arrow keys move the character while the canvas has focus."
      fallback={{
        src: "/img/controllable-sprite-fallback.png",
        alt: "A blue-grey background with a small figure in a red hood in the middle, drawn by the example scene.",
      }}
    />
  );
}
