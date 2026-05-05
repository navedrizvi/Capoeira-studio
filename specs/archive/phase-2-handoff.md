# Phase 2 Handoff

## Current State

The current Phase 2 runtime is a CLI/filesystem-first movement glossary pipeline:

```text
modular pose JSON + TypeScript movement recipes
  -> generated content/movements/universe.json
  -> TypeScript structural validation
  -> stance/parity/reference validation
  -> movement or sequencia resolution
  -> SVG projection/rendering
  -> static CLI output
  -> root README rendered glossary
```

The domain now has shared pose atoms, stance metadata, derived pose reuse, sparse transition annotations, runtime mirror support, explicit `Sequencia` resolution, and the pre-Phase 3 pose authoring simplification:

```text
modular pose JSON
  + TypeScript movement recipes
  -> generated content/movements/universe.json
  -> existing TypeScript validation
  -> existing SVG projection/rendering
```

See `pose-authoring-simplification.md`. The CLI still consumes `content/movements/universe.json`; humans should not author expanded movement composition directly in that file.

## Phase 2 Goal

Phase 2 proves the movement glossary, not a browser product. The remaining rows should be built from modular pose JSON plus TypeScript movement recipes. The product deliverable remains the root `README.md` movement glossary with real rendered rows for every movement the owner wants represented there.

Current implemented foundation:

1. `Ginga`
2. `Au`
3. `Au de uma mão`
4. `Au sem mão`
5. `Meia Lua de Frente`
6. `Esquiva de Lado`
7. `Step Fienta` legacy slug / Step Finta user-facing target
8. `Queixada`
9. `Bênção`
10. `Cocorinha`

Pending README rows:

1. `Martelo - front leg - land sideways`
2. `Martelo - front leg - land back`
3. `Martelo - back leg - land sideways`
4. `Martelo - back leg - land back`
5. `Chapa`
6. `Armada`
7. `Meia Lua de Compasso - two hands`
8. `Meia Lua de Compasso - one hand`

Do not add rendered placeholders for unfinished movement rows. Blank README rows are acceptable until the movement exists.

## Current Rendered Compatibility

The authoring refactor must not be used as cover for visual/content changes. Existing rendered movement figures, CP counts, CP order, and pose geometry are compatibility-sensitive until an explicit movement-content task says otherwise.

Current compatibility anchors:

1. `ginga` renders `GINGA_RLB -> COCORINHA -> GINGA_LLB -> COCORINHA -> GINGA_RLB`.
2. `bencao` renders five CPs and must not silently add the Meia Lua de Frente leg-lift/chamber pose `MLF_CP3`.
3. Ginga stance coordinates should not be altered just to satisfy a validator; use documented authoring-policy exceptions or warnings until the owner approves a visual revision.

## Content-Quality Gates

Before Phase 2 is complete, address the shareability feedback in `docs/capoeira_feedback_5_3.md`:

1. Future Ginga content should route through an upright `PARALELA` / `GINGA_BASE`, not Cocorinha.
2. Ginga base stances need grounded feet and athletic width.
3. Meia Lua de Frente and Queixada must follow real load -> arc/lift -> impact/peak -> recovery mechanics.
4. Queixada should not double-load unless the owner explicitly keeps that teaching path.
5. Bênção chamber work needs an explicit owner-approved content revision; do not insert `MLF_CP3` into the current five-CP rendered row as a refactor side effect.
6. Cocorinha hands should be deliberately in ground support or guarda.
7. User-facing text should use `Step Finta` and `Bênção`; filesystem slugs can remain ASCII if that keeps artifacts stable.

## Pattern-Language Rule

The owner's "same end" / "opposite end" notation is a type signature for composition. It maps to whether a movement exits in the same ginga-side state or the opposite ginga-side state.

Known parity:

| Movement | Entry -> Exit |
| --- | --- |
| `ginga` | opposite / cyclic |
| `meia_lua_de_frente` | same |
| `queixada` | opposite |
| `au` | same |
| `au_de_uma_mao` | same/contextual |
| `au_sem_mao` | same/contextual |
| `bencao` | same |
| `martelo` variants | contextual |
| `armada` | opposite |
| `chapa` | same |
| `meia_lua_de_compasso` variants | opposite |

## Do Not

- Do not build the Sequencia Notebook before Phase 2 glossary completion.
- Do not build a browser UI as a substitute for missing glossary rows.
- Do not add a parser or LLM provider.
- Do not remove the runtime JSON contract. `content/movements/universe.json` remains the generated CLI read model from modular pose JSON plus TypeScript movement recipes.
- Do not change existing rendered figures during architecture/refactor work unless the task explicitly asks for a content/visual revision.
- Do not treat pattern-language stick figures as final anatomical CPs without owner review.
- Do not add CondMDI/MDM, MediaPipe, Rust/WASM, database, auth, or hosted backend work in Phase 2.
