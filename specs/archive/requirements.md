# Requirements Document - Capoeira Sequencia Beta MVP

> Agent note: this is part of an agent-neutral spec pack. Start with `00-agent-brief.md`, then use this file as the normative product contract for Phase 2 completion and Phase 3 planning.

## Introduction

The beta is a local, filesystem-backed TypeScript/SVG pipeline for a capoeira movement universe. The current CLI consumes one runtime JSON read model; the Phase 2 authoring model is modular pose JSON plus TypeScript movement recipes that generate that read model.

```text
modular pose JSON + TypeScript movement recipes
  -> generated content/movements/universe.json
  -> TypeScript validation
  -> movement or sequencia resolution
  -> SVG stick-figure renderer
  -> static SVG files, manifest.json, and index.html
  -> root README rendered movement glossary
```

The current beta is not a hosted product, ML ingestion tool, database product, MediaPipe pipeline, or Rust/WASM engine. The core remains TypeScript. Pose anatomy is hand-authored in modular JSON; movement composition is hand-authored in TypeScript recipes; `content/movements/universe.json` is the generated runtime read model.

## Current Phase Contract

Phase 2 is still active. Its remaining product task is to complete the root `README.md` movement glossary list with real rendered CLI artifacts for every blank row:

1. `Martelo - front leg - land sideways`
2. `Martelo - front leg - land back`
3. `Martelo - back leg - land sideways`
4. `Martelo - back leg - land back`
5. `Chapa`
6. `Armada`
7. `Meia Lua de Compasso - two hands`
8. `Meia Lua de Compasso - one hand`

Phase 2 must also address the shareability feedback in `docs/capoeira_feedback_5_3.md` where the rendered glossary teaches the art incorrectly: Ginga through Cocorinha, floating/narrow Ginga base, incorrect kick ordering, Queixada double-load, missing Bênção chamber, Cocorinha hand placement, and user-facing naming nits. These are explicit movement-content tasks. Refactors must preserve current rendered figures unless the task asks for a visual/content change.

Phase 3 starts after Phase 2 completion and builds the Sequencia Notebook MVP.

## Domain Model

The beta domain uses these concepts:

- **Domain**: the whole capoeira movement data universe.
- **Pose**: one skeleton snapshot with joint positions and metadata.
- **CanonicalPose**: a named pedagogical pose atom stored once and referenced by movements.
- **Stance**: the pose's compositional state, such as `rlb`, `llb`, `cocorinha`, `esquiva_lado`, or `transient`.
- **Transition**: optional metadata describing how one referenced pose moves toward the next pose.
- **Movement**: a pose-interface function over pose atoms.
- **Sequencia**: the concrete low-level domain object for ordered movement refs.
- **Movement Composition**: the higher-level product activity that creates, validates, selects, and renders sequencias and their source movements.
- **Dialogue**: paired sequencias coupled through a shared roda state; not Phase 3 MVP.
- **Rhythm**: the type contract for timing and well-formed movement composition.
- **Lineage**: a dialect over the same grammar.
- **Pattern Language**: the owner's abstract stick-figure notation for movement algorithms.

Persistent movement data MUST NOT embed a flat list of pose keyframes. Source JSON keeps pose atoms top-level and movements refer to them by pose id.

## Functional Requirements

### Req 1: Universe Data File

Acceptance criteria:

1. A runtime domain JSON file exists at `content/movements/universe.json`.
2. The file validates against the TypeScript schema.
3. Top-level `pose_atoms` contain complete 15-joint `CanonicalPose` records.
4. Movements reference pose atoms through `pose_interface`, not embedded keyframes.
5. Each pose atom includes label, role, stance, joints, body, angles, and phase metadata.
6. `derived_from` may reuse geometry for exactly one hop.
7. Movement `transitions` may be sparse annotations; missing adjacent pairs are derived from `pose_interface`.
8. This file is generated from modular pose JSON and TypeScript movement recipes rather than hand-authored as the primary source.

### Req 2: TypeScript Domain Core

Acceptance criteria:

1. TypeScript defines `Pose`, `CanonicalPose`, `Stance`, `Transition`, `Movement`, `ResolvedMovement`, `Sequencia`, `ResolvedSequencia`, `Dialogue`, `Rhythm`, `Lineage`, and `CapoeiraUniverse`.
2. Runtime validation rejects malformed JSON before rendering.
3. Stance/parity validation checks movement entry and exit stances.
4. `resolveMovement` returns renderer-facing pose atoms with templates resolved.
5. `resolveSequencia` validates adjacent movement stance compatibility, deduplicates connector poses, and records movement segment boundaries.
6. Runtime mirror helpers generate mirrored poses/movements without authored duplicate pose atoms.
7. The TypeScript domain core is pure data and helper functions; it does not touch the DOM.

### Req 3: SVG Stick-Figure Renderer

Acceptance criteria:

