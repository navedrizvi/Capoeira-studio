# Phase 3 Handoff - Principal Engineer Review

Status as updated: Phase 2 implementation is present in code and content. The top-level scope docs now describe the multi-movement universe, while some older lower-level MVP notes still preserve Phase 1 examples as historical context.

Read this after `specs/phase-2-handoff.md` and before starting any Phase 3 work.

## 1. Current State

The runtime pipeline in the repo is:

```text
content/movements/universe.json
  -> TypeScript structural validation
  -> generic transition-chain validation
  -> ResolvedMovement
  -> global 3D-to-2D projection
  -> static SVG panels and strips
  -> manifest.json and index.html
```

The content file currently defines 23 pose atoms and 9 movements:

1. `au`
2. `au_de_uma_mao`
3. `au_sem_mao`
4. `ginga`
5. `cocorinha`
6. `meia_lua_de_frente`
7. `queixada`
8. `esquiva_de_lado`
9. `step_fienta`

The architecture is clean and small: domain types, schema parsing, projection, SVG rendering, and CLI orchestration are separated. The project has zero runtime dependencies and is still the right shape for a local domain-modeling tool.

Historical review note: an earlier review saw local edits to `content/movements/universe.json` and `output-movements/meia_lua_de_frente/test-runs/cli-strip/meia_lua_de_frente-front-strip.svg`. Those edits are now part of the current baseline; do not treat this note as an instruction to preserve unrelated working-tree changes.

## 2. What Is Good

- Clean layering. `src/domain/types.ts`, `src/domain/schema.ts`, `src/render/project.ts`, `src/render/svgRenderer.ts`, and `src/cli.ts` each have a clear responsibility.
- The hand-rolled parser gives domain-readable validation errors with path context. This is better than an opaque schema dump for this project.
- Pose atoms are stored once and referenced by movements. This enables shared entry/exit poses such as `GINGA_RLB`.
- The pattern metadata separates the owner's abstract movement notation from anatomical pose coordinates.
- The CLI is deliberately boring: no framework, no server, no database, no ML runtime. Keep that until the deterministic core is stronger.

## 3. Highest Priority Bugs And Risks

### 3.1 Resolved: hardcoded "Au" strip aria-label

File: `src/render/svgRenderer.ts:107`

Earlier review found that `renderMovementStripSvg` emitted:

```text
aria-label="Au front view pose strip"
```

This was wrong for every non-Au movement. A Ginga or Queixada strip was labeled as Au for assistive tech and for any tests that inspect accessibility text.

Current state: the label is derived from `movement.name` and escaped. Keep renderer tests covering movement-specific strip labels.

### 3.2 Spec staleness is the largest project risk

The top-level specs now point at the current multi-movement universe, but parts of the older MVP pack still contain Phase 1 examples. This matters because agents are explicitly instructed to use the specs as the implementation contract.

Known stale claims:

