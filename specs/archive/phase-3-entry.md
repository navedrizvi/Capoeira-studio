# Phase 3 Entry Point

> Read this first. Read everything else only if this doc points at it.

## What you can assume already works

- The domain has stance, parity validation, `derived_from` pose reuse, sparse transitions, runtime mirror, and a sequencia resolver.
- Pose atoms live in modular JSON, movement composition lives in TypeScript recipes, and `content/movements/universe.json` is generated for runtime loading.
- The CLI renders single movements and sequencias to static SVG strips.
- `npm test` is split: `test:pure` for assertions, `render:readme` for artifacts, `check:artifacts-fresh` as the gate.
- The domain layer (`src/domain/*`) imports nothing from `node:*` and is browser-safe. Re-exports are in `src/domain/index.ts`.

## What Phase 3 builds

The Sequencia Notebook MVP:

1. Free-text sequencia input (aliases, did-you-mean).
2. Stitched strip with stance trace under it.
3. Loud, fixable stance-mismatch UI.
4. Mechanical clip player (SLERP, 24fps; no ML).
5. localStorage save/list/load.
6. Whole-sequencia mirror toggle.
7. Variant chips for ambiguous moves.

See [`phase-3-handoff.md`](phase-3-handoff.md) for full scope.

## The four files that matter

| File | What it does |
| --- | --- |
| [`src/domain/index.ts`](../src/domain/index.ts) | Browser-safe domain re-exports. Import from here, not individual files. |
| [`src/domain/schema.ts`](../src/domain/schema.ts) | `parseCapoeiraUniverseJson`, `resolveMovement`. Pure. |
| [`src/domain/sequencia.ts`](../src/domain/sequencia.ts) | `resolveSequencia`. Pure. Throws on stance mismatch. |
| [`src/domain/mirror.ts`](../src/domain/mirror.ts) | `mirrorPose`. Pure. |

## What Phase 3 must not do

- No CondMDI / ML in the runtime.
- No accounts, backend, hosted DB, auth.
- No pattern-language renderer as a user feature.
- No new movements in this phase. Phase 3 starts after the active Phase 2 glossary rows are complete; the notebook consumes that universe rather than expanding it.
- No silent stance-mismatch auto-fix. Throw loud first; conversational fixes are a follow-up.

## Build order (recommended)

1. Token parser + alias normalizer (pure TS, unit-tested).
2. React/Vite SPA scaffold loading `universe.json` over HTTP.
3. Stitched-strip view using existing `renderMovementStripSvg` over a `ResolvedSequencia`.
4. Stance-trace ribbon under the strip.
5. Mismatch error UI.
6. Variant chip component.
7. Mirror toggle.
8. Clip player (separate module, deterministic SLERP).
9. localStorage persistence layer.

Each step ships independently. Do not bundle.

## Verification

`npm run test:pure` and `npm run check:artifacts-fresh` must stay green at every step.
