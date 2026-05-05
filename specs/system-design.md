# Capoeira Studio System Design

This is the centralized technical design doc for the end-to-end Capoeira Studio pipeline. Agents must update this file when they make related architecture, domain, validation, rendering, output, or artifact workflow changes.

## Purpose

Capoeira Studio is a notebook for practitioners who already train with a mestre. It records, composes, renders, and shares movement knowledge without trying to replace the room.

The central feature area is **movement composition**: turning practitioner intent into structured capoeira movement artifacts. Movement composition includes pattern-language notes, user sketches/photos, CP selection, pose atom authoring, sequencia assembly, validation, and rendering.

`Sequencia` is the concrete low-level domain object for an ordered composition of movement refs. "Movement composition" is the higher-level product and system activity that creates, validates, selects, and renders those sequencias and their source movements.

## Current End-To-End Pipeline

```text
owner movement intent
  -> pattern-language sketch / notes
  -> structured MovementPattern metadata
  -> CP boundary selection
  -> modular CanonicalPose atom JSON
  -> TypeScript MovementRecipe composition
  -> generated Movement pose_interface + stance metadata + transition annotations
  -> TypeScript structural validation
  -> generic semantic validation
  -> ResolvedMovement
  -> optional ResolvedSequencia
  -> 3D-to-2D projection
  -> SVG panels + SVG strip
  -> manifest.json + self-contained index.html
  -> root README rendered movement glossary artifacts
```

The current CLI uses one runtime read-model file:

```text
content/movements/universe.json
```

Phase 2 keeps the same local CLI/filesystem shape, and the pre-Phase 3 authoring simplification is implemented as:

```text
content/movements/poses/*.json
  + src/authoring/movements/*.ts
  -> generated content/movements/universe.json
```

See `pose-authoring-simplification.md`. The generated universe remains committed so existing validation, rendering, README artifact generation, and future browser loading can continue to use one stable JSON read model. The remaining Phase 2 product milestone is the root `README.md` movement glossary: every blank glossary row must become a real rendered CLI artifact. Phase 3 begins after that glossary is complete and focuses on the Sequencia Notebook MVP, not on ML, accounts, hosted backend, or broad app productionization.

## Runtime Boundaries

| Layer | Current Files | Responsibility |
| --- | --- | --- |
| Specs | `specs/` | Product and system contract. This file is the central architecture overview. |
| Pose Content | `content/movements/poses/*.json` | Human-authored anatomical pose atoms: joints, body contacts, stance, angles, labels, and intrinsic pose metadata. |
| Movement Authoring | `src/authoring/movements/*.ts` | Human-authored movement recipes over pose atoms: ordered checkpoints, aliases, parity, support-movement references, and movement-local optionality. |
| Generated Universe | `content/movements/universe.json` | Generated runtime read model for validation, CLI rendering, README artifacts, and later browser loading. |
| Domain Types | `src/domain/types.ts` | Pure TypeScript domain vocabulary: pose atoms, movements, pattern metadata, sequencias, dialogues, rhythms, and lineages. |
| Validation | `src/domain/schema.ts` | Structural validation, movement resolution, stance/parity checks, derived pose resolution, and sparse transition checks. |
| Authoring Compiler | `src/authoring/` | Expands modular pose JSON and TypeScript movement recipes into the generated universe JSON. |
| Sequencia Resolver | `src/domain/sequencia.ts` | Resolves ordered movement refs, validates stance compatibility, collapses connector stances, and records segment boundaries. |
| Mirror Helpers | `src/domain/mirror.ts` | Builds runtime mirrored poses without authoring duplicate pose atoms. |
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
- **Movement selection**: choosing existing movements, support movements, and CPs that compose into a useful sequencia.
- **Canonical poses**: named CP atoms that become the stable connectors between movements.

It produces or updates:

