// Checks the combinations the Compatibility page lists against the rest of the pin manifest and
// the editors' guides.
import { slugify } from "./inventory.ts";
import type { CombinationPin, CombinedExport, Pins } from "./pins.ts";

/** Names an export in a message: the editor, its release and its format. */
function describe({ editor, release, format }: CombinedExport): string {
  return `${editor} ${release} (${format.name} ${format.version})`;
}

/** Lists every way a verified combination differs from the pinned versions or from its recorded run. */
function verifiedProblems(pins: Pins, { engine, exports, run: id }: CombinationPin): string[] {
  const problems: string[] = [];
  if (engine !== pins.engine.version) problems.push(`engine ${engine}, engine pin ${pins.engine.version}`);
  for (const entry of exports) {
    const editor = pins.editors.find((pin) => pin.id === entry.editor);
    if (editor?.release !== entry.release) problems.push(`${describe(entry)}, editor pin ${editor?.release ?? "missing"}`);
    const pinned = editor?.formats.some(({ name, version }) => name === entry.format.name && version === entry.format.version);
    if (!pinned) problems.push(`${describe(entry)}: the format is not pinned`);
  }

  const run = pins.runs.find((entry) => entry.id === id);
  if (!run) return [...problems, `no recorded run "${id ?? ""}"`];
  if (run.engine !== engine) problems.push(`the run "${run.id}" used engine ${run.engine}`);
  const drawn = new Set(run.exports.map(describe));
  for (const entry of exports) {
    if (!drawn.has(describe(entry))) problems.push(`the run "${run.id}" did not draw ${describe(entry)}`);
  }
  for (const field of ["page", "browser", "system", "graphics"] as const) {
    if (!run[field]) problems.push(`the run "${run.id}" has no ${field}`);
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(run.date)) problems.push(`the run "${run.id}" has no date`);
  return problems;
}

/** Lists everything wrong with the manifest's combinations. Empty when each status has what it needs. */
export function combinationProblems(pins: Pins): string[] {
  return pins.combinations.flatMap((combination) => {
    const { engine, exports, status, run, failure } = combination;
    const name = `${exports.map(describe).join(" + ")} on ${engine}`;
    const problems: string[] = [];
    if (exports.length === 0) problems.push("no export");
    if (status === "verified") problems.push(...verifiedProblems(pins, combination));
    else if (run !== undefined) problems.push(`${status}, but names a run`);
    if ((status === "known incompatible") !== Boolean(failure)) problems.push(`${status}, ${failure ? "but has a failure" : "without a failure"}`);
    return problems.map((problem) => `${name}: ${problem}`);
  });
}

/**
 * The `@ngne/core` versions a guide's section says it supports: those after the first
 * `@ngne/core` that has any. Empty when the section is missing or names none.
 */
export function supportedVersions(guide: string, section: string): string[] {
  const text = guide
    .split(/^## /m)
    .slice(1)
    .find((part) => slugify(part.split("\n", 1)[0].trim()) === section);
  const list = /`@ngne\/core` (\d+\.\d+\.\d+(?:(?:,| and| or|, and|, or) \d+\.\d+\.\d+)*)/.exec(text?.replace(/\s+/g, " ") ?? "");
  return list?.[1].split(/[^\d.]+/) ?? [];
}
