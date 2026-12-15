# Notes

For each ticket: the cause, how we found it and how we checked it. Then decisions, questions for product
and backend, and next steps. Written while we worked.
AI mistakes are in `ai-log.md`. Flaky test numbers are in `flake-runs.md`.

## DEV-103 · Flaky e2e test: keys search

**Cause.** `useKeys` used every `/v1/keys` response in the order it arrived. The mock delay is random (60–300 ms).

- Search: each keystroke sent a request, and none was cancelled.
  A late `ingest-eu-1` response (3 rows) replaced the `ingest-eu-11` response (1 row).
- First page: in dev, StrictMode loads it two times. The late copy reset the list to 10 rows after "Load more".
- `loadMore`: it added pages of an old search. It also lost renames made while it loaded.

**Fix** (`use-keys.ts`):

- Each search or reload gets one `AbortController`. The effect cleanup aborts it.
- `loadMore` uses the same signal and adds rows with a functional update.
- The handlers check `signal.aborted`. Why: an abort while `request()` reads the body gives `null`, not an error.

**How found.** We read `use-keys.ts` and the mock latency. The test failures matched (`flake-runs.md`).

**Where the ticket was wrong.** CI is not slow. A timeout or a retry hides a bug that users hit when they type fast.

**How checked** (`flake-runs.md`):

- A new regression test holds the `ingest-eu-1` response with `page.route`.
  Before the fix: 20 of 20 runs failed. After: 20 of 20 passed.
- Both flaky tests, 30 runs per brand: 12 of 120 failed before, 0 of 120 after.

## DEV-101 · Admin can't create an API key

**Cause.** `types.ts` was written from contract v1.4. It had no `permissions` and no `role_label`.
So the app checked role ids, and the contract forbids that:

- Keys page: Create for `owner` only. Rename and Revoke for `owner` or `admin`.
- Billing page: `owner` only.
- Badges: `roleLabel()` knew only the Polarfox ids, so Brickyard showed the raw id `maintainer`.

**Fix.** The types now follow v1.7.0. Each action checks its permission:

| Action       | Permission     |
| ------------ | -------------- |
| Create key   | `keys_create`  |
| Rename key   | `keys_update`  |
| Revoke key   | `keys_revoke`  |
| Billing page | `billing_view` |

Badges show `role_label`. `src/lib/roles.ts` is deleted.

**How found.** The contract text for `Session.role`. `/v1/session` for all 8 demo users (with curl).
The role checks in the code.

**Where the ticket was wrong:**

- It is not a one-line fix. With `admin` added, 3 more users still can't create keys:
  Dana (Developer), Mina (Member) and Marco (Maintainer; he also had no Rename or Revoke).
- QA checked Polarfox only. Brickyard has other role ids, so no non-owner there had any key actions.

**Brands.** The same change on both brands. It reads the session, so it needs no brand flag.

**How checked.** `e2e/permissions.spec.ts` on both brands: users with all permissions, with create only,
and with none. Also Billing as Admin. It runs in the final `npm run check`.

## DEV-102 · Spend limit per key

**What we built** (Polarfox only; the flag `features.spendLimits` is off on Brickyard):

- The "Rename" dialog is now "Edit key". It has the name and a "Monthly spend limit".
  Empty means no limit. A hint shows this month's spend.
- The keys table has two new columns: "Spent this month" and "Monthly limit" ("No limit" for `null`).
- PATCH sends only the changed fields. If nothing changed, it sends no request (contract: `minProperties: 1`).

**Where the ticket was wrong:**

- "Per day or per month": the contract has a monthly limit only. That is a backend gap (backend question 9).
- "The API is ready": `types.ts` didn't have the fields, and the mock is different from the contract
  (backend questions 1–3).

**How found.** Contract: `UpdateKeyRequest` and `ApiKey`. Mock: `PATCH /v1/keys/{id}`.
The mock checks the limit permission each time `monthly_limit_nano` is in the body, even if the value didn't change.
If we sent it on every save, renames would fail for Polarfox Admin and on Brickyard.
That is why we send only the changed fields.

**How checked:**

- Unit tests for `parseUsdToNano` and the new error texts.
- `e2e/spend-limits.spec.ts`: set and remove a limit, format and below-spend errors,
  Admin can't set a limit but can rename, Brickyard hides it all.
- `npm run check` passed: 17 unit tests; e2e 34 passed, 6 skipped by brand.
- Browser (2026-12-14): both brands, light and dark, 1440 and 390 px.
  On phones the table scrolls sideways and the dialog fits. Field errors are readable in both themes.
  Brickyard has no new columns and no limit field.

