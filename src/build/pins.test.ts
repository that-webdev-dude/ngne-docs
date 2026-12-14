import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { checkInstalledEngine, gitBlobHash, loadPins, loadSuite, productSource, snapshotDir } from "./pins.ts";

const siteDir = process.cwd();
const pins = loadPins(siteDir);
const suite = loadSuite(siteDir);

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
    ["v1.3.0", 40],
    ["v1.3.0", 40],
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

test("gitBlobHash gives the hash git hash-object gives", () => {
  // `printf 'hello\n' | git hash-object --stdin`
  assert.equal(gitBlobHash(Buffer.from("hello\n")), "ce013625030ba8dba906f756967f9e9ca394464a");
});
