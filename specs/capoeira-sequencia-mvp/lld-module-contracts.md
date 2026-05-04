# Low-Level Design - Module Contracts: Au Pose Strip Beta (v5)

> Audience: any implementation agent building the beta.
> Authority: subordinate to `requirements.md` and `design.md`.
> Scope: TypeScript, hand-authored Au JSON, SVG renderer, CLI-generated static files. No Rust/WASM.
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

export type CanonicalPoseId = string;
export type MovementId = string;
export type RhythmId = string;
export type LineageId = string;

export type BodyPart =
  | 'head'
  | 'left_hand'
  | 'right_hand'
  | 'left_foot'
  | 'right_foot'
  | 'left_knee'
  | 'right_knee'
  | 'pelvis';

export type PoseRole = string;

export type MovementKind = 'reversible_pose_function' | 'cyclic_oscillation';
export type GingaSide = 'left_back' | 'right_back';
export type PatternLimb = 'left_hand' | 'right_hand' | 'left_leg' | 'right_leg';
export type StartEndParity = 'same' | 'opposite';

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

export type MovementPatternStep = {
  id: string;
  label: string;
  ginga_side?: GingaSide;
  front_limbs: PatternLimb[];
  back_limbs: PatternLimb[];
  movement_ref?: MovementId;
  canonical_pose_ref?: CanonicalPoseId;
  notes?: string;
};

export type MovementPattern = {
  owner_aliases: string[];
  start_end_parity: StartEndParity;
  steps: MovementPatternStep[];
  notes?: string;
};

export type Movement = {
  id: MovementId;
  name: string;
  kind: MovementKind;
  parameters: {
    direction: 'left_to_right' | 'right_to_left';
    view: 'front';
  };
  pose_interface: PoseInterface;
  inverse?: {
    id: string;
    pose_interface: PoseInterface;
  };
  rhythm_contract: RhythmId;
  lineage_dialect: LineageId;
  transitions: Transition[];
  pattern?: MovementPattern;
};

export type ResolvedMovement = Movement & {
  pose_atoms: CanonicalPose[];
};

// Movement composition is the higher-level authoring activity;
// Sequence is the concrete domain object it produces.
export type Sequence = {
  id: string;
  movement_refs: MovementId[];
  pose_interface: PoseInterface;
  rhythm_contract: RhythmId;
};

export type Dialogue = {
  id: string;
  sequence_refs: [string, string];
  roda_state: {
    rhythm: RhythmId;
    lineage: LineageId;
  };
};

export type Rhythm = {
  id: RhythmId;
  name: string;
  composition_rule: string;
};

export type Lineage = {
  id: LineageId;
  name: string;
  dialect_notes: string;
};

