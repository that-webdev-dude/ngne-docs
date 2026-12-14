// Reads the pin manifest (src/data/pins.json) and the public suite description
// (static/suite.json). Every build input is taken from these two files.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";

export interface EnginePin {
  id: string;
  package: string;
  version: string;
  repository: string;
  tag: string;
  commit: string;
}

export interface EditorPin {
  id: string;
  release: string;
  repository: string;
  tag: string;
  commit: string;
  formats: { name: string; version: number }[];
}

export interface ImportPin {
  id: string;
  product: string;
  /** `package`: read from the installed npm package. `snapshot`: read from src/sources. */
  from: "package" | "snapshot";
  path: string;
  /** Git blob hash of the snapshot, checked on every build. */
  blob?: string;
  slug: string;
}

/** A sample export committed exactly as an editor wrote it, with its editable project file. */
export interface ExportPin {
  id: string;
  /** The `editors` entry of the editor that wrote it. */
  editor: string;
  /** The editor release that wrote it. */
  release: string;
  /** The data format of the export, as its JSON files name it. */
  format: { name: string; version: number };
  /** The `@ngne/core` version the example compiles and draws it against. */
  engine: string;
  /** Folder of the export, relative to the site. */
  dir: string;
  /** Every file in the folder, with its Git blob hash. */
  files: Record<string, string>;
}

export interface Pins {
  engine: EnginePin;
  editors: EditorPin[];
  imports: ImportPin[];
  exports: ExportPin[];
  api: { product: string; entry: string; inventory: string; symbols: string[] };
}

export interface SuiteProduct {
  id: string;
  name: string;
  description: string;
  app: string | null;
  source: string;
  package: string | null;
  route: string | null;
}

export interface Suite {
  products: SuiteProduct[];
}

/** A product as the build sees it: where its source lives and at which revision. */
export interface ProductSource {
  id: string;
  name: string;
  version: string;
  repository: string;
  tag: string;
  commit: string;
}

export const PINS_PATH = "src/data/pins.json";
export const SUITE_PATH = "static/suite.json";

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

export function loadPins(siteDir: string): Pins {
  return readJson<Pins>(path.join(siteDir, PINS_PATH));
}

export function loadSuite(siteDir: string): Suite {
  return readJson<Suite>(path.join(siteDir, SUITE_PATH));
}

export function productSource(pins: Pins, suite: Suite, id: string): ProductSource {
  const product = suite.products.find((entry) => entry.id === id);
  if (!product) throw new Error(`${SUITE_PATH} has no product "${id}"`);
  if (id === pins.engine.id) {
    const { version, repository, tag, commit } = pins.engine;
    return { id, name: product.name, version, repository, tag, commit };
  }
  const editor = pins.editors.find((entry) => entry.id === id);
  if (!editor) throw new Error(`${PINS_PATH} has no pin for product "${id}"`);
  const { release, repository, tag, commit } = editor;
  return { id, name: product.name, version: release, repository, tag, commit };
}

/** Folder of a product's snapshots: src/sources/<repository name>. */
export function snapshotDir(siteDir: string, source: ProductSource): string {
  return path.join(siteDir, "src", "sources", repositoryName(source.repository));
}

export function repositoryName(repository: string): string {
  const name = new URL(repository).pathname.split("/").filter(Boolean).pop();
  if (!name) throw new Error(`Cannot read a repository name from ${repository}`);
  return name;
}

/** The hash Git gives a file's content (`git hash-object`). */
export function gitBlobHash(content: Buffer): string {
  return createHash("sha1")
    .update(`blob ${content.length}\0`)
    .update(content)
    .digest("hex");
}

/** Fails unless the installed engine package is the pinned version. */
export function checkInstalledEngine(siteDir: string, pins: Pins): string {
  const packageDir = path.join(siteDir, "node_modules", ...pins.engine.package.split("/"));
  const installed = readJson<{ version: string }>(path.join(packageDir, "package.json"));
  if (installed.version !== pins.engine.version) {
    throw new Error(
      `${pins.engine.package} ${installed.version} is installed, but ${PINS_PATH} pins ${pins.engine.version}`,
    );
  }
  return packageDir;
}

/**
 * Lists every way a sample export differs from its pin: an editor release, format or engine
 * version other than the pinned ones, a file added, missing or changed, or a JSON file of the
 * export's format at another version. Empty when the export is exactly as pinned.
 */
export function exportProblems(siteDir: string, pins: Pins, pin: ExportPin): string[] {
  const problems: string[] = [];
  const editor = pins.editors.find((entry) => entry.id === pin.editor);
  if (!editor) problems.push(`${pin.id}: no editor "${pin.editor}" in ${PINS_PATH}`);
  else {
    if (editor.release !== pin.release) problems.push(`${pin.id}: release ${pin.release}, editor pin ${editor.release}`);
    const pinned = editor.formats.some(({ name, version }) => name === pin.format.name && version === pin.format.version);
    if (!pinned) problems.push(`${pin.id}: format ${pin.format.name} ${pin.format.version} is not pinned for ${editor.id}`);
  }
  if (pin.engine !== pins.engine.version) problems.push(`${pin.id}: engine ${pin.engine}, engine pin ${pins.engine.version}`);

  const dir = path.join(siteDir, pin.dir);
  const present = readdirSync(dir).sort();
  const expected = Object.keys(pin.files).sort();
  for (const file of present.filter((name) => !expected.includes(name))) problems.push(`${pin.dir}/${file}: not in the pin`);
  let formatFiles = 0;
  for (const file of expected) {
    if (!present.includes(file)) {
      problems.push(`${pin.dir}/${file}: missing`);
      continue;
    }
    const content = readFileSync(path.join(dir, file));
    if (gitBlobHash(content) !== pin.files[file]) problems.push(`${pin.dir}/${file}: changed since export`);
    if (!file.endsWith(".json")) continue;
    const data = JSON.parse(content.toString("utf8")) as { format?: unknown; version?: unknown; generator?: unknown };
    if (editor && data.generator !== undefined) {
      const generator = `${repositoryName(editor.repository)} ${pin.release}`;
      if (data.generator !== generator) problems.push(`${pin.dir}/${file}: written by ${String(data.generator)}, not ${generator}`);
    }
    if (data.format !== pin.format.name) continue;
    formatFiles++;
    if (data.version !== pin.format.version) problems.push(`${pin.dir}/${file}: ${pin.format.name} version ${String(data.version)}`);
  }
  if (formatFiles === 0) problems.push(`${pin.id}: no ${pin.format.name} file in ${pin.dir}`);
  return problems;
}
