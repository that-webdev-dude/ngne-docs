import { expect, test } from "./environment.ts";

// Each query, the page it must find, and that page's title as the search results show it.
const cases = [
  { query: "BrowserGame", page: "/ngne-docs/engine/api/browser-game", title: "BrowserGame" },
  { query: "Import and quantize", page: "/ngne-docs/sprite-editor/guide", title: "User guide" },
  { query: "fixed-step", page: "/ngne-docs/engine/architecture", title: "Engine Architecture" },
];

for (const { query, page: target, title } of cases) {
  test(`search finds "${query}"`, async ({ page }) => {
    await page.goto("/ngne-docs/");
    const box = page.getByRole("combobox", { name: "Search" }).or(page.getByRole("textbox", { name: "Search" }));
    await box.click();
    await box.fill(query);
    const option = page
      .getByRole("option")
      .filter({ hasText: new RegExp(query, "i") })
      .filter({ hasText: title });
    await expect(option.first()).toBeVisible();
    await option.first().click();
    await expect(page).toHaveURL(new RegExp(`${target}(#.*)?$`));
  });
}
