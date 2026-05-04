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
Use `phase-3-handoff.md` only for later Phase 3 planning. It is not the current Phase 2 execution contract.

## Current Scope

Phase 1 beta is complete:

```text
hand-authored Au JSON -> TypeScript validation -> SVG projection -> front-view pose strip
```

Phase 2 is active:

```text
owner pattern language -> multi-movement universe -> CLI-rendered glossary strips
```

Active Phase 2 now continues with:

1. Rework `Queixada`: insert/reference `Step Fienta` between CP1 and the low evasion; keep the low evasion named `Esquiva de Lado`.
2. Add/support `au_de_uma_mao` (`Au de uma mão`), the one-hand cartwheel.
3. Add/support `au_sem_mao` (`Au sem mão`), the no-hand/aerial cartwheel.
4. Add/support `Esquiva de Lado`.
5. Add/support `Step Fienta`.
6. Add `Martelo`.
7. Add `Armada`.
8. Add `Chapa`.
9. Add `Meia Lua de Compasso`.

Do not expand Phase 2 into Phase 3 browser work, animation, parser, database product, MediaPipe capture pipeline, Rust/WASM engine, Movement Studio, hosted browser app, or ML workflow unless the specs are updated first.

## Agent Rules

- Treat the Markdown specs here as the current product and implementation contract.
- Treat old docs outside this directory as background only when they conflict with this pack.
- Keep `system-design.md` updated when architecture, domain flow, movement composition, validation, rendering, or artifact workflows change.
- Prefer the existing repo shape and simple TypeScript implementation.
- Before claiming completion, run the relevant local checks, usually `npm test`.
- When movement CPs or rendered outputs change, update the root README and run the dedicated README artifact render command so the displayed movement strip stays current.
