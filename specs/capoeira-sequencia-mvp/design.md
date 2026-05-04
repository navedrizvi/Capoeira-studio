# Design Document - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md` and `requirements.md` first; use this file for architecture and repo-shape decisions.

## 0. Overview

The beta MVP is a local TypeScript/SVG renderer for a hand-authored capoeira movement universe. It validates shared pose atoms plus movement functions that reference them, resolves a requested movement into a render view, projects each pose atom into a front-facing view, and writes static SVG plus HTML preview files to disk. The camera is treated as if it is looking at the stick figure's face.

The design intentionally removes the v4 broad scope: no parser, no relationship graph, no Movement Studio, no MediaPipe, no WebM export, no Rust/WASM, and no database. This beta starts the product at the smallest useful motion artifact.

## 1. Architecture

```text
content/movements/universe.json
        |
        v
CLI entrypoint (src/cli.ts)
        |
        v
schema validation (src/domain/schema.ts)
        |
        v
3D -> 2D projection (src/render/project.ts)
        |
        v
SVG string generation (src/render/svgRenderer.ts)
        |
        v
static output directory
  - front-view SVG panels
  - front-view strip SVG
  - manifest.json
  - self-contained index.html viewer
```

### Runtime Boundaries

| Boundary | Responsibility |
| --- | --- |
| Content JSON | Filesystem source of truth for pose atoms, movement functions, rhythm contracts, and lineage dialects |
| CLI | Parse arguments, read JSON, orchestrate validation, projection, rendering, and filesystem output |
| Domain core | TypeScript types, validation, pose interfaces, and movement resolution |
| Projection | Convert 3D canonical pose joints into normalized front-view 2D coordinates |
| Renderer | Convert projected canonical poses into SVG panels and strips |
| Static viewer | Generated `index.html` that references the emitted SVG files and can be opened directly |

## 2. Repository Layout

The beta implementation should stay small. The exact package layout can follow the existing repo if already scaffolded, but the target shape is:

```text
content/
  movements/
    au.json

src/
  cli.ts
  domain/
    types.ts
    schema.ts
    au.ts
  render/
    project.ts
    svgRenderer.ts

tests/
  au-json.test.ts
  cli.test.ts
  projection.test.ts
  renderer.test.ts
```

Do not add a monorepo, Hono server, browser-side loader, or `public/` source directory for the completed beta. A browser-deployable source app is a Phase 3 target after the CLI domain model has been proven with multiple movements.

## 3. Domain Data Shape

### Domain Rule

Pose is the universal connector. Store each canonical body configuration once as a top-level pose atom. Movements must reference those atoms by pose interface instead of embedding their own pose keyframes. A renderer may work with a resolved movement view, but persistent movement data must stay referential.

### Capoeira Universe

`CapoeiraUniverse` is the beta aggregate root:

```typescript
type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  pose_atoms: CanonicalPose[];
  movements: Movement[];
  sequences: Sequence[];
  dialogues: Dialogue[];
  rhythms: Rhythm[];
  lineages: Lineage[];
};
```

### Movement

`Movement` is a reversible parameterized function over pose atoms:

```typescript
type Movement = {
  id: string;
  name: string;
  kind: 'reversible_pose_function' | 'cyclic_oscillation';
  parameters: MovementParameters;
  pose_interface: {
    entry: CanonicalPoseId;
    through: CanonicalPoseId[];
    exit: CanonicalPoseId;
  };
  inverse?: {
    id: string;
    pose_interface: PoseInterface;
  };
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  transitions: Transition[];
};
```

The Phase 1 `au` movement references exactly five pose atoms:

```text
CP1 -> CP2 -> CP3 -> CP4 -> CP1_STEP_EXIT
```

The Phase 2 Au refresh is additive, not a replacement. It must add one right-leg-back ginga entry CP before the existing five core Au CPs and one right-leg-back ginga exit CP after them, so Au becomes a seven-CP strip while preserving the original core:

```text
GINGA_RIGHT_BACK_ENTRY -> CP1 -> CP2 -> CP3 -> CP4 -> CP1_STEP_EXIT -> GINGA_RIGHT_BACK_EXIT
```

The exact new pose IDs can be finalized during authoring, but the shape is fixed: new ginga start, existing five core CPs, new ginga end.

Ginga is different from Au. It should be modeled as `kind: 'cyclic_oscillation'`, with `pose_interface.exit` equal to `pose_interface.entry` and `through` carrying the oscillation states, including right-leg-back, Cocorinha, and left-leg-back.

### Pose Atom

Each pose atom contains:

- `id`: stable canonical ID.
- `label`: user-facing label.
- `role`: `start_exit`, `entry_tilt`, `inversion`, `exit_tilt`, or `step_exit`.
- `joints`: 15 named 3D points.
- `body`: ground/air contact metadata.
- `angles`: orientation and rotation metadata.
- `phase`: entrada/exit/momentum/rhythm notes.

### Transition

Transitions are beta metadata. They are not rendered as animation yet.

```typescript
type Transition = {
  id: string;
  from: CanonicalPoseId;
  to: CanonicalPoseId;
  description?: string;
  momentum?: 'creating' | 'maintaining' | 'recovering';
  rhythm_count?: number | null;
};
```

### Movement Composition Layers

- **Movement composition** is the higher-level activity/featureset: pattern language, user sketches/photos as authoring references, CP selection, movement selection, and sequence assembly.
- A `Sequence` is the concrete low-level domain object that composes movement refs when the previous movement's exit pose matches the next movement's entry pose under the active rhythm contract.
- A `Dialogue` pairs two sequences through a shared `RodaState`.
- A `Rhythm` is the type contract that tells the domain which movement compositions are well-formed.
- A `Lineage` is a dialect over the same grammar, specializing timing and emphasis without replacing pose atoms.
- A `PatternLanguage` layer may sit upstream of canonical poses. It records the owner's abstract stick-figure algorithm: front/back hands and legs across the two ginga positions, arrows between pattern steps, named submovement references, and whether a movement exits in the same or opposite ginga-side state.

