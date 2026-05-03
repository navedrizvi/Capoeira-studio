# Agent Brief - Capoeira Sequencia Beta MVP

Read this first before changing code, content, tests, or docs for the beta.

This spec pack is intentionally agent-neutral. The canonical files live under `specs/`.

## Product Target

Build the smallest useful beta: a local TypeScript/SVG renderer for one movement, `au`.

```text
content/movements/au.json
  -> runtime validation
  -> front-view projection
  -> five-panel SVG stick-figure strip
```

The first screen should be the usable Au renderer. No landing page, no marketing shell, no broad app scaffold.

## Hard Boundaries

Do not add these to the beta unless the requirements change:

- Rust or WASM
- parser or LLM provider
- MediaPipe or video capture
- database, auth, accounts, or hosted backend
- Movement Studio
- broad move glossary
- Carybe or historical-art stylization
- animation interpolation beyond the five canonical panels

## Source Of Truth

- Product behavior: `requirements.md`
- Architecture and repo shape: `design.md`
- Concrete module contracts: `lld-module-contracts.md`
- Work checklist: `tasks.md`
- Au content readability: `mvp-resource-capture-plan.md`
- Runtime content: `content/movements/au.json`

If older docs disagree with this pack, follow this pack.

## Implementation Posture

- Keep changes small and directly tied to the Au beta.
- Preserve the existing simple TypeScript layout unless a spec explicitly says otherwise.
- Validate movement JSON before rendering.
- Surface loading and schema errors visibly.
- Keep filesystem JSON as the beta source of truth.
- Run relevant checks before reporting completion, usually `npm test`.
