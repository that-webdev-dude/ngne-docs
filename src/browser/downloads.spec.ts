// The files the pages offer to download: each is saved under its own name, not the hashed one a file
// is served under, and is the file in this repository or in the build, byte for byte.
import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, waitForHydration } from "./environment.ts";

const TILEMAP = { name: "Your first tilemap", path: "/ngne-docs/tilemap-editor/first-tilemap" };

const DOWNLOADS = [
  { page: TILEMAP, link: "tileset.png", name: "tileset.png", file: "examples/sample-art/tileset/tileset.png" },
  { page: TILEMAP, link: "the sample project", name: "shrine-sample.ngtilemap", file: "examples/sample-art/map/shrine.ngtilemap" },
  {
    page: { name: "Controllable sprite", path: "/ngne-docs/examples/controllable-sprite" },
    link: "first-project.zip",
    name: "first-project.zip",
    file: "build/downloads/first-project.zip",
  },
];

for (const { page: source, link, name, file } of DOWNLOADS) {
  test(`${source.name}: "${link}" downloads as ${name}`, async ({ page }) => {
    await page.goto(source.path);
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
