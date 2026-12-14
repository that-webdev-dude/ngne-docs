import type { ReactNode } from "react";
import ExampleScene, { type ExampleSceneProps } from "../ExampleScene";

const start: ExampleSceneProps["start"] = async (canvas, diagnostic) => {
  const { startSpriteOnMap } = await import("../../../examples/sprite-on-map/scene");
  return startSpriteOnMap(canvas, diagnostic);
};

export default function SpriteOnMap(): ReactNode {
  return (
    <ExampleScene
      headingId="sprite-on-map-heading"
      start={start}
      canvasLabel="Sprite on a map: a magenta figure walking on the spot on a dirt path across a grass map."
      running="The scene is running: the sprite's walk animation plays on the map."
      fallback={{
        src: "/img/sprite-on-map-fallback.png",
        alt: "A grass map crossed by a dirt path, with a small magenta figure standing on the path, drawn by the example scene.",
      }}
    />
  );
}
