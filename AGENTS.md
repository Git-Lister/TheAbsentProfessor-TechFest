# The Absent Professor — Tech Fest: Agent Context

## What this is
Static vanilla HTML/CSS/JS escape room for individual players at Tech Fest.
No framework, no build step, no package manager, no automated tests.
Hosted later via GitHub Pages from a new independent repository.

## Current state
- Local clone has no remote. Do not add one, commit, or push unless instructed.
- `HANDOVER.md` is the source of truth for scope and open questions.
- `data/config.json` holds puzzle answers and target code.
- `js/puzzles.js` holds puzzle renderers, including email and reading-list.
- `js/lockbox.js` holds safe dials, unlock validation, and completion screen.
- `js/app.js` holds entry, story, modal flow, resume, reset.
- `js/storage.js` holds localStorage state.
- `js/reporting.js` and `staff/` are to be removed from the event build.
- Puzzle IDs and display order are not identical. Do not change IDs or answer-array ordering casually.
- Current answers: `247`, `158`, `1423`, `2024`, `6471`.
- Current target code: `78227` (third character of each answer in display order).
- Changing puzzle 4 answer from `2024` to `2022` keeps the target code unchanged.

## Rules
- You are the implementer. Do not make architectural decisions.
- Do not invent missing URLs, email addresses, or copy.
- Do not edit files until the architect approves the scope.
- One tranche = one scoped change set = one commit.
- Preserve resume-on-refresh and reset behaviour.
- Remove unused reporting/dashboard code rather than hiding it.
- No secrets in code, docs, commits, or chat.

## Known blockers
- Tech Fest reading-list URL not supplied.
- Email metadata (addresses/subjects) not specified.