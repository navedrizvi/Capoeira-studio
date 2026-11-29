# System Design

This is a compiler. Source representations (pose atoms plus movement, variant, and mirror recipes) are lowered through validation passes into a stable IR (`universe.json`), which is then consumed by deterministic back-end passes (resolve -> project -> render).

Update this file when the pipeline shape changes.

## Compiler Phases

```
┌─────────────────────────────────────────────────────────┐
│ SOURCE                                                  │
│   content/movements/poses/*.json   (pose atoms)         │
│   src/authoring/movements/*.ts     (movement definitions)│
└────────────────────────┬────────────────────────────────┘
                         │
              ┌──────────▼──────────┐
              │ FRONT-END           │
              │  validate shape     │
              │  validate grammar   │
              │  compile movements  │
              │  compile variants   │
              │  compile mirrors    │
              │  compile transitions│
              │  compile annotations│
              └──────────┬──────────┘
                         │
              ┌──────────▼──────────┐
              │ IR (committed)      │
              │  universe.json      │
              └──────────┬──────────┘
                         │
              ┌──────────▼──────────┐
              │ BACK-END            │
              │  parse + validate   │
              │  resolve movement   │
              │  resolve sequencia  │
              │  project 3D -> 2D   │
              │  emit SVG           │
              └─────────────────────┘
```

## Source Layer

**Pose atoms** (`content/movements/poses/*.json`): The irreducible anatomical vocabulary. 15 joints in 3D, ground contacts, stance, role. A pose atom is a body configuration — it carries no movement semantics.

**Movement definitions** (`src/authoring/movements/*.ts`): The grammar. A normal movement recipe is a typed sequence of `(action x pose_atom)` checkpoints. It declares composition intent (parity, description, aliases) and the compiler derives everything else.

**Variant recipes** (`defineVariantMovement`): A compact movement definition that points to a normal base recipe and replaces selected checkpoint ordinals. The compiler expands the merged sequence into a full `Movement`.

**Mirror recipes** (`defineMirrorMovement`): A compact movement definition that points to an already-compiled source movement. The compiler emits a mirrored pose interface using `_MIRROR` pose ids and flips movement direction.

The source layer is where affect lives. A recipe should read as a corporeal sentence: what the body does, in what order, with what intent.

## Front-End (Compiler)

`src/authoring/compileUniverse.ts` orchestrates. The passes:

| Pass | File | Input -> Output |
|------|------|----------------|
| Definition partition | `compileUniverse.ts` | `MovementDefinition[]` -> normal, variant, and mirror buckets |
| Shape validation | `validate/grammar.ts` | Normal recipe -> errors if malformed |
| Movement compilation | `compile/movement.ts` | Normal recipe -> `Movement` (`pose_interface`, inverse, annotations, description) |
| Variant compilation | `compile/movement.ts` | Variant recipe + base recipe -> `Movement` |
| Mirror compilation | `compile/movement.ts` | Mirror recipe + source movement -> `Movement` |
| Transition compilation | `compile/transitions.ts` | Checkpoint sequence -> `Transition[]` (adjacent pairs) |
| Technique grammar | `validate/grammar.ts` | Normal recipes + resolved poses -> errors if capoeira-untrue |

The compiler's job: lower expressive source into a flat, validated IR. Authors edit one movement definition; the compiler propagates derived runtime shape.

### Derived vs Authored

The compiler derives these — authors never maintain them:
- `pose_interface` (from checkpoint order)
- `inverse` (reversed order)
- `transitions` (adjacent pairs)
- `checkpoint_annotations` (from checkpoints + markers)
- full variant movement sequences (from base recipe + replacement checkpoints)
- mirrored pose interfaces (from source movement + runtime mirror pose ids)

## IR (universe.json)

The single committed read model. Properties:
- **Stable**: back-end code, tests, and future browser loading all read this one file
- **Validated**: the front-end runs the full parse + grammar check before emitting
- **Freshness-checked**: `npm run author:check` fails if source and IR diverge

### IR Fields — Intensity Map

| Field | Consumed by | Intensity |
|-------|-------------|-----------|
| `pose_atoms` | resolver, projector, renderer | **high** — carries the actual body |
| `checkpoint_annotations` | resolver (labels, markers, optionality) | **high** — carries movement semantics |
| `description` | future free-text resolver, variant chips | **high** — carries compositional intent |
| `pose_interface` | resolver (pose order) | medium — redundant with annotations but is the resolver's entry point |
| `mirror_of` | compiler/runtime mirror resolution | medium — compact mirror linkage |
| `transitions` | resolver (fills gaps anyway) | low — fully derivable from pose order |
| `inverse` | unused at runtime | vestigial — kept for IR stability |

The vestigial fields exist because the IR contract is stable. They cost nothing at runtime (the resolver ignores them) and removing them would churn tests for no behavioral gain. When Phase 3 lands a breaking IR revision, they can be dropped.

## Back-End

`src/domain/schema.ts` — Parse the IR, validate structural integrity, resolve `derived_from` poses.

`src/domain/schema.ts:resolveMovement` — The key back-end pass. Takes a Movement + pose catalog -> ResolvedMovement with concrete pose atoms, resolved labels, resolved transitions, movement-local markers, and runtime `_MIRROR` pose resolution.

`src/domain/sequencia.ts` — Composes resolved movements: validates stance compatibility, collapses connector poses, produces stance trace.

`src/render/project.ts` — Pure geometric transform: 3D joints -> 2D normalized coordinates within a global projection box. Current output is front view only.

`src/render/svgRenderer.ts` — Emits SVG from projected poses. No domain logic.

