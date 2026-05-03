# Low-Level Design - Module Contracts: Au Pose Strip Beta (v5)

> Audience: any implementation agent building the beta.
> Authority: subordinate to `requirements.md` and `design.md`.
> Scope: TypeScript, hand-authored Au JSON, SVG renderer, local static server. No Rust/WASM.
> Start: read `00-agent-brief.md` before applying these contracts.

## LLD-1: Domain Constants

### File

`src/domain/types.ts`

### Exports

```typescript
export const JOINT_NAMES = [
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

export type JointName = (typeof JOINT_NAMES)[number];

export const BONE_CONNECTIONS = [
  ['head', 'neck'],
  ['neck', 'left_shoulder'],
  ['neck', 'right_shoulder'],
  ['left_shoulder', 'left_elbow'],
  ['left_elbow', 'left_wrist'],
  ['right_shoulder', 'right_elbow'],
  ['right_elbow', 'right_wrist'],
  ['neck', 'pelvis'],
  ['pelvis', 'left_hip'],
  ['left_hip', 'left_knee'],
  ['left_knee', 'left_ankle'],
  ['pelvis', 'right_hip'],
  ['right_hip', 'right_knee'],
  ['right_knee', 'right_ankle'],
] as const satisfies readonly (readonly [JointName, JointName])[];
```

### Behavior Contract

1. `JOINT_NAMES` has exactly 15 entries.
2. `BONE_CONNECTIONS` only references names from `JOINT_NAMES`.
3. Bone topology must draw head, torso, arms, and legs well enough for an Au stick figure.

### Do Not

- Add individual joint IDs.
- Add 18-joint v4 skeleton complexity for beta.
- Add MediaPipe landmark names to the domain model.

## LLD-2: Domain Types

### File

`src/domain/types.ts`

### Exports

```typescript
export type Vec3 = {
  x: number;
  y: number;
  z: number;
};

export type Vec2 = {
  x: number;
  y: number;
};

export type CanonicalPoseId = 'CP1' | 'CP2' | 'CP3' | 'CP4' | 'CP1_STEP_EXIT';

export type BodyPart =
  | 'head'
  | 'left_hand'
  | 'right_hand'
  | 'left_foot'
  | 'right_foot'
  | 'left_knee'
  | 'right_knee'
  | 'pelvis';

export type PoseRole =
  | 'start_exit'
  | 'entry_tilt'
  | 'inversion'
  | 'exit_tilt'
  | 'step_exit';

export type PhaseMetadata = {
  entrada?: string;
  exit?: string;
  momentum?: 'creating' | 'maintaining' | 'recovering';
  rhythm?: string;
};

export type Pose = {
  joints: Record<JointName, Vec3>;
  body: {
    ground_contacts: BodyPart[];
    airborne_parts: BodyPart[];
  };
  angles: {
    rotation_degrees: number;
    notes?: string;
  };
  phase: PhaseMetadata;
};

export type CanonicalPose = Pose & {
  id: CanonicalPoseId;
  label: string;
  role: PoseRole;
};

export type PoseAtom = CanonicalPose;

export type PoseInterface = {
  entry: CanonicalPoseId;
  through: CanonicalPoseId[];
  exit: CanonicalPoseId;
};

export type Transition = {
  id: string;
  from: CanonicalPoseId;
  to: CanonicalPoseId;
  description?: string;
  momentum?: 'creating' | 'maintaining' | 'recovering';
  rhythm_count?: number | null;
};

export type Movement = {
  id: 'au';
  name: 'Au';
  kind: 'reversible_pose_function';
  parameters: {
    direction: 'left_to_right' | 'right_to_left';
    view: 'front';
  };
  pose_interface: PoseInterface;
  inverse: {
    id: 'au_inverse';
    pose_interface: PoseInterface;
  };
  rhythm_contract: 'beta_even_5';
  lineage_dialect: 'neutral_beta';
  transitions: Transition[];
};

export type ResolvedMovement = Movement & {
  pose_atoms: PoseAtom[];
};

export type Sequence = {
  id: string;
  movement_refs: Array<'au'>;
  pose_interface: PoseInterface;
  rhythm_contract: 'beta_even_5';
};

export type Dialogue = {
  id: string;
  sequence_refs: [string, string];
  roda_state: {
    rhythm: 'beta_even_5';
    lineage: 'neutral_beta';
  };
};

export type Rhythm = {
  id: 'beta_even_5';
  name: string;
  composition_rule: string;
};

export type Lineage = {
  id: 'neutral_beta';
  name: string;
  dialect_notes: string;
};

export type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  name: string;
  pose_atoms: PoseAtom[];
  movements: Movement[];
  sequences: Sequence[];
  dialogues: Dialogue[];
  rhythms: Rhythm[];
  lineages: Lineage[];
};
```