- `MovementPattern` metadata on movements.
- `CanonicalPose` atoms.
- `MovementRecipe` authoring records.
- generated `Movement.pose_interface`, inverse metadata, mirror metadata, movement-local checkpoint annotations, and sparse transition annotations.
- `Sequencia` records when multiple movement refs are composed.
- Rendered movement and sequencia strips.

Composition checks should eventually answer:

1. Does movement A exit in a pose/state that movement B can enter?
2. Does the start/end parity match the owner's pattern intent?
3. Does the rhythm contract allow the sequencia?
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
  -> MovementRecipe checkpoint
  -> generated pose_interface
```

Phase 2 known pattern facts:

| Movement | Composition Signature | Required Notes |
| --- | --- | --- |
| `au` | same after update | Regular two-hand cartwheel. Add right-leg-back ginga entry and exit around the existing five core Au CPs; seven CPs total. |
| `au_de_uma_mao` | contextual | One-hand cartwheel; Phase 2 Au-family target. |
| `au_sem_mao` | contextual | No-hand cartwheel / aerial; Phase 2 Au-family target. |
| `ginga` | opposite / cyclic | Current rendered row preserves the legacy Cocorinha middle beat for visual compatibility. Target future content work is right leg back -> upright `PARALELA` / `GINGA_BASE` -> left leg back; Cocorinha remains a separate evasion and should not become the intentional Ginga connector long term. |
| `meia_lua_de_frente` | same | Owner shorthand: `mia lua frent`; starts and ends right-leg-back in the current pattern. |
| `queixada` | opposite | Owner shorthand: `quesada` / `Quesada`; should avoid double-loading and keep load/arc/impact/recovery mechanically ordered. |
| `cocorinha` | contextual | Separate squat evasion, not a ginga middle step. |
| `esquiva_de_lado` | contextual | Supporting low side evasion; Phase 2 target should model Esquiva de Lado cleanly. |
| `step_fienta` | contextual | Legacy slug for the support feint; user-facing label should migrate to `Step Finta`. |
| `martelo` | contextual | Round kick family; pending README glossary variants. |
| `armada` | opposite | Spinning standing kick; pending README glossary movement. |
| `chapa` | same | Side/pushing kick family; pending README glossary movement. |
| `meia_lua_de_compasso` | opposite | Owner shorthand: `mia lua compasso`; pending README glossary variants. |

## Rendering And Artifacts

The CLI is the current runtime. There is no source browser app or server in Phase 2.

Normal tests render into system temp directories. Committed README preview artifacts are updated deliberately:

```bash
npm run author:build
npm run render:readme
```

`author:build` is the authoring command described in `pose-authoring-simplification.md`. Movement edits should happen in modular pose JSON or TypeScript movement recipes, then regenerate `content/movements/universe.json`; `universe.json` is the committed runtime read model, not the primary authoring surface.

`render:readme` cleans the dedicated committed artifact directories before regenerating them, so stale SVG files are removed instead of lingering beside the current manifest.

Architecture/refactor work must preserve current rendered CP order, pose geometry, and README-visible figures unless the task explicitly asks for a content/visual revision. The current compatibility anchors are `ginga` with Cocorinha middle beats and five-CP `bencao` without the `MLF_CP3` leg-lift/chamber pose.

When CP count, CP order, output path, render logic, or movement content changes, agents must update:

1. Modular pose JSON and/or TypeScript movement recipes.
2. Generated `content/movements/universe.json`.
3. Tests and integration expectations.
4. Generated output artifacts when they are meant to be committed.
5. The root README movement glossary render.
6. This system design doc if the architecture or pipeline changed.

## Pose Authoring Simplification

The runtime universe JSON is no longer the human authoring surface. The implemented authoring model separates the domain concerns:

- Pose anatomy lives in modular JSON files.
- Movement composition lives in TypeScript recipes.
- The compiler derives pose interfaces, inverse order, transition pairs, rhythm counts, mirror stubs, and most pattern metadata.
- Movement-local optionality and requiredness live on movement checkpoints, not on global pose atoms.

This directly addresses the correction path from commit `b7424e0524e41f9f3f70e05def6c84d9c486f596`: removing one Queixada setup checkpoint or making one Meia Lua de Frente rendered CP required should be a one-file authoring edit, not manual updates across forward order, inverse order, transitions, mirror stubs, tests, and artifacts.

The authoring compiler must keep the current renderer path boring:

```text
MovementRecipe[]
  -> CapoeiraUniverse JSON
  -> parseCapoeiraUniverseJson
  -> resolveMovement / resolveSequencia
  -> SVG renderer
