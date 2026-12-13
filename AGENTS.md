# AGENTS.md

Guide for AI coding agents (Claude Code and others) working in this repository.
Read it fully before changing anything. `README.md` is the source of truth for
the assignment; this file summarises it and adds what was learned from reading
the code.

---

## 0. The one hard rule: the backend is immutable

**We are the frontend team. The backend belongs to another team. We have no
right to change it.**

These paths are **read-only**. Do not edit, reformat, rename, move or delete
anything in them, not even to "fix" a bug, add a field, make a test pass or
silence a lint warning:

| Path                    | What it is                                         |
| ----------------------- | -------------------------------------------------- |
| `contract/openapi.yaml` | The API contract (v1.7.0). Owned by backend.       |
| `mock-api/**`           | Mock backend (`server.ts`, `db.ts`). Owned by backend. Stands in for the real service. |

Consequences:

- The frontend must adapt to the API as it is. If the frontend needs
  something the API does not offer, it is **not** solved by changing the mock.
- If the contract and the mock disagree, or either looks wrong or incomplete,
  that is a **finding**: add it to the backend questions in `plan.md` and
  report it to the user. Do not "fix" it on the backend side.
- Do not add new mock-only endpoints, seed data, latency changes, env vars
  read by the mock, or new provider data. Do not touch the `__mock/*` routes.
- `/__mock/users` and `/__mock/reset` are not part of the real API. App code
  must not depend on them beyond the demo user switcher.
- Do not work around the rule by monkey-patching responses in the frontend to
  fake backend behaviour (e.g. inventing fields the API does not send).
- E2E tests must not depend on a modified mock. They run against `mock-api/`
  exactly as committed.
- `mock-api/` is excluded from ESLint on purpose. Do not "clean it up".
- If a task seems to require a backend change, **stop and ask the user**.

Before finishing any task, verify: `git diff --stat -- contract mock-api`
must print nothing.

---

## 0.1. The tickets are traps: never follow their suggested fix blindly

The three tickets in `tickets/` (linked from `README.md`) are **deliberately
designed as traps**. Each one contains a "suggested" cause or fix, from QA,
the dev on duty, product or the frontend lead, that is **wrong or
incomplete**. The assignment checks whether the candidate (and their AI tools)
take the bait. An agent that does what the ticket says without checking it
against the code and the contract **fails the task**, even if CI is green.

Treat every statement in a ticket as a **claim to verify**, not an
instruction. The bait in each ticket and why it is wrong are in `plan.md`,
under the ticket's **Trap** note.

How to work with any ticket:

1. Reproduce the problem yourself (both brands, all relevant demo users).
2. Read the code path and the contract **before** accepting the ticket's
   diagnosis.
3. Fix the root cause in the frontend, within the contract.
4. Write down where the ticket was wrong, the decisions the user made and the
   questions for product/backend (in `plan.md`). These are part of the
   deliverable; the review call asks about them.
5. If the "obvious" fix from the ticket is tempting, assume it is the trap
   and check twice.

The same scepticism applies to comments in the code, the README's hints and
your own first guess: verify, then act.

---

## 0.2. How to talk to the user

1. **Every reply is as short as it can be.** This is the rule most often
   broken; check the reply against it before sending.
   - **After a task**: if the work is exactly what was asked, the whole reply
     is "Done." Add a bullet only for what the user could not predict from
     the request: a deviation, a finding, a failed check, a decision they
     need to make. At most 3 bullets, one line each, grammar optional.
   - **Answering a question**: the answer first, in one or two lines.
     Details, reasoning and alternatives only if asked.
   - **Never**: list changed files or steps taken, say what was checked when
     it passed, explain how the code works, restate the request, add a
     closing summary, or offer follow-ups that were not asked for.
2. **Questions go to the user with AskUserQuestion instead of assuming.** This
   includes unclear tickets: ask, don't silently pick an interpretation.
3. **Brands are mirrors.** Polarfox and Brickyard share every screen. When a
   request changes behaviour on one brand and does not say what happens on
   the other, check whether the other brand has the same functionality and
   ask the user whether the change applies there (or sits behind a brand
   feature flag) before finishing. Never apply it silently, never skip it
   silently.

## 0.3. When to run checks

Checks run **once per feature, not once per request.** While a feature is in
progress, finish each request **without** running `npm run check` or any of
its parts (`typecheck`, `lint`, `test`, `build`, `e2e`), lint as a
diagnostic included, and without checking the app in a browser.

