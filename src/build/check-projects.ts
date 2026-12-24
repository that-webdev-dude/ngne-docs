// Checks the first project the way a reader uses it: extracts both ZIPs of the built site into a
// temporary folder outside the repository, installs them with `npm ci`, and builds the starter,
// each step and the finished project. Run after the build: npm run check:projects
import { execFileSync, execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { downloadPath, FINISHED, IMAGE, PROJECT_DIR, STARTER, STEPS_DIR, type ProjectDownload } from "./first-project.ts";
import { gitBlobHash, loadPins } from "./pins.ts";

const siteDir = process.cwd();
const buildDir = path.join(siteDir, "build");

/** The search path without the folders of installed tools that `npm run` adds, such as this site's TypeScript. */
function withoutInstalledTools(searchPath: string | undefined): string | undefined {
  return searchPath
    ?.split(path.delimiter)
    .filter((dir) => !dir.includes("node_modules"))
    .join(path.delimiter);
}

/** The environment of a new terminal: without the settings `npm run` passes to its scripts. */
const env = Object.fromEntries(
  Object.entries(process.env)
    .filter(([name]) => !name.startsWith("npm_"))
    .map(([name, value]) => [name, name.toUpperCase() === "PATH" ? withoutInstalledTools(value) : value]),
);

/** Extracts a ZIP with the system's own tool: the tar of Windows reads ZIPs, elsewhere it is unzip. */
function extract(file: string, into: string): void {
  if (process.platform === "win32") {
    execFileSync(path.join(process.env.SystemRoot ?? String.raw`C:\Windows`, "System32", "tar.exe"), ["-xf", file, "-C", into]);
  } else {
    execFileSync("unzip", ["-q", file, "-d", into]);
  }
}

/** Runs an npm command in a project; its output is shown only when it fails. */
function npm(command: string, cwd: string): void {
  try {
    execSync(`npm ${command}`, { cwd, env, encoding: "utf8", stdio: "pipe" });
  } catch (error) {
    const { stdout, stderr } = error as { stdout?: string; stderr?: string };
    throw new Error(`npm ${command} failed\n${stdout ?? ""}${stderr ?? ""}`, { cause: error });
  }
}

/** True when a built project holds the pinned image, as a file or inlined in another one. */
function holdsImage(distDir: string, blob: string): boolean {
  return readdirSync(distDir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => readFileSync(path.join(entry.parentPath, entry.name)))
    .some((content) => {
      const inlined = [...content.toString("latin1").matchAll(/data:image\/png;base64,([\w+/=]+)/g)];
      return [content, ...inlined.map(([, data]) => Buffer.from(data, "base64"))].some((image) => gitBlobHash(image) === blob);
    });
}

const pin = loadPins(siteDir).images.find(({ dir, image }) => `${dir}/${image}` === `${PROJECT_DIR}/${IMAGE}`);
if (!pin) throw new Error(`${PROJECT_DIR}/${IMAGE} is not pinned`);
const imageBlob = pin.files[pin.image];

/** Builds a project. Vite builds without an error when an image is missing, so look for it. */
function build(name: string, dir: string, drawsImage: boolean): void {
  npm("run build", dir);
  if (drawsImage && !holdsImage(path.join(dir, "dist"), imageBlob)) {
    throw new Error(`${name}: the build does not hold the pinned ${IMAGE}`);
  }
  console.log(`projects: ${name} builds${drawsImage ? ", with the character's image" : ""}`);
}

const started = performance.now();
const work = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-projects-"));

/** Extracts a download of the built site and installs it. */
function install(download: ProjectDownload): string {
  const file = downloadPath(buildDir, download);
  if (!existsSync(file)) throw new Error(`No ${file}: run npm run build first.`);
  extract(file, work);
  const dir = path.join(work, download.name);
  npm("ci", dir);
  return dir;
}

try {
  // The starter, then the files each step replaces in it.
  const project = install(STARTER);
  build("starter", project, false);
  copyFileSync(path.join(siteDir, PROJECT_DIR, "src/main.ts"), path.join(project, "src/main.ts"));
  for (const { step, drawsImage } of [
    { step: "rectangle", drawsImage: false },
    { step: "image", drawsImage: true },
  ]) {
    copyFileSync(path.join(siteDir, STEPS_DIR, step, "scene.ts"), path.join(project, "src/scene.ts"));
    build(`${step} step`, project, drawsImage);
  }

  build("finished project", install(FINISHED), true);
  console.log(`projects: 4 builds passed in ${Math.round((performance.now() - started) / 1000)} s`);
} catch (error) {
  console.error(`projects: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
