// Cuts the part of a source file that a page shows. A region is the lines between
// `// #region <name>` and `// #endregion <name>`; line numbers are those of the complete file,
// so a reader can find them in their own copy.

export interface Excerpt {
  /** The lines shown, without the region markers. */
  code: string;
  /** Line number, in the complete file, of the first and last line shown. */
  firstLine: number;
  lastLine: number;
  /** True when the excerpt is part of the file, not all of it. */
  partial: boolean;
  /** Line numbers, in the complete file, of the lines that contain the highlighted text or are not in the previous version. */
  highlighted: number[];
  /** The highlighted lines counted from the first line shown, as a code block metastring range. */
  highlightRange: string;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
const marker = (kind: "region" | "endregion", name: string) =>
  new RegExp(String.raw`^\s*//\s*#${kind}\s+${escapeRegExp(name)}\s*$`);
const anyMarker = /^\s*\/\/\s*#(end)?region\b/;
const splitLines = (source: string) => source.replaceAll("\r\n", "\n").replace(/\n$/, "").split("\n");

/**
 * Line numbers of the lines that are new or changed since the previous version, from the longest
 * common subsequence. Where a repeated line such as `});` could match several, the last one does,
 * so a new block is marked up to its closing line.
 */
function changedLines(previous: string[], lines: string[]): Set<number> {
  // common[i][j]: how many lines the first i of previous and the first j of lines share, in order.
  const common = Array.from({ length: previous.length + 1 }, () => new Array<number>(lines.length + 1).fill(0));
  for (let i = 1; i <= previous.length; i++) {
    for (let j = 1; j <= lines.length; j++) {
      common[i][j] = previous[i - 1] === lines[j - 1] ? common[i - 1][j - 1] + 1 : Math.max(common[i - 1][j], common[i][j - 1]);
    }
  }
  const changed = new Set<number>();
  let i = previous.length;
  for (let j = lines.length; j > 0; j--) {
    while (i > 0 && previous[i - 1] !== lines[j - 1] && common[i - 1][j] >= common[i][j - 1]) i--;
    if (i > 0 && previous[i - 1] === lines[j - 1]) i--;
    else changed.add(j);
  }
  return changed;
}

/** Names lines in a caption, runs as ranges: "Line 9", "Lines 2, 5–8 and 12". */
export function lineList(lines: number[]): string {
  const runs: [first: number, last: number][] = [];
  for (const line of lines) {
    const run = runs.at(-1);
    if (run && line === run[1] + 1) run[1] = line;
    else runs.push([line, line]);
  }
  const names = runs.map(([first, last]) => (first === last ? `${first}` : `${first}–${last}`));
  const list = names.length === 1 ? names[0] : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
  return `${lines.length === 1 ? "Line" : "Lines"} ${list}`;
}

export function excerpt(source: string, options: { region?: string; highlight?: string; previous?: string } = {}): Excerpt {
  const lines = splitLines(source);
  let first = 0;
  let last = lines.length - 1;
  if (options.region !== undefined) {
    const start = lines.findIndex((line) => marker("region", options.region!).test(line));
    const end = lines.findIndex((line) => marker("endregion", options.region!).test(line));
    if (start < 0 || end < 0 || end <= start + 1) {
      throw new Error(`No region "${options.region}" with content in the source`);
    }
    first = start + 1;
    last = end - 1;
  }
  const shown = lines.slice(first, last + 1);
  // A whole file is shown as it is, markers included; a region cannot hold another.
  if (options.region !== undefined && shown.some((line) => anyMarker.test(line))) {
    throw new Error(`Region markers inside the region "${options.region}": regions cannot nest`);
  }
  const highlighted: number[] = [];
  if (options.highlight !== undefined) {
    shown.forEach((line, index) => {
      if (line.includes(options.highlight!)) highlighted.push(first + index + 1);
    });
    if (highlighted.length === 0) throw new Error(`"${options.highlight}" is not in the excerpt`);
  }
  if (options.previous !== undefined) {
    const changed = changedLines(splitLines(options.previous), lines);
    const marked = shown.map((_, index) => first + index + 1).filter((line) => changed.has(line) || highlighted.includes(line));
    if (marked.length === 0) throw new Error("The excerpt has no line that is new or changed since the previous version");
    highlighted.splice(0, highlighted.length, ...marked);
  }
  return {
    code: shown.join("\n"),
    firstLine: first + 1,
    lastLine: last + 1,
    partial: options.region !== undefined,
    highlighted,
    highlightRange: highlighted.length ? `{${highlighted.map((line) => line - first).join(",")}}` : "",
  };
}
