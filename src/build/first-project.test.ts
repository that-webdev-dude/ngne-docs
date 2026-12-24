import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { afterEach, test } from "node:test";
import { showError } from "../../examples/first-project/src/errors.ts";
import { downloadFiles, FINISHED, IMAGE, PROJECT_DIR, STARTER, STEPS_DIR, type ProjectDownload } from "./first-project.ts";
import { loadPins } from "./pins.ts";

const siteDir = process.cwd();

/** A download's files by their path in the project, as text. */
function contents(download: ProjectDownload): Map<string, string> {
  return new Map(
    downloadFiles(siteDir, download).map(({ name, content }) => [name.slice(download.name.length + 1), content.toString("utf8")]),
  );
}

test("the finished project's ZIP holds every file of its folder, and the licence", () => {
  const skipped = /^(node_modules|dist)\//;
  const present = readdirSync(path.join(siteDir, PROJECT_DIR), { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(path.join(siteDir, PROJECT_DIR), path.join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .filter((file) => !skipped.test(file));
  assert.deepEqual([...contents(FINISHED).keys()].sort(), [...present, "LICENSE"].sort());
});

test("the starter is the finished project without src/scene.ts, with its own src/main.ts and no engine code", () => {
  const [starter, finished] = [contents(STARTER), contents(FINISHED)];
  const different = [...finished].filter(([file, content]) => starter.get(file) !== content).map(([file]) => file);
  assert.deepEqual(different.sort(), ["src/main.ts", "src/scene.ts"]);
  assert.equal(starter.has("src/scene.ts"), false);
  assert.equal(starter.size, finished.size - 1);
  for (const [file, content] of starter) {
    if (file.startsWith("src/")) assert.doesNotMatch(content, /@ngne\/core/, file);
  }
});

test("both ZIPs state the terms of the code and of the image", () => {
  for (const download of [STARTER, FINISHED]) {
    const files = contents(download);
    assert.match(files.get("LICENSE")!, /^MIT License\r?\n/);
    assert.match(files.get("README.md")!, /Code: MIT License/);
    assert.match(files.get("README.md")!, /`assets\/character\.png`: [^-]*CC0 1\.0/);
    for (const [file, content] of files) {
      if (file.startsWith("src/")) assert.match(content, /^\/\/ SPDX-License-Identifier: MIT\n/, file);
    }
  }
});

test("the project pins exact versions, with the site's engine and TypeScript", () => {
  const read = (file: string) =>
    JSON.parse(readFileSync(path.join(siteDir, file), "utf8")) as Record<"dependencies" | "devDependencies", Record<string, string>>;
  const [project, site] = [read(`${PROJECT_DIR}/package.json`), read("package.json")];
  assert.equal(project.dependencies["@ngne/core"], loadPins(siteDir).engine.version);
  assert.equal(project.devDependencies.typescript, site.devDependencies.typescript);
  for (const version of Object.values({ ...project.dependencies, ...project.devDependencies })) assert.match(version, /^\d+\.\d+\.\d+$/);
});

const tutorial = readFileSync(path.join(siteDir, "docs/get-started/first-project.mdx"), "utf8");

test("the tutorial's code comes from the first project and its steps, and shows in full every file the starter needs to run", () => {
  const imports = new Map([...tutorial.matchAll(/^import (\w+) from "@site\/([^"]+)\?raw";$/gm)].map(([, name, file]) => [name, file]));
  for (const file of imports.values()) {
    assert.ok(file.startsWith(`${PROJECT_DIR}/`) || file.startsWith(`${STEPS_DIR}/`), file);
  }
  // Every fenced block is a shell command: the code is in the excerpts.
  for (const [, language] of tutorial.matchAll(/^ *```(\S*)\r?\n[^]*?^ *```$/gm)) assert.equal(language, "sh");

  const [, byHand] = /<summary>\*\*Set up by hand\*\*([^]*?)<\/details>/.exec(tutorial)!;
  const shown = Object.fromEntries(
    [...byHand.matchAll(/<CodeExcerpt source=\{(\w+)\} file="([^"]+)" \/>/g)].map(([, name, file]) => [file, imports.get(name)]),
  );
  // The page offers the image as a download and says that it leaves out the lockfile.
  const { LICENSE, "README.md": readme, "package-lock.json": lockfile, [IMAGE]: image, ...needed } = STARTER.files;
  assert.deepEqual(shown, needed);
  assert.ok(byHand.includes(`](@site/${image})`));
  assert.match(byHand, /leaves out the starter's `package-lock\.json`/);
});

const originalDocument = globalThis.document;
afterEach(() => {
  globalThis.document = originalDocument;
});

test("the project's page shows nested causes and WebGPU errors once, and not the engine's notices", () => {
  const alert = {
    textContent: "",
    append(text: string) {
      this.textContent += text;
    },
  };
  globalThis.document = { querySelector: () => alert } as unknown as Document;

  showError({ type: "overload", droppedTicks: 3 });
  assert.equal(alert.textContent, "");

  const decoding = new Error("The source image could not be decoded.");
  const failure = new Error("Scene preparation failed", { cause: new AggregateError([decoding], "Assets failed") });
  showError(failure);
  showError(failure);
  const shown = "Scene preparation failed\nAssets failed\nThe source image could not be decoded.";
  assert.equal(alert.textContent, shown);

  // A GPUError: an object with a message that is not an `Error`.
  showError({ message: "Device error" });
  assert.equal(alert.textContent, `${shown}\nDevice error`);
});
