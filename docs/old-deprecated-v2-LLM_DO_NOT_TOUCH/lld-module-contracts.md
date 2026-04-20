# Low-Level Design — Module Contracts (v4)

> **Audience:** Implementation agents working from task packets.
> **Purpose:** File-by-file contracts so every module connects correctly.
> **Authority:** Subordinate to design.md and requirements.md. If conflict, those win.
> **Architecture:** TypeScript-only. No Rust, no WASM, no compiled-language boundary. MVP builds a glossary/connection graph through Movement Studio, renders canonical pose strips for two movements, and keeps continuous animation post-MVP/optional.

---

## How to Read This Document

Each section specifies ONE module:
1. **File path** — exact path relative to repo root
2. **Exports** — exact named exports with full type signatures
3. **Imports** — exact imports this module consumes
4. **Behavior contract** — step-by-step what the function MUST do
5. **Error contract** — exact error types
6. **DO NOT** — explicit prohibitions
7. **Verification** — exact command to confirm the module works

---

## LLD-1: Zod Schemas (Single Source of Truth)

### LLD-1.1: `packages/shared/src/schemas/skeleton.ts`

```typescript
import { z } from 'zod';

export const Vec3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() });
export const APP_SCHEMA_VERSION = 1;

export const PoseSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  hip_world: Vec3Schema,
  joints: z.array(Vec3Schema).length(18),
});

export const KeyframeSchema = z.object({
  beat_offset: z.number().nonnegative(),
  pose: PoseSchema,
});

export const StanceSideSchema = z.enum(['left_forward', 'right_forward', 'paralela']);
export const CanonicalPanelKindSchema = z.enum([
  'entry', 'chamber', 'impact', 'sweep', 'low_point', 'weight_change', 'exit', 'other',
]);

export const CanonicalPointRefSchema = z.object({
  capture_asset_id: z.string().min(1),
  angle: z.enum(['rear', 'side', 'front_oblique', 'other']),
  side: z.enum(['left', 'right', 'both', 'unspecified']),
  timestamp_seconds: z.number().nonnegative().nullable(),
  frame_number: z.number().int().nonnegative().nullable(),
  rationale: z.string().min(1),
}).superRefine((ref, ctx) => {
  if (ref.timestamp_seconds === null && ref.frame_number === null) {
    ctx.addIssue({ code: 'custom', message: 'canonical point must include timestamp_seconds or frame_number' });
  }
});

export const CanonicalPanelSchema = z.object({
  id: z.string().min(1),
  kind: CanonicalPanelKindSchema,
  label: z.string().min(1),
  beat_offset: z.number().nonnegative().nullable(),
  pose: PoseSchema,
  teaching_note: z.string().nullable(),
  source_point_ref: CanonicalPointRefSchema.nullable(),
});

export const BeatAnchorSchema = z.object({
  kind: z.enum(['strike', 'squat', 'sweep', 'weight_change']),
  beat: z.number().nonnegative(),
  allow_interpolated: z.boolean().default(false),
});
export const EasingSegmentSchema = z.object({
  start_beat: z.number().nonnegative(),
  end_beat: z.number().positive(),
  easing: z.enum(['linear', 'ease_in', 'ease_out', 'ease_in_out', 'sharp']),
});

export const MoveSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  canonical_name: z.string().min(1),
  duration_beats: z.number().positive(),
  canonical_panels: z.array(CanonicalPanelSchema).min(3),
  keyframes: z.array(KeyframeSchema).default([]),
  entry_pose: PoseSchema,
  exit_pose: PoseSchema,
  entry_stance: StanceSideSchema,
  exit_stance: StanceSideSchema,
  beat_anchors: z.array(BeatAnchorSchema).min(1),
  easing: z.array(EasingSegmentSchema).default([]),
}).superRefine((move, ctx) => {
  const panelKinds = new Set(move.canonical_panels.map((p) => p.kind));
  if (!panelKinds.has('entry')) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include entry' });
  if (!panelKinds.has('exit')) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include exit' });
  const actionKinds = new Set(['impact', 'sweep', 'low_point', 'weight_change']);
  if (!move.canonical_panels.some((p) => actionKinds.has(p.kind))) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include an action panel' });
  const panelBeats = new Set(move.canonical_panels.map((p) => p.beat_offset).filter((b): b is number => b !== null));
  for (const anchor of move.beat_anchors) {
    if (anchor.beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'beat anchor exceeds duration_beats' });
    if (!anchor.allow_interpolated && !panelBeats.has(anchor.beat)) ctx.addIssue({ code: 'custom', message: 'beat anchor must land on a canonical panel' });
  }
  const easing = [...move.easing].sort((a, b) => a.start_beat - b.start_beat);
  for (let i = 0; i < easing.length; i++) {
    const s = easing[i];
    if (s.start_beat >= s.end_beat || s.end_beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'invalid easing bounds' });
    if (i > 0 && s.start_beat < easing[i - 1].end_beat) ctx.addIssue({ code: 'custom', message: 'overlapping easing segments' });
  }
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type Pose = z.infer<typeof PoseSchema>;
export type Keyframe = z.infer<typeof KeyframeSchema>;
export type CanonicalPanel = z.infer<typeof CanonicalPanelSchema>;
export type CanonicalPointRef = z.infer<typeof CanonicalPointRefSchema>;
export type StanceSide = z.infer<typeof StanceSideSchema>;
export type Move = z.infer<typeof MoveSchema>;
```

**Pose enforcement:** `joints` is `.length(18)`. Zod rejects length ≠ 18 at parse time. Joint identity is array index — no `id` field. Joint coordinates are hip-local and `joints[Hip]` must remain local origin. `hip_world` is the world-frame Hip position used for grounded rendering.

**Move semantic validation:** `canonical_panels` must include `entry`, `exit`, and at least one action panel (`impact`, `sweep`, `low_point`, or `weight_change`). First-ship rendered Move files must set non-null `source_point_ref` on every exported panel and must be traceable in the reference-corpus note to builder-identified canonical capture points. Each first-ship exported panel must also satisfy the panel-rationale requirement defined in requirements, either through `teaching_note` or the paired corpus note. `source_point_ref.capture_asset_id` resolves through a capture manifest/reference-corpus note to the actual path, link, or local-only reference; Move JSON should not store brittle literal video paths. The reusable schema keeps `source_point_ref` nullable so substrate/reference data and later legacy imports can validate without pretending they came from video. `beat_anchors[*].beat <= duration_beats`; anchors must land on a canonical panel beat unless `allow_interpolated` is true. Optional keyframes/easing are for later interpolation; MVP consumers render panels directly.

**DO NOT:** Add an `id` field to individual joints. Use unbounded arrays. Drop `hip_world`. Make full interpolation required for MVP. Add types not in design §3.

**Verification:** `npm test -w packages/shared -- --run`

### LLD-1.2: `packages/shared/src/schemas/rhythm.ts`

