import { expect, keyRows, signInAs, test } from "./support";

// Role ids differ per brand; the console must follow the session's permissions.
const USERS = {
  polarfox: {
    full: { id: "u_adam", roleLabel: "Admin" },
    createOnly: { id: "u_dana", roleLabel: "Developer" },
    none: { id: "u_victor", roleLabel: "Viewer" },
  },
  brickyard: {
    full: { id: "u_marco", roleLabel: "Maintainer" },
    createOnly: { id: "u_mina", roleLabel: "Member" },
    none: { id: "u_arlo", roleLabel: "Auditor" },
  },
} as const;

type BrandName = keyof typeof USERS;

test.describe("permissions on API keys", () => {
  test("a non-owner with all key permissions creates and manages keys", async ({ page }, testInfo) => {
    const user = USERS[testInfo.project.name as BrandName].full;
    await signInAs(page, user.id);
    await page.goto("/keys");

    await expect(page.getByRole("banner").getByText(user.roleLabel, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Edit ci-runner" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Revoke ci-runner" })).toBeVisible();

    await page.getByRole("button", { name: "Create key" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await expect(dialog.getByRole("heading", { name: "Key created" })).toBeVisible();
  });

  test("a user who may only create keys sees no row actions", async ({ page }, testInfo) => {
    const user = USERS[testInfo.project.name as BrandName].createOnly;
    await signInAs(page, user.id);
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    await expect(page.getByRole("banner").getByText(user.roleLabel, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create key" })).toBeVisible();
    await expect(page.getByRole("columnheader", { name: "Actions" })).toHaveCount(0);
    await expect(keyRows(page).getByRole("button")).toHaveCount(0);
  });

  test("a user without key permissions can only look", async ({ page }, testInfo) => {
    const user = USERS[testInfo.project.name as BrandName].none;
    await signInAs(page, user.id);
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    await expect(page.getByRole("banner").getByText(user.roleLabel, { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Create key" })).toHaveCount(0);
    await expect(page.getByRole("columnheader", { name: "Actions" })).toHaveCount(0);
    await expect(keyRows(page).getByRole("button")).toHaveCount(0);
  });
});

test.describe("permissions on billing", () => {
  test("a user without billing_view sees no Billing link and gets no billing data", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "brickyard", "Brickyard has no Billing page");
    await signInAs(page, USERS.polarfox.full.id);
    await page.goto("/keys");

    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Usage" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Billing" })).toHaveCount(0);

    await page.goto("/billing");
    await expect(page.getByText("You don't have access to billing")).toBeVisible();
    await expect(page.getByText("Credit balance")).toHaveCount(0);
  });

  test("billing_view shows no Billing where the brand has none", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name === "polarfox", "Polarfox has a Billing page");
    await signInAs(page, "u_arlo");
    await page.goto("/billing");

    await expect(page).toHaveURL(/\/keys$/);
    const nav = page.getByRole("navigation", { name: "Main" });
    await expect(nav.getByRole("link", { name: "Usage" })).toBeVisible();
    await expect(nav.getByRole("link", { name: "Billing" })).toHaveCount(0);
  });
});
