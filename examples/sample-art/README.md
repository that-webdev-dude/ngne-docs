# Sample art

A small character, a grid tileset and a map, drawn by hand in NGNE Sprite Editor 1.3.0 and NGNE
Tilemap Editor 1.3.0.

| Folder | What it holds | Project file |
| --- | --- | --- |
| [`hero/`](hero/) | The character `hero`: 16×16 pixels, two frames, the animation `idle`. An NGNE Sprite Editor bundle | `hero.ngsprite` |
| [`tileset/`](tileset/) | The grid tileset: grass, a path, flowers, a tree and a shrine | `tileset.ngsprite` |
| [`map/`](map/) | The map `shrine`: 20×12 tiles, with a marker named `player`. An NGNE Tilemap Editor export folder | `shrine.ngtilemap` |

## Import the tileset

Download [`tileset/tileset.png`](tileset/tileset.png). **Its tiles are 16×16 pixels**, with no
margin or spacing: 4 columns and 5 rows, 20 tiles. Import it in NGNE Tilemap Editor as a grid PNG
with those settings.

`map/tileset.png` is a different file: the export's own atlas, with the same tiles repacked. It
belongs to the map and does not follow the 16×16 grid.

## Terms

The sample art is dedicated to the public domain under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/): the project files, the images, and
the atlas and map data. The code modules that the editors' exports write (`hero.sprites.ts`,
`hero.preview.config.mjs` and `ngne-tilemap.ts`) keep the terms in their first lines.

## Do not edit these files by hand

Every file in the three folders is exactly as the editors wrote it. To change the art, open its
project file in the editor and export it again, then record the new hashes in
[`src/data/pins.json`](../../src/data/pins.json): `npm test` fails if a file is changed, added or
missing.
