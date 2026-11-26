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

## Out of scope for now
ADRs, prompt archive, session logs, automated tests, dependency management, release policy. Revisit only if the project grows beyond a static site.