# Tasks

## Active Scope

**Phase 2 is the only active phase.** Phase 2.5, Phase 4, Phase 5, and all "Later" sections exist for continuity and planning. **Do not start them without owner greenlight.** If an agent lands in this file, finish Phase 2 work first.

## Phase 2 — Glossary Completion

### Authoring Architecture (Phase B)

- [x] Pose modifier grammar: extend `derived_from` with typed `modifiers: PoseModifier[]`. See `archive/llm-authoring-handoff.md` §5.2.
- [x] Anatomical pose-atom renames (`Q_CP3` → `CROSS_STEP_RIGHT_TO_LEFT`, etc.). See `archive/llm-authoring-handoff.md` §5.3.

- [x] using intelligent model like opus4.7 do a deep review of the source
  code/core logic and composition before moving - make sure no duplication and redundancies

### New Movements

- [ ] Martelo - front leg - land sideways
- [ ] Martelo - front leg - land back
- [ ] Martelo - back leg - land sideways
- [ ] Martelo - back leg - land back
- [ ] Chapa
- [ ] Armada
- [ ] Meia Lua de Compasso - two hands
- [ ] Meia Lua de Compasso - one hand

For each: pose JSON as needed + movement/variant recipe TS -> `author:build` -> tests -> `render:readme` -> update `movement-glossary.md`.


## Phase 2.5 — 3D Domain Formalization (NOT ACTIVE)

> **Do not start without owner greenlight.** This phase is a prerequisite for Phase 4 (Kinesthetic Authoring) and it unlocks side-view rendering for Phase 3. Rationale and target contracts: `docs/capoeira_feedback_5_5.md`.
>
> **Invariant: every task must keep rendered SVG output bit-for-bit identical to current output.** Verify with `npm test` + `npm run render:readme` + `git diff --stat output-movements/` — any non-empty diff is a regression unless the task explicitly changes output (none of these do).
>
> Order: T2.5.A, T2.5.B, T2.5.D, T2.5.H can run in parallel. T2.5.C depends on T2.5.B. T2.5.E depends on T2.5.D. T2.5.F and T2.5.G depend on T2.5.B (root transform already wired). T2.5.I depends on T2.5.D. T2.5.J is last.

### T2.5.A — World frame constant

- [ ] Add `WORLD_FRAME` constant to `src/domain/types.ts` documenting `+X right`, `+Y up`, `+Z toward viewer`, `floor y=0`, `default facing +X`.
- [ ] Add a JSDoc block on `CanonicalPose` referencing `WORLD_FRAME`.
- [ ] No behavioral change. No test changes.
- **Done when:** constant exported, `npm test` green, no diff in `output-movements/`.

### T2.5.B — Root transform field (optional, defaulted)

- [ ] Add type `RootTransform = { translation: Vec3; yaw_deg: number }` to `src/domain/types.ts`.
- [ ] Add optional `root?: RootTransform` on `CanonicalPose`.
- [ ] Extend `src/domain/schema.ts` parser to accept `root` and default to `{ translation: {x:0,y:0,z:0}, yaw_deg: 0 }` when absent.
- [ ] Add test `tests/root-transform.test.ts` — every pose in `content/movements/universe.json` parses with a resolved `root`; default atoms get the zero root.
- [ ] Do NOT touch `src/render/project.ts` yet. That is T2.5.C.
- **Done when:** `npm test` green, `output-movements/` unchanged.

### T2.5.C — Wire root transform into projection (identity case)

- **Depends on:** T2.5.B.
- [ ] In `src/render/project.ts`, before computing normalized coords, apply `root.yaw_deg` as a rotation around Y to all joints, then add `root.translation` to all joints.
- [ ] All existing atoms have the zero default, so the math is identity for current content.
- [ ] Add test `tests/projection.test.ts` — snapshot every existing pose's projected 2D coords before and after this change; assert bitwise identical.
- **Done when:** `npm test` green, `output-movements/` unchanged, snapshot asserts identity.

### T2.5.D — Canonical skeleton constants