```typescript
export const AtabaqueStrokeSchema = z.enum(['tom', 'tapa', 'base', 'fechado']);
export const BerimbauStrokeSchema = z.enum(['dobrao', 'solta', 'presa']);
export const PandeiroStrokeSchema = z.enum(['grave', 'tapa', 'platinela']);

export const AtabaqueBeatEventSchema = z.object({
  beat: z.number().nonnegative(),
  instrument: z.literal('atabaque'),
  note: AtabaqueStrokeSchema,
  accent: z.boolean(),
  velocity: z.number().min(0).max(1),
});

export const BerimbauBeatEventSchema = z.object({
  beat: z.number().nonnegative(),
  instrument: z.literal('berimbau'),
  note: BerimbauStrokeSchema,
  caxixi_accent: z.boolean().default(false),
  accent: z.boolean(),
  velocity: z.number().min(0).max(1),
});

export const PandeiroBeatEventSchema = z.object({
  beat: z.number().nonnegative(),
  instrument: z.literal('pandeiro'),
  note: PandeiroStrokeSchema,
  accent: z.boolean(),
  velocity: z.number().min(0).max(1),
});

export const BeatEventSchema = z.discriminatedUnion('instrument', [
  AtabaqueBeatEventSchema,
  BerimbauBeatEventSchema,
  PandeiroBeatEventSchema,
]);

export const ToqueInstrumentPatternSchema = z.object({
  bar_length: z.number().int().positive(),
  events: z.array(BeatEventSchema),
});

export const ToqueSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  display_name: z.string(),
  lineage: z.string(),
  tempo: z.object({ min_bpm: z.number().int().positive(), default_bpm: z.number().int().positive(), max_bpm: z.number().int().positive() }),
  meter: z.object({ beats_per_bar: z.number().int().positive(), subdivisions: z.number().int().positive() }),
  instruments: z.object({
    atabaque: ToqueInstrumentPatternSchema,
    berimbau: ToqueInstrumentPatternSchema,
    pandeiro: ToqueInstrumentPatternSchema,
  }),
  cultural_notes: z.string().nullable(),
});

export type AtabaqueStroke = z.infer<typeof AtabaqueStrokeSchema>;
export type BerimbauStroke = z.infer<typeof BerimbauStrokeSchema>;
export type PandeiroStroke = z.infer<typeof PandeiroStrokeSchema>;
export type BeatEvent = z.infer<typeof BeatEventSchema>;
export type Toque = z.infer<typeof ToqueSchema>;
```

**Stroke validation:** Beat event note types are enforced by Zod at schema validation time via instrument-specific event schemas. Runtime `validateToque` still checks structural and semantic consistency, but stroke legality is not deferred to runtime.

**Terminology:** Strokes use Portuguese capoeira terms. Caxixi is modeled as berimbau rattle texture via `caxixi_accent`; it is not a berimbau stroke.

### LLD-1.3: `packages/shared/src/schemas/sequence.ts`

```typescript
export const ParseAnnotationSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('original_text'), text: z.string() }),
  z.object({
    kind: z.literal('match_source'),
    source: z.enum(['exact_alias', 'fuzzy_alias', 'raw_note_correction']),
    matched_alias: z.string().nullable(),
    edit_distance: z.number().int().nonnegative().nullable(),
  }),
  z.object({ kind: z.literal('modifier'), text: z.string(), normalized: z.string() }),
  z.object({ kind: z.literal('note'), text: z.string() }),
]);

export const MoveRefSchema = z.object({
  move_id: z.string().min(1),
  relationship_edge_ids: z.array(z.string()).default([]),
  stance_side: StanceSideSchema.nullable(),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.object({ move_id: z.string(), confidence: z.number(), rationale: z.string().nullable() })),
  annotations: z.array(ParseAnnotationSchema),
});

export const SequenceSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  mode: z.literal('solo'),
  toque_id: z.string(),
  tempo_bpm: z.number().int().positive(),
  substrate_id: z.string().default('ginga'),
  initial_stance: StanceSideSchema.default('left_forward'),
  moves: z.array(MoveRefSchema),
});

export type MoveRef = z.infer<typeof MoveRefSchema>;
export type Sequence = z.infer<typeof SequenceSchema>;
```

**v1:** `mode` is always `'solo'`. `substrate_id` defaults to `ginga` and represents the continuous pedagogical base for panel sequencing. `initial_stance` is the first side for derived stance alternation when MoveRefs have `stance_side: null`; omitted data defaults to `left_forward`. `relationship_edge_ids` may point to graph edges that explain connections between adjacent moves. No `p2_moves`, no `sync_blocks`.

### LLD-1.4: `packages/shared/src/schemas/library.ts`

```typescript
export const EditableMoveRefPropsSchema = z.object({
  stance_side: StanceSideSchema.nullable().optional(),
  annotations: z.array(ParseAnnotationSchema).optional(),
  confidence: z.number().min(0).max(1).optional(),
}).strict();

export const LibraryEntrySchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  name: z.string(),
  tags: z.array(z.string()),
  notes: z.string(),
  original_prompt: z.string(),
  sequence: SequenceSchema,
  edit_history: z.array(z.object({
    timestamp: z.string(),
    action: z.enum(['swap', 'reorder', 'delete', 'insert', 'update_ref_props']),
    position: z.number().int().nonnegative(),
    to_position: z.number().int().nonnegative().nullable(), // required for 'reorder', null otherwise
    old_move_id: z.string().nullable(),
    new_move_id: z.string().nullable(),
    old_props: EditableMoveRefPropsSchema.nullable(), // required for 'update_ref_props', null otherwise
    new_props: EditableMoveRefPropsSchema.nullable(), // required for 'update_ref_props', null otherwise
  })),
  created_at: z.string(),
  updated_at: z.string(),
});

export type LibraryEntry = z.infer<typeof LibraryEntrySchema>;
```

**Edit-history semantics:** `swap` replaces the move at `position` with `new_move_id`; `reorder` moves the existing chip from `position` to `to_position`; `insert` inserts `new_move_id` at `position`; `delete` removes `old_move_id` at `position`; `update_ref_props` records property-only edits to the editable MoveRef fields `stance_side`, `annotations`, and `confidence`. The delta shape is intentionally narrow so persisted edit history remains validated as MoveRef evolves.

**v1:** `notes` is `string`. No NoteType, no TimestampedNote, no SessionNote.

### LLD-1.5: `packages/shared/src/schemas/ontology.ts`

```typescript
export const OntologyEntrySchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  canonical_name: z.string(),
  display_names: z.object({ portuguese: z.string(), english: z.string() }),
  aliases: z.array(z.string()),
  category: z.enum(['Ataque', 'Esquiva', 'Floreio', 'Ginga', 'Queda', 'Transicao']),
  style_tags: z.array(z.string()),
  default_duration_beats: z.number().positive(),
  mechanics_summary: z.string().nullable(),
  entry_pose_id: z.string().nullable(),
  exit_pose_id: z.string().nullable(),
  variation_axes: z.object({
    canonical_id: z.string().nullable(),
    side: z.enum(['left', 'right', 'both', 'unspecified']).default('unspecified'),
    lineage: z.string().nullable(),
    skill_level: z.enum(['fundamental', 'beginner', 'intermediate', 'advanced']).nullable(),
    context: z.enum(['solo', 'jogo', 'drill', 'roda', 'unspecified']).default('unspecified'),
    style: z.string().nullable(),
  }),
  lineage_tags: z.array(z.string()).min(1),
  review_status: z.enum(['AutoExtracted', 'BuilderValidated']),
  has_rendering: z.boolean(),
  source_refs: z.array(z.object({
    source_id: z.string(), source_title: z.string(), author: z.string(),
    page: z.string().nullable(), section: z.string().nullable(),
  })),
});

export type OntologyEntry = z.infer<typeof OntologyEntrySchema>;
```

