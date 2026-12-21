// The files the "Your first tilemap" tutorial offers: each is saved under its own name, not the
// hashed one it is served under, and is the file in this repository, byte for byte.
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, waitForHydration } from "./environment.ts";

const DOWNLOADS = [
  { link: "tileset.png", name: "tileset.png", file: "examples/sample-art/tileset/tileset.png" },
  { link: "the sample project", name: "shrine-sample.ngtilemap", file: "examples/sample-art/map/shrine.ngtilemap" },
];

for (const { link, name, file } of DOWNLOADS) {
  test(`Your first tilemap: "${link}" downloads as ${name}`, async ({ page }) => {
    await page.goto("/ngne-docs/tilemap-editor/first-tilemap");
    await waitForHydration(page);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("article").getByRole("link", { name: link, exact: true }).click(),
    ]);
    expect(download.suggestedFilename()).toBe(name);
    const expected = readFileSync(path.join(import.meta.dirname, "../..", file));
    expect(readFileSync(await download.path()).equals(expected)).toBe(true);
  });
}
