# Phase 3 Handoff - Principal Engineer Review

Status as reviewed: Phase 2 implementation is present in code and content, but the canonical specs still describe a Phase 1/early Phase 2 world in several places. This document is a handoff only. It does not implement fixes.

Read this after `specs/phase-2-handoff.md` and before starting any Phase 3 work.

## 1. Current State

The runtime pipeline in the repo is:

```text
content/movements/universe.json
  -> TypeScript structural validation
  -> Au-only semantic validation
  -> ResolvedMovement
  -> global 3D-to-2D projection
  -> static SVG panels and strips
  -> manifest.json and index.html
```

The content file currently defines 17 pose atoms and 6 movements:

1. `au`
2. `ginga`
3. `cocorinha`
4. `meia_lua_de_frente`
5. `queixada`
6. `esquiva_gelada`

The architecture is clean and small: domain types, schema parsing, projection, SVG rendering, and CLI orchestration are separated. The project has zero runtime dependencies and is still the right shape for a local domain-modeling tool.

Important working-tree note: at review time, `content/movements/universe.json` and `output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg` are already modified. The modified `universe.json` has Meia Lua de Frente transition IDs ordered correctly as `mlf_t1` through `mlf_t5`. Treat those as existing user/worktree changes, not as changes introduced by this handoff.

## 2. What Is Good

- Clean layering. `src/domain/types.ts`, `src/domain/schema.ts`, `src/render/project.ts`, `src/render/svgRenderer.ts`, and `src/cli.ts` each have a clear responsibility.
- The hand-rolled parser gives domain-readable validation errors with path context. This is better than an opaque schema dump for this project.
- Pose atoms are stored once and referenced by movements. This enables shared entry/exit poses such as `GINGA_RLB`.
- The pattern metadata separates the owner's abstract movement notation from anatomical pose coordinates.
- The CLI is deliberately boring: no framework, no server, no database, no ML runtime. Keep that until the deterministic core is stronger.

## 3. Highest Priority Bugs And Risks

### 3.1 Hardcoded "Au" strip aria-label

File: `src/render/svgRenderer.ts:107`

`renderMovementStripSvg` emits:

```text
aria-label="Au front view pose strip"
```

This is wrong for every non-Au movement. A Ginga or Queixada strip is labeled as Au for assistive tech and for any tests that inspect accessibility text.

Recommended fix: derive the label from `movement.name` or `movement.id` and escape it.

### 3.2 Spec staleness is the largest project risk

The spec pack still contains stale Phase 1 details and outdated file references. This matters because agents are explicitly instructed to use the specs as the implementation contract.

Known stale claims:

| Spec claim | Current implementation |
| --- | --- |
| Runtime source is `content/movements/au.json` | Runtime source is `content/movements/universe.json` |
| Au is 5 CPs: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT` | Au is 7 references: `GINGA_RLB`, `AU_CP2` to `AU_CP6`, `GINGA_RLB` |
| Direction is only `left_to_right` or `right_to_left` | `neutral` is also accepted |
| The beta is one Au strip only | Code/content now render six movement definitions |
| `system-design.md` content table references `au.json` | It should reference `universe.json` |
| `00-agent-brief.md` source of truth says runtime content is `content/movements/au.json` | Current file is `content/movements/universe.json` |
| `requirements.md`, `design.md`, `lld-module-contracts.md`, and `tasks.md` still mention Phase 1 CP IDs | The JSON uses `GINGA_RLB`, `AU_CP2` through `AU_CP6`, and shared support poses |

There is also a scope conflict:

- Root `AGENTS.md` says current beta scope is the narrow Au pipeline.
- `specs/README.md` says Phase 2 is active and multi-movement.
- The actual implementation is already multi-movement static rendering.

Recommended fix: make one explicit decision. Either refresh the `specs/capoeira-sequencia-mvp/` pack to match the current six-movement universe, or mark the old Phase 1/early Phase 2 documents deprecated and promote `system-design.md`, `phase-2-handoff.md`, and this handoff as the current contract.

Do this before feature work. Stale specs will cause future agents to generate code against a model that no longer exists.

### 3.3 Au-specific validation sits in generic paths

Files:

- `src/cli.ts:31-35`
- `src/domain/schema.ts:345-370`
- `src/domain/schema.ts:484-488`
- `src/domain/au.ts`

The generic path special-cases Au:

- CLI runs `assertAuCanonicalOrder` and `assertTransitions` only when `movement.id === 'au'`.
- `assertTransitions` is named generically but hardcodes `AU_CANONICAL_ORDER`.
- `parseMovementJson(input, id = "au")` defaults to Au and only applies semantic validation for Au.
- The generic helper `movementPoseOrder` lives in `src/domain/au.ts`.

This is the beginning of a god-object/if-chain problem. When Queixada, Meia Lua de Frente, and Ginga need custom invariants, the CLI should not grow movement-specific branches.

Recommended direction:

```text
src/domain/movementOrder.ts
  movementPoseOrder(movement)
  expectedTransitionPairs(movement)

