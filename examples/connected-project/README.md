# Connected project

A small game built with [`@ngne/core`](https://www.npmjs.com/package/@ngne/core), TypeScript and
[Vite](https://vite.dev/): a character exported from NGNE Sprite Editor walks on a map exported from
NGNE Tilemap Editor. The arrow keys move it, and the edges of the map stop it.

## Run it

Requires Node.js 24 or later, and a browser with WebGPU. In this folder:

```sh
npm ci
npm run dev
```

Open the address it prints. Opening `index.html` from disk does not work.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game and reloads it when a file changes |
| `npm run build` | Checks the types, then builds the game into `dist/` |
| `npm run preview` | Serves the built game |

## Files

**Edit these:** they are the game's own code.

| File | What it holds |
| --- | --- |
| `index.html` | The page: the canvas and the area where errors appear |
| `src/main.ts` | The script the page starts: it loads the scene and runs it |
| `src/scene.ts` | The game's scene: it draws the map, and the character above it |
| `src/movement.ts` | The arrow keys, the speed, the start and the limits |
| `src/errors.ts` | Shows errors on the page |

**Open these in their editor:** they are the editable projects that the exports come from.

| File | Editor |
| --- | --- |
| `src/hero/hero.ngsprite` | NGNE Sprite Editor |
| `src/map/shrine.ngtilemap` | NGNE Tilemap Editor |

**Don't edit these:** the next export overwrites them. Change the project in its editor, then export it
into the same folder.

| Folder | Files that the export writes |
| --- | --- |
| `src/hero/` | `hero.png`, `hero.atlas.json`, `hero.sprites.ts`, `hero.preview.config.mjs` |
| `src/map/` | `shrine.tilemap.json`, `tileset.png`, `tileset.atlas.json`, `ngne-tilemap.ts`, `ngne-tilemap.export.json` |

`package.json`, `package-lock.json`, `tsconfig.json` and `.gitignore` set up the packages, the types and
what Git leaves out. They are the first project's, so the name in `package.json` is `first-project`.

The character starts at the map's marker named `player`, or in the middle of a map without one. The
canvas is as large as the map, 320 × 192 pixels: for a map of another size, change `WIDTH` and `HEIGHT`
in `src/movement.ts`.

## Terms

- Code: MIT License, Copyright (c) 2026 Fabio Barracano. `LICENSE` holds its text.
- Art: the project files, the images, and the atlas and map data in `src/hero/` and `src/map/` are
  dedicated to the public domain under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
- Generated modules: each states its terms in its first lines. `hero.sprites.ts` and
  `hero.preview.config.mjs` are under 0BSD, and `ngne-tilemap.ts` is under MIT-0.
