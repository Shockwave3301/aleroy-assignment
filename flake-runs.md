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
| | | before | search narrows the list | polarfox | 30 | |
| | | before | search narrows the list | brickyard | 30 | |
| | | before | first page, then the rest | polarfox | 30 | |
| | | before | first page, then the rest | brickyard | 30 | |

## Regression test

Forces the bad order with `page.route`. Must fail before the fix, pass after.

| Date | Commit | Before fix | After fix |
| ---- | ------ | ---------- | --------- |
| | | | |