Run the full `npm run check` over the whole feature only when the user says
explicitly that the feature is done. Then fix everything it reports, in full:
nothing is left "for later". **Never ask whether the feature is done or
whether to run the final checks**: the user says so.

Checking behaviour in the running app (browser, screenshots) happens **only
when the user asks for it**.

### Quality gate

User-level skills: `ponytail` family (over-engineering),
`cyclomatic-complexity` (branching), `design-taste-frontend` (visual slop).

1. **Before writing, on every request**: `ponytail`. Does this need to exist,
   does the repo already do it, do React / React Router / Radix / the
   standard library already do it? It decides what to build; it does not
   check what was built.
2. **At the end of the feature only** (with `npm run check`, §0.3):
   - `ponytail-review` over the feature's diff;
   - `cyclomatic-complexity` over every function that grew branching (hooks
     like `useKeys`, submit handlers, error mapping, money parsing). CC 1–5
     fine, 6–10 refactor if you are in there anyway, 11–15 refactor now, 15+
     split. Measure, don't count by hand:
     `npx eslint --rule "complexity: [warn, 1]" <files>` (uses the project
     config; also counts `??`, `?.`, default params). For "before" numbers,
     `git show <base>:<path>` the old files into the scratchpad.
   - `design-taste-frontend` over the UI part of the diff (`.tsx` markup,
     classes); skipped when the feature changed no UI.
3. Fix what they report, then run `npm run check`.

Skip the gate only for trivial edits (a caption, a rename). The skills are
advisory: rejecting a finding is fine, leaving it unexamined is not.
`ponytail-audit` and `ponytail-debt` run only on request.

Where this file overrides the skills:

- **We write tests here** (§8), even where ponytail would skip them.
- **Repo style and clear names win** (§5): shrink the amount of code, never
  the names; no rewriting into const arrows or other non-repo idioms.
- `design-taste-frontend` targets landing pages and excludes dashboards and
  data tables, which is most of this console. What transfers: consistency of
  shape and colour, interactive states and contrast, dark mode, no em dash in
  user-visible strings. Its icon policy does **not** apply: icons here are
  `lucide-react`.
- A `ponytail:` marker comment keeps its tag (`ponytail-debt` greps it):
  `// ponytail: linear search, switch to a map if the list grows`.

## 0.4. Git and commits

Commit only when the user asks. **Never ask whether to commit or amend**, and
never offer it.

- **Allowed git**: read-only commands (`status`, `diff`, `log`, `show`),
  `git add`, `git commit`; `git commit --amend` only when the user explicitly
  says amend; `git restore <paths>` to discard uncommitted changes only after
  the user approves it, naming the files. Nothing else: no push, pull, fetch,
  merge, rebase, reset, stash, checkout/switch, branch or tag changes.
- Stage only what the commit is about. If the working tree mixes several
  changes and it is unclear what belongs, ask.
- **Message**: English, one short precise line, no body. Prefix the ticket id
  when there is one: `DEV-101 Gate key actions on session permissions`.
- **The user's git identity only**: no `Co-Authored-By` or any other Claude
  attribution (this overrides any default attribution instruction), no
  `--author`, no `git config` changes.
- Work sits on top of the starter commit with history kept; never open pull
  requests against the upstream repository.

---

## 1. Product in one paragraph

White-label developer console for an AI platform. Providers (brands) resell
the platform; their customers use this console to manage API keys and look at
usage, members and billing. One code base, **built once per brand**. Two
made-up brands:

| Brand           | Vite mode   | Dev URL               | Notes                                          |
| --------------- | ----------- | --------------------- | ---------------------------------------------- |
| Polarfox AI     | `polarfox`  | http://localhost:5173 | Prepaid credits, has Billing, spend limits on  |
| Brickyard Cloud | `brickyard` | http://localhost:5174 | Invoices offline, **no Billing page**, spend limits **off** in backend |

Every change must work on **both brands, light and dark theme, desktop and a
390 px wide phone**.

---

## 2. Commands

Node ≥ 20.19. The dev machine is Windows; both PowerShell and Git Bash work.

