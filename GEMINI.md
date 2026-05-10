# Capoeira Studio

Read `AGENTS.md` first. It is the Codex/agent guidance layer and should be
read before any specs.

## Context Read Order

1. `AGENTS.md` — entry point, query CLIs
2. One task brief under `specs/agents/`
3. `specs/schema.md` only before editing pose atoms or recipes
4. The source file you are editing

`specs/README.md`, `specs/tasks.md`, `specs/system-design.md`, and glossary
docs are lookup references, not default startup context. If you update
`specs/tasks.md`, read only the relevant task subsection.

## Key Rules

- `content/movements/universe.json` is generated — never hand-edit; run `npm run author:build`
- Run `npm test` before claiming completion only for source/content/runtime changes
- Don't change rendered figures during refactors
- Use the query CLIs below instead of grepping universe.json
- For docs/Markdown-only changes, review the diff and skip the build/test loop

## Query CLIs

```bash
npm run author:list -- --scope=poses --json
npm run author:list -- --scope=movements --json
npm run author:describe -- GINGA_RLB
npm run author:describe -- au
npm run author:storyboard au
```

## Ignore These Directories

Do not read or search in:
- `.archive/` — deprecated docs, quarantined
- `node_modules/`
- `dist/`
- `output-movements/` — committed render artifacts, not source
- `temp/`
- `exports/`
