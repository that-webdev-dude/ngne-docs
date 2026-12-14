// Refreshes the snapshots under src/sources/ from the commits the manifest pins, with the
// images they use, and records each snapshot's Git blob hash in the manifest.
// Run it after changing a product pin: npm run sync:sources
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { importMarkdown } from "./import-markdown.ts";
import { gitBlobHash, loadPins, loadSuite, PINS_PATH, productSource, snapshotDir, type ProductSource } from "./pins.ts";

const siteDir = process.cwd();

function rawUrl(source: ProductSource, file: string): string {
  const repository = new URL(source.repository);
  if (repository.hostname !== "github.com") throw new Error(`Unsupported host ${repository.hostname}`);
  return `https://raw.githubusercontent.com${repository.pathname}/${source.commit}/${file}`;
}

async function download(source: ProductSource, file: string): Promise<Buffer> {
  const url = rawUrl(source, file);
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

const pins = loadPins(siteDir);
const suite = loadSuite(siteDir);
const cleaned = new Set<string>();
for (const entry of pins.imports.filter((item) => item.from === "snapshot")) {
  const source = productSource(pins, suite, entry.product);
  const root = snapshotDir(siteDir, source);
  if (!cleaned.has(root)) {
    rmSync(root, { recursive: true, force: true });
    cleaned.add(root);
  }
  const content = await download(source, entry.path);
  const files = new Map([[entry.path, content]]);
  const { assets } = importMarkdown({
    text: content.toString("utf8"),
    sourcePath: entry.path,
    source,
    imported: new Map(),
    outputPath: "page.md",
    slug: entry.slug,
  });
  for (const asset of assets) files.set(asset, await download(source, asset));
  for (const [file, bytes] of files) {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
  entry.blob = gitBlobHash(content);
  console.log(`${entry.id}: ${entry.path} at ${source.tag} (${source.commit.slice(0, 7)}), blob ${entry.blob}`);
  for (const asset of assets) console.log(`  image ${asset}`);
}
writeFileSync(path.join(siteDir, PINS_PATH), `${JSON.stringify(pins, null, 2)}\n`);
