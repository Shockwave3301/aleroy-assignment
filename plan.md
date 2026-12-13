# Plan

What to do and in which order. Rules: `AGENTS.md`.

Update while working:
- `notes.md`: for the call. Cause, how found, how checked, decisions, questions.
- `ai-log.md`: each time the AI was wrong.
- `flake-runs.md`: DEV-103 numbers.

One ticket = one feature. Final checks (AGENTS.md §0.3) when the user says it's done.
One commit per ticket and per backlog fix. The user commits.

## Order

1. **DEV-103**: e2e results can't be trusted until the race is fixed.
2. **DEV-101**: updates the session types DEV-102 needs.
3. **DEV-102**: biggest; open questions first.
4. **Backlog**, P1 first, if time is left.
5. **Before sending**: notes done, logs current, `npm run check` green, history on the starter commit.

Not doing: new libraries, redesigns, refactors outside the tickets. README prefers less, verified work.
Such ideas go to "What we would do next" in `notes.md`.

---

## DEV-103 · Flaky e2e: keys search

**Trap:** "slow CI, add a timeout or a retry". The test is right; the app has a race.
Timeouts and retries hide a bug users also hit.

**Cause (confirmed, see `notes.md`):**
- `useKeys` sends a request per keystroke and never drops old ones. Mock delay is
  random (60–300 ms), so an old response ("ingest-eu-1") can overwrite a new one ("ingest-eu-11").
- StrictMode runs the first effect twice in dev. A late second response can reset
  the list to 10 rows after "Load more".
- `loadMore` uses `state` from its closure and doesn't check the search, so a page
  of an old search can be appended to a new one.

**Steps:**
- [x] Measure: `npx playwright test e2e/keys.spec.ts --repeat-each=30`. Record in `flake-runs.md`.
- [x] Regression test first: `page.route` delays an older search response. Must fail now. Record it.
- [x] Abort the old request in the effect cleanup (`AbortController`; `request()` takes `signal`).
- [x] `loadMore`: drop the result if the search changed or a reload started; functional state update.
- [x] No timeouts, retries or test changes. No debounce (not needed for correctness).
- [x] Verify: regression test passes, 30 repeats pass on both brands. Record; fill in `notes.md`.

---

## DEV-101 · Admin can't create an API key

**Trap:** "`admin` was left out, one-line fix", "checked on Polarfox only".
The contract forbids branching on role ids: use `session.permissions`.
Role ids differ per brand (Brickyard: `maintainer`, `member`, `auditor`), and Developer/Member may create keys too.
Same bug in `canManage`, the Billing page and `roleLabel()`.

**Steps:**
- [x] Reproduce as `u_adam`, then check every demo user on both brands.
- [x] `types.ts`: add `Session.role_label`, `Session.permissions`, `Member.role_label`; fix the "v1.4" comment.
- [x] Keys page: Create ← `keys_create`, Rename ← `keys_update`, Revoke ← `keys_revoke`.
      Actions column only if the user has one of them.
- [x] Billing page: `role !== "owner"` → `!permissions.billing_view`.
- [x] Header badge and Members page: use `role_label`; delete `src/lib/roles.ts`.
- [x] e2e with `signInAs` per brand: Adam and Marco can create; Victor and Arlo see no actions.
- [x] `notes.md`: QA checked Polarfox only; Developer/Member were blocked too.

---

## DEV-102 · Spend limit per key (Polarfox only)

**Trap:** "per day or per month", "the API is ready".
The contract has a monthly limit only (`monthly_limit_nano`, `spent_this_month_nano`).
The mock: only owners may change a limit, an undocumented 422 `limit_below_spend`,
`feature_not_enabled` on Brickyard. Build what the contract supports; ask about the rest.

**Asked (answers in `notes.md` → Decisions):** monthly only; field for every `keys_update` holder;
Brickyard hides all; "Edit" on both brands.

**Steps:**
- [x] Types: `ApiKey.monthly_limit_nano: string | null`, `ApiKey.spent_this_month_nano: string`, `UpdateKeyRequest`.
- [x] `renameKey` → `updateKey(id, changes)`. Send changed fields only; nothing changed = no request.
- [x] Brand flag `features.spendLimits`: Polarfox `true`, Brickyard `false`.
- [x] `parseUsdToNano(input)` in `money.ts`: regex + BigInt, max 2 decimals, accepts `$` and `1,000`. Unit tests.
- [x] Dialog → `edit-key-dialog.tsx`: "Monthly spend limit" field, prefilled with `formatNanoUsd`. Empty = `null`.
      Client checks format only; range errors come from the server (`too_small`, `too_large`).
