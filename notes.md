# Notes for the review call

Follows the call agenda in `README.md`. Filled in while working.
AI mistakes: `ai-log.md`. Flaky test numbers: `flake-runs.md`.

## DEV-103 · Flaky e2e: keys search

- Cause: `useKeys` applied every `/v1/keys` response in arrival order (mock delay 60–300 ms).
  - Search: a request per keystroke, none cancelled. Late `ingest-eu-1` (3 rows) replaced `ingest-eu-11` (1 row).
  - First page: StrictMode loads it twice in dev. The late copy reset the list to 10 rows after "Load more".
  - `loadMore`: appended pages of an old search; dropped renames made while it loaded.
- Fix (`use-keys.ts`): one `AbortController` per search or reload, aborted on cleanup. `loadMore` shares its signal
  and appends with a functional update. Handlers check `signal.aborted`: abort mid-body makes `request()` return `null`.
- How found: read `use-keys.ts` and the mock latency; the failures matched (`flake-runs.md`).
- Where the ticket was wrong: not slow CI. A timeout or retry hides a bug users hit when typing fast.
- How checked (`flake-runs.md`):
  - New regression test holds the `ingest-eu-1` response with `page.route`: 20/20 failed before, 20/20 passed after.
  - Both flaky tests, 30 runs per brand: 12/120 failed before, 0/120 after.

## DEV-101 · Admin can't create an API key

- Cause: `types.ts` was written from contract v1.4, without `permissions` and `role_label`.
  So the app branched on role ids, which the contract forbids:
  - Keys: Create for `owner` only; Rename/Revoke for `owner` or `admin`.
  - Billing: `owner` only. Badges: `roleLabel()` knew Polarfox ids only (Brickyard showed `maintainer`).
- Fix: types per v1.7.0. Create ← `keys_create`, Rename ← `keys_update`, Revoke ← `keys_revoke`,
  Billing ← `billing_view`. Badges show `role_label`. `src/lib/roles.ts` deleted.
- How found: contract `Session.role` text; `/v1/session` for all 8 demo users (curl); role checks in code.
- Where the ticket was wrong:
  - Not a one-line fix. Adding `admin` leaves 3 more users blocked from creating keys:
    Dana (Developer), Mina (Member), Marco (Maintainer, also no Rename/Revoke).
  - Checked on Polarfox only. Brickyard role ids differ, so every non-owner there had no key actions.
- Same change on both brands: it reads the session, no brand flag.
- How checked: `e2e/permissions.spec.ts`, both brands: full, create-only and no-permission users; Billing as Admin.
  Runs in the final `npm run check`.

## DEV-102 · Spend limit per key

- What we built (Polarfox; flag `features.spendLimits`, off on Brickyard):
  - "Edit key" dialog (was "Rename"): name and "Monthly spend limit". Empty = no limit. Hint shows this month's spend.
  - Keys table: "Spent this month" and "Monthly limit" ("No limit" for `null`).
  - PATCH sends changed fields only; nothing changed = no request (contract: `minProperties: 1`).
- Where the ticket was wrong:
  - "Per day or per month": the contract has a monthly limit only.
  - "The API is ready": `types.ts` lacked the fields; the mock differs from the contract (backend questions 1–3).
- How found: contract `UpdateKeyRequest`, `ApiKey`; mock `PATCH /v1/keys/{id}`.
  The mock checks limit rights whenever `monthly_limit_nano` is in the body, even unchanged.
  Sending it on every save would break renames for Polarfox Admin and on Brickyard. Hence changed fields only.
- How checked: unit tests for `parseUsdToNano` and the new error texts; `e2e/spend-limits.spec.ts`
  (set, remove, format and below-spend errors, Admin refused but can rename, Brickyard hidden).
  `npm run check` green: 17 unit tests; e2e 34 passed, 6 skipped by brand.
  Browser (2026-12-14): both brands, light and dark, 1440 and 390 px. Table scrolls sideways on phones;
  dialog fits; field errors readable in both themes; Brickyard has no columns and no limit field.

## Fixes outside the tickets

(One line each: what, how found, how checked.)

- **Load more error wiped the list** (`use-keys.ts`). A failed page replaced all rows with the page error;
  "Try again" reloaded page 1. Now the rows stay, the error shows above "Load more", and the button retries.
  Found: reading `loadMore`. Checked: e2e `keeps the loaded rows when Load more fails` (aborts the cursor request).
