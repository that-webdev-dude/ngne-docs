# NGNE Docs

The documentation site for the NGNE suite: the `@ngne/core` engine, NGNE Sprite Editor and NGNE
Tilemap Editor.

> **Experimental.** NGNE Docs is at an early stage, like the products it documents. The site is
> not published yet, and its structure and content may change.

## Products

| Product | What it is | Repository |
| --- | --- | --- |
| `@ngne/core` | TypeScript engine for retro 2D games, with WebGPU rendering ([npm](https://www.npmjs.com/package/@ngne/core)) | [that-webdev-dude/ngne](https://github.com/that-webdev-dude/ngne) |
| NGNE Sprite Editor | Browser editor for pixel-art sprites and frame animation | [that-webdev-dude/ngne-sprite-editor](https://github.com/that-webdev-dude/ngne-sprite-editor) |
| NGNE Tilemap Editor | Browser editor for orthogonal tile maps | [that-webdev-dude/ngne-tilemap-editor](https://github.com/that-webdev-dude/ngne-tilemap-editor) |

Each product's own documentation stays authoritative. The site imports or links it at pinned
releases.

## Build and preview locally

Requires Node.js 24 or later.

```sh
npm ci
npm run build
node src/build/serve-build.ts
```

The site is built with [Docusaurus](https://docusaurus.io/) for the GitHub Pages path
`/ngne-docs/`. The last command serves `build/` the way GitHub Pages does, at
<http://127.0.0.1:3100/ngne-docs/>. While writing, `npm start` runs a development server
with live reload.

Checks:

| Command | What it checks |
| --- | --- |
| `npm run check` | Type check, unit tests, build, then the link and search check and the project check below. CI runs it on every push and pull request. |
| `npm run typecheck` | Site, build scripts and examples, then the build scripts again with only the syntax Node can strip (`src/build/tsconfig.json`). |
| `npm test` | Unit tests (`src/**/*.test.ts`): the build scripts, the pinned files, the combinations on the Compatibility page, the messages of the engine and of the sample exports quoted on the Help page, the files the first project tutorial shows, the first project's scene and the connected project's movement, run without a browser, and the files of the connected project's ZIP. |
| `npm run check:links` | Serves `build/` under `/ngne-docs/` and checks every page, link, anchor, image and download, then the search index. Add `-- --external` to fetch links to other sites too. |
| `npm run check:projects` | After a build: extracts the first project's two ZIPs and the connected project's in a temporary folder outside the repository, installs each with `npm ci`, and builds the starter, both middle steps, the finished project and the connected project. Fails if a build does not hold the exact bytes of an image, map or atlas that its game loads. Needs the npm registry, and `unzip` on Linux and macOS. |
| `npm run test:browser` | After a build: the example scenes (including one drawn frame of the connected project, and the characters moved with the arrow keys), their WebGPU fallbacks, search, the navigation sections and footer, the layout samples, the files the tilemap and first project tutorials and the Controllable sprite and Connected project pages offer to download, and the Mermaid diagrams of the engine architecture page (drawn in both themes, at 375 px, and as a note with their source without JavaScript), in installed Google Chrome. It also scans the home page, the Contributing and Help pages, each layout sample, every page of the Get started and Editors sections, the Compatibility page, every example page (with the fallback, and with the scene's controls where WebGPU is available) and the engine architecture page with its diagrams drawn, in the dark and light themes with [axe-core](https://github.com/dequelabs/axe-core) against the WCAG 2.0, 2.1 and 2.2 level A and AA rules, and fails on any violation; no rule is excluded. The scan does not replace a manual keyboard, focus, zoom and narrow-screen pass. Ends with each project's Chrome version, mode and WebGPU adapter, and every check that did not run. CI runs it after `npm run check`. |

What CI covers: on every push and pull request, CI runs `npm run check`, then
`npm run test:browser` against the same build in the runner's Google Chrome, with a virtual
display for the headed checks. The search and fallback checks must pass there. GitHub-hosted
runners have no GPU, so the scene checks either run on a software WebGPU adapter, which shows
automated correctness only, or are listed as not run, with the reason. The job summary names the
Chrome version, mode and adapter. Running the scene on a hardware GPU, and judging how it looks
on a device, stay local, manual checks.

### Inputs

Every build input is recorded in two files:

- [`src/data/pins.json`](src/data/pins.json): the `@ngne/core` version with its tag and commit,
  each editor's release with its tag, commit, file-format versions and supported engine versions,
  the imported pages, the combinations on the Compatibility page with the runs behind them, and the
  API entries to generate.
- [`static/suite.json`](static/suite.json): each product's public name, description, app and
  source URLs, and its route on this site. It is published with the site.

The build reads the engine's pages and declarations from the installed `@ngne/core` package,
and fails if that package is not the pinned version. Each editor's guide and file formats are
read from snapshots in `src/sources/`, checked against the Git blob hash in the manifest. To move
an editor to another release, change its entry in `pins.json`, then refresh the snapshots and
their hashes:

```sh
npm run sync:sources
```

[`docs/PROVENANCE.md`](docs/PROVENANCE.md) records where the files copied from the editors come
from, with what each editor's own provenance record says about them. Update it with the pin:
`npm test` fails if a snapshot has no row or an editor's commit differs.

Generated pages are written to `docs/<product>/generated/` on every build and are not
committed.

### Compatibility

The [Compatibility](docs/engine/compatibility.mdx) page shows three fields of `pins.json`:

- `supports`, in each editor's entry: the `@ngne/core` versions the editor's guide says its export supports,
  and the anchor of the guide section that says so. `npm test` fails if they differ from the pinned guide. [Is
  NGNE right for me?](docs/get-started/is-ngne-right-for-me.mdx) shows them too;
- `runs`: each run of an example in a browser, with its date, browser, system, graphics, engine version and
  exports;
- `combinations`: the rows of the page. Each has an engine version, one or more exports with their editor
  release and format version, and a status: `verified`, `unverified` or `known incompatible`.

A `verified` row names the `run` that drew it. `npm test` fails if the row or its run has a version other than
the pinned ones. After moving a pin, run the [Connected project](docs/examples/connected-project.mdx) page in a
browser, record that run, then update the rows. A `known incompatible` row needs a `failure`: what went wrong
when it was reproduced. `npm test` also fails if a supported engine version has no row for each editor's export
and for both together.

### Sample art

[`examples/sample-art/`](examples/sample-art/) holds the site's own sample art, drawn by hand in
the suite's editors, with its editable project files. The terms are
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), stated with the details in
[its README](examples/sample-art/README.md):

- `hero/`: the NGNE Sprite Editor bundle of the character `hero`, with `hero.ngsprite`;
- `tileset/`: the grid tileset as a plain PNG to download, with `tileset.ngsprite`. Its tiles are
  16×16 pixels;
- `map/`: the NGNE Tilemap Editor export folder of the map `shrine`, with `shrine.ngtilemap`.

**Never edit these files by hand**: change the project in its editor, export it again and record
the new hashes. `pins.json` pins the character and the map under `exports`: the editor release,
the format version and the engine version of each, with the Git blob hash of every file in its
folder. The tileset is not an editor bundle, so it has its own entry under `tilesets`, with the
editor release, the tile size and the hash of both files. `npm test` fails if a file in
`examples/sample-art/` is changed, added or missing, or if the tileset PNG is not a whole grid of
that tile size. The type check compiles the generated modules against the pinned `@ngne/core`. The
[Your first sprite](docs/sprite-editor/first-sprite.mdx) tutorial uses the character, and [Your
first tilemap](docs/tilemap-editor/first-tilemap.mdx) the tileset and the map. The [connected
project](#connected-project) uses both exports.

### First project

[`examples/first-project/`](examples/first-project/) is a complete small game with its own
`package.json` and lockfile: a character that the arrow keys move. Its
[`src/scene.ts`](examples/first-project/src/scene.ts) also runs on the
[Controllable sprite](docs/examples/controllable-sprite.mdx) page. The
[Your first project](docs/get-started/first-project.mdx) tutorial builds it step by step and shows its files.
[`examples/first-project-steps/`](examples/first-project-steps/) holds only the files that differ
on the way there:

- `starter/main.ts`: the starter's `src/main.ts`, without engine code. It reports whether the
  browser gives a WebGPU adapter;
- `rectangle/scene.ts`: a `src/scene.ts` that draws a coloured rectangle;
- `image/scene.ts`: a `src/scene.ts` that draws the character without movement.

The build writes the project's two ZIPs into `build/downloads/`; they are not committed:

- `first-project-starter.zip`: the project without `src/scene.ts`, with the starter's `src/main.ts`;
- `first-project.zip`: the finished project.

[`src/build/first-project.ts`](src/build/first-project.ts) lists the files of each, and both also hold
this repository's `LICENSE`. `npm run check:projects` installs and builds them. The project's
`@ngne/core` and TypeScript versions are the site's: `npm test` fails if they differ. After changing
its `package.json`, run `npm install --package-lock-only` in its folder.

The character, `assets/character.png`, is the first frame of the sample art's `hero`, exported from
NGNE Sprite Editor as a 16×16 PNG. Its terms are CC0 1.0, and the code's are MIT; the project's
[README](examples/first-project/README.md) states both. **Never edit the image by hand**: the
`images` entry in `pins.json` records the editor release, the size and the hash, and `npm test`
fails if the image is changed or missing.

### Connected project

[`examples/connected-project/`](examples/connected-project/) is a small game that uses both sample
exports: the character `hero` walks on the map `shrine`. It runs on the
[Connected project](docs/examples/connected-project.mdx) page. The folder holds only the files of its
own. The build takes the others from their one place when it writes `build/downloads/connected-project.zip`,
as [`src/build/connected-project.ts`](src/build/connected-project.ts) lists:

- `package.json`, `package-lock.json`, `tsconfig.json`, `.gitignore` and `src/errors.ts` from
  `examples/first-project/`;
- `src/hero/` and `src/map/` from `examples/sample-art/`, with the editable project files;
- `LICENSE` from this repository.

**Never add copies of these files to the folder**: `npm test` fails if one is there. To resolve them in this
repository, `rootDirs` in `tsconfig.json` joins the folders for the type check, and an alias in
`docusaurus.config.ts` does it for the site's build.

`npm run check:projects` installs and builds the ZIP, and fails unless the build holds the exact bytes of
`hero.png`, `tileset.png`, `shrine.tilemap.json` and `tileset.atlas.json`, as files or inlined. The browser
check finds the map and the character by their colours: grass `#38B764` and path `#EF7D57` on the map, and
blue `#3B5DC9`, which no tile has, on the character. The project's
[README](examples/connected-project/README.md) states its terms: MIT for the code, CC0 1.0 for the art,
and their own for the generated modules.

## Contributing

Every change follows the numbered rules in [RULES.md](RULES.md).

## Licence

Each part of the site has its own reuse terms:

| Part | Terms |
| --- | --- |
| Text written for the site | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Pages imported or generated from a product's documentation | That product's own licence, MIT: [`@ngne/core`](https://github.com/that-webdev-dude/ngne/blob/main/LICENSE), [NGNE Sprite Editor](https://github.com/that-webdev-dude/ngne-sprite-editor/blob/main/LICENSE), [NGNE Tilemap Editor](https://github.com/that-webdev-dude/ngne-tilemap-editor/blob/main/LICENSE) |
| Site code and example source | [MIT License](LICENSE) |
| Sample artwork, including [`examples/sample-art/`](examples/sample-art/README.md) and the first project's `character.png` | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Code modules written by the editors' exports | The terms in each file's first lines |
| Inter typeface | [SIL Open Font License 1.1](https://openfontlicense.org/) |

The site serves Inter from the
[`@fontsource-variable/inter`](https://www.npmjs.com/package/@fontsource-variable/inter) package.
The build puts the font's licence text, `inter-LICENSE.txt`, beside the font file in
`assets/fonts/`.
