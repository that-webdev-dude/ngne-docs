// The connected project's download: the files of its own, those it shares with the first project,
// and the sample art's two exports, each taken from its one place in this repository.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { PROJECT_DIR, type ProjectDownload } from "./first-project.ts";
import { gitBlobHash, type Pins } from "./pins.ts";

/** The folder of the project's own files. */
export const CONNECTED_DIR = "examples/connected-project";
/** The files of its own. */
const OWN = ["README.md", "index.html", "src/main.ts", "src/scene.ts", "src/movement.ts"];
/** The first project's files that it uses as they are. */
const SHARED = ["package.json", "package-lock.json", "tsconfig.json", ".gitignore", "src/errors.ts"];
/** Each export, by its pin's ID, and its folder in the project. */
const EXPORTS = { hero: "src/hero", shrine: "src/map" };
/** The exported files that the game loads while it runs, by their path in the project. */
const LOADED = ["src/hero/hero.png", "src/map/tileset.png", "src/map/shrine.tilemap.json", "src/map/tileset.atlas.json"];

/** Path in the project of every file of the two exports, with its source here and its pinned hash. */
function exportedFiles(pins: Pins): { file: string; source: string; blob: string }[] {
  return Object.entries(EXPORTS).flatMap(([id, folder]) => {
    const pin = pins.exports.find((entry) => entry.id === id);
    if (!pin) throw new Error(`The export "${id}" is not pinned`);
    return Object.entries(pin.files).map(([name, blob]) => ({ file: `${folder}/${name}`, source: `${pin.dir}/${name}`, blob }));
  });
}

export function connectedProject(pins: Pins): ProjectDownload {
  return {
    name: "connected-project",
    files: {
      LICENSE: "LICENSE",
      ...Object.fromEntries(SHARED.map((file) => [file, `${PROJECT_DIR}/${file}`])),
      ...Object.fromEntries(OWN.map((file) => [file, `${CONNECTED_DIR}/${file}`])),
      ...Object.fromEntries(exportedFiles(pins).map(({ file, source }) => [file, source])),
    },
  };
}

/** The pinned hash of each file that the game loads. A build without one of them passes, so look for them. */
export function loadedFiles(pins: Pins): Record<string, string> {
  const blobs = new Map(exportedFiles(pins).map(({ file, blob }) => [file, blob]));
  return Object.fromEntries(
    LOADED.map((file) => {
      const blob = blobs.get(file);
      if (!blob) throw new Error(`${file} is not in the pinned exports`);
      return [file, blob];
    }),
  );
}

/**
 * The files, given with their Git blob hashes, whose exact bytes a built project does not hold.
 * Vite keeps a file as it is, or puts a small one in the JavaScript as a base64 data URL.
 */
export function missingFromBuild(distDir: string, files: Record<string, string>): string[] {
  const held = new Set<string>();
  const entries = existsSync(distDir) ? readdirSync(distDir, { recursive: true, withFileTypes: true }) : [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    const content = readFileSync(path.join(entry.parentPath, entry.name));
    held.add(gitBlobHash(content));
    for (const [, data] of content.toString("latin1").matchAll(/data:[\w.+-]+\/[\w.+-]+;base64,([\w+/=]+)/g)) {
      held.add(gitBlobHash(Buffer.from(data, "base64")));
    }
  }
  return Object.keys(files).filter((file) => !held.has(files[file]));
}
