# Pattern Language Notes - Phase 2 Movement Composition

> Source note: this captures the project owner's personal pattern language from `IMG_2229.png` and the surrounding product conversation. It is not a parser spec yet.

## Purpose

Phase 2 should use a practitioner-authored pattern language as an upstream sketch layer for canonical poses.

The pattern language is intentionally simple: small stick figures encode which hands and legs are in front or back, and how the body moves between the two ginga positions. It is closer to a choreographic shorthand than a finished anatomical pose. It belongs to the broader movement composition feature set, where pattern language, sketches/photos, CP selection, and movement selection eventually produce concrete `Sequencia` objects.

The pipeline should treat it as:

```text
owner's abstract movement pattern
  -> pattern-language render
  -> canonical pose decisions
  -> modular pose JSON + TypeScript movement recipes
  -> generated universe JSON
  -> TypeScript validation
  -> SVG pose strip
```

This keeps the owner's "abstract algorithm" visible while replacing expanded JSON editing with the authoring workflow in `../pose-authoring-simplification.md`.

## Phase 2 Movement Order

Model the Phase 2 glossary/movement set in this order:

1. `Ginga`
2. `Meia Lua de Frente`
   - Owner shorthand seen/heard in notes: `mia lua frent`
3. `Queixada`
   - Owner shorthand seen/heard in notes: `quesada`, `Quesada`

The user-facing Phase 2 order above was the foundation path. The current remaining Phase 2 work is the blank root README glossary rows: four Martelo variants, Chapa, Armada, and two Meia Lua de Compasso variants. The universe may still carry supporting movement definitions referenced by patterns:

- `Cocorinha`: separate squat evasion. It should not be Ginga's middle step.
- `PARALELA` / `GINGA_BASE`: target upright Ginga connector between right-leg-back and left-leg-back. The current rendered Ginga strip still uses Cocorinha for visual compatibility until a deliberate content-quality revision changes it.
- `Esquiva de Lado`: low side evasion, also heard in owner shorthand as `Esquiva de lado`.
- `Step Finta`: user-facing spelling for the support feint currently slugged as `step_fienta`.

## Core Pattern Concepts

The first useful abstraction is not full skeleton geometry. It is front/back limb state.

- A **ginga position** is one of two mirrored base stances.
- A **front limb** is the limb visually/kinetically presented toward the opponent/camera in the pattern sketch.
- A **back limb** is the limb withdrawn behind the body line in the pattern sketch.
- A **pattern step** is a simple stick-figure state plus arrows/marks showing which limb changes relation.
- A **submovement reference** marks a pattern step that is also a named movement in the universe, such as Esquiva de lado inside Queixada. Ginga's target middle connector is an upright base/paralela atom, but the current rendered strip intentionally preserves the legacy Cocorinha beat.
- A **movement pattern** is an ordered sequence of pattern steps.
- A **parity** records whether a movement exits in the same ginga-side state or the opposite ginga-side state.

This notation should stay cheap to author. It should not require anatomical joint coordinates, MediaPipe landmarks, or a pose editor.

## Start/End Parity

The owner called out the most important semantic rule:

| Movement | Start/End Relationship |
| --- | --- |
| `Ginga` | Ends in the opposite ginga position; current rendered compatibility is RLB -> Cocorinha -> LLB -> Cocorinha -> RLB, while target future content is RLB -> Paralela/Ginga Base -> LLB |
| `Meia Lua de Frente` | Ends in the same ginga position |
| `Queixada` | Ends in the opposite ginga position |
| `Au` | Should be updated additively: right-leg-back ginga start, existing five core Au CPs, right-leg-back ginga end, seven CPs total |

This parity matters because later composition can use it before the exact CP geometry is finalized.

## Confirmed Submovement References

| Parent Movement | Pattern Step / CP | Referenced Movement | Meaning |
| --- | --- | --- | --- |
| `Ginga` | CP2 / middle step | current Cocorinha compatibility; `PARALELA` / `GINGA_BASE` target | Do not change the current rendered Ginga strip during refactors; revise to upright neutral base only as explicit content-quality work |
| `Queixada` | CP2 | `Step Finta` target / `step_fienta` legacy slug | Setup feint; rename user-facing spelling deliberately |
| `Queixada` | CP3 | `Esquiva de Lado` | Low evasion support movement after the setup feint when the owner keeps that path |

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
- a replacement for mestre-reviewed pose atoms

If implemented during Phase 2, keep it as explicit structured data plus a simple SVG renderer.