- [ ] Pick a reference pose atom (suggest `GINGA_RLB`) and compute bone-length ratios relative to pelvis→neck distance.
- [ ] Add `CANONICAL_SKELETON` constant to `src/domain/types.ts` with ratios: `torso`, `shoulder_width`, `hip_width`, `upper_arm`, `forearm`, `femur`, `tibia`, `neck`, `head`.
- [ ] Add JSDoc documenting the reference pose and the ratio formula.
- [ ] No behavioral change, no test changes.
- **Done when:** constant exported, `npm test` green.

### T2.5.E — Bone-length validator (advisory, locks current baseline)

- **Depends on:** T2.5.D.
- [ ] Create `src/domain/skeleton.ts` exporting `computeBoneLengths(pose: CanonicalPose) → Record<BoneName, number>` and `validateBoneProportions(pose: CanonicalPose, tolerance: number) → BoneIssue[]`.
- [ ] Pick the smallest tolerance that makes every existing atom pass; document it in a JSDoc comment.
- [ ] Add test `tests/skeleton.test.ts` — assert every atom in `universe.json` passes at that tolerance.
- [ ] Do NOT gate the compiler on this yet. Validator is advisory-only.
- **Done when:** `npm test` green, baseline tolerance documented.

### T2.5.F — View-aware projection

- **Depends on:** T2.5.C.
- [ ] Refactor `src/render/project.ts` so `projectPose(pose, box, view)` takes `view: View` (default `'front'`). `computeProjectionBox(poses, view)` takes the same.
- [ ] Extend `type View = 'front' | 'side' | 'three_quarter' | 'top'` in `src/render/project.ts` (or `src/render/svgRenderer.ts` — pick one home).
- [ ] Implement `'front'` using `(x, y)` — identical to current.
- [ ] Implement `'side'` using `(z, y)`.
- [ ] Implement `'three_quarter'` using a 45° yaw around Y applied to joint positions, then front-project.
- [ ] Implement `'top'` using `(x, z)`.
- [ ] Add test in `tests/projection.test.ts` — `'front'` output identical to current for every atom (snapshot); `'side'`, `'three_quarter'`, `'top'` produce well-formed output (non-NaN, within projection box).
- [ ] Expected side-view shape: since most current atoms have `z=0`, `side` view collapses to a vertical smear. Document this as known; it will improve when T2.5.H atoms (captured) land real z.
- **Done when:** `npm test` green, front-view bitwise unchanged.

### T2.5.G — Extend `MovementParameters.view` enum

- **Depends on:** T2.5.F.
- [ ] Change `view: 'front'` → `view: View` in `src/domain/types.ts` (`View` imported from render layer, or duplicated as a string-literal union — pick one).
- [ ] Every existing recipe continues to declare `view: 'front'`. No render output changes.
- [ ] Add `--view=<front|side|three_quarter|top>` CLI flag to `src/cli.ts`. Default is `front`. Currently only `front` produces meaningful output; others are advisory.
- [ ] Add test in `tests/cli.test.ts` — `--view=side` on `au` produces an SVG without errors.
- **Done when:** `npm test` green, default-path `output-movements/` unchanged.

### T2.5.H — `PoseProvenance` type + migration

- [ ] Add type `PoseProvenance = { kind: 'hand_authored' | 'captured' | 'derived'; author?: string; source?: { take_id: string; frame_index: number } }` to `src/domain/types.ts`.
- [ ] Add optional `provenance?: PoseProvenance` on `CanonicalPose`.
- [ ] Extend `src/domain/schema.ts` parser to default missing provenance to `{ kind: 'hand_authored' }`.
- [ ] Add test `tests/provenance.test.ts` — every existing atom resolves with `provenance.kind === 'hand_authored'`.
- [ ] No authored-data changes. Hand-authored is the default.
- **Done when:** `npm test` green, no diff in `content/` or `output-movements/`.

### T2.5.I — Derived ground contacts (advisory, warn-only)

