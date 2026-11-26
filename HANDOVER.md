# Handover: The Case of the Absent Professor — Tech Fest

## Purpose of this document

This handover records the project context, decisions, proposed technical approach, risks, and staged implementation plan for the Tech Fest edition of the escape room. It is intended to be shared with a new coding assistant in the Tech Fest repository so that it can independently review the codebase, raise concerns, and agree a baseline before implementation.

**This is a proposal, not authorization to make all of the changes below.** The next assistant should first inspect the repository and this handover, confirm that the repository and licensing decisions are valid, identify any differences from this snapshot, and agree on the first implementation section before editing or committing.

## What has been done so far

- Reviewed the original project README, page structure, JavaScript application flow, puzzle configuration, puzzle renderers, local-storage helpers, safe/lockbox, reporting code, staff dashboard, and responsive CSS.
- Agreed the initial event direction with the project owner:
  - This is an individual/event experience rather than a classroom team competition.
  - The player name may be optional.
  - There should be no completion reporting or staff dashboard.
  - Keep the existing vanilla JavaScript approach; restructure rather than introduce a framework.
  - Retain puzzle mechanics initially, including a later, separate review of the first puzzle's mobile finger-obscuration issue.
  - Preserve the current refresh/resume behavior and keep a reset control.
  - Target GitHub Pages for hosting when the new repository is ready.
  - Intended institutional owner: `MMU-Library`.
  - Requested repository name: `TheAbsentProfessor-TechFest`.
  - Intended visibility: public.
  - No license file was selected; the original README says the project is not currently licensed for redistribution.
- Created a local clone at `TheAbsentProfessor-TechFest`, next to the original repository. The clone retains the source `main` history.
- The clone retained the original commit history and was clean before this handover was added: no implementation changes, no new commits, and no Git remote configured. Do not assume a remote repository has been created or linked merely because the owner has opened a repository/workspace.

## Current source baseline

The original is a static site: HTML, CSS, JavaScript, JSON configuration, and image assets. There is no package manifest, framework, bundler, automated test suite, or build step in the inspected project.

| Area | Current location | Observed responsibility |
|---|---|---|
| Main UI and entry/story markup | `index.html` | Entry form, story slides, help/accessibility buttons, puzzle grid, lockbox, modal containers, script loading |
| Main application flow | `js/app.js` | Entry, typewriter story, resume, puzzle-card rendering, modal navigation, reset, high contrast, help |
| Puzzle configuration | `data/config.json` | Puzzle IDs, titles, expected answers, hints, target safe code, reporting URL |
| Puzzle renderers | `js/puzzles.js` | Five puzzle interactions, including the email and reading-list puzzles |
| Saved state | `js/storage.js` | Team name, puzzle answers, unlock state, start time, session ID in localStorage |
| Safe and completion screen | `js/lockbox.js` | Puzzle grid, five safe dials, unlock validation, reporting call, success screen |
| Reporting | `js/reporting.js` | Local winner log, Supabase POST, optional Google Apps Script POST |
| Main styles | `css/style.css` | Global design, puzzle styles, responsive rules, modals |
| Staff pages | `staff/admin.html`, `staff/admin-config.html`, `staff/supabase.js` | Staff dashboard and supporting client/configuration UI |
| Documentation | `README.md` | Currently describes the team/classroom game, session codes, dashboard, reporting, and existing deployment |

### Existing game flow

1. `index.html` shows an entry screen requiring a team name and offering a session-code field.
2. `js/app.js` stores the team and session values in localStorage, then shows the story sequence.
3. The game UI is built from `appConfig.puzzles`; puzzle cards open a modal and dispatch to a renderer in `js/puzzles.js`.
4. Puzzle answers are stored by `puzzleId - 1` in an array in localStorage.
5. `js/lockbox.js` presents a grid and five dials. When the entered code matches `targetCode`, it marks the game unlocked, reports a completion, and replaces the lockbox with the success UI.
6. On reload, `js/app.js` detects a saved team name and resumes directly in the main game.
7. Reset clears the `absent_` localStorage item and reloads the page.

### Relevant current puzzle facts

- Puzzle IDs and display order are not identical. The current lockbox makes an explicit mapping. Avoid changing IDs or answer-array ordering casually.
- Current configured answers are `247`, `158`, `1423`, `2024`, `6471`.
- The current target code is `78227`, derived from the third character of each answer in the displayed puzzle order.
- The email puzzle's expected answer is configured in `data/config.json`; the renderer reads that value rather than hardcoding the answer.
- The reading-list URL is currently hardcoded in `js/puzzles.js`. The Tech Fest-specific URL has **not** been supplied in the conversation.
- The first puzzle is the opening-hours torch/canvas interaction. Existing canvas styling disables touch gestures; the owner reports that the behavior works, but a finger can obscure a number on mobile. Treat this as a distinct UX follow-up, not a reason to rewrite its mechanics in the first content pass.

