import assert from "node:assert/strict";
import { test } from "node:test";
import {
  describeAdapter,
  describeMode,
  isSoftwareAdapter,
  summarise,
  type AdapterProbe,
  type Environment,
} from "./environment-summary.ts";

const adapter = (fields: Partial<Extract<AdapterProbe, { kind: "adapter" }>>): AdapterProbe => ({
  kind: "adapter",
  vendor: "",
  architecture: "",
  device: "",
  description: "",
  isFallbackAdapter: false,
  ...fields,
});

const hardware = adapter({ vendor: "nvidia", architecture: "ampere", description: "NVIDIA GeForce RTX 3060" });
const swiftshader = adapter({ vendor: "google", architecture: "swiftshader", description: "SwiftShader Device" });

test("a fallback adapter or a known CPU implementation is software", () => {
  assert.equal(isSoftwareAdapter(adapter({ vendor: "google", isFallbackAdapter: true })), true);
  assert.equal(isSoftwareAdapter(swiftshader), true);
  assert.equal(isSoftwareAdapter(adapter({ description: "llvmpipe (LLVM 19.1.1, 256 bits)" })), true);
  assert.equal(isSoftwareAdapter(hardware), false);
  assert.equal(isSoftwareAdapter({ kind: "no-adapter" }), false);
});

test("the adapter description says none, software or hardware", () => {
  assert.equal(describeAdapter({ kind: "no-api" }), "none (navigator.gpu is not available)");
  assert.match(describeAdapter({ kind: "no-adapter" }), /^none \(navigator\.gpu is available/);
  assert.equal(describeAdapter(swiftshader), "software: google swiftshader (SwiftShader Device), correctness only");
  assert.equal(describeAdapter(hardware), "hardware: nvidia ampere (NVIDIA GeForce RTX 3060)");
  assert.equal(describeAdapter(adapter({})), "hardware: unnamed");
});

test("the mode names headed or headless and the launch arguments", () => {
  assert.equal(describeMode(false), "headed");
  assert.equal(describeMode(true, ["--disable-gpu"]), "headless, --disable-gpu");
});

test("the summary lists each project's environment and reports skipped checks as not run", () => {
  const environments = new Map<string, Environment>([
    ["webgpu", { browser: "Google Chrome 147.0.0.0", mode: "headed", adapter: { kind: "no-adapter" } }],
    ["no-webgpu", { browser: "Google Chrome 147.0.0.0", mode: "headless, --disable-gpu", adapter: { kind: "no-adapter" } }],
  ]);
  const { text, markdown } = summarise(environments, [
    { project: "webgpu", title: "scene.spec.ts › runs", status: "skipped", skipReason: "no adapter" },
    { project: "webgpu", title: "search.spec.ts › finds", status: "passed" },
    { project: "no-webgpu", title: "fallback.spec.ts › image", status: "passed" },
  ]);
  assert.match(text, /webgpu: Google Chrome 147\.0\.0\.0 \| headed \| adapter: none .* \| 1 not run, 1 passed/);
  assert.match(text, /no-webgpu: .* \| headless, --disable-gpu \| .* \| 1 passed/);
  assert.match(text, /Not run \(1\), not passed:\n {4}- webgpu › scene\.spec\.ts › runs: no adapter/);
  assert.doesNotMatch(text, /software adapter/);
  assert.match(markdown, /^\| webgpu \| Google Chrome 147\.0\.0\.0 \| headed \| none .* \| 1 not run, 1 passed \|$/m);
  assert.match(markdown, /^- webgpu › scene\.spec\.ts › runs: no adapter$/m);
});

test("the summary labels a run on a software adapter as correctness only", () => {
  const environments = new Map<string, Environment>([
    ["webgpu", { browser: "Google Chrome 147.0.0.0", mode: "headed", adapter: swiftshader }],
  ]);
  const { text } = summarise(environments, [{ project: "webgpu", title: "scene.spec.ts › runs", status: "passed" }]);
  assert.match(text, /adapter: software: .*correctness only/);
  assert.match(text, /software adapter show automated correctness only, never visual or device approval/);
  assert.doesNotMatch(text, /Not run/);
});
