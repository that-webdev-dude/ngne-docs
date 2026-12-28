// Checks the built site as GitHub Pages would serve it, under /ngne-docs/: every page reachable
// from the home page, and every link, anchor, image and download on those pages, must resolve.
// Then checks that the search index covers the slice. Run after the build: npm run check:links
// Links to other sites are counted but not fetched; pass --external to fetch them too (their
// anchors are not checked).
import { existsSync, readFileSync } from "node:fs";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { LinkChecker, LinkState } from "linkinator";
import { BASE, serveBuild } from "./serve-build.ts";

/** The site's own public address, used in canonical and social links; the local server stands in for it. */
const PUBLIC_URL = `https://that-webdev-dude.github.io${BASE}`;
const buildDir = path.join(process.cwd(), "build");
const external = process.argv.includes("--external");

async function checkLinks(origin: string): Promise<boolean> {
  const checker = new LinkChecker();
  const result = await checker.check({
    path: `${origin}${BASE}`,
    recurse: true,
    checkFragments: true,
    checkCss: true,
    sitemap: false,
    timeout: 20_000,
    linksToSkip: (link) => Promise.resolve(link.startsWith(PUBLIC_URL) || (!external && !link.startsWith(origin))),
    // GitHub adds heading anchors with a script, so anchors on other sites are not checked.
    fragmentsToSkip: (_fragment, url) => Promise.resolve(!url.startsWith(origin)),
  });
  const internal = result.links.filter((link) => link.url.startsWith(origin));
  const pages = internal.filter((link) => link.state === LinkState.OK && !/\.\w+$/.test(new URL(link.url).pathname));
  const skipped = result.links.filter((link) => link.state === LinkState.SKIPPED && !link.url.startsWith(PUBLIC_URL));
  const fetched = result.links.filter((link) => !link.url.startsWith(origin) && link.state !== LinkState.SKIPPED);
  const broken = result.links.filter((link) => link.state === LinkState.BROKEN);
  console.log(
    `links: ${internal.length} on this site checked, ${pages.length} of them pages, ` +
      `${fetched.length} on other sites fetched, ${skipped.length} not fetched, ${broken.length} broken`,
  );
  for (const link of broken) {
    const detail = link.failureDetails?.map((item) => (item instanceof Error ? item.message : item.status)).join("; ");
    const cause = detail ? `\n    ${detail}` : "";
    console.error(`  BROKEN ${link.status ?? ""} ${link.url}\n    on ${link.parent ?? "(start)"}${cause}`);
  }
  return broken.length === 0;
}

interface SearchDocument {
  t: string;
  u: string;
  h?: string;
  s?: string;
}

/** Each term must be found in the index, on the page given. */
function checkSearch(): boolean {
  const index = JSON.parse(readFileSync(path.join(buildDir, "search-index.json"), "utf8")) as {
    documents: SearchDocument[];
  }[];
  const [titles, headings, contents] = [index[0].documents, index[1].documents, index.slice(2).flatMap((part) => part.documents)];
  const expectations: { term: string; page: string; where: string; documents: SearchDocument[] }[] = [
    { term: "Is NGNE right for me?", page: `${BASE}get-started/is-ngne-right-for-me`, where: "page title", documents: titles },
    { term: "Your first project", page: `${BASE}get-started/first-project`, where: "page title", documents: titles },
    { term: "Your first sprite", page: `${BASE}sprite-editor/first-sprite`, where: "page title", documents: titles },
    { term: "Your first tilemap", page: `${BASE}tilemap-editor/first-tilemap`, where: "page title", documents: titles },
    { term: "Controllable sprite", page: `${BASE}examples/controllable-sprite`, where: "page title", documents: titles },
    { term: "Connected project", page: `${BASE}examples/connected-project`, where: "page title", documents: titles },
    { term: "BrowserGame", page: `${BASE}engine/api/browser-game`, where: "page title", documents: titles },
    { term: "Help", page: `${BASE}help`, where: "page title", documents: titles },
    { term: "Import and quantize", page: `${BASE}sprite-editor/guide`, where: "heading", documents: headings },
    { term: "Import a Tiled map", page: `${BASE}tilemap-editor/guide`, where: "heading", documents: headings },
    { term: "Export folder", page: `${BASE}tilemap-editor/formats`, where: "heading", documents: headings },
    { term: "Sprite atlas", page: `${BASE}sprite-editor/formats`, where: "heading", documents: headings },
    { term: "fixed-step", page: `${BASE}engine/architecture`, where: "text", documents: contents },
    { term: "Black screen", page: `${BASE}help`, where: "text", documents: contents },
  ];
  let passed = true;
  for (const { term, page, where, documents } of expectations) {
    const found = documents.some((document) => document.u === page && document.t.toLowerCase().includes(term.toLowerCase()));
    console.log(`search: "${term}" ${found ? "found" : "NOT FOUND"} in a ${where} of ${page}`);
    passed &&= found;
  }
  return passed;
}

if (!existsSync(path.join(buildDir, "index.html"))) {
  console.error("No build found: run npm run build first.");
  process.exit(1);
}
const server = await serveBuild(buildDir);
try {
  const { port } = server.address() as AddressInfo;
  const linksPassed = await checkLinks(`http://127.0.0.1:${port}`);
  const searchPassed = checkSearch();
  process.exitCode = linksPassed && searchPassed ? 0 : 1;
} finally {
  server.close();
}
