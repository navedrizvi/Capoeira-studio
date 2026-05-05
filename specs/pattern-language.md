# Pattern Language

The owner's pattern language is the core Phase 2 modeling layer inside the broader movement composition feature set. It is a compact stick-figure notation for how a movement travels through ginga-side states.

It captures:

- leading/back leg
- front/back hands and legs
- whether exit is `same` or `opposite`
- rough trajectory and grounding
- named submovement steps inside a larger movement

It does not capture final joint coordinates. Pattern steps are upstream of canonical poses.

## Pipeline

```text
owner's pattern sketch
  -> structured MovementPattern metadata
  -> optional pattern-language SVG render
  -> CP boundary decisions
  -> modular canonical pose atom JSON
  -> TypeScript movement recipe checkpoints
  -> generated runtime pose interface
  -> movement or sequencia selection
  -> anatomical SVG strip
```

## Composition Signature

The same/opposite exit property maps directly to `pose_interface`:

- `same`: entry and exit resolve to the same ginga-side state.
- `opposite`: entry and exit resolve to mirrored ginga-side states.
- `cyclic`: entry and exit can be the same base state, with oscillating through-poses.

This is the "type signature" that makes later movement composition work.

`Sequencia` is the concrete low-level domain object for ordered movement refs. Movement composition is the higher-level activity that uses pattern language, user sketches/photos, CP selection, and sequencias.

## Known Phase 2 Patterns

| Movement | Owner Aliases | Entry -> Exit | Notes |
| --- | --- | --- | --- |
| `ginga` | `Ginga` | opposite / cyclic oscillation | Current rendered row keeps legacy Cocorinha middle beats for visual compatibility; target future content is right leg back -> upright `PARALELA` / `GINGA_BASE` -> left leg back |
| `meia_lua_de_frente` | `mia lua frent` | same | Starts right leg back and returns right leg back |
| `queixada` | `quesada`, `Quesada` | opposite | Keep load/arc/impact/recovery mechanically ordered and avoid double-loading unless the owner chooses it |
| `au` | `Au` | same after update | Regular two-hand cartwheel; add right-leg-back ginga start and right-leg-back ginga end around the existing five core Au CPs, for seven CPs total |
| `au_de_uma_mao` | `Au de uma mão` | contextual | One-hand cartwheel; Phase 2 Au-family target |
| `au_sem_mao` | `Au sem mão` | contextual | No-hand cartwheel / aerial; Phase 2 Au-family target |
| `martelo` variants | `Martelo` | contextual | Pending README variants: front/back leg and sideways/back landing |
| `armada` | `Armada` | opposite | Pending README row |
| `chapa` | `Chapa` | same | Pending README row |
| `meia_lua_de_compasso` variants | `mia lua compasso` | opposite | Pending README variants: two hands and one hand |

## Submovement References

Some pattern steps are moves themselves. Preserve this structurally:

| Parent | Step / CP | Referenced Movement |
| --- | --- | --- |
| `ginga` | CP2 / middle step | current rendered compatibility uses `cocorinha`; target future content is `ginga_base` / `paralela` |
| `queixada` | CP2 | `step_fienta` |
| `queixada` | CP3 | `esquiva_de_lado` |

Structured metadata should use `MovementPattern.steps[].movement_ref`, not prose-only notes.

After the Phase 2 pose authoring simplification, `MovementPattern` metadata is generated from TypeScript movement recipes where practical. The pattern layer remains upstream of canonical poses, but humans should not hand-maintain a duplicate movement order in JSON when the recipe already states the ordered checkpoints.

Pattern targets are not permission to change rendered figures during architecture work. Existing anatomical strips stay stable until an explicit content-quality task revises the movement.

## Renderer Idea

A pattern-language renderer should look like the notebook: tiny stick figures, front/back limb cues, arrows, labels, and parity markers. Keep the first version static SVG generated from explicit metadata. Do not build a parser or pose editor for it in Phase 2.

## Detailed Notes

The active MVP spec pack also contains a working note at `capoeira-sequencia-mvp/pattern-language.md` with the image-derived interpretation.
