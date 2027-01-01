import { expect, test } from "./environment.ts";

// Each query, the page it must find, and that page's title as the search results show it. `result` is
// the text of the result where it does not repeat the query word for word.
const cases: { query: string; page: string; title: string; result?: RegExp }[] = [
  { query: "BrowserGame", page: "/ngne-docs/engine/api/browser-game", title: "BrowserGame" },
  { query: "Import and quantize", page: "/ngne-docs/sprite-editor/guide", title: "User guide" },
  { query: "Import a Tiled map", page: "/ngne-docs/tilemap-editor/guide", title: "User guide" },
  { query: "fixed-step", page: "/ngne-docs/engine/architecture", title: "Engine Architecture" },
  { query: "move a character", page: "/ngne-docs/get-started/first-project", title: "Your first project", result: /Move the character/ },
  { query: "black screen", page: "/ngne-docs/help", title: "Help" },
  { query: "export does not work", page: "/ngne-docs/help", title: "Help", result: /An export does not/ },
  { query: "compatibility", page: "/ngne-docs/engine/compatibility", title: "Compatibility" },
];

for (const { query, page: target, title, result } of cases) {
  test(`search finds "${query}"`, async ({ page }) => {
    await page.goto("/ngne-docs/");
    const box = page.getByRole("combobox", { name: "Search" }).or(page.getByRole("textbox", { name: "Search" }));
    await box.click();
    await box.fill(query);
    const option = page
      .getByRole("option")
      .filter({ hasText: result ?? new RegExp(query, "i") })
      .filter({ hasText: title });
    await expect(option.first()).toBeVisible();
    await option.first().click();
    await expect(page).toHaveURL(new RegExp(`${target}(#.*)?$`));
  });
}

test("tabbing past the search box while its index loads leaves focus where it went", async ({ page }) => {
  // Hold the index back until focus has moved on, as on a slow connection.
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/search-index*.json*", async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/ngne-docs/");
  const box = page.getByRole("combobox", { name: "Search" }).or(page.getByRole("textbox", { name: "Search" }));

  // Reach the search box with Tab only, which starts loading the index, then Tab past it.
  for (let presses = 0; presses < 20; presses++) {
    if (await box.evaluate((element) => element === document.activeElement)) break;
    await page.keyboard.press("Tab");
  }
  await expect(box).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(box).not.toBeFocused();
  const focused = await page.evaluate(() => document.activeElement?.outerHTML);

  // Once the index has loaded, the plugin makes the box a combobox and, in the same step, calls its
  // focus(). So when the role is there, the late focus() call has been made.
  const ready = page.getByRole("combobox", { name: "Search" });
  await expect(ready).toHaveCount(0);
  release();
  await expect(ready).toHaveCount(1);
  await expect(box).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement?.outerHTML)).toBe(focused);

  // Search still works once the user comes back to the box.
  await box.click();
  await box.fill("BrowserGame");
  await expect(page.getByRole("option").filter({ hasText: /BrowserGame/ }).first()).toBeVisible();
});

test("the search shortcut still focuses the box after focus has left it", async ({ page }) => {
  await page.goto("/ngne-docs/");
  const box = page.getByRole("combobox", { name: "Search" }).or(page.getByRole("textbox", { name: "Search" }));
  await box.click();
  await page.keyboard.press("Tab");
  await expect(box).not.toBeFocused();
  await page.keyboard.press("ControlOrMeta+k");
  await expect(box).toBeFocused();
});
