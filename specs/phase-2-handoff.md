# Phase 2 Handoff

## Current State

The Au beta pipeline is clean and ready for multi-movement work:

```text
hand-authored universe JSON
  -> TypeScript structural validation
  -> movement-specific semantic validation
  -> SVG projection/rendering
  -> static CLI output
```

Review cleanup items are treated as complete: `PoseAtom` was removed, `View` is renderer-owned, tests use shared helpers and temp directories, SVG attributes are escaped, CLI writes use `Promise.all`, and validation is split between generic universe structure and Au-specific semantics.

## Phase 2 Goal

Phase 2 proves the domain model by adding **movement composition** around the owner's pattern language. Movement composition is the higher-level product/system activity; `Sequence` remains the concrete low-level domain object for ordered movement refs.

User-facing glossary order:

1. `Ginga`
2. `Meia Lua de Frente` (owner shorthand: `mia lua frent`)
3. `Queixada` (owner shorthand: `quesada`, `Quesada`)

Required supporting movements:

1. `Cocorinha`, referenced by Ginga CP2 / middle step
2. `Esquiva gelada`, referenced by Queixada CP2; owner shorthand also appeared as `Esquiva gelato`

## Current Phase 2 Continuation

Phase 2 is still active. Phase 3 browser work, animation, ML, parser, and capture pipelines stay parked.

Current buildout order:

1. Rework `Queixada`: current CP2 is not acceptable; it should become a proper `Esquiva Gelato`. Current CP3 should become or reference `Fienta Hand`, one concrete hand fienta variant.
2. Add `Au Sem Mao`.
3. Add/support `Esquiva Gelato`.
4. Add/support `Fienta Hand`.
5. Add `Martelo`.
6. Add `Armada`.
7. Add `Chapa`.
8. Add `Meia Lua de Compasso` (`mia lua compasso`).

## Pattern-Language Rule

The owner's "same end" / "opposite end" notation is a type signature for composition. It maps directly to whether `pose_interface.entry` and `pose_interface.exit` are the same ginga-side state or opposite ginga-side states.

Known parity:

| Movement | Entry -> Exit |
| --- | --- |
| `ginga` | opposite |
| `meia_lua_de_frente` | same |
| `queixada` | opposite |
| `au` | same after additive update: right-leg-back ginga entry + existing five core Au CPs + right-leg-back ginga exit, seven CPs total |

The Au update is not a rewrite of the existing movement. Preserve the five core CPs that already render, add the new ginga start and end CPs around them, then update the integration test expectations and root README rendered strip in the same change.

## Ginga Design Guidance

Model Ginga as:

```json
{
  "kind": "cyclic_oscillation",
  "pose_interface": {
    "entry": "<center-or-base-pose>",
    "through": ["<right-leg-back>", "<cocorinha>", "<left-leg-back>"],
    "exit": "<same-center-or-base-pose>"
  }
}
```

The important point is that Ginga is not just a linear Au-style movement. It is a cyclic oscillation, and the domain must support `exit == entry`.

## Do Not

- Do not build a browser UI yet.
- Do not add a parser or LLM provider.
- Do not replace hand-authored JSON.
- Do not treat pattern-language stick figures as final anatomical CPs without owner review.
