// The first project's downloads: a starter without a scene, and the finished project. The build
// writes their ZIPs, and the connected project's (connected-project.ts), into build/downloads/, and
// check-projects.ts installs and builds them.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { zip, type ZipFile } from "./zip.ts";

/** The finished project. */
export const PROJECT_DIR = "examples/first-project";
/** The files that differ from the finished project at each step. */
export const STEPS_DIR = "examples/first-project-steps";
/** Folder of the ZIPs in the built site. */
export const DOWNLOADS_DIR = "downloads";
/** The character's image, in the project. */
export const IMAGE = "assets/character.png";

/** The files both downloads share, as they are in the finished project. */
const SHARED = ["README.md", "package.json", "package-lock.json", "tsconfig.json", ".gitignore", "index.html", IMAGE, "src/errors.ts"];

export interface ProjectDownload {
  /** Name of the ZIP, without `.zip`, and of its one top folder. */
  name: string;
  /** Path in the project, and the file of this repository it comes from. */
  files: Record<string, string>;
}

const shared = {
  // The licence of the code is this repository's.
  LICENSE: "LICENSE",
  ...Object.fromEntries(SHARED.map((file) => [file, `${PROJECT_DIR}/${file}`])),
};

export const STARTER: ProjectDownload = {
  name: "first-project-starter",
  files: { ...shared, "src/main.ts": `${STEPS_DIR}/starter/main.ts` },
};

export const FINISHED: ProjectDownload = {
  name: "first-project",
  files: {
    ...shared,
    "src/main.ts": `${PROJECT_DIR}/src/main.ts`,
    "src/scene.ts": `${PROJECT_DIR}/src/scene.ts`,
  },
};

/** The files of a download's ZIP, inside its top folder. */
export function downloadFiles(siteDir: string, { name, files }: ProjectDownload): ZipFile[] {
  return Object.entries(files).map(([file, source]) => ({
    name: `${name}/${file}`,
    content: readFileSync(path.join(siteDir, source)),
  }));
}

/** Path of a download's ZIP in the built site. */
export function downloadPath(outDir: string, { name }: ProjectDownload): string {
  return path.join(outDir, DOWNLOADS_DIR, `${name}.zip`);
}

/** Writes the downloads' ZIPs into the built site. */
export function writeDownloads(siteDir: string, outDir: string, downloads: readonly ProjectDownload[]): void {
  mkdirSync(path.join(outDir, DOWNLOADS_DIR), { recursive: true });
  for (const download of downloads) writeFileSync(downloadPath(outDir, download), zip(downloadFiles(siteDir, download)));
}
