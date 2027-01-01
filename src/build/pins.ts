// Reads the pin manifest (src/data/pins.json) and the public suite description
// (static/suite.json). Every build input is taken from these two files.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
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
  /** The `@ngne/core` versions the editor's guide says its export supports, and the guide section that says so. */
  supports: { engine: string[]; section: string };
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
  /** The `@ngne/core` version it is compiled against, and drawn with where an example uses it. */
  engine: string;
  /** Folder of the export, relative to the site. */
  dir: string;
  /** Every file in the folder, with its Git blob hash. */
  files: Record<string, string>;
}

/**
 * A grid tileset drawn in an editor: its project file and the plain PNG exported from it. Not an
 * editor bundle, so it has no atlas, data format or engine version.
 */
export interface TilesetPin {
  id: string;
  /** The `editors` entry of the editor that wrote it. */
  editor: string;
  /** The editor release that wrote it. */
  release: string;
  /** The PNG to import, one of `files`. */
  image: string;
  /** Its grid, in pixels without margin or spacing, and how many tiles that gives. */
  grid: { tileWidth: number; tileHeight: number; tiles: number };
  /** Folder of the tileset, relative to the site. */
  dir: string;
  /** Every file in the folder, with its Git blob hash. */
  files: Record<string, string>;
}

/** A plain PNG exported from an editor, used by an example. Not an editor bundle, so it has no data format. */
export interface ImagePin {
  id: string;
  /** The `editors` entry of the editor that wrote it. */
  editor: string;
  /** The editor release that wrote it. */
  release: string;
  /** The PNG, one of `files`. */
  image: string;
  /** Its size in pixels. */
  size: { width: number; height: number };
  /** Folder of the image, relative to the site. */
  dir: string;
  /** Every file in the folder, with its Git blob hash. */
  files: Record<string, string>;
}

/** What one editor contributes to a combination: the release that wrote the export, and its data format. */
export interface CombinedExport {
  /** The `editors` entry of the editor. */
  editor: string;
  release: string;
  format: { name: string; version: number };
}

/** A run of this site's own example in a browser, with the exact versions it drew. */
export interface RunPin {
  id: string;
  /** Route of the example that was run. */
  page: string;
  /** Day of the run, as YYYY-MM-DD. */
  date: string;
  browser: string;
  system: string;
  graphics: string;
  /** The `@ngne/core` version it ran on. */
  engine: string;
  /** The exports it drew. */
  exports: CombinedExport[];
}

/** A row of the Compatibility page: exports of one or more editors on one engine version. */
export interface CombinationPin {
  engine: string;
  exports: CombinedExport[];
  /** `known incompatible` is only for a failure that was reproduced. */
  status: "verified" | "unverified" | "known incompatible";
  /** The `runs` entry that verified it. */
  run?: string;
  /** What failed, for a known incompatible combination. */
  failure?: string;
}