## Fixes outside the tickets

### Bugs

- **A Load more error cleared the list** (`use-keys.ts`)
  - Problem: a failed page replaced all rows with the error. "Try again" then reloaded page 1.
  - Fix: the rows stay. The error shows above "Load more", and the same button retries.
  - Found: by reading `loadMore`.
  - Checked: e2e `keeps the loaded rows when Load more fails` (the test aborts the cursor request).
- **The idempotency key stayed after a name change** (`create-key-dialog.tsx`)
  - Problem: the response was lost, and the user changed the name and tried again.
    The retry used the same key, so the API returned the first key with the old name.
  - Fix: the key belongs to the name that was sent. A new name gets a new key.
  - Found: by reading `submit` and the contract (`IdempotencyKey`: a new attempt needs a new key).
  - Checked: e2e on both brands. After a lost response, the same name creates one key.
    Another name creates a key with that name.
- **Copy failed silently** (`copy-button.tsx`)
  - Problem: the browser can refuse `clipboard.writeText` (no permission, or the page is not secure).
    This was an unhandled rejection, on the only screen that shows the secret.
  - Fix: the dialog shows a message. A click on the key selects all of it.
  - Found: by reading `CopyButton`.
  - Checked: e2e makes `writeText` reject and expects the message.
- **The theme was applied late** (`use-theme.ts`, `main.tsx`)
  - Problem: only `AppShell` set `.dark`, and it mounts after `/v1/session`.
    So the loading and error screens were always light.
  - Fix: `main.tsx` sets the class before the first render.
  - Found: `.dark` was set in one place only.
  - Checked: e2e `theme.spec.ts` (dark theme stored, session request aborted).
- **Search had no length limit** (`keys-page.tsx`)
  - Problem: the contract sets the `search` max length to 40. A longer search breaks the contract.
    The mock returns 200 with no rows (backend question 7).
  - Fix: the field accepts 40 characters, typed or pasted.
  - Found: contract `listKeys`.
  - Checked: e2e enters 45 characters and expects 40.
- **Dialogs closed while their request ran** (`ui/dialog.tsx` and the three key dialogs)
  - Problem: during "Creating…", Cancel, Escape, a click outside and the close button all closed the dialog.
    The key was created, but the user never saw its secret. Cancel during "Revoking…" still revoked the key.
  - Fix: `Dialog` takes a `busy` prop. While a request runs, nothing closes the dialog and Cancel is disabled.
  - Found: a second AI review pass. Confirmed in the dialogs (`onOpenChange={onClose}` while submitting).
  - Checked: e2e holds each request. The Create, Edit and Revoke dialogs stay open, then finish.
- **Load more mixed two searches** (`use-keys.ts`)
  - Problem: while a new search loaded, "Load more" sent it with the old list's cursor.
    The result: page 1 of the new search, then rows 21–30. Rows 11–20 never showed.
  - Fix: the ready state keeps its search. Load more runs only when it matches the search box.
  - Found: a second AI review pass. Confirmed in `loadMore`.
  - Checked: e2e with 30 keys holds both responses in the bad order. The list ends in the right order.
- **A duplicate row after someone else created a key** (`use-keys.ts`)
  - Problem: the mock's cursor is an offset. A key created between two pages moved `mobile-app-production`
    onto page 2 too. It showed two times, with a React duplicate-key error.
  - Fix: Load more skips keys that are already in the list (`appendNewKeys`).
    The new key shows after a reload (backend question 8).
  - Found: a second AI review pass. Confirmed in the mock's cursor.
  - Checked: unit tests. e2e creates a key between two pages.
- **A blank page when site storage was blocked** (`use-theme.ts`)
  - Problem: when cookies and site data are blocked, any `localStorage` access throws.
    `initialTheme()` read it without a guard before the first render, and the effect wrote to it.
    The result was a blank page.
  - Fix: both are caught. The theme follows the system, and a toggle lasts until a reload.
  - Found: a second AI review pass. Before, the page went blank after the session loaded.
    The theme fix above made it blank from the start.
  - Checked: e2e makes `localStorage` throw. The keys page loads and the theme toggles.
- **The Billing link showed without `billing_view`** (`app-shell.tsx`)
  - Problem: DEV-101 gated the Billing page, but not its nav link.
    Adam, Dana and Victor saw "Billing" and got "no access".
  - Fix: the link needs the brand feature and `billing_view`.
  - Found: backlog review.
  - Checked: e2e. Adam has no link, and `/billing` still says no access.
    Arlo (Brickyard, has `billing_view`) has no link, and `/billing` goes to `/keys`.
