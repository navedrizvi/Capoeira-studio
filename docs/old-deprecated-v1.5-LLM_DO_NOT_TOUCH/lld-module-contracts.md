# Low-Level Design — Module Contracts (v2)

> **Audience:** Implementation agents working from task packets.
> **Purpose:** File-by-file contracts so every module connects correctly.
> **Authority:** Subordinate to design.md and requirements.md. If conflict, those win.
> **Architecture:** TypeScript-only. No Rust, no WASM, no compiled-language boundary.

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
  keyframes: z.array(KeyframeSchema).min(2),
  entry_pose: PoseSchema,
  exit_pose: PoseSchema,
  entry_stance: StanceSideSchema,
  exit_stance: StanceSideSchema,
  beat_anchors: z.array(BeatAnchorSchema).min(1),
  easing: z.array(EasingSegmentSchema).default([]),
}).superRefine((move, ctx) => {
  const keyframeBeats = new Set(move.keyframes.map((k) => k.beat_offset));
  for (const anchor of move.beat_anchors) {
    if (anchor.beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'beat anchor exceeds duration_beats' });
    if (!anchor.allow_interpolated && !keyframeBeats.has(anchor.beat)) ctx.addIssue({ code: 'custom', message: 'beat anchor must land on a keyframe' });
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
export type StanceSide = z.infer<typeof StanceSideSchema>;
export type Move = z.infer<typeof MoveSchema>;
```

**Pose enforcement:** `joints` is `.length(18)`. Zod rejects length ≠ 18 at parse time. Joint identity is array index — no `id` field. Joint coordinates are hip-local and `joints[Hip]` must remain local origin. `hip_world` is the world-frame Hip position used for grounded rendering.

**Move semantic validation:** `beat_anchors[*].beat <= duration_beats`; anchors must land on a keyframe unless `allow_interpolated` is true; easing segments are bounded, monotonic, and non-overlapping. Gaps in easing coverage are allowed and fall back to linear interpolation.

**DO NOT:** Add an `id` field to individual joints. Use unbounded arrays. Drop `hip_world`. Add types not in design §3.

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
  initial_stance: StanceSideSchema.default('left_forward'),
  moves: z.array(MoveRefSchema),
});

export type MoveRef = z.infer<typeof MoveRefSchema>;
export type Sequence = z.infer<typeof SequenceSchema>;
```

**v1:** `mode` is always `'solo'`. `initial_stance` is the first side for derived stance alternation when MoveRefs have `stance_side: null`; omitted data defaults to `left_forward`. No `p2_moves`, no `sync_blocks`.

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
  variation_of: z.string().nullable(),
  known_variations: z.array(z.string()).default([]),
  lineage_tags: z.array(z.string()).min(1),
  review_status: z.enum(['AutoExtracted', 'BuilderValidated']),
  has_animation: z.boolean(),
  source_refs: z.array(z.object({
    source_id: z.string(), source_title: z.string(), author: z.string(),
    page: z.string().nullable(), section: z.string().nullable(),
  })),
});

export type OntologyEntry = z.infer<typeof OntologyEntrySchema>;
```

**Review-status enforcement:** v1 content loading rejects `has_animation: true` entries unless `review_status` is `BuilderValidated`. `AutoExtracted` entries may be loaded only as unanimated placeholders.

**Alias vs. variation policy:** `aliases` are true synonyms / parser spellings for this canonical ID. `known_variations` records related but distinct forms that should not parse to this move unless the builder later promotes them to aliases from correction data.

**Lineage note:** v1 content follows the builder's school practice, a Regional/contemporânea blend. The product is variant-aware from day one: use `lineage_tags`, `known_variations`, and source refs to preserve Regional, Angola, and contemporânea differences without treating one school as the only canonical form. Raw-note glossary entries should preserve school-specific context where the builder knows it.

### LLD-1.6: Schema version policy

`APP_SCHEMA_VERSION` is lockstep for v1. Every persisted/content schema uses `z.literal(APP_SCHEMA_VERSION)`. Content load, library load, and library import must reject any top-level or nested schema-version mismatch and surface `schema_version_mismatch`. No auto-migration ships in first ship.

---

## LLD-2: Motion Engine (TypeScript)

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

**Tangent estimation:** Catmull-Rom from surrounding keyframes. Epsilon guard: denominator < 1e-9 → throw error.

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
- Move preview: `computeNormalizationBox` with all keyframe poses of the previewed move, using world-space extents from `hip_world + joints`.
- Sequence playback/export: `computeNormalizationBox` with representative poses sampled across the full sequence, using one shared world-space box for the whole session.
- The same box instance is reused for every `projectPose` call within that session.
- Preview, playback, and export MUST use identical sampling policy and normalization logic for the same loaded artifact. Recomputing the box for export is allowed only if the resulting framing is equivalent to preview/playback.
- The box MUST NOT be computed from each pose independently; first-ship ginga/kicks and later low movements rely on shared vertical scale to show level changes and groundedness.

**DO NOT:** Use full 3D projection matrix. Return pixel coordinates. Normalize independently per frame. Recompute the box per frame. Hide mutable normalization state inside the module.

### LLD-2.5: `packages/shared/src/engine/motion.ts`

```typescript
export function poseAt(move: Move, beatOffset: number): Pose;
export function sequencePoses(moves: Move[], beatRange: [number, number], sampleRate: number): Array<[number, Pose]>;
```

**`poseAt` step by step:**
1. Validate: `0 <= beatOffset <= move.duration_beats`. Else throw.
2. Validate: `move.keyframes.length >= 2`. Else throw.
3. Find bracketing keyframes.
4. Exact match → return pose after `enforceBoneLengths`.
5. Compute normalized `t`.
6. For each of 18 hip-local joints: `cubicHermiteInterpolate` with estimated tangents.
7. Interpolate `hip_world` with the same local `t`.
8. Assemble Pose.
9. `enforceBoneLengths` on hip-local joints only; preserve/interpolate `hip_world`.
10. Return.

**`sequencePoses`:** Cumulative beat offsets. Sample at rate. Boundary blending: linear interpolation over 0.25 beats + `enforceBoneLengths`.

**GINGA STANCE STATE:** V1 defines two canonical ginga half-stances, `left_forward` and `right_forward`, in `content/moves/ginga.json`, while `paralela` is schema-supported for neutral/even-foot entries without first-ship authored content. Every Sequence declares `initial_stance` with default `left_forward`. Every Move declares `entry_stance`, `exit_stance`, `entry_pose`, and `exit_pose`. Sequence playback derives stance alternation from `initial_stance` for MoveRefs with `stance_side: null`; explicit same-side/switch modifiers may set `stance_side`. Explicit consecutive same-side execution is allowed but surfaces a `stance_override` warning.

First-ship selected kicks are stored as side-specific Move JSONs named by convention: `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. The sequence resolver uses `MoveRef.stance_side` plus default alternation to pick the side-specific Move. Runtime mirroring is not supported in first ship; mirrored drafts must be exported as reviewed side-specific Move JSON and documented in the corpus note.