**Review-status enforcement:** v1 content loading rejects `has_rendering: true` entries unless `review_status` is `BuilderValidated`. `AutoExtracted` entries may be loaded only as unrendered placeholders.

**Alias vs. variation policy:** Requirements owns the normative domain rule. At the schema level, `aliases` are parser spellings for this canonical ID, `variation_axes` records related but distinct forms, and relationships such as `variation_of` and `lineage_variant_of` live in first-class RelationshipEdge files, not on the move node.

**Lineage note:** v1 content follows the builder's school practice, a Regional/contemporânea blend. The product is variant-aware from day one: use `lineage_tags`, `variation_axes`, RelationshipEdge records, and source refs to preserve Regional, Angola, and contemporânea differences without treating one school as the only canonical form. Raw-note glossary entries should preserve school-specific context where the builder knows it.

### LLD-1.6: `packages/shared/src/schemas/graph.ts`

```typescript
export const RelationshipKindSchema = z.enum([
  'natural_follow',
  'same_side_follow',
  'switch_side_follow',
  'feint_to',
  'counter_to',
  'escape_to',
  'flow_to',
  'setup_for',
  'variation_of',
  'lineage_variant_of',
  'prerequisite_of',
  'responds_to',
  'sets_up',
  'sets_up_from',
  'same_family',
]);

export const RelationshipConfidenceLevelSchema = z.enum([
  'canonical',
  'common',
  'school_specific',
  'experimental',
]);

export const RelationshipEdgeSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  from_id: z.string().min(1),
  to_id: z.string().min(1),
  kind: RelationshipKindSchema,
  lineage_tags: z.array(z.string()).min(1),
  review_status: z.enum(['AutoExtracted', 'BuilderValidated']),
  confidence: z.number().min(0).max(1).default(1),
  confidence_level: RelationshipConfidenceLevelSchema,
  rationale: z.string().nullable(),
  source_refs: z.array(z.object({
    source_id: z.string(), source_title: z.string(), author: z.string(),
    page: z.string().nullable(), section: z.string().nullable(),
  })),
});

export const CombinationStepSchema = z.object({
  move_id: z.string().min(1),
  relationship_edge_id: z.string().nullable(),
  panel_ids: z.array(z.string()).default([]),
});

export const CombinationSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  display_name: z.string().min(1),
  lineage_tags: z.array(z.string()).min(1),
  steps: z.array(CombinationStepSchema).min(1),
  source_refs: z.array(z.object({
    source_id: z.string(), source_title: z.string(), author: z.string(),
    page: z.string().nullable(), section: z.string().nullable(),
  })),
  review_status: z.enum(['AutoExtracted', 'BuilderValidated']),
});
```

**MVP graph scope:** First ship requires a small reviewed relationship graph seed, but it does not force a relationship edge for `bencao` plus a circular kick. If `queixada` and `meia_lua_de_frente` are both selected or later promoted, a builder-authored `same_family` edge is valid. Otherwise, that pair's relationship is omitted unless the builder explicitly promotes an honest reviewed edge. The schema supports connection-specific edge kinds now because the glossary graph is the durable asset. Use `natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, and `setup_for` only when the builder can write a defensible rationale. CombinationSchema is implemented now to avoid churn, but Bimba preset content is Phase 2+.

### LLD-1.7: `packages/shared/src/schemas/source.ts`

```typescript
export const SourceClipSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  uri: z.string().min(1),
  title: z.string().nullable(),
  source_type: z.enum(['builder_owned', 'cleared', 'third_party_reference', 'open_source_candidate']),
  permission_status: z.enum(['owned', 'explicit_permission', 'public_license_verified', 'reference_only', 'unknown']),
  move_guess_id: z.string().nullable(),
  lineage_tags: z.array(z.string()),
  camera_view: z.enum(['rear', 'front', 'side_left', 'side_right', 'front_oblique', 'back_oblique', 'three_quarter', 'unknown']),
  quality: z.enum(['clean', 'combo', 'noisy']),
  start_ms: z.number().int().nonnegative().nullable(),
  end_ms: z.number().int().nonnegative().nullable(),
  notes: z.string().nullable(),
}).superRefine((clip, ctx) => {
  if (clip.start_ms !== null && clip.end_ms !== null && clip.start_ms >= clip.end_ms) {
    ctx.addIssue({ code: 'custom', message: 'start_ms must be less than end_ms' });
  }
  if (clip.source_type === 'third_party_reference' && clip.permission_status !== 'reference_only') {
    ctx.addIssue({ code: 'custom', message: 'third_party_reference clips must remain reference_only unless separately cleared' });
  }
});

export const ExtractedPoseTraceSchema = z.object({
  schema_version: z.literal(APP_SCHEMA_VERSION),
  id: z.string().min(1),
  source_clip_id: z.string().min(1),
  landmark_model: z.enum(['mediapipe_pose_landmarker']),
  model_version: z.string().nullable(),
  frame_count: z.number().int().nonnegative(),
  fps: z.number().positive().nullable(),
  timestamps_ms: z.array(z.number().nonnegative()),
  landmarks_33: z.unknown().nullable(),
  world_landmarks_33: z.unknown().nullable(),
  mapped_pose_18: z.array(PoseSchema),
  confidence_summary: z.object({
    min_visibility: z.number().min(0).max(1).nullable(),
    mean_visibility: z.number().min(0).max(1).nullable(),
    dropped_frame_count: z.number().int().nonnegative(),
  }),
  normalization_notes: z.string().nullable(),
}).superRefine((trace, ctx) => {
  if (trace.timestamps_ms.length !== trace.mapped_pose_18.length) {
    ctx.addIssue({ code: 'custom', message: 'timestamps_ms and mapped_pose_18 lengths must match' });
  }
});

export type SourceClip = z.infer<typeof SourceClipSchema>;
export type ExtractedPoseTrace = z.infer<typeof ExtractedPoseTraceSchema>;
```

**Source/trace split:** SourceClip and ExtractedPoseTrace are Movement Studio artifacts. They preserve provenance and draft pose evidence separately from reviewed Move JSON. Move files contain canonical panels; they do not embed raw trace blobs.

**Rights rule:** Third-party clips may be stored as reference-only metadata for glossary and connection review. They must not be processed as canonical geometry or training data unless permission/licensing is explicitly cleared.

### LLD-1.8: Schema version policy

`APP_SCHEMA_VERSION` is lockstep for v1. Every persisted/content schema uses `z.literal(APP_SCHEMA_VERSION)`. Content load, library load, and library import must reject any top-level or nested schema-version mismatch and surface `schema_version_mismatch`. No auto-migration ships in first ship.

---

## LLD-2: Pose Rendering Helpers (TypeScript)

### LLD-2.1: `packages/shared/src/engine/constants.ts`

