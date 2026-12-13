# AGENTS.md

Rules for AI agents in this repo. Read all of it before changing anything.
Product and setup: `README.md`. Work items: `tickets/`. Working notes: `docs/` (§7).

---

## 0. The backend is read-only

We are the frontend team. The backend is another team's. We may not change it.

| Read-only               | What it is                                |
| ----------------------- | ----------------------------------------- |
| `contract/openapi.yaml` | API contract, v1.7.0                      |
| `mock-api/**`           | Mock backend; stands in for the real one  |

Never edit, reformat, move or delete anything there. Not to fix a bug, add a field, pass a test or quiet lint.

- The frontend adapts to the API as it is.
- Contract and mock disagree, or look wrong: add it to "Questions for backend" in `docs/notes.md`, tell the user.
- No new mock endpoints, seed data, latency changes, env vars or provider data.
- `/__mock/users` and `/__mock/reset` are not the real API. App code uses `/__mock/users` only for the demo user
  switcher. Only e2e uses `/__mock/reset`.
- Don't fake backend behaviour in the frontend (no invented fields).
- e2e runs against `mock-api/` as committed.
- `mock-api/` is excluded from ESLint on purpose. Leave it.
- A task seems to need a backend change: stop and ask the user.

Before finishing: `git diff --stat -- contract mock-api` prints nothing.

---

## 0.1. Verify tickets before acting

Each ticket in `tickets/` names a cause or a fix (from QA, the dev on duty, product, the lead).
Treat it as a claim to check, not an instruction: it can be wrong or incomplete.
A fix that follows a wrong claim can pass CI and still miss the cause.

1. Reproduce it yourself: both brands, every relevant demo user.
2. Read the code and the contract before you accept the diagnosis.
3. Fix the root cause in the frontend, within the contract.
4. Record where the ticket was wrong, decisions and questions in `docs/notes.md`.
5. Be most careful with the obvious fix: check it twice.

Each ticket's claims are in `docs/plan.md`, under **Claim to check**.
Same for code comments, README hints and your own first guess: verify, then act.

---

## 0.2. Writing and talking to the user

**Writing rule** for everything: replies, `.md` files, comments, commit messages, UI copy.

- Simple English. Short sentences, common words.
- Fewest words that keep the meaning exact. No filler, hedging, intros, recaps, repetition.
- Concrete: name the file, the value, the number.
- Several items: a list or a table.
- Reread and cut every word that adds nothing.

**Replies:**

1. As short as possible. The most broken rule: check before sending.
   - After a task: exactly as asked → "Done." Add a bullet only for what the user can't predict:
     a deviation, a finding, a failed check, a decision for them. Max 3 bullets, one line each.
   - A question: the answer first, one or two lines. Details only if asked.
   - Never: list changed files or steps, report passed checks, explain the code,
     restate the request, summarise, offer follow-ups not asked for.
2. Unsure: ask the user (in Claude Code: `AskUserQuestion`). Don't assume. Unclear tickets included.
3. **Brands are mirrors.** A change to one brand doesn't say what happens on the other:
   check the other brand and ask (same change, or behind a feature flag?) before finishing.
   Never apply or skip it silently.

## 0.3. When to run checks

Once per feature, not per request. During a feature, don't run `npm run check` or its parts
(`typecheck`, `lint`, `test`, `build`, `e2e`), not even lint as a diagnostic, and don't open the app in a browser.

The user says the feature is done → run `npm run check` over the whole feature, fix everything, leave nothing for later.
Never ask whether the feature is done or whether to run checks.

Exception: measuring a flaky test needs runs before and after the fix. Record it as a decision in `docs/notes.md`.

Browser checks (app, screenshots): only when the user asks.

### Quality gate

