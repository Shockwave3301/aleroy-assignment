import type { Page } from "@playwright/test";
import { expect, keyRows, test } from "./support";

/** The first "Create key" request reaches the server, but the browser gets a network error. */
async function loseFirstCreateResponse(page: Page) {
  let lost = false;
  await page.route(
    (url) => url.pathname === "/api/v1/keys",
    async (route) => {
      if (lost || route.request().method() !== "POST") return route.fallback();
      lost = true;
      await route.fetch();
      await route.abort();
    },
  );
}

/** Holds the first matching request until `release()` is called, so its dialog stays in the submitting state. */
async function holdRequest(page: Page, method: string, matches: (url: URL) => boolean) {
  let release = () => {};
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  let held = false;
  await page.route(
    matches,
    async (route) => {
      if (held || route.request().method() !== method) return route.fallback();
      held = true;
      await released;
      await route.continue();
    },
  );
  return release;
}

test.describe("API keys", () => {
  test("shows the first page and loads the rest", async ({ page }) => {
    await page.goto("/keys");
    await expect(page.getByRole("heading", { level: 1, name: "API keys" })).toBeVisible();
    await expect(keyRows(page)).toHaveCount(10);

    await page.getByRole("button", { name: "Load more" }).click();
    await expect(keyRows(page)).toHaveCount(14);
    await expect(page.getByRole("button", { name: "Load more" })).toBeHidden();
  });

  test("Load more shows each key once after someone else creates a key", async ({ page, request }) => {
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    // Another member creates a key: every later row moves down one place.
    const response = await request.post("/api/v1/keys", {
      headers: { "idempotency-key": crypto.randomUUID() },
      data: { name: "reporting-job" },
    });
    expect(response.ok()).toBe(true);
    await page.getByRole("button", { name: "Load more" }).click();

    await expect(keyRows(page)).toHaveCount(14);
    await expect(page.getByRole("cell", { name: "mobile-app-production", exact: true })).toHaveCount(1);
  });

  test("keeps the loaded rows when Load more fails", async ({ page }) => {
    await page.route(
      (url) => url.pathname === "/api/v1/keys" && url.searchParams.has("cursor"),
      (route) => route.abort(),
      { times: 1 },
    );
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    await page.getByRole("button", { name: "Load more" }).click();
    await expect(page.getByRole("alert")).toHaveText("Can't reach the server. Check your connection.");
    await expect(keyRows(page)).toHaveCount(10);

    await page.getByRole("button", { name: "Load more" }).click();
    await expect(keyRows(page)).toHaveCount(14);
    await expect(page.getByRole("alert")).toBeHidden();
  });

  test("creates a key and shows the secret once", async ({ page }) => {
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();

    await expect(dialog.getByRole("heading", { name: "Key created" })).toBeVisible();
    await expect(dialog.locator("code")).toContainText("_live_");
    await dialog.getByRole("button", { name: "Done" }).click();

    await expect(keyRows(page).first()).toContainText("reporting-job");
  });

  test("tells the user when the browser refuses to copy the secret", async ({ page }) => {
    await page.addInitScript(() => {
      navigator.clipboard.writeText = () => Promise.reject(new DOMException("Write permission denied.", "NotAllowedError"));
    });
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await dialog.getByRole("button", { name: "Copy" }).click();

    await expect(dialog.getByRole("alert")).toHaveText("Couldn't copy. Select the key and copy it yourself.");
  });

  test("a retry after a lost response creates the key once", async ({ page }) => {
    await loseFirstCreateResponse(page);
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Can't reach the server. Check your connection.");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await dialog.getByRole("button", { name: "Done" }).click();

    await expect(page.getByRole("cell", { name: "reporting-job", exact: true })).toHaveCount(1);
  });

  test("a retry with another name after a lost response creates a key with that name", async ({ page }) => {
    await loseFirstCreateResponse(page);
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await expect(dialog.getByRole("alert")).toHaveText("Can't reach the server. Check your connection.");
    await dialog.getByLabel("Name").fill("reporting-job-eu");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await dialog.getByRole("button", { name: "Done" }).click();

    await expect(keyRows(page).first()).toContainText("reporting-job-eu");
  });

  test("the Create dialog stays open while the key is created, then shows the secret", async ({ page }) => {
    const release = await holdRequest(page, "POST", (url) => url.pathname === "/api/v1/keys");
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("reporting-job");
    await dialog.getByRole("button", { name: "Create key" }).click();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await expect(dialog.getByRole("button", { name: "Close" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await page.mouse.click(5, 5);
    await expect(dialog.getByRole("button", { name: "Creating…" })).toBeVisible();

    release();
    await expect(dialog.getByRole("heading", { name: "Key created" })).toBeVisible();
  });

  test("the Edit dialog stays open while it saves", async ({ page }) => {
    const release = await holdRequest(page, "PATCH", (url) => url.pathname.startsWith("/api/v1/keys/"));
    await page.goto("/keys");
    await page.getByRole("button", { name: "Edit ci-runner" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("ci-runner-linux");
    await dialog.getByRole("button", { name: "Save" }).click();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("button", { name: "Saving…" })).toBeVisible();

    release();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("cell", { name: "ci-runner-linux", exact: true })).toBeVisible();
  });

  test("a revoke can't be cancelled once it runs", async ({ page }) => {
    const release = await holdRequest(page, "POST", (url) => url.pathname.endsWith("/revoke"));
    await page.goto("/keys");
    await page.getByRole("button", { name: "Revoke ci-runner" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Revoke key" }).click();
    await expect(dialog.getByRole("button", { name: "Cancel" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog.getByRole("button", { name: "Revoking…" })).toBeVisible();

    release();
    await expect(dialog).toBeHidden();
    await expect(keyRows(page).filter({ hasText: "ci-runner" })).toContainText("Revoked");
  });

  test("rejects a name that an active key already has", async ({ page }) => {
    await page.goto("/keys");
    await page.getByRole("button", { name: "Create key" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("ci-runner");
    await dialog.getByRole("button", { name: "Create key" }).click();

    await expect(dialog.getByRole("alert")).toHaveText("An active key with this name already exists.");
  });

  test("renames a key", async ({ page }) => {
    await page.goto("/keys");
    await page.getByRole("button", { name: "Edit ci-runner" }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Name").fill("ci-runner-linux");
    await dialog.getByRole("button", { name: "Save" }).click();

    await expect(dialog).toBeHidden();
    await expect(page.getByRole("cell", { name: "ci-runner-linux", exact: true })).toBeVisible();
  });

  test("revokes a key", async ({ page }) => {
    await page.goto("/keys");
    await page.getByRole("button", { name: "Revoke ci-runner" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Revoke key" }).click();

    const row = keyRows(page).filter({ hasText: "ci-runner" });
    await expect(row).toContainText("Revoked");
    await expect(row.getByRole("button")).toHaveCount(0);
  });

  test("search narrows the list as you type", async ({ page }) => {
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);

    await page.getByRole("searchbox", { name: "Search keys" }).pressSequentially("ingest-eu-11", { delay: 40 });

    await expect(keyRows(page)).toHaveCount(1);
    await expect(page.getByRole("cell", { name: "ingest-eu-11", exact: true })).toBeVisible();
  });

  test("keeps the newest search result when an older response arrives last", async ({ page }) => {
    let releaseOldResponse = () => {};
    const oldResponseReleased = new Promise<void>((resolve) => {
      releaseOldResponse = resolve;
    });
    let markOldResponseDone = () => {};
    const oldResponseDone = new Promise<void>((resolve) => {
      markOldResponseDone = resolve;
    });

    // Holds the response for "ingest-eu-1" until the result for "ingest-eu-11" is on screen.
    await page.route(
      (url) => url.pathname === "/api/v1/keys" && url.searchParams.get("search") === "ingest-eu-1",
      async (route) => {
        const response = await route.fetch();
        await oldResponseReleased;
        // Fails when the app has already aborted this request.
        await route.fulfill({ response }).catch(() => undefined);
        markOldResponseDone();
      },
    );

    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);
    await page.getByRole("searchbox", { name: "Search keys" }).pressSequentially("ingest-eu-11", { delay: 40 });
    await expect(keyRows(page)).toHaveCount(1);

    releaseOldResponse();
    await oldResponseDone;

    await expect(keyRows(page)).toHaveCount(1);
    await expect(page.getByRole("cell", { name: "ingest-eu-11", exact: true })).toBeVisible();
  });

  test("Load more while a new search loads doesn't mix the two searches", async ({ page, request }) => {
    // 16 new keys + 14 seed keys: three pages, newest first.
    const created = Array.from({ length: 16 }, (_, index) => `batch-${String(16 - index).padStart(2, "0")}`);
    for (const name of [...created].reverse()) {
      const response = await request.post("/api/v1/keys", {
        headers: { "idempotency-key": crypto.randomUUID() },
        data: { name },
      });
      expect(response.ok()).toBe(true);
    }
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);
    await page.getByRole("button", { name: "Load more" }).click();
    await expect(keyRows(page)).toHaveCount(20);

    // Every key name has a "-", so this search lists the same 30 keys from page 1 again.
    const isDashSearch = (url: URL, withCursor: boolean) =>
      url.pathname === "/api/v1/keys" &&
      url.searchParams.get("search") === "-" &&
      url.searchParams.has("cursor") === withCursor;
    const releaseSearch = await holdRequest(page, "GET", (url) => isDashSearch(url, false));
    const releaseMixedPage = await holdRequest(page, "GET", (url) => isDashSearch(url, true));
    await page.getByRole("searchbox", { name: "Search keys" }).fill("-");
    await page.getByRole("button", { name: "Load more" }).click();
    releaseSearch();
    await expect(keyRows(page)).toHaveCount(10);
    releaseMixedPage();

    await page.getByRole("button", { name: "Load more" }).click();
    await expect(page.locator("tbody tr td:first-child")).toHaveText([
      ...created,
      "ingest-eu-11",
      "ingest-eu-10",
      "support-chatbot",
      "ingest-us-1",
    ]);
  });

  test("search takes at most 40 characters, the API limit", async ({ page }) => {
    await page.goto("/keys");
    const search = page.getByRole("searchbox", { name: "Search keys" });
    await search.fill("x".repeat(45));

    await expect(search).toHaveValue("x".repeat(40));
  });

  test("tells the user when nothing matches", async ({ page }) => {
    await page.goto("/keys");
    await expect(keyRows(page)).toHaveCount(10);
    await page.getByRole("searchbox", { name: "Search keys" }).fill("does-not-exist");

    await expect(page.getByText("No keys match “does-not-exist”")).toBeVisible();
  });
});
