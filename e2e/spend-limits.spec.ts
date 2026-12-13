import { expect, keyRows, signInAs, test } from "./support";

const POLARFOX_ONLY = "Spend limits are on for Polarfox only";

test.describe("spend limits", () => {
  test("an owner sets a monthly limit", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "polarfox", POLARFOX_ONLY);
    await page.goto("/keys");
    await expect(page.getByRole("columnheader", { name: "Monthly limit" })).toBeVisible();
    await page.getByRole("button", { name: "Edit ci-runner" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Monthly spend limit").fill("250");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toBeHidden();
    const row = keyRows(page).filter({ hasText: "ci-runner" });
    await expect(row.getByRole("cell", { name: "$250.00", exact: true })).toBeVisible();
  });

  test("an owner removes a limit", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "polarfox", POLARFOX_ONLY);
    await page.goto("/keys");
    await page.getByRole("button", { name: "Edit data-team-notebooks" }).click();

    const dialog = page.getByRole("dialog");
    const limit = dialog.getByLabel("Monthly spend limit");
    await expect(limit).toHaveValue("$500.00");
    await limit.fill("");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toBeHidden();
    const row = keyRows(page).filter({ hasText: "data-team-notebooks" });
    await expect(row.getByRole("cell", { name: "No limit", exact: true })).toBeVisible();
  });

  test("shows limit errors under the field", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "polarfox", POLARFOX_ONLY);
    await page.goto("/keys");
    await page.getByRole("button", { name: "Edit data-team-notebooks" }).click();

    const dialog = page.getByRole("dialog");
    const limit = dialog.getByLabel("Monthly spend limit");
    await expect(dialog.getByText("Spent this month: $310.00.")).toBeVisible();

    await limit.fill("1.005");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Enter an amount like 250 or 250.50.");
    await expect(limit).toHaveAttribute("aria-invalid", "true");

    await limit.fill("300");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("alert")).toHaveText(
      "The limit can't be lower than what this key spent this month.",
    );
  });

  test("a user the API refuses a limit to can still rename", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "polarfox", POLARFOX_ONLY);
    // Admin has `keys_update`, but the API lets only owners change a limit (see docs/notes.md, backend questions).
    await signInAs(page, "u_adam");
    await page.goto("/keys");
    await page.getByRole("button", { name: "Edit ci-runner" }).click();

    const dialog = page.getByRole("dialog");
    const limit = dialog.getByLabel("Monthly spend limit");
    await limit.fill("250");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("You don't have permission to do this.");

    await limit.fill("");
    await dialog.getByLabel("Name").fill("ci-runner-linux");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("cell", { name: "ci-runner-linux", exact: true })).toBeVisible();
  });

  test("Brickyard shows no spend or limit", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "brickyard", "Polarfox has spend limits on");
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    await expect(page.getByRole("columnheader", { name: "Spent this month" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Monthly limit" })).toHaveCount(0);

    await page.getByRole("button", { name: "Edit ci-runner" }).click();
    await expect(page.getByRole("dialog").getByLabel("Name")).toBeVisible();
    await expect(page.getByRole("dialog").getByLabel("Monthly spend limit")).toHaveCount(0);
  });
});
