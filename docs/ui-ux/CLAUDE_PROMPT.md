# Claude Code – UI/UX instructions

## Suggested CLAUDE.md addition

```md
## MyPM UI/UX Rules

For frontend UI work, follow:
- `.claude/skills/mypm-uiux/SKILL.md`
- `docs/ui-ux/DESIGN_SYSTEM.md`
- `docs/ui-ux/IMPLEMENTATION_PLAN.md`

Preserve all four themes: Sáng, Tối, Pastel Brown and Grey Paper.
Preserve current pill button shape and uppercase convention unless separately approved.
Do not change business logic, API, database, authentication, permissions, URL state,
persistence semantics, keyboard shortcuts or save behavior as part of visual work.

Prefer evolving existing shared components and tokens over introducing duplicates.
Implement one approved batch at a time. Verify changed components in all four themes.
```

## First prompt: prepare Batch 0

Read the MyPM UI/UX skill and the documents in `docs/ui-ux/`.

Review the existing repository and prepare Batch 0 only:
1. Confirm the current branch and working tree state.
2. Confirm baseline scripts for lint, typecheck, tests and build from package.json.
3. Identify current four-theme selectors and token definitions.
4. Verify the audit evidence and referenced source locations.
5. Identify critical workflows and existing tests.
6. Verify the production exposure of the seed/reset UI.
7. Produce a batch plan with exact files and test cases.

Do not modify source code in this task. Do not run commands that could modify database or production data. Do not start the app against `.env.local` or real database unless the project owner explicitly approves a safe local setup.

## Prompt for each approved batch

Implement only Batch [N] from `docs/ui-ux/IMPLEMENTATION_PLAN.md`.

Before editing:
- inspect exact component and call sites;
- identify behavior and selectors that must remain;
- state files to be changed and risks.

During implementation:
- reuse existing tokens and components;
- do not change API/domain/store/sync/server logic;
- do not introduce unrelated refactors;
- preserve all four themes.

After implementation:
- run only safe, relevant checks;
- test existing workflows;
- inspect screenshots at agreed widths;
- report exact commands and results;
- stop if a requirement implies behavior or data-contract changes.
