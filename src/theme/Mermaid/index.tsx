// Draws a `mermaid` code block as a diagram. It replaces the Mermaid theme's own component:
//
// - Without JavaScript the theme's component leaves nothing on the page. This one first renders
//   a short note and the diagram's Mermaid source, which the drawn diagram then replaces.
// - The theme's component draws again under the same element id when the colour mode changes
//   while a drawing is still in progress, as it does on the first load for a reader whose saved
//   theme is light. Mermaid then never finishes and the diagram stays blank. Keyed on the colour
//   mode, each drawing gets a fresh component and id.
// - In the dark theme, Mermaid's edge labels sit on a grey too light for their text to meet
//   WCAG 2.2 AA contrast; a darker grey from the site's palette replaces it.
// - A diagram wider than the text column keeps its natural size and scrolls sideways in its box,
//   which takes keyboard focus while it can scroll.
import ErrorBoundary from "@docusaurus/ErrorBoundary";
import { useColorMode } from "@docusaurus/theme-common";
import { MermaidContainerClassName, useMermaidConfig, useMermaidRenderResult } from "@docusaurus/theme-mermaid/client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import styles from "./styles.module.css";

export interface MermaidProps {
  /** The diagram's Mermaid source, as written in the code block. */
  value: string;
}

/** Mermaid theme variables the site sets in the dark theme. */
const DARK_THEME_VARIABLES = { edgeLabelBackground: "#3f3f46" };

/** What stands in the diagram's place until it is drawn, and if it cannot be. */
function DiagramSource({ text, note }: Readonly<{ text: string; note: string }>): ReactNode {
  return (
    <div className={styles.source}>
      <p className={styles.note}>{note}</p>
      <details>
        <summary>Mermaid source of the diagram</summary>
        <pre>
          <code>{text}</code>
        </pre>
      </details>
    </div>
  );
}

/** Shown in place of a diagram that could not be drawn. */
function renderDrawingError(text: string, { error }: { error: Error }): ReactNode {
  return <DiagramSource text={text} note={`The diagram could not be drawn: ${error.message}`} />;
}

function Diagram({ text }: Readonly<{ text: string }>): ReactNode {
  const { colorMode } = useColorMode();
  const themeConfig = useMermaidConfig();
  const config = useMemo(
    () => (colorMode === "dark" ? { ...themeConfig, themeVariables: DARK_THEME_VARIABLES } : themeConfig),
    [colorMode, themeConfig],
  );
  const result = useMermaidRenderResult({ text, config });
  const box = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);

  useEffect(() => {
    if (!result || !box.current || !drawing.current) return;
    result.bindFunctions?.(drawing.current);
    // Mermaid sizes the diagram to the box, down to any width; keep its natural width instead.
    const svg = drawing.current.querySelector("svg");
    if (svg?.style.maxWidth) svg.style.width = svg.style.maxWidth;
    const element = box.current;
    const update = () => setScrolls(element.scrollWidth > element.clientWidth);
    const observer = new ResizeObserver(update);
    observer.observe(element);
    update();
    return () => observer.disconnect();
  }, [result]);

  if (result === null) return <DiagramSource text={text} note="This diagram is drawn with JavaScript." />;
  return (
    <div
      ref={box}
      className={styles.diagram}
      {...(scrolls ? { role: "group", "aria-label": "Diagram, scrolls sideways", tabIndex: 0 } : {})}
    >
      {/* At its default "strict" security level, Mermaid sanitises the SVG it returns. */}
      <div ref={drawing} className={MermaidContainerClassName} dangerouslySetInnerHTML={{ __html: result.svg }} />
    </div>
  );
}

export default function Mermaid({ value }: Readonly<MermaidProps>): ReactNode {
  const { colorMode } = useColorMode();
  return (
    <ErrorBoundary fallback={(params) => renderDrawingError(value, params)}>
      <Diagram key={colorMode} text={value} />
    </ErrorBoundary>
  );
}
