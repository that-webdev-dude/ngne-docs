// Checks the projects the way a reader uses them: extracts the ZIPs of the built site into a
// temporary folder outside the repository, installs them with `npm ci`, and builds the first
// project's starter, each of its steps, the finished project and the connected project. Run after
// the build: npm run check:projects
import { execFileSync, execSync } from "node:child_process";
import { copyFileSync, existsSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { connectedProject, loadedFiles, missingFromBuild } from "./connected-project.ts";
import { downloadPath, FINISHED, IMAGE, PROJECT_DIR, STARTER, STEPS_DIR, type ProjectDownload } from "./first-project.ts";
import { loadPins } from "./pins.ts";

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

const pins = loadPins(siteDir);
const pin = pins.images.find(({ dir, image }) => `${dir}/${image}` === `${PROJECT_DIR}/${IMAGE}`);
if (!pin) throw new Error(`${PROJECT_DIR}/${IMAGE} is not pinned`);
/** The character's image, with its pinned hash. */
const character = { [IMAGE]: pin.files[pin.image] };

/** Builds a project. Vite builds without an error when a file it loads is missing, so look for each one. */
function build(name: string, dir: string, loaded: Record<string, string> = {}): void {
  npm("run build", dir);
  const missing = missingFromBuild(path.join(dir, "dist"), loaded);
  if (missing.length > 0) throw new Error(`${name}: the build does not hold the pinned ${missing.join(", ")}`);
  const held = Object.keys(loaded).join(", ");
  console.log(`projects: ${name} builds${held && ", with "}${held}`);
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
  build("starter", project);
  copyFileSync(path.join(siteDir, PROJECT_DIR, "src/main.ts"), path.join(project, "src/main.ts"));
  for (const { step, loaded } of [
    { step: "rectangle", loaded: {} },
    { step: "image", loaded: character },
  ]) {
    copyFileSync(path.join(siteDir, STEPS_DIR, step, "scene.ts"), path.join(project, "src/scene.ts"));
    build(`${step} step`, project, loaded);
  }

  build("finished project", install(FINISHED), character);

  const connectedStarted = performance.now();
  build("connected project", install(connectedProject(pins)), loadedFiles(pins));
  console.log(`projects: the connected project took ${Math.round((performance.now() - connectedStarted) / 1000)} s`);
  console.log(`projects: 5 builds passed in ${Math.round((performance.now() - started) / 1000)} s`);
} catch (error) {
  console.error(`projects: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
} finally {
  rmSync(work, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
