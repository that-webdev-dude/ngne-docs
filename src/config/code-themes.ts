// Code block colours for the light and dark site themes. Both start from a Prism theme and
// change the background and every token colour that fell below 4.5:1 against it (WCAG 2.2 AA).
import { themes, type PrismTheme } from "prism-react-renderer";

/** Dark theme: Dracula's tokens on the suite's raised surface, with lighter comments. */
export const darkCodeTheme: PrismTheme = {
  plain: { ...themes.dracula.plain, backgroundColor: "#18181a" },
  styles: themes.dracula.styles.map((entry) =>
    entry.types.includes("comment") ? { ...entry, style: { ...entry.style, color: "#9aa5ce" } } : entry,
  ),
};

/** Light theme: token colours that keep at least 4.5:1 on the light code background. */
export const lightCodeTheme: PrismTheme = {
  plain: { color: "#1f2328", backgroundColor: "#f4f4f5" },
  styles: [
    { types: ["comment", "prolog", "doctype", "cdata"], style: { color: "#57606a", fontStyle: "italic" } },
    { types: ["punctuation", "operator"], style: { color: "#1f2328" } },
    { types: ["string", "char", "attr-value", "template-string"], style: { color: "#0a3069" } },
    { types: ["keyword", "atrule", "selector", "tag"], style: { color: "#b3261e" } },
    { types: ["function", "function-variable", "class-name", "maybe-class-name"], style: { color: "#6639ba" } },
    { types: ["number", "boolean", "constant", "property", "regex", "symbol", "entity", "url"], style: { color: "#0550ae" } },
    { types: ["builtin", "attr-name", "variable", "namespace"], style: { color: "#953800" } },
    { types: ["inserted"], style: { color: "#116329" } },
    { types: ["deleted"], style: { color: "#82071e" } },
  ],
};
