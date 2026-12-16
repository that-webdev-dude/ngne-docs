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
  /** Line numbers, in the complete file, of the lines that contain the highlighted text. */
  highlighted: number[];
  /** The highlighted lines counted from the first line shown, as a code block metastring range. */
  highlightRange: string;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);
const marker = (kind: "region" | "endregion", name: string) =>
  new RegExp(String.raw`^\s*//\s*#${kind}\s+${escapeRegExp(name)}\s*$`);
const anyMarker = /^\s*\/\/\s*#(end)?region\b/;

export function excerpt(source: string, options: { region?: string; highlight?: string } = {}): Excerpt {
  const lines = source.replaceAll("\r\n", "\n").replace(/\n$/, "").split("\n");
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
  return {
    code: shown.join("\n"),
    firstLine: first + 1,
    lastLine: last + 1,
    partial: options.region !== undefined,
    highlighted,
    highlightRange: highlighted.length ? `{${highlighted.map((line) => line - first).join(",")}}` : "",
  };
}
