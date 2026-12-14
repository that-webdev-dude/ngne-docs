# Rules

Binding for every contributor. Cite a rule as "RULES n". Numbers never change: a retired rule
keeps its number and is marked "(retired)".

## Sources

1. Technical facts belong to the product that verifies them: the `@ngne/core` contracts, guide
   and API documentation, and each editor's guide and format documentation. The site imports or
   links them at pinned releases and never keeps a parallel copy. A fact that looks wrong is
   reported to its product, not corrected on the site.
2. Every build uses exact, recorded inputs: the published `@ngne/core` version, each editor's
   release and commit, the format versions and the lockfile. An input changes only by changing
   that record.
3. The site builds from a clean checkout with public dependencies only: no local engine build,
   no sibling checkout and no file from outside the repository.

## Pages

4. Code shown on a page comes from a file in this repository that is compiled or tested, never
   from an untested snippet. A partial excerpt is labelled as one and links the complete file.
5. Distributed material (code, art and generated files) states its reuse terms.
6. Every page meets the accessibility basics: headings in order, full keyboard use, visible
   focus, contrast meeting WCAG 2.2 level AA, alt text for images and a layout that works on
   narrow screens.
7. Anything on a page that needs WebGPU has a static fallback, such as an image with a caption,
   shown when WebGPU is unavailable.
