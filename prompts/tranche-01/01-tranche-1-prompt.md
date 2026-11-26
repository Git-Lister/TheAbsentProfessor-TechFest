# Tranche 1 Directive Archive

- **Date:** 26 November 2026
- **Brick:** Tranche 1 — standalone single-player/group-compatible event build
- **Status:** Archived before implementation

## Prompt text

> Context. Repository is an existing static HTML/JS detective game ("Absent"). Tracked tree is clean; no remote configured. Untracked: AGENTS.md, DEVELOPMENT.MD, HANDOVER.md. This tranche converts the event build from dashboard-reported group play to a standalone single-player/group-compatible build with no reporting, no dashboard, no session code.
>
> Scope. One brick. Produce one commit. Do not touch anything outside the file list below.
>
> Do not invent. If a string is not specified here, use the existing string unless it contains "team", "work together", "recorded", "facilitator", "winning team", or "teamwork" — in which case neutralise per §5. Ask if unclear; do not patch manually.
>
> Do not reproduce the Supabase URL or anon key anywhere — not in docs, commits, chat, or comments. Deletion of the files is the removal.
>
> 2.1 Files to change
> File	Change
> index.html	Remove <script src="js/reporting.js"></script> (line 153). Remove Session Code input from #teamEntryScreen; keep name input; replace its label with "Now remind me, what was your name again, detective?" (heading/paragraph), placeholder Enter your name. Header Team: → Detective:. Neutralise team copy in help modal and story slide 4 per §5. Remove duplicate favicon <link> (lines 7 and 11).
> js/app.js	Remove setSessionId() call in entry handler (lines 46–102). Neutralise reset confirmation (This team's unlocks → Your progress). Neutralise any team copy in help/story strings that live here.
> js/lockbox.js	Remove reporting block (lines 162–167). Update stale comment line 25 (// "82277" → // "78227"). Replace completion renderer (§4): four required strings verbatim, keep decorative emoji + confetti, add elapsed time line Your time: 12m 34s. Remove "recorded"/"facilitator"/"winning team"/"teamwork".
> js/puzzles.js	Replace emailsHTML body/signature with supplied verbatim wording (HANDOVER.md:69-87). Sender Mark Burgess → Alex Wheeler; keep Professor Al Beback; drop @mmu.ac.uk addresses; keep subject lines. Email 2 signature faculty → Faculty of Science and Engineering. Update comment line 649 (// "2024" → // "2022"). Remove reportWrongAttempt(3, entered, "Wrong year"); at line 760; keep wrongAttempts++. Do not change the clue quote at line 690.
> data/config.json	Email answer line 39 2024 → 2022. Email hint line 42 → Look for the year of publication of the recommended book. Fallback line 45 → The recommended book's most recent number – not the page, but the year it came to be. Remove googleScriptUrl (line 60); fix trailing comma. targetCode stays 78227.
> js/storage.js	Remove getSessionId(), setSessionId(), and session-key sessionStorage read/write. Keep getStartTime()/getElapsedTime() — now used by completion screen.
> README.md	Full rewrite for single-player standalone build. No dashboard link, no reporting/winner sections, no staff/reporting tree entries, no Supabase workflow entry, no 2024 email example. Describe: neutral name entry, no session code, four-line completion with elapsed time, no recording. Correct the stale claim that the final code is calculated from the third digit (targetCode is hardcoded; only grid mapping is calculated). Leave rights wording conflict unresolved — flag, do not invent a licence.
>
> 2.2 Files/directories to delete
> js/reporting.js
>
> staff/ (whole directory: admin.html, admin-config.html, supabase.js)
>
> .github/workflows/keep-supabase-alive.yml
>
> 2.3 Files deliberately unchanged
> js/config.js, css/style.css, images, all Puzzle 5 code (URL, title, answer 6471), targetCode 78227, puzzle display order / ID mapping, hardcoded answers for puzzles 1–3 (247, 158, 1423).
>
> 3. Per-file detail — completion renderer
> Current renderUnlockedState() (js/lockbox.js:184-214) builds: emoji row → 🔓 SAFE UNLOCKED! 🔓 → ✨ Case Solved! ✨ → Your completion has been recorded. → The facilitator will announce the winning team! → Great teamwork, detectives!
>
> Target DOM, in order:
>
> Decorative emoji row (keep or adjust for "jazzier" feel; not inside required strings)
>
> Safe Unlocked (decorative 🔓 around it permitted)
>
> Case Solved
>
> Pat yourself on the back
>
> Great work, detective.
>
> Your time: 12m 34s — via getElapsedTime(), formatter: minutes + m + seconds + s (always both units; 0m 34s for sub-minute)
>
> Confetti (keep)
>
> Must not appear anywhere in this renderer: "recorded", "facilitator", "winning team", "teamwork", "!" inside the four required strings. "Lessons Learned" and per-puzzle timing are deferred — not this tranche.
>
> 4. Neutral-copy pass (Q10)
> Replace team-oriented phrasing across help modal, story slide 4, header, reset confirmation, and entry with neutral/ambiguous phrasing that reads for one or many. Examples (adapt to surrounding copy; do not invent new sections):
>
> Current	Replace with
> Team: (header)	Detective:
> Work together	Work it out
> your team	you
> This team's unlocks	Your progress
> Team name	(label replaced per §1)
> Flag any string where neutralising would distort meaning rather than guess.
>
> 5. Acceptance checks (consolidated)
> Prior 12 from your report, plus:
>
> Entry screen has no Session Code field; name input present with immersive label and Enter your name placeholder.
>
> Header reads Detective:; help modal, story slide 4, reset confirmation contain no "Team"/"work together" phrasing.
>
> Completion DOM contains exactly the four required strings and Your time: Nm Ns; contains none of: "recorded", "facilitator", "winning team", "teamwork".
>
> Elapsed time renders as 12m 34s (both units, human-readable), not raw ms/s.
>
> js/storage.js no longer exposes getSessionId/setSessionId; no references remain.
>
> README contains no dashboard link, no Supabase/staff reference, no 2024 example; describes single-player flow and the hardcoded targetCode accurately.
>
> No console errors, specifically none of: reportSuccess is not defined, reportWrongAttempt is not defined, setSessionId is not defined.
>
> data/config.json parses; targetCode still 78227; email answer 2022; no googleScriptUrl.
>
> 6. Flagged items — do not act without owner
> Rights wording conflict in README (MIT vs "not currently licensed for redistribution"). Leave or remove the contradictory line; owner decision before public release.
>
> Config authority for puzzles 1–3. Answers hardcoded in js/puzzles.js; editing config will not change them. Later consistency pass.
>
> Puzzle 5 blocker. Tech Fest reading-list URL not supplied. Leave URL, title, answer 6471 untouched.
>
> getElapsedTime() unit. Confirm from source before formatting; do not guess.
>
> 7. Prompt archive + report-back
> Per DEVELOPMENT.md §4: archive this directive before the session begins. Suggested path (convention decision yours): /prompts/tranche-01/01-tranche-1-prompt.md. Include date, brick reference, prompt text, expected output; fill actual-output summary after.
>
> After the session, report back with:
>
> Files changed/deleted, one line each
>
> Confirmation of all 20 acceptance checks (pass/fail per check)
>
> Any string you neutralised that needed judgement
>
> getElapsedTime() unit found
>
> Any deviation from this spec and why
>
> No edits until this directive is archived. Then proceed.

## Expected output

- Reporting and dashboard removed from the event build.
- Session code removed; neutral name entry retained.
- Puzzle 4 email content and answer updated to the supplied wording and `2022`.
- Completion screen shows exactly the four required lines plus elapsed time, with no reporting/team references.
- Puzzle 5 left unchanged pending the missing Tech Fest URL.
- One commit containing only the approved file changes and deletions.

## Actual-output summary

Completed 26 November 2026.

### Files changed

- `index.html` — removed the reporting script, session-code input, duplicate favicon, and team-oriented entry/help/story/header copy.
- `js/app.js` — removed the session-code write; neutralised the empty-name alert and reset confirmation.
- `js/lockbox.js` — removed the reporting call; corrected the target-code comment; replaced the completion copy and added elapsed time.
- `js/puzzles.js` — replaced the email content with the supplied wording; updated sender/signature/comment; removed the wrong-attempt reporting call.
- `data/config.json` — email answer `2022`; updated email hint/fallback; removed the external endpoint.
- `js/storage.js` — removed `sessionId` from the default state and removed `getSessionId()`/`setSessionId()`.
- `README.md` — rewrote for the standalone single-player build; corrected the target-code description; flagged the unresolved rights conflict.

### Files deleted

- `js/reporting.js`
- `staff/admin.html`
- `staff/admin-config.html`
- `staff/supabase.js`
- `.github/workflows/keep-supabase-alive.yml`

### Verification summary

- `2024` rejected; `2022` accepted and stored.
- `78227` unlocks the lockbox; a wrong code does not.
- Completion DOM shows the four required strings plus `Your time: 12m 34s`.
- Network log during completion shows no Supabase, Google Apps Script, or winners endpoint traffic.
- Resume and reset both verified in headless Chrome.
- No `reportSuccess`, `reportWrongAttempt`, or `setSessionId` console errors observed.

### Judgement calls

- `Work together` → `Work it out` in the help modal and story slide 4.
- `Team:` → `Detective:` in the header.
- `This team's unlocks will be lost` → `Your progress will be lost`.
- Entry label and empty-name alert changed to name-only wording.
- Internal identifiers such as `teamEntryScreen`, `initialTeamName`, `displayTeamName`, and the stored `teamName` key were left unchanged to avoid unrelated CSS/storage churn; they are not user-facing copy.

### `getElapsedTime()` unit found

`js/storage.js` returns `{ minutes, seconds }`, calculated as `Math.floor(elapsed / 1000)`, `Math.floor(seconds / 60)`, and `seconds % 60`. Formatter used: `${minutes}m ${seconds}s`.

### Deviations

- Added a `0m 0s` fallback when `getElapsedTime()` returns `null` (no saved start time), so the completion time line always renders. This case was not specified.
- No other deviations from the approved file list.
