import { expect, test } from "./support";

test.describe("theme", () => {
  test("the stored dark theme applies before the session loads", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
    await page.route("**/api/v1/session", (route) => route.abort());
    await page.goto("/keys");

    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.locator("html")).toContainClass("dark");
  });
});