## Owner-provided event content

### Puzzle 4: email chain

The supplied email text is the source of truth. Preserve its wording as given; do not rewrite it editorially.

**Email 1**

> Dear Professor Beback,  
> I hope your research into botanical adaptations and human night vision is progressing well  
> I wanted to signpost a resource that could be particularly useful for your students: Biomedical Engineering: Materials, Technology, and Applications by Hossein Hosseinkhani. It's a well-regarded guide that covers a wide range of topics related to your teaching.  
> It's available through the MMU Library. You can access it the usual way by visiting the Library Website and looking on Library Search.  
> Kind regards,  
> Alex Wheeler  
> Academic Liaison Librarian | Manchester Metropolitan University Library

**Email 2**

> Dear Alex,  
> Thanks for the recommendation – Biomedical Engineering : Materials, Technology, and Applications is an excellent choice, even if it doesn't quite help them see in the dark  
> However, I noticed you didn't include the year of publication. I do like to keep things up to date, especially when it comes to student resources.  
> I'll encourage my students to use Library Search and track down the most recent edition.  
> All the best,  
> Professor Al Beback  
> Faculty of Science and Engineering | Manchester Metropolitan University

**Answer:** `2022`.

The event branch should render the sender/recipient details consistently with the provided names and role information, and preserve the email's clues and intended Library Search activity. Before implementation, ask the owner if missing email metadata (addresses, subject lines, exact paragraph breaks) should be invented or simply omitted. Do not invent institutional email addresses.

### Puzzle 5: reading list

- Requested list title: **Tech Fest 2027 | Manchester Metropolitan University**
- Owner says the code remains the same and a note has been added to an entry on the list.
- Keep current expected answer `6471` unless the owner later changes it.
- The actual new reading-list URL has not yet been provided. Do not keep the old URL under the new event title or guess a replacement.

### Completion screen

Replace the classroom/team-oriented success message with the requested copy:

- **Safe Unlocked**
- **Case Solved**
- **Pat yourself on the back**
- **Great work, detective.**

No facilitator announcement, winning-team message, or promise that a completion was recorded should remain in the event build.

## Important decisions and open concerns

### 1. Public-repository rights: resolve before public push

The original README states: “Not currently licensed for redistribution.” A public institutional repository would copy source code and assets into a new location. Do not publish that copy publicly until the owners/institution confirm the rights to redistribute the code, text, logo, photographs, and other assets, and choose an approved license or confirm an appropriate no-license approach.

The owner selected “No license file (preserve current position)” for now. That is not equivalent to permission to publish a public copy. This is a gate before creating/pushing the public repository or enabling public Pages. Do not silently add an open-source license.

### 2. Repo and remote are not verified

At clone setup, GitHub CLI was unavailable and installation was cancelled. The owner later said they opened the new repository, but no remote URL or authenticated push was verified. The local clone intentionally has no `origin`. Check the repository URL, owner, visibility, default branch, and current contents before adding a remote. Do not overwrite or force-push to an existing repository.

### 3. Reporting credentials and endpoints

The original `js/reporting.js` includes a Supabase URL and public anon key and sends completion data to Supabase; it also optionally sends to a Google Apps Script URL from config/localStorage. The event version is intended to have no reporting. Remove unused reporting code, endpoint configuration, staff UI, and script references from the event copy rather than merely hiding the dashboard. Do not copy credential strings into documentation, commits, chat prompts, or new code.

The Supabase anon key in a browser app is not a server-side secret, but the project should still review its database access policies and whether the original endpoint/data should remain active. That is outside the event rebuild unless specifically authorized.

### 4. Local state shape and migration

`js/storage.js` currently uses one localStorage key (`absent_`) and stores `teamName`, `sessionId`, `puzzleAnswers`, `lockboxUnlocked`, and `startTime`. Consider how a player with old classroom data will behave if they visit a deployment using the same origin. The new GitHub Pages repository will normally have a different origin, but local development and custom domains can differ.

Do not silently reinterpret legacy state. A deliberate event state schema (potentially with a version field and a new storage key) is safer. Preserve resume-on-refresh and reset semantics, with focused tests or a written smoke checklist.

### 5. Accuracy of existing comments/docs

Review rather than trust comments in the source. For example, the lockbox source has a target-code comment that does not agree with the current configured target code. Update only documentation/comments directly affected by a code change; avoid broad unrelated cleanup.

## Recommended implementation structure

