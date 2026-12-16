// The browser checks' test function. Each worker asks a page of the build for a WebGPU adapter
// once, and every test records the browser, mode and adapter as an annotation, which
// environment-reporter.ts prints after the run.
import { test as base, expect, type Page, type TestInfo } from "@playwright/test";
import { describeMode, ENVIRONMENT_ANNOTATION, type AdapterProbe, type Environment } from "./environment-summary.ts";

export { expect, type Page } from "@playwright/test";

async function probeAdapter(): Promise<AdapterProbe> {
  if (!("gpu" in navigator)) return { kind: "no-api" };
  const adapter = await navigator.gpu.requestAdapter();
  if (!adapter) return { kind: "no-adapter" };
  const { vendor, architecture, device, description, isFallbackAdapter } = adapter.info;
  return { kind: "adapter", vendor, architecture, device, description, isFallbackAdapter: Boolean(isFallbackAdapter) };
}

export const test = base.extend<{ recordEnvironment: void }, { environment: Environment }>({
  environment: [
    async ({ browser, headless, launchOptions }, use, workerInfo) => {
      const page = await browser.newPage({ baseURL: workerInfo.project.use.baseURL });
      await page.goto("/ngne-docs/");
      const adapter = await page.evaluate(probeAdapter);
      await page.close();
      const channel = workerInfo.project.use.channel === "chrome" ? "Google Chrome" : browser.browserType().name();
      await use({
        browser: `${channel} ${browser.version()}`,
        mode: describeMode(headless, launchOptions.args),
        adapter,
      });
    },
    { scope: "worker" },
  ],
  recordEnvironment: [
    async ({ environment }, use, testInfo) => {
      testInfo.annotations.push({ type: ENVIRONMENT_ANNOTATION, description: JSON.stringify(environment) });
      await use();
    },
    { auto: true },
  ],
});

/**
 * Waits until React has hydrated the page. Docusaurus redraws every code block after hydration,
 * so an element found in one before then can be detached by the time it is measured.
 */
export async function waitForHydration(page: Page): Promise<void> {
  await expect(page.locator("html")).toHaveAttribute("data-has-hydrated", "true");
}

/**
 * Records the page's WebGPU adapter on the test and skips the test when there is none: the
 * no-webgpu project covers that case.
 */
export async function requireAdapter(page: Page, testInfo: TestInfo): Promise<void> {
  const adapter = await page.evaluate(async () => {
    const found = await navigator.gpu?.requestAdapter();
    if (!found) return null;
    const { vendor, architecture, isFallbackAdapter } = found.info;
    return { vendor, architecture, isFallbackAdapter };
  });
  testInfo.annotations.push({ type: "adapter", description: JSON.stringify(adapter) });
  test.skip(adapter === null, "This browser has no WebGPU adapter; the fallback project covers it");
}
