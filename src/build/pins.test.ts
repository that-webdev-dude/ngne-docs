import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import {
  checkInstalledEngine,
  exportProblems,
  gitBlobHash,
  imageProblems,
  loadPins,
  loadSuite,
  productSource,
  snapshotDir,
  tilesetProblems,
} from "./pins.ts";

const siteDir = process.cwd();
const pins = loadPins(siteDir);
const suite = loadSuite(siteDir);
/** The folder of the sample art: the README with its terms, and one folder for each pin. */
const SAMPLE_ART = "examples/sample-art";

test("the installed engine and package.json match the pinned engine version", () => {
  assert.doesNotThrow(() => checkInstalledEngine(siteDir, pins));
  const manifest = JSON.parse(readFileSync(path.join(siteDir, "package.json"), "utf8")) as {
    dependencies: Record<string, string>;
  };
  assert.equal(manifest.dependencies[pins.engine.package], pins.engine.version);
});

test("the launch inputs are pinned to full commits", () => {
  const pinned = [pins.engine, ...pins.editors].map(({ tag, commit }) => [tag, commit.length]);
  assert.deepEqual(pinned, [
    ["v0.5.0", 40],
    ["v1.4.0", 40],
    ["v1.3.1", 40],
  ]);
  assert.equal(pins.engine.version, "0.5.0");
  for (const editor of pins.editors) assert.ok(editor.formats.length > 0, `${editor.id} formats`);
});

test("every suite product is pinned, and every pinned product is in the suite", () => {
  const pinned = [pins.engine.id, ...pins.editors.map((editor) => editor.id)].sort();
  assert.deepEqual(suite.products.map((product) => product.id).sort(), pinned);
  for (const product of suite.products) {
    assert.doesNotThrow(() => productSource(pins, suite, product.id));
    assert.match(product.source, /^https:\/\/github\.com\//);
  }
});

test("every snapshot matches the blob hash the manifest pins", () => {
  for (const entry of pins.imports.filter((item) => item.from === "snapshot")) {
    const source = productSource(pins, suite, entry.product);
    const content = readFileSync(path.join(snapshotDir(siteDir, source), entry.path));
    assert.equal(gitBlobHash(content), entry.blob, entry.id);
  }
});

test("docs/PROVENANCE.md has one row for every file under src/sources, and names the pinned editors", () => {
  const sources = readdirSync(path.join(siteDir, "src", "sources"), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(siteDir, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"));
  const record = readFileSync(path.join(siteDir, "docs", "PROVENANCE.md"), "utf8");
  const rows = [...record.matchAll(/^\| `(src\/sources\/[^`]+)` \|/gm)].map((match) => match[1]);
  assert.deepEqual(rows.sort(), sources.sort());
  for (const { repository, tag, commit } of pins.editors) {
    assert.ok(record.includes(`| <${repository}> | \`${tag}\` | \`${commit}\` |`), repository);
  }
});

test("the placeholder and sample art exports are pinned to their editor, format and the pinned engine", () => {
  assert.deepEqual(
    pins.exports.map(({ id, editor, format }) => [id, editor, format.name]),
    [
      ["walker", "sprite-editor", "ngne-sprite-atlas"],
      ["meadow", "tilemap-editor", "ngne-tilemap"],
      ["hero", "sprite-editor", "ngne-sprite-atlas"],
      ["shrine", "tilemap-editor", "ngne-tilemap"],
    ],
  );
});

test("every sample export is exactly as the editor wrote it", () => {
  for (const pin of pins.exports) assert.deepEqual(exportProblems(siteDir, pins, pin), [], pin.id);
});

