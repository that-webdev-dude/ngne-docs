// Reads what a scene drew from a screenshot of its canvas: where given colours are, in the scene's
// own pixels. The canvas is shown scaled up with nearest-neighbour sampling.
import type { Page } from "./environment.ts";

export type Colour = readonly [number, number, number];

export interface ColourArea {
  /** How many of the scene's pixels have the colour. */
  pixels: number;
  /** The first column and the first and last row that hold it; not finite without any. */
  left: number;
  top: number;
  bottom: number;
}

/** Finds each colour on the canvas of a scene that is `sceneWidth` pixels wide, with the canvas's size in those pixels. */
export async function findColours<Name extends string>(
  page: Page,
  colours: Record<Name, Colour>,
  sceneWidth: number,
): Promise<Record<Name, ColourArea> & { canvasPixels: number }> {
  const screenshot = await page.locator("canvas").screenshot();
  const found = await page.evaluate(
    async ({ url, wanted, width }) => {
      const image = await createImageBitmap(await (await fetch(url)).blob());
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d")!;
      context.drawImage(image, 0, 0);
      const { data } = context.getImageData(0, 0, image.width, image.height);
      const scale = image.width / width;
      const areas = wanted.map(([name, colour]) => {
        const area = { pixels: 0, left: Infinity, top: Infinity, bottom: -Infinity };
        for (let pixel = 0; pixel < data.length / 4; pixel++) {
          if (colour.some((value, channel) => Math.abs(data[pixel * 4 + channel] - value) > 6)) continue;
          const row = Math.floor(pixel / image.width);
          area.pixels++;
          area.left = Math.min(area.left, pixel % image.width);
          area.top = Math.min(area.top, row);
          area.bottom = Math.max(area.bottom, row);
        }
        return [
          name,
          { pixels: area.pixels / scale ** 2, left: area.left / scale, top: area.top / scale, bottom: area.bottom / scale },
        ] as const;
      });
      return { areas, canvasPixels: data.length / 4 / scale ** 2 };
    },
    { url: `data:image/png;base64,${screenshot.toString("base64")}`, wanted: Object.entries<Colour>(colours), width: sceneWidth },
  );
  return { ...(Object.fromEntries(found.areas) as Record<Name, ColourArea>), canvasPixels: found.canvasPixels };
}
