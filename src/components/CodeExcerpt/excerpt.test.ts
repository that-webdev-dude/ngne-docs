import assert from "node:assert/strict";
import { test } from "node:test";
import { excerpt } from "./excerpt.ts";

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

test("a missing region, missing text or nested markers fail the build", () => {
  assert.throws(() => excerpt(source, { region: "other" }), /No region "other"/);
  assert.throws(() => excerpt(source, { region: "settings", highlight: "speed" }), /"speed" is not in the excerpt/);
  assert.throws(() => excerpt("// #region a\nx\n// #region b\ny\n// #endregion b\n// #endregion a\n", { region: "a" }), /regions cannot nest/);
  assert.throws(() => excerpt("// #region a\n// #endregion a\n", { region: "a" }), /with content/);
});