src/domain/validators.ts
  validateMovement(movement, universe)
  registry:
    au -> validateAu
    ginga -> validateGinga
    meia_lua_de_frente -> validateMeiaLuaDeFrente
    queixada -> validateQueixada
    default -> validateGenericMovement
```

At minimum, add a generic transition-chain validator derived from `pose_interface`:

```text
entry -> through[0] -> through[1] -> ... -> exit
```

That generic check should run for every movement.

### 3.4 Non-Au transition chains are not enforced by tests or validation

The current working-tree `universe.json` has all six transition chains ordered correctly, including Meia Lua de Frente. The repo did not catch the previous MLF `mlf_t3`/`mlf_t4` hazard because only Au receives semantic transition validation.

Recommended fix: add validation and tests that verify transition count and ordered `from`/`to` pairs for every movement.

## 4. Medium Priority Findings

### 4.1 Tests are Au-centered

Current coverage:

- `tests/au-json.test.ts` validates Au and a synthetic cyclic movement.
- `tests/projection.test.ts` projects only Au.
- `tests/renderer.test.ts` checks only that the Au strip has seven panels.
- `tests/cli.test.ts` checks only Au panel and strip files.

Ginga, Cocorinha, Meia Lua de Frente, Queixada, and Esquiva Gelada have almost no direct behavioral coverage.

Recommended fix: create a `loadUniverse()` and `loadMovement(id)` helper, then table-test all six movements for:

- pose order from `pose_interface`
- transition chain correctness
- all 15 joints on every resolved pose
- strip panel count
- strip width formula
- expected files from CLI
- `manifest.json` and `index.html` existence

### 4.2 Renderer correctness is barely tested

The renderer is the product surface, but current tests only verify panel count.

Missing renderer coverage:

- strip aria-label includes the movement name/id
- individual pose SVG aria-label and `data-pose-id`
- ground contact rings and grounded hand/foot markers
- label text escaping
- XML escaping for pose labels and movement names
- strip width formula: `panelCount * width + (panelCount - 1) * gap`
- single-pose or short movement behavior

Recommended fix: add focused structural assertions first, then add golden SVG snapshots for at least Au and Meia Lua de Frente.

### 4.3 Projection tests do not match CLI projection scope

The CLI intentionally computes a global projection box from `universe.pose_atoms` so shared poses render consistently across movements.

`renderMovementStripSvg(movement, 'front')` without a box computes a movement-local projection box. Current renderer tests use this default path, so tests can pass while CLI output changes because of a global projection change.

Recommended fix: renderer tests should cover both paths:

1. local movement box for pure renderer behavior
2. global universe box for CLI-equivalent behavior

Golden tests should use the CLI-equivalent path.

### 4.4 `npm test` mutates generated artifacts

`package.json` defines:

```text
npm test = npm run build && node --test dist/tests && npm run render:readme
```

This means a normal test run writes generated README/output artifacts. Locally this can dirty the working tree. In CI, it does not verify that generated artifacts are committed unless a later `git diff --exit-code` step is added.

Recommended fix:

- Split pure tests from artifact generation.
- Add a CI artifact freshness check if committed SVG outputs are part of the contract.

Example:

```text
npm run test:pure
npm run render:readme
git diff --exit-code output-movements README.md
```

### 4.5 CLI help and output are Au-centric

`src/cli.ts:198-205` only documents `au`, even though six movements are available. The default output path also repeats the movement ID:

```text
output-movements/${movement}/${movement}/stick-figure
```

Recommended fix: list all valid movement IDs in help, or read them from the universe before printing help if that stays cheap. Consider simplifying the default output path.

### 4.6 `index.html` and manifest are under-tested

The CLI writes `manifest.json` and `index.html`, but tests do not assert either file exists or contains correct movement-specific data.

Recommended fix: extend CLI integration tests to verify:

- `manifest.json` exists and parses
- `manifest.movement_id` and `manifest.pose_atoms.length` are correct
- `index.html` exists
- strip and panel paths referenced by the manifest exist

### 4.7 HTML escaping is incomplete

SVG text is escaped in the renderer, but `renderIndexHtml` interpolates `movementId` and pose IDs into HTML text and attributes without escaping.

Current movement IDs are trusted static content, so this is low risk today. If movement JSON becomes user-authored or imported, it becomes a correctness and safety issue.

Recommended fix: add an HTML escape helper for `renderIndexHtml`, or constrain movement IDs more strictly.

## 5. Low Priority Findings

### 5.1 `Q_LOAD` has a top-level `notes` field that is silently dropped

File: `content/movements/universe.json:1709`

`Q_LOAD` contains:

```json
"notes": "Refined loading pose, 9:30 position."
```

`CanonicalPose` does not include top-level `notes`, and `parseCanonicalPose` ignores unknown fields. Either add `notes?: string` to `CanonicalPose` and parse it, or move/remove this note.

### 5.2 ID types are plain strings

File: `src/domain/types.ts:49-52`

`CanonicalPoseId`, `MovementId`, `RhythmId`, and `LineageId` are string aliases. TypeScript cannot prevent passing a rhythm ID where a movement ID is expected.

Recommended fix: add branded ID types when the schema stabilizes. This is not urgent, but it is cheap safety before the model grows.

### 5.3 `getAuPose` rebuilds a `Map` on every call

File: `src/domain/au.ts:13-19`

This is not a performance issue today. It is a small signal that lookup/caching strategy has not been designed yet.

Recommended fix: either remove `getAuPose` if unused, or pass around a resolved pose map where repeated lookup is needed.

### 5.4 `PoseRole` is unbounded

File: `src/domain/types.ts:64`

`PoseRole = string`. The content now uses many roles beyond the original Phase 1 list. This may be fine, but the project should choose deliberately:

- keep it free-form and document it as authoring metadata, or
- define a known role union and validate it.

### 5.5 `sequences` and `dialogues` are inert

`Sequence`, `Dialogue`, and `RodaState` exist in `types.ts`, and `universe.json` has top-level `sequences` and `dialogues` arrays. The parser currently hardcodes:

```text
sequences: []
dialogues: []
```

If those arrays become non-empty, data will be silently lost.

Recommended fix: either parse and validate them when Phase 3 needs composition, or remove them from current runtime expectations.

## 6. Content And Data Notes

### 6.1 Movement inventory

| Movement | Pose references | Transitions | Pattern | Current notes |
| --- | ---: | ---: | --- | --- |
| `au` | 7 | 6 | yes | Only movement with semantic validation |
| `ginga` | 5 | 4 | yes | Cyclic oscillation, entry equals exit |
| `cocorinha` | 3 | 2 | no | Entry/exit uses `AU_CP2`; review whether that is semantically intentional |
| `meia_lua_de_frente` | 6 | 5 | yes | Working tree transition IDs now match logical order |
| `queixada` | 7 | 6 | yes | Uses `Q_LOAD`; top-level notes currently dropped |
| `esquiva_gelada` | 3 | 2 | no | Support movement |

### 6.2 Meia Lua de Frente transition ordering

The supplied review correctly identified a maintenance hazard: the logical flow is:

```text
GINGA_RLB -> MLF_CP2 -> MLF_CP4 -> MLF_CP3 -> MLF_CP5 -> GINGA_RLB
```

At review time, the working tree has the corrected numbering:

```text
mlf_t1: GINGA_RLB -> MLF_CP2
mlf_t2: MLF_CP2 -> MLF_CP4
mlf_t3: MLF_CP4 -> MLF_CP3
mlf_t4: MLF_CP3 -> MLF_CP5
mlf_t5: MLF_CP5 -> GINGA_RLB
```

This still needs generic transition-chain validation and tests so it stays fixed.

### 6.3 Projection ignores z

The pose data is already `Vec3`, but front projection uses x/y and discards z. That is acceptable for static front strips. It is not enough for animation quality, side views, camera rotation, or depth-aware foot/leg interpretation.

## 7. Phase 3A - Hygiene Before Features

Do this before animation or browser work:

1. Fix the strip aria-label bug.
2. Move generic `movementPoseOrder` out of `src/domain/au.ts`.
3. Add a generic transition-chain validator for every movement.
4. Replace CLI Au-specific validation branching with a validator registry or generic validation facade.
5. Decide the spec-pack truth: update stale specs or deprecate them explicitly.
6. Update `system-design.md` to reference `universe.json` and current Phase 2 reality.
7. Update CLI help text for all current movements.
8. Resolve `Q_LOAD.notes` by adding it to the type/parser or removing it from JSON.
9. Add tests for all six movements.
10. Split pure tests from artifact generation, or add a generated-artifact freshness check to CI.

## 8. Phase 3B - Deterministic Animation Pipeline

Ship the deterministic baseline before any ML work. The goal is to see all movements animate, even mechanically, and to create a reference every later quality layer can compare against.

Recommended scope:

```text
canonical poses
  -> beat-indexed keyframes
  -> deterministic interpolation
  -> sampled baked MotionClip
  -> static/runtime renderer reads MotionClip