Keep the first pass in the existing static/vanilla setup. There is no current evidence that a framework or build system is needed. A modularization can happen incrementally without forcing a large rewrite.

Possible eventual layout (not a required immediate move):

```text
index.html
css/
  style.css
data/
  config.json
js/
  app.js
  config.js
  storage.js
  puzzles.js
  lockbox.js
  reporting.js       # remove from event version if unused
staff/                # remove from event version if unused
images/
```

Only if later justified by complexity, migrate toward:

```text
src/
  app.js
  state/
    storage.js
  puzzles/
    index.js
    opening-hours.js
    email-chain.js
    reading-list.js
  ui/
    entry-screen.js
    modal.js
    lockbox.js
  styles/
    base.css
    puzzles.css
```

Do not move every file simply to match this sketch. Prefer low-risk functional boundaries and keep GitHub Pages deployment simple.

### Proposed event state shape

This is a design sketch, not a decision to implement verbatim:

```js
{
  version: 1,
  displayName: "",
  puzzleAnswers: ["", "", "", "", ""],
  lockboxUnlocked: false,
  startTime: null
}
```

Possible helper API:

```js
loadState()
saveState(state)
setDisplayName(name)
getDisplayName()
updatePuzzleAnswer(puzzleId, answer)
getPuzzleAnswer(puzzleId)
isLockboxUnlocked()
setLockboxUnlocked(unlocked)
setStartTime()
resetGame()
```

The existing positional answer array and puzzle ID mapping are coupled to current code. Before refactoring, establish one canonical mapping and test each puzzle-to-lockbox row. Do not use a partial rewrite that silently shifts the safe code.

### Proposed UI flow

```text
Entry (optional display name, or direct start)
  -> Story / mission
  -> Game (puzzles + lockbox)
  -> Completion

Refresh at any point -> resume saved game state
Reset -> confirm if desired -> clear event state -> return to entry
```

Before removing the display-name screen entirely, confirm whether the owner still wants a name field. The recorded decision is “optional display name only”; that can mean an optional field at entry, or no entry screen with a name collected elsewhere. Prefer the least disruptive interpretation and confirm with the owner.

## Methodical work plan

Each section should be a separately reviewable diff. Keep the original repository untouched. Do not commit until the owner reviews and agrees with the current section's scope.

### Phase 0 — repository and rights validation

1. Verify the destination folder and repository URL.
2. Verify the new repository belongs to `MMU-Library`, has the requested name and visibility, and is empty or contains only expected setup files.
3. Confirm institutional permission to publish the source/assets publicly and establish the license decision.
4. Add the remote only after confirmation; never force-push.
5. Capture a clean baseline (`git status`, branch, commit) and record the original source commit.

**Exit condition:** repository ownership, visibility, publication rights, and baseline are clear. No code change is needed for this phase.

### Phase 1 — event entry, identity, and flow

Likely files: `index.html`, `js/app.js`, `js/storage.js`, `css/style.css`.

1. Replace team name/session code with optional display-name behavior.
2. Remove team/session labels and all team-specific prompts.
3. Keep the story and puzzle flow unless the owner separately approves story changes.
4. Preserve automatic resume after refresh.
5. Keep reset and make its confirmation accurate for a single player's local progress.
6. Ensure direct-start or blank optional name behavior is explicit and accessible.

**Acceptance checks:**

- An empty optional name does not prevent starting.
- A non-empty name is safely displayed as text, not interpolated as executable HTML.
- Refresh resumes the saved game without demanding team/session data.
- Reset returns to a usable start state and removes only the event game's state.
- No team-name or session-code UI remains.

### Phase 2 — remove classroom reporting and staff dashboard

Likely files: `index.html`, `js/app.js`, `js/lockbox.js`, `js/reporting.js`, `data/config.json`, `staff/`, `README.md`.

1. Remove `reporting.js` from the event page and remove all calls to `reportSuccess`.
2. Remove Google Apps Script and Supabase URL/key references from the event copy.
3. Remove the staff dashboard/config pages from the event repo if they have no event purpose.
4. Remove winner-log localStorage writes.
5. Ensure the completion screen never claims that data was reported or recorded.
6. Check runtime network requests during a full completion: puzzle resources only, no reporting endpoint.

Do not edit the original repo. Do not copy secrets into the handover or test logs.

### Phase 3 — content-only puzzle updates

Likely files: `js/puzzles.js`, `data/config.json`.

