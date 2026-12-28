import type { ReactNode } from "react";
import ExampleScene, { type ExampleSceneProps } from "../ExampleScene";

const start: ExampleSceneProps["start"] = async (canvas, diagnostic) => {
  const { startConnectedProject } = await import("./start");
  return startConnectedProject(canvas, diagnostic);
};

export default function ConnectedProject(): ReactNode {
  return (
    <ExampleScene
      headingId="connected-project-heading"
      start={start}
      canvasLabel="Connected project: a small figure in a red hood on a grass map, where a path leads to a shrine. The arrow keys move the figure."
      running="The scene is running. The arrow keys move the character while the canvas has focus."
      fallback={{
        src: "/img/connected-project-fallback.png",
        alt: "A grass map with trees and flowers, where a path leads to a small shrine. A small figure in a red hood stands on the map. Drawn by the example scene.",
        width: 640,
        height: 384,
      }}
    />
  );
}
