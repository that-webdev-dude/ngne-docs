import { expect, requireAdapter, test, type Page } from "./environment.ts";

const SCENE = "/ngne-docs/examples/sprite-on-map";
/** Logical width of the scene; the canvas is shown scaled up with nearest-neighbour sampling. */
const WIDTH = 320;

// The placeholder art's colours (README, "Sample exports"): each appears in one export only.
const COLOURS = {
  sprite: [0xff, 0x00, 0xff],
  grass: [0x3a, 0x8f, 0x3a],
  path: [0x8b, 0x5a, 0x2b],
} as const;
type Counts = Record<keyof typeof COLOURS | "total", number>;

/** Counts the screenshot's pixels of each placeholder colour, decoded in the page. */
async function countColours(page: Page, png: Buffer): Promise<Counts> {
  return page.evaluate(
    async ({ base64, colours }) => {
      const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
      const bitmap = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext("2d");
      if (!context) throw new Error("No 2D context to read the screenshot");
      context.drawImage(bitmap, 0, 0);
      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
      const counts = { sprite: 0, grass: 0, path: 0, total: data.length / 4 };
      for (let index = 0; index < data.length; index += 4) {
        for (const [name, [r, g, b]] of Object.entries(colours)) {
          const near =
            Math.abs(data[index] - r) <= 6 && Math.abs(data[index + 1] - g) <= 6 && Math.abs(data[index + 2] - b) <= 6;
          if (near) counts[name as keyof typeof colours]++;
        }
      }
      return counts;
    },
    { base64: png.toString("base64"), colours: COLOURS },
  );
}

test.beforeEach(async ({ page }, testInfo) => {
  await page.goto(SCENE);
  await requireAdapter(page, testInfo);
});

test("a drawn frame shows the map and the sprite above it", async ({ page }, testInfo) => {
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page.getByRole("status")).toHaveText(/running/);
  await expect(page.getByRole("alert")).toHaveText("");
  // Let at least two frames reach the canvas.
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );

  const canvas = page.locator("canvas");
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas is not laid out");
  const counts = await countColours(page, await canvas.screenshot());
  testInfo.annotations.push({ type: "colours", description: JSON.stringify(counts) });

  // One logical pixel of the scene covers scale² pixels of the screenshot.
  const scale = box.width / WIDTH;
  const pixels = (logical: number) => logical * scale * scale;
  expect(counts.grass + counts.path, "the map covers most of the canvas").toBeGreaterThan(counts.total / 2);
  expect(counts.grass, "grass tiles are drawn").toBeGreaterThan(pixels(16));
  expect(counts.path, "path tiles are drawn").toBeGreaterThan(pixels(16));
  // The map's tiles are opaque: the sprite shows only if it is drawn above them.
  expect(counts.sprite, "the sprite is drawn above the map").toBeGreaterThan(pixels(8));

  await page.getByRole("button", { name: "Stop" }).click();
  await expect(page.getByRole("status")).toHaveText(/stopped/);
  await expect(page.getByRole("alert")).toHaveText("");
});