| Spec claim | Current implementation |
| --- | --- |
| Runtime source is `content/movements/au.json` | Runtime source is `content/movements/universe.json` |
| Au is 5 CPs: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT` | Au is 7 references: `GINGA_RLB`, `AU_CP2` to `AU_CP6`, `GINGA_RLB` |
| Direction is only `left_to_right` or `right_to_left` | `neutral` is also accepted |
| The beta is one Au strip only | Code/content now render nine movement definitions |
| `mvp-resource-capture-plan.md` and parts of the lower MVP pack still preserve Phase 1 Au examples | Current runtime source is the multi-movement `universe.json` |
| Some lower-level sections still mention Phase 1 CP IDs | Current Au JSON uses `GINGA_RLB`, `AU_CP2` through `AU_CP6`, and shared support poses |

The top-level scope decision has been made: `AGENTS.md`, `specs/README.md`, `specs/system-design.md`, and `specs/capoeira-sequencia-mvp/00-agent-brief.md` are the current Phase 2 entry points and describe the multi-movement CLI universe.

Recommended follow-up: either refresh the remaining lower MVP sections to match the current universe, or label their Phase 1 examples explicitly as historical scaffolding.

Do this before feature work. Stale specs will cause future agents to generate code against a model that no longer exists.

### 3.3 Resolved with cleanup: Au-specific validation no longer drives the generic runtime path

Files:

- `src/domain/schema.ts:345-370`
- `src/domain/schema.ts:484-488`
- `src/domain/au.ts`

The earlier risk was that generic movement parsing and CLI rendering could become an Au-specific branch garden. That has been addressed for the runtime path:

- CLI loads `universe.json` through `parseCapoeiraUniverseJson`, then resolves the requested movement by id.
- `assertUniverseReferences` runs generic transition-chain validation for every movement while parsing the universe.
- Tests now prove that a non-Au transition-chain mismatch is rejected.

What remains is cleanup, not a Phase 3 blocker:

- `movementPoseOrder` is generic but still lives in `src/domain/au.ts`.
- `assertTransitions` is a legacy Au-named export that now delegates to the generic chain validator.
- `parseMovementJson(input, id = "au")` is still an Au-biased helper used by `loadAu()` and Au-specific tests.
- `getAuPose` is unused and can probably be removed.

Current state: a generic transition-chain validator is derived from `pose_interface`:

```text
entry -> through[0] -> through[1] -> ... -> exit
```

That generic check runs for every movement. If Phase 3 introduces movement-specific semantic invariants, add them behind a validator registry or facade; do not put movement-specific branches back into CLI orchestration.

### 3.4 Resolved: non-Au transition chains are enforced by tests and validation

The current `universe.json` has all current movement transition chains ordered correctly, including Meia Lua de Frente. Generic transition-chain validation and table tests now verify transition count and ordered `from`/`to` pairs for every movement.

## 4. Medium Priority Findings

### 4.1 Partially resolved: movement coverage is broad, but still uneven

Current coverage:

- `tests/au-json.test.ts` table-tests pose order and transition-chain correctness for every current movement, and includes the non-Au rejection case.
- `tests/projection.test.ts` projects every pose atom in the universe through the global projection box.
- `tests/renderer.test.ts` checks panel count, strip width, and movement-specific strip aria labels for every current movement.
- `tests/cli.test.ts` checks strip output, `manifest.json`, and `index.html` existence for every current movement.

Remaining gaps:

- `tests/au-json.test.ts` still has an Au-centered filename even though it now covers the universe.
- Panel-mode CLI coverage is still Au-only.
- There are no golden SVG/frame snapshots.
- Movement-specific semantic tests beyond the Au family are still thin.

### 4.2 Renderer correctness still needs deeper structural tests

The renderer is the product surface. Current tests cover every movement for strip panel count, width, and movement-specific aria labels. Missing renderer coverage:

- individual pose SVG aria-label and `data-pose-id`
- ground contact rings and grounded hand/foot markers
- label text escaping
- XML escaping for pose labels and movement names
- single-pose or short movement behavior

Recommended fix: add focused structural assertions first, then add golden SVG snapshots for at least Au and Meia Lua de Frente.

### 4.3 Mostly resolved: projection tests now cover CLI projection scope

The CLI intentionally computes a global projection box from `universe.pose_atoms` so shared poses render consistently across movements.

Current projection and renderer tests use the global universe projection box, so the main CLI-equivalent path is covered.

Remaining useful coverage:

- local movement box for pure renderer behavior
- projection edge cases: empty input, single pose, flat/extreme coordinates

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

`src/cli.ts:198-205` only documents `au`, even though the current universe has multiple movements available. The default output path also repeats the movement ID:

```text
output-movements/${movement}/${movement}/stick-figure
```

Recommended fix: list all valid movement IDs in help, or read them from the universe before printing help if that stays cheap. Consider simplifying the default output path.

### 4.6 Partially resolved: `index.html` and manifest coverage exists but is shallow

The CLI strip integration test now asserts `manifest.json` and `index.html` exist for every current movement, and verifies movement id/name, output mode, pose count, and strip path in the manifest.

Remaining gaps:

- strip and panel paths referenced by the manifest exist
- `index.html` content is not inspected for movement-specific escaping or referenced files
- panel-mode manifest coverage is still Au-only

### 4.7 HTML escaping is incomplete

SVG text is escaped in the renderer, but `renderIndexHtml` interpolates `movementId` and pose IDs into HTML text and attributes without escaping.

Current movement IDs are trusted static content, so this is low risk today. If movement JSON becomes user-authored or imported, it becomes a correctness and safety issue.

Recommended fix: add an HTML escape helper for `renderIndexHtml`, or constrain movement IDs more strictly.

## 5. Low Priority Findings

### 5.1 `Q_LOAD` has a top-level `notes` field that is silently dropped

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
| `au` | 7 | 6 | yes | Carries Au-specific canonical-order helper/test |
| `au_de_uma_mao` | 7 | 6 | yes | One-hand Au variant |
| `au_sem_mao` | 7 | 6 | yes | No-hand/aerial Au variant |
| `ginga` | 5 | 4 | yes | Cyclic oscillation, entry equals exit |
| `cocorinha` | 3 | 2 | no | Entry/exit uses `AU_CP2`; review whether that is semantically intentional |
| `meia_lua_de_frente` | 6 | 5 | yes | Working tree transition IDs now match logical order |
| `queixada` | 8 | 7 | yes | Inserts Step Fienta before Esquiva de Lado; uses `Q_LOAD`; top-level notes currently dropped |
| `esquiva_de_lado` | 3 | 2 | no | Support movement |
| `step_fienta` | 3 | 2 | yes | Placeholder support movement |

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

Generic transition-chain validation and table tests now lock this order. Keep this note as historical context for why the MLF order matters.

### 6.3 Projection ignores z

The pose data is already `Vec3`, but front projection uses x/y and discards z. That is acceptable for static front strips. It is not enough for animation quality, side views, camera rotation, or depth-aware foot/leg interpretation.

### 6.4 Phase 3 core requirement: glossary transition map

The next core domain goal is to map transitions between different movements and sequences from the movement glossary. The current `Transition` model only describes adjacent pose flow inside one movement. Phase 3 needs a separate inter-movement transition layer that can answer:

- which glossary movement can follow another movement
- which sequence can follow another sequence
- whether the connection is same-side, opposite-side, cyclic, reversible, awkward, or forbidden
- what entry/exit stance, rhythm, momentum, and support movement constraints make the connection valid
- which transition notes are pedagogical hints versus hard domain rules

This must be treated as a production domain concern, not UI garnish. As the glossary scales, the product will need a real movement/sequence graph so composition, animation, validation, browsing, and later authoring tools all agree on the same transition rules.

Recommended data direction:

```text
Movement.pose_interface/transitions
  -> intra-movement pose flow