export type CapoeiraUniverse = {
  id: 'capoeira-beta-universe';
  name: string;
  pose_atoms: CanonicalPose[];
  movements: Movement[];
  sequences: Sequence[];
  dialogues: Dialogue[];
  rhythms: Rhythm[];
  lineages: Lineage[];
};
```

### Behavior Contract

These are data contracts only. They must not import DOM APIs, renderer code, server code, or Node filesystem APIs.

`Sequence` should remain the low-level contract name. Use "movement composition" for the higher-level feature area that includes pattern language, sketches/photos as authoring references, CP selection, movement selection, and sequence construction.

## LLD-3: Movement Validation

### File

`src/domain/schema.ts`

### Exports

```typescript
export function parseCapoeiraUniverseJson(input: unknown): CapoeiraUniverse;
export function resolveMovement(universe: CapoeiraUniverse, movementId: MovementId): ResolvedMovement;
export function parseMovementJson(input: unknown): ResolvedMovement;
export function assertAuCanonicalOrder(movement: ResolvedMovement): void;
```

### Behavior Contract

`parseCapoeiraUniverseJson` must:

1. Validate top-level universe fields.
2. Validate any number of top-level pose atoms.
3. Validate every pose has all 15 joints.
4. Validate all joint coordinates are finite numbers.
5. Validate movement pose interfaces reference existing pose atoms.
6. Validate transitions reference existing pose atom IDs.
7. Validate movement rhythm and lineage references point to known top-level records.
8. Reject movement JSON that embeds `canonical_poses` directly inside a movement.
9. Validate `kind` as `reversible_pose_function` or `cyclic_oscillation`.
10. Require `inverse` for `reversible_pose_function`; allow it to be omitted for `cyclic_oscillation`.
11. Require `pose_interface.exit === pose_interface.entry` for `cyclic_oscillation`.
12. Return a typed `CapoeiraUniverse` containing only explicitly validated fields.

`parseMovementJson` remains the Au beta convenience path. It resolves `au`, then applies Au-specific semantic assertions. The current Phase 1 assertions are:

1. Au has exactly five pose references.
2. Au pose order is `CP1`, `CP2`, `CP3`, `CP4`, `CP1_STEP_EXIT`.
3. Au has four transitions connecting adjacent canonical poses.

When the Phase 2 Au refresh lands, update these assertions in the same change as the content: Au should have seven pose references, adding a right-leg-back ginga entry CP before the existing five core CPs and a right-leg-back ginga exit CP after them.

### Error Contract

Throw `MovementValidationError` or a normal `Error` with a clear message. The CLI catches top-level errors, writes them to stderr, and exits with code 1.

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
export function getAuPose(movement: ResolvedMovement, id: CanonicalPoseId): CanonicalPose;
```

### Behavior Contract

Phase 1 `AU_CANONICAL_ORDER` is:

```typescript
['CP1', 'CP2', 'CP3', 'CP4', 'CP1_STEP_EXIT']
```

Phase 2 updates this order additively to seven IDs: new ginga entry, the existing five core IDs above, and new ginga exit. Final new ID names are an authoring decision, but the five existing core IDs remain in order.

`movementPoseOrder` derives `[entry, ...through, exit]` from the movement pose interface. `getAuPose` returns the matching resolved pose atom or throws if missing.

## LLD-5: Projection

### File

`src/render/project.ts`

### Exports

```typescript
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
export function projectPose(pose: CanonicalPose, box: ProjectionBox): ProjectedPose;
```

### Behavior Contract

`computeProjectionBox` must:

1. Read all joints from all resolved movement poses.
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
export function renderMovementStripSvg(movement: ResolvedMovement, view: View, options?: RenderOptions): string;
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
3. Render exactly the resolved movement pose count in canonical order.
4. Return a wrapper string or DOM-ready markup containing the rendered panels.

### Do Not

- Use Canvas for beta.
- Add back-view output to the beta path.
- Depend on React or another framework.

## LLD-7: CLI

### File

`src/cli.ts`

### Exports

No required exports. Node CLI entrypoint.

### Behavior Contract

1. Parse command arguments: movement id, output directory, view, and output mode.
2. Read the movement universe JSON from disk.
3. Parse and validate movement JSON before rendering.
4. Resolve the requested movement into pose atoms.
5. Compute one projection box for the resolved movement.
6. Render SVG panels, SVG strip output, or both depending on `--mode`.
7. Write `manifest.json`.
8. Write a self-contained `index.html` viewer that references emitted SVG files.
9. Report validation or rendering errors to stderr and exit with code 1.

### Supported Current Command

```bash
npm run cli -- au [--mode strip|panels|both] [--out output-movements/au/au/stick-figure] [--view front]
```

### Phase 3 Browser Target

A source browser loader and Hono or equivalent local server are not implemented in the current beta. In Phase 3, after multiple movements render through the CLI, the project may add:

1. A static page served from source.
2. Browser-side universe loading and validation.
3. Movement selection.
4. Visible in-page validation errors.

### Do Not

- Add database reads/writes.
- Add auth.
- Add parser endpoints.
- Add LLM or ML endpoints.
- Generate pose data at runtime.

