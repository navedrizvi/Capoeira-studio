# Agent Brief - Capoeira Sequencia Beta MVP

Read this first before changing code, content, tests, or docs for the beta.

This spec pack is intentionally agent-neutral. The canonical files live under `specs/`.

## Product Target

Phase 1 built the smallest useful beta: a local TypeScript/SVG renderer for one movement, `au`.

```text
modular pose JSON + TypeScript movement recipes
  -> generated content/movements/universe.json
  -> runtime validation
  -> front-view projection
  -> CLI-rendered SVG stick-figure strips
```

Phase 2 is now active. It keeps the CLI/filesystem renderer but expands the domain through the owner's pattern language and the root README movement glossary.

The additive Au refresh and the foundational support movements are already implemented. The current Au strip has seven CPs: right-leg-back Ginga entry, the five core Au poses, and right-leg-back Ginga exit.

The pre-Phase 3 authoring simplification is already implemented: pose anatomy lives in modular JSON, movement composition lives in TypeScript recipes, and `content/movements/universe.json` is the generated runtime read model. Current Phase 2 has one remaining product task: complete every blank row in the root `README.md` movement glossary with real movement content and rendered CLI artifacts. The pending rows are four Martelo variants, `Chapa`, `Armada`, and two `Meia Lua de Compasso` variants. Do not add placeholder rendered rows for unfinished movements.

Treat `docs/capoeira_feedback_5_3.md` as the current high-level quality feedback. Before Phase 2 is considered complete, the shareable glossary should address the visible capoeira truth issues called out there: Ginga should eventually pass through an upright `PARALELA` / `GINGA_BASE` atom rather than Cocorinha, base stances should keep grounded feet and athletic width, kick pose ordering should follow the actual load/arc/impact/recovery mechanics, Bênção chamber work should be a deliberate content revision rather than an accidental `MLF_CP3` insertion, Cocorinha hands need a deliberate support or guarda position, and user-facing names should use `Step Finta` and `Bênção` where practical.

Compatibility rule: do not change existing rendered CP order, pose geometry, or README-visible figures during architecture/refactor work. Current `ginga` intentionally renders through Cocorinha, and current `bencao` intentionally remains a five-CP row, until an explicit owner-approved content-quality task changes them.

Phase 3 starts after the README glossary is complete. Its product is the Sequencia Notebook MVP: free-text sequencia input with aliases and did-you-mean feedback, stitched strips with stance trace, loud/fixable mismatch messages, deterministic 24fps mechanical clips, localStorage saves, whole-sequencia mirroring, and variant chips for ambiguous moves. CondMDI/MDM, accounts, hosted backend, broad parser work, and visual-styling polish are not Phase 3 MVP work.

The first output should remain usable rendered movement artifacts. No landing page, no marketing shell, no broad app scaffold.

## Hard Boundaries

Do not add these to the beta unless the requirements change:

- Rust or WASM
- parser or LLM provider
- MediaPipe or video capture
- database, auth, accounts, or hosted backend
- Movement Studio
- broad glossary implementation beyond the explicit Phase 2 movement list in `../movement-glossary.md`
- Carybe or historical-art stylization
- animation interpolation beyond the currently authored canonical panels

## Source Of Truth

- Product behavior: `requirements.md`
- Architecture and repo shape: `design.md`
- Concrete module contracts: `lld-module-contracts.md`
- Work checklist: `tasks.md`
- End-to-end architecture: `../system-design.md`
- Phase 2 handoff: `../phase-2-handoff.md`
- Phase 2 movement glossary: `../movement-glossary.md`
- Phase 2 pose authoring simplification: `../pose-authoring-simplification.md`
- Phase 2 pattern language: `../pattern-language.md` and `pattern-language.md`
- Au content readability: `mvp-resource-capture-plan.md`
- Runtime content: `content/movements/universe.json`

If older docs disagree with this pack, follow this pack.

## Implementation Posture

- Keep changes small and directly tied to the CLI movement-rendering pipeline.
- Preserve the existing simple TypeScript layout unless a spec explicitly says otherwise.
- Validate movement JSON before rendering.
- Surface loading and schema errors visibly.
- Keep filesystem content local and committed. Modular pose JSON plus TypeScript movement recipes are the human authoring source; keep `content/movements/universe.json` as the generated runtime read model.
- Keep the root README rendered movement strip current; use the dedicated README artifact render command when committed preview SVGs should change.
- Run relevant checks before reporting completion, usually `npm test`.