### Behavior Contract

These are data contracts only. They must not import DOM APIs, renderer code, server code, or Node filesystem APIs.

## LLD-3: Movement Validation

### File

`src/domain/schema.ts`

### Exports

```typescript
export function parseCapoeiraUniverseJson(input: unknown): CapoeiraUniverse;
export function resolveMovement(universe: CapoeiraUniverse, movementId: 'au'): ResolvedMovement;
export function parseMovementJson(input: unknown): ResolvedMovement;
export function assertAuCanonicalOrder(movement: ResolvedMovement): void;
export function assertCompletePose(pose: PoseAtom): void;
```

### Behavior Contract

`parseMovementJson` must:

1. Validate top-level universe fields.
2. Validate exactly five top-level pose atoms.
3. Validate pose atom order: `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT`.
4. Validate every pose has all 15 joints.
5. Validate all joint coordinates are finite numbers.
6. Validate movement pose interfaces reference existing pose atoms.
7. Validate transitions reference existing pose atom IDs.
8. Return a typed `ResolvedMovement` only after all checks pass.

### Error Contract

Throw `MovementValidationError` or a normal `Error` with a clear message. The browser page must catch it and display it.

### Do Not

- Coerce missing joints.
- Silently reorder canonical poses.
- Auto-generate missing transitions.
- Store `canonical_poses` inside a movement. Persistent movements reference pose atoms by ID.

## LLD-4: Au Content Helper

### File

`src/domain/au.ts`

### Exports

```typescript
export const AU_CANONICAL_ORDER: CanonicalPoseId[];
export function movementPoseOrder(movement: Movement): CanonicalPoseId[];
export function getAuPose(movement: ResolvedMovement, id: CanonicalPoseId): PoseAtom;
```

### Behavior Contract

`AU_CANONICAL_ORDER` is:

```typescript
['CP1', 'CP2', 'CP3', 'CP4', 'CP1_STEP_EXIT']
```

`movementPoseOrder` derives `[entry, ...through, exit]` from the movement pose interface. `getAuPose` returns the matching resolved pose atom or throws if missing.

## LLD-5: Projection

### File

`src/render/project.ts`

### Exports

```typescript
export type View = 'front';

export type ProjectedPose = {
  id: CanonicalPoseId;
  label: string;
  role: PoseRole;
  joints: Record<JointName, Vec2>;
  body: CanonicalPose['body'];
};

export type ProjectionBox = {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
};

export function computeProjectionBox(poses: CanonicalPose[]): ProjectionBox;
export function projectPose(pose: CanonicalPose, view: View, box: ProjectionBox): ProjectedPose;
```

### Behavior Contract

`computeProjectionBox` must:

1. Read all joints from all five Au poses.
2. Compute one stable 2D front-view bounding box from `x` and `y`.
3. Add a small padding so limbs do not touch panel edges.

`projectPose` must:

1. Project `x` and `y` to normalized SVG coordinates.
2. Invert `y` for screen space if needed.
3. Preserve pose label, role, and body contact metadata.
4. Return exactly 15 projected joints.

