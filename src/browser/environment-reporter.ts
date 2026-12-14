// Prints, after the list reporter, the browser, mode and WebGPU adapter of each project and every
// check that did not run. In GitHub Actions it also writes them to the job summary.
import { appendFileSync } from "node:fs";
import type { FullResult, Reporter, TestCase, TestResult } from "@playwright/test/reporter";
import { ENVIRONMENT_ANNOTATION, summarise, type Environment, type TestOutcome } from "./environment-summary.ts";

export default class EnvironmentReporter implements Reporter {
  private readonly environments = new Map<string, Environment>();
  private readonly outcomes = new Map<string, TestOutcome>();

  onTestEnd(test: TestCase, result: TestResult): void {
    const project = test.parent.project()?.name ?? "default";
    const annotations = [...test.annotations, ...result.annotations];
    const environment = annotations.find(({ type }) => type === ENVIRONMENT_ANNOTATION)?.description;
    if (environment && !this.environments.has(project)) this.environments.set(project, JSON.parse(environment));
    // A retried test keeps its last outcome.
    this.outcomes.set(test.id, {
      project,
      title: test.titlePath().slice(2).join(" › "),
      status: result.status,
      skipReason: annotations.find(({ type }) => type === "skip")?.description,
    });
  }

  onEnd(_result: FullResult): void {
    const { text, markdown } = summarise(this.environments, [...this.outcomes.values()]);
    process.stdout.write(`\n${text}\n`);
    const jobSummary = process.env.GITHUB_STEP_SUMMARY;
    if (jobSummary) appendFileSync(jobSummary, markdown);
  }

  printsToStdio(): boolean {
    return true;
  }
}
