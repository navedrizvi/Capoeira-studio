# Requirements Document - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Start with `00-agent-brief.md`, then use this file as the normative product contract.

## Introduction

This spec supersedes the broader v4 plan for the immediate beta. The Phase 1 beta goal was to start the product by doing one movement well: `au`. The deliverable is a local, filesystem-backed TypeScript app that renders a five-panel front-facing stick-figure sequence for Au, as if the camera is looking at the stick figure's face.

The beta is not a glossary, parser, ML ingestion tool, database product, or Rust/WASM engine. The domain model may later grow into those shapes, but the first working slice is deliberately small:

`TypeScript domain types -> one hand-authored capoeira universe JSON file -> resolve Au movement references into pose atoms -> SVG stick-figure renderer -> static SVG files plus a front-view pose-strip index.html`

The Rust motion-core idea is explicitly deferred. The core can stay in TypeScript for the beta. If Rust returns later, it must consume the same JSON contract rather than changing the beta data model.

## Beta Product Target

The user runs a local command, opens the generated `index.html`, and sees:

1. Au as a sequence of canonical pose images: five in the Phase 1 beta, seven after the additive Phase 2 ginga-entry/ginga-exit refresh.
2. A front-view strip.
3. Stable labels for CP1 through CP4 plus the final CP1 step exit.
4. Enough domain metadata in JSON to extend later: body contacts, angles, entrada/exit/momentum/rhythm notes, and transitions.

No DB, no Ollama, no LLM parser, no MediaPipe, no Carybe/stylized renderer, no broad move library, no capture pipeline, and no backend business logic are in beta scope.

## Normative Domain Model

The beta domain uses these concepts:

- **Domain**: the whole capoeira movement data universe.
- **Pose**: one skeleton snapshot with joint positions and metadata.
- **CanonicalPose**: a named pedagogical pose atom, such as `CP1`, `CP2`, `CP3`, or `CP4`, stored once and referenced by movements.
- **Transition**: metadata describing how one canonical pose moves toward the next pose.
- **Movement**: a reversible parameterized function over pose atoms, expressed by a pose interface plus transitions between adjacent referenced poses.
- **Movement Composition**: the higher-level activity/featureset of turning pattern language, user sketches/photos, CP selection, and movement selection into structured capoeira artifacts.
- **Sequence**: the concrete low-level domain object produced by movement composition, shaped as `Start -> Movement -> Transition -> Movement -> Transition -> End` for future expansion.
- **Movement/Sequence Transition Map**: the Phase 3 domain graph that records which glossary movements and sequences can connect to each other, with stance, rhythm, momentum, directionality, lineage, and support-movement constraints.
- **Dialogue**: paired sequences coupled through a shared roda state.
- **Rhythm**: the type contract that tells the domain which movement compositions are well-formed in context.
- **Lineage**: a dialect over the same grammar, defining idiomatic style without replacing the underlying pose atoms.
- **Body Contact**: which body parts are on the ground and which are in the air at a pose.
- **Angles**: movement orientation and rotation metadata, including cases such as an opposite-side Au at 180 degrees.
- **Phase Metadata**: entrada, exit, creating momentum, and maintaining rhythm/time.
- **Pattern Language**: the owner's abstract stick-figure notation for movement algorithms, especially which hands and legs are front/back across the two ginga positions.

For beta, the universe contains exactly one rendered movement, `au`.

Persistent movement data MUST NOT embed a flat list of pose keyframes. A renderer may use a resolved movement view, but the source JSON keeps pose atoms top-level and movements refer to them by pose id. This preserves composition: the same pose appearing in two movements can be literally the same object rather than coincidentally similar data.

## Au Canonical Pose Plan

The Phase 1 hand-authored `au` movement contains five rendered canonical pose panels:

| Panel | Canonical ID | Meaning |
| --- | --- | --- |
| 1 | `CP1` | Start/exit standing pose |
| 2 | `CP2` | Tilted entry, first hand reaching toward the ground |
| 3 | `CP3` | Inverted point, full handstand or peak support moment |
| 4 | `CP4` | Tilted exit on the other side |
| 5 | `CP1_STEP_EXIT` | Standing step exit, returns to CP1 family |

The fifth panel may reuse CP1 geometry with side/position metadata, but it must render as its own panel in the strip so the user sees five images.

### Phase 2 Au Refresh

Before adding Ginga as a full movement, update `au` additively so it starts from ginga and ends in ginga. Do not replace the existing five core Au CPs. Add:

1. A new right-leg-back ginga entry CP before the existing Au core.
2. The existing five core Au CPs unchanged unless anatomy/content review requires small pose-quality adjustments.
3. A new right-leg-back ginga exit CP after the existing Au core.

