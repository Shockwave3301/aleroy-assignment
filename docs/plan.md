# Plan

What we do, and in which order. The rules are in `AGENTS.md`.

Keep these files current while you work:

| File            | What goes in it                                                                |
| --------------- | ------------------------------------------------------------------------------ |
| `notes.md`      | Cause, how we found it, how we checked it, decisions, questions.               |
| `ai-log.md`     | Each time the AI was wrong.                                                    |
| `flake-runs.md` | The DEV-103 test numbers.                                                      |

- Each ticket is one feature. Run the final checks (AGENTS.md §0.3) when the user says the feature is done.
- One commit for each ticket and for each backlog fix. The user makes the commits.

## Order

1. **DEV-103.** We can't trust the e2e results until the race is fixed.
2. **DEV-101.** It adds the session types that DEV-102 needs.
3. **DEV-102.** The largest ticket. Ask the open questions first.
4. **Backlog**, P1 first, if there is time.
5. **Before we finish:** the notes are complete, the logs are current, `npm run check` passes,
   and the history sits on the starter commit.

We don't add new libraries, redesign screens or refactor code outside the tickets.
The README prefers less work that is verified. Such ideas go to "What we would do next" in `notes.md`.

---

## DEV-103 · Flaky e2e test: keys search

**Claim to check:** "CI is slow. Add a timeout or a retry." The test is correct. The app has a race condition.
A timeout or a retry only hides a bug that users also hit.

**Cause** (confirmed, see `notes.md`):

- `useKeys` sends a request for each keystroke and never cancels the old ones. The mock delay is random (60–300 ms).
  So an old response ("ingest-eu-1") can replace a newer one ("ingest-eu-11").
- In dev, React StrictMode runs the first effect two times. A late second response can reset the list
  to 10 rows after "Load more".
- `loadMore` reads `state` from an old closure and doesn't check the search.
  So it can add a page of an old search to a new search.

**Steps:**

- [x] Measure: `npx playwright test e2e/keys.spec.ts --repeat-each=30`. Record the numbers in `flake-runs.md`.
- [x] Write the regression test first: `page.route` delays the older search response.
      It must fail before the fix. Record the result.
- [x] Cancel the old request in the effect cleanup (`AbortController`; `request()` accepts a `signal`).
- [x] `loadMore`: ignore the result if the search changed or a reload started. Use a functional state update.
- [x] No timeouts, no retries, no test changes. No debounce: the result is correct without it.
- [x] Verify: the regression test passes, and 30 repeats pass on both brands. Record it and complete `notes.md`.

---

## DEV-101 · Admin can't create an API key

**Claim to check:** "`admin` was left out, a one-line fix" and "checked on Polarfox only".

- The contract says: don't branch on role ids. Use `session.permissions`.
- Role ids are different on each brand (Brickyard: `maintainer`, `member`, `auditor`).
- Developer and Member users can also create keys.
- The same bug is in `canManage`, the Billing page and `roleLabel()`.

**Steps:**

- [x] Reproduce it as `u_adam`. Then check all demo users on both brands.
- [x] `types.ts`: add `Session.role_label`, `Session.permissions` and `Member.role_label`. Fix the "v1.4" comment.
- [x] Keys page: Create needs `keys_create`, Rename needs `keys_update`, Revoke needs `keys_revoke`.
      Show the Actions column only if the user has one of them.
- [x] Billing page: replace `role !== "owner"` with `!permissions.billing_view`.
- [x] Header badge and Members page: show `role_label`. Delete `src/lib/roles.ts`.
- [x] e2e with `signInAs` on each brand: Adam and Marco can create keys. Victor and Arlo see no actions.
- [x] `notes.md`: QA checked Polarfox only. Developer and Member users were blocked too.

---

## DEV-102 · Spend limit per key (Polarfox only)

**Claim to check:** "per day or per month" and "the API is ready".

- The contract has a monthly limit only (`monthly_limit_nano`, `spent_this_month_nano`).
- The mock is different from the contract:
  - Only owners can change a limit.
  - It returns a 422 `limit_below_spend` that the contract doesn't list.
  - It returns `feature_not_enabled` on Brickyard.
- Build what the contract supports. Ask about the rest.

**Questions asked** (the answers are under Decisions in `notes.md`):

- Monthly limit only.
- Every user with `keys_update` sees the field.
- Brickyard hides all of it.
- The button says "Edit" on both brands.

**Steps:**

- [x] Types: `ApiKey.monthly_limit_nano: string | null`, `ApiKey.spent_this_month_nano: string`, `UpdateKeyRequest`.
- [x] Replace `renameKey` with `updateKey(id, changes)`. Send only the changed fields.
      If nothing changed, send no request.
- [x] Brand flag `features.spendLimits`: `true` for Polarfox, `false` for Brickyard.
- [x] `parseUsdToNano(input)` in `money.ts`: a regex and BigInt, max 2 decimals. It accepts `$` and `1,000`.
      Add unit tests.
- [x] Rename the dialog to `edit-key-dialog.tsx`. Add a "Monthly spend limit" field, filled in with `formatNanoUsd`.
      Empty means `null` (no limit). The client checks the format only.
      The server checks the range (`too_small`, `too_large`).
- [x] Error texts for the reasons `invalid_format`, `too_small`, `too_large`
      and the codes `feature_not_enabled`, `limit_below_spend`.
      Show `limit_below_spend` and `forbidden` (when a limit was sent) under the limit field. Add unit tests.