```

### 8.1 Data model additions

Add explicit temporal/motion types after hygiene:

```typescript
type Quat = { x: number; y: number; z: number; w: number };

type MotionFrame = {
  frame: number;
  beat: number;
  joints: Record<JointName, Vec3>;
};

type MotionClip = {
  id: string;
  movement_id: MovementId;
  fps: 24 | 30;
  duration_beats: number;
  frames: MotionFrame[];
};
```

Also decide where these live:

- hand-authored canonical poses stay in `content/movements/universe.json`
- generated/baked clips should likely live under a separate `content/motion-clips/` path

### 8.2 Timing

Time animation against beats, not seconds. `transition.rhythm_count` is currently ordinal-ish metadata, not a duration model. Phase 3 should introduce enough rhythm data to answer:

- how many beats from pose A to pose B?
- which poses are held?
- what FPS should be sampled?
- how does BPM map beats to playback time?

Add BPM or beat duration to `Rhythm`, and add explicit duration/hold/easing metadata to transitions if needed.

### 8.3 Interpolation

The supplied pipeline recommendation is sound:

- lift or preserve CPs in 3D
- compute per-bone rotations between consecutive CPs
- use quaternion SLERP for rotations
- use cubic Hermite or Catmull-Rom for root/pelvis translation
- sample at 24 to 30 FPS
- bake the result as JSON clips

Important caveat: current data has joint positions but not per-bone rotations or a rest pose. Before true SLERP, define a canonical rest pose and a bone-length policy. Otherwise interpolation can stretch limbs or produce plausible-looking but anatomically inconsistent frames.

Recommended first movement order:

1. `meia_lua_de_frente` - cleanest linear flow
2. `ginga` - cyclic, tests beat-looping
3. `queixada` - opposite-side flow with load pose
4. `au` - hardest because inversion needs more believable 3D handling
5. support movements after the main flow works

### 8.4 Renderer

Do not replace the static renderer. Add an animation path beside it.

Options:

- SVG with SMIL or CSS keyframes for first proof
- Canvas if SVG becomes awkward
- later WebGL/Three.js only if the product actually needs interactive 3D

The renderer should consume baked frames, not run expensive pose solving at display time.

### 8.5 Acceptance criteria

Phase 3B is done when:

- every current movement has a deterministic baked clip
- clip timing is beat-indexed
- generated clips can be rendered from CLI
- static strips still work
- golden tests catch renderer regressions
- no ML dependency exists in runtime

## 9. Phase 3C - CondMDI/SMPL Offline Quality Layer

Only start this after the SLERP baseline works.

The correct architecture is offline generation:

```text
15-joint canonical poses
  -> SMPL retargeting
  -> CondMDI/MDM in-betweening with fixed keyframes
  -> SMPL sequence
  -> retarget back to 15-joint frames
  -> baked beat-indexed MotionClip JSON
  -> TypeScript runtime renders JSON only