`src/cli.ts` — Orchestrates the back-end: load IR → resolve → project → render → write files.

## Commands

```bash
npm run author:build              # Run front-end: source → IR
npm run author:storyboard <id>    # Inspect compiled movement as markdown
npm run author:preview <id>       # Render single pose through back-end
npm run cli -- au --mode strip    # Render a movement or sequencia from the committed IR
npm run render:readme             # Run full back-end for all movements
npm test                          # Front-end + back-end + freshness
```

## Key Invariants

- **One source of truth per fact.** Pose anatomy in JSON. Movement composition in TS. Everything else derived.
- **Action vocabulary is closed.** `MovementAction = keyof typeof ACTION_VOCABULARY`. New actions require a type-level change.
- **Movement-local optionality.** `required` on checkpoints, not global pose atoms.
- **Stance is the composition connector.** The compiler checks `start_end_parity` against the endpoint poses. The sequencia resolver matches the exit and entry stances at each join.
- **The IR is committed.** Freshness-checked. Back-end never touches source files.
- **Refactors don't change renders.** The back-end's output is the compatibility surface.
- **Transition `motion` renders on the PREVIOUS panel.** The `transition` field on checkpoint N describes the motion arriving at N. The compiler stores it as `transitions[N-1]`. The renderer draws `transitions[i]` on `panel[i]`. **To show an arrow on CP3, put `transition.motion` on CP4 in the recipe sequence.** This is not a bug — it's the semantic contract: a transition belongs to the edge between two poses, indexed by the source.


## Forward: 3D Domain + Kinesthetic Authoring + Rust

Upcoming phases are designed but NOT yet active. Agents touching renderer, projector, schema, pose-atom code, or capture code should know they exist so new work aligns with the planned shape.

**Phase 2 — Visual Pose Ingest (VPI, active from 2026-05-09; VPI.0–VPI.6 + VPI.6a shipped as of 2026-05-10).** A new
authoring-time bounded context lives under `src/ingest/`. It ingests static
images (photographs + line-drawing illustrations) and emits review artifacts
under `review/artifacts/proposed-atoms/`: reviewer JSON, pure
`AuthoredPoseAtom` `*.commit.json`, and preview SVG. The geometry stage is a
deterministic off-the-shelf pose model (MediaPipe / BlazePose); the semantic
stage is a
vision LLM producing structured output against the pose-atom schema; a
fallback branch lets the LLM produce geometry for line drawings that defeat
the pose model. The CLI auto-detects `<image>.{semantic,geometry}.json`
sidecars next to the input image, enabling offline runs for both tests and
authoring when no API key is present. **The IR does not change.** The
compiler, renderer, and runtime CLI never import from `src/ingest/`; ingest
tests may import deterministic parser/mock code, but `npm test` never
requires ML, network, or API keys. ML lives in authoring-time tooling only.
VPI activates T2.5.A
(WORLD_FRAME), T2.5.D (CANONICAL_SKELETON), and T2.5.H (PoseProvenance) as
prerequisites; the rest of Phase 2.5 remains inactive. VPI.6a
(single-pose pilot) produced `BEIJA_FLOR_IMPACT`, the first atom in the
pose universe carrying `provenance.kind === 'captured'`; beija-flor now
renders with a 5-checkpoint sequence (entry → paralela → impact →
recovery → exit). VPI is a sibling of
the planned Phase 4 capture context — same DDD discipline (author owns
semantics, geometry is delegated), different input modality (static
images vs webcam). See `tasks.md` §Phase 2 → Visual Pose Ingest Pipeline.

**Phase 2.5 — 3D Domain Formalization.** The domain is nominally 3D (`Vec3` on every joint) but effectively 2D (`project.ts` ignores `z`, `MovementParameters.view` has one case, no world frame, no anthropometric canon). Phase 2.5 adds: a `WORLD_FRAME` constant (+X right, +Y up, +Z toward viewer, floor y=0), an optional pelvis `root: { translation, yaw_deg }` on `CanonicalPose`, a `CANONICAL_SKELETON` bone-ratio constant, a view-aware `project.ts` (`front | side | three_quarter | top`), a `PoseProvenance` value object on `CanonicalPose`, and a derived-ground-contact service. Invariant: front-view renders stay bit-for-bit identical. See `tasks.md` §Phase 2.5 for atomic tasks (T2.5.A–T2.5.J).

**Phase 4 — Kinesthetic Authoring.** A new bounded context (`src/capture/`) that ingests sensor data (MediaPipe MVP, IMU suit later) → canonicalized `PoseTrack` → author-marked checkpoints → `AuthoredPoseAtom[]` feeding the existing compiler. **The IR does not change.** Capture is purely a new front-end for pose-atom authoring. Rationale: hand-placing 15 × 3 numbers per pose doesn't scale past the current glossary; capture delegates geometry to the body while the author retains semantic ownership (what's the peak, what's the load).

**Phase 5 — Rust/WASM Domain Kernel Exploration.** A possible later Rust layer is a bounded pure-domain kernel, not a rewrite. TypeScript should remain the recipe authoring language, compiler orchestration layer, CLI/browser shell, and SVG renderer unless benchmarks prove otherwise. Candidate Rust ownership is the math-heavy, deterministic domain surface that Phase 2.5 and Phase 4 make more substantial: pose mirroring, root transforms, view projection, projection boxes, skeleton/bone validation, derived ground contacts, captured-track canonicalization, smoothing/filtering, interpolation, and batch diagnostics. The first integration should be a golden-tested sidecar over `universe.json`; WASM only becomes relevant when the browser needs to share the same kernel.

Rationale and target contracts: `../docs/capoeira_feedback_5_5.md`.