### Do Not

- Recompute a different box for each pose.
- Mutate the input movement.
- Read or write DOM.

## LLD-6: SVG Renderer

### File

`src/render/svgRenderer.ts`

### Exports

```typescript
export type RenderOptions = {
  width?: number;
  height?: number;
  showLabels?: boolean;
};

export function renderPoseSvg(pose: ProjectedPose, options?: RenderOptions): string;
export function renderMovementStripSvg(movement: Movement, view: View, options?: RenderOptions): string;
```

### Behavior Contract

`renderPoseSvg` must:

1. Return a complete SVG string for one canonical pose.
2. Draw all bone connections in `BONE_CONNECTIONS`.
3. Draw joint markers.
4. Render the pose label when `showLabels !== false`.
5. Use body contact metadata only as visual enhancement; missing optional contact styling must not block rendering.

`renderMovementStripSvg` must:

1. Validate or assume already-validated `Movement`.
2. Compute one projection box for all canonical poses.
3. Render exactly five SVG panels in canonical order.
4. Return a wrapper string or DOM-ready markup containing the five panels.

### Do Not

- Use Canvas for beta.
- Add back-view output to the beta path.
- Depend on React or another framework.

## LLD-7: Client Loader

### File

`src/client.ts`

### Exports

No required exports. Browser entrypoint.

### Behavior Contract

1. Fetch `/movements/au.json`.
2. Parse and validate movement JSON.
3. Render the front movement strip.
4. Insert the strip into the page.
5. Display visible error text on failure.

### Required DOM Targets

```html
<main id="app">
  <section id="front-view"></section>
  <section id="errors"></section>
</main>
```

## LLD-8: Local Server

### File

`src/server.ts`

### Exports

Implementation-specific.

### Behavior Contract

1. Serve `public/index.html` at `/`.
2. Serve built client assets.
3. Serve `content/movements/au.json` at `/movements/au.json`.
4. Set JSON content type correctly.

### Do Not

- Add database reads/writes.
- Add auth.
- Add parser endpoints.
- Add LLM or ML endpoints.
- Generate pose data server-side.

## LLD-9: Au JSON Contract

### File

`content/movements/au.json`

### Required Shape

```json
{
  "id": "capoeira-beta-universe",
  "name": "Capoeira Beta Universe",
  "pose_atoms": [
    { "id": "CP1" },
    { "id": "CP2" },
    { "id": "CP3" },
    { "id": "CP4" },
    { "id": "CP1_STEP_EXIT" }
  ],
  "movements": [
    {
      "id": "au",
      "name": "Au",
      "kind": "reversible_pose_function",
      "pose_interface": {
        "entry": "CP1",
        "through": ["CP2", "CP3", "CP4"],
        "exit": "CP1_STEP_EXIT"
      },
      "inverse": {
        "id": "au_inverse",
        "pose_interface": {
          "entry": "CP1_STEP_EXIT",
          "through": ["CP4", "CP3", "CP2"],
          "exit": "CP1"
        }
      },
      "transitions": [
        { "from": "CP1", "to": "CP2" },
        { "from": "CP2", "to": "CP3" },
        { "from": "CP3", "to": "CP4" },
        { "from": "CP4", "to": "CP1_STEP_EXIT" }
      ]
    }
  ],
  "rhythms": [{ "id": "beta_even_5" }],
  "lineages": [{ "id": "neutral_beta" }]
}
```

Each pose atom object must include the full fields from `CanonicalPose`, including all 15 joints. Movement objects must reference pose atoms; they must not embed their own pose arrays.

## LLD-10: Verification Commands

Use the repo's real package scripts if they already exist. The beta target commands are:

```bash
npm test
npm run dev
```

`npm test` must cover:

1. Au JSON validation.
2. Canonical pose order.
3. Complete 15-joint poses.
4. Transition references.
5. Front projection.
6. Five SVG panels per strip.

`npm run dev` must start the local page.
