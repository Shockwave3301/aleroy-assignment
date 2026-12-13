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
- [ ] Reproduce as `u_adam`, then check every demo user on both brands.
- [ ] `types.ts`: add `Session.role_label`, `Session.permissions`, `Member.role_label`; fix the "v1.4" comment.
- [ ] Keys page: Create ← `keys_create`, Rename ← `keys_update`, Revoke ← `keys_revoke`.
      Actions column only if the user has one of them.
- [ ] Billing page: `role !== "owner"` → `!permissions.billing_view`.
- [ ] Header badge and Members page: use `role_label`; delete `src/lib/roles.ts`.
- [ ] e2e with `signInAs` per brand: Adam and Marco can create; Victor and Arlo see no actions.
- [ ] `notes.md`: QA checked Polarfox only; Developer/Member were blocked too.

---

## DEV-102 · Spend limit per key (Polarfox only)

**Trap:** "per day or per month", "the API is ready".
The contract has a monthly limit only (`monthly_limit_nano`, `spent_this_month_nano`).
The mock: only owners may change a limit, an undocumented 422 `limit_below_spend`,
`feature_not_enabled` on Brickyard. Build what the contract supports; ask about the rest.

**Ask first (AskUserQuestion); record answers in `notes.md` → Decisions:**
- Monthly only, raise "daily" with product? (Proposed: yes.)
- Who sees the field: `keys_update` holders, with clear text for `forbidden`? (Proposed: yes.)
- Brickyard: hide all, or still show "spent this month"? (Proposed: hide all.)
- Keep "Rename" as the button and title (e2e uses "Rename ci-runner"), or "Edit"?

**Steps:**
- [ ] Types: `ApiKey.monthly_limit_nano: string | null`, `ApiKey.spent_this_month_nano: string`.
- [ ] `renameKey` → `updateKey(id, { name?, monthly_limit_nano? })`. Send changed fields only;
      nothing changed = no request.
- [ ] Brand flag `features.spendLimits`: Polarfox `true`, Brickyard `false`.
- [ ] `parseUsdToNano(input)` in `money.ts`: strings and BigInt, no `parseFloat`, max 2 decimals.
      Unit tests: `"500"`, `"0.5"`, `"1.005"` (bad), `" 12.30 "`, `"1,000"` (decide), huge, `""`.
- [ ] Dialog: "Monthly spend limit (USD)" field, prefilled. Empty = remove (`null`).
      Check whole cents, 1.00–100,000.00. Field errors like the name field.
- [ ] Error text: reasons `invalid_format`, `too_small`, `too_large` (field-specific;
      `too_long` text says "40 characters"), codes `feature_not_enabled`, `limit_below_spend`. Unit tests.
- [ ] Table: spent and limit, `text-right tabular-nums`, "No limit" for `null`. Check 390 px.
- [ ] After save: `replaceKey` with the returned key.
- [ ] e2e Polarfox: set, show, remove; below spend → error (`data-team-notebooks`: spent $310, limit $500).
      Brickyard: no field, no column.
- [ ] Light/dark, both brands, 390 px.

---

## Backlog

After the tickets. Ask before starting each. One commit + test each; one line in `notes.md`.

### P1 · Bugs a customer can hit

- [ ] **Load more error wipes the list** (`use-keys.ts`). Keep rows; show error + retry by the button.
- [ ] **Idempotency key kept after a name change** (`create-key-dialog.tsx`). After a `network`
      failure, an edited name is retried with the old key; the server returns the first key,
      old name. New key when the name changes.
- [ ] **Copy fails silently** (`copy-button.tsx`). Rejected `clipboard.writeText` is not caught,
      on the only screen with the secret. Catch it; show a message.
- [ ] **Theme applied late.** `useTheme` is in `AppShell`, mounted after `/v1/session`.
      Loading and error screens are always light. Apply before first render.
- [ ] **Search has no length limit.** Contract max is 40. Add `maxLength={40}`.

### P2 · Rough edges

- [ ] Stale row after `key_not_found` / `key_revoked`: reload the list.
- [ ] "Inter" is never loaded (no `@font-face`). Load it or drop it.
- [ ] Truncated key names (`max-w-56 truncate`) can't be read. Add `title` or wrap.
- [ ] "Load more" has no busy label.
- [ ] Old results stay during a search, no hint.
- [ ] `ui/dialog.tsx`: "Close" inline in code; close icon lacks `aria-hidden`.
- [ ] `idempotency_key_required` has no text.
- [ ] Unknown `demo-user` id → 401 forever. Clear it on `unauthenticated`.
- [ ] Search is not in the URL.

### P3 · Tests

- [ ] e2e role matrix for Billing.
- [ ] 390 px Playwright project per brand (README requires phones; CI doesn't check).
- [ ] Dark mode: toggle and reload.
- [ ] Unit tests for new backlog helpers.