1. Update Puzzle 4 email text using the exact supplied wording.
2. Set its configured answer to `2022`.
3. Ensure hint text refers to the correct book/publication year; do not over-reveal unless the owner requests that.
4. Obtain the actual Tech Fest reading-list URL.
5. Change the reading-list title/link only after receiving the URL.
6. Keep Puzzle 5 expected answer `6471`, as requested, and confirm the note is available in the linked list.
7. Avoid changing surrounding narrative wording because the owner has already prepared the wording.

**Acceptance checks:**

- `2022` is accepted; `2024` is not.
- The reading-list link opens the correct event list in a separate tab and has safe `rel` attributes.
- The existing answer remains accepted for Puzzle 5.
- Email and external link fit narrow screens without horizontal overflow.

### Phase 4 — completion UI

Likely file: `js/lockbox.js`.

1. Replace the completion strings with the requested four lines.
2. Remove team, facilitator, winner, and reporting references.
3. Keep the unlock animation/confetti only if it remains performant and respects reduced-motion preferences.
4. Ensure completion still renders after reload when unlock state is saved.

**Acceptance checks:** correct safe code unlocks once, completion copy is exact, refreshing stays completed, and no reporting call occurs.

### Phase 5 — responsive and accessibility pass

Likely files: `css/style.css`, `index.html`, `js/app.js`, and targeted puzzle code only when necessary.

Audit at minimum: 320px, 360/375px, 390/414px, tablet portrait, desktop, landscape phone, and with the mobile keyboard open.

1. Check viewport units and scroll behavior for entry/story/help/puzzle modals.
2. Ensure controls are comfortably tappable (aim for at least 44 by 44 CSS pixels).
3. Ensure safe dials, puzzle cards, tables, email content, and buttons do not cause horizontal scrolling.
4. Check focus order, visible focus, dialog semantics, Escape-to-close where appropriate, and focus restoration.
5. Announce puzzle feedback and success using appropriate live regions.
6. Respect `prefers-reduced-motion` for confetti and animation.
7. Preserve high-contrast mode, test it on the updated UI, and ensure its state does not conflict with game reset.

### Phase 6 — first puzzle mobile usability follow-up

The owner specifically called out the first puzzle as hard to see because the player's finger can cover the number. Preserve functionality while investigating options such as:

- Render a magnified/offset torch preview ahead of the touch point.
- Display captured digits in a clear, persistent result rail separate from the finger.
- Add keyboard/pointer alternatives and ensure the touch target is not the only interaction.
- Consider a two-finger-independent reveal lens only after testing touch ergonomics.

Do not select a solution by speculation. Prototype and test on a real phone; maintain the original puzzle behavior as fallback until validated.

### Phase 7 — verification and deployment

1. Use a local HTTP server; opening `index.html` as a `file://` URL is not equivalent because the app fetches JSON.
2. Verify every puzzle, wrong answers, hints, answer claiming, lockbox, completion, refresh, reset, and high-contrast mode.
3. Check browser console/network for errors and unexpected reporting calls.
4. Re-read all event wording and external links against owner-provided sources.
5. Review the final diff and run focused automated checks if test tooling has been added.
6. Update the README for the individual event flow, local testing, deployment, and license/attribution status.
7. Push to the institutional repository only after rights approval and owner review.
8. Configure GitHub Pages from the agreed branch/root, then verify the actual public URL on mobile and desktop.

## Git and review discipline

- Keep work on the Tech Fest clone only.
- Do not modify the original classroom repository or its remote.
- Before each section, check `git status` and inspect the relevant files in the current repository.
- Make one coherent change set at a time; review `git diff --check` and `git diff`.
- Do not commit until the owner approves the section and any relevant open question.
- Never force-push to the new repository.
- Do not commit credentials, private event data, unapproved images, or an unapproved license.
- If using commits, use concise messages such as:

```text
feat: replace team entry with event player flow
refactor: remove classroom completion reporting
content: update email-chain puzzle for Tech Fest
content: point roadmap puzzle to Tech Fest list
feat: update event completion screen
style: improve mobile puzzle and modal layouts
docs: document Tech Fest setup and deployment
```

## Suggested first message for the next repository chat

> Please read `HANDOVER.md` and independently inspect the current repository before editing. The handover describes a proposed plan, not blanket approval. First report any discrepancies, licensing/publication concerns, security/privacy concerns, and technical risks you find. Confirm the repository URL and whether it is empty; do not push or commit. Then propose the smallest Section 1 diff, including exact files and acceptance checks, and wait for approval before implementation. Preserve the original classroom repository and do not invent the missing Tech Fest reading-list URL or email addresses.

## Snapshot caveat

This document reflects the source files inspected and decisions recorded during the planning conversation on 23 November 2026. Re-check the actual repository, current owner decisions, URLs, and institutional publishing requirements before acting. The handover itself is the only file added in the local Tech Fest clone at this stage.
