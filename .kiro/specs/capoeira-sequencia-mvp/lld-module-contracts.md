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

export const PoseSchema = z.object({
  schema_version: z.number().int().positive(),
  joints: z.array(Vec3Schema).length(18),
});

export const KeyframeSchema = z.object({
  beat_offset: z.number().nonnegative(),
  pose: PoseSchema,
});

export const MoveSchema = z.object({
  schema_version: z.number().int().positive(),
  id: z.string().min(1),
  canonical_name: z.string().min(1),
  duration_beats: z.number().positive(),
  keyframes: z.array(KeyframeSchema).min(2),
  entry_pose: PoseSchema,
  exit_pose: PoseSchema,
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type Pose = z.infer<typeof PoseSchema>;
export type Keyframe = z.infer<typeof KeyframeSchema>;
export type Move = z.infer<typeof MoveSchema>;
```

**Pose enforcement:** `joints` is `.length(18)`. Zod rejects length ≠ 18 at parse time. Joint identity is array index — no `id` field.

**DO NOT:** Add an `id` field to individual joints. Use unbounded arrays. Add types not in design §3.

**Verification:** `npm test -w packages/shared -- --run`

### LLD-1.2: `packages/shared/src/schemas/rhythm.ts`

```typescript
export const AtabaqueStrokeSchema = z.enum(['open', 'slap', 'bass', 'muted']);
export const BerimbauStrokeSchema = z.enum(['dobrao', 'solta', 'presa', 'caxixi']);
export const PandeiroStrokeSchema = z.enum(['open', 'slap', 'thumb_roll']);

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
  schema_version: z.number().int().positive(),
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

### LLD-1.3: `packages/shared/src/schemas/sequence.ts`

```typescript
export const MoveRefSchema = z.object({
  move_id: z.string().min(1),
  confidence: z.number().min(0).max(1),
  alternatives: z.array(z.object({ move_id: z.string(), confidence: z.number(), rationale: z.string().nullable() })),
  annotations: z.array(z.string()),
});

export const SequenceSchema = z.object({
  schema_version: z.number().int().positive(),
  mode: z.literal('solo'),
  toque_id: z.string(),
  tempo_bpm: z.number().int().positive(),
  moves: z.array(MoveRefSchema),
});

export type MoveRef = z.infer<typeof MoveRefSchema>;
export type Sequence = z.infer<typeof SequenceSchema>;
```

**v1:** `mode` is always `'solo'`. No `p2_moves`, no `sync_blocks`.

### LLD-1.4: `packages/shared/src/schemas/library.ts`

```typescript
export const LibraryEntrySchema = z.object({
  schema_version: z.number().int().positive(),
  id: z.string().min(1),
  name: z.string(),
  tags: z.array(z.string()),
  notes: z.string(),
  original_prompt: z.string(),
  sequence: SequenceSchema,
  edit_history: z.array(z.object({
    timestamp: z.string(),
    action: z.enum(['swap', 'reorder', 'delete', 'insert']),
    position: z.number().int().nonnegative(),
    old_move_id: z.string().nullable(),
    new_move_id: z.string().nullable(),
  })),
  created_at: z.string(),
  updated_at: z.string(),
});

export type LibraryEntry = z.infer<typeof LibraryEntrySchema>;
```

**v1:** `notes` is `string`. No NoteType, no TimestampedNote, no SessionNote.

### LLD-1.5: `packages/shared/src/schemas/ontology.ts`

```typescript
export const OntologyEntrySchema = z.object({
  schema_version: z.number().int().positive(),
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
  lineage_tags: z.array(z.string()),
  review_status: z.enum(['AutoExtracted', 'BuilderValidated']),
  has_animation: z.boolean(),
  source_refs: z.array(z.object({
    source_id: z.string(), source_title: z.string(), author: z.string(),
    page: z.string().nullable(), section: z.string().nullable(),
  })),
});

export type OntologyEntry = z.infer<typeof OntologyEntrySchema>;
```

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

export const BONE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 9],
  [1, 3], [1, 4], [3, 5], [4, 6], [5, 7], [6, 8],
  [9, 10], [9, 11], [10, 12], [11, 13], [12, 14], [13, 15], [14, 16], [15, 17],
];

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
 * The box includes 10% padding on all sides.
 */
export function computeNormalizationBox(poses: Pose[], camera: CameraAngle): BoundingBox;