- **Idempotency key kept after a name change** (`create-key-dialog.tsx`). After a lost response, a retry with
  an edited name reused the key; the API returned the first key, old name. Now the key belongs to the name sent.
  Found: reading `submit` and the contract (`IdempotencyKey`: new attempt, new key). Checked: e2e, both brands:
  same name after a lost response creates one key; another name creates a key with that name.
- **Copy failed silently** (`copy-button.tsx`). A refused `clipboard.writeText` (no permission, page not secure)
  was an unhandled rejection, on the only screen with the secret. Now the dialog says so; a click on the key selects it all.
  Found: reading `CopyButton`. Checked: e2e stubs `writeText` to reject and expects the message.
- **Theme applied late** (`use-theme.ts`, `main.tsx`). Only `AppShell` set `.dark`, and it mounts after `/v1/session`,
  so the loading and error screens were always light. Now `main.tsx` sets the class before the first render.
  Found: `.dark` is set in one place. Checked: e2e `theme.spec.ts` (stored dark theme, session request aborted).
- **Search had no length limit** (`keys-page.tsx`). Contract: `search` maxLength 40. A longer search breaks the contract;
  the mock answers 200 with no rows (backend question 7). Now the field takes 40 characters, typed or pasted.
  Found: contract `listKeys`. Checked: e2e fills 45 characters and expects 40.
- **Dialogs closed while their request ran** (`ui/dialog.tsx`, the three key dialogs). Cancel, Escape, a click outside
  and the close button worked during "Creating…": the key was created, its secret never shown. Cancel during "Revoking…"
  still revoked. Now `Dialog` takes `busy`: while a request runs, nothing closes it and Cancel is disabled.
  Found: a second AI review pass; confirmed in the dialogs (`onOpenChange={onClose}` while submitting).
  Checked: e2e holds each request: Create, Edit and Revoke stay open, then finish.
- **Load more mixed two searches** (`use-keys.ts`). While a new search loaded, "Load more" sent it with the old list's
  cursor: page 1 of the new search, then rows 21–30; rows 11–20 never showed. Now the ready state keeps its search,
  and Load more runs only when it matches the search box. Found: a second AI review pass; confirmed in `loadMore`.
  Checked: e2e with 30 keys holds both responses in the bad order; the list ends in the right order.
- **Duplicate row after someone else created a key** (`use-keys.ts`). The mock's cursor is an offset, so a key created
  between two pages moved `mobile-app-production` onto page 2 as well: shown twice, React duplicate-key error.
  Now Load more skips keys already in the list (`appendNewKeys`). The new key shows after a reload (backend question 8).
  Found: a second AI review pass; confirmed in the mock's cursor. Checked: unit tests; e2e creates a key between pages.
- **Blank page when site storage was blocked** (`use-theme.ts`). With cookies and site data blocked, any `localStorage`
  access throws. `initialTheme()` read it unguarded before the first render, and the effect wrote it: blank page.
  Now both are caught; the theme follows the system and a toggle lasts until reload.
  Found: a second AI review pass. Blank after the session loaded; the theme fix above made it blank from the start.
  Checked: e2e makes `localStorage` throw: the keys page loads and the theme toggles.

---

## Decisions

