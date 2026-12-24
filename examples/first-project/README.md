# First project

A small game built with [`@ngne/core`](https://www.npmjs.com/package/@ngne/core), TypeScript and
[Vite](https://vite.dev/).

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

| File | What it holds |
| --- | --- |
| `index.html` | The page: the canvas and the area where errors appear |
| `src/main.ts` | The script the page starts |
| `src/scene.ts` | The game's scene. The starter does not have it: you write it |
| `src/errors.ts` | Shows errors on the page |
| `assets/character.png` | The character, 16×16 pixels, drawn by hand and exported from NGNE Sprite Editor |

## Terms

- Code: MIT License, Copyright (c) 2026 Fabio Barracano. The download holds its text in `LICENSE`.
- `assets/character.png`: dedicated to the public domain under
  [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).
