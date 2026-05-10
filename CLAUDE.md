# Claude Code Instructions

Start at `specs/README.md`. It has the read order, scope, and rules.

## Key Rules

- `content/movements/universe.json` is generated — never hand-edit
- Run `npm test` before claiming completion
- Don't change rendered figures during refactors
- Read `specs/archive/llm-authoring-handoff.md` when touching the authoring compiler

## Context Read Order

For any task, read these first (minimal setup surface):

1. `AGENTS.md` — entry point, query CLIs
2. `specs/README.md` — read order, scope
3. `specs/schema.md` — auto-generated domain types reference (replaces reading `src/domain/types.ts` + `src/domain/schema.ts` directly)
4. `specs/system-design.md` — architecture

For movement authoring tasks, also read:
- `specs/agents/authoring-new-movement.md` (if it exists)
- `src/authoring/types.ts` — recipe DSL shapes
- `src/authoring/movements/index.ts` — registry of all recipes

## Querying the Universe

Use these CLIs instead of grepping `universe.json` directly:

```bash
npm run author:list -- --scope=poses --json              # all pose atoms
npm run author:list -- --scope=movements --json          # all movements
npm run author:list -- --scope=poses --filter stance=rlb # filter by stance
npm run author:describe -- GINGA_RLB                     # pose card
npm run author:describe -- au                            # movement card
npm run author:storyboard au                             # checkpoint table
```

## Ignore These Directories

Do not read or search in:
- `.archive/` — deprecated docs, quarantined
- `node_modules/`
- `dist/`
- `output-movements/` — committed render artifacts, not source
- `temp/` — scratch PDFs and notes
- `exports/`
