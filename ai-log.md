# Where the AI was wrong

Each time the AI (Claude Code) was wrong or corrected. Written when it happens. Real events only.

## 2026-12-13 · Setup

1. **Renamed a file without asking.** Asked for `agents.md`, made `AGENTS.md`.
   Noticed: its own reply. Done: kept it; AGENTS.md now says ask, don't assume.
2. **Kept asking to commit.**
   Noticed: candidate. Done: rule in AGENTS.md §0.4 and in the tool's memory.
3. **Made up an example for this log.** Claimed it "nearly used the triage role fix". It never did.
   Noticed: while writing this log. Done: AGENTS.md allows real events only.
4. **Wrote too much.** The `.md` files were wordy.
   Noticed: candidate. Done: writing rule in AGENTS.md §0.2; files rewritten.

## 2026-12-13 · DEV-103

1. **Notes broke the writing rule (§0.2).** Lines over 120 columns, failure details in both `notes.md` and
   `flake-runs.md`, wordy sentences. Noticed: candidate asked. Done: trimmed both files and two code comments.
2. **Put the base copy of `use-keys.ts` in `src/`** to measure complexity, while `npm run check` ran.
   AGENTS.md §0.3 says scratchpad. Noticed: own command. Done: deleted it at once; reran `npm run check`.

## 2026-12-13 · DEV-102

1. **Plan said `git mv` for the dialog rename.** AGENTS.md §0.4 doesn't allow it.
   Noticed: own check before running it. Done: new file plus `rm` of the old one.

## Not yet verified

Move to an entry above if wrong; delete once confirmed.

- Tailwind v4 `hover:` applies only on hover devices. Not checked in the built CSS.