```typescript
export const JOINT_NAMES = [
  'Head', 'Neck', 'Chest',
  'LeftShoulder', 'RightShoulder', 'LeftElbow', 'RightElbow', 'LeftWrist', 'RightWrist',
  'Hip', 'LeftHip', 'RightHip', 'LeftKnee', 'RightKnee', 'LeftAnkle', 'RightAnkle',
  'LeftFoot', 'RightFoot',
] as const;

export const JOINT_COUNT = 18;

export const BONE_CONNECTIONS = [
  [0, 1], [1, 2], [2, 9],
  [1, 3], [1, 4], [3, 5], [4, 6], [5, 7], [6, 8],
  [9, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17],
] as const;

export const CANONICAL_BONE_LENGTHS: Map<string, number> = new Map([
  ['0-1', 0.12], ['1-2', 0.25], ['2-9', 0.25],
  ['1-3', 0.18], ['1-4', 0.18],
  ['3-5', 0.28], ['4-6', 0.28], ['5-7', 0.25], ['6-8', 0.25],
  ['9-10', 0.10], ['9-11', 0.10],
  ['10-12', 0.42], ['11-13', 0.42], ['12-14', 0.40], ['13-15', 0.40],
  ['14-16', 0.08], ['15-17', 0.08],
]);
```

**SINGLE SOURCE OF TRUTH for skeleton topology.** Do not hardcode bone connections anywhere else.

### LLD-2.2: `packages/shared/src/engine/interpolate.ts`

```typescript
export function cubicHermiteInterpolate(p0: Vec3, m0: Vec3, p1: Vec3, m1: Vec3, t: number): Vec3;
export function linearInterpolate(a: Vec3, b: Vec3, t: number): Vec3;
```

**Behavior:** `h00 = 2t³ - 3t² + 1`, `h10 = t³ - 2t² + t`, `h01 = -2t³ + 3t²`, `h11 = t³ - t²`. Result = `h00*p0 + h10*m0 + h01*p1 + h11*m1`. t=0 → p0 exactly. t=1 → p1 exactly.

**Post-MVP tangent estimation:** Catmull-Rom from surrounding keyframes. Epsilon guard: denominator < 1e-9 → throw error. MVP panel rendering does not require interpolation.

**DO NOT:** Use `Math.random()`. Use Float32Array.

### LLD-2.3: `packages/shared/src/engine/bones.ts`

```typescript
export function enforceBoneLengths(pose: Pose): Pose;
```

BFS from Hip (index 9). For each bone: normalize direction, child = parent + direction × canonical_length. After: every bone within 0.001 of canonical.

### LLD-2.4: `packages/shared/src/engine/project.ts`

```typescript
export type CameraAngle = 'backFollow';

export interface BoundingBox {
  minX: number; maxX: number;
  minY: number; maxY: number;
}

export interface ProjectedPose {
  joints: Array<[number, number]>; // 18 pairs, normalized [0, 1]
  connections: Array<[number, number]>; // 17 bone index pairs
}

/**
 * Compute a stable normalization box from a set of poses.
 * Call ONCE per move preview or ONCE per loaded sequence playback/export session.
 * Preview, playback, and export use the same sampling policy and normalization logic.
 * The box includes 10% padding on all sides.
 */
export function computeNormalizationBox(poses: Pose[], camera: CameraAngle): BoundingBox;

/**
 * Project a single pose using a precomputed normalization box.
 * The box MUST come from computeNormalizationBox — do not recompute per frame.
 */
export function projectPose(pose: Pose, camera: CameraAngle, box: BoundingBox): ProjectedPose;
```

**Behind-the-mestre (`backFollow` internal camera):** First convert every hip-local joint to world space: `worldJoint = pose.hip_world + joint`. Then X = `worldJoint.x + 0.15 * worldJoint.z`, Y = `1.0 - worldJoint.y`. Normalize to [0,1] using the precomputed `BoundingBox` with 10% padding.

**Normalization lifecycle:**
- Move preview: `computeNormalizationBox` with all canonical panel poses of the previewed move, using world-space extents from `hip_world + joints`.
- Sequence playback/export: `computeNormalizationBox` with representative canonical panel poses across the full sequence, using one shared world-space box for the whole session.
- The same box instance is reused for every `projectPose` call within that session.
- Preview, playback, and export MUST use identical sampling policy and normalization logic for the same loaded artifact. Recomputing the box for export is allowed only if the resulting framing is equivalent to preview/playback.
- The box MUST NOT be computed from each pose independently; first-ship substrate/rear-view move panels and later low movements rely on shared vertical scale to show level changes and groundedness.

**DO NOT:** Use full 3D projection matrix. Return pixel coordinates. Normalize independently per frame. Recompute the box per frame. Hide mutable normalization state inside the module.

### LLD-2.5: `packages/shared/src/engine/panels.ts`

```typescript
export function panelAt(move: Move, panelIdOrIndex: string | number): Pose;
export function sequencePanels(moves: Move[]): Array<{ moveId: string; panelId: string; pose: Pose; beatOffset: number | null }>;
```

**`panelAt` step by step:**
1. Validate `move.canonical_panels.length >= 3`. Else throw.
2. Resolve by panel id if a string, or array index if a number. Else throw.
3. Return the panel pose after `enforceBoneLengths`.

**`sequencePanels`:** Walk the resolved Move list in sequence order, flatten canonical panels in authored order, carry `moveId`, `panelId`, `pose`, and optional `beatOffset`. This is the MVP playback/export primitive.

**Optional post-MVP `motion.ts`:** `poseAt(move, beatOffset)` and `sequencePoses(...)` may be added later using `move.keyframes` or canonical panels as interpolation anchors. Do not make that optional interpolation path a first-ship dependency.

**GINGA STANCE STATE:** V1 defines two canonical ginga half-stance reference panels, `left_forward` and `right_forward`, in `content/substrates/ginga.json` or the equivalent substrate/reference artifact, while `paralela` is schema-supported for neutral/even-foot entries without first-ship authored content. This substrate is builder-reviewed and parser-recognized, but it is not a rendered Move delivery artifact in first ship. Every Sequence declares `substrate_id: 'ginga'` and `initial_stance` with default `left_forward`. Every rendered Move declares `entry_stance`, `exit_stance`, `entry_pose`, and `exit_pose`. Sequence panel stepping derives stance alternation from `initial_stance` for MoveRefs with `stance_side: null`; explicit same-side/switch modifiers may set `stance_side`. Explicit consecutive same-side execution is allowed but surfaces a `stance_override` warning.

First-ship rendered moves are exactly `bencao` plus one selected circular kick, each stored as side-specific rendered Move JSONs named by convention: `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. The circular kick defaults to `queixada`; `meia_lua_de_frente` may replace it only if rear-view readability is stronger. The sequence resolver uses `MoveRef.stance_side` plus default alternation to pick the side-specific Move. Runtime mirroring is not supported in first ship; mirrored drafts must be exported as reviewed side-specific Move JSON and documented in the corpus note.

MVP flow is represented by canonical panels plus optional reviewed relationship content only when the selected pair supports it. Boundary blending and authored Transition animation are preserved for Phase 2+.

**DETERMINISM:** Deterministic within a single JS runtime. No mutable state, no randomness, no `Date.now()`. Cross-engine determinism (TS ≡ Rust/WASM) is Phase 3 with golden-vector tolerance (1e-6 absolute / 1e-9 relative), not a v1 contract.

---

## LLD-3: Rhythm Engine (TypeScript)

### LLD-3.1: `packages/shared/src/engine/rhythm.ts`

```typescript
export interface TimedBeatEvent {
  beat: number;
  wallClockMs: number;
  instrument: string;
  note: AtabaqueStroke | BerimbauStroke | PandeiroStroke;
  accent: boolean;
  velocity: number;
  isDownbeat: boolean;
  isBarBoundary: boolean;
}

