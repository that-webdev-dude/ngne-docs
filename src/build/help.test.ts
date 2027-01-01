// The messages the Help page quotes must be the ones the pinned @ngne/core and the committed sample
// exports show. The browser's image message and Vite's are checked by hand.
import assert from "node:assert/strict";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";
import { pathToFileURL } from "node:url";
import ts from "typescript";
import { heroAnimationFrame } from "../../examples/sample-art/hero/hero.sprites.ts";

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

const mapDir = path.join(siteDir, "examples/sample-art/map");

/**
 * Loads the sample map with its committed ngne-tilemap.ts, as a game does, and gives the message it
 * fails with. `respond` answers the request for each file, by its name.
 */
async function mapError(respond: (file: string) => Response): Promise<string> {
  // Node can't strip the types of this module, so TypeScript compiles it to a temporary file.
  const dir = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-help-"));
  const realFetch = globalThis.fetch;
  try {
    const file = path.join(dir, "ngne-tilemap.mjs");
    const { outputText } = ts.transpileModule(readFileSync(path.join(mapDir, "ngne-tilemap.ts"), "utf8"), {
      compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext },
    });
    writeFileSync(file, outputText);
    const { loadTilemap } = (await import(pathToFileURL(file).href)) as { loadTilemap(name: string): Promise<unknown> };
    globalThis.fetch = (url) => Promise.resolve(respond(path.posix.basename(String(url))));
    try {
      await loadTilemap("shrine");
    } catch (error) {
      return error instanceof Error ? error.message.replace(/file:\S+/, "…") : String(error);
    }
    return "";
  } finally {
    globalThis.fetch = realFetch;
    rmSync(dir, { recursive: true, force: true });
  }
}

const mapFile = (file: string) => new Response(readFileSync(path.join(mapDir, file)));
/** What Vite answers for a missing file. */
const webPage = () => new Response("<!doctype html><title>Game</title>");
const notFound = () => new Response("", { status: 404 });
const newerMap = () => {
  const map = JSON.parse(readFileSync(path.join(mapDir, "shrine.tilemap.json"), "utf8")) as Record<string, unknown>;
  return Response.json({ ...map, version: 2 });
};

/** Each message of the map runtime as the page quotes it, and the answers that lead to it. */
const MAP_MESSAGES: { quoted: string; file: string; answer: () => Response }[] = [
  { quoted: "The tilemap is not JSON.", file: "shrine.tilemap.json", answer: webPage },
  { quoted: "`tilesets[0].atlas` names an atlas that is not an object.", file: "tileset.atlas.json", answer: webPage },
  { quoted: "Loading … failed with HTTP status 404.", file: "shrine.tilemap.json", answer: notFound },
  { quoted: "Loading … failed with HTTP status 404.", file: "tileset.atlas.json", answer: notFound },
  { quoted: "`version` is 2; this reader reads versions 1 to 1.", file: "shrine.tilemap.json", answer: newerMap },
];

test("the committed map loads without an error", async () => {
  assert.equal(await mapError(mapFile), "");
});

for (const { quoted, file, answer } of MAP_MESSAGES) {
  test(`the Help page quotes the map runtime's "${quoted}" for ${file}`, async () => {
    assert.ok(page.includes(`"${quoted}"`), "quoted on the page");
    assert.equal(await mapError((name) => (name === file ? answer() : mapFile(name))), quoted);
  });
}

test("a changed tileset atlas version gives no error, as the Help page says", async () => {
  const atlas = JSON.parse(readFileSync(path.join(mapDir, "tileset.atlas.json"), "utf8")) as Record<string, unknown>;
  assert.equal(await mapError((name) => (name === "tileset.atlas.json" ? Response.json({ ...atlas, version: 2 }) : mapFile(name))), "");
});

test("the Help page quotes the sprite module's message for an animation it does not have", () => {
  const quoted = (animation: string) => `The atlas has no animation "${animation}".`;
  assert.ok(page.includes(`"${quoted("idle")}"`), "quoted on the page");
  assert.throws(() => heroAnimationFrame("gone" as "idle", 0), { message: quoted("gone") });
});