Boundary blending connects the previous move's exit half-stance to the next move's entry half-stance over 0.25 beats. This keeps transitions bounded without flattening real ginga into one static pose.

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
  | 'no_animation'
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
- `no_animation`: move_id resolved but no Move JSON loaded (renderer shows placeholder; rest of sequence stays visible/editable)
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
  "variation_of": null,
  "known_variations": [],
  "lineage_tags": ["Regional", "Angola", "Contemporanea"],
  "review_status": "BuilderValidated", "has_animation": true,
  "source_refs": [{ "source_id": "capoeira100", "source_title": "Capoeira 100", "author": "Gerard Taylor", "page": null, "section": null }]
}
```

First ship includes animated entries for `ginga` and the two selected kicks plus raw-note glossary-only entries. Glossary-only entries use the same `OntologyEntrySchema`, set `has_animation: false`, and may use `review_status: AutoExtracted` until the builder normalizes the term. If the parser resolves a glossary-only move in a sequence, playback renders a placeholder and emits `no_animation`.

### LLD-9.2: Move — `content/moves/{id}.json`

Matches `MoveSchema`. 18-joint hip-local poses (array of 18 Vec3) plus `hip_world`, ≥ 2 keyframes, `entry_stance`, `exit_stance`, `beat_anchors`, and optional `easing` segments.

First ship has five Move JSON artifacts: `ginga`, plus two side-specific artifacts for each selected kick. Side-specific kick IDs use `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. If a side is created by mirroring another side during authoring, the resulting file is still reviewed independently and the reference-corpus note records `mirrored_from`; the runtime never mirrors on the fly.

### LLD-9.3: Toque — `content/toques/{id}.json`

Matches `ToqueSchema`. Instruments with typed strokes. See design §5 for São Bento Grande de Regional.

### LLD-9.4: Reference-corpus note — `content/reference-corpus/first-ship/{id}.md`

```markdown
# Move Name
canonical_id: move_id
aliases: alias1, alias2

## Source Pointers
- Book, Author, page/section

## Mechanics Summary
Builder-authored summary.

## Keyframe Plan
- beat 0.0: entry stance
- beat 1.0: midpoint
- beat 2.0: exit pose
```

---

## LLD-10: Data Flow Traces

### Trace A: User clicks Play

```
1. PlaybackControls.onClick → PlaybackEngine.play()
2. PlaybackEngine.loadSequence resolved `initial_stance`, sampled full sequence poses including `hip_world`, and called computeNormalizationBox(sampledPoses, 'backFollow') → stored box
3. rAF loop: performance.now() → BeatClock.msToBeat → currentBeat
4. Notify subscribers: onBeatUpdate(beat, wallMs)
5. StickFigureRenderer: poseAt(move, localBeat) → projectPose(pose, 'backFollow', box) → renderFrame()
6. SequenceEditor: highlight current MoveChip
```

### Trace B: User types prompt and clicks Parse

```
1. PromptInput.onSubmit → parsePrompt(prompt, ontology) imported from @capoeira/shared
2. Parser:
   a. Normalize whitespace/punctuation/diacritics, preserve valid intra-alias hyphens/spaces
   b. Resolve longest matching alias spans first across normalized input
      "jinga" → ginga (fuzzy/correction), selected kick aliases → canonical kick IDs
   c. Fuzzy-match remaining unmatched spans: "jinga" → ginga (0.85), etc.
   d. Unmatched remainder → unresolvedSpan
   e. Return ParseResult with per-move confidence + unresolved spans
3. Frontend: store sequence → render ChipStrip
4. Low-confidence chips (≤ 0.70) get warning border
5. Unresolved spans → SystemStatus warning
```

---

## LLD-11: Inter-Module Dependency Map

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
| `tools/pose-extractor/src/*` | `@capoeira/shared` | `packages/web`, node fs/path |

**Rule:** V1 has no backend. Shared parser/engine/schema code is imported directly from `@capoeira/shared`; content JSON is fetched as static assets; user library data stays in IndexedDB.

**Package exports:** `packages/shared/package.json` MUST expose `exports` and `types` for the public package surface. Vite workspace aliases in `packages/web` and `tools/pose-extractor` resolve `@capoeira/shared` to source TypeScript during dev so cross-imports work before publishing/build packaging.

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