test("exportProblems reports a changed, missing or extra file and another format version", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-export-"));
  try {
    const atlas = Buffer.from('{"format":"ngne-sprite-atlas","version":1}\n');
    const module = Buffer.from("export {};\n");
    writeFileSync(path.join(dir, "a.atlas.json"), atlas);
    writeFileSync(path.join(dir, "a.sprites.ts"), module);
    const pin = {
      id: "a",
      editor: "sprite-editor",
      release: pins.editors.find((editor) => editor.id === "sprite-editor")!.release,
      format: { name: "ngne-sprite-atlas", version: 1 },
      engine: pins.engine.version,
      dir: path.relative(siteDir, dir),
      files: { "a.atlas.json": gitBlobHash(atlas), "a.sprites.ts": gitBlobHash(module) },
    };
    assert.deepEqual(exportProblems(siteDir, pins, pin), []);

    writeFileSync(path.join(dir, "a.sprites.ts"), "export {}; // edited\n");
    writeFileSync(path.join(dir, "extra.txt"), "");
    const problems = exportProblems(siteDir, pins, { ...pin, release: "0.0.0", files: { ...pin.files, "b.png": "0" } });
    assert.equal(problems.length, 4, problems.join("\n"));
    assert.match(problems.join("\n"), /release 0\.0\.0/);
    assert.match(problems.join("\n"), /extra\.txt: not in the pin/);
    assert.match(problems.join("\n"), /b\.png: missing/);
    assert.match(problems.join("\n"), /a\.sprites\.ts: changed since export/);

    rmSync(path.join(dir, "extra.txt"));
    writeFileSync(path.join(dir, "a.atlas.json"), '{"format":"ngne-sprite-atlas","version":2,"generator":"ngne-sprite-editor 1.2.0"}\n');
    const later = exportProblems(siteDir, pins, pin).join("\n");
    assert.match(later, /ngne-sprite-atlas version 2/);
    assert.match(later, /written by ngne-sprite-editor 1\.2\.0, not ngne-sprite-editor 1\.4\.0/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the sample tileset is exactly as exported, and its PNG is a whole grid of the pinned tile size", () => {
  assert.deepEqual(pins.tilesets.map(({ id, editor }) => [id, editor]), [["tileset", "sprite-editor"]]);
  for (const pin of pins.tilesets) assert.deepEqual(tilesetProblems(siteDir, pins, pin), [], pin.id);
});

test("the sample art folder holds only its README and pinned files, and the README states the tile size", () => {
  const pinned = [...pins.exports, ...pins.tilesets].flatMap(({ dir, files }) => Object.keys(files).map((file) => `${dir}/${file}`));
  const present = readdirSync(path.join(siteDir, SAMPLE_ART), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(siteDir, path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"));
  assert.deepEqual(present.filter((file) => !pinned.includes(file)), [`${SAMPLE_ART}/README.md`]);
  const readme = readFileSync(path.join(siteDir, SAMPLE_ART, "README.md"), "utf8");
  for (const { grid } of pins.tilesets) assert.ok(readme.includes(`${grid.tileWidth}×${grid.tileHeight} pixels`));
});

test("tilesetProblems reports a changed, missing or extra file, another release and a wrong grid", () => {
  const dir = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-tileset-"));
  try {
    // The start of a PNG: its signature, then the IHDR chunk's length, type, width and height.
    const image = Buffer.alloc(24);
    image.write("\x89PNG\r\n\x1a\n", "latin1");
    image.writeUInt32BE(13, 8);
    image.write("IHDR", 12, "latin1");
    image.writeUInt32BE(64, 16);
    image.writeUInt32BE(80, 20);
    const project = Buffer.from("project");
    writeFileSync(path.join(dir, "a.png"), image);
    writeFileSync(path.join(dir, "a.ngsprite"), project);
    const pin = {
      id: "a",
      editor: "sprite-editor",
      release: pins.editors.find((editor) => editor.id === "sprite-editor")!.release,
      image: "a.png",
      grid: { tileWidth: 16, tileHeight: 16, tiles: 20 },
      dir: path.relative(siteDir, dir),
      files: { "a.ngsprite": gitBlobHash(project), "a.png": gitBlobHash(image) },
    };
    assert.deepEqual(tilesetProblems(siteDir, pins, pin), []);

    for (const grid of [
      { tileWidth: 8, tileHeight: 8, tiles: 20 },
      { tileWidth: 24, tileHeight: 16, tiles: 20 },
      { tileWidth: 16, tileHeight: 32, tiles: 10 },
    ]) {
      const problems = tilesetProblems(siteDir, pins, { ...pin, grid });
      assert.equal(problems.length, 1, problems.join("\n"));
      assert.match(problems[0], /a\.png: 64×80 is not a grid of/);
    }
    assert.match(tilesetProblems(siteDir, pins, { ...pin, image: "b.png" }).join("\n"), /no PNG "b\.png" in the pin/);

    writeFileSync(path.join(dir, "a.ngsprite"), "edited");
    writeFileSync(path.join(dir, "extra.txt"), "");
    const problems = tilesetProblems(siteDir, pins, { ...pin, release: "0.0.0", files: { ...pin.files, "b.png": "0" } });
    assert.equal(problems.length, 4, problems.join("\n"));
    assert.match(problems.join("\n"), /release 0\.0\.0/);
    assert.match(problems.join("\n"), /extra\.txt: not in the pin/);
    assert.match(problems.join("\n"), /b\.png: missing/);
    assert.match(problems.join("\n"), /a\.ngsprite: changed since export/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the first project's image is exactly as exported, 16×16 pixels", () => {
  assert.deepEqual(
    pins.images.map(({ id, editor, dir, image, size }) => [id, editor, `${dir}/${image}`, size]),
    [["character", "sprite-editor", "examples/first-project/assets/character.png", { width: 16, height: 16 }]],
  );
  for (const pin of pins.images) assert.deepEqual(imageProblems(siteDir, pins, pin), [], pin.id);
});

test("imageProblems reports a changed or missing image, an extra file, another release and another size", () => {
  const [pin] = pins.images;
  const dir = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-image-"));
  try {
    const copy = { ...pin, dir: path.relative(siteDir, dir) };
    assert.match(imageProblems(siteDir, pins, copy).join("\n"), /character\.png: missing/);

    const content = readFileSync(path.join(siteDir, pin.dir, pin.image));
    writeFileSync(path.join(dir, pin.image), content);
    assert.deepEqual(imageProblems(siteDir, pins, copy), []);
    const size = imageProblems(siteDir, pins, { ...copy, release: "0.0.0", size: { width: 32, height: 16 } });
    assert.equal(size.length, 2, size.join("\n"));
    assert.match(size.join("\n"), /release 0\.0\.0/);
    assert.match(size.join("\n"), /character\.png: 16×16, not 32×16/);

    writeFileSync(path.join(dir, pin.image), Buffer.concat([content, Buffer.from([0])]));
    writeFileSync(path.join(dir, "extra.txt"), "");
    const problems = imageProblems(siteDir, pins, copy);
    assert.equal(problems.length, 2, problems.join("\n"));
    assert.match(problems.join("\n"), /extra\.txt: not in the pin/);
    assert.match(problems.join("\n"), /character\.png: changed since export/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("gitBlobHash gives the hash git hash-object gives", () => {
  // `printf 'hello\n' | git hash-object --stdin`
  assert.equal(gitBlobHash(Buffer.from("hello\n")), "ce013625030ba8dba906f756967f9e9ca394464a");
});
