# Agent Instructions

Start here for Capoeira Studio beta work.

Read `specs/README.md`, then `specs/capoeira-sequencia-mvp/00-agent-brief.md`.

Current beta scope:

```text
modular pose JSON + TypeScript movement recipes -> generated universe JSON -> TypeScript validation -> SVG projection -> front-view movement glossary strips
```

Phase 2 is active. Current Phase 2 work stays CLI/filesystem-first. Before more glossary expansion, follow `specs/pose-authoring-simplification.md` so pose anatomy lives in modular JSON and movement composition lives in TypeScript recipes while `content/movements/universe.json` remains the generated CLI read model. The explicit movement glossary buildout remains in `specs/movement-glossary.md`: Queixada rework, Au de uma mão, Au sem mão, Esquiva de Lado, Fienta Hand, Martelo, Armada, Chapa, and Meia Lua de Compasso.

Do not expand into Phase 3 browser work, animation, parser, LLM provider, MediaPipe, Rust/WASM, database, Movement Studio, or broad glossary work beyond the explicit Phase 2 glossary list unless the spec pack changes first.
