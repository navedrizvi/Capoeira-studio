# Agent Brief - Capoeira Sequencia Beta MVP

Read this first before changing code, content, tests, or docs for the beta.

This spec pack is intentionally agent-neutral. The canonical files live under `specs/`.

## Product Target

Phase 1 built the smallest useful beta: a local TypeScript/SVG renderer for one movement, `au`.

```text
content/movements/universe.json
  -> runtime validation
  -> front-view projection
  -> CLI-rendered SVG stick-figure strips
```

Phase 2 is now active. It keeps the CLI/filesystem renderer but expands the domain through the owner's pattern language, starting with `Ginga`, `Meia Lua de Frente`, and `Queixada`, plus required supporting movements `Cocorinha` and `Esquiva de Lado`.

Before Ginga is authored as a full movement, update `au` additively: add a right-leg-back ginga entry CP before the existing five core Au CPs and a right-leg-back ginga exit CP after them. The Phase 2 Au strip should then have seven CPs total, with integration expectations and root README rendered output updated in the same change.

Current Phase 2 continues beyond that foundation. The active work is: rework `Queixada` so `Step Fienta` is inserted between CP1 and the low `Esquiva de Lado` evasion; then add the Au family targets `au_de_uma_mao` (`Au de uma mão`, one-hand cartwheel) and `au_sem_mao` (`Au sem mão`, no-hand/aerial cartwheel), plus `Esquiva de Lado`, `Step Fienta`, `Martelo`, `Armada`, `Chapa`, and `Meia Lua de Compasso`.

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
- Phase 2 pattern language: `../pattern-language.md` and `pattern-language.md`
- Au content readability: `mvp-resource-capture-plan.md`
- Runtime content: `content/movements/universe.json`

If older docs disagree with this pack, follow this pack.

## Implementation Posture

- Keep changes small and directly tied to the CLI movement-rendering pipeline.
- Preserve the existing simple TypeScript layout unless a spec explicitly says otherwise.
- Validate movement JSON before rendering.
- Surface loading and schema errors visibly.
- Keep filesystem JSON as the beta source of truth.
- Keep the root README rendered movement strip current; use the dedicated README artifact render command when committed preview SVGs should change.
- Run relevant checks before reporting completion, usually `npm test`.