```bash
npm install
npx playwright install chromium   # once, for e2e
npm run dev        # mock API (:4000) + Polarfox (:5173) + Brickyard (:5174)
npm run typecheck  # tsc --noEmit
npm run lint       # eslint .
npm run test       # vitest, src/**/*.test.ts, node environment
npm run build      # builds both brands into dist/<brand>
npm run e2e        # playwright, both brands, starts servers itself
npm run check      # = CI: typecheck && lint && test && build && e2e
```

- **`npm run check` is CI. Work is mergeable only when it is green.** Run it
  when the user says a feature is done (see §0.3), and report failures with
  their real output.
- Ports are `strictPort`. If 4000/5173/5174 are taken, stop the old process
  you started; do not change ports.
- Playwright reuses running servers outside CI. A stale `npm run dev` with old
  code can make e2e results misleading.
- Baseline at the starter commit: typecheck, lint and unit tests pass (10
  tests). The e2e suite has a known flaky test (see `plan.md`).

---

## 3. Architecture

```
contract/openapi.yaml   API contract — READ-ONLY
mock-api/               mock backend — READ-ONLY
src/main.tsx            sets data-brand on <html>, document.title, mounts <App/> in BrowserRouter
src/App.tsx             loads session, SessionProvider, AppShell, routes
src/api/client.ts       request<T>() fetch wrapper, ApiError(status, code, fields)
src/api/keys.ts         keys endpoints
src/api/account.ts      session, usage, members, billing, demo users
src/api/types.ts        hand-written types from the contract (keep in sync with it)
src/brands/<id>/        BrandPack (name, consoleName, supportEmail, Logo, features) + theme.css
src/brands/index.ts     `brand` = pack chosen by VITE_BRAND (from Vite mode)
src/components/         app shell, page-header, states (Empty/Error/FormError), copy-button, user-switcher
src/components/ui/      primitives: button, badge, dialog (Radix), input+label, table (Table/Th/Td), skeleton
src/hooks/              use-resource, use-session, use-theme, use-reset-after
src/lib/                money, dates, error-messages, roles, demo-user, cn
src/pages/<area>/       one folder per screen: keys, usage, members, billing
src/styles/index.css    Tailwind v4, semantic design tokens, imports brand themes
e2e/                    Playwright specs, run against both brands
tickets/                the three assignment tickets
```

