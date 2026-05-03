# Requirements Document - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Start with `00-agent-brief.md`, then use this file as the normative product contract.

## Introduction

This spec supersedes the broader v4 plan for the immediate beta. The beta goal is to start the product by doing one movement well: `au`. The deliverable is a local, filesystem-backed TypeScript app that renders a five-panel front-facing stick-figure sequence for Au, as if the camera is looking at the stick figure's face.

The beta is not a glossary, parser, ML ingestion tool, database product, or Rust/WASM engine. The domain model may later grow into those shapes, but the first working slice is deliberately small:

`TypeScript domain types -> one hand-authored capoeira universe JSON file -> resolve Au movement references into pose atoms -> SVG stick-figure renderer -> front-view pose-strip page served locally`

The Rust motion-core idea is explicitly deferred. The core can stay in TypeScript for the beta. If Rust returns later, it must consume the same JSON contract rather than changing the beta data model.

## Beta Product Target

The user runs a local command, opens a browser, and sees:

1. Au as a sequence of five canonical pose images.
2. A front-view strip.
3. Stable labels for CP1 through CP4 plus the final CP1 step exit.
4. Enough domain metadata in JSON to extend later: body contacts, angles, entrada/exit/momentum/rhythm notes, and transitions.

No DB, no Ollama, no LLM parser, no MediaPipe, no Carybe/stylized renderer, no broad move library, no capture pipeline, and no backend business logic are in beta scope.

## Normative Domain Model

The beta domain uses these concepts:

- **Domain**: the whole capoeira movement data universe.
- **Pose**: one skeleton snapshot with joint positions and metadata.
- **PoseAtom / CanonicalPose**: a named pedagogical pose, such as `CP1`, `CP2`, `CP3`, or `CP4`, stored once and referenced by movements.
- **Transition**: metadata describing how one canonical pose moves toward the next pose.
- **Movement**: a reversible parameterized function over pose atoms, expressed by a pose interface plus transitions between adjacent referenced poses.
- **Sequence**: a composition of movement references, shaped as `Start -> Movement -> Transition -> Movement -> Transition -> End` for future expansion.
- **Dialogue**: paired sequences coupled through a shared roda state.
- **Rhythm**: the type contract that tells the domain which movement compositions are well-formed in context.
- **Lineage**: a dialect over the same grammar, defining idiomatic style without replacing the underlying pose atoms.
- **Body Contact**: which body parts are on the ground and which are in the air at a pose.
- **Angles**: movement orientation and rotation metadata, including cases such as an opposite-side Au at 180 degrees.
- **Phase Metadata**: entrada, exit, creating momentum, and maintaining rhythm/time.

For beta, the universe contains exactly one rendered movement, `au`.

Persistent movement data MUST NOT embed a flat list of pose keyframes. A renderer may use a resolved movement view, but the source JSON keeps pose atoms top-level and movements refer to them by pose id. This preserves composition: the same pose appearing in two movements can be literally the same object rather than coincidentally similar data.

## Au Canonical Pose Plan

The hand-authored `au` movement contains five rendered canonical pose panels:

| Panel | Canonical ID | Meaning |
| --- | --- | --- |
| 1 | `CP1` | Start/exit standing pose |
| 2 | `CP2` | Tilted entry, first hand reaching toward the ground |
| 3 | `CP3` | Inverted point, full handstand or peak support moment |
| 4 | `CP4` | Tilted exit on the other side |
| 5 | `CP1_STEP_EXIT` | Standing step exit, returns to CP1 family |

The fifth panel may reuse CP1 geometry with side/position metadata, but it must render as its own panel in the strip so the user sees five images.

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

### Req 1: Au Data File

**Acceptance Criteria:**

1. A single Au domain JSON file exists at `content/movements/au.json`.
2. The file validates against the beta TypeScript schema.
3. It contains exactly five top-level `pose_atoms` in this order: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT`.
4. The `au` movement references those atoms through `pose_interface`, not through embedded `canonical_poses`.
5. Each pose atom includes `label`, `role`, `joints`, `body`, `angles`, and `phase` metadata.
6. Each pose records ground/air contact states. At minimum, CP1 has feet grounded, CP2 has at least one hand approaching or contacting ground, CP3 has hands grounded and feet in air, CP4 has exiting hand/foot contact, and CP1_STEP_EXIT has feet grounded.
7. The movement includes four transitions connecting adjacent referenced poses.
8. The file is hand-authored for beta. No pose editor or extraction pipeline is required.

### Req 2: TypeScript Domain Core

**Acceptance Criteria:**

1. TypeScript defines the beta domain types for `Pose`, `PoseAtom`, `CanonicalPose`, `Transition`, `Movement`, `ResolvedMovement`, `Sequence`, `Dialogue`, `Rhythm`, `Lineage`, and `CapoeiraUniverse`.
2. Runtime validation rejects malformed movement JSON before rendering.
3. The TypeScript core is pure data and helper functions. It does not touch the DOM.
4. Rust, WASM, generated TypeScript bindings, and `ts-rs` are not part of the beta.
5. Unknown future metadata fields may be preserved when loading JSON, but the renderer only consumes the fields it understands.
6. Validation rejects or tests guard against movement JSON that embeds `canonical_poses` directly inside a movement.

### Req 3: SVG Stick-Figure Renderer

**Acceptance Criteria:**

1. The renderer is plain TypeScript and SVG. No framework is required for beta.
2. `renderPoseSvg(canonicalPose, view)` renders one canonical pose as one SVG stick figure.
3. `renderMovementStripSvg(movement, view)` renders all five Au poses in a horizontal row.
4. The renderer draws joints and bones consistently using the 15-joint skeleton.
5. The front view uses the canonical pose data as the source of truth.
6. Labels render near each panel without overlapping the stick figure.

### Req 4: Local Server and Filesystem Source of Truth

**Acceptance Criteria:**

1. A minimal Hono or equivalent local TypeScript server serves the static page and JSON content.
2. The server reads `content/movements/au.json` from disk and sends it to the browser.
3. The server has no database, no auth, no domain business logic, no LLM calls, and no external network dependency.
4. Filesystem JSON is the source of truth.
5. The beta can be run locally with one documented npm command.

### Req 5: Beta Page

**Acceptance Criteria:**

1. The first screen is the usable Au pose-strip renderer, not a marketing page.
2. The page shows one front-view strip.
3. The strip contains five SVG panels.
4. The page renders successfully from fresh install/run instructions.
5. Loading or schema errors are visible on the page instead of failing silently.

### Req 6: Validation and Tests

**Acceptance Criteria:**

1. Unit tests validate the Au JSON shape and canonical pose order.
2. Unit tests verify projection produces 2D coordinates for all 15 joints in the front view.
3. Renderer tests verify that each movement strip contains five SVG elements/panels.
4. A smoke test or local check confirms the app can load `au.json` and render the front-view row.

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

After the Au beta renders correctly, the next step is to choose one of:

1. Add a simple pose authoring UI for editing the Au JSON.
2. Add another movement using the same JSON contract.
3. Promote transitions into rendered in-between panels.
4. Add rhythm/beat timing over canonical panels.
5. Reintroduce broader glossary/parser work only after the pose-strip loop is proven.