1. The renderer is plain TypeScript and SVG.
2. `renderPoseSvg(canonicalPose, view)` renders one canonical pose panel.
3. `renderMovementStripSvg(movementLike, view)` renders any resolved movement or sequencia-like object with `pose_atoms`.
4. The renderer draws joints, bones, labels, and grounded markers consistently.
5. Labels and movement names are escaped.
6. The front view uses canonical pose data as the source of truth.

### Req 4: CLI Static Output

Acceptance criteria:

1. `npm run cli -- <movement_id>` renders one movement.
2. `npm run cli -- --sequencia <movement_id...>` renders one sequencia.
3. The CLI reads generated `content/movements/universe.json`.
4. The CLI validates before writing output.
5. The CLI writes SVG files, `manifest.json`, and a self-contained `index.html`.
6. Filesystem content remains local and committed; pose JSON plus TypeScript recipes are the authoring source, while `content/movements/universe.json` is the runtime read model.
7. There is no database, auth, LLM call, network dependency, or ML runtime.

### Req 5: README Artifact Freshness

Acceptance criteria:

1. The root README includes the current rendered strip for each implemented glossary movement.
2. Blank README rows are allowed only for pending Phase 2 movements.
3. README-visible artifacts are regenerated when CP count, CP order, output paths, or rendered SVG output changes.
4. Normal integration tests render to temp directories.
5. `npm run render:readme` is the deliberate committed-artifact update command.

### Req 6: Phase 2 Completion

Acceptance criteria:

1. Every blank Phase 2 README movement row has real content and a committed rendered artifact.
2. No unimplemented movement has a fake rendered placeholder row.
3. Ginga uses an upright base/paralela connector instead of Cocorinha after an explicit content-quality revision.
4. Ginga base stances are grounded and athletic.
5. Kick pose order is mechanically truthful and guarded by tests or validation.
6. Bênção has a deliberate chamber CP before impact when the owner approves that content revision; do not satisfy this by silently inserting `MLF_CP3` into the current five-CP row.
7. Cocorinha hand placement is deliberate.
8. User-facing names prefer `Step Finta` and `Bênção`.
9. `npm test`, `npm run render:readme`, and artifact freshness checks pass.

Compatibility note: current rendered rows are the source of visual truth until deliberately revised. Current Ginga uses Cocorinha middle beats, and current Bênção has five CPs without `MLF_CP3`; architecture work must keep those stable.

### Req 7: Phase 2 Pose Authoring Simplification

Acceptance criteria:

1. Pose anatomy is split into modular JSON files that contain pose atoms only.
2. Movement composition is authored in TypeScript movement recipes, not by manually editing expanded `pose_interface` arrays in the runtime JSON.
3. A local authoring compiler generates `content/movements/universe.json`.
4. The generated universe validates through the existing TypeScript schema before rendering.
5. Inverse movement order, mirror stubs, transition pairs, rhythm counts, and basic pattern metadata are derived from movement recipes.
6. Movement-local required/optional checkpoint status is not stored as a global pose marker.
7. The two correction use cases from commit `b7424e0524e41f9f3f70e05def6c84d9c486f596` are one-file authoring edits: removing Queixada's right-leg step-in and making the fifth rendered Meia Lua de Frente CP required.
8. Generated universe freshness is checked by a package script and included in local verification.
9. This work does not add a browser UI, parser, animation, ML provider, database, or Movement Studio.

## Phase 3 Sequencia Notebook Requirements

Phase 3 MVP requirements:

1. Free-text sequencia input supports aliases, punctuation tolerance, case tolerance, accent tolerance where practical, and did-you-mean feedback.
2. Stitched strips render through `ResolvedSequencia` with connector deduplication and movement segment metadata.
3. A stance trace/ribbon is visible for the resolved sequencia.
4. Stance mismatches are loud, named, and fixable; the first version must not silently auto-insert connectors.
5. Mechanical clips interpolate authored CPs at 24fps, play once on load, and replay on click.
6. Sequencias save locally with `localStorage`: name, date/time, original input, movement refs, selected variants, and mirror state.
7. Whole-sequencia mirror uses the runtime mirror primitive.
8. Variant chips handle ambiguous movement families.

## Explicit Non-Goals

Not in Phase 2:

- browser app
- animation
- parser/LLM provider
- MediaPipe/video capture
- Movement Studio
- Rust/WASM
- database, auth, or backend
- CondMDI/MDM

Not in Phase 3 MVP:

- CondMDI/MDM fill-in
- hosted backend, accounts, comments, or collaboration
- pattern-language renderer as a user feature
- figure beautification beyond composition readability
- side/3-quarter renderer
- GIF/MP4 export
- BPM controls
- roda/dialogue mode

## Roadmap After Phase 3 MVP

Later work can add stance-aware one-click fixes, side view, CP annotations, BPM playback, GIF/MP4 export, a pedagogical sequencia library, speed controls, and optional offline CondMDI/SMPL quality passes. Those should build on the deterministic composition -> clip path, not replace it.
