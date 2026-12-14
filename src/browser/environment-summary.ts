// Describes the browser, mode and WebGPU adapter a browser check ran with, and summarises a run
// for the console and, in GitHub Actions, the job summary. No Playwright runtime import, so the
// unit tests can load it.

/** What a page found when it asked for a WebGPU adapter. */
export type AdapterProbe =
  | { kind: "no-api" }
  | { kind: "no-adapter" }
  | {
      kind: "adapter";
      vendor: string;
      architecture: string;
      device: string;
      description: string;
      isFallbackAdapter: boolean;
    };

/** The environment of one Playwright project, recorded on each of its tests. */
export interface Environment {
  browser: string;
  mode: string;
  adapter: AdapterProbe;
}

export const ENVIRONMENT_ANNOTATION = "environment";

const SOFTWARE = /swiftshader|llvmpipe|lavapipe|software|basic render/i;

/** True for a CPU implementation of WebGPU, whose results count as correctness only. */
export function isSoftwareAdapter(adapter: AdapterProbe): boolean {
  if (adapter.kind !== "adapter") return false;
  return (
    adapter.isFallbackAdapter ||
    [adapter.vendor, adapter.architecture, adapter.device, adapter.description].some((field) => SOFTWARE.test(field))
  );
}

export function describeAdapter(adapter: AdapterProbe): string {
  if (adapter.kind === "no-api") return "none (navigator.gpu is not available)";
  if (adapter.kind === "no-adapter") return "none (navigator.gpu is available, requestAdapter() gave no adapter)";
  const name = [adapter.vendor, adapter.architecture, adapter.device].filter(Boolean).join(" ") || "unnamed";
  const detail = adapter.description ? ` (${adapter.description})` : "";
  return isSoftwareAdapter(adapter)
    ? `software: ${name}${detail}, correctness only`
    : `hardware: ${name}${detail}`;
}

export function describeMode(headless: boolean, args: readonly string[] = []): string {
  return [headless ? "headless" : "headed", ...args].join(", ");
}

/** The outcome of one test as the summary needs it. */
export interface TestOutcome {
  project: string;
  title: string;
  status: "passed" | "failed" | "timedOut" | "skipped" | "interrupted";
  skipReason?: string;
}

export interface Summary {
  text: string;
  markdown: string;
}

const STATUS_LABEL: Record<TestOutcome["status"], string> = {
  passed: "passed",
  failed: "failed",
  timedOut: "timed out",
  skipped: "not run",
  interrupted: "interrupted",
};

function counts(outcomes: readonly TestOutcome[]): string {
  const tally = new Map<string, number>();
  for (const { status } of outcomes) tally.set(STATUS_LABEL[status], (tally.get(STATUS_LABEL[status]) ?? 0) + 1);
  return [...tally].map(([label, count]) => `${count} ${label}`).join(", ");
}

/** Summarises a run: per project the browser, mode, adapter and results, then every check that did not run. */
export function summarise(
  environments: ReadonlyMap<string, Environment>,
  outcomes: readonly TestOutcome[],
): Summary {
  const projects = [...new Set([...environments.keys(), ...outcomes.map(({ project }) => project)])];
  const notRun = outcomes.filter(({ status }) => status === "skipped");
  const software = [...environments.values()].some(({ adapter }) => isSoftwareAdapter(adapter));

  const text = ["Browser checks: environment and results"];
  const markdown = [
    "### Browser checks",
    "",
    "| Project | Browser | Mode | Adapter | Results |",
    "| --- | --- | --- | --- | --- |",
  ];
  for (const project of projects) {
    const environment = environments.get(project);
    const browser = environment?.browser ?? "unknown";
    const mode = environment?.mode ?? "unknown";
    const adapter = environment ? describeAdapter(environment.adapter) : "unknown";
    const results = counts(outcomes.filter((outcome) => outcome.project === project)) || "no checks";
    text.push(`  ${project}: ${browser} | ${mode} | adapter: ${adapter} | ${results}`);
    markdown.push(`| ${project} | ${browser} | ${mode} | ${adapter} | ${results} |`);
  }

  const notes: string[] = [];
  if (software) {
    notes.push("Checks on a software adapter show automated correctness only, never visual or device approval.");
  }
  if (notRun.length > 0) {
    notes.push(`Not run (${notRun.length}), not passed:`);
  }
  text.push(...notes.map((note) => `  ${note}`));
  for (const note of notes) markdown.push("", note);
  if (notRun.length > 0) markdown.push("");
  for (const { project, title, skipReason } of notRun) {
    const line = `${project} › ${title}: ${skipReason ?? "no reason given"}`;
    text.push(`    - ${line}`);
    markdown.push(`- ${line}`);
  }
  return { text: text.join("\n"), markdown: `${markdown.join("\n")}\n` };
}