- **Depends on:** T2.5.D.
- [ ] In `src/domain/skeleton.ts`, add `deriveGroundContacts(pose: CanonicalPose, floorThreshold: number) → BodyPart[]`. Rule: a foot/knee/hand is grounded if its joint y is below `floorThreshold` (start with `0.02`).
- [ ] Add test `tests/ground-contacts.test.ts` — for each atom, compare derived contacts to authored `body.ground_contacts`; log divergences to a baseline file. Do not fail the test yet.
- [ ] Divergences are expected (cf. `docs/capoeira_feedback_5_3.md` §2 — floating back foot in `GINGA_RLB`). They're fixed as part of Phase 2 content-quality, not here.
- **Done when:** `npm test` green, divergence baseline committed at `tests/__baselines__/ground-contacts.json`.

### T2.5.J — Document the 3D domain contracts in system-design

- **Depends on:** T2.5.A–T2.5.I complete and merged.
- [ ] Add a "3D Domain Contracts" section to `specs/system-design.md` documenting: world frame, root transform, canonical skeleton, view-aware projection, pose provenance, derived ground contacts.
- [ ] Reference `docs/capoeira_feedback_5_5.md` for rationale.
- [ ] Update the "Key Invariants" section if any invariant changes (e.g. "pose atoms assert the world frame").
- **Done when:** spec reads cleanly, `specs/README.md` read order still makes sense.

## Phase 3 — Sequencia Notebook MVP

Starts after Phase 2 glossary is complete. NOT in scope: ML, accounts, backend, parser, MediaPipe, Rust/WASM.

- [ ] Free-text sequencia input (aliases, normalization, did-you-mean)
- [ ] Stitched strip with stance trace
- [ ] Stance-mismatch feedback (loud errors, then fix suggestions)
- [ ] Deterministic 24fps mechanical clip (SLERP interpolation, no ML)
- [ ] localStorage saves
- [ ] Whole-sequencia mirror toggle
- [ ] Variant chips for ambiguous families

## Phase 4 — Kinesthetic Authoring MVP (NOT ACTIVE)

> **Do not start without owner greenlight.** This phase depends on Phase 2.5 (3D domain formalization) being complete AND Phase 3 having shipped. Rationale: `docs/capoeira_feedback_5_5.md` §4–§8.
>
> Scope: a new bounded context (`src/capture/`) that ingests sensor data → canonicalized `PoseTrack` → author-marked checkpoints → `AuthoredPoseAtom[]` feeding the existing compiler. **The IR does not change.** The back-end does not change. This is purely a new front-end for pose-atom authoring.
>
> Explicitly out of scope for the MVP: multi-author capture, IMU hardware, ML-assisted segmentation, cloud storage, real-time preview. Those are post-MVP.

### T4.A — Capture context skeleton

- [ ] Create `src/capture/` directory with a `README.md` explaining: this is the Kinesthetic Authoring bounded context, it produces `AuthoredPoseAtom`s that feed the existing compiler, the IR never embeds raw frames.
- [ ] Add `src/capture/types.ts` exporting `Take`, `PoseTrack`, `CheckpointMarker`, `RawFrame` (see `docs/capoeira_feedback_5_5.md` §4.1 for shapes).
- [ ] Stub export from `src/capture/index.ts`.
- **Done when:** types compile, `npm test` green, no runtime behavior.

### T4.B — Take JSON store convention

- [ ] Create `takes/` at repo root with a `README.md` explaining: one subdirectory per take, containing `take.json` (metadata + raw frames) and optional media (`.mp4`, `.mov`).
- [ ] Update `.gitignore` to ignore `takes/*/raw/` (large media) but track `takes/*/take.json`.
- [ ] Decide size policy: raw frames inline in JSON if < 5 MB, out-of-line otherwise. Document the threshold.
- **Done when:** README clear, `.gitignore` updated, policy documented.

### T4.C — MediaPipe ingester CLI

