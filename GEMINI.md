# Capoeira Studio

Read `AGENTS.md` first. It has the entry point and query CLIs.

## Context Read Order

1. `AGENTS.md` — entry point, query CLIs
2. `specs/README.md` — read order, scope, rules
3. `specs/schema.md` — auto-generated domain types reference
4. `specs/system-design.md` — architecture

For movement authoring: also read `src/authoring/types.ts` and `src/authoring/movements/index.ts`.

## Key Rules

- `content/movements/universe.json` is generated — never hand-edit; run `npm run author:build`
- Run `npm test` before claiming completion
- Don't change rendered figures during refactors
- Use the query CLIs below instead of grepping universe.json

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
