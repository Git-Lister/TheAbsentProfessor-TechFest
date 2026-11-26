# Development Guide — The Absent Professor: Tech Fest

## Sequence
Architect (owner) defines scope → Implementer (OpenCode + DeepSeek) inspects and asks → Architect approves → Implementer edits → Architect reviews/tests → Commit.

No edits before scope approval. No commit without review. No invented content.

## Roles
- Architect: scope, decisions, review, commit approval.
- Implementer: inspection, code changes from approved scope.
- Version control: local Git until the new repo is created.

## Tranche rules
A tranche is one small, reviewable change set:
- Has explicit files and acceptance checks.
- Leaves the site working.
- Does not depend on unfinished future work.
- Produces one conventional commit.

## Prompt rules
Every prompt is scoped, states files to read and not touch, states acceptance checks, and says “do not invent missing content; ask”.

## Review checklist
- Matches approved scope.
- No dashboard/reporting/staff remnants.
- No secrets or copied credentials.
- Puzzle answers and target code still consistent.
- Completion copy exact.
- Commit message conventional.

## Prompt archive
Each tranche archives its directive and actual-output summary under
`prompts/tranche-NN/`. The archive is in scope and is committed with the tranche.

## Timekeeping
Completion time is measured from the player's start (`startTime`) and frozen
at unlock (`completedAt` / `finalElapsedSeconds`). Re-rendering a completed
game must show the frozen time, not time since start. If no start time exists,
show `0m 0s` rather than hiding the line.

## Out of scope for now
ADRs, session logs, automated tests, dependency management, release policy.
Revisit only if the project grows beyond a static site.