// Turns a product's Markdown file into a site page: relative links and images are resolved
// from the source file, and a note names the source version and links to the pinned source.
import path from "node:path";
import type { ProductSource } from "./pins.ts";

export interface ImportInput {
  text: string;
  /** Path of the file in its repository, such as docs/GUIDE.md. */
  sourcePath: string;
  source: ProductSource;
  /** Source paths of the same product that are imported, mapped to their output paths. */
  imported: ReadonlyMap<string, string>;
  /** Output path of this page, relative to the docs folder of its product. */
  outputPath: string;
  slug: string;
}

export interface ImportResult {
  text: string;
  /** Repository paths of the images the page uses; copied next to it under assets/. */
  assets: string[];
}

const SCHEME = /^[a-z][a-z\d+.-]*:|^\/\//i;
const FENCE = /^ {0,3}(`{3,}|~{3,})/;
const INLINE_LINK = /(!?)\[((?:[^\][]|\[[^\]]*\])*)\]\(\s*(<[^>]*>|[^\s)]+)(\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
const REFERENCE = /^( {0,3}\[[^\]]+\]:\s*)(<[^>]*>|\S+)(.*)$/;
const HTML_ATTRIBUTE = /(<(img|a)\b[^>]*?\s(src|href)=)("[^"]*"|'[^']*')/gi;

export function blobUrl(source: ProductSource, repositoryPath: string): string {
  return `${source.repository}/blob/${source.commit}/${repositoryPath}`;
}

export function importMarkdown(input: ImportInput): ImportResult {
  const assets = new Set<string>();
  const rewrite = (target: string, image: boolean): string =>
    rewriteTarget(input, target, image, assets);

  const lines = input.text.replace(/\r\n/g, "\n").split("\n");
  let fence: string | undefined;
  const out = lines.map((line) => {
    const opener = FENCE.exec(line)?.[1];
    if (fence) {
      if (closesFence(opener, fence)) fence = undefined;
      return line;
    }
    if (opener) {
      fence = opener;
      return line;
    }
    return rewriteLine(line, rewrite);
  });

  const body = insertSourceNote(out, input).join("\n");
  const frontMatter = [
    "---",
    `id: ${path.posix.basename(input.outputPath, ".md")}`,
    `slug: ${input.slug}`,
    "custom_edit_url: null",
    "---",
    "",
  ].join("\n");
  return { text: frontMatter + body, assets: [...assets].sort() };
}

function closesFence(opener: string | undefined, fence: string): boolean {
  return opener !== undefined && opener[0] === fence[0] && opener.length >= fence.length;
}

function rewriteLine(line: string, rewrite: (target: string, image: boolean) => string): string {
  const reference = REFERENCE.exec(line);
  if (reference) return reference[1] + rewrite(unwrap(reference[2]), false) + reference[3];

  const code = codeSpans(line);
  const inCode = (index: number) => code.some(([start, end]) => index >= start && index < end);
  let result = line.replace(INLINE_LINK, (match, bang: string, text: string, target: string, title = "", offset: number) =>
    inCode(offset) ? match : `${bang}[${text}](${rewrite(unwrap(target), bang === "!")}${title})`,
  );
  result = result.replace(HTML_ATTRIBUTE, (match, head: string, tag: string, _attribute: string, value: string, offset: number) => {
    if (inCode(offset)) return match;
    const quote = value[0];
    return `${head}${quote}${rewrite(value.slice(1, -1), tag.toLowerCase() === "img")}${quote}`;
  });
  return result;
}

/** Start and end offsets of the inline code spans of a line. */
function codeSpans(line: string): [number, number][] {
  const spans: [number, number][] = [];
  const opener = /`+/g;
  let match: RegExpExecArray | null;
  while ((match = opener.exec(line))) {
    const ticks = match[0];
    const close = line.indexOf(ticks, match.index + ticks.length);
    if (close < 0) break;
    spans.push([match.index, close + ticks.length]);
    opener.lastIndex = close + ticks.length;
  }
  return spans;
}

function unwrap(target: string): string {
  return target.startsWith("<") && target.endsWith(">") ? target.slice(1, -1) : target;
}

function rewriteTarget(input: ImportInput, target: string, image: boolean, assets: Set<string>): string {
  if (SCHEME.test(target) || target.startsWith("#") || target === "") return target;
  if (target.startsWith("/")) {
    throw new Error(`${input.sourcePath}: root-relative link "${target}" has no meaning outside its repository`);
  }
  const hashAt = target.indexOf("#");
  const linkPath = hashAt < 0 ? target : target.slice(0, hashAt);
  const fragment = hashAt < 0 ? "" : target.slice(hashAt);
  const resolved = path.posix.normalize(path.posix.join(path.posix.dirname(input.sourcePath), decodeURI(linkPath)));
  if (resolved.startsWith("../")) {
    throw new Error(`${input.sourcePath}: link "${target}" points outside its repository`);
  }
  const outputDir = path.posix.dirname(input.outputPath);
  const importedOutput = input.imported.get(resolved);
  if (importedOutput) return encodeURI(path.posix.relative(outputDir, importedOutput)) + fragment;
  if (image) {
    assets.add(resolved);
    return encodeURI(relativeLink(outputDir, path.posix.join(outputDir, "assets", resolved))) + fragment;
  }
  const kind = linkPath.endsWith("/") ? "tree" : "blob";
  return `${input.source.repository}/${kind}/${input.source.commit}/${encodeURI(resolved)}${fragment}`;
}

function relativeLink(from: string, to: string): string {
  const relative = path.posix.relative(from, to);
  return relative.startsWith(".") ? relative : `./${relative}`;
}

/** Puts the source note after the page's first heading, or first when it has none. */
function insertSourceNote(lines: string[], input: ImportInput): string[] {
  const { source, sourcePath } = input;
  const note = [
    "",
    `> Imported from ${source.name} ${source.version}: ` +
      `[\`${sourcePath}\` at \`${source.tag}\`](${blobUrl(source, sourcePath)}) ` +
      `(commit \`${source.commit.slice(0, 7)}\`). The source is authoritative.`,
    "",
  ];
  let fence: string | undefined;
  for (let index = 0; index < lines.length; index++) {
    const opener = FENCE.exec(lines[index])?.[1];
    if (fence) {
      if (closesFence(opener, fence)) fence = undefined;
      continue;
    }
    if (opener) {
      fence = opener;
      continue;
    }
    if (/^#\s/.test(lines[index])) return [...lines.slice(0, index + 1), ...note, ...lines.slice(index + 1)];
  }
  return [...note, ...lines];
}
