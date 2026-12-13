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

- What we built:
- Where the ticket was wrong:
- How checked:

## Fixes outside the tickets

(One line each: what, how found, how checked.)

---

## Decisions

| Date | Decision | Why | By |
| ---- | -------- | --- | -- |
| 2026-12-13 | Order: DEV-103, DEV-101, DEV-102 | e2e unreliable until the race is fixed; DEV-101 adds types DEV-102 needs | candidate |
| 2026-12-13 | New code follows the repo's style | consistent diff | candidate |
| 2026-12-13 | DEV-103: run `keys.spec.ts` during the ticket (exception to AGENTS.md §0.3) | "before" numbers need the unfixed code | candidate |
| 2026-12-13 | DEV-103: no debounce | aborting fixes correctness; debounce only saves requests | candidate |
| 2026-12-13 | DEV-101: gate on `permissions` only, no brand flag | contract forbids role ids; behaviour comes from the session | candidate |

## Questions for backend

Reported, not fixed: the backend is another team's.

1. PATCH `/v1/keys/{id}` returns 422 `limit_below_spend` (limit below spend). Not in the contract.
2. Contract: `keys_update` covers spend limits. Mock: owners only, else 403 `forbidden`.
   Polarfox Admin has `keys_update` but can't set a limit. The session doesn't say so.
3. The API doesn't say if spend limits are on for a provider. Only `feature_not_enabled` tells.
4. `not_found` (404) and `internal` (500) are not in the contract's code list.
5. Key names are unique case-insensitively. The contract doesn't say so.

## Questions for product

1. The ticket asks for daily or monthly limits. The API has monthly only.
2. Should Brickyard show "spent this month" before limits are on?
3. What should the console show when a key nears or hits its limit?

---

## What we would do next

- Generate `types.ts` from the contract and check it in CI. The types drifted from v1.4 to v1.7.0.
- A data-fetching library (e.g. TanStack Query): `useKeys` re-implements cancel, cache and paging.
- The rest of the `plan.md` backlog.