```

Do not use this work to introduce a browser editor, parser, animation layer, ML assistance, or database.

## Movement Parameters

`Movement.parameters.direction` is one of `left_to_right`, `right_to_left`, or `neutral`. It is consumed by the universe-level validator: when `mirror_of` is set, the mirrored movement's direction must be the inverse of the source's direction (`left_to_right` ↔ `right_to_left`; `neutral` mirrors to itself). Authors changing direction must update both sides of any mirror pair.

`Movement.parameters.view` is currently always `front`. It is reserved for future side or 3/4 views and is not yet rendered.

## Phase 2 Target Architecture

Phase 2 should stay CLI-first and prove the domain model with multiple movements and explicit sequencia composition:

```text
modular pose JSON + TypeScript movement recipes
  -> generated multi-movement universe
  -> structural validation
  -> stance/parity/reference validation
  -> movement composition metadata
  -> movement or sequencia selection by CLI arg
  -> rendered strip per selected movement or sequencia
```

The current concrete Phase 2 work is to complete the root `README.md` movement glossary rows that are still blank:

1. `Martelo - front leg - land sideways`
2. `Martelo - front leg - land back`
3. `Martelo - back leg - land sideways`
4. `Martelo - back leg - land back`
5. `Chapa`
6. `Armada`
7. `Meia Lua de Compasso - two hands`
8. `Meia Lua de Compasso - one hand`

Phase 2 completion also includes explicit content-quality corrections from `docs/capoeira_feedback_5_3.md` that affect the README's truthfulness: Ginga through an upright base instead of Cocorinha, grounded/wider base stances, mechanically ordered kicks, a deliberate Bênção chamber revision before treating Bênção as shareable, deliberate Cocorinha hands, and corrected user-facing naming for Step Finta / Bênção. These are content tasks, not silent side effects of authoring infrastructure changes.

The current domain also stores `CanonicalPose.stance`, supports one-hop `derived_from` pose geometry reuse, derives unannotated transition pairs from `pose_interface`, and moves label templating into movement resolution before SVG rendering.

## Phase 3 Target Architecture

Phase 3 starts only after the README glossary rows above are rendered and shareable. Its product target is the **Sequencia Notebook MVP**. Browser code may be the delivery surface, but the feature is composition, not a generic browser port of the CLI.

Phase 3 MVP pieces:

1. Free-text sequencia input with aliases, punctuation tolerance, case tolerance, and did-you-mean feedback.
2. Stitched sequencia strip using `ResolvedSequencia`, connector-pose deduplication, movement segment boundaries, and a visible stance trace.
3. Loud, fixable stance mismatch feedback, for example "Queixada exits LLB; Au enters RLB".
4. Deterministic mechanical clip playback at 24fps from authored CPs; use simple interpolation before any ML in-betweening.
5. Local saved sequencias in `localStorage`; no accounts, auth, database, or backend.
6. Whole-sequencia mirror toggle using the runtime mirror primitive.
7. Variant chips for ambiguous movement families such as Au variants and Martelo landing variants.

Phase 3 non-goals for the MVP:

- CondMDI/MDM or any runtime ML workflow.
- Accounts, sharing, comments, collaboration, or hosted backend.
- Pattern-language renderer as a user-facing feature.
- Figure-beautification work unless it is required for compositional readability.
- Roda/dialogue mode.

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
