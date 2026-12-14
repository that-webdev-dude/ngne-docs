// Reads the pin manifest (src/data/pins.json) and the public suite description
// (static/suite.json). Every build input is taken from these two files.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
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

export interface Pins {
  engine: EnginePin;
  editors: EditorPin[];
  imports: ImportPin[];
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
