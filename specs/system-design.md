# Capoeira Studio System Design

This is the centralized technical design doc for the end-to-end Capoeira Studio pipeline. Agents must update this file when they make related architecture, domain, validation, rendering, output, or artifact workflow changes.

## Purpose

Capoeira Studio is a notebook for practitioners who already train with a mestre. It records, composes, renders, and shares movement knowledge without trying to replace the room.

The central feature area is **movement composition**: turning practitioner intent into structured capoeira movement artifacts. Movement composition includes pattern-language notes, user sketches/photos, CP selection, pose atom authoring, sequence assembly, validation, and rendering.

`Sequence` remains the concrete low-level domain object for an ordered composition of movement refs. "Movement composition" is the higher-level product and system activity that creates, validates, selects, and renders those sequences and their source movements.

## Current End-To-End Pipeline

```text
owner movement intent
  -> pattern-language sketch / notes
  -> structured MovementPattern metadata
  -> CP boundary selection
  -> hand-authored CanonicalPose atoms
  -> Movement pose_interface + transitions
  -> TypeScript structural validation
  -> movement-specific semantic validation
  -> ResolvedMovement
  -> 3D-to-2D projection
  -> SVG panels + SVG strip
  -> manifest.json + self-contained index.html
  -> root README rendered movement glossary artifacts
```

The current CLI uses one source file:

```text
content/movements/universe.json
```

Phase 2 continues to evolve this multi-movement universe while keeping the same local CLI/filesystem shape. Phase 3 browser work, animation, ML, parser, and capture pipelines remain later work.

## Runtime Boundaries

| Layer | Current Files | Responsibility |
| --- | --- | --- |
| Specs | `specs/` | Product and system contract. This file is the central architecture overview. |
| Content | `content/movements/universe.json` | Filesystem source of truth for pose atoms, movements, rhythms, lineages, and future sequences. |
| Domain Types | `src/domain/types.ts` | Pure TypeScript domain vocabulary: pose atoms, movements, pattern metadata, sequences, dialogues, rhythms, lineages. |
| Validation | `src/domain/schema.ts` | Structural validation, movement resolution, and movement-specific semantic checks. |
| Content Helpers | `src/domain/au.ts` | Au-specific order and lookup helpers until the universe generalizes. |
| Projection | `src/render/project.ts` | Stable 3D-to-2D front-view projection across all resolved poses. |
| SVG Rendering | `src/render/svgRenderer.ts` | Stick-figure SVG panels and movement strips. |
| CLI Output | `src/cli.ts` | Reads content, validates, resolves, renders, and writes static files. |
| Tests | `tests/` | Domain, projection, renderer, and CLI integration checks. |
| README Artifacts | `README.md`, `output-movements/...` | Human-visible rendered glossary preview; refreshed by `npm run render:readme`. |

## Movement Composition

Movement composition is the domain-level activity of building capoeira knowledge from reusable parts.

It has several inputs:

- **Pattern language**: the owner's stick-figure notation for front/back limbs, same/opposite exit, grounding, arrows, and named submovement references.
- **User sketches/photos**: future authoring references that may help select CP boundaries or pose geometry. They are inputs to authoring, not runtime pose detection in Phase 2.
- **Movement selection**: choosing existing movements, support movements, and CPs that compose into a useful sequence.
- **Canonical poses**: named CP atoms that become the stable connectors between movements.

It produces or updates:

- `MovementPattern` metadata on movements.
- `CanonicalPose` atoms.
- `Movement.pose_interface` and transitions.
- `Sequence` records when multiple movement refs are composed.
- Rendered movement strips and, later, rendered sequence strips.

Composition checks should eventually answer:

1. Does movement A exit in a pose/state that movement B can enter?
2. Does the start/end parity match the owner's pattern intent?
3. Does the rhythm contract allow the sequence?
4. Does the lineage attribution and dialect remain visible?
5. Do rendered outputs reflect the current source data?

## Pattern-Language Architecture

The pattern language is upstream of CPs. It is not a parser and not a replacement for anatomical pose atoms.