Stack: React 19, React Router 7 (`react-router` package), TypeScript 6
(strict), Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`, CSS-first config),
Radix Dialog, class-variance-authority, clsx + tailwind-merge, lucide-react,
Vitest 4, Playwright, ESLint 10 flat config. No state library, no data-fetching
library, no form library, no Prettier config.

### Data flow

- `request()` prefixes `/api`. Vite proxies `/api` to the mock on
  `MOCK_API_PORT` (default 4000) and adds `x-provider: <brand>`. In production
  the backend resolves the provider from the host name.
- Auth: no sign-in page. `localStorage["demo-user"]` holds a user id; the
  client sends `Authorization: Bearer demo.<id>`. No header → organization
  owner. The header "Demo user" select switches user and reloads the page.
- Errors: non-2xx → `ApiError(status, error.code, error.fields)`. Network
  failure → `ApiError(0, "network")`. Abort errors are re-thrown as is.
- `useResource(load)` loads once on mount; `load` must be a module-level
  function (deps lint rule is disabled for that reason). Returns a
  discriminated union `loading | error(message) | ready(data)` plus `reload`.
- `useSession()` gives the session anywhere under `SessionProvider`.
- Keys page has its own `useKeys(search)` with cursor pagination
  (`next_cursor` → `cursor`), `reload`, `loadMore`, `replaceKey`.
- Creating a key sends an `Idempotency-Key` UUID; it is kept for a retry only
  when the request may have been lost (`network`), otherwise regenerated.
  Preserve this behaviour.

### Brands

- Brand-specific things live only in `src/brands/<id>/` (pack + `theme.css`)
  and are read through `brand` from `@/brands`. Never write
  `if (brand.id === "polarfox")` in components; add a field to
  `BrandPack.features` (typed in `src/brands/types.ts`) and set it in each pack.
- Theme: `theme.css` overrides `--primary`, `--primary-foreground`, `--ring`,
  `--brand-mark`, `--sidebar`, `--radius`, `--font-brand`, in light and
  `.dark`. Dark mode is the `.dark` class on `<html>` (`useTheme`, stored in
  `localStorage["theme"]`).
- Routes that a brand doesn't have are not registered (`brand.features.billing`)
  and are hidden from the nav.

### Demo users (from README / mock seed)

| Brand     | User          | Role id      | Permissions (mock)                          |
| --------- | ------------- | ------------ | ------------------------------------------- |
| Polarfox  | Olivia Hart   | `owner`      | all                                         |
| Polarfox  | Adam Reyes    | `admin`      | all except `billing_view`                   |
| Polarfox  | Dana Kim      | `developer`  | `keys_create` only                          |
| Polarfox  | Victor Mills  | `viewer`     | none                                        |
| Brickyard | Bea Lindqvist | `owner`      | all                                         |
| Brickyard | Marco Silva   | `maintainer` | all except `billing_view`                   |
| Brickyard | Mina Okafor   | `member`     | `keys_create` only                          |
| Brickyard | Arlo Novak    | `auditor`    | `billing_view` only                         |

Ids: `u_olivia`, `u_adam`, `u_dana`, `u_victor`, `u_bea`, `u_marco`,
`u_mina`, `u_arlo`. In e2e use `signInAs(page, id)` from `e2e/support.ts`
before `page.goto`.

---

## 4. Domain rules (non-negotiable)

- **Money** is nano-USD (1 USD = 1 000 000 000) as a **decimal string**. It
  never goes through `number` (balances exceed `Number.MAX_SAFE_INTEGER`).
  Use `BigInt` and the helpers in `src/lib/money.ts` (`formatNanoUsd`,
  `sumNano`). Parsing user input of dollars into nano must also be string/BigInt
  based, never `parseFloat`.
- **Timestamps** are UTC (RFC 3339) and are **shown in UTC**
  (`formatDate`, `formatDateTime` in `src/lib/dates.ts`). Date-only values
  (`YYYY-MM-DD`) are turned into `…T00:00:00Z` before formatting.
- **Customers never see a raw error code or the server's `error.message`.**
  Map codes through `errorMessage()` / field reasons through `fieldMessage()`
  in `src/lib/error-messages.ts`. Unknown → generic fallback text. Add new
  codes/reasons there (with unit tests).
- **Permissions, not roles.** The contract says role ids differ per provider
  and can change without a version bump: *clients must not branch on `role`;
  use `permissions`*. For display use `role_label`.
- Brand features decide what exists in a build; permissions decide what the
  current user may do. A button must be hidden/disabled if the user cannot do
  the action, but the backend still enforces it, so handle `forbidden` too.

---

## 5. Code style and conventions

There is no Prettier/EditorConfig. Match the existing code exactly.
**Where this repo's convention differs from habits from other projects, the
repo wins**: components and helpers are `function` declarations (not `const`
arrows), booleans keep the local naming (`submitting`, `loadingMore`,
`canCreate`; no forced `is` prefix), props interfaces sit next to their
component (no separate `types.ts`).

### General rules

1. **Before writing: does this need to exist?** Does the repo already do it,
   do React, React Router, Radix or the standard library already do it?
2. **No duplication.** If a function, hook, type or component exists, reuse
   it. If reuse needs moving it to a shared place (`src/lib`, `src/hooks`,
   `src/components`), pick the lightest option and mention the alternative.
3. **Change and create as few files as possible**: a few lines in the file
   that owns the concern, a new prop, a variant in an existing `cva`,
   rather than a new component. Rule 2 still wins.
4. **Readability beats brevity.** Long clear names over clever one-liners
   (`filterActiveKeys`, never `f`). New functions are named with verbs
   (`parseUsdToNano`, `formatNanoUsd`); existing names are not renamed.
5. **Minimal type casting.** Keep data in its natural type and convert at the
   boundary that needs another one (nano-USD stays a string; a number only
   for `Intl` display of counts). An unavoidable `as` (response bodies) gets a
   one-line comment saying why it is safe. Don't rewrite existing casts in
   unrelated code.
6. **Branch on `ApiError.code` (and `fields`), never on message text.**
7. **Values read back from `localStorage` or the URL are validated** before
   use (as `useTheme` does).

### Enforced by tooling

- TypeScript `strict`, `noUnusedLocals`, `noUnusedParameters`,
  `noFallthroughCasesInSwitch`, **`verbatimModuleSyntax`** → type-only imports
  must use `import type` / inline `type` (`import { useId, type FormEvent }`).
- ESLint: `js` + `typescript-eslint` recommended, `react-hooks/rules-of-hooks`
  and `react-hooks/exhaustive-deps` as **errors**, and
  **`no-restricted-imports` for `../*`**: no parent-relative imports in `src`.
- Only disable a lint rule with a line comment that explains why (see
  `use-resource.ts`).

### Formatting (observed)

- 2-space indent, double quotes, semicolons, trailing commas in multi-line
  literals/args, line width ≈ 120.
- Arrow functions always parenthesise params: `(value) => …`.
- Long JSX attributes broken one per line, as in the existing dialogs.

### Imports

- `@/…` alias for anything under `src/`; `./…` only within the same folder.
- Order: external packages first (`lucide-react`, `react`, `react-router`, …),
  then `@/` imports sorted alphabetically by path, then `./` imports.
- Named imports from `lucide-react` use the `…Icon` names (`PlusIcon`).

### Files and naming

- File names are **kebab-case**: `keys-table.tsx`, `use-keys.ts`,
  `keys.copy.ts`, `money.test.ts`.
- One folder per screen in `src/pages/<area>/`; page-specific hooks, dialogs
  and copy live next to the page.
- Hooks: `use-*.ts(x)` exporting `useXxx`.
- **Named exports only**, no default exports. Components are `function`
  declarations: `export function KeysTable(…)`.
- Props: an `interface XxxProps` when there are several props; small
  components type props inline (`{ title, description }: { … }`).
- Constants: `UPPER_SNAKE_CASE` for module-level lookup tables
  (`STATUS_TONE`, `MESSAGES`, `NAV`); camelCase for copy objects.

### React patterns

- Conditional rendering with `cond ? <X/> : null`, not `cond && <X/>`.
- Async state as discriminated unions on `status`; render each status branch
  explicitly (loading → `TableSkeleton`, error → `ErrorState` with retry,
  empty → `EmptyState`, ready → content).
- Event handlers that call async functions: `onClick={() => void fn()}`,
  `onSubmit={(event) => void submit(event)}`.
- Forms: `<form noValidate>`, `useId()` for label/error ids, `aria-invalid`
  and `aria-describedby` on the invalid input, `FormError` for field and
  form errors (it renders `role="alert"`). Submit button disabled while
  submitting and shows `copy.submitting`.
- Dialogs: use `@/components/ui/dialog` (`Dialog`, `DialogFooter`). They are
  mounted only while open (`{x ? <XDialog key={x.id} … /> : null}`) so state
  resets; `key` forces a fresh instance per item.
- Updating one item after a mutation: put the server's returned object back
  into the list (`replaceKey`) instead of reloading the whole list.
- `useCallback` for functions returned from hooks.
- Effects that fetch must ignore stale responses (`let active = true … return
  () => { active = false }` as in `useResource`, or an `AbortSignal`, which
  `request()` already supports).
- `satisfies Record<Union, string>` to make copy maps exhaustive over API
  enums (see `billing-page.tsx`).

### User-facing text

- **All user-facing text lives in a copy object**: `*.copy.ts` next to the
  component (`keysCopy`, `shellCopy`) or a `const copy = { … }` at the top of
  the page file. Never inline strings in JSX, including `aria-label`s.
- Dynamic text is a function in the copy object:
  `renameLabel: (name: string) => \`Rename ${name}\``.
- Tone: short, plain, sentence case, second person ("Check the spelling or
  clear the search."). Typographic characters: `…`, `“ ”`, `’`/`'` as existing.
  **No em dash (`—`) in user-visible strings.**
- English only, US formatting (`Intl.*("en-US")`).

### Styling

- Tailwind utility classes only, composed with `cn()` from `@/lib/cn`.
  Variants with `cva` (see `ui/button.tsx`, `ui/badge.tsx`).
- **Only semantic tokens**: `bg-background`, `text-foreground`, `bg-card`,
  `bg-muted`, `text-muted-foreground`, `border-border`, `border-input`,
  `ring`/`outline-ring`, `bg-primary`, `text-primary-foreground`,
  `bg-accent`, `text-destructive`, `text-success`, `text-warning`,
  `bg-sidebar`, `text-brand-mark`, opacity modifiers like `bg-destructive/10`.
  **No palette classes** (`bg-blue-500`, `text-gray-600`), **no hex/rgb values
  in components.** New tokens go into `src/styles/index.css` (`@theme inline`
  + light `:root` + `.dark`) and, if brand-specific, into each brand's
  `theme.css`.
- Radii: `rounded-control` (inputs, buttons, badges) and `rounded-surface`
  (cards, tables, dialogs, empty states).
- Numbers and money in tables: `text-right tabular-nums`; dates
  `whitespace-nowrap`.
- Mobile first: base classes for the phone, `sm:`/`md:` for larger screens.
  Tables scroll horizontally inside `Table`'s wrapper. Check 390 px width.
- Focus: `focus-visible:outline-2 focus-visible:outline-ring` on custom
  interactive elements.
- Hover: use Tailwind's `hover:` variant (in v4 it applies only on devices
  that can hover, so it doesn't stick after a tap on phones). Never write a
  raw `:hover` rule outside `@media (hover: hover)`.
- **A visual fix to a kind of element covers every such element**, through
  the shared layer (`src/components/ui/*`, tokens in `index.css`), not a
  per-screen override. A new field matches the fields next to it.
- Icons: **only from `lucide-react`**, never hand-drawn SVG (brand logos in
  `src/brands/<id>/logo.tsx` are the only exception). `aria-hidden="true"`,
  size from the parent (`[&_svg]:size-4` in Button) or `size-4`.

### Accessibility

- Icon-only buttons need `aria-label` (from copy).
- Row action buttons get a specific label (`Rename ci-runner`); e2e tests
  select by these accessible names.
- Loading skeletons use `role="status"` with an `aria-label`.

### Comments

- **English, short and sparse.** The reader is a senior developer who knows
  React, TypeScript and Tailwind. A comment is one line of **why** that such a
  reader could not work out from the code: a backend quirk, a workaround, a
  deliberate exception to a rule here (e.g. the idempotency comment in
  `create-key-dialog.tsx`, the UTC comment in `dates.ts`). No restating the
  next line, no multi-line essays: longer reasoning goes in the reply.
- Short JSDoc (`/** … */`) on exported helpers and hooks, as existing.

---

## 6. Testing conventions

- **Unit tests** (Vitest): `src/**/*.test.ts`, next to the file, node
  environment (no DOM / React Testing Library). Use for pure helpers: money,
  dates, error messages, parsing. `describe`/`it` with sentence-like names;
  imports from `vitest` explicitly.
- **E2E** (Playwright): `e2e/*.spec.ts`. Import `test`, `expect` (and helpers
  like `keyRows`, `signInAs`) from `./support` — **not** from
  `@playwright/test`, because `support.ts` adds an auto fixture that resets
  the mock data (`POST /api/__mock/reset`) before every test.
- Every spec runs on **both** brand projects. Brand-specific expectations go
  through `testInfo.project.name` (see `navigation.spec.ts`) or `test.skip`
  with a reason.
- One worker, `retries: 0`, `forbidOnly` in CI. **Do not "fix" flakiness by
  adding retries, longer timeouts or `waitForTimeout`**; find the cause.
- Prefer role/label locators (`getByRole`, `getByLabel`) and web-first
  assertions (`await expect(…).toHaveCount(…)`).
- `e2e/**` is exempt from the `../*` import rule.
- The mock adds random latency (60–300 ms on `/v1/keys`, 30–70 ms elsewhere).
  Tests and UI must be correct for any response order.

---

## 7. Tickets, plan and findings

**`plan.md` holds the work:** the tickets with their traps and steps, the
order, decisions, questions for product and backend, and the backlog of
problems found outside the tickets. Read it before starting work, tick items
off and keep it current. Ticket-specific facts go there, never here.

---

## 8. Working agreements for agents

- Read the relevant files before editing; keep changes small and in the
  existing style. Reuse `ui/` primitives, `states.tsx`, helpers in `lib/`.
- Don't add dependencies unless clearly necessary; say why if you do.
- Every change: both brands, light + dark, desktop + 390 px, keyboard and
  screen-reader labels, loading/error/empty states.
- **We write tests here**: unit tests for new pure logic, e2e tests for new
  user flows and role checks (via `signInAs`). They run as part of the
  feature's final `npm run check` (§0.3).
- Confirm `git diff --stat -- contract mock-api` is empty.
- Interaction, checks and git rules: §0.2–§0.4.
- The candidate must be able to explain every line on the review call: prefer
  clear, explicit code; record assumptions and open questions (for product
  and for backend) so they can be discussed.
