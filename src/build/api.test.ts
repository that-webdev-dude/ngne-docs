import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { generateApi } from "./api.ts";
import { apiPage, apiSlug } from "./generate.ts";
import { blobUrl } from "./import-markdown.ts";
import { parseContracts, parseInventory } from "./inventory.ts";
import { checkInstalledEngine, loadPins, loadSuite, productSource } from "./pins.ts";

const siteDir = process.cwd();
const pins = loadPins(siteDir);
const engine = productSource(pins, loadSuite(siteDir), pins.engine.id);
const packageDir = checkInstalledEngine(siteDir, pins);

test("API pages name their inventory group, link it and the owning contract at the pinned commit", async () => {
  const inventory = readFileSync(path.join(packageDir, pins.api.inventory), "utf8");
  const api = await generateApi(path.join(packageDir, pins.api.entry), pins.api.symbols);
  assert.deepEqual(
    api.pages.map((page) => page.symbol),
    pins.api.symbols,
  );
  for (const page of api.pages) {
    const text = apiPage(page, pins, engine, parseInventory(inventory), parseContracts(inventory));
    assert.ok(text.includes(`slug: /api/${apiSlug(page.symbol)}`));
    assert.ok(text.includes(`# ${page.symbol}\n`));
    assert.ok(text.includes(`[Platform integration](${blobUrl(engine, pins.api.inventory)}#platform-integration)`));
    assert.ok(
      text.includes(`[Browser and presentation](${blobUrl(engine, "docs/contracts/browser-and-presentation.md")})`),
    );
    assert.ok(!/\]\((Class|Interface)\.\w+\.md/.test(text), "typedoc file links are rewritten");
  }
  const browserGame = api.pages.find((page) => page.symbol === "BrowserGame")!;
  assert.match(browserGame.body, /### start\(\)/);
  assert.match(browserGame.body, /### dispose\(\)/);
  assert.ok(api.exports.has("BrowserGame") && api.exports.has("Frame"));
});