```text
pattern step
  -> front/back limb relation
  -> optional movement_ref
  -> optional canonical_pose_ref
  -> CP authoring decision
```

Phase 2 known pattern facts:

| Movement | Composition Signature | Required Notes |
| --- | --- | --- |
| `au` | same after update | Regular two-hand cartwheel. Add right-leg-back ginga entry and exit around the existing five core Au CPs; seven CPs total. |
| `au_de_uma_mao` | contextual | One-hand cartwheel; Phase 2 Au-family target. |
| `au_sem_mao` | contextual | No-hand cartwheel / aerial; Phase 2 Au-family target. |
| `ginga` | opposite / cyclic | Pattern is right leg back -> Cocorinha -> left leg back. |
| `meia_lua_de_frente` | same | Owner shorthand: `mia lua frent`; starts and ends right-leg-back in the current pattern. |
| `queixada` | opposite | Owner shorthand: `quesada` / `Quesada`; now inserts a placeholder `step_fienta` CP before `esquiva_de_lado`, then continues into the kick arc. |
| `cocorinha` | contextual | Supporting movement referenced by Ginga. |
| `esquiva_de_lado` | contextual | Supporting low evasion after Step Fienta; Phase 2 target should model Esquiva de Lado cleanly. |
| `step_fienta` | contextual | Supporting placeholder setup CP inserted between Queixada CP1 and Esquiva de Lado. |
| `martelo` | contextual | Round kick family; Phase 2 target. |
| `armada` | opposite | Spinning standing kick; Phase 2 target. |
| `chapa` | same | Side/pushing kick family; Phase 2 target. |
| `meia_lua_de_compasso` | opposite | Owner shorthand: `mia lua compasso`; Phase 2 target. |

## Rendering And Artifacts

The CLI is the current runtime. There is no source browser app or server in Phase 2.

Normal tests render into system temp directories. Committed README preview artifacts are updated deliberately:

```bash
npm run render:readme
```

`render:readme` cleans the dedicated committed artifact directories before regenerating them, so stale SVG files are removed instead of lingering beside the current manifest.

When CP count, CP order, output path, render logic, or movement content changes, agents must update:

1. Source JSON / TypeScript code.
2. Tests and integration expectations.
3. Generated output artifacts when they are meant to be committed.
4. The root README movement glossary render.
5. This system design doc if the architecture or pipeline changed.

## Phase 2 Target Architecture

Phase 2 should stay CLI-first and prove the domain model with multiple movements:

```text
multi-movement universe
  -> structural validation
  -> movement-specific semantic validation
  -> movement composition metadata
  -> movement selection by CLI arg
  -> rendered strip per selected movement
```

The current concrete Phase 2 steps are:

1. Rework `queixada`: keep the low evasion named `esquiva_de_lado`, insert a placeholder `step_fienta` CP before it, then refine the Step Fienta CP as one concrete step fienta variant.
2. Add/support `au_de_uma_mao`, the one-hand cartwheel.
3. Add/support `au_sem_mao`, the no-hand/aerial cartwheel.
4. Add/support `esquiva_de_lado`.
5. Add/support `step_fienta`.
6. Add `martelo`.
7. Add `armada`.
8. Add `chapa`.
9. Add `meia_lua_de_compasso`.

## Phase 3 Target Architecture

Phase 3 may add a browser-deployable source app only after multiple movements render correctly through the CLI.

Possible Phase 3 pieces:

- Static/browser loader for universe JSON.
- Browser-side validation and movement selector.
- In-page validation errors.
- Browser rendering of movement strips.
- Deployable static hosting path.

Do not build this in Phase 2 unless the specs change.

## Agent Update Rules

Update this file when any of these change:

- Domain terms or relationships.
- Content JSON shape.
- Validation responsibilities.
- Movement composition behavior.
- Pattern-language data shape or render path.
- CLI commands, output paths, or artifact workflow.
- README render/update workflow.
- Phase boundaries or prerequisites.

Do not bury architecture-changing decisions only in code comments, test names, or one-off chat notes. If the system shape changes, update this doc.