- **Depends on:** T4.A, T4.B.
- [ ] Add `src/capture/capture-cli.ts` — wraps MediaPipe Pose Landmarker (BlazePose GHUM 3D), captures from a webcam, emits a `Take.json` under `takes/<take-id>/`.
- [ ] Add `npm run capture -- --movement=<movement_id>` script.
- [ ] Take metadata: `{ id, timestamp, author, intended_movement_id, hardware: { kind: 'mediapipe', device: string }, raw_frames }`.
- [ ] Add tests in `tests/capture.test.ts` using a pre-recorded sample video (commit a small fixture) to avoid requiring a live webcam in CI.
- **Done when:** `npm run capture` produces a valid Take for a fixture video; `npm test` green.

### T4.D — Canonicalization service

- **Depends on:** T4.C, T2.5.D (canonical skeleton), T2.5.A (world frame).
- [ ] Add `src/capture/canonicalize.ts` exporting `canonicalizeTrack(rawFrames, CANONICAL_SKELETON) → PoseTrack`.
- [ ] Steps: (1) retarget raw bone lengths to canonical ratios, (2) align to world frame (pelvis at origin, spine vertical, facing +X), (3) apply Savitzky-Golay low-pass filter (~5 Hz cutoff).
- [ ] Add test using the T4.C fixture — canonicalized pelvis stays within bounded jitter, bone lengths match canonical within tolerance from T2.5.E.
- **Done when:** fixture canonicalizes deterministically, tests pass.

### T4.E — Checkpoint scrubber CLI

- **Depends on:** T4.D.
- [ ] Add `src/capture/scrub-cli.ts` — terminal UI. Shows frame index, basic ASCII skeleton preview, prompts for `(action, role, notes)` markers.
- [ ] Add `npm run capture:scrub -- --take=<take-id>` script.
- [ ] Output: `takes/<take-id>/checkpoints.json` containing `CheckpointMarker[]`.
- [ ] Do NOT attempt GUI / browser scrubber in MVP. Terminal is enough.
- **Done when:** agent can run scrub, mark 5+ checkpoints on a take, output file is well-formed.

### T4.F — Extract-to-atom service

- **Depends on:** T4.D, T4.E, T2.5.H (provenance).
- [ ] Add `src/capture/extract.ts` exporting `extractCheckpoints(track, markers, poseCatalog) → AuthoredPoseAtom[]`.
- [ ] For each marker: snapshot the frame, fill in `role`, `stance` (from nearest-neighbor atom in catalog OR marker override), `phase`, and `provenance: { kind: 'captured', source: { take_id, frame_index } }`.
- [ ] Do not auto-write to `content/movements/poses/`. Output to `takes/<take-id>/proposed-atoms/` for human review.
- **Done when:** fixture Take produces proposed atoms; atoms pass the schema parser from `src/domain/schema.ts`.

### T4.G — Corporeal truth validator

- **Depends on:** T4.D, T2.5.E (bone validator), T2.5.I (derived ground contacts).
- [ ] Add `src/capture/validate.ts` exporting `validateTrack(track) → Issue[]`. Issues: ground-contact discontinuity (foot un-plants without transient frame), bone-length drift over time, pelvis y-variance outside bounds.
- [ ] Run in `capture-cli` post-canonicalization; warn, don't fail.
- [ ] Add tests for each issue type with synthetic tracks.
- **Done when:** known-bad synthetic track produces the expected issue list; known-good fixture produces no issues.

### T4.H — First captured movement (proof of concept)

- **Depends on:** T4.A–T4.G complete.
- [ ] Capture `martelo_front_sideways` end-to-end: `npm run capture` → scrub → extract → human-review → commit atoms to `content/movements/poses/kicks.json`.
- [ ] Author the movement recipe in `src/authoring/movements/martelo_front_sideways.ts`.
- [ ] Verify with existing Phase 2 validators. Render. Update glossary.
- [ ] Write up the workflow in `docs/capoeira_feedback_<date>.md` — how long it took, what broke, what the capture quality felt like vs hand-authoring.
- **Done when:** Martelo renders in README, Phase 2 glossary row filled, retrospective written.

