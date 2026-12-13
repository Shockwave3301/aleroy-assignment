# Where the AI was wrong

Each time the AI (Claude Code) was wrong or was corrected. Written when it happened. Real events only.

## 2026-12-13 · Setup

1. **Renamed a file without asking.** Shakhbulat asked for `agents.md`. The AI made `AGENTS.md`.
   - Noticed: in the AI's own reply.
   - Done: kept `AGENTS.md`. AGENTS.md now says: ask, don't assume.
2. **Kept asking to commit.**
   - Noticed: by Shakhbulat.
   - Done: a rule in AGENTS.md §0.4 and in the tool's memory.
3. **Made up an example for this log.** It said it "nearly used the triage role fix". That never happened.
   - Noticed: while writing this log.
   - Done: AGENTS.md now allows real events only.
4. **Wrote too much.** The `.md` files were wordy.
   - Noticed: by Shakhbulat.
   - Done: a writing rule in AGENTS.md §0.2. The files were rewritten.

## 2026-12-13 · DEV-103

1. **The notes broke the writing rule (§0.2).** Lines were longer than 120 columns.
   The failure details were in both `notes.md` and `flake-runs.md`. The sentences were wordy.
   - Noticed: Shakhbulat asked.
   - Done: trimmed both files and two code comments.
2. **Put the base copy of `use-keys.ts` in `src/`** to measure complexity, while `npm run check` ran.
   AGENTS.md §0.3 says to use the scratchpad.
   - Noticed: in the AI's own command.
   - Done: deleted the file at once and ran `npm run check` again.

## 2026-12-13 · DEV-102

1. **The plan said `git mv` for the dialog rename.** AGENTS.md §0.4 doesn't allow it.
   - Noticed: the AI checked the plan before it ran the command.
   - Done: made a new file and removed the old one with `rm`.

## 2026-12-14 · Backlog bugs

1. **The DEV-103 fix missed a race.** While a new search loaded, `loadMore` sent it with the old list's cursor.
   - Noticed: a second AI review pass.
   - Done: backlog fix "Load more only for the search on screen".
2. **Moved a storage read before the first render without a `try`.** The theme fix calls `initialTheme()`
   in `main.tsx`. When site storage is blocked, it throws there. So the page is blank from the start,
   not only after the session loads.
   - Noticed: a second AI review pass.
   - Done: backlog fix "Blank page when site storage is blocked".

## 2026-12-14 · Backlog polish

1. **The DEV-101 fix missed the Billing nav link.** It gated the Billing page on `billing_view`, but not the link to it.
   - Noticed: a backlog review pass.
   - Done: backlog fix "Hide the Billing link from users without billing access".
2. **Said the dialog close icon had no `aria-hidden`.** lucide-react 1.88 adds `aria-hidden="true"` to each icon
   that has no aria prop. So screen readers never saw the icon.
   - Noticed: while reading lucide's source for the fix.
   - Done: kept the attribute only to match the other icons. The commit doesn't claim an accessibility fix.

## Not yet verified

If one is wrong, move it to an entry above. Once confirmed, delete it.

- None. Tailwind v4 `hover:` was confirmed on 2026-12-14: the built CSS wraps it in `@media (hover:hover)`.