## LLD-9: Universe JSON Contract

### File

`content/movements/universe.json`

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

### Phase 2 Au JSON Update

Before modeling Ginga as a full movement, update `au` additively:

```text
<new right-leg-back ginga entry CP>
  -> CP1
  -> CP2
  -> CP3
  -> CP4
  -> CP1_STEP_EXIT
  -> <new right-leg-back ginga exit CP>
```

This produces seven Au CPs total. Update `AU_CANONICAL_ORDER`, Au semantic validation, transition assertions, CLI integration expectations, generated output artifacts, and the root README render together.

## LLD-10: Future Pattern-Language Contract

### Status

Phase 2 modeling aid. Optional implementation target after the three-move shape is understood.

### Source

`pattern-language.md`

### Future Files

Implementation-specific, but likely:

```text
src/pattern/
  types.ts
  svgRenderer.ts
```

### Data Sketch

```typescript
type GingaSide = 'left_back' | 'right_back';

type PatternStep = {
  id: string;
  label: string;
  ginga_side?: GingaSide;
  front_limbs: string[];
  back_limbs: string[];
  movement_ref?: MovementId;
  canonical_pose_ref?: CanonicalPoseId;
  notes?: string;
};

type MovementPattern = {
  movement_id: string;
  owner_aliases: string[];
  start_end_parity: 'same' | 'opposite';
  steps: PatternStep[];
};
```

### Behavior Contract

1. Preserve the owner's abstract sequence before choosing CP boundaries.
2. Represent front/back hand and leg relations explicitly.
3. Record whether the movement exits in the same or opposite ginga position.
4. Allow a pattern step to reference a named movement when the step is itself a move.
5. Render a minimal static SVG close to the notebook notation if a render is added.
6. Keep pattern steps separate from anatomical `CanonicalPose` objects.

### Phase 2 Known Patterns

| Movement | Aliases | Start/End Parity |
| --- | --- | --- |
| `ginga` | `Ginga` | `opposite` |
| `meia_lua_de_frente` | `mia lua frent` | `same` |
| `queixada` | `quesada`, `Quesada` | `opposite`; rework CP2 as Esquiva de Lado and CP3 as Step Fienta |
| `au` | `Au` | `same` after additive seven-CP ginga entry/exit update; regular two-hand cartwheel |
| `au_de_uma_mao` | `Au de uma mão` | `contextual`; one-hand cartwheel |
| `au_sem_mao` | `Au sem mão` | `contextual`; no-hand/aerial cartwheel |
| `martelo` | `Martelo` | `contextual` |
| `armada` | `Armada` | `opposite` |
| `chapa` | `Chapa` | `same` |
| `meia_lua_de_compasso` | `mia lua compasso` | `opposite` |

Known submovement references:

| Parent Movement | Step / CP | `movement_ref` |
| --- | --- | --- |
| `ginga` | CP2 / middle step | `cocorinha` |
| `queixada` | CP2 | `step_fienta` |
| `queixada` | CP3 | `esquiva_de_lado` |

### Do Not

- Add a free-form parser.
- Add LLM interpretation.
- Add MediaPipe/video capture.
- Add a pose editor.
- Treat pattern steps as final canonical poses without owner review.

## LLD-11: Verification Commands

Use the repo's real package scripts. The beta target commands are:

```bash
npm test
npm run cli -- au
```

`npm test` must cover:

1. Au JSON validation.
2. Canonical pose order.
3. Complete 15-joint poses.
4. Transition references.
5. Front projection.
6. The current expected SVG panel count per strip: five for Phase 1 Au, seven after the Phase 2 Au refresh.

`npm run cli -- au` must write the static SVG, manifest, and HTML viewer output.

When committed README preview artifacts need to change, run:

```bash
npm run render:readme
```

Normal integration tests must continue writing to system temp directories. The README render command is the deliberate path for updating committed preview SVGs.