export class BeatClock {
  readonly tempoBpm: number;
  readonly msPerBeat: number;
  constructor(tempoBpm: number);
  beatToMs(beat: number): number;  // beat * msPerBeat
  msToBeat(ms: number): number;    // ms / msPerBeat
}

export function validateToque(toque: Toque): void;
export function generateBeatEvents(toque: Toque, tempoBpm: number, beatRange: [number, number]): TimedBeatEvent[];
```

**`generateBeatEvents`:**
1. `validateToque` first — checks structural/semantic consistency (bar_length > 0, events within bar bounds, valid instrument names). Stroke legality is already enforced by Zod at schema parse time; `validateToque` does NOT re-validate stroke enum values.
2. For each instrument, for each beat in range at pattern resolution: check modulo bar_length.
3. Create TimedBeatEvent with `wallClockMs = new BeatClock(tempoBpm).beatToMs(beat)`.
4. Sort by beat ascending, then instrument name.

**Stroke validation responsibility split:**
- **Schema time (Zod):** Invalid stroke enum values (e.g. `'rim'` for atabaque) are rejected by `BeatEventSchema` discriminated union. This is the ONLY place stroke legality is checked.
- **Runtime (`validateToque`):** Structural checks only — bar_length, event beat bounds, instrument presence. Does NOT duplicate stroke enum validation.

**Allowed notes:** atabaque: `tom`/`tapa`/`base`/`fechado`. berimbau: `dobrao`/`solta`/`presa` with `caxixi_accent` boolean. pandeiro: `grave`/`tapa`/`platinela`.

**BeatClock is the ONLY timing math.** `beatToMs(b) = b * (60000 / tempoBpm)`. Round-trip within 1e-9.

---

## LLD-4: Deterministic Parser

### LLD-4.1: `packages/shared/src/parser/aliasResolver.ts`

```typescript
export function levenshteinDistance(a: string, b: string): number;

export interface AliasMatch {
  canonicalId: string;
  confidence: number;
  matchedAlias: string;
  source: 'exact_alias' | 'fuzzy_alias' | 'raw_note_correction';
}

export interface RawNoteCorrection {
  raw: string;
  canonicalId: string;
  confidence: number; // < 1.0
  rationale: string;
}

export function resolveAlias(
  token: string,
  ontology: Map<string, OntologyEntry>,
  corrections?: RawNoteCorrection[],
): AliasMatch | null;
```

**Fixture path:** Builder-approved raw-note correction fixtures live at `content/parser-fixtures/correction-seed.json`. This is first-ship parser fixture data for deterministic correction coverage, not the Phase 2 eval harness.

**`resolveAlias`:**
1. Lowercase token and strip diacritics for matching while preserving original text in annotations.
2. For each OntologyEntry, check each normalized alias: exact match → confidence 1.0.
3. If no exact: compute Levenshtein to each normalized alias. Best distance ≤ `min(Math.floor(token.length / 3), 2)` → confidence `1.0 - (distance * 0.15)`.
4. If no fuzzy alias match: check builder-approved `RawNoteCorrection` fixtures (e.g. dirty note phrases from `docs/raw-notes-input.md`) and return `source: 'raw_note_correction'` with confidence < 1.0.
5. No match → return null.

Raw-note corrections are deterministic test fixtures, not ontology aliases. They handle dirty inputs from `docs/raw-notes-input.md` without polluting canonical alias lists.

**Tie-break rules (deterministic ordering when multiple candidates score equally):**

Two tiers — exact always beats fuzzy:

**Exact tier** (confidence 1.0):
1. Longest matching alias span wins.
2. Canonical ID lexical order as final tiebreaker.

**Fuzzy tier** (confidence < 1.0):
1. Longest matching alias span wins.
2. Lower edit distance wins.
3. Canonical ID lexical order as final tiebreaker.

These rules ensure parser output is stable regardless of ontology file load order.

UI warning styling treats confidence `<= 0.70` as low-confidence so the weakest accepted fuzzy matches are surfaced.

### LLD-4.2: `packages/shared/src/parser/fuzzyParser.ts`

```typescript
export interface ParseResult {
  sequence: Sequence;
  unresolvedSpans: Array<{ text: string; startIndex: number; endIndex: number }>;
  parseMetadata: { latencyMs: number };
}

export function parsePrompt(prompt: string, ontology: Map<string, OntologyEntry>, corrections?: RawNoteCorrection[]): ParseResult;
```

**Step by step:**
1. Empty/whitespace → throw `{ code: 'empty_prompt', status: 400 }`.
2. Normalize: collapse whitespace, trim, normalize punctuation, and strip diacritics for matching.
3. Normalize separators (comma, slash, arrow words, newlines) into boundary candidates, but preserve hyphens/spaces that may belong to valid aliases. Resolve the longest alias spans first across the normalized token stream before fuzzy fallback on unmatched spans.
4. For each token/span: `resolveAlias`. Matched → MoveRef with confidence/source annotation. Unmatched → unresolvedSpan.

**Ontology load order:** Sort ontology entries by canonical ID (lexicographic ascending) before building the alias map. This makes parser tie behavior stable and diff reviews cleaner.

**DO NOT:** Blindly split on `-` before alias matching.
**DO NOT:** Reduce parsing to one-token-at-a-time matching when a multi-token alias exists.
5. Assemble Sequence: `mode: 'solo'`, `toque_id: 'sao_bento_grande_de_regional'`, `tempo_bpm: 100`, `initial_stance: 'left_forward'`, and `stance_side: null` on MoveRefs unless the prompt explicitly requests same-side/switch behavior.
6. Return. No timeout, no retries, no network. Synchronous.

**DO NOT:** Import LLMProvider. Add async. Add network calls.

### LLD-4.3: Frontend parse caller

`packages/web` imports `parsePrompt` directly from `@capoeira/shared`. There is no parse route, no HTTP boundary, and no backend process in v1. The caller must preserve unresolved spans and per-move confidence so the frontend can surface low-confidence and unresolved-parse warnings via the single warning path.

---

## LLD-5: Playback Engine

### LLD-5.1: `packages/web/src/playback/PlaybackEngine.ts`

```typescript
export interface PlaybackSubscriber {
  onBeatUpdate(beat: number, wallClockMs: number): void;
  onPlayStateChange(playing: boolean): void;
}

