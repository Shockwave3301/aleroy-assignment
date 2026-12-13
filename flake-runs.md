# Flaky test runs (DEV-103)

Before/after numbers. Append rows; never edit old ones.

## How

Stop `npm run dev` first (Playwright reuses running servers).

```bash
npx playwright test e2e/keys.spec.ts --repeat-each=30 --reporter=line
```

Commit: `git rev-parse --short HEAD`, add "dirty" if uncommitted.

## Repeat runs

| Date | Commit | Fix | Test | Project | Runs | Fails |
| ---- | ------ | --- | ---- | ------- | ---- | ----- |
| 2026-12-13 | 73ee99f | before | search narrows the list | polarfox | 30 | 6 |
| 2026-12-13 | 73ee99f | before | search narrows the list | brickyard | 30 | 3 |
| 2026-12-13 | 73ee99f | before | first page, then the rest | polarfox | 30 | 1 |
| 2026-12-13 | 73ee99f | before | first page, then the rest | brickyard | 30 | 2 |
| 2026-12-13 | 73ee99f dirty | after | search narrows the list | polarfox | 30 | 0 |
| 2026-12-13 | 73ee99f dirty | after | search narrows the list | brickyard | 30 | 0 |
| 2026-12-13 | 73ee99f dirty | after | first page, then the rest | polarfox | 30 | 0 |
| 2026-12-13 | 73ee99f dirty | after | first page, then the rest | brickyard | 30 | 0 |
| 2026-12-13 | 7bef28d dirty | after, `loadMore` refactor | search, first page, regression | both | 180 | 0 |

Failures before the fix: search showed 3 rows (late `ingest-eu-1`) or 4 (late `ingest-eu-`);
first page showed 10 rows or "Load more" again (late StrictMode copy).
Runs reused the running `npm run dev`, with `--grep` on the two tests.

## Regression test

Forces the bad order with `page.route`. Must fail before the fix, pass after.

| Date | Commit | Before fix | After fix |
| ---- | ------ | ---------- | --------- |
| 2026-12-13 | 73ee99f dirty | 20/20 failed: 19× 3 rows, 1× 4 rows | 20/20 passed |