- [x] Table: add "Spent this month" and "Monthly limit" with `text-right tabular-nums`. Show "No limit" for `null`.
- [x] After a save, call `replaceKey` with the returned key (this was already in place).
- [x] e2e `spend-limits.spec.ts`: set a limit, remove it, format error, below-spend error,
      Admin can't set a limit but can rename. Brickyard: no field, no column.
      Change "Rename ci-runner" to "Edit ci-runner" in two specs. They run in the final check.
- [x] Final checks: ponytail-review, complexity (`EditKeyDialog` went from 11 to 5), `npm run check` passes.
- [x] Browser check passed: light and dark, both brands, 1440 px and 390 px.

---

## Backlog

After the tickets. Ask before you start each item.
Each fix gets one commit, a test and one line in `notes.md`.

### P1 · Bugs a customer can hit

- [x] **A Load more error clears the list** (`use-keys.ts`). Keep the rows.
      Show the error, and let the same button retry.
- [x] **The idempotency key stays after a name change** (`create-key-dialog.tsx`).
      After a `network` error, the user edits the name and tries again. The retry uses the old key,
      so the server returns the first key with the old name. Use a new key when the name changes.
- [x] **Copy fails silently** (`copy-button.tsx`). Nothing catches a rejected `clipboard.writeText`,
      and this is the only screen that shows the secret. Catch the error and show a message.
- [x] **The theme is applied late.** `useTheme` is in `AppShell`, which mounts after `/v1/session`.
      So the loading and error screens are always light. Apply the theme before the first render.
- [x] **Search has no length limit.** The contract max is 40. Add `maxLength={40}`.
- [x] **Dialogs close while their request runs** (`create-key-dialog.tsx`, `edit-key-dialog.tsx`,
      `revoke-key-dialog.tsx`). During "Creating…", Cancel, Escape and a click outside still work.
      The key is created and the list reloads, but the user never sees the secret.
      "Cancel" during "Revoking…" still revokes the key. Don't let a dialog close while it submits.
- [x] **Load more during a pending search mixes two searches** (`use-keys.ts`).
      `loadMore` sends the new search with the old search's cursor (`?search=key-&cursor=20`).
      Seen with 30 keys: the list showed key-01…10 and key-21…30, and never key-11…20.
      Keep the search in the ready state. Allow Load more only when it matches.
- [x] **Duplicate row after someone else creates a key** (`use-keys.ts`). The mock's cursor is an offset,
      so page 2 repeats the last row of page 1 (`mobile-app-production` two times, and a React duplicate-key error).
      The new key is missing. Skip rows that are already in the list. See backend question 8.
- [x] **Blank page when site storage is blocked** (`use-theme.ts`). `initialTheme()` reads `localStorage`
      without a `try`. When cookies are blocked, it throws before the first render.
      `getDemoUserId()` already catches this error.

### P2 · Rough edges

Most are left open on purpose (see Decisions in `notes.md`). The list stays as a log of what we found.

- [ ] A stale row stays after `key_not_found` or `key_revoked`. Reload the list.
- [ ] The "Inter" font is never loaded (no `@font-face`). Load it or remove it.
- [ ] Long key names are cut (`max-w-56 truncate`) and can't be read. Add a `title` or let them wrap.
- [ ] "Load more" has no busy label.
- [ ] Old results stay on screen during a search, with no hint.
- [x] `ui/dialog.tsx`: the "Close" label is inline in the code, and the close icon has no `aria-hidden`.
      (lucide-react 1.88 already hides icons. The attribute only matches the repo style. See `ai-log.md`.)
- [x] `ui/dialog.tsx`: the overlay `bg-foreground/40` makes the page lighter in dark mode
      (seen in the DEV-102 browser check).
- [ ] `idempotency_key_required` has no error text.
- [ ] An unknown `demo-user` id gives 401 forever. Clear it on `unauthenticated`.
- [ ] The search is not in the URL.
- [ ] The first visit stores the OS theme (`useTheme` effect), so later OS changes are ignored.
      Store the theme only on toggle.
- [ ] No error boundary: one render error blanks the whole app.
      Seen: a 200 response with an HTML body on Usage (`request()` returns `null`).
- [x] Users without `billing_view` see the Billing link, and it opens "no access". AGENTS.md §4: hide it.
- [ ] After a revoke, focus drops to `<body>` (the Revoke button is gone).
- [ ] `key_name_taken` shows under the form, not under Name (no `aria-invalid`).
- [ ] Every screen has the same page title. Route changes are not announced.
- [ ] Brickyard's Georgia font has no tabular figures, so `tabular-nums` does nothing
      (ten "1": 69 px, ten "0": 98 px). The Usage numbers don't line up. Use a numeric font for figures.
- [x] The desktop sidebar cuts the console name: "Brickyard Developer …" at `md:w-60`. Now the name wraps.
- [ ] The demo user select is cut (`max-w-44`; Georgia is a wide font).
- [x] Model names in the Usage table wrap onto two lines. Keep them on one line (`whitespace-nowrap`).

### P3 · Tests

- [x] e2e role matrix for Billing: the Owner sees it (navigation spec). Adam doesn't. Arlo (Brickyard) doesn't.
- [ ] A 390 px Playwright project for each brand. The README requires phones, but CI doesn't check them.
- [ ] Dark mode: toggle, then reload.
- [ ] Unit tests for new backlog helpers.