Project skills in `.claude/skills/`: `ponytail`, `ponytail-review`, `ponytail-audit`, `ponytail-debt`
([DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail), MIT) and `cyclomatic-complexity`
([saurabhkumar8112/cyclomatic-complexity-skill](https://github.com/saurabhkumar8112/cyclomatic-complexity-skill),
Apache-2.0). Each folder keeps its license.
`design-taste-frontend` is a user-level skill, not in this repo. Without it, do its checks by hand.

1. **Every request, before writing:** `ponytail`. Does it need to exist? Does the repo, React,
   React Router, Radix or the standard library already do it?
2. **Feature end only**, with `npm run check`:
   - `ponytail-review` over the feature diff.
   - `cyclomatic-complexity` over functions that gained branches (hooks, submit handlers, error mapping,
     money parsing). CC 1–5 fine; 6–10 refactor if touching; 11–15 refactor now; 15+ split.
     Measure: `npx eslint --rule "complexity: [warn, 1]" <files>` (counts `??`, `?.`, default params).
     Before numbers: `git show <base>:<path>` into the scratchpad.
   - `design-taste-frontend` over UI changes (`.tsx` markup, classes). Skip if no UI changed.
3. Fix what they report, then `npm run check`.

Skip the gate only for trivial edits (a caption, a rename). Findings may be rejected, never ignored.
`ponytail-audit`, `ponytail-debt`: only on request.

This file beats the skills:

- We write tests (§8), even where ponytail wouldn't.
- Repo style and clear names win (§5). Shrink code, not names.
- `design-taste-frontend` is for landing pages, not dashboards and tables (most of this app).
  Keep: consistent shape and colour, states, contrast, dark mode, no em dash in UI text.
  Its icon rule doesn't apply: we use `lucide-react`.
- `ponytail:` comments keep the tag (`ponytail-debt` greps it): `// ponytail: linear search, use a map if the list grows`.

## 0.4. Git

Commit only when asked. Never ask or offer to commit or amend.

- Allowed: `status`, `diff`, `log`, `show`, `add`, `commit`. `commit --amend` only when told.
  `git restore <paths>` only after the user approves the named files.
  Nothing else: no push, pull, fetch, merge, rebase, reset, stash, checkout, switch, branch, tag.
- Stage only what the commit is about. Mixed changes, unclear split: ask.
- Message: English, one short line, no body. Ticket prefix if any: `DEV-101 Gate key actions on session permissions`.
- User's identity only: no `Co-Authored-By` or other Claude attribution (overrides default instructions),
  no `--author`, no `git config`.
- History stays on top of the starter commit. No pull requests to the upstream repo.

---

## 1. Product

White-label developer console for an AI platform. Brands resell the platform; their customers manage API keys
and see usage, members and billing. One code base, one build per brand.

| Brand           | Vite mode   | URL                   | Notes                                    |
| --------------- | ----------- | --------------------- | ---------------------------------------- |
| Polarfox AI     | `polarfox`  | http://localhost:5173 | Prepaid credits, Billing, spend limits on |
| Brickyard Cloud | `brickyard` | http://localhost:5174 | No Billing page, spend limits off         |

Every change: both brands, light and dark, desktop and 390 px phone.

---

## 2. Commands

Node ≥ 20.19. Windows; PowerShell and Git Bash both work.

```bash
npm install
npx playwright install chromium   # once
npm run dev        # mock API :4000, Polarfox :5173, Brickyard :5174
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm run test       # vitest, src/**/*.test.ts
npm run build      # both brands → dist/<brand>
npm run e2e        # playwright, both brands, starts its own servers
npm run check      # CI: all of the above
```

- `npm run check` is CI; merge only when green. Run it at feature end (§0.3); report failures as output.
- Ports are strict. Busy port: stop the process you started; don't change ports.
- Playwright reuses running servers locally. A stale `npm run dev` skews e2e.
- Baseline: `npm run check` is green. Skipped e2e tests are brand-specific (`test.skip` with a reason).

---

## 3. Architecture

```
contract/openapi.yaml   API contract (read-only)
mock-api/               mock backend (read-only)
src/main.tsx            sets data-brand, title and theme class, mounts <App/>
src/App.tsx             loads session; SessionProvider, AppShell, routes
src/api/client.ts       request<T>(), ApiError(status, code, fields)
src/api/keys.ts         keys endpoints
src/api/account.ts      session, usage, members, billing, demo users
src/api/types.ts        hand-written from the contract; keep in sync
src/brands/<id>/        BrandPack (name, logo, features) + theme.css
src/brands/index.ts     `brand` for this build (from VITE_BRAND)
src/components/         shell, page-header, states, copy-button, user-switcher
src/components/ui/      button, badge, dialog (Radix), input, table, skeleton
src/hooks/              use-resource, use-session, use-theme, use-reset-after
src/lib/                money, dates, error-messages, demo-user, cn
src/pages/<area>/       one folder per screen: keys, usage, members, billing
src/styles/index.css    Tailwind v4, design tokens, brand themes
e2e/                    Playwright specs, both brands
tickets/                the three tickets
docs/                   working notes (§7)
.claude/skills/         project skills for Claude Code (§0.3)
```

Stack: React 19, React Router 7 (`react-router` package), TypeScript 6 strict, Vite 8, Tailwind 4, Radix Dialog, cva, clsx + tailwind-merge,
lucide-react, Vitest 4, Playwright, ESLint 10. No state, data-fetching or form library. No Prettier.

### Data flow

- `request()` prefixes `/api`. Vite proxies to the mock (port `MOCK_API_PORT`, default 4000) with `x-provider: <brand>`.
  In production the backend reads the provider from the host.
- No sign-in. `localStorage["demo-user"]` holds a user id → `Authorization: Bearer demo.<id>`.
  No header = owner. The "Demo user" select switches and reloads.
- Non-2xx → `ApiError(status, code, fields)`. Network failure → `ApiError(0, "network")`. Abort errors pass through.
  An abort while the body is read resolves to `null`, not an error: check `signal.aborted` in the handler too.
- `useResource(load)`: loads on mount, `reload()` again. `load` must be module-level.
  Returns `loading | error(message) | ready(data)`.
- `useSession()`: the session, under `SessionProvider`.
- `useKeys(search)`: cursor paging (`next_cursor` → `cursor`), `reload`, `loadMore`, `replaceKey`.
  A new search or reload aborts the old requests. Load more runs only for the search on screen and skips keys
  already shown (the mock's cursor is an offset).
- Create key sends an `Idempotency-Key` UUID per name. It is kept for a retry of the same name only after
  a `network` error. A new name or a server answer gets a new key. Keep this.

### Brands

- Brand code lives in `src/brands/<id>/`; read it via `brand` from `@/brands`.
  Never `if (brand.id === …)` in components: add a `BrandPack.features` field and set it in each pack.
  Current features: `billing`, `spendLimits`.
- `theme.css` overrides `--primary`, `--primary-foreground`, `--ring`, `--brand-mark`, `--sidebar`, `--radius`,
  `--font-brand`, light and `.dark`. Dark = `.dark` on `<html>` (`useTheme`, `localStorage["theme"]`),
  set before the first render (`applyInitialTheme` in `main.tsx`).
- Routes a brand lacks are not registered and not in the nav (`brand.features.billing`).
  A nav link also needs the user's permission (Billing: `billing_view`).

### Demo users

| Brand     | User          | Id         | Role         | Permissions          |
| --------- | ------------- | ---------- | ------------ | -------------------- |
| Polarfox  | Olivia Hart   | `u_olivia` | `owner`      | all                  |
| Polarfox  | Adam Reyes    | `u_adam`   | `admin`      | all but billing_view |
| Polarfox  | Dana Kim      | `u_dana`   | `developer`  | keys_create          |
| Polarfox  | Victor Mills  | `u_victor` | `viewer`     | none                 |
| Brickyard | Bea Lindqvist | `u_bea`    | `owner`      | all                  |
| Brickyard | Marco Silva   | `u_marco`  | `maintainer` | all but billing_view |
| Brickyard | Mina Okafor   | `u_mina`   | `member`     | keys_create          |
| Brickyard | Arlo Novak    | `u_arlo`   | `auditor`    | billing_view         |

In e2e: `signInAs(page, id)` from `e2e/support.ts`, before `page.goto`.

---

## 4. Domain rules

- **Money**: nano-USD (1 USD = 10⁹) in a decimal string. Never a `number`. BigInt and `src/lib/money.ts`.
  Parse user input with strings and BigInt, never `parseFloat`.
- **Time**: UTC in, UTC shown (`formatDate`, `formatDateTime`). Date-only `YYYY-MM-DD` → `…T00:00:00Z` first.
- **Errors**: users never see a raw code or `error.message`. Map via `errorMessage()` / `fieldMessage()` in
  `src/lib/error-messages.ts`; unknown → fallback text. New codes go there, with unit tests.
- **Permissions, not roles.** Role ids differ per brand and may change. Branch on `permissions`; show `role_label`.
- Brand features decide what exists; permissions decide what the user may do.
  Hide or disable what the user can't do, and still handle `forbidden`.

---

## 5. Code style

No Prettier. Match the existing code.
**Repo style beats habits from other projects:** `function` declarations (not `const` arrows), local boolean names
(`submitting`, `loadingMore`, `canCreate`; no forced `is`), props interfaces next to their component.

### General

1. Before writing: does it need to exist? Does the repo, React, React Router, Radix or the standard library do it?
2. No duplication. Reuse what exists. Needs a move to `src/lib`, `src/hooks` or `src/components`:
   pick the lightest option, mention the other.
3. Fewest files changed or created: a few lines where the concern lives, a prop, a `cva` variant. Rule 2 wins.
4. Clear long names over clever short ones (`filterActiveKeys`, never `f`).
   New functions start with a verb (`parseUsdToNano`). Don't rename existing ones.
5. Few casts. Keep natural types; convert at the boundary (nano stays a string).
   An unavoidable `as` gets a one-line "why safe" comment. Leave existing casts alone.
6. Branch on `ApiError.code` and `fields`, never on message text.
7. Validate values read from `localStorage` or the URL (like `useTheme`).
   `localStorage` throws when site storage is blocked: wrap every access in `try` (like `use-theme.ts`, `demo-user.ts`).

### Enforced by tools

- TS `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`,
  `verbatimModuleSyntax` → `import type` / inline `type` for types.
- ESLint: recommended JS + TS, `react-hooks/rules-of-hooks` and `exhaustive-deps` as errors,
  no `../*` imports in `src`.
- Disable a lint rule only with a comment saying why (see `use-resource.ts`).

### Formatting

- 2 spaces, double quotes, semicolons, trailing commas, ~120 columns.
- Arrow params always in parentheses: `(value) => …`.
- Long JSX: one attribute per line, like the dialogs.

### Imports

- `@/…` for `src/`; `./…` only in the same folder.
- Order: packages, then `@/` sorted by path, then `./`.
- lucide icons by `…Icon` name (`PlusIcon`).

### Files and naming

- kebab-case files: `keys-table.tsx`, `use-keys.ts`, `keys.copy.ts`, `money.test.ts`.
- One folder per screen in `src/pages/<area>/`; its hooks, dialogs and copy sit there.
- Hooks: `use-*.ts(x)` exporting `useXxx`.
- Named exports only. Components are `function` declarations.
- Props: `interface XxxProps` if several; inline type if small.
- `UPPER_SNAKE_CASE` for module-level lookup tables (`STATUS_TONE`, `MESSAGES`); camelCase copy objects.

### React

- `cond ? <X/> : null`, not `cond && <X/>`.
- Async state: union on `status`. Render each: loading → `TableSkeleton`, error → `ErrorState` with retry,
  empty → `EmptyState`, ready → content.
- Async handlers: `onClick={() => void fn()}`, `onSubmit={(event) => void submit(event)}`.
- Forms: `<form noValidate>`, `useId()` for ids, `aria-invalid` + `aria-describedby` on bad inputs, `FormError`
  (`role="alert"`). Submit disabled while submitting, shows `copy.submitting`.
- Dialogs: `Dialog`, `DialogFooter` from `@/components/ui/dialog`. Mount only when open:
  `{x ? <XDialog key={x.id} … /> : null}`.
- After a mutation, put the returned item back (`replaceKey`); don't reload the list.
- `useCallback` for functions a hook returns.
- Fetching effects ignore stale responses (`active` flag as in `useResource`, or `AbortSignal`).
- `satisfies Record<Union, string>` for copy maps over API enums (`billing-page.tsx`).

### UI text

- All UI text in a copy object: `*.copy.ts` or `const copy` at the top of the page. Never inline, `aria-label` included.
- Dynamic text: a function in the copy object (`editLabel: (name: string) => \`Edit ${name}\``).
- Short, plain, sentence case, "you". Characters as existing: `…`, `“ ”`, `’`. No em dash.
- English, US formats (`Intl.*("en-US")`).

### Styling

- Tailwind classes, joined with `cn()`. Variants with `cva` (`ui/button.tsx`, `ui/badge.tsx`).
- **Semantic tokens only**: `bg-background`, `text-foreground`, `bg-card`, `bg-muted`, `text-muted-foreground`,
  `border-border`, `border-input`, `outline-ring`, `bg-primary`, `text-primary-foreground`, `bg-accent`,
  `text-destructive`, `text-success`, `text-warning`, `bg-sidebar`, `text-brand-mark`, opacity like `/10`.
  No palette classes (`bg-blue-500`), no hex or rgb in components. New tokens: `index.css`
  (`@theme inline`, `:root`, `.dark`), brand ones also in each `theme.css`.
- Radii: `rounded-control` (inputs, buttons, badges), `rounded-surface` (cards, tables, dialogs).
- Numbers and money in tables: `text-right tabular-nums`. Dates: `whitespace-nowrap`.
- Mobile first: base = phone, `sm:`/`md:` = bigger. Tables scroll sideways. Check 390 px.
- Focus: `focus-visible:outline-2 focus-visible:outline-ring` on custom controls.
- Hover: Tailwind `hover:` (v4 applies it only on hover devices). No raw `:hover` outside `@media (hover: hover)`.
- A visual fix covers every element of that kind, via `src/components/ui/*` or tokens. No per-screen overrides.
  A new field matches its neighbours.
- Icons: `lucide-react` only, no hand-drawn SVG (brand logos excepted). `aria-hidden="true"`, `size-4` or from parent.

### Accessibility

- Icon-only buttons: `aria-label` from copy.
- Row actions: specific labels (`Edit ci-runner`); e2e finds them by name.
- Skeletons: `role="status"` with `aria-label`.

### Comments

- English, rare, one line of **why** a senior dev can't see in the code: a backend quirk, a workaround,
  an exception to a rule (see `create-key-dialog.tsx`, `dates.ts`). Never restate the code.
- Short JSDoc on exported helpers and hooks, as existing.

---

## 6. Tests

- **Unit** (Vitest): `src/**/*.test.ts` next to the file, node env, no DOM. For pure helpers.
  Sentence-like `describe`/`it`; import from `vitest`.
- **e2e** (Playwright): `e2e/*.spec.ts`. Import `test`, `expect`, `keyRows`, `signInAs` from `./support`,
  not `@playwright/test`: it resets mock data before each test.
- Every spec runs on both brands. Brand differences via `testInfo.project.name` or `test.skip` with a reason.
- One worker, no retries, `forbidOnly` in CI. **Never fix flakiness with retries, longer timeouts or
  `waitForTimeout`.** Find the cause.
- Role and label locators, web-first assertions (`await expect(…).toHaveCount(…)`).
- `e2e/**` may use `../*` imports.
- Mock delay is random (60–300 ms on `/v1/keys`, 30–70 ms elsewhere). Code and tests must handle any response order.

---

## 7. Working notes (`docs/`)

Ticket facts live in `docs/`, never in this file. Read before work; update **while** working.

| File                 | Contents                                                                      |
| -------------------- | ----------------------------------------------------------------------------- |
| `docs/plan.md`       | Tickets with the claims to check, steps, order, backlog. Tick items off.      |
| `docs/notes.md`      | Cause, how found, how checked; decisions and who made them; questions for product and backend; next steps. |
| `docs/ai-log.md`     | Every time the AI was wrong, overstated or was corrected. Dated, how noticed. Add at once, own mistakes too. Real events only. |
| `docs/flake-runs.md` | DEV-103 numbers: repeat runs and the regression test, before and after. Append only. |

Normally these files would not stay in the repository. I kept them on purpose:
they show my work process and how I work with AI tools.

---

## 8. Working agreements

- Read before editing. Small changes in the existing style. Reuse `ui/`, `states.tsx`, `lib/`.
- New dependency only if clearly needed; say why.
- Every change also covers keyboard and screen-reader labels, and loading, error and empty states (brands,
  themes and sizes: §1).
- **We write tests:** unit for new pure logic, e2e for new flows and role checks (`signInAs`). They run in the final `npm run check`.
- Every line must be easy to explain: write clear, explicit code. Record assumptions and questions in `docs/notes.md`.
