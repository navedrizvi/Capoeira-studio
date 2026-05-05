# Agent Start Here

This directory is the agent-neutral spec pack for Capoeira Studio.

This `specs/` directory is the canonical source of truth for product and implementation specs.

## Read Order

1. `phase-2-handoff.md`
2. `system-design.md`
3. `pose-authoring-simplification.md`
4. `movement-glossary.md`
5. `pattern-language.md`
6. `capoeira-sequencia-mvp/00-agent-brief.md`
7. `capoeira-sequencia-mvp/requirements.md`
8. `capoeira-sequencia-mvp/design.md`
9. `capoeira-sequencia-mvp/lld-module-contracts.md`
10. `capoeira-sequencia-mvp/tasks.md`
11. `capoeira-sequencia-mvp/pattern-language.md` when working directly from the image-derived Phase 2 movement notes

Use `mvp-resource-capture-plan.md` only when working on Au content quality or pose readability.
Use `phase-3-handoff.md` only after the Phase 2 README movement glossary is complete. It is the current Phase 3 planning contract, not the active Phase 2 implementation contract.

## Current Scope

Phase 1 beta is complete:

```text
hand-authored Au JSON -> TypeScript validation -> SVG projection -> front-view pose strip
```

Phase 2 is active:

```text
modular pose JSON + TypeScript movement recipes -> generated universe JSON -> CLI-rendered glossary strips
```

The pre-Phase 3 pose authoring simplification has landed. Humans now author anatomical pose atoms in `content/movements/poses/*.json` and movement composition in `src/authoring/movements/*.ts`; `content/movements/universe.json` is the generated, committed CLI read model. Keep using `pose-authoring-simplification.md` as the authoring contract for new Phase 2 glossary work.

The remaining product task is still to complete the root `README.md` movement glossary list with rendered, committed CLI artifacts for every blank glossary row. The pending README rows are:

1. `Martelo - front leg - land sideways`
2. `Martelo - front leg - land back`
3. `Martelo - back leg - land sideways`
4. `Martelo - back leg - land back`
5. `Chapa`
6. `Armada`
7. `Meia Lua de Compasso - two hands`
8. `Meia Lua de Compasso - one hand`

Current rendered movement rows are compatibility-sensitive content. Do not change existing CP order, pose geometry, or README-visible figures as part of architecture/refactor work. In particular, the current rendered Ginga row intentionally preserves the legacy Cocorinha middle beat and the current rendered Bênção row intentionally stays five CPs without inserting `MLF_CP3`; those visible corrections require explicit owner-approved content-quality work.

Before marking Phase 2 complete, address the high-level content-quality feedback in `docs/capoeira_feedback_5_3.md` where it affects shareable glossary truth: Ginga should eventually route through an upright base/paralela instead of Cocorinha, Ginga base feet should be grounded and wide enough, kick pose order should be mechanically truthful, Bênção chamber work must be a deliberate content revision rather than a hidden refactor side effect, Cocorinha hands need a deliberate position, and naming should use `Step Finta` and `Bênção` in user-facing prose while slugs may remain ASCII.

Phase 3 starts after that README glossary completion. Its target is the Sequencia Notebook MVP: free-text sequencia input, stitched strip with stance trace, loud/fixable stance mismatch feedback, deterministic mechanical clip playback, localStorage saves, whole-sequencia mirror, and variant chips. Do not expand Phase 2 into Phase 3 browser work, animation, parser, database product, MediaPipe capture pipeline, Rust/WASM engine, Movement Studio, hosted browser app, or ML workflow before the Phase 2 glossary is done.

## Agent Rules

- Treat the Markdown specs here as the current product and implementation contract.
- Treat old docs outside this directory as background only when they conflict with this pack.
- Keep `system-design.md` updated when architecture, domain flow, movement composition, validation, rendering, or artifact workflows change.
- Prefer the existing repo shape and simple TypeScript implementation.
- Before claiming completion, run the relevant local checks, usually `npm test`.
- When movement CPs or rendered outputs change, update the root README and run the dedicated README artifact render command so the displayed movement strip stays current.