### Phase 2 Pattern-Language Layer

See `pattern-language.md` for the owner-authored notation. The design intent is:

```text
pattern steps over front/back limb relations
  -> optional pattern-language SVG render
  -> CP boundary decisions
  -> canonical pose atoms
  -> anatomical SVG strip
```

This is a modeling layer, not a parser. If implemented, keep the first version as explicit structured metadata and a small static SVG renderer. It should help translate the owner's abstract algorithm into CPs without replacing hand-authored pose JSON.

Confirmed Phase 2 submovement references:

- Ginga CP2/middle step references `Cocorinha`, so Ginga composes as `right leg back -> Cocorinha -> left leg back`.
- Queixada inserts `Step Fienta` between CP1 and the proper `Esquiva de Lado` low evasion.
- `Step Fienta` remains a placeholder CP until the owner composes the concrete variant.
- Current Phase 2 targets also include the Au family variants `au_de_uma_mao` (`Au de uma mão`, one-hand cartwheel) and `au_sem_mao` (`Au sem mão`, no-hand/aerial cartwheel), plus `Martelo`, `Armada`, `Chapa`, and `Meia Lua de Compasso`.

## 4. Skeleton

The beta uses 15 joints:

```typescript
const JOINT_NAMES = [
  'head',
  'neck',
  'left_shoulder',
  'right_shoulder',
  'left_elbow',
  'right_elbow',
  'left_wrist',
  'right_wrist',
  'pelvis',
  'left_hip',
  'right_hip',
  'left_knee',
  'right_knee',
  'left_ankle',
  'right_ankle',
] as const;
```

Bone connections:

```text
head-neck
neck-left_shoulder
neck-right_shoulder
left_shoulder-left_elbow-left_wrist
right_shoulder-right_elbow-right_wrist
neck-pelvis
pelvis-left_hip-left_knee-left_ankle
pelvis-right_hip-right_knee-right_ankle
```

This is enough for readable stick figures and close to the user's OCR note. More joints can be added later only after the current Au strip and Phase 2 movement composition work.

## 5. Projection

Store joints as 3D `{ x, y, z }` in normalized movement space:

- `x`: left/right
- `y`: up/down
- `z`: depth, reserved for later camera work

Projection returns 2D `{ x, y }` points normalized to `[0, 1]` before SVG scaling.

Front view:

```text
project x -> screen x
project y -> screen y
```

The beta does not need camera calibration, perspective projection, or per-frame normalization. Use a stable bounding box across all resolved poses so the figure does not jump in scale between panels.

## 6. Rendering

Rendering is SVG-first:

- One `svg` per canonical pose panel.
- One `g` for bones.
- One `g` for joint markers.
- One text label per panel.
- One movement strip is a row of resolved CP panels: five for Phase 1 Au, seven for the Phase 2 Au refresh, and movement-specific counts after that.

Recommended defaults:

- White or warm off-white page background.
- Dark neutral stroke for bones.
- Slightly larger markers for grounded hands/feet if available from `body.ground_contacts`.
- Keep the style plain; the goal is readability, not illustration.

## 7. CLI Output And Static Viewing

The current beta does not run a local server. The CLI reads `content/movements/universe.json` from disk and writes a static output directory.

Default command:

```bash
npm run cli -- au
```

Default output:

```text
output-movements/au/au/stick-figure/
  front/
    au-cp1-ginga-rlb.svg
    au-cp2-au-cp2.svg
    au-cp3-au-cp3.svg
    au-cp4-au-cp4.svg
    au-cp5-au-cp5.svg
    au-cp6-au-cp6.svg
    au-cp7-ginga-rlb.svg
  au-front-strip.svg
  manifest.json
  index.html
```

The user opens the generated `index.html` directly. Editing Au still happens by changing JSON on disk.

README-visible output artifacts are intentionally refreshed with a dedicated render command, separate from normal integration tests. Normal tests write to temp directories; committed README preview SVGs update only when the agent runs the README render target after movement CPs, output paths, or SVG rendering change.

### Phase 3 Browser Target

A Hono or equivalent source server/browser loader remains a later target, not part of the current implementation. Phase 3 may serve a page, fetch universe JSON, validate in the browser, show in-page errors, and offer movement selection once at least three movements render correctly through the CLI.

## 8. Error Handling

Current beta errors are reported by the CLI:

- JSON read or parse failed
- schema validation failed
- missing canonical pose
- wrong canonical pose order
- missing joint
- projection/render failure

The top-level `.catch()` in `src/cli.ts` writes `Error: <message>` to stderr and exits with code 1. Browser-visible error display belongs to the Phase 3 browser target.

## 9. Beta Success Criteria

The beta is successful when a fresh local run shows one row:

1. `Au - Front View`

For the Phase 1 beta, each row has exactly five SVG panels:

1. CP1 start/exit
2. CP2 tilted hand entry
3. CP3 inverted handstand
4. CP4 tilted exit
5. CP1 step exit

The row is generated from `content/movements/universe.json`.

For the Phase 2 Au refresh, success changes to a seven-panel Au row: right-leg-back ginga entry, the original five core Au CPs, and right-leg-back ginga exit. The integration tests, output artifacts, and root README render must update with that content change.

## 10. Deferred Design

These are explicitly later:

- parser
- sequence editor
- save/load
- export
- audio/rhythm
- capture/video tooling
- pose editor
- ML assistance
- relationship graph
- Rust/WASM
- continuous animation
- additional movements
