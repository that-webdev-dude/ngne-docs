import assert from "node:assert/strict";
import { test } from "node:test";
import { importMarkdown, type ImportInput } from "./import-markdown.ts";

const source = {
  id: "sprite-editor",
  name: "NGNE Sprite Editor",
  version: "1.3.0",
  repository: "https://github.com/example/editor",
  tag: "v1.3.0",
  commit: "0123456789abcdef0123456789abcdef01234567",
};
const blob = `${source.repository}/blob/${source.commit}`;

function run(text: string, overrides: Partial<ImportInput> = {}) {
  return importMarkdown({
    text,
    sourcePath: "docs/GUIDE.md",
    source,
    imported: new Map([
      ["docs/GUIDE.md", "generated/guide.md"],
      ["docs/FORMAT.md", "generated/formats/file-formats.md"],
    ]),
    outputPath: "generated/guide.md",
    slug: "/guide",
    ...overrides,
  });
}

test("links to files that are not imported point to the pinned commit, anchor kept", () => {
  const { text } = run("# Guide\n\nSee [SPEC §8](SPEC.md#8-png-import) and [README](../README.md).\n");
  assert.match(text, new RegExp(`\\[SPEC §8\\]\\(${blob}/docs/SPEC\\.md#8-png-import\\)`));
  assert.match(text, new RegExp(`\\[README\\]\\(${blob}/README\\.md\\)`));
});

test("links to a directory use the tree view", () => {
  const { text } = run("[fixtures](../tests/fixtures/)\n");
  assert.ok(text.includes(`(${source.repository}/tree/${source.commit}/tests/fixtures/)`));
});

test("links to imported files become relative links to their pages, anchor kept", () => {
  const { text } = run("[atlas](FORMAT.md#2-sprite-atlas) and [here](#authoring-loop)\n");
  assert.ok(text.includes("[atlas](formats/file-formats.md#2-sprite-atlas)"));
  assert.ok(text.includes("[here](#authoring-loop)"));
});

test("relative images are kept next to the page and listed for copying", () => {
  const { text, assets } = run('![Timeline](images/timeline.png "The timeline")\n<img src="../art/logo.png" alt="Logo">\n');
  assert.ok(text.includes('![Timeline](./assets/docs/images/timeline.png "The timeline")'));
  assert.ok(text.includes('<img src="./assets/art/logo.png" alt="Logo">'));
  assert.deepEqual(assets, ["art/logo.png", "docs/images/timeline.png"]);
});

test("reference definitions are resolved like inline links", () => {
  const { text } = run("[spec][s]\n\n[s]: SPEC.md#scope\n");
  assert.ok(text.includes(`[s]: ${blob}/docs/SPEC.md#scope`));
});

test("code blocks and inline code are left alone", () => {
  const markdown = [
    "Use `[x](SPEC.md)` literally.",
    "```md",
    "[y](SPEC.md)",
    "```",
    "[`game.ts`](../tests/game.ts)",
  ].join("\n");
  const { text } = run(markdown);
  assert.ok(text.includes("Use `[x](SPEC.md)` literally."));
  assert.ok(text.includes("\n[y](SPEC.md)\n"));
  assert.ok(text.includes(`[\`game.ts\`](${blob}/tests/game.ts)`));
});

test("absolute URLs and plain anchors are unchanged", () => {
  const { text } = run("[npm](https://www.npmjs.com/) [mail](mailto:a@b.c) [top](#top)\n");
  assert.ok(text.includes("[npm](https://www.npmjs.com/) [mail](mailto:a@b.c) [top](#top)"));
});

test("the source note follows the title and names the version and pinned source", () => {
  const { text } = run("# User guide\n\nBody.\n");
  const lines = text.split("\n");
  const title = lines.indexOf("# User guide");
  assert.ok(title > 0);
  assert.ok(text.startsWith("---\nid: guide\nslug: /guide\ncustom_edit_url: null\n---\n"));
  const note = lines.slice(title + 1).find((line) => line.startsWith(">"));
  assert.ok(note);
  assert.ok(note.includes("NGNE Sprite Editor 1.3.0"));
  assert.ok(note.includes(`(${blob}/docs/GUIDE.md)`));
  assert.ok(note.includes("`v1.3.0`"));
});

test("links that leave the repository are refused", () => {
  assert.throws(() => run("[x](../../outside.md)\n"), /outside its repository/);
  assert.throws(() => run("[x](/root.md)\n"), /root-relative/);
});
