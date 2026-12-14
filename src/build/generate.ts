// Generates the imported and API pages into docs/<product>/generated/ before Docusaurus loads
// its content. Inputs come only from the pin manifest, the installed engine package and the
// snapshots under src/sources/.
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { generateApi, type ApiPage } from "./api.ts";
import { blobUrl, importMarkdown } from "./import-markdown.ts";
import {
  compareInventory,
  groupOf,
  owningContract,
  parseContracts,
  parseInventory,
  type Contract,
  type InventoryComparison,
  type InventoryGroup,
} from "./inventory.ts";
import {
  checkInstalledEngine,
  gitBlobHash,
  loadPins,
  loadSuite,
  productSource,
  snapshotDir,
  type ImportPin,
  type Pins,
  type ProductSource,
} from "./pins.ts";

export const GENERATED = "generated";

export interface GenerateReport {
  pages: string[];
  inventory: InventoryComparison;
}

export function docsDir(siteDir: string, product: string): string {
  return path.join(siteDir, "docs", product);
}

export function apiSlug(symbol: string): string {
  return symbol.replace(/([a-z\d])([A-Z])/g, "$1-$2").toLowerCase();
}

function outputPath(slug: string): string {
  return path.posix.join(GENERATED, `${slug.replace(/^\//, "")}.md`);
}

function write(file: string, text: string): void {
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, text);
}

export async function generate(siteDir: string): Promise<GenerateReport> {
  const pins = loadPins(siteDir);
  const suite = loadSuite(siteDir);
  const enginePackage = checkInstalledEngine(siteDir, pins);
  const products = new Set([...pins.imports.map((entry) => entry.product), pins.api.product]);
  for (const product of products) {
    rmSync(path.join(docsDir(siteDir, product), GENERATED), { recursive: true, force: true });
  }

  const pages: string[] = [];
  for (const entry of pins.imports) {
    const source = productSource(pins, suite, entry.product);
    pages.push(importPage(siteDir, pins, entry, source, enginePackage));
  }

  const engine = productSource(pins, suite, pins.engine.id);
  const inventoryText = readFileSync(path.join(enginePackage, pins.api.inventory), "utf8");
  const groups = parseInventory(inventoryText);
  const contracts = parseContracts(inventoryText);
  const api = await generateApi(path.join(enginePackage, pins.api.entry), pins.api.symbols);
  write(
    path.join(docsDir(siteDir, pins.api.product), GENERATED, "api", "_category_.json"),
    `${JSON.stringify({ label: "API reference", collapsed: false }, null, 2)}\n`,
  );
  for (const page of api.pages) {
    const text = apiPage(page, pins, engine, groups, contracts);
    const file = path.join(docsDir(siteDir, pins.api.product), GENERATED, "api", `${apiSlug(page.symbol)}.md`);
    write(file, text);
    pages.push(path.relative(siteDir, file));
  }
  return { pages, inventory: compareInventory(groups, api.exports) };
}

function readSource(siteDir: string, entry: ImportPin, source: ProductSource, enginePackage: string): {
  text: string;
  root: string;
} {
  if (entry.from === "package") {
    if (entry.product !== "engine") throw new Error(`${entry.id}: only the engine is read from its package`);
    return { text: readFileSync(path.join(enginePackage, entry.path), "utf8"), root: enginePackage };
  }
  const root = snapshotDir(siteDir, source);
  const file = path.join(root, entry.path);
  if (!existsSync(file)) {
    throw new Error(`${entry.id}: ${path.relative(siteDir, file)} is missing; run npm run sync:sources`);
  }
  const content = readFileSync(file);
  const hash = gitBlobHash(content);
  if (hash !== entry.blob) {
    throw new Error(
      `${entry.id}: ${path.relative(siteDir, file)} has blob ${hash}, but the manifest pins ${entry.blob}; ` +
        "run npm run sync:sources",
    );
  }
  return { text: content.toString("utf8"), root };
}

function importPage(
  siteDir: string,
  pins: Pins,
  entry: ImportPin,
  source: ProductSource,
  enginePackage: string,
): string {
  const { text, root } = readSource(siteDir, entry, source, enginePackage);
  const imported = new Map(
    pins.imports
      .filter((other) => other.product === entry.product)
      .map((other) => [other.path, outputPath(other.slug)] as const),
  );
  const output = outputPath(entry.slug);
  const result = importMarkdown({ text, sourcePath: entry.path, source, imported, outputPath: output, slug: entry.slug });
  const productDocs = docsDir(siteDir, entry.product);
  for (const asset of result.assets) {
    const from = path.join(root, asset);
    if (!existsSync(from)) throw new Error(`${entry.id}: image ${asset} is missing from its source`);
    const to = path.join(productDocs, path.posix.dirname(output), "assets", asset);
    mkdirSync(path.dirname(to), { recursive: true });
    copyFileSync(from, to);
  }
  const file = path.join(productDocs, output);
  write(file, result.text);
  return path.relative(siteDir, file);
}

/** One API page: the entry's inventory group and owning contract, then the generated reference. */
export function apiPage(
  page: ApiPage,
  pins: Pins,
  engine: ProductSource,
  groups: readonly InventoryGroup[],
  contracts: readonly Contract[],
): string {
  const owners = groupOf(groups, page.symbol);
  if (owners.length !== 1) {
    throw new Error(`${page.symbol} is listed in ${owners.length} groups of ${pins.api.inventory}; expected 1`);
  }
  const group = owners[0];
  const contract = owningContract(group, contracts);
  if (!contract) throw new Error(`The "${group.heading}" group of ${pins.api.inventory} has no single owning contract`);
  const inventoryDir = path.posix.dirname(pins.api.inventory);
  const inventoryUrl = `${blobUrl(engine, pins.api.inventory)}#${group.anchor}`;
  const contractUrl = blobUrl(engine, path.posix.join(inventoryDir, contract.file));
  const symbols = new Map(pins.api.symbols.map((symbol) => [symbol, `${apiSlug(symbol)}.md`]));
  const body = page.body.replace(/\]\((?:Class|Interface|TypeAlias|Function|Variable|Enum)\.(\w+)\.md(#[^)]*)?\)/g, (match, name: string, hash = "") => {
    const target = symbols.get(name);
    return target ? `](./${target}${hash})` : match;
  });
  return [
    "---",
    `id: ${apiSlug(page.symbol)}`,
    `title: ${page.symbol}`,
    `slug: /api/${apiSlug(page.symbol)}`,
    "custom_edit_url: null",
    "---",
    "",
    `# ${page.symbol}`,
    "",
    `> ${page.kind} exported by \`${pins.engine.package}\` ${engine.version}, generated from the package's ` +
      `declaration files. Inventory group: [${group.heading}](${inventoryUrl}) in ` +
      `\`${pins.api.inventory}\` at \`${engine.tag}\`. Owning contract: [${contract.title}](${contractUrl}).`,
    "",
    body.trim(),
    "",
  ].join("\n");
}
