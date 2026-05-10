# Claude Code Instructions

Start at `AGENTS.md`. It is the Codex/agent guidance layer and should be
read before any specs.

## Key Rules

- `content/movements/universe.json` is generated — never hand-edit
- Run `npm test` before claiming completion only for source/content/runtime changes
- Don't change rendered figures during refactors
- Do not read `specs/archive/` unless a task explicitly points there

## Context Read Order

For any task, read only the minimal setup surface:

1. `AGENTS.md` — entry point, query CLIs
2. One task brief under `specs/agents/`
3. `specs/schema.md` only before editing pose atoms or recipes
4. The source file you are editing

`specs/README.md`, `specs/tasks.md`, `specs/system-design.md`, and glossary
docs are lookup references, not default startup context. If you update
`specs/tasks.md`, read only the relevant task subsection.

For docs/Markdown-only changes, review the diff and skip the build/test loop.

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
