// The engine messages the Help page quotes must be the ones the pinned @ngne/core shows.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";

const siteDir = process.cwd();
const page = readFileSync(path.join(siteDir, "src/pages/help.mdx"), "utf8");
const engineDir = path.join(siteDir, "node_modules/@ngne/core/dist/engine");
const engine = readdirSync(engineDir)
  .filter((file) => file.endsWith(".js"))
  .map((file) => readFileSync(path.join(engineDir, file), "utf8"))
  .join("\n");

/** Each message as the page quotes it, and the part of it that is in the engine's code. */
const MESSAGES = [
  { quoted: "Scene preparation failed", code: '"Scene preparation failed"' },
  {
    quoted: "WebGPU adapter unavailable. Enable browser hardware acceleration",
    code: '"WebGPU adapter unavailable. Enable browser hardware acceleration"',
  },
  {
    quoted: "NGNE requires WebGPU. Use a supported browser with hardware acceleration enabled",
    code: '"NGNE requires WebGPU. Use a supported browser with hardware acceleration enabled"',
  },
  { quoted: "Image load failed: 404", code: "`Image load failed: ${response.status}`" },
  { quoted: "Texture is not ready: character", code: '"Texture is not ready: "' },
];

for (const { quoted, code } of MESSAGES) {
  test(`the Help page quotes the engine's "${quoted}"`, () => {
    assert.ok(page.includes(`"${quoted}"`), "quoted on the page");
    assert.ok(engine.includes(code), "in the engine's code");
  });
}