export class PlaybackEngine {
  subscribe(s: PlaybackSubscriber): void;
  unsubscribe(s: PlaybackSubscriber): void;
  loadSequence(sequence: Sequence, toque: Toque, moves: Map<string, Move>): void;
  play(): void;
  pause(): void;
  scrubToBeat(beat: number): void;
  get isPlaying(): boolean;
  get currentBeat(): number;
  get totalBeats(): number;
}
```

**`play()`:** If playing → no-op. Set playing. Record `startWallMs = performance.now()`. Notify subscribers. Start rAF loop.

**`tick()`:** `now = performance.now()`. `elapsedMs = now - startWallMs`. `currentBeat = startBeat + clock.msToBeat(elapsedMs)`. If done → stop. For each subscriber: try onBeatUpdate, catch and continue. `requestAnimationFrame(tick)`.

**DO NOT:** Use setInterval/setTimeout. Create multiple competing engine instances for one playback surface. Store renderer-specific or component/UI state inside PlaybackEngine.

PlaybackEngine may maintain the minimal subscriber registry and playback state required to run the rAF loop.

### LLD-5.2: `packages/web/src/playback/MinimalBeatCue.ts`

```typescript
export class MinimalBeatCue implements PlaybackSubscriber {
  constructor(audioContext: AudioContext, options?: { volume?: number });
  setMuted(muted: boolean): void;
  setVolume(volume: number): void;
  onBeatUpdate(beat: number, wallClockMs: number): void;
  onPlayStateChange(playing: boolean): void;
}
```

Default volume is `0.3`. The cue schedules clicks from the same BeatClock beat updates used by the downbeat flash; it must not run an independent timer. It is preview/playback only and is never connected to WebM export.

---

## LLD-6: Renderer

### LLD-6.1: `packages/web/src/renderers/types.ts`

```typescript
export interface Renderer {
  init(canvas: HTMLCanvasElement): void;
  renderFrame(frame: RenderFrame): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export interface RenderFrame {
  projectedPoses: ProjectedPose[];
  playerStyles: PlayerStyle[];
  viewConfig: ViewConfig;
  beatPosition: number;
  isPlaying: boolean;
}

export interface PlayerStyle { colorScheme: ColorScheme; }

export interface ColorScheme {
  head: string; torso: string;
  leftArm: string; rightArm: string;
  leftLeg: string; rightLeg: string;
  accent: string;
}

export interface ViewConfig { cameraAngle: 'backFollow'; showGroundPlane: boolean; }
```

### LLD-6.2: `packages/web/src/renderers/StickFigureRenderer.ts`

**`renderFrame`:**
1. Clear canvas: `#E8DDC7`.
2. Ground plane: y=85%, `#2A2423` at 20% opacity.
3. For each pose: scale [0,1] → pixels. Draw bones with body-region colors + line widths. Draw joint markers (circles + shadow).
4. Downbeat: flash phosphor accent on ground plane (100ms fade).

**P1 colors:** `{ head: '#8B3A1F', torso: '#6B4226', leftArm: '#8B3A1F', rightArm: '#8B3A1F', leftLeg: '#6B4226', rightLeg: '#6B4226', accent: '#C4F54A' }`

**Line widths (720p):** Torso 5px, Thighs 4px, Upper arms 3.5px, Shins 3px, Forearms 2.5px, Head-Neck 3px, Feet 2px.

**Body region → color mapping:**
```
Head-Neck: head. Neck-Chest-Hip: torso. Neck-Shoulder: torso.
Shoulder-Elbow, Elbow-Wrist: leftArm/rightArm.
Hip-Hip: torso. Hip-Knee, Knee-Ankle, Ankle-Foot: leftLeg/rightLeg.
```

**DO NOT:** Use WebGL/three.js. Add animation logic. Store playback state. Use phosphor accent decoratively.

---

## LLD-7: Storage Backend

### LLD-7.1: `packages/web/src/storage/StorageBackend.ts`

```typescript
export interface StorageBackend {
  save(entryType: string, id: string, data: unknown): Promise<void>;
  load<T>(entryType: string, id: string): Promise<T>;
  list<T>(entryType: string): Promise<T[]>;
  delete(entryType: string, id: string): Promise<void>;
  exportAll<T>(entryType: string): Promise<T[]>;
  importAll<T>(entryType: string, entries: T[], mode: 'replace' | 'merge'): Promise<void>;
}
```

### LLD-7.2: `packages/web/src/storage/IndexedDBStorageBackend.ts`

IndexedDB-backed implementation for saved `LibraryEntry` data. Content JSON is read-only seed data served by Vite, not copied into IndexedDB. Save must cap `edit_history` to the newest 100 entries before persisting.

**Atomicity:** Each `save('libraryEntry', id, entry)` runs in one readwrite IndexedDB transaction and writes the complete `LibraryEntry`. IndexedDB transaction atomicity is the v1 atomic-save guarantee: no partial writes. Failed save/load/list/delete/import/export operations reject and map to `save_failure`, except schema-version mismatches, which map to `schema_version_mismatch`.

**Library JSON backup/share:** `exportAll('libraryEntry')` returns validated LibraryEntry objects for download as one JSON file. `importAll('libraryEntry', entries, mode)` validates all entries, checks lockstep `APP_SCHEMA_VERSION` for top-level and nested schemas, and writes in one transaction. `replace` clears existing library entries in that transaction; `merge` upserts by ID.

---

## LLD-8: SystemStatus Store

### LLD-8.1: `packages/web/src/stores/systemStatus.ts`

```typescript
export type WarningKind =
  | 'low_confidence_parse'
  | 'unresolved_parse'
  | 'no_rendering'
  | 'missing_relationship'
  | 'incomplete_toque_pattern'
  | 'export_failure'
  | 'save_failure'
  | 'ontology_load_failure'
  | 'toque_load_failure'
  | 'schema_version_mismatch'
  | 'stance_override';

export interface Warning {
  id: string; kind: WarningKind; message: string;
  severity: 'info' | 'warning' | 'error'; source: string; timestamp: number;
  metadata?: Record<string, unknown>;
}

export const useSystemStatus = create<{
  warnings: Warning[];
  addWarning: (w: Omit<Warning, 'id' | 'timestamp'>) => void;
  removeWarning: (id: string) => void;
  clearByScope: (scope: string) => void;
  clearWarnings: () => void;
}>(...);
```

Every anomaly → push Warning. WarningsPanel renders. No other warning mechanism.

**Warning lifecycle:** Each warning has a `source` field that acts as scope (e.g. `'parse'`, `'playback'`, `'export'`). When the user re-parses, call `clearByScope('parse')` before adding new parse warnings. When export completes or is cancelled, call `clearByScope('export')`. This prevents warnings from accumulating across user actions.

**Warning kind mapping:**
- `low_confidence_parse`: fuzzy match with confidence ≤ 0.70
- `unresolved_parse`: no alias match found for a span — raw text preserved, warning includes span text and input position
- `no_rendering`: move_id resolved but no rendered panels are loaded (renderer shows placeholder; rest of sequence stays visible/editable)
- `missing_relationship`: the UI expected a configured reviewed first-ship relationship for the selected rendered pair, but no RelationshipEdge exists. Do not emit this for every unrendered placeholder adjacency, and do not require `same_family` for `bencao` plus a circular kick.
- `incomplete_toque_pattern`: toque validation found structural issues
- `export_failure`: MediaRecorder or download failed
- `save_failure`: IndexedDB save/load/list/delete/export/import failed
- `ontology_load_failure`: ontology content failed fetch or Zod parse
- `toque_load_failure`: toque content failed fetch or Zod parse
- `schema_version_mismatch`: saved/imported/content data schema version does not match `APP_SCHEMA_VERSION`
- `stance_override`: explicit same-side stance override breaks default alternation

---

## LLD-9: Content File Formats

### LLD-9.1: Ontology — `content/ontology/{id}.json`

```json
{
  "schema_version": 1, "id": "ginga", "canonical_name": "Ginga",
  "display_names": { "portuguese": "Ginga", "english": "Ginga (base movement)" },
  "aliases": ["ginga", "jinga", "ginga basica", "basic ginga", "base"],
  "category": "Ginga", "style_tags": ["fundamental", "base"],
  "default_duration_beats": 4.0,
  "mechanics_summary": "Alternating base movement with weight transfer and guarded torso.",
  "entry_pose_id": "ginga_left_base", "exit_pose_id": "ginga_left_base",
  "variation_axes": {
    "canonical_id": null,
    "side": "both",
    "lineage": null,
    "skill_level": "fundamental",
    "context": "drill",
    "style": null
  },
  "lineage_tags": ["Regional", "Angola", "Contemporanea"],
  "review_status": "BuilderValidated", "has_rendering": false,
  "source_refs": [{ "source_id": "capoeira100", "source_title": "Capoeira 100", "author": "Gerard Taylor", "page": null, "section": null }]
}
```

First ship includes rendered entries for `bencao` and one selected circular kick, a parser-recognized substrate/glossary entry for `ginga` with `has_rendering: false`, plus raw-note glossary-only entries. Glossary-only entries use the same `OntologyEntrySchema`, set `has_rendering: false`, and may use `review_status: AutoExtracted` until the builder normalizes the term. If the parser resolves a glossary-only move in a sequence, playback renders a placeholder and emits `no_rendering` unless the sequence resolver consumes it as substrate state.

### LLD-9.1a: Ginga substrate — `content/substrates/ginga.json`

Ginga substrate/reference data contains the reviewed `left_forward` and `right_forward` half-stances, default alternation metadata, optional weight-change beat anchors, and source/capture provenance. It may reuse `PoseSchema` and `CanonicalPanelSchema` shapes internally, but it is not a `MoveSchema` artifact and is not loaded as a rendered move in first ship.

### LLD-9.2: Move — `content/moves/{id}.json`

Matches `MoveSchema`. 18-joint hip-local poses (array of 18 Vec3) plus `hip_world`, ≥ 3 canonical panels, `entry_stance`, `exit_stance`, `beat_anchors`, and optional post-MVP `keyframes`/`easing` segments.

First ship has four rendered Move JSON artifacts: `bencao__from_left_forward`, `bencao__from_right_forward`, plus `{selected_circular_kick}__from_left_forward` and `{selected_circular_kick}__from_right_forward`. The default selected circular kick is `queixada`; `meia_lua_de_frente` is the fallback/alternate if it is the stronger rear-view choice. If a side is created by mirroring another side during authoring, the resulting file is still reviewed independently and the reference-corpus note records `mirrored_from`; the runtime never mirrors on the fly.

### LLD-9.3: RelationshipEdge — `content/relationships/{id}.json`

Matches `RelationshipEdgeSchema`. First ship includes a small builder-reviewed relationship graph seed, but no forced relationship edge for `bencao` plus a circular kick. If `queixada` and `meia_lua_de_frente` are both selected/promoted, one builder-authored `same_family` edge is valid. Movement Studio may author connection edges between rendered and unrendered glossary nodes when rationale/source evidence is defensible.

### LLD-9.3a: SourceClip — `content/sources/source-clips/{id}.json`

Matches `SourceClipSchema`. Stores Movement Studio source metadata, local references, rights posture, move guess, camera view, quality, segment bounds, lineage tags, and notes. Large raw video files stay out of git unless a later large-file policy exists; SourceClip records can point to local-only manifests.

### LLD-9.3b: ExtractedPoseTrace — `content/sources/pose-traces/{id}.json`

Matches `ExtractedPoseTraceSchema`. Stores auditable MediaPipe draft trace data or references to trace blobs, mapped 18-joint draft poses, timestamps, confidence summary, and normalization notes. These files are draft artifacts and must not be treated as BuilderValidated movement content.

### LLD-9.4: Toque — `content/toques/{id}.json`

Matches `ToqueSchema`. Instruments with typed strokes. See design §5 for São Bento Grande de Regional.

### LLD-9.5: Reference-corpus note — `content/reference-corpus/first-ship/{id}.md`

```markdown
# Move Name
canonical_id: move_id
aliases: alias1, alias2

## Source Pointers
- Builder-owned/cleared capture file(s), angle, side, date, permission/ownership status
- Book, Author, page/section for naming/semantics only

## Canonical Points
- capture asset id, path/link/local manifest reference, angle, side, timestamp/frame, kind, rationale, exported panel id

## Mechanics Summary
Builder-authored summary.

## Canonical Source Precedence
1. Builder-owned/cleared video geometry
2. Builder-identified canonical points
3. Builder manual correction
4. Book naming/semantics
5. Historical artwork aesthetics only

## Canonical Panel Plan
- entry: starting stance derived from builder-selected canonical point; include requirements-defined panel rationale
- impact/sweep/low_point/weight_change: action panel derived from builder-selected canonical point; include requirements-defined panel rationale
- exit: recovery shape derived from builder-selected canonical point; include requirements-defined panel rationale

## Review Notes
- Record whether the rendered side passed the requirements-defined First-Ship Domain Review Rubric.

## Relationship Notes
- candidate edges to existing corpus, with source or builder rationale
```

---

## LLD-10: Movement Studio Contracts

### LLD-10.1: `tools/movement-studio/src/sourceClipStore.ts`

```typescript
export function createSourceClip(input: Omit<SourceClip, 'schema_version'>): SourceClip;
export function validateSourceClip(input: unknown): SourceClip;
```

**Behavior:** Validate SourceClip metadata with Zod before it is used by trace extraction or exported to `content/sources/source-clips/`. Preserve local URI/path/reference strings exactly as builder-entered. Do not fetch remote video URLs in first ship.

**DO NOT:** Treat `third_party_reference` clips as cleared geometry. Store large raw video blobs in JSON.

### LLD-10.2: `tools/movement-studio/src/traceExtractor.ts`

```typescript
export interface TraceExtractorOptions {
  modelAssetPath: string;
  sampleEveryMs?: number;
}

export async function extractPoseTrace(
  sourceClip: SourceClip,
  video: HTMLVideoElement | File,
  options: TraceExtractorOptions,
): Promise<ExtractedPoseTrace>;
```

**Behavior:** Run MediaPipe Pose Landmarker client-side against a local builder-supplied video file or loaded video element, sample frames deterministically according to `sampleEveryMs` when provided, map each frame through `mapMediaPipePoseToCapoeiraPose`, and return an ExtractedPoseTrace. The trace is draft evidence; it is never marked `BuilderValidated`.

**DO NOT:** Add server-side processing. Add YouTube/remote downloading. Use trace output to set ontology identity without builder review.

### LLD-10.3: `tools/movement-studio/src/jointMapper.ts`

```typescript
export interface MediaPipePoseLandmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
  presence?: number;
}

export function mapMediaPipePoseToCapoeiraPose(
  imageLandmarks: MediaPipePoseLandmark[],
  worldLandmarks?: MediaPipePoseLandmark[],
): Pose;
```

**Mapping strategy:** Direct maps: Head from nose, shoulders, elbows, wrists, hips, knees, ankles, feet. Derived joints: Hip from left/right hip midpoint, Neck from shoulders midpoint, Chest from midpoint between Hip and Neck. Convert to hip-local 18-joint pose with `joints[Hip]` at origin and `hip_world` carrying the world/frame hip placement.

**DO NOT:** Leak MediaPipe's 33-landmark ontology into MoveSchema. Drop left/right joint identity. Use MediaPipe depth as perfect mocap ground truth.

### LLD-10.4: `tools/movement-studio/src/keyframeCandidates.ts`

```typescript
export type CandidateReason =
  | 'foot_height_extremum'
  | 'hip_height_extremum'
  | 'torso_rotation_change'
  | 'direction_reversal'
  | 'stance_switch'
  | 'foot_near_ground'
  | 'joint_velocity_extremum';

export interface CandidateKeyframe {
  traceId: string;
  frameIndex: number;
  timestampMs: number;
  reasons: CandidateReason[];
  score: number;
}

export function proposeCandidateKeyframes(trace: ExtractedPoseTrace): CandidateKeyframe[];
```

**Behavior:** Suggest review points from extracted traces using simple deterministic heuristics. Multiple reasons may attach to one frame. Sort by score descending, then timestamp ascending. These are suggestions; builder-selected CanonicalPointRef remains authoritative.

### LLD-10.5: `tools/movement-studio/src/connectionEditor.ts`

```typescript
export function createRelationshipDraft(input: Omit<RelationshipEdge, 'schema_version'>): RelationshipEdge;
export function validateRelationshipDraft(input: unknown): RelationshipEdge;
```

**Behavior:** Create RelationshipEdge drafts with `review_status: 'AutoExtracted'` unless the builder explicitly marks them `BuilderValidated`. Require `kind`, `from_id`, `to_id`, non-empty `lineage_tags`, `confidence_level`, rationale/source refs when promoted, and schema validation before export.

**DO NOT:** Autogenerate trusted movement relationships from pose similarity alone. Use `same_family` when the relationship is really flow/tactic/setup.

### LLD-10.6: `tools/movement-studio/src/moveExporter.ts`

```typescript
export function exportReviewedMove(input: {
  move: Move;
  sourceClips: SourceClip[];
  traces: ExtractedPoseTrace[];
  relationships: RelationshipEdge[];
}): {
  move: Move;
  relationships: RelationshipEdge[];
};
```

**Behavior:** Validate Move JSON and RelationshipEdge JSON before writing or handing off for content commits. Move panels must use non-null `source_point_ref` for first-ship rendered content. Relationship edges must have builder rationale/source refs before `BuilderValidated`.

**DO NOT:** Write files directly in shared package code. Skip bone-length enforcement. Export raw trace blobs inside Move JSON.

---

## LLD-11: Data Flow Traces

### Trace A: User clicks Play

```
1. PlaybackControls.onClick → PlaybackEngine.play()
2. PlaybackEngine.loadSequence resolved `substrate_id`, `initial_stance`, relationship edges, and full sequence panels including `hip_world`, then called computeNormalizationBox(panelPoses, 'backFollow') → stored box
3. rAF loop: performance.now() → BeatClock.msToBeat → currentBeat
4. Notify subscribers: onBeatUpdate(beat, wallMs)
5. StickFigureRenderer: panelAt(move, activePanel) → projectPose(pose, 'backFollow', box) → renderFrame()
6. SequenceGraphEditor: highlight current MoveChip and relationship edge, if present
```

### Trace B: User types prompt and clicks Parse

```
1. PromptInput.onSubmit → parsePrompt(prompt, ontology) imported from @capoeira/shared
2. Parser:
   a. Normalize whitespace/punctuation/diacritics, preserve valid intra-alias hyphens/spaces
   b. Resolve longest matching alias spans first across normalized input
      "jinga" → ginga (fuzzy/correction substrate/glossary entry), bencao + selected circular kick aliases → canonical rendered IDs
   c. Fuzzy-match remaining unmatched spans: "jinga" → ginga (0.85), etc.
   d. Unmatched remainder → unresolvedSpan
   e. Return ParseResult with per-move confidence + unresolved spans
3. Frontend: store sequence → render ChipStrip
4. Low-confidence chips (≤ 0.70) get warning border
5. Unresolved spans → SystemStatus warning
```

---

## LLD-12: Inter-Module Dependency Map

| Module | May import from | MUST NOT import from |
|--------|----------------|---------------------|
| `packages/shared/schemas/*` | `zod` | Any other package |
| `packages/shared/engine/*` | `../schemas/*` | `packages/web` |
| `packages/shared/parser/*` | `../schemas/*` | `packages/web` |
| `packages/web/renderers/*` | `@capoeira/shared` | node fs/path |
| `packages/web/playback/*` | `@capoeira/shared` | `../renderers/*` |
| `packages/web/stores/*` | `@capoeira/shared` | `../renderers/*` |
| `packages/web/components/*` | `../stores/*`, `../renderers/*`, `../playback/*`, `@capoeira/shared` | node fs/path |
| `packages/web/storage/*` | `@capoeira/shared` | node fs/path |
| `tools/movement-studio/src/*` | `@capoeira/shared` | `packages/web`, node fs/path |

**Rule:** V1 has no backend. Shared parser/engine/schema code is imported directly from `@capoeira/shared`; content JSON is fetched as static assets; user library data stays in IndexedDB.

**Package exports:** `packages/shared/package.json` MUST expose `exports` and `types` for the public package surface. Vite workspace aliases in `packages/web` and `tools/movement-studio` resolve `@capoeira/shared` to source TypeScript during dev so cross-imports work before publishing/build packaging.

---

## Roadmap — Preserved Module Contracts

### R-LLD-1: LLM Provider Interface (Phase 2)
```typescript
export interface LLMProvider {
  readonly id: string;
  readonly model: string;
  generateStructured<T extends z.ZodType>(prompt: string, schema: T, options?: { maxRetries?: number; timeoutMs?: number }): Promise<z.infer<T>>;
}
```

### R-LLD-2: Rust Schema Types (Phase 3)
Rust `schema-types` crate with serde + schemars + ts-rs derives. Golden-vector CI.

### R-LLD-3: WASM Engine Adapters (Phase 3)
motionWasm.ts / rhythmWasm.ts loading compiled Rust WASM. Tolerance: 1e-6 / 1e-9.

### R-LLD-4: Audio Layer (Phase 5)
AudioBackend interface. SynthAudioBackend with per-instrument recipes. 100ms pre-scheduling.

### R-LLD-5: MovementCritiqueModel Output (Phase 6)
Structured critique JSON: findings with severity, domain_area, beat_range, affected_joints, confidence, suggested_revision.
