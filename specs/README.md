# Agent Start Here

This directory is the agent-neutral spec pack for Capoeira Studio.

This `specs/` directory is the canonical source of truth for product and implementation specs.

## Read Order

1. `phase-2-handoff.md`
2. `system-design.md`
3. `movement-glossary.md`
4. `pattern-language.md`
5. `capoeira-sequencia-mvp/00-agent-brief.md`
6. `capoeira-sequencia-mvp/requirements.md`
7. `capoeira-sequencia-mvp/design.md`
8. `capoeira-sequencia-mvp/lld-module-contracts.md`
9. `capoeira-sequencia-mvp/tasks.md`
10. `capoeira-sequencia-mvp/pattern-language.md` when working directly from the image-derived Phase 2 movement notes

Use `mvp-resource-capture-plan.md` only when working on Au content quality or pose readability.

## Current Scope

Phase 1 beta is complete:

```text
hand-authored Au JSON -> TypeScript validation -> SVG projection -> front-view pose strip
```

Phase 2 is active:

```text
owner pattern language -> multi-movement universe -> CLI-rendered glossary strips
```

Active Phase 2 movement order is `Ginga`, `Meia Lua de Frente`, then `Queixada`, with `Cocorinha` and `Esquiva gelada` as required supporting movement definitions.

Do not expand Phase 2 into a parser, database product, MediaPipe capture pipeline, Rust/WASM engine, Movement Studio, hosted browser app, or ML workflow unless the specs are updated first.

## Agent Rules

- Treat the Markdown specs here as the current product and implementation contract.
- Treat old docs outside this directory as background only when they conflict with this pack.
- Keep `system-design.md` updated when architecture, domain flow, movement composition, validation, rendering, or artifact workflows change.
- Prefer the existing repo shape and simple TypeScript implementation.
- Before claiming completion, run the relevant local checks, usually `npm test`.
- When movement CPs or rendered outputs change, update the root README and run the dedicated README artifact render command so the displayed movement strip stays current.
