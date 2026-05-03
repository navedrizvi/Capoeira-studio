# Agent Start Here

This directory is the agent-neutral spec pack for Capoeira Studio.

This `specs/` directory is the canonical source of truth for product and implementation specs.

## Read Order

1. `capoeira-sequencia-mvp/00-agent-brief.md`
2. `capoeira-sequencia-mvp/requirements.md`
3. `capoeira-sequencia-mvp/design.md`
4. `capoeira-sequencia-mvp/lld-module-contracts.md`
5. `capoeira-sequencia-mvp/tasks.md`

Use `mvp-resource-capture-plan.md` only when working on Au content quality or pose readability.

## Current Scope

The current beta is intentionally small:

```text
hand-authored Au JSON -> TypeScript validation -> SVG projection -> front-view pose strip
```

Do not expand the beta into a parser, database product, MediaPipe capture pipeline, Rust/WASM engine, Movement Studio, broad glossary, or ML workflow unless the specs are updated first.

## Agent Rules

- Treat the Markdown specs here as the current product and implementation contract.
- Treat old docs outside this directory as background only when they conflict with this pack.
- Prefer the existing repo shape and simple TypeScript implementation.
- Before claiming completion, run the relevant local checks, usually `npm test`.