## Phase 5 — Rust/WASM Domain Kernel Exploration (NOT ACTIVE)

> **Do not start without owner greenlight.** This is a learning and performance exploration for after Phase 2.5, and preferably after Phase 4 has real captured-track workloads. It is **not** a wholesale port. TypeScript remains the authoring recipe language, compiler orchestration layer, CLI/browser shell, and SVG renderer unless measured bottlenecks prove otherwise.
>
> Rationale: at the current glossary scale, domain resolution and projection are already tiny costs. Rust becomes interesting when the project has heavier pure-domain work: 3D transforms, skeleton validation, ground-contact derivation, captured-track canonicalization, filtering, interpolation, and batch diagnostics over many frames.

### T5.0 — Rust Kernel Readiness in TypeScript (OWNER GREENLIT)

These are preparatory TypeScript refactors that make the later Rust boundary smaller and more boring. They do not start a Rust crate, do not change rendered figures, and must leave `content/movements/universe.json` plus README artifacts fresh.

- [x] Add type-theoretic helpers that mirror Rust shapes: branded primitives, non-empty arrays, and exhaustive union checks.
- [x] Add structured `Result`/`Either` entry points around domain parsing while preserving the existing throwing APIs.
- [x] Isolate numeric contracts and pure kernel-facing exports for geometry/motion functions that are likely Rust candidates.
- [x] Add focused tests for the new Rust-readiness contracts.
- [x] Split JSON boundary DTOs from validated domain values.
- [x] Make domain errors tagged data while preserving existing `MovementValidationError` throwing APIs.
- [x] Push non-empty validated types into movement pose order / sequencia refs.
- [x] Move projection into the pure domain/kernel surface while preserving existing render import paths.
- [x] Add a golden fixture writer for the future Rust sidecar.
- **Done when:** `npm test` is green and generated universe/render artifacts are unchanged. **Done.**

### T5.A — Boundary decision memo

- [ ] Write `docs/rust-domain-kernel.md` describing the intended boundary: pure deterministic domain math only, no authoring recipe DSL, no rendered-figure changes.
- [ ] List candidate Rust-owned functions: pose mirroring, root transforms, view projection, projection-box computation, bone-length measurement, ground-contact derivation, PoseTrack canonicalization, smoothing/filtering, and interpolation.
- [ ] List non-goals: porting `src/authoring/movements/*.ts`, replacing `compileUniverse.ts`, replacing the SVG renderer, or changing `content/movements/universe.json`.
- **Done when:** the memo makes the Rust boundary boringly explicit and leaves Phase 2/3/4 behavior untouched.

### T5.B — Golden-test Rust sidecar spike

- **Depends on:** T5.A.
- [ ] Create a Rust crate or sidecar prototype that reads the committed `universe.json` and implements a tiny pure subset: mirror pose, compute projection box, and project front view.
- [ ] Add golden tests against existing TypeScript output for every current pose atom. Front-view output must remain bit-for-bit compatible after agreed rounding.
- [ ] Keep integration file-based/CLI-first. Do not introduce WASM until browser reuse is needed.
- **Done when:** `npm test` remains green, Rust tests are green, and the prototype changes no rendered artifacts.

### T5.C — Capture workload benchmark

- **Depends on:** Phase 4 fixture data and T5.B.
- [ ] Benchmark TypeScript vs Rust on real or fixture `PoseTrack` data for canonicalization, retargeting, filtering, interpolation, skeleton validation, and ground-contact diagnostics.
- [ ] Compare whole-pipeline latency, not just inner-loop math. Include JSON/FFI/WASM boundary costs.
- [ ] Decide whether Rust should stay a learning sidecar, become a CLI helper, or become a shared WASM domain kernel.
- **Done when:** a short benchmark note justifies one path with measured numbers.

## Later

Side-view as default for kicks/inversions, BPM controls, GIF export, CondMDI/MDM, accounts, roda mode, IMU suit upgrade, ML-assisted checkpoint segmentation.