/**
 * Project a single pose using a precomputed normalization box.
 * The box MUST come from computeNormalizationBox — do not recompute per frame.
 */
export function projectPose(pose: Pose, camera: CameraAngle, box: BoundingBox): ProjectedPose;
```

**BackFollow:** X = `joint.x + 0.15 * joint.z`, Y = `1.0 - joint.y`. Normalize to [0,1] using the precomputed `BoundingBox` with 10% padding.

**Normalization lifecycle:**
- Move preview: `computeNormalizationBox` with all keyframe poses of the previewed move.
- Sequence playback/export: `computeNormalizationBox` with representative poses sampled across the full sequence.
- The same box instance is reused for every `projectPose` call within that session.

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
6. For each of 18 joints: `cubicHermiteInterpolate` with estimated tangents.
7. Assemble Pose.
8. `enforceBoneLengths`.
9. Return.

**`sequencePoses`:** Cumulative beat offsets. Sample at rate. Boundary blending: linear interpolation over 0.25 beats + `enforceBoneLengths`.

**DETERMINISM:** No mutable state, no randomness, no `Date.now()`.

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

**Allowed notes:** atabaque: open/slap/bass/muted. berimbau: dobrao/solta/presa/caxixi. pandeiro: open/slap/thumb_roll.

**BeatClock is the ONLY timing math.** `beatToMs(b) = b * (60000 / tempoBpm)`. Round-trip within 1e-9.

---

## LLD-4: Deterministic Parser

### LLD-4.1: `apps/api/src/parser/aliasResolver.ts`

```typescript
export function levenshteinDistance(a: string, b: string): number;

export interface AliasMatch {
  canonicalId: string;
  confidence: number;
  matchedAlias: string;
}

export function resolveAlias(token: string, ontology: Map<string, OntologyEntry>): AliasMatch | null;
```

**`resolveAlias`:**
1. Lowercase token.
2. For each OntologyEntry, check each alias (lowercased): exact match → confidence 1.0.
3. If no exact: compute Levenshtein to each alias. Best distance ≤ 2 → confidence `1.0 - (distance * 0.15)`.
4. No match → return null.

**Tie-break rules (deterministic ordering when multiple candidates score equally):**
1. Exact match beats fuzzy match.
2. Longer exact alias span beats shorter (multi-word alias wins over single-word).
3. Lower edit distance beats higher.
4. Longer alias string beats shorter (more specific alias preferred).
5. Lexicographically earlier canonical ID wins as final tiebreaker.

These rules ensure parser output is stable regardless of ontology file load order.

UI warning styling treats confidence `<= 0.70` as low-confidence so the weakest accepted fuzzy matches are surfaced.

### LLD-4.2: `apps/api/src/parser/fuzzyParser.ts`

```typescript
export interface ParseResult {
  sequence: Sequence;
  unresolvedSpans: Array<{ text: string; startIndex: number; endIndex: number }>;
  parseMetadata: { latencyMs: number };
}

export function parsePrompt(prompt: string, ontology: Map<string, OntologyEntry>): ParseResult;
```

**Step by step:**
1. Empty/whitespace → throw `{ code: 'empty_prompt', status: 400 }`.
2. Normalize: collapse whitespace, trim.
3. Normalize separators (comma, slash, arrow words, newlines) into boundary candidates, but preserve hyphens/spaces that may belong to valid aliases. Resolve the longest alias spans first across the normalized token stream before fuzzy fallback on unmatched spans.
4. For each token: `resolveAlias`. Matched → MoveRef. Unmatched → unresolvedSpan.

**Ontology load order:** Sort ontology entries by canonical ID (lexicographic ascending) before building the alias map. This makes parser tie behavior stable and diff reviews cleaner.

**DO NOT:** Blindly split on `-` before alias matching.
**DO NOT:** Reduce parsing to one-token-at-a-time matching when a multi-token alias exists.
5. Assemble Sequence: `mode: 'solo'`, `toque_id: 'sao_bento_grande_regional'`, `tempo_bpm: 80`.
6. Return. No timeout, no retries, no network. Synchronous.

**DO NOT:** Import LLMProvider. Add async. Add network calls.

### LLD-4.3: `apps/api/src/routes/parse.ts`

```typescript
parseRoute.post('/parse', async (c) => {
  // 1. Parse body: { prompt: string }
  // 2. Call parsePrompt (synchronous)
  // 3. Return 200 with ParseResult
  // empty_prompt → 400
});

