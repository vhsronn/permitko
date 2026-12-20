# Contributing to PermitKo

Every task is an issue on the PermitKo project board. Read its goal and acceptance criteria before you start, and follow these naming rules.

## Issue keys

Each issue has a key `PK-NN`, where NN is the issue number with two digits (issue #9 is `PK-09`). Use the key everywhere you mention the task: in branch work, commits, pull requests and sprint notes.

| Item | Format | Example |
|---|---|---|
| Task issue | `PK-NN: Short title` | `PK-09: New business permit application form` |
| Bug issue | `Bug: short description` | `Bug: renewal form loses the barangay` |
| Milestone | `Sprint N` | `Sprint 2` |

Write the issue title as a short noun phrase in sentence case, naming what gets built, for example `PK-31: Audit log viewer` or `PK-06: Login, logout, and role-based access`. Put the use case and requirement numbers in the issue description under **References**, not in the title.

## Branches

- `main` holds released work. `dev` is where finished tasks are merged.
- Never write code on `main` or `dev`. Branch from the latest `dev`:

```
git checkout dev
git pull origin dev
git checkout -b feature/application-form
```

- Name the branch by type, in lowercase words joined by hyphens: `feature/<short-name>`, `fix/<short-name>` or `docs/<short-name>`.

## Commits

Start every commit message with a lowercase type and end it with the issue key:

```
feat: add the new permit application form (PK-09)
fix: keep the barangay when a renewal is prefilled (PK-10)
docs: add the class diagram explanation (PK-34)
```

| Type | Use it for |
|---|---|
| `feat:` | A new feature or screen |
| `fix:` | A bug fix |
| `docs:` | Documentation and diagrams |
| `refactor:` | Code changes that do not change behavior |
| `test:` | Tests |
| `chore:` | Setup and housekeeping with no issue |

## Pull requests

- Open the pull request into `dev`.
- Title: `PK-NN: Title`, the same as the issue.
- Write `Closes #NN` in the description and fill in the checklist.
- Ask a teammate to review. Do not merge your own pull request.

## Labels

Every issue has one or more type labels (`backend`, `frontend`, `database`, `docs`, `testing`) and exactly one priority label (`priority: M`, `priority: S` or `priority: C`). See the [sprint plan](docs/sprint-plan.md#labels).

## Files

- Documentation lives in `docs/` and uses lowercase names joined by hyphens, for example `docs/sprint-plan.md`.
- Sprint reports are saved as `docs/sprints/sprint-N-report.md`.
