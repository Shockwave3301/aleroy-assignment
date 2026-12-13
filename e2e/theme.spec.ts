import { expect, test } from "./support";

test.describe("theme", () => {
  test("the stored dark theme applies before the session loads", async ({ page }) => {
    await page.addInitScript(() => window.localStorage.setItem("theme", "dark"));
    await page.route("**/api/v1/session", (route) => route.abort());
    await page.goto("/keys");

    await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(page.locator("html")).toContainClass("dark");
  });

  test("the console works when site storage is blocked", async ({ page }) => {
    // What a browser does when the user blocks cookies and site data.
    await page.addInitScript(() => {
      Object.defineProperty(window, "localStorage", {
        get() {
          throw new DOMException("The operation is insecure.", "SecurityError");
        },
      });
    });
    await page.goto("/keys");
    await expect(page.getByRole("heading", { level: 1, name: "API keys" })).toBeVisible();

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toContainClass("dark");
  });
});