Returned `ParseResult` must preserve unresolved spans and per-move confidence so the frontend can surface low-confidence and unresolved-parse warnings via the single warning path.
```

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

### LLD-7.1: `apps/api/src/storage/StorageBackend.ts`

```typescript
export interface StorageBackend {
  save(entryType: string, id: string, data: unknown): Promise<void>;
  load<T>(entryType: string, id: string): Promise<T>;
  list<T>(entryType: string): Promise<T[]>;
  delete(entryType: string, id: string): Promise<void>;
}
```

### LLD-7.2: `apps/api/src/storage/LocalJsonStorageBackend.ts`

Atomic save: mkdir → write to `${path}.tmp` → `fs.rename(tmp, path)`.

---

## LLD-8: SystemStatus Store

### LLD-8.1: `packages/web/src/stores/systemStatus.ts`

```typescript
export type WarningKind = 'low_confidence_parse' | 'unresolved_parse' | 'no_animation' | 'incomplete_toque_pattern' | 'export_failure';

export interface Warning {
  id: string; kind: WarningKind; message: string;
  severity: 'info' | 'warning' | 'error'; source: string; timestamp: number;
  metadata?: Record<string, unknown>;
}

export const useSystemStatus = create<{
  warnings: Warning[];
  addWarning: (w: Omit<Warning, 'id' | 'timestamp'>) => void;
  removeWarning: (id: string) => void;
  clearWarnings: () => void;
}>(...);
```

Every anomaly → push Warning. WarningsPanel renders. No other warning mechanism.

**Warning kind mapping:**
- `low_confidence_parse`: fuzzy match with confidence ≤ 0.70
- `unresolved_parse`: no alias match found for a span — raw text preserved, warning includes span text and input position
- `no_animation`: move_id resolved but no Move JSON loaded (renderer shows placeholder; rest of sequence stays visible/editable)
- `incomplete_toque_pattern`: toque validation found structural issues
- `export_failure`: MediaRecorder or download failed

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
  "lineage_tags": ["Regional", "Angola", "Contemporanea"],
  "review_status": "BuilderValidated", "has_animation": true,
  "source_refs": [{ "source_id": "capoeira100", "source_title": "Capoeira 100", "author": "Gerard Taylor", "page": null, "section": null }]
}
```

### LLD-9.2: Move — `content/moves/{id}.json`

Matches `MoveSchema`. 18-joint poses (array of 18 Vec3), ≥ 2 keyframes.

### LLD-9.3: Toque — `content/toques/{id}.json`

Matches `ToqueSchema`. Instruments with typed strokes. See design §5 for São Bento Grande Regional.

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
2. PlaybackEngine.loadSequence already called computeNormalizationBox(sampledPoses, 'backFollow') → stored box
3. rAF loop: performance.now() → BeatClock.msToBeat → currentBeat
4. Notify subscribers: onBeatUpdate(beat, wallMs)
5. StickFigureRenderer: poseAt(move, localBeat) → projectPose(pose, 'backFollow', box) → renderFrame()
6. SequenceEditor: highlight current MoveChip
```

### Trace B: User types prompt and clicks Parse

```
1. PromptInput.onSubmit → POST /parse { prompt }
2. Server: parsePrompt(prompt, ontology)
   a. Normalize whitespace/punctuation, preserve valid intra-alias hyphens/spaces
   b. Resolve longest matching alias spans first across normalized input
      "mi-lua compasso" → meia_lua_de_compasso (0.85), "armada" → armada (1.0)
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
| `packages/shared/engine/*` | `../schemas/*` | `packages/web`, `apps/api` |
| `packages/web/renderers/*` | `@capoeira/shared` | `apps/api`, node fs/path |
| `packages/web/playback/*` | `@capoeira/shared` | `apps/api`, `../renderers/*` |
| `packages/web/stores/*` | `@capoeira/shared` | `apps/api`, `../renderers/*` |
| `packages/web/components/*` | `../stores/*`, `../renderers/*`, `../playback/*`, `@capoeira/shared` | `apps/api` directly |
| `apps/api/parser/*` | `@capoeira/shared` | `packages/web` |
| `apps/api/storage/*` | `@capoeira/shared` | `packages/web` |
| `apps/api/routes/*` | `../parser/*`, `../storage/*`, `@capoeira/shared` | `packages/web` |

**Rule:** Frontend ↔ backend ONLY via HTTP fetch. No direct imports.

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