- **The dialog overlay made the page lighter in dark mode** (`ui/dialog.tsx`, `index.css`)
  - Problem: the overlay was `bg-foreground/40`, and in dark mode the foreground is near white.
  - Fix: a new token `--overlay`. Light mode keeps the old value. Dark mode is black at 60%.
  - Found: the DEV-102 browser check.
  - Checked: browser, both brands, light and dark.

### Polish

- **The dialog "Close" label was inline** (`ui/dialog.tsx`)
  - Fix: moved it to a `copy` object. Removed the `closeLabel` prop that nothing used.
  - Found: backlog review.
  - Checked: e2e finds the button by "Close".
- **The sidebar cut the Brickyard console name** ("Brickyard Developer …" at `md:w-60`)
  - Fix: the name wraps, balanced over two lines.
  - Found: browser check.
  - Checked: browser, both brands, light and dark, desktop and 390 px.
- **Model names wrapped in the Usage table** (`usage-page.tsx`)
  - Fix: `whitespace-nowrap` keeps each name (for example `atlas-large`) on one line, like the Date column.
  - Found: browser check.
  - Checked: browser, both brands, light and dark.

---

## Decisions

| Date       | Decision | Why | By |
| ---------- | -------- | --- | -- |
| 2026-12-13 | Order: DEV-103, DEV-101, DEV-102 | e2e results are not reliable until the race is fixed. DEV-101 adds types that DEV-102 needs. | Shakhbulat |
| 2026-12-13 | New code follows the repo's style | The diff stays consistent. | Shakhbulat |
| 2026-12-13 | DEV-103: run `keys.spec.ts` during the ticket (an exception to AGENTS.md §0.3) | The "before" numbers need the code without the fix. | Shakhbulat |
| 2026-12-13 | DEV-103: no debounce | The abort makes the result correct. A debounce only saves requests. | Shakhbulat |
| 2026-12-13 | DEV-101: check `permissions` only, no brand flag | The contract forbids role ids. The session says what the user can do. | Shakhbulat |
| 2026-12-13 | DEV-102: monthly limit only. Ask product about "daily" (replaced on 2026-12-14, see below). | The contract has `monthly_limit_nano` only. | Shakhbulat |
| 2026-12-13 | DEV-102: every user with `keys_update` sees the limit field. `forbidden` shows under it. | The contract says `keys_update` covers limits. | Shakhbulat |
| 2026-12-13 | DEV-102: Brickyard hides the field and the columns | The ticket says Polarfox only. | Shakhbulat |
| 2026-12-13 | DEV-102: "Rename" becomes "Edit" on both brands | The dialog now edits more than the name. No brand branch. | Shakhbulat |
| 2026-12-13 | DEV-102: the input accepts `$` and `1,000`. The client checks the format, the server checks the range. | The prefill reuses `formatNanoUsd`. The range has one source. | Shakhbulat |
| 2026-12-14 | Load more error: text above the button, and the same button retries | One control. No second "Try again" button. | Shakhbulat |
| 2026-12-14 | Create key: a new Idempotency-Key when the name changes | The body changed, so it is a new request. Cost: if the lost request did arrive, there is an extra key. It shows in the list and the user can revoke it. | Shakhbulat |
| 2026-12-14 | Theme: set it in `main.tsx`, not in an inline script in `index.html` | It reuses `initialTheme()` and its checks. Not solved: the blank page before the JS runs is still light. | Shakhbulat |
| 2026-12-14 | Dialogs can't close while a request runs | A closed Create dialog loses the secret. A sent request can't be cancelled. Cost: a stalled request keeps the dialog open until the browser gives up (a reload works). | Shakhbulat |
| 2026-12-14 | Load more does nothing while a newer search loads | The old cursor can't page the new search. The new results come with their own Load more. | Shakhbulat |
| 2026-12-14 | Blocked storage: a `try` in `use-theme.ts`, like `getDemoUserId` | The smallest change. The other option: one storage helper in `src/lib` for the theme and the demo user. | Shakhbulat |
| 2026-12-14 | Backlog P2: fix 4 items, list the rest in "What we would do next" | The README prefers less work that is verified. The 4 items are visible to users or a permission gap. | Shakhbulat |
| 2026-12-14 | Sidebar: wrap the console name, don't make the sidebar wider | Wrapping works for a name of any length. A wider sidebar fits only this name. | Shakhbulat |
| 2026-12-14 | DEV-102: daily limits are a backend gap, not a product question | The ticket requires a limit per day or per month. The API has monthly only, so backend must add daily (backend question 9). | Shakhbulat |