```

### 9.1 Retarget to SMPL

Use Python and the `smplx` ecosystem. Each canonical pose becomes a single-frame SMPL pose vector:

- solve for SMPL joint rotations that match target 15-joint keypoints
- use inverse kinematics
- inspect existing tools such as SMPL keypoint retargeting examples or `aitviewer`

### 9.2 Run CondMDI or MDM editing

For one movement at first:

- construct a sequence length, for example 60 frames
- place canonical poses at beat-aligned keyframe frames
- mark those frames fixed
- optionally condition with a text prompt
- sample a full sequence

Start with `meia_lua_de_frente`, not Au. It is cleaner and gives the ML method a fairer first evaluation.

### 9.3 Retarget back and bake

Sample SMPL joint positions per frame and map back to the project skeleton. Store only baked frames in the repo:

```text
frame, beat, joint, x, y, z
```

The TypeScript runtime must never import or execute CondMDI.

### 9.4 Human verification gate

Every ML-generated clip must be reviewed side by side with the deterministic baseline.

Keep:

- accepted clips
- rejected clips
- notes explaining why a rejected clip is stylistically wrong

Those rejects become useful data if capoeira-specific fine-tuning ever becomes real.

### 9.5 Architectural guardrail

Do not let the ML pipeline become the project. It is a quality layer on top of a deterministic motion core. If CondMDI never ships, motion-core should still render, test, and explain the movements.

## 10. Testing Plan

Add tests in this order:

1. Generic transition-chain validation across all movements.
2. Renderer aria-label regression test for non-Au movement.
3. CLI integration table for all six movement IDs.
4. Manifest and index existence/contents tests.
5. Projection edge cases: empty input, single pose, flat/extreme coordinates, non-Au movement.
6. Renderer structural tests for labels, grounded markers, escaping, and strip width.
7. Golden SVG snapshots for at least Au and Meia Lua de Frente.
8. MotionClip schema tests when animation lands.
9. Golden frame tests for deterministic animation.
10. Artifact freshness check in CI if output SVGs remain committed.

## 11. CI Plan

Current CI runs only:

```text
npm ci
npm test
```

Recommended CI after cleanup:

```text
npm ci
npm run build
npm run typecheck
npm run test:pure
npm run render:readme
git diff --exit-code README.md output-movements
```

`npm run build` already uses `tsc -p tsconfig.json`, but a named `typecheck` script makes intent visible in CI and PR templates.

## 12. Handoff Checklist For Next Agent

Before making code changes, read:

1. `AGENTS.md`
2. `specs/README.md`
3. `specs/phase-2-handoff.md`
4. `specs/system-design.md`
5. this document
6. `src/domain/types.ts`
7. `src/domain/schema.ts`
8. `src/domain/au.ts`
9. `src/render/project.ts`
10. `src/render/svgRenderer.ts`
11. `src/cli.ts`
12. `content/movements/universe.json`
13. `tests/*.ts`

Then do the Phase 3A hygiene list before starting animation work.

## 13. Summary

The code quality is not the problem. The core is small, readable, and thoughtfully layered. The main risk is contract drift: specs, validation, tests, and current content no longer tell the same story.

Fix the contract first. Then remove Au-coupling from generic paths. Then build deterministic beat-indexed animation. Treat CondMDI as an offline quality experiment, not as the foundation.
