# Pattern Language Notes - Phase 2 Movement Composition

> Source note: this captures the project owner's personal pattern language from `IMG_2229.png` and the surrounding product conversation. It is not a parser spec yet.

## Purpose

Phase 2 should use a practitioner-authored pattern language as an upstream sketch layer for canonical poses.

The pattern language is intentionally simple: small stick figures encode which hands and legs are in front or back, and how the body moves between the two ginga positions. It is closer to a choreographic shorthand than a finished anatomical pose. It belongs to the broader movement composition feature set, where pattern language, sketches/photos, CP selection, and movement selection eventually produce concrete `Sequence` objects.

The pipeline should treat it as:

```text
owner's abstract movement pattern
  -> pattern-language render
  -> canonical pose decisions
  -> hand-authored universe JSON
  -> TypeScript validation
  -> SVG pose strip
```

This keeps the owner's "abstract algorithm" visible while still preserving the current hand-authored CP workflow.

## Phase 2 Movement Order

Model the Phase 2 glossary/movement set in this order:

1. `Ginga`
2. `Meia Lua de Frente`
   - Owner shorthand seen/heard in notes: `mia lua frent`
3. `Queixada`
   - Owner shorthand seen/heard in notes: `quesada`, `Quesada`

The user-facing Phase 2 order above remains the glossary path, but the universe must also gain supporting movement definitions referenced by those patterns:

- `Cocorinha`: Ginga's CP2/pattern middle step is Cocorinha. Ginga should be modeled as `right leg back -> Cocorinha -> left leg back`.
- `Esquiva gelada`: Queixada's CP2/pattern defensive step is Esquiva gelada, also heard in owner shorthand as `Esquiva gelato`. Add it as its own movement in the universe and reference it from Queixada's pattern metadata.

## Core Pattern Concepts

The first useful abstraction is not full skeleton geometry. It is front/back limb state.

- A **ginga position** is one of two mirrored base stances.
- A **front limb** is the limb visually/kinetically presented toward the opponent/camera in the pattern sketch.
- A **back limb** is the limb withdrawn behind the body line in the pattern sketch.
- A **pattern step** is a simple stick-figure state plus arrows/marks showing which limb changes relation.
- A **submovement reference** marks a pattern step that is also a named movement in the universe, such as Cocorinha inside Ginga or Esquiva gelato inside Queixada.
- A **movement pattern** is an ordered sequence of pattern steps.
- A **parity** records whether a movement exits in the same ginga-side state or the opposite ginga-side state.

This notation should stay cheap to author. It should not require anatomical joint coordinates, MediaPipe landmarks, or a pose editor.

## Start/End Parity

The owner called out the most important semantic rule:

| Movement | Start/End Relationship |
| --- | --- |
| `Ginga` | Ends in the opposite ginga position |
| `Meia Lua de Frente` | Ends in the same ginga position |
| `Queixada` | Ends in the opposite ginga position |
| `Au` | Should be updated additively: right-leg-back ginga start, existing five core Au CPs, right-leg-back ginga end, seven CPs total |

This parity matters because later composition can use it before the exact CP geometry is finalized.

## Confirmed Submovement References

| Parent Movement | Pattern Step / CP | Referenced Movement | Meaning |
| --- | --- | --- | --- |
| `Ginga` | CP2 / middle step | `Cocorinha` | Ginga passes through Cocorinha between right-leg-back and left-leg-back positions |
| `Queixada` | CP2 | `Esquiva Gelato` | Current CP2 is not acceptable; replace it with a proper Esquiva Gelato support movement |
| `Queixada` | CP3 | `Fienta Hand` | Model one concrete hand fienta variant; do not try to cover the whole fienta family at once |

These references should be structured metadata, not just prose. A future `MovementPattern.steps[].movement_ref` field should point to the supporting movement id once that movement exists in the universe.

## Pattern Render

Add a future **pattern-language render** alongside the anatomical CP/SVG strip.

The pattern render should look closer to the owner's notebook shorthand than to the current anatomical stick figure:

- minimal stick figures
- explicit front/back limb cues
- arrows for transitions
- labels for CP or pattern-step ids
- start/end parity visible

The easiest first version can be static SVG generated from structured pattern metadata. It does not need interaction, parsing, browser UI, or animation.

## Relationship To Canonical Poses

Pattern steps are not canonical poses yet. They are a bridge into CP authoring:

```text
pattern_step_id
  -> intended limb front/back relation
  -> optional referenced movement
  -> candidate CP
  -> rendered CP strip
```

When authoring a movement, first preserve the pattern sequence, then decide which steps deserve full canonical pose atoms. This lets the glossary pipeline develop move by move:

1. Owner provides abstract pattern sequence.
2. Agent records the pattern faithfully.
3. Owner and agent decide CP boundaries.
4. Agent authors or updates canonical pose atoms.
5. CLI renders the pose strip and, eventually, the pattern render.

## Scope Guard

For Phase 2, the pattern language is a modeling aid and optional render target. It is not:

- a free-form parser
- an LLM provider
- a pose editor
- a video capture system
- a replacement for hand-authored JSON

If implemented during Phase 2, keep it as explicit structured data plus a simple SVG renderer.
