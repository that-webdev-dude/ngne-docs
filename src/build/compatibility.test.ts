// The Compatibility page shows the manifest's combinations as they are, so they are checked here.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { combinationProblems, supportedVersions } from "./compatibility.ts";
import { loadPins, loadSuite, productSource, snapshotDir, type CombinationPin, type Pins } from "./pins.ts";

const siteDir = process.cwd();
const pins = loadPins(siteDir);
const suite = loadSuite(siteDir);

const guideOf = (editor: string) =>
  readFileSync(path.join(snapshotDir(siteDir, productSource(pins, suite, editor)), "docs/GUIDE.md"), "utf8").replaceAll("\r\n", "\n");

/** The problems of the manifest after a change to a copy of it. */
function problemsAfter(change: (copy: Pins, verified: CombinationPin) => void): string {
  const copy = structuredClone(pins);
  change(copy, copy.combinations.find(({ status }) => status === "verified")!);
  return combinationProblems(copy).join("\n");
}

test("every combination has what its status needs", () => {
  assert.deepEqual(combinationProblems(pins), []);
});

test("the page has a row for each editor's export alone and for both, on every version a guide supports", () => {
  const rows = pins.combinations.map(({ engine, exports }) => `${exports.map(({ editor }) => editor).join("+")} ${engine}`);
  const ids = pins.editors.map(({ id }) => id);
  const expected = [...new Set(pins.editors.flatMap(({ supports }) => supports.engine))].flatMap((engine) =>
    [...ids, ids.join("+")].map((name) => `${name} ${engine}`),
  );
  assert.deepEqual(rows.sort(), expected.sort());
});

test("a verified combination fails with a version other than the pinned ones", () => {
  assert.match(problemsAfter((_, row) => (row.engine = "0.4.0")), /engine 0\.4\.0, engine pin 0\.5\.0/);
  assert.match(problemsAfter((_, row) => (row.exports[0].release = "1.3.0")), /sprite-editor 1\.3\.0 .*editor pin 1\.4\.0/);
  assert.match(problemsAfter((_, row) => (row.exports[0].format.version = 2)), /ngne-sprite-atlas 2\): the format is not pinned/);
  assert.match(problemsAfter((copy) => (copy.engine.version = "0.6.0")), /engine 0\.5\.0, engine pin 0\.6\.0/);
});

test("a verified combination fails without a recorded run of its versions", () => {
  assert.match(problemsAfter((_, row) => delete row.run), /no recorded run/);
  assert.match(problemsAfter((copy) => (copy.runs = [])), /no recorded run "connected-project"/);
  assert.match(problemsAfter((copy) => (copy.runs[0].engine = "0.4.0")), /used engine 0\.4\.0/);
  assert.match(problemsAfter((copy) => copy.runs[0].exports.shift()), /did not draw sprite-editor 1\.4\.0/);
  assert.match(problemsAfter((copy) => (copy.runs[0].graphics = "")), /has no graphics/);
  assert.match(problemsAfter((copy) => (copy.runs[0].date = "")), /has no date/);
});

test("known incompatible needs the failure that was reproduced, and no other status has one", () => {
  const change = (status: CombinationPin["status"], failure?: string) =>
    problemsAfter((copy) => Object.assign(copy.combinations.find((row) => row.status === "unverified")!, { status, failure }));
  assert.match(change("known incompatible"), /without a failure/);
  assert.equal(change("known incompatible", "The map does not load."), "");
  assert.match(change("unverified", "The map does not load."), /but has a failure/);
});

for (const { id, supports } of pins.editors) {
  test(`${id}: its pinned guide names exactly the engine versions the page says it supports`, () => {
    assert.ok(supports.engine.length > 0);
    assert.deepEqual(supportedVersions(guideOf(id), supports.section), supports.engine);
  });
}

test("supportedVersions reads the section's own statement", () => {
  const guide = "## Other\n\n`@ngne/core` 9.9.9\n\n## Use it\n\nIt supports\n`@ngne/core` 0.4.0, 0.5.0\nand 0.6.0. Tested on `@ngne/core` 0.7.0.\n";
  assert.deepEqual(supportedVersions(guide, "use-it"), ["0.4.0", "0.5.0", "0.6.0"]);
  assert.deepEqual(supportedVersions(guide.replace("0.5.0\nand", "and"), "use-it"), ["0.4.0", "0.6.0"]);
  assert.deepEqual(supportedVersions(guide, "missing"), []);
});
