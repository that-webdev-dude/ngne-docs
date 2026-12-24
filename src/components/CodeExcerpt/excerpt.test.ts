import assert from "node:assert/strict";
import { test } from "node:test";
import { excerpt, lineList } from "./excerpt.ts";

const source = [
  "// header",
  "// #region settings",
  "export const settings = {",
  "  colour: 0x83e8e1,",
  "};",
  "// #endregion settings",
  "export default settings;",
  "",
].join("\r\n");

test("a whole file is shown as it is, markers included, and is not partial", () => {
  assert.deepEqual(excerpt("a\nb\n"), { code: "a\nb", firstLine: 1, lastLine: 2, partial: false, highlighted: [], highlightRange: "" });
  assert.equal(excerpt(source).lastLine, 7);
});

test("a region shows the lines between its markers, numbered as in the file", () => {
  const result = excerpt(source, { region: "settings" });
  assert.equal(result.code, "export const settings = {\n  colour: 0x83e8e1,\n};");
  assert.equal(result.firstLine, 3);
  assert.equal(result.lastLine, 5);
  assert.equal(result.partial, true);
});

test("highlighted text marks its line in file numbers and in excerpt numbers", () => {
  const result = excerpt(source, { region: "settings", highlight: "colour" });
  assert.deepEqual(result.highlighted, [4]);
  assert.equal(result.highlightRange, "{2}");
});

test("a previous version marks the lines that are new or changed since, and not the ones it repeats", () => {
  const before = "a\nend\nb\nend\n";
  // The old closing line is the last one, so the new block before it is marked whole.
  assert.deepEqual(excerpt("open\nnew\n});\ny\n});\n", { previous: "open\nx\n});\n" }).highlighted, [2, 3, 4]);
  assert.deepEqual(excerpt("a\nend\nb2\nend\n", { previous: before }).highlighted, [3]);
  assert.deepEqual(excerpt("a\r\nend\r\nb\r\nx\r\nend\r\n", { previous: before }).highlighted, [4]);
  assert.deepEqual(excerpt("b\nend\nx\n", { previous: before }).highlighted, [3]);
  const region = excerpt(source, { region: "settings", previous: source.replace("0x83e8e1", "0xffb000").replace("// header", "// old") });
  assert.deepEqual([region.highlighted, region.highlightRange], [[4], "{2}"]);
  assert.throws(() => excerpt(before, { previous: before }), /no line that is new or changed/);
});

test("a caption names marked lines, with runs as ranges", () => {
  assert.equal(lineList([9]), "Line 9");
  assert.equal(lineList([4, 5]), "Lines 4–5");
  assert.equal(lineList([2, 5, 6, 7, 12]), "Lines 2, 5–7 and 12");
});

test("a missing region, missing text or nested markers fail the build", () => {
  assert.throws(() => excerpt(source, { region: "other" }), /No region "other"/);
  assert.throws(() => excerpt(source, { region: "settings", highlight: "speed" }), /"speed" is not in the excerpt/);
  assert.throws(() => excerpt("// #region a\nx\n// #region b\ny\n// #endregion b\n// #endregion a\n", { region: "a" }), /regions cannot nest/);
  assert.throws(() => excerpt("// #region a\n// #endregion a\n", { region: "a" }), /with content/);
});
