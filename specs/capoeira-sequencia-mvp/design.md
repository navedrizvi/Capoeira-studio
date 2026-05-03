# Design Document - Capoeira Sequencia Beta MVP: Au Pose Strip (v5)

> Agent note: this is part of an agent-neutral spec pack. Read `00-agent-brief.md` and `requirements.md` first; use this file for architecture and repo-shape decisions.

## 0. Overview

The beta MVP is a local TypeScript/SVG renderer for one movement: `au`. It takes one hand-authored JSON capoeira universe, validates shared pose atoms plus the movement function that references them, resolves `au` into a render view, projects each pose atom into a front-facing view, and renders one five-panel stick-figure strip in the browser. The camera is treated as if it is looking at the stick figure's face.

The design intentionally removes the v4 broad scope: no parser, no relationship graph, no Movement Studio, no MediaPipe, no WebM export, no Rust/WASM, and no database. This beta starts the product at the smallest useful motion artifact.

## 1. Architecture

```text
content/movements/au.json
        |
        v
local Hono server or equivalent static TypeScript server
        |
        v
browser page
        |
        v
TypeScript loader + schema validation
        |
        v
projection helpers
        |
        v
SVG stick-figure renderer
        |
        v
front-view strip
```

### Runtime Boundaries

| Boundary | Responsibility |
| --- | --- |
| Content JSON | Filesystem source of truth for pose atoms, movement functions, rhythm contracts, and lineage dialects |
| Domain core | TypeScript types, validation, pose interfaces, movement resolution, projection helpers |
| Server | Serve static page and JSON from disk only |
| Renderer | Convert canonical poses into SVG panels |
| Browser page | Load movement, show the front-view strip, display errors |

## 2. Repository Layout

The beta implementation should stay small. The exact package layout can follow the existing repo if already scaffolded, but the target shape is:

```text
content/
  movements/
    au.json

src/
  domain/
    types.ts
    schema.ts
    au.ts
  render/
    project.ts
    svgRenderer.ts
  server.ts
  client.ts

public/
  index.html
  styles.css

tests/
  au-json.test.ts
  projection.test.ts
  renderer.test.ts
```

If the repo already has `packages/shared` and `packages/web`, map `src/domain` into shared and `src/render` into the web app. Do not add a monorepo solely for beta if the simple layout is faster.

## 3. Domain Data Shape

### Domain Rule

Pose is the universal connector. Store each canonical body configuration once as a top-level pose atom. Movements must reference those atoms by pose interface instead of embedding their own pose keyframes. A renderer may work with a resolved movement view, but persistent movement data must stay referential.

### Capoeira Universe

`CapoeiraUniverse` is the beta aggregate root:

```typescript
type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  pose_atoms: PoseAtom[];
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
  id: 'au';
  name: 'Au';
  kind: 'reversible_pose_function';
  parameters: MovementParameters;
  pose_interface: {
    entry: CanonicalPoseId;
    through: CanonicalPoseId[];
    exit: CanonicalPoseId;
  };
  inverse: {
    id: 'au_inverse';
    pose_interface: PoseInterface;
  };
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  transitions: Transition[];
};
```

The `au` movement must reference exactly five pose atoms:

```text
CP1 -> CP2 -> CP3 -> CP4 -> CP1_STEP_EXIT
```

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

### Future Composition Layers

- A `Sequence` composes movement refs when the previous movement's exit pose matches the next movement's entry pose under the active rhythm contract.
- A `Dialogue` pairs two sequences through a shared `RodaState`.
- A `Rhythm` is the type contract that tells the domain which movement compositions are well-formed.
- A `Lineage` is a dialect over the same grammar, specializing timing and emphasis without replacing pose atoms.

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

This is enough for readable stick figures and close to the user's OCR note. More joints can be added later only after the five-panel Au strip works.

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

The beta does not need camera calibration, perspective projection, or per-frame normalization. Use a stable bounding box across all five poses so the figure does not jump in scale between panels.

## 6. Rendering

Rendering is SVG-first:

- One `svg` per canonical pose panel.
- One `g` for bones.
- One `g` for joint markers.
- One text label per panel.
- One movement strip is a row of five SVGs.

Recommended defaults:

- White or warm off-white page background.
- Dark neutral stroke for bones.
- Slightly larger markers for grounded hands/feet if available from `body.ground_contacts`.
- Keep the style plain; the goal is readability, not illustration.

## 7. Local Serving

Use Hono or an equivalent tiny TypeScript server:

- `GET /` serves the page.
- `GET /movements/au.json` serves the movement JSON from `content/movements/au.json`.
- Static assets come from `public/` or the build output.

The server must not mutate content. Editing Au happens by changing JSON on disk.

## 8. Error Handling

Errors show in the page:

- JSON fetch failed
- schema validation failed
- missing canonical pose
- wrong canonical pose order
- missing joint
- projection/render failure

No console-only failures for beta-critical load/render errors.

## 9. Beta Success Criteria

The beta is successful when a fresh local run shows one row:

1. `Au - Front View`

Each row has exactly five SVG panels:

1. CP1 start/exit
2. CP2 tilted hand entry
3. CP3 inverted handstand
4. CP4 tilted exit
5. CP1 step exit

The row is generated from `content/movements/au.json`.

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
