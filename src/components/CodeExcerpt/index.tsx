import CodeBlock from "@theme/CodeBlock";
import type { ReactNode } from "react";
import { excerpt } from "./excerpt.ts";
import styles from "./styles.module.css";

export interface CodeExcerptProps {
  /** The complete file, imported with `?raw` from a file the type check compiles. */
  source: string;
  /** The file's path in the repository, shown as the block's title. */
  file: string;
  /** Show only this region (`// #region <name>` … `// #endregion <name>`). */
  region?: string;
  /** Mark every line that contains this text. */
  highlight?: string;
  /** What the marked lines are, as the caption names them: "the line to change". */
  highlightNote?: string;
  /** The link to the complete file, shown under a partial excerpt. */
  children?: ReactNode;
}

const lineList = (lines: number[]) =>
  lines.length === 1 ? `Line ${lines[0]}` : `Lines ${lines.slice(0, -1).join(", ")} and ${lines.at(-1)}`;

/** A code block cut from a compiled file: file name, line numbers, copy button and marked lines. */
export default function CodeExcerpt({ source, file, region, highlight, highlightNote, children }: Readonly<CodeExcerptProps>): ReactNode {
  const shown = excerpt(source, { region, highlight });
  const marked = shown.highlighted.length > 0;
  return (
    <figure className={styles.excerpt}>
      <CodeBlock
        language={file.split(".").at(-1)}
        title={file}
        metastring={shown.highlightRange}
        showLineNumbers={shown.firstLine}
      >
        {shown.code}
      </CodeBlock>
      {(shown.partial || marked) && (
        <figcaption className={styles.caption}>
          {shown.partial && (
            <span>
              Excerpt:{" "}
              {shown.firstLine === shown.lastLine
                ? `line ${shown.firstLine}`
                : `lines ${shown.firstLine}–${shown.lastLine}`}
              .{" "}
            </span>
          )}
          {marked && (
            <span>
              {lineList(shown.highlighted)}, marked with a bar{highlightNote ? `: ${highlightNote}` : ""}.
            </span>
          )}
          {shown.partial && children && <div className={styles.complete}>Complete file: {children}</div>}
        </figcaption>
      )}
    </figure>
  );
}
