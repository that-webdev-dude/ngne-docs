import { expect, requireAdapter, test, type Page } from "./environment.ts";
import { EXAMPLE_PAGES } from "./pages.ts";

// What the engine reports while a scene runs, and what the scene's alert shows of it. Dropped ticks
// are forced by the frame clock, not by machine load: with `slow` set, every frame is one second
// after the last, far more than the engine catches up in one frame, so it drops ticks and reports
// a notice each time.

interface Probe {
  slow: boolean;
  slowFrames: number;
  failFrame: boolean;
  device?: GPUDevice;
}

async function instrument(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const probe: Probe = { slow: false, slowFrames: 0, failFrame: false };
    (window as unknown as { probe: Probe }).probe = probe;

    let offset = 0;
    const request = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (callback) =>
      request((now) => {
        if (probe.slow) {
          offset += 1000;
          probe.slowFrames++;
        }
        callback(now + offset);
      });

    // The engine reads the pixel ratio once in every frame: throwing there fails the frame.
    const ratio = window.devicePixelRatio;
    Object.defineProperty(window, "devicePixelRatio", {
      get() {
        if (probe.failFrame) throw new Error("Frame failure");
        return ratio;
      },
    });

    if (!("GPUAdapter" in window)) return;
    const requestDevice = GPUAdapter.prototype.requestDevice;
    GPUAdapter.prototype.requestDevice = async function (descriptor) {
      probe.device = await requestDevice.call(this, descriptor);
      return probe.device;
    };
  });
}

/** Slows every frame from now on, and waits until ten slow frames have run. */
async function dropTicks(page: Page): Promise<void> {
  const slowFrames = () => page.evaluate(() => (window as unknown as { probe: Probe }).probe.slowFrames);
  const before = await slowFrames();
  await page.evaluate(() => {
    (window as unknown as { probe: Probe }).probe.slow = true;
  });
  await expect.poll(slowFrames, "slow frames run").toBeGreaterThan(before + 10);
}

/** Raises an uncaptured error on the scene's own device, as a failed WebGPU call does. */
async function raiseDeviceError(page: Page, message: string): Promise<void> {
  await page.evaluate((text) => {
    const { device } = (window as unknown as { probe: Probe }).probe;
    if (!device) throw new Error("The scene has no device");
    device.dispatchEvent(new GPUUncapturedErrorEvent("uncapturederror", { error: new GPUValidationError(text) }));
  }, message);
}

for (const target of EXAMPLE_PAGES) {
  test.describe(target.name, () => {
    test.beforeEach(async ({ page }, testInfo) => {
      await instrument(page);
      await page.goto(target.path);
      await requireAdapter(page, testInfo);
      await page.getByRole("button", { name: "Start" }).click();
      await expect(page.getByRole("status")).toHaveText(/running/);
    });

    test("with ticks dropped the scene keeps running and the alert stays empty", async ({ page }) => {
      await dropTicks(page);
      await expect(page.getByRole("alert")).toHaveText("");
      await expect(page.getByRole("status")).toHaveText(/running/);
      // The engine asks for another frame only while the game runs.
      await dropTicks(page);

      await page.getByRole("button", { name: "Stop" }).click();
      await expect(page.getByRole("status")).toHaveText(/stopped/);
      await expect(page.getByRole("alert")).toHaveText("");
    });

    test("an error stays in the alert when notices and other errors follow", async ({ page }) => {
      const alert = page.getByRole("alert");
      await raiseDeviceError(page, "First device error");
      await expect(alert).toHaveText("First device error");

      await dropTicks(page);
      await expect(alert).toHaveText("First device error");

      await raiseDeviceError(page, "Second device error");
      await expect(alert).toHaveText("First device error\nSecond device error");

      await page.evaluate(() => {
        (window as unknown as { probe: Probe }).probe.failFrame = true;
      });
      await expect(alert).toHaveText("First device error\nSecond device error\nFrame failure");
    });
  });
}
