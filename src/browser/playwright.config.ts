// Browser checks of the built site in installed Google Chrome. Build first, then:
// npm run test:browser
// The "webgpu" project runs headed, so Chrome uses the machine's GPU; in CI or without a GPU it
// sees software WebGPU or none, which counts as correctness only. The "no-webgpu" project starts
// Chrome with --disable-gpu, which leaves navigator.gpu in place but gives no adapter.
// After the run, environment-reporter.ts prints each project's Chrome version, mode and adapter,
// and every check that did not run.
import os from "node:os";
import path from "node:path";
import { defineConfig } from "@playwright/test";

const PORT = 3100;

export default defineConfig({
  testDir: ".",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["./environment-reporter.ts"]],
  // Test output stays outside the repository.
  outputDir: path.join(os.tmpdir(), "ngne-docs-playwright"),
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    channel: "chrome",
    trace: "off",
  },
  webServer: {
    command: `node src/build/serve-build.ts ${PORT}`,
    cwd: "../..",
    url: `http://127.0.0.1:${PORT}/ngne-docs/`,
    reuseExistingServer: false,
  },
  projects: [
    {
      name: "webgpu",
      testMatch: ["scene.spec.ts", "scene-alert.spec.ts", "controllable-sprite.spec.ts", "connected-project.spec.ts", "search.spec.ts", "accessibility-scene.spec.ts"],
      use: { headless: false },
    },
    {
      name: "no-webgpu",
      testMatch: ["fallback.spec.ts", "navigation.spec.ts", "layouts.spec.ts", "diagrams.spec.ts", "downloads.spec.ts", "accessibility.spec.ts", "font.spec.ts"],
      use: { launchOptions: { args: ["--disable-gpu"] } },
    },
  ],
});