## Questions for backend

We report these and don't fix them: the backend belongs to another team.
Each question says what the frontend does now, and what changes after an answer.

1. **`limit_below_spend` is not in the contract.** PATCH `/v1/keys/{id}` returns 422 `limit_below_spend`
   when the limit is below the spend.
   - Now: we map the code and show it under the limit field.
   - After: add it to the contract. No frontend change.
2. **Who can set a spend limit?** The contract says `keys_update` covers spend limits.
   The mock allows owners only; other users get 403 `forbidden`.
   So Polarfox Admin has `keys_update` but can't set a limit, and the session doesn't say so.
   - Now: every user with `keys_update` sees the field, and `forbidden` shows under it.
     The Admin test in `e2e/spend-limits.spec.ts` follows the mock.
   - After, with a new permission: gate the field on it (one line in `edit-key-dialog.tsx`) and update the test.
     If the mock changes to match the contract: only the test changes.
3. **Is the spend limit feature on for a provider?** The API doesn't say. Only the `feature_not_enabled` error tells.
   - Now: the brand flag `features.spendLimits` (on for Polarfox, off for Brickyard).
   - After: read it from the API and delete the flag.
4. **`not_found` (404) and `internal` (500) are not in the contract's code list.**
   - Now: both show the fallback "Something went wrong. Try again."
   - After: add text only for codes that a customer can act on.
5. **Key names are unique, and case does not count.** The contract doesn't say so.
   - Now: the server returns `key_name_taken`, and we show its text.
   - After: contract text only. No frontend change.
6. **A used Idempotency-Key with a different name.** POST `/v1/keys` returns the first key (201) with the old name.
   Common practice (the IETF Idempotency-Key draft) rejects a changed body with 422.
   - Now: the console sends a new key when the name changes.
   - After, if the API returns 422 on a mismatch: no frontend change. Add a text if users can see the code.
7. **A search longer than 40 characters.** The contract says max 40. The mock returns 200 with no rows.
   What does the real API return? If it returns `validation_failed`, the console shows "Check the highlighted fields."
   - Now: the search field stops at 40 characters, so the console never sends more.
   - After: no frontend change.
8. **Is the list cursor stable?** In the mock, `next_cursor` on GET `/v1/keys` is an offset.
   A key created between two pages moves the list: page 2 repeats the last row of page 1, and the new key is on no page.
   - Now: Load more skips keys that are already in the list. The new key shows after a reload.
   - After, with a stable cursor (for example, the last `created_at` + `id`): no frontend change.
9. **Daily spend limits are missing.** The ticket requires a limit per day or per month.
   The contract has a monthly limit only (`monthly_limit_nano`).
   - Now: the console offers a monthly limit only.
   - After: backend adds a daily limit to `ApiKey` and `UpdateKeyRequest`. We add it to the Edit dialog and the keys table.

## Questions for product

1. Should Brickyard show "Spent this month" before it turns on limits?
2. What should the console show when a key is near its limit, or reaches it?

---

## What we would do next

- Generate `types.ts` from the contract and check it in CI. The types fell behind: v1.4 against v1.7.0.
- A data-fetching library (for example TanStack Query). `useKeys` builds its own cancel, cache and paging.
- Theme: an inline script in `index.html`, so there is no light flash before the JS loads.
- Theme: store it only when the user toggles it. Now the first visit stores the system theme,
  so later system changes are ignored.
- Keys page:
  - Put the search in the URL.
  - Show a hint while a new search loads. The old results stay until then.
  - Add a busy label to "Load more".
  - Show full key names. `max-w-56 truncate` cuts long ones, and there is no `title`.
  - Reload the list after `key_not_found` or `key_revoked`, so the stale row goes away.
  - Show `key_name_taken` under the Name field with `aria-invalid`, not under the form.
  - Move focus after a revoke. Now it drops to `<body>` because the Revoke button is gone.
  - Add a text for `idempotency_key_required`. Users can't get it: the console always sends the header.
- A page title for each screen. Announce route changes to screen readers.
- An error boundary. Now one render error blanks the app (seen: a 200 response with an HTML body on Usage).
- Demo user: an unknown stored id gives 401 on every load. Clear it on `unauthenticated`.
  The select (`max-w-44`) cuts long names in Brickyard's Georgia font.
- Fonts (a brand decision): Polarfox names Inter but never loads it (no `@font-face`), so it shows the system font.
  Brickyard's Georgia has no tabular figures, so the Usage numbers don't line up.
- Tests: a 390 px Playwright project for each brand (CI checks desktop only). Dark mode: toggle, then reload.