After this update, `au` renders seven CP panels total. Its pattern-language start/end parity is `same`, matching Meia Lua de Frente's same-side pattern rather than Ginga or Queixada's opposite-side pattern.

## Skeleton Model

The beta skeleton uses 15 joints:

1. `head`
2. `neck`
3. `left_shoulder`
4. `right_shoulder`
5. `left_elbow`
6. `right_elbow`
7. `left_wrist`
8. `right_wrist`
9. `pelvis`
10. `left_hip`
11. `right_hip`
12. `left_knee`
13. `right_knee`
14. `left_ankle`
15. `right_ankle`

Joint coordinates SHOULD be stored as 3D points so the front-view projection has a clear migration path to later camera views. The beta renderer projects to 2D SVG from a front-facing camera.

## Functional Requirements

### Req 1: Universe Data File

**Acceptance Criteria:**

1. A single domain JSON file exists at `content/movements/universe.json`.
2. The file validates against the beta TypeScript schema.
3. Phase 1 contains exactly five top-level `pose_atoms` in this order: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT`.
4. The `au` movement references those atoms through `pose_interface`, not through embedded `canonical_poses`.
5. Each pose atom includes `label`, `role`, `joints`, `body`, `angles`, and `phase` metadata.
6. Each pose records ground/air contact states. At minimum, CP1 has feet grounded, CP2 has at least one hand approaching or contacting ground, CP3 has hands grounded and feet in air, CP4 has exiting hand/foot contact, and CP1_STEP_EXIT has feet grounded.
7. Phase 1 includes four transitions connecting adjacent referenced poses.
8. The file is hand-authored for beta. No pose editor or extraction pipeline is required.
9. Phase 2 updates this file additively to seven referenced Au CPs by adding ginga entry and exit CPs around the existing five core CPs.

### Req 2: TypeScript Domain Core

**Acceptance Criteria:**

1. TypeScript defines the beta domain types for `Pose`, `CanonicalPose`, `Transition`, `Movement`, `ResolvedMovement`, `Sequence`, `Dialogue`, `Rhythm`, `Lineage`, and `CapoeiraUniverse`. `Sequence` remains the concrete type; movement composition is the higher-level feature area.
2. Runtime validation rejects malformed movement JSON before rendering.
3. The TypeScript core is pure data and helper functions. It does not touch the DOM.
4. Rust, WASM, generated TypeScript bindings, and `ts-rs` are not part of the beta.
5. Unknown future metadata fields must not leak into typed domain objects. Future-compatible metadata should use an explicit `meta` field if needed; the renderer only consumes fields it understands.
6. Validation rejects or tests guard against movement JSON that embeds `canonical_poses` directly inside a movement.

### Req 3: SVG Stick-Figure Renderer

**Acceptance Criteria:**

1. The renderer is plain TypeScript and SVG. No framework is required for beta.
2. `renderPoseSvg(canonicalPose, view)` renders one canonical pose as one SVG stick figure.
3. `renderMovementStripSvg(movement, view)` renders the resolved Au pose order in a horizontal row: five panels in Phase 1 and seven panels after the Phase 2 Au refresh.
4. The renderer draws joints and bones consistently using the 15-joint skeleton.
5. The front view uses the canonical pose data as the source of truth.
6. Labels render near each panel without overlapping the stick figure.

### Req 4: CLI Static Output And Filesystem Source Of Truth

**Acceptance Criteria:**

1. The beta can be run locally with `npm run cli -- au`.
2. The CLI reads `content/movements/universe.json` from disk.
3. The CLI validates the universe JSON before rendering.
4. The CLI writes a directory containing SVG files, `manifest.json`, and a self-contained `index.html` viewer.
5. The user opens the generated `index.html` directly; no local server is required for the current beta.
6. Filesystem JSON is the source of truth.
7. The CLI has no database, no auth, no domain business logic outside validation/orchestration, no LLM calls, and no external network dependency.

### Req 5: Generated Static Viewer

**Acceptance Criteria:**

1. The generated `index.html` is a usable Au pose-strip viewer, not a marketing page.
2. The viewer shows one front-view strip when strip output is generated.
3. The strip contains every resolved CP panel for the movement.
4. The viewer renders successfully from fresh install/run instructions.
5. Loading and schema errors are reported by the CLI on stderr before the static viewer is written.

### Req 6: Validation and Tests

**Acceptance Criteria:**

1. Unit tests validate the Au JSON shape and canonical pose order.
2. Unit tests verify projection produces 2D coordinates for all 15 joints in the front view.
3. Renderer tests verify that each movement strip contains the expected current panel count: five for Phase 1 Au, seven after the Phase 2 Au refresh.
4. A smoke test or local check confirms the app can load `au.json` and render the front-view row.

### Req 7: README Rendered Artifact Freshness

**Acceptance Criteria:**

1. The root README includes the current rendered movement strip for each implemented glossary movement.
2. README-visible movement artifacts are regenerated whenever CP count, CP order, output paths, or rendered SVG output changes.
3. Normal integration tests render to system temp directories to avoid accidental git diffs.
4. A dedicated README artifact command is used when committed preview SVGs need to change.
5. When the Phase 2 Au refresh lands, integration expectations, output artifacts, and the root README's Au render update from five CPs to seven CPs in the same change.

## Explicit Non-Goals for Beta

- Multiple movements beyond `au`
- Parser/chip editor
- Relationship graph
- IndexedDB save/load
- WebM/MP4/GIF export
- Beat engine or audio
- MediaPipe/video capture pipeline
- Movement Studio
- Rust/WASM engine
- Custom ML model
- Carybe or historical-art stylization
- Full animation interpolation between canonical poses
- Authored transition rendering beyond metadata

## Roadmap After Beta

After the Au beta renders correctly, Phase 2 models the next movement/glossary set in this order:

1. `Ginga`
2. `Meia Lua de Frente`
3. `Queixada`

Ginga comes first because it tests whether pose atoms, movement interfaces, and validation generalize beyond one linear movement. Meia Lua de Frente and Queixada follow because the owner's pattern-language notes contrast their start/end behavior: Ginga and Queixada exit in the opposite ginga position, while Meia Lua de Frente exits in the same ginga position.

Phase 2 should preserve the owner's shorthand aliases in notes where useful: `mia lua frent` for Meia Lua de Frente and `quesada` / `Quesada` for Queixada.

Phase 2 should also introduce the pattern-language concept described in `pattern-language.md`: an abstract stick-figure sequence over front/back hands and legs that can guide CP selection before full anatomical pose atoms are authored. A simple pattern-language SVG render is in scope if it stays structured and static; a parser or pose editor is not.

Movement composition is the domain-level name for this feature set. It includes pattern language, future user sketches/photos as authoring inputs, CP selection, movement selection, and concrete `Sequence` construction. Do not rename `Sequence` to `MovementComposition` in the low-level domain contracts unless the spec explicitly changes; the distinction matters.

The pattern notes introduce two supporting movement definitions that must be representable in the domain:

1. `Cocorinha` is Ginga's CP2/middle step. Ginga composes as `right leg back -> Cocorinha -> left leg back`.
2. `Esquiva de Lado` is Queixada's low defensive step after `Step Fienta` and should be added as its own movement in the universe. Owner shorthand may appear as `Esquiva de lado`.

The current Phase 2 continuation updates that plan:

1. Rework `Queixada`: insert/reference `Step Fienta` between CP1 and the low evasion; keep the low evasion named `Esquiva de Lado`.
2. Add/support `au_de_uma_mao` (`Au de uma mão`), the one-hand cartwheel.
3. Add/support `au_sem_mao` (`Au sem mão`), the no-hand/aerial cartwheel.
4. Add/support `Esquiva de Lado`.
5. Add/support `Step Fienta`.
6. Add `Martelo`.
7. Add `Armada`.
8. Add `Chapa`.
9. Add `Meia Lua de Compasso` (`mia lua compasso`).

These supporting movements do not replace the current glossary order. They are named movement and submovement references needed to model the Phase 2 movement set honestly.

The browser/server architecture described in older plans is a Phase 3 target, not current beta behavior. It should wait until multiple movements render correctly through the CLI.

### Phase 3 Core Domain Requirement: Glossary Transition Mapping

The next production-grade domain goal is to map transitions between different movements and sequences from the movement glossaries. This is separate from the existing per-movement pose transition chain. The current chain answers "how do the poses inside this movement connect?"; Phase 3 must also answer "which movement or sequence can come next, and under what constraints?"

Acceptance criteria for the Phase 3 transition map:

1. The domain has a first-class data shape for inter-movement and sequence-to-sequence compatibility.
2. Each mapped transition records source, target, directionality/reversibility, entry/exit stance compatibility, rhythm/beat compatibility, momentum intent, and any required support movement or setup pose.
3. The map can distinguish recommended, possible, awkward, and forbidden transitions without relying on prose-only notes.
4. Validation rejects references to unknown movements/sequences and can flag obvious stance or rhythm mismatches.
5. The map becomes the shared source for future composition, animation, browsing, and authoring workflows as the glossary grows.