| Date | Decision | Why | By |
| ---- | -------- | --- | -- |
| 2026-12-13 | Order: DEV-103, DEV-101, DEV-102 | e2e unreliable until the race is fixed; DEV-101 adds types DEV-102 needs | candidate |
| 2026-12-13 | New code follows the repo's style | consistent diff | candidate |
| 2026-12-13 | DEV-103: run `keys.spec.ts` during the ticket (exception to AGENTS.md §0.3) | "before" numbers need the unfixed code | candidate |
| 2026-12-13 | DEV-103: no debounce | aborting fixes correctness; debounce only saves requests | candidate |
| 2026-12-13 | DEV-101: gate on `permissions` only, no brand flag | contract forbids role ids; behaviour comes from the session | candidate |
| 2026-12-13 | DEV-102: monthly limit only; "daily" asked of product | contract has `monthly_limit_nano` only | candidate |
| 2026-12-13 | DEV-102: limit field for every `keys_update` holder; `forbidden` under the field | contract: `keys_update` covers limits | candidate |
| 2026-12-13 | DEV-102: Brickyard hides field and columns | ticket: Polarfox only | candidate |
| 2026-12-13 | DEV-102: "Rename" → "Edit" on both brands | dialog now edits more than the name; no brand branch | candidate |
| 2026-12-13 | DEV-102: input takes `$` and `1,000`; client checks format, server checks range | prefill reuses `formatNanoUsd`; one source for the range | candidate |
| 2026-12-14 | Load more error: text above the button; the same button retries | one control; no second "Try again" | candidate |
| 2026-12-14 | Create key: new Idempotency-Key when the name changes | the body changed, so it's a new request. Cost: if the lost request did arrive, an extra key exists; it's in the list and can be revoked | candidate |
| 2026-12-14 | Theme: set in `main.tsx`, not an inline script in `index.html` | reuses `initialTheme()` and its checks. Left: the blank page before the JS runs is still light | candidate |
| 2026-12-14 | Dialogs: no closing while a request runs | a closed Create dialog loses the secret; a sent request can't be cancelled. Cost: a stalled request keeps the dialog open until the browser gives up (reload works) | candidate |
| 2026-12-14 | Load more does nothing while a newer search loads | the old cursor can't page the new search; the new results come with their own Load more | candidate |
| 2026-12-14 | Blocked storage: `try` in `use-theme.ts`, like `getDemoUserId` | smallest change. Other option: one storage helper in `src/lib` for theme and demo user | candidate |

## Questions for backend

Reported, not fixed: the backend is another team's. Each: what the frontend does now, what changes once answered.

1. PATCH `/v1/keys/{id}` returns 422 `limit_below_spend` (limit below spend). Not in the contract.
   - Now: mapped by code, shown under the limit field.
   - Then: add it to the contract. No frontend change.
2. Contract: `keys_update` covers spend limits. Mock: owners only, else 403 `forbidden`.
   Polarfox Admin has `keys_update` but can't set a limit. The session doesn't say so.
   - Now: field shown to every `keys_update` holder; `forbidden` shown under it.
     The Admin test in `e2e/spend-limits.spec.ts` follows the mock.
   - Then, new permission: gate the field on it (one line in `edit-key-dialog.tsx`), update the test.
     Mock follows the contract: only the test changes.
3. The API doesn't say if spend limits are on for a provider. Only `feature_not_enabled` tells.
   - Now: brand flag `features.spendLimits` (Polarfox on, Brickyard off).
   - Then: read it from the API and delete the flag.
4. `not_found` (404) and `internal` (500) are not in the contract's code list.
   - Now: both show the fallback "Something went wrong. Try again."
   - Then: text only for codes a customer can act on.
5. Key names are unique case-insensitively. The contract doesn't say so.
   - Now: the server answers `key_name_taken`; we show its text.
   - Then: contract text only. No frontend change.
6. POST `/v1/keys` with a used Idempotency-Key and another name returns the first key (201), old name.
   Common practice (IETF Idempotency-Key draft) rejects a changed body with 422.
   - Now: the console sends a new key when the name changes.
   - Then, 422 on mismatch: no frontend change; add a text if the code reaches users.
7. GET `/v1/keys?search=` with over 40 characters: the contract says max 40; the mock answers 200, no rows.
   What does the real API answer? If `validation_failed`, the console would show "Check the highlighted fields."
   - Now: the search field stops at 40 characters, so the console never sends more.
   - Then: no frontend change.
8. GET `/v1/keys`: the mock's `next_cursor` is an offset. A key created between two pages shifts the list:
   page 2 repeats the last row of page 1, and the new key is on no page. Is the real cursor stable?
   - Now: Load more skips keys already in the list. The new key shows after a reload.
   - Then, stable cursor (e.g. last `created_at` + `id`): no frontend change.

## Questions for product

1. The ticket asks for daily or monthly limits. The API has monthly only.
2. Should Brickyard show "spent this month" before limits are on?
3. What should the console show when a key nears or hits its limit?

---

## What we would do next

- Generate `types.ts` from the contract and check it in CI. The types drifted from v1.4 to v1.7.0.
- A data-fetching library (e.g. TanStack Query): `useKeys` re-implements cancel, cache and paging.
- Theme: an inline script in `index.html` removes the light flash before the JS loads.
- The rest of the `plan.md` backlog.