- [x] Error text: reasons `invalid_format`, `too_small`, `too_large`; codes `feature_not_enabled`, `limit_below_spend`.
      `limit_below_spend` and `forbidden` (limit sent) show under the limit field. Unit tests.
- [x] Table: "Spent this month", "Monthly limit", `text-right tabular-nums`, "No limit" for `null`.
- [x] After save: `replaceKey` with the returned key (already wired).
- [x] e2e `spend-limits.spec.ts`: set, remove, format and below-spend errors, Admin refused but can rename;
      Brickyard: no field, no column. "Rename ci-runner" → "Edit ci-runner" in two specs. Runs in the final check.
- [x] Final checks: ponytail-review, complexity (`EditKeyDialog` 11 → 5), `npm run check` green.
- [x] Light/dark, both brands, 1440 and 390 px: browser check passed.

---

## Backlog

After the tickets. Ask before starting each. One commit + test each; one line in `notes.md`.

### P1 · Bugs a customer can hit

- [x] **Load more error wipes the list** (`use-keys.ts`). Keep rows; show error + retry by the button.
- [x] **Idempotency key kept after a name change** (`create-key-dialog.tsx`). After a `network`
      failure, an edited name is retried with the old key; the server returns the first key,
      old name. New key when the name changes.
- [x] **Copy fails silently** (`copy-button.tsx`). Rejected `clipboard.writeText` is not caught,
      on the only screen with the secret. Catch it; show a message.
- [x] **Theme applied late.** `useTheme` is in `AppShell`, mounted after `/v1/session`.
      Loading and error screens are always light. Apply before first render.
- [x] **Search has no length limit.** Contract max is 40. Add `maxLength={40}`.
- [x] **Dialogs close while their request runs** (`create-key-dialog.tsx`, `edit-key-dialog.tsx`, `revoke-key-dialog.tsx`).
      Cancel, Escape and outside click work during "Creating…": the key is created, the list reloads, the secret
      is never shown. "Cancel" during "Revoking…" still revokes. Block closing while submitting.
- [x] **Load more during a pending search mixes two searches** (`use-keys.ts`). `loadMore` sends the new search
      with the old search's cursor (`?search=key-&cursor=20`). Seen with 30 keys: key-01…10 + key-21…30;
      key-11…20 never shown. Keep the search in the ready state; Load more only when it matches.
- [x] **Duplicate row after someone else creates a key** (`use-keys.ts`). The cursor is an offset (mock), so page 2
      repeats the last row of page 1 (`mobile-app-production` twice, React duplicate-key error) and the new key
      is missing. Skip rows already in the list. Backend question 8.
- [x] **Blank page when site storage is blocked** (`use-theme.ts`). `initialTheme()` reads `localStorage` without
      `try`; with cookies blocked it throws before the first render. `getDemoUserId()` already catches it.

### P2 · Rough edges

- [ ] Stale row after `key_not_found` / `key_revoked`: reload the list.
- [ ] "Inter" is never loaded (no `@font-face`). Load it or drop it.
- [ ] Truncated key names (`max-w-56 truncate`) can't be read. Add `title` or wrap.
- [ ] "Load more" has no busy label.
- [ ] Old results stay during a search, no hint.
- [ ] `ui/dialog.tsx`: "Close" inline in code; close icon lacks `aria-hidden`.
- [ ] `ui/dialog.tsx`: overlay `bg-foreground/40` lightens the page in dark mode (seen in the DEV-102 browser check).
- [ ] `idempotency_key_required` has no text.
- [ ] Unknown `demo-user` id → 401 forever. Clear it on `unauthenticated`.
- [ ] Search is not in the URL.

### P3 · Tests

- [ ] e2e role matrix for Billing.
- [ ] 390 px Playwright project per brand (README requires phones; CI doesn't check).
- [ ] Dark mode: toggle and reload.
- [ ] Unit tests for new backlog helpers.