MovementTransitionMap
  -> inter-movement compatibility from glossary movement A to glossary movement B
  -> optional sequence-to-sequence compatibility
  -> constraints: stance parity, rhythm, momentum, directionality, lineage/style, support movements
```

## 7. Phase 3A - Hygiene Before Features

Do this before animation or browser work:

1. Decide the spec-pack truth: update stale lower-level MVP sections or label their Phase 1 examples explicitly as historical scaffolding.
2. Move generic helpers out of `src/domain/au.ts`, or rename that module so `movementPoseOrder` is not hiding in an Au file.
3. Remove or rename legacy Au-biased helpers such as `assertTransitions` and `parseMovementJson(input, id = "au")` if they are no longer needed.
4. Update CLI help text for all current movements.
5. Resolve `Q_LOAD.notes` by adding it to the type/parser or moving/removing it from JSON.
6. Split pure tests from artifact generation, or add a generated-artifact freshness check to CI.
7. Expand remaining renderer/CLI structural tests and add golden snapshots.
8. Parse and validate `sequences`/`dialogues`, or reject non-empty arrays until Phase 3 composition lands.
9. Start the glossary transition map as a first-class domain artifact before broader composition or browser work.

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

1. Add schema tests for the glossary transition map.
2. Add `sequences`/`dialogues` parser behavior tests: parse valid content or reject non-empty arrays explicitly.
3. Add CLI panel-mode integration for every current movement ID.
4. Add manifest referenced-path tests for strip and panel outputs.
5. Add index HTML escaping/content tests.
6. Add projection edge cases: empty input, single pose, flat/extreme coordinates, non-Au movement.
7. Add renderer structural tests for labels, grounded markers, escaping, and short movement behavior.
8. Add golden SVG snapshots for at least Au and Meia Lua de Frente.
9. Add MotionClip schema tests when animation lands.
10. Add golden frame tests for deterministic animation.
11. Add artifact freshness check in CI if output SVGs remain committed.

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

The code quality is not the problem. The core is small, readable, and thoughtfully layered. The main risk is contract drift: specs, validation, tests, and current content need to keep telling the same story as the glossary expands.

Fix the contract first. Then make the glossary transition map a real domain artifact. Then build deterministic beat-indexed animation. Treat CondMDI as an offline quality experiment, not as the foundation.
