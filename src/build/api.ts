// Generates API reference pages from the installed engine package's declaration files.
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { Application, ReflectionKind, type DeclarationReflection, type ProjectReflection } from "typedoc";

export interface ApiPage {
  symbol: string;
  kind: string;
  /** Page body produced by typedoc-plugin-markdown, without its title. */
  body: string;
}

export interface ApiResult {
  pages: ApiPage[];
  /** Every export of the entry point, and whether it carries a TSDoc comment. */
  exports: Map<string, { documented: boolean }>;
}

function isDocumented(reflection: DeclarationReflection): boolean {
  if (reflection.hasComment()) return true;
  return (reflection.signatures ?? []).some((signature) => signature.hasComment());
}

/** Converts the declarations, keeps only the requested symbols and renders them to Markdown. */
export async function generateApi(entry: string, symbols: readonly string[]): Promise<ApiResult> {
  const work = mkdtempSync(path.join(os.tmpdir(), "ngne-docs-api-"));
  try {
    return await render(entry, symbols, work);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

async function render(entry: string, symbols: readonly string[], work: string): Promise<ApiResult> {
  // A program of the entry declarations alone, so the site's own sources are not compiled.
  const tsconfig = path.join(work, "tsconfig.json");
  const compilerOptions = {
    target: "ES2022",
    module: "esnext",
    moduleResolution: "bundler",
    lib: ["ES2022", "DOM"],
    types: [],
    skipLibCheck: true,
    noEmit: true,
  };
  writeFileSync(tsconfig, JSON.stringify({ compilerOptions, files: [path.resolve(entry)] }));
  const app = await Application.bootstrapWithPlugins({
    // TypeDoc reads entry points as globs, which take forward slashes only.
    entryPoints: [entry.replaceAll("\\", "/")],
    plugin: ["typedoc-plugin-markdown"],
    tsconfig,
    skipErrorChecking: true,
    excludePrivate: true,
    excludeInternal: true,
    readme: "none",
    disableSources: true,
    logLevel: "Warn",
    outputFileStrategy: "members",
    flattenOutputFiles: true,
    hidePageHeader: true,
    hideBreadcrumbs: true,
    hidePageTitle: true,
    useCodeBlocks: true,
    expandObjects: true,
    parametersFormat: "table",
    interfacePropertiesFormat: "table",
    classPropertiesFormat: "table",
  } as Parameters<typeof Application.bootstrapWithPlugins>[0]);

  const project = await app.convert();
  if (!project) throw new Error(`typedoc could not convert ${entry}`);

  const exports = new Map<string, { documented: boolean }>();
  for (const child of project.children ?? []) exports.set(child.name, { documented: isDocumented(child) });

  const missing = symbols.filter((symbol) => !exports.has(symbol));
  if (missing.length) throw new Error(`The package does not export ${missing.join(", ")}`);

  keepOnly(project, symbols);
  const out = path.join(work, "out");
  await app.outputs.writeOutput({ name: "markdown", path: out }, project);
  const files = readdirSync(out);
  const pages = symbols.map((symbol) => {
    const reflection = project.getChildByName(symbol) as DeclarationReflection;
    const kind = ReflectionKind.singularString(reflection.kind);
    const file = files.find((name) => name.endsWith(`.${symbol}.md`));
    if (!file) throw new Error(`typedoc wrote no page for ${symbol} (files: ${files.join(", ")})`);
    return { symbol, kind, body: readFileSync(path.join(out, file), "utf8") };
  });
  return { pages, exports };
}

function keepOnly(project: ProjectReflection, symbols: readonly string[]): void {
  for (const child of [...(project.children ?? [])]) {
    if (!symbols.includes(child.name)) project.removeReflection(child);
  }
}