export interface Pins {
  engine: EnginePin;
  editors: EditorPin[];
  imports: ImportPin[];
  exports: ExportPin[];
  tilesets: TilesetPin[];
  images: ImagePin[];
  runs: RunPin[];
  combinations: CombinationPin[];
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
  const name = new URL(repository).pathname.split("/").filter(Boolean).at(-1);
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

/** Lists how a pin's editor and release differ from the pinned editors. */
function releaseProblems(pins: Pins, pin: ExportPin | TilesetPin | ImagePin): string[] {
  const editor = pins.editors.find((entry) => entry.id === pin.editor);
  if (!editor) return [`${pin.id}: no editor "${pin.editor}" in ${PINS_PATH}`];
  return editor.release === pin.release ? [] : [`${pin.id}: release ${pin.release}, editor pin ${editor.release}`];
}

/** Lists how an export's format and engine version differ from the pinned ones. */
function formatProblems(pins: Pins, pin: ExportPin): string[] {
  const problems: string[] = [];
  const editor = pins.editors.find((entry) => entry.id === pin.editor);
  if (editor) {
    const pinned = editor.formats.some(({ name, version }) => name === pin.format.name && version === pin.format.version);
    if (!pinned) problems.push(`${pin.id}: format ${pin.format.name} ${pin.format.version} is not pinned for ${editor.id}`);
  }
  if (pin.engine !== pins.engine.version) problems.push(`${pin.id}: engine ${pin.engine}, engine pin ${pins.engine.version}`);
  return problems;
}

/** Reads a pin's folder: the content of each pinned file, and every file added, missing or changed. */
function readPinnedFolder(siteDir: string, pin: Pick<ExportPin, "dir" | "files">): { contents: Map<string, Buffer>; problems: string[] } {
  const dir = path.join(siteDir, pin.dir);
  const present = existsSync(dir) ? readdirSync(dir) : [];
  const contents = new Map<string, Buffer>();
  const problems = present.filter((name) => !(name in pin.files)).map((name) => `${pin.dir}/${name}: not in the pin`);
  for (const [file, blob] of Object.entries(pin.files)) {
    if (!present.includes(file)) {
      problems.push(`${pin.dir}/${file}: missing`);
      continue;
    }
    const content = readFileSync(path.join(dir, file));
    contents.set(file, content);
    if (gitBlobHash(content) !== blob) problems.push(`${pin.dir}/${file}: changed since export`);
  }
  return { contents, problems };
}

/**
 * Lists every way a sample export differs from its pin: an editor release, format or engine
 * version other than the pinned ones, a file added, missing or changed, or a JSON file of the
 * export's format at another version. Empty when the export is exactly as pinned.
 */
export function exportProblems(siteDir: string, pins: Pins, pin: ExportPin): string[] {
  const folder = readPinnedFolder(siteDir, pin);
  const problems = [...releaseProblems(pins, pin), ...formatProblems(pins, pin), ...folder.problems];
  const editor = pins.editors.find((entry) => entry.id === pin.editor);
  let formatFiles = 0;
  for (const [file, content] of folder.contents) {
    if (!file.endsWith(".json")) continue;
    const data = JSON.parse(content.toString("utf8")) as { format?: unknown; version?: unknown; generator?: unknown };
    if (editor && data.generator !== undefined) {
      const generator = `${repositoryName(editor.repository)} ${pin.release}`;
      const writer = typeof data.generator === "string" ? data.generator : JSON.stringify(data.generator);
      if (writer !== generator) problems.push(`${pin.dir}/${file}: written by ${writer}, not ${generator}`);
    }
    if (data.format !== pin.format.name) continue;
    formatFiles++;
    if (data.version !== pin.format.version) problems.push(`${pin.dir}/${file}: ${pin.format.name} version ${String(data.version)}`);
  }
  if (formatFiles === 0) problems.push(`${pin.id}: no ${pin.format.name} file in ${pin.dir}`);
  return problems;
}

/** Reads a PNG's size: it starts with its 8-byte signature and the IHDR chunk, whose data opens with the size. */
function pngSize(image: Buffer): { width: number; height: number } {
  return { width: image.readUInt32BE(16), height: image.readUInt32BE(20) };
}

/**
 * Lists every way a sample tileset differs from its pin: another editor release, a file added,
 * missing or changed, or a PNG that is not a whole grid of the pinned tiles. Empty when the
 * tileset is exactly as pinned.
 */
export function tilesetProblems(siteDir: string, pins: Pins, pin: TilesetPin): string[] {
  const { contents, problems } = readPinnedFolder(siteDir, pin);
  problems.unshift(...releaseProblems(pins, pin));
  if (!(pin.image in pin.files)) problems.push(`${pin.id}: no PNG "${pin.image}" in the pin`);
  const image = contents.get(pin.image);
  if (!image) return problems;
  const { width, height } = pngSize(image);
  const { tileWidth, tileHeight, tiles } = pin.grid;
  const whole = width % tileWidth === 0 && height % tileHeight === 0;
  if (!whole || (width / tileWidth) * (height / tileHeight) !== tiles) {
    problems.push(`${pin.dir}/${pin.image}: ${width}×${height} is not a grid of ${tiles} tiles of ${tileWidth}×${tileHeight}`);
  }
  return problems;
}

/**
 * Lists every way an example's image differs from its pin: another editor release, a file added,
 * missing or changed, or another size. Empty when the image is exactly as exported.
 */
export function imageProblems(siteDir: string, pins: Pins, pin: ImagePin): string[] {
  const { contents, problems } = readPinnedFolder(siteDir, pin);
  problems.unshift(...releaseProblems(pins, pin));
  if (!(pin.image in pin.files)) problems.push(`${pin.id}: no PNG "${pin.image}" in the pin`);
  const image = contents.get(pin.image);
  if (!image) return problems;
  const { width, height } = pngSize(image);
  if (width !== pin.size.width || height !== pin.size.height) {
    problems.push(`${pin.dir}/${pin.image}: ${width}×${height}, not ${pin.size.width}×${pin.size.height}`);
  }
  return problems;
}
