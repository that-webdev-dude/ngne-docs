import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { CONNECTED_DIR, connectedProject, loadedFiles, missingFromBuild } from "./connected-project.ts";
import { downloadFiles, PROJECT_DIR } from "./first-project.ts";
import { gitBlobHash, loadPins } from "./pins.ts";

const siteDir = process.cwd();
const pins = loadPins(siteDir);
const download = connectedProject(pins);
const files = new Map(downloadFiles(siteDir, download).map(({ name, content }) => [name.slice(download.name.length + 1), content]));
const text = (file: string) => files.get(file)!.toString("utf8");

/** The files under a folder of this repository, by their path in it, without what a build of the project leaves. */
function filesIn(dir: string): string[] {
  return readdirSync(path.join(siteDir, dir), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(path.join(siteDir, dir), path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((file) => !/^(node_modules|dist)\//.test(file));
}

test("the ZIP holds the project's own files, the first project's shared ones and both exports whole", () => {
  const shared = ["package.json", "package-lock.json", "tsconfig.json", ".gitignore", "src/errors.ts"];
  const exported = [
    ...filesIn("examples/sample-art/hero").map((file) => `src/hero/${file}`),
    ...filesIn("examples/sample-art/map").map((file) => `src/map/${file}`),
  ];
  assert.deepEqual([...files.keys()].sort(), ["LICENSE", ...shared, ...filesIn(CONNECTED_DIR), ...exported].sort());
  for (const file of shared) assert.equal(download.files[file], `${PROJECT_DIR}/${file}`);
  for (const file of ["src/hero/hero.ngsprite", "src/map/shrine.ngtilemap"]) assert.ok(files.has(file), file);
});

test("no file of the first project or of the sample art has a second copy in the project's folder", () => {
  const hashes = (dir: string) => filesIn(dir).map((file) => gitBlobHash(readFileSync(path.join(siteDir, dir, file))));
  const others = new Set([PROJECT_DIR, "examples/sample-art"].flatMap(hashes));
  assert.deepEqual(hashes(CONNECTED_DIR).filter((hash) => others.has(hash)), []);
});

test("the ZIP states the terms of the code, the art and the generated modules", () => {
  assert.match(text("LICENSE"), /^MIT License\r?\n[^]*Permission is hereby granted, free of charge/);
  const readme = text("README.md");
  assert.match(readme, /- Code: MIT License/);
  assert.match(readme, /- Art: [^]*?CC0 1\.0/);
  assert.match(readme, /- Generated modules: [^]*?0BSD[^]*?MIT-0/);
  for (const file of files.keys()) {
    if (/^src\/\w+\.ts$/.test(file)) assert.match(text(file), /^\/\/ SPDX-License-Identifier: MIT\n/, file);
  }
  for (const file of ["src/hero/hero.sprites.ts", "src/hero/hero.preview.config.mjs"]) {
    assert.match(text(file), /^\/\/ SPDX-License-Identifier: 0BSD\n/, file);
  }
  assert.match(text("src/map/ngne-tilemap.ts"), /^\/\/ .*\n\/\/ SPDX-License-Identifier: MIT-0\n/);
});

test("the README names every file of the project except itself and the licence's, and marks what an export overwrites", () => {
  const readme = text("README.md");
  for (const file of files.keys()) {
    if (file !== "README.md") assert.ok(readme.includes(`\`${file}\``) || readme.includes(`\`${path.posix.basename(file)}\``), file);
  }
  const [, overwritten] = /\*\*Don't edit these:\*\*([^]*?)\n\n`package\.json`/.exec(readme)!;
  for (const file of files.keys()) {
    const written = /^src\/(hero|map)\//.test(file) && !/\.ng(sprite|tilemap)$/.test(file);
    assert.equal(overwritten.includes(`\`${path.posix.basename(file)}\``), written, file);
  }
});

test("a build must hold the exact bytes of all four files the game loads, as files or inlined as base64", () => {
  const loaded = loadedFiles(pins);
  const names = Object.keys(loaded);
  assert.deepEqual(names.map((file) => path.posix.basename(file)).sort(), ["hero.png", "shrine.tilemap.json", "tileset.atlas.json", "tileset.png"]);

  const dist = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-dist-"));
  /** Writes a build as Vite does: small files inlined in the JavaScript, and here the atlas kept as a file. */
  const write = (without?: string, change = (content: Buffer) => content) => {
    const held = names.filter((file) => file !== without).map((file) => ({ file, content: change(files.get(file)!) }));
    const atlas = held.find(({ file }) => file.endsWith(".atlas.json"));
    const urls = held.filter((entry) => entry !== atlas).map(({ file, content }) => {
      const type = file.endsWith(".png") ? "image/png" : "application/json";
      return `"data:${type};base64,${content.toString("base64")}"`;
    });
    writeFileSync(path.join(dist, "index.js"), `const urls = [${urls.join(",")}];`);
    writeFileSync(path.join(dist, "atlas.json"), atlas?.content ?? "");
  };
  try {
    write();
    assert.deepEqual(missingFromBuild(dist, loaded), []);
    for (const file of names) {
      write(file);
      assert.deepEqual(missingFromBuild(dist, loaded), [file]);
    }
    write(undefined, (content) => Buffer.concat([content, Buffer.from(" ")]));
    assert.deepEqual(missingFromBuild(dist, loaded), names);
  } finally {
    rmSync(dist, { recursive: true, force: true });
  }
});
