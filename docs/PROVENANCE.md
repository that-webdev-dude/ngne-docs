# Provenance

Where the files this repository copies from the NGNE editors come from, and what each editor's own
provenance record says about them. This is a repository document; the site has no page for it.

The editors are built partly on other projects' code. Each keeps a record of it in its
`docs/PROVENANCE.md`, with the notices in its `THIRD_PARTY_NOTICES.md`. The entries below restate
those records at the release named here; the editor's record is authoritative.

## Sources

| Source | Repository | Tag | Commit | Licence | Its record |
| --- | --- | --- | --- | --- | --- |
| NGNE Sprite Editor | <https://github.com/that-webdev-dude/ngne-sprite-editor> | `v1.4.0` | `7b9357bc15eb79a2f52a4bba8bb795dd7f6217ca` | MIT, Copyright (c) 2026 Fabio Barracano | [`docs/PROVENANCE.md`](https://github.com/that-webdev-dude/ngne-sprite-editor/blob/7b9357bc15eb79a2f52a4bba8bb795dd7f6217ca/docs/PROVENANCE.md) |
| NGNE Tilemap Editor | <https://github.com/that-webdev-dude/ngne-tilemap-editor> | `v1.3.1` | `047b25433a76da676013a78ce0a5b8a2c8682279` | MIT, Copyright (c) 2026 Fabio Barracano | [`docs/PROVENANCE.md`](https://github.com/that-webdev-dude/ngne-tilemap-editor/blob/047b25433a76da676013a78ce0a5b8a2c8682279/docs/PROVENANCE.md) |

The Git blob hash of every copied page is in [`src/data/pins.json`](../src/data/pins.json), under
`imports`, and that of every sample file the editors wrote under `exports`, `tilesets` and
`images`. They are not repeated here.

## Files

Every file under `src/sources/` is an unchanged copy, made by `npm run sync:sources`.

| File | Source path | What the editor's record says |
| --- | --- | --- |
| `src/sources/ngne-sprite-editor/docs/GUIDE.md` | NGNE Sprite Editor, `docs/GUIDE.md` | No row of its own, so independent: the record classes every tracked file it does not list that way. No upstream |
| `src/sources/ngne-sprite-editor/docs/FORMAT.md` | NGNE Sprite Editor, `docs/FORMAT.md` | No row of its own, so independent, as above. No upstream |
| `src/sources/ngne-tilemap-editor/docs/GUIDE.md` | NGNE Tilemap Editor, `docs/GUIDE.md` | No row: the record says nothing about this file and names no upstream for it |
| `src/sources/ngne-tilemap-editor/docs/FORMAT.md` | NGNE Tilemap Editor, `docs/FORMAT.md` | Upstream: [Tiled](https://github.com/mapeditor/tiled) (the editor GPL-2.0-or-later, its library libtiled BSD-2-Clause). Listed under "Tiled source named or read" as behaviour-dictated (published format; libtiled consulted): the orientation table, tile placement and bottom-left alignment follow from the drawn output and the published global tile ID bits, and the order in which the flags are applied was read in libtiled's renderer. Until 2026-11-15 the file named parts of Tiled's source and said that it had been read at `v1.12.2`. No code was taken from that renderer |
| The modules the editors' exports write; the samples are in `examples/sample-art/`, from where the build also copies them into `connected-project.zip` | Written by NGNE Sprite Editor: `<name>.sprites.ts` and `<name>.preview.config.mjs`. Written by NGNE Tilemap Editor: `ngne-tilemap.ts` | Licence stated in the first lines: 0BSD, Copyright (C) Fabio Barracano, for the two Sprite Editor modules; MIT-0, with no holder named, for `ngne-tilemap.ts`. The Sprite Editor's record names no upstream for its two. The Tilemap Editor's record classes the runtime source of `ngne-tilemap.ts` as behaviour-dictated (published format; libtiled consulted), upstream Tiled, and says its atlas checks' helpers come from NGNE Sprite Editor |
