# Design Document — Capoeira Sequencia MVP (v2)

## 0. Overview

The Capoeira Sequencia MVP is a local-first TypeScript application that takes a capoeirista's messy freeform class notes, parses them into structured move sequences via deterministic fuzzy matching, renders them as beat-correct stick-figure animation from a behind-the-mestre camera, lets the user iterate chip-by-chip, saves to a personal library, and exports shareable video clips.

**First shippable MVP:** solo mode, one behind-the-mestre/backshot camera, São Bento Grande de Regional, `ginga` plus two builder-selected basic kicks authored on both sides, plus a raw-note glossary/ontology seed for the rest of the recognizable moves in `docs/raw-notes-input.md` as unanimated entries. Deterministic parser, graphics-first playback with a minimal beat cue, local save/load, one notes field, Chrome silent WebM video export with tempo override. Planning budget is ~30–50 builder-days. Additional animated moves are chosen after the first loop proves useful.

### Architecture

**TypeScript-only for v1.** No Rust, no WASM, no compiled-language boundary.

- **`packages/shared`** — Zod schemas (single source of truth), TypeScript motion engine, rhythm engine, deterministic parser, shared types
- **`packages/web`** — React + Vite frontend, Canvas renderer, PlaybackEngine, Sequence Editor, stores, IndexedDB storage
- **`tools/pose-extractor`** — Standalone Vite app (internal builder tool, not user-facing). Launched with `npm run dev -w tools/pose-extractor`. Has its own `package.json` registered as an npm workspace.
- **`content/`** — Flat JSON: ontology, moves, toques, reference-corpus notes. Served as static assets by Vite in dev and build.

`packages/shared/package.json` uses explicit `exports` and `types` fields. During development, `packages/web` and `tools/pose-extractor` resolve source TypeScript through Vite workspace aliases so shared schema/engine/parser imports work consistently across dev server and build.

### Design Principles

1. **Shortest path to proving the product.** One move, one toque, one view, end-to-end. Phase 0.5 ginga-in-browser proof before UI work; the proof now includes both ginga half-stances, default alternation, and boundary blending.
2. **Local-first, offline-first.** One terminal tab (web) plus optionally a second for the pose-extractor tool. No cloud, no LLM dependency, no backend process. **First-ship operating model:** the delivered artifact is a localhost builder-operated MVP — the user runs `npm run dev -w packages/web` (port 5173) and opens Chrome. Parser runs in-browser as a direct import from `@capoeira/shared`. Content JSON is served as static assets by Vite. Library storage uses IndexedDB (Chrome-scoped, which matches the Chrome-only first-ship target). The internal pose-extractor tool is a separate Vite app launched with `npm run dev -w tools/pose-extractor` (port 5174) when the builder needs to author move content. No packaged desktop shell, no hosted deployment, no installer, no Node backend. Practitioners who use this are technically comfortable with a terminal; first ship is not a general consumer-facing package.
3. **Zod is the single source of truth.** All data contracts defined as Zod schemas. Types via `z.infer`. No generated files.
4. **Deterministic parser.** Fuzzy match against aliases. Zero latency, offline, no provider dependency.
5. **No silent fallback.** Every uncertainty surfaces through SystemStatus store → WarningsPanel.
6. **Builder is the semantic authority.** Books enrich, never override.
7. **BeatClock is the single timing source.** One clock per playback session.
8. **Human review is load-bearing.** Every first-ship move passes the Gold Regional Standard rubric.
9. **Variant-aware from day one.** First ship follows the builder's school practice, which blends Regional and contemporânea vocabulary. Lineage tags and `known_variations` record differences without turning the app into a lineage purity contest. Long term, the glossary should show shared vocabulary across Regional, Angola, and contemporânea as those variants are added.

### Success Criterion

A practitioner types a solo sequencia → sees parsed sequence within 500ms → plays behind-the-mestre stick-figure animation with first frame < 1s → corrects chip-by-chip → saves with notes → reopens a week later → exports silent WebM video in Chrome (optionally at a different tempo, with estimated duration shown before export).

This is an end-to-end UX target. Parser-core execution remains budgeted separately under `< 10ms`.

---

## 1. System Topology

```mermaid
graph TB
    subgraph Browser["Browser (React + Vite)"]
        UI[React UI Layer]
        SE[Sequence Editor]
        BFV[Behind-Mestre View]
        SFR[StickFigureRenderer]
        PE[Playback Engine]
        ME[Motion Engine TS]
        RE[Rhythm Engine TS]
        BC[BeatClock]
        MBC[MinimalBeatCue]
        Parser[Deterministic Parser]
        IDB[IndexedDB Storage]
        SS[SystemStatus store]
        WP[WarningsPanel]

        UI --> SE
        UI --> BFV
        UI --> WP
        BFV --> SFR
        PE --> BFV
        PE --> SE
        PE --> BC
        PE --> MBC
        BFV --> ME
        SE --> ME
        SE --> SS
        BFV --> SS
        SS --> WP
        UI --> Parser
        UI --> IDB
    end

    subgraph Shared["packages/shared"]
        ZOD[Zod Schemas]
        ME_MOD[Motion Engine Module]
        RE_MOD[Rhythm Engine Module]
        P_MOD[Parser Module]
    end

    subgraph Content["Content (static JSON via Vite)"]
        ONT[Ontology: ginga + 2 kicks + glossary seed]
        MOV[Move Library]
        TQ[Toque: SBG de Regional]
        REF[Reference Corpus Notes]
    end

    ZOD --> UI
    ME_MOD --> ME
    RE_MOD --> RE
    P_MOD --> Parser
    Parser --> ONT
    UI -.->|fetch static JSON| Content
```

### Component Boundaries

| # | Boundary | Contract |
|---|---|---|
| 1 | Schema | Zod schemas in `packages/shared` → `z.infer` types everywhere |
| 2 | Engine | TS modules in `packages/shared` → imported by web directly |
| 3 | Parser | TS module in `packages/shared` → imported by web directly. No HTTP. |
| 4 | Renderer | `Renderer.init/renderFrame/resize/dispose` interface |
| 5 | Storage | `save/load/list/delete/export/import` via StorageBackend interface (IndexedDB in v1) |
| 6 | Content | Static JSON in `content/` → fetched via Vite static serving or build-time import |

### Runtime Processes (local dev)

| Process | Command | Port |
|---|---|---|
| Web | `npm run dev -w packages/web` | 5173 |
| Pose Extractor | `npm run dev -w tools/pose-extractor` | 5174 |

---

## 2. Repository Layout

```text
capoeira/
├── package.json                      # npm workspaces root (workspaces: packages/shared, packages/web, tools/pose-extractor)
├── justfile
├── .env.example
├── .gitignore
├── packages/
│   ├── shared/                       # Zod schemas + engine modules + parser
│   │   ├── package.json                # exports/types fields; Vite aliases source TS in dev
│   │   └── src/
│   │       ├── schemas/              # skeleton.ts, ontology.ts, rhythm.ts, sequence.ts, library.ts
│   │       ├── engine/               # motion.ts, rhythm.ts, bones.ts, interpolate.ts, project.ts, constants.ts
│   │       ├── parser/               # fuzzyParser.ts, aliasResolver.ts
│   │       └── index.ts
│   └── web/                          # React + Vite (single-process app, no backend)
│       └── src/
│           ├── components/           # SequenceEditor, PlaybackControls, ExportDialog (tempo override), PromptInput, WarningsPanel
│           ├── renderers/            # types.ts, StickFigureRenderer.ts
│           ├── playback/             # PlaybackEngine.ts
│           ├── storage/              # StorageBackend.ts, IndexedDBStorageBackend.ts
│           ├── stores/               # systemStatus.ts, sequence.ts, ui.ts
│           └── App.tsx
├── content/                          # Static JSON, served by Vite dev server
│   ├── ontology/*.json
│   ├── moves/*.json
│   ├── toques/*.json
│   ├── reference-corpus/first-ship/*.md
│   ├── parser-fixtures/correction-seed.json
│   └── seeds/library/*.json             # 1-2 builder-authored example LibraryEntry seeds
├── .local/                           # gitignored user state (exports only; library is in IndexedDB)
│   └── exports/                       # WebM and library JSON backups
├── tools/
│   └── pose-extractor/              # Standalone Vite app — internal builder tool, not user-facing
│       ├── package.json             # npm workspace package; deps: vite, @mediapipe/tasks-vision, @capoeira/shared
│       ├── vite.config.ts           # Vite config, dev server on port 5174
│       ├── index.html               # Vite entry point
│       ├── tsconfig.json
│       └── src/
│           ├── main.ts              # Vite app entry
│           ├── jointMapper.ts        # MediaPipe 33 → Capoeira 18
│           ├── posePreview.ts        # Canvas overlay + keyframe selection
│           └── moveExporter.ts       # Export to Move JSON
└── tests/
```

---

## 3. Zod Schema Types

Single source of truth. All types derived via `z.infer`.

```typescript
// packages/shared/src/schemas/skeleton.ts
import { z } from 'zod';

export const Vec3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() });
export const APP_SCHEMA_VERSION = 1;

/** 18 joints. Index = identity. See JOINT_NAMES constant. */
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
  // Semantic validation: anchors and easing must make musical/engine sense.
  const keyframeBeats = new Set(move.keyframes.map((k) => k.beat_offset));
  for (const anchor of move.beat_anchors) {
    if (anchor.beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'beat anchor exceeds duration' });
    if (!anchor.allow_interpolated && !keyframeBeats.has(anchor.beat)) ctx.addIssue({ code: 'custom', message: 'beat anchor must land on a keyframe' });
  }
  const segments = [...move.easing].sort((a, b) => a.start_beat - b.start_beat);
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i];
    if (s.start_beat >= s.end_beat || s.end_beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'invalid easing segment bounds' });
    if (i > 0 && s.start_beat < segments[i - 1].end_beat) ctx.addIssue({ code: 'custom', message: 'overlapping easing segments' });
  }
});

export type Vec3 = z.infer<typeof Vec3Schema>;
export type Pose = z.infer<typeof PoseSchema>;
export type Keyframe = z.infer<typeof KeyframeSchema>;
export type StanceSide = z.infer<typeof StanceSideSchema>;
export type Move = z.infer<typeof MoveSchema>;
```

```typescript
// packages/shared/src/schemas/rhythm.ts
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
  tempo: z.object({
    min_bpm: z.number().int().positive(),
    default_bpm: z.number().int().positive(),
    max_bpm: z.number().int().positive(),
  }),
  meter: z.object({
    beats_per_bar: z.number().int().positive(),
    subdivisions: z.number().int().positive(),
  }),
  instruments: z.object({
    atabaque: ToqueInstrumentPatternSchema,
    berimbau: ToqueInstrumentPatternSchema,
    pandeiro: ToqueInstrumentPatternSchema,
  }),
  cultural_notes: z.string().nullable(),
});
```

```typescript
// packages/shared/src/schemas/sequence.ts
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
  stance_side: StanceSideSchema.nullable(), // null means derive from sequence alternation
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
```

```typescript
// packages/shared/src/schemas/library.ts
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
    old_props: EditableMoveRefPropsSchema.nullable(),
    new_props: EditableMoveRefPropsSchema.nullable(),
  })),
  created_at: z.string(),
  updated_at: z.string(),
});
```

```typescript
// packages/shared/src/schemas/ontology.ts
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
```

---

## 4. Motion Engine (TypeScript)

Pure TypeScript module in `packages/shared/src/engine/motion.ts`.

### 18-Joint Skeleton Constants

```typescript
// packages/shared/src/engine/constants.ts
export const JOINT_NAMES = [
  'Head', 'Neck', 'Chest',
  'LeftShoulder', 'RightShoulder', 'LeftElbow', 'RightElbow', 'LeftWrist', 'RightWrist',
  'Hip', 'LeftHip', 'RightHip', 'LeftKnee', 'RightKnee', 'LeftAnkle', 'RightAnkle',
  'LeftFoot', 'RightFoot',
] as const;

export const JOINT_COUNT = 18;

/** 17 bone segments as [parentIndex, childIndex] pairs. */
export const BONE_CONNECTIONS = [
  [0, 1], [1, 2], [2, 9],       // Head→Neck→Chest→Hip
  [1, 3], [1, 4],               // Neck→Shoulders
  [3, 5], [4, 6],               // Shoulders→Elbows
  [5, 7], [6, 8],               // Elbows→Wrists
  [9, 10], [9, 11],             // Hip→Hips
  [10, 12], [11, 13],           // Hips→Knees
  [12, 14], [13, 15],           // Knees→Ankles
  [14, 16], [15, 17],           // Ankles→Feet
] as const;
```

Canonical bone lengths in `CANONICAL_BONE_LENGTHS` Map. See LLD for exact values.

### Interpolation

Cubic Hermite spline. `h00*p0 + h10*m0 + h01*p1 + h11*m1`. Catmull-Rom tangents. Epsilon guard < 1e-9.

### Canonical Base Pose and Move Transitions

**V1 ginga stance model.** Ginga is not one pose; it is an alternating two-half base. V1 defines three stance labels: `left_forward`, `right_forward`, and `paralela`. The first-ship authored moves may use only the two ginga half-stances, but `paralela` is included now for neutral/even-foot entries without a later schema churn. Every Sequence has `initial_stance` (default `left_forward`). Every Move declares `entry_stance` and `exit_stance`, and every MoveRef may carry `stance_side` when the user explicitly requests same-side or switched-side execution. If `stance_side` is null, sequence playback alternates ginga side from the sequence's initial side when the sequence is moving through ginga halves.

**First-ship side authoring unit:** First ship stores side-specific Move JSONs for each selected kick. `ginga` is one Move JSON with both half-stances; each selected kick has two Move JSON artifacts, named by entry/kicking-side convention such as `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. The sequence resolver uses `MoveRef.stance_side` plus default alternation to select the side-specific artifact. Runtime programmatic mirroring is not first ship. Mirroring may be used only as an authoring shortcut: the mirrored side is exported as its own Move JSON, reviewed independently, and documented in the reference-corpus note with `mirrored_from`.

This design decision has consequences:
- **Rubric checkpoint 5 is explicit.** Entry/exit compatibility depends on stance side and is tested, not assumed.
- **Boundary blending remains bounded.** 0.25-beat linear blend connects the previous move's exit half-stance to the next move's entry half-stance.
- **The move graph stays small.** First-ship moves connect mainly through two ginga halves instead of every move-to-move pair; `paralela` stays available for later neutral entries.
- **Entry/exit poses are reviewable.** Two canonical half-stances to verify for primary first ship, not N² transitions.

The canonical ginga half-stances are defined in `content/moves/ginga.json` and reused as entry/exit poses for the other first-ship movements.

**Beat anchors and phrasing:** Each Move carries `beat_anchors` (`strike`, `squat`, `sweep`, or `weight_change`) so recognizable actions land on intended beats. Ginga uses multiple `weight_change` anchors. Optional easing segments shape windup, action, and recovery; gaps fall back to linear interpolation, but segments must be monotonic, bounded, and non-overlapping. Linear interpolation should not flatten the selected kicks or other school-specific phrasing.

### Bone-Length Enforcement

BFS from Hip outward. Normalize direction, set child = parent + direction × canonical_length.

### Units and Coordinate System

All skeleton coordinates and bone lengths are measured in meters. Hip-local joints use Hip as `{ x: 0, y: 0, z: 0 }`. `hip_world` is the Hip position in a shared world frame, also in meters. The world frame is y-up with the ground plane at `world_y = 0`, x as lateral left/right, and z as forward from the player's starting facing direction. Ground contact checks operate on `pose.hip_world + joint`: feet in contact should have world y approximately 0 within tolerance. The 0.001 bone-length tolerance is therefore 1 millimeter.

### Behind-Mestre Projection

Each pose remains hip-local, but projection first converts every joint to world space: `world_joint = pose.hip_world + joint`. The behind-the-mestre projection then uses `X: world_joint.x + 0.15 * world_joint.z`, `Y: 1.0 - world_joint.y`. Normalize to [0,1] with 10% padding using a stable bounding box that spans all relevant world-space poses.

**Projection calibration harness:** Before kick authoring, build a calibration harness with ginga plus the two selected basic kicks on both sides. The harness decides whether v1 uses the simple shear (`X = x + k*z`) or a mild perspective divide (`X = x / (1 + k*z)`) by checking side readability, groundedness, and stable framing. The initial shear coefficient is 0.15, but it is not accepted until the selected basics read clearly enough from the behind-the-mestre view.

**Single-view MVP:** Do not add alternate angles to make first ship work. The MVP is deliberately the backshot learning-behind-the-mestre view. If a candidate move does not teach well enough from this view, pick a simpler move or defer it.

**API:** `computeNormalizationBox(poses, camera)` computes the box once across all keyframes for a move preview, or across representative sampled poses for a loaded sequence playback/export session. Preview, playback, and export use the identical sampling policy and normalization logic for the same loaded artifact. Export may recompute the box for its own session only if the resulting framing is equivalent to the preview/playback framing. It must not compute each pose's own extent. `projectPose(pose, camera, box)` projects using that precomputed box. Do not recompute per frame, do not hide mutable state.

---

## 5. Rhythm Engine (TypeScript)

```typescript
export class BeatClock {
  readonly msPerBeat: number;
  constructor(tempoBpm: number) { this.msPerBeat = 60_000 / tempoBpm; }
  beatToMs(beat: number): number { return beat * this.msPerBeat; }
  msToBeat(ms: number): number { return ms / this.msPerBeat; }
}
```

`generateBeatEvents`: validate toque structure (bar_length, event bounds, instrument presence), iterate instruments × beats, sort by beat then instrument. Deterministic. Stroke enum legality is enforced by Zod at schema parse time, not re-checked here.

---

## 6. Deterministic Parser

Parser lives in `packages/shared/src/parser/` and is imported directly by the frontend — no HTTP, no backend process. Normalize whitespace, punctuation, and diacritics, preserve valid intra-alias hyphens/spaces, resolve longest matching alias spans first, then fuzzy-match unmatched spans against aliases. The parser must not fragment valid move aliases such as multi-word or hyphenated names before matching. No LLM, no network, no async. See LLD for exact algorithm.

**Fuzzy tolerance scaling:** Maximum Levenshtein distance is `min(⌊token_length / 3⌋, 2)`. A 6-character move token allows distance ≤ 2. A 3-character token allows distance ≤ 1. This prevents short tokens from matching too broadly.

**Overlapping alias disambiguation:** When two different canonical IDs share an alias (e.g., "bencao" aliased by both `bencao_kick` and a hypothetical `bencao_sweep`), canonical ID lexical order is the final tiebreaker. This is already specified in the tie-break rules but stated explicitly here: the parser will always pick the lexically-first canonical ID when all other tie-break criteria are equal.

Hyphen is not treated as a blind split delimiter when it is part of a known alias form.

**First-ship movement selection:** First ship animates `ginga` plus two builder-selected basic kicks, each on both sides. Raw-note frequency in `docs/raw-notes-input.md` informs the candidate pool, but the builder chooses the two kicks by simplicity, usefulness, and whether they teach well from the behind-the-mestre view. `finta/feint` appears frequently but is a modifier/annotation, not a standalone animated move in v1.

**Raw-note vocabulary seed:** The MVP may include recognizable moves from `docs/raw-notes-input.md` as ontology/glossary/parser entries with `has_animation: false` once the builder is confident enough to normalize them. This includes at least `au`, `chapa`, `negativa`, `gancho`, `bencao_kick`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia`. Uncertain terms stay out of parser fixtures until the builder chooses a canonical normalization. These entries can parse and appear in the glossary, but playback shows placeholders with `no_animation` until Move JSON exists.

**Alias vs typo policy:** Use semantic aliases where they match the builder's Regional/contemporânea school context. Raw misspellings from notes are parser fixtures, not automatic ontology aliases or a Phase 2 eval harness. Builder-approved corrections live in `content/parser-fixtures/correction-seed.json` and are deterministic test data, not ontology aliases.

---

## 7. Renderer, Playback, Storage, SystemStatus

See LLD for exact contracts. Summary:
- **StickFigureRenderer**: Canvas 2D, earth-tone palette, phosphor accent for machine state only.
- **PlaybackEngine**: rAF loop, BeatClock, subscriber pattern. 30 fps target.
- **StorageBackend**: IndexedDB via `StorageBackend` interface. Content JSON (ontology, moves, toques, example library seeds) is read-only seed data fetched from a stable `/content/...` URL in dev and production builds; Vite build must copy or bundle that directory without changing URLs. User library data is stored in IndexedDB. Each save is one transaction, relying on IndexedDB transaction atomicity. Import validates every entry first, then writes the full import in one transaction. Export/import library JSON provides backup and sharing because IndexedDB is Chrome-profile scoped. First launch seeds 1–2 ordinary builder-authored LibraryEntry examples; at least one seed should read like a real messy after-class note, not a polished demo, and may intentionally include recognized `no_animation` placeholders with a note that partial coverage is expected. Empty-state copy frames the task as "capture what your mestre showed today," not composing capoeira from a blank page.
- **MinimalBeatCue**: tiny Web Audio subscriber driven by BeatClock. It defaults to gain `0.3` (about -10.5 dB), can be muted or adjusted, schedules from the same BeatClock tick as the downbeat flash, and is not exported.
- **SystemStatus**: zustand store, 10 warning kinds, single WarningsPanel.

### Export

Silent WebM video via MediaRecorder. Export dialog includes tempo (BPM) override so the user can export at a different tempo than they used during editing. Export tempo override applies only to the export job — it does not mutate the loaded sequence or current playback tempo. Export includes the visual downbeat flash/beat indicator so silent clips still carry timing information. MP4 is the next export priority because it is the better share target; GIF is an easy lower-priority add after MP4.

**Export rendering path:** Off-screen canvas with a dedicated PlaybackEngine + BeatClock instance running at export tempo. The main UI canvas and playback state are not affected — the user can continue viewing the editor while export runs. The projection box is recomputed for the export session via `computeNormalizationBox` only when the same sampling policy and normalization logic produces equivalent framing to preview/playback. Export produces frames on the off-screen canvas, pipes them to MediaRecorder, and triggers download on completion. `canvas.captureStream(30)` is treated as a 30 fps request, not a guarantee; the dev overlay reports actual encoded frame rate.

**Export filename convention:** `{sequence_name}_{toque_id}_{tempo_bpm}bpm_{YYYYMMDD_HHmmss}.webm`. Sequence name and toque ID are sanitized (alphanumeric + hyphens only). Example: `my-sequencia_sbgr_120bpm_20260420_183045.webm`.

### Pose Extraction Tool (Internal Builder-Only Authoring UI)

`tools/pose-extractor` is a **standalone Vite app**, registered as an npm workspace package, launched with `npm run dev -w tools/pose-extractor` (port 5174). It is an internal builder-only content-authoring accelerator included in first ship. It is **not user-facing** — practitioners never interact with it.

> **Distinction from post-MVP "Authoring Tool UI" (R11):** The pose-extractor is a purpose-built internal tool for extracting keyframes from video. The post-MVP general-purpose authoring UI (R11) is a user-facing visual editor for creating and editing Move animation data from scratch with draggable joints, keyframe management, and inline schema validation. These are different tools with different audiences.

**Build/run model:**
- `tools/pose-extractor/package.json` — npm workspace package with dependencies: `vite`, `@mediapipe/tasks-vision`, `@capoeira/shared`
- `tools/pose-extractor/vite.config.ts` — Vite dev server on port 5174
- Launched via `npm run dev -w tools/pose-extractor`
- Imports `@capoeira/shared` for Zod schemas, skeleton constants, and behind-the-mestre projection
- No backend dependency — runs entirely client-side
- Tests (if any) run via `npm test -w tools/pose-extractor`

**Pipeline:** The core value is the scrub-and-adjust keyframe authoring UI — builder loads a video, scrubs to key moments, places/adjusts joints, and previews in the behind-the-mestre view. MediaPipe Pose (JS, client-side) provides a draft starting pose when it works; manual joint placement is always available as the primary fallback. The tool does not depend on MediaPipe quality to be useful.

**Video → keyframe pipeline:** Local video file → (optional) MediaPipe Pose draft (33 landmarks → 18-joint mapping) → manual joint adjustment → beat offset assignment → bone-length enforcement → Move JSON export.

**Frame-to-beat mapping:** Source video clips have no toque audio reference. The builder manually assigns beat offsets to selected keyframes (beat 0.0, 1.0, 2.0, etc.) based on their knowledge of the move's timing within São Bento Grande de Regional. The UI shows a beat-offset input per keyframe, not an automatic audio-to-beat alignment.

**Joint mapping:** MediaPipe's 33 landmarks map to the project's 18-joint skeleton via direct maps (shoulders, elbows, wrists, hips, knees, ankles, feet) and derived joints (Hip = midpoint of left/right hip, Chest = midpoint of Hip and Neck, Head = nose landmark, Neck = midpoint of shoulders). The exported Pose stores hip-local joints and `hip_world`; the Hip joint stays local origin while `hip_world` carries the frame's grounded world placement.

**Authoring workflow:** Builder loads a ~5s local video clip → scrubs through frames → marks keyframe beats → adjusts individual joints via drag → sets beat anchor and entry/exit stance → previews in the behind-the-mestre view → exports as Move JSON with the appropriate canonical ginga half-stances.

**ML is still assistive, not authoritative.** Extracted poses are draft keyframes. Builder reviews every move against the Gold Regional Standard rubric. The tool accelerates authoring; it does not replace human judgment.

**Pose-extractor validation gate:** In Week 1, record a manual hand-draft baseline using the manual-adjust workflow. Keep MediaPipe only if it clearly speeds up authoring one selected kick on both sides while producing validated keyframes. "Validated" means the exported Pose passes schema checks, preserves level/ground relationship through `hip_world`, previews with grounded feet in the behind-the-mestre view, and has a reviewed beat offset. If results are ambiguous, remove MediaPipe extraction and keep only the manual-adjust UI.

---

## 8. Movement Glossary Intelligence (Post-MVP Architecture)

This section is a design TODO, not a first-ship implementation task. The goal is to keep the glossary humane and domain-led while leaving a path for video-assisted authoring later.

### Two Separate Problems

**Problem A — glossary taxonomy:** the domain schema for a move. It exists whether ML exists or not. It covers canonical names, aliases, lineage tags, variants, categories, entry/exit stances, beat anchors, action primitives, movement qualities, likely loaded muscle groups, mechanics summaries, and source/provenance.

**Problem B — ingestion pipeline:** video in, draft Move JSON out. It covers pose extraction, normalized skeleton coordinates, `hip_world` trajectory, beat alignment, keyframe distillation, anchor/easing inference, and builder review.

Design the target glossary schema first. The ingestion pipeline exists to produce drafts that satisfy that schema. Do not let MediaPipe, HMR, SMPL, or any other model dictate the taxonomy.

### Muscle and Effort Scope

"Muscles" means a controlled vocabulary of likely loaded muscle groups, not true muscle activation. The app must not imply EMG-level measurement or OpenSim-style biomechanical simulation. Muscle tags are builder-authored and reviewed, with kinematic heuristics allowed only as suggestions.

Initial controlled tags:
- `hip_flexors`
- `hip_extensors`
- `glutes`
- `quadriceps`
- `hamstrings`
- `adductors`
- `abductors`
- `core_rotators`
- `calves`
- `ankle_stabilizers`
- `shoulder_stabilizers`
- `wrist_loading`
- `neck_control`

Movement quality tags describe effort and shape: `smooth`, `sharp`, `grounded`, `airy`, `compact`, `extended`, `circular`, `linear`, `explosive`, and `controlled`. These complement, but do not replace, `beat_anchors` and `easing`.

Action primitive tags describe mechanics: `stance_base`, `weight_shift`, `step_back`, `step_forward`, `pivot`, `hip_rotation`, `torso_counter_rotation`, `guard_counterbalance`, `knee_chamber`, `leg_extension`, `leg_arc`, `leg_retraction`, `push_kick`, `round_kick`, `crescent_arc`, `spin_entry`, `spin_exit`, `level_drop`, `hand_support`, `inversion`, `ground_transition`, and `recovery_to_ginga`.

### Staged Video-to-Movement Pipeline

Use existing tools and simple algorithms first. Do not train a capoeira-specific pose model until the project has enough owned, labeled data and a proven reason to go beyond general pose estimators.

1. **Pose extraction:** video → per-frame landmark track. Use MediaPipe Pose Landmarker for standing/non-ground moves. Later, evaluate HMR2/4D-Humans or equivalent SMPL-based fitters for inversions and ground movements where MediaPipe breaks.
2. **Pose normalization:** landmark track → smooth 18-joint trajectory + `hip_world` at native video frame rate. Map to the project skeleton, apply temporal smoothing such as a One-Euro filter, enforce canonical bone lengths, and preserve left/right joint identity.
3. **Beat alignment:** video time → beat offset. Preferred future recording protocol is click-track/metronome audio, because onset detection is cheap and reliable. Existing footage falls back to manual beat markers. Do not rely on live bateria beat tracking or visual beat inference for v1 of this pipeline.
4. **Keyframe distillation:** dense trajectory → sparse keyframes that reconstruct the movement within tolerance. Use curve simplification in pose space or velocity-extremum detection by archetype. Kicks usually need chamber / strike / recovery; ginga usually needs step-back-left / recover / step-back-right / recover.
5. **Anchor and easing inference:** suggest `beat_anchors` and easing segments from kinematic events. Candidate heuristics: `strike` at max striking-limb velocity or forward-most point; `squat` at min `hip_world.y`; `sweep` at high lateral foot velocity near ground plane; `weight_change` near hip lateral velocity zero-crossings. Fit easing by interpolation residual, then let the builder correct it.
6. **Builder review:** render in the behind-the-mestre view, compare to reference, edit keyframes/tags/anchors, and mark `BuilderValidated` only when the move passes the Gold Regional Standard. ML proposes; builder disposes.

### First Experiment

Run one clean standing kick end to end before expanding the pipeline:

1. Record three clips of one selected kick at 90, 100, and 110 BPM, both sides, with a metronome click.
2. Hand-author the side-specific Move JSON first as ground truth.
3. Run the pipeline and compare generated Move JSON to the hand-authored version.
4. Measure summed joint-position error over the interpolated trajectory plus beat-anchor error.
5. Hard stop if the output takes more correction than manual authoring. Keep the manual-adjust UI and defer ML stages.

### Scope Order

Start with standing/non-ground moves: `ginga`, `bencao`, `martelo`, `chapa`, `queixada`, `armada`, and `meia_lua_de_frente`.

Defer ground, inversion, and low-transition moves until the standing pipeline proves useful: `au`, `negativa`, `role`, `esquivas`, `queda_de_rins`, `meia_lua_de_compasso`, `rasteira`, and related variants.

### Open Decisions

- Whether the richer ingestion pipeline runs inside the existing browser pose-extractor or as an offline Python batch tool that emits JSON for review. Default recommendation: offline Python for scientific/video tooling, with the browser tool remaining the review/edit surface.
- Whether reference clips are builder-recorded, public-reference-only, or mixed. Builder-recorded clips with metronome audio are the clean path.
- Whether muscle/action/quality tags live directly on `OntologyEntry` or in a linked `MovementAnalysis` artifact that can evolve without bumping every ontology entry.

---

## 9. Testing Strategy

Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

**Golden vectors (anchor now, reuse in Phase 3):** Even though Rust/WASM is Phase 3, anchor golden-vector test fixtures in v1 for the TS engines. For each engine module (interpolation, bone enforcement, projection, motion), commit a set of known-input → expected-output pairs as JSON fixtures. Fixture drift fails `npm test` in v1 and blocks merge. When Phase 3 Rust engines arrive, the same fixtures become the cross-engine equivalence tests. Cost: near zero. Value: catches subtle nondeterminism before it ships.

**Golden-vector regeneration:** Fixture updates must go through `npm run regen-fixtures -w packages/shared` or an equivalent documented script, followed by manual diff review. The review note must explain why the fixture changed (intentional math/projection change, schema change, or corrected expected value). Blind regeneration is not a valid response to a failing fixture.

**Integration tests:** Parse → render → export integration test covering the gold path fixture. The fixture lives in `tests/fixtures/gold-path/` and defines the exact input string, expected parse output, expected sequence-level keyframe count, expected total beats, and expected export duration at the fixture tempo. At least one rendered-frame snapshot test per animated move side (pixel hash or bounding-box assertion) catches rendering regressions.

**Stance alternation tests:** Cover default alternation across N moves from `initial_stance`, explicit `stance_side` override, boundary blend between mismatched stances, and explicit consecutive same-side moves producing a `stance_override` warning.

**Dev-mode timing overlay:** First ship is a localhost developer tool, so the overlay is gated on `import.meta.env.DEV`, enabled in dev by default, and may have a local toggle. It shows parser-core latency, parse state/update time, chip-strip render time, first preview compute time, frame time, first-frame latency, export timing, encoded export frame rate, and beat-clock drift. This is the instrumentation plan for the perf budgets.

---

## 10. Schema Versioning Policy

Every persisted/content schema has `schema_version`, but v1 treats them as one lockstep app schema version:

> `APP_SCHEMA_VERSION` is the only supported version value. On load/import, reject any saved data whose top-level or nested `schema_version` does not match `APP_SCHEMA_VERSION`. Surface a `schema_version_mismatch` warning via SystemStatus. No auto-migration in first ship.

Lockstep versioning is intentionally blunt but simple for v1. When Phase 2 introduces schema changes, add a migration layer and revisit independent per-schema versioning if the blast radius justifies it. Until then, version mismatch is a hard rejection with a clear warning — not silent data corruption.

---

## 11. Accessibility

Keyboard navigation and screen-reader support are explicitly deferred to Phase 2. First ship is a visual tool for a single builder user in Chrome. This is a known gap, not an oversight.

---

## 12. Copyright and Rights Posture (First-Ship Content)

All first-ship reference corpus content is derived from published capoeira instructional books. Rights posture for the reference corpus:
- Source pointers (book, author, page/section) are stored as provenance metadata in every ontology entry and corpus note.
- Mechanics summaries are builder-authored paraphrases, not verbatim excerpts.
- Keyframe poses are original creations informed by book descriptions and video reference, not traced from copyrighted illustrations.
- No book text, illustrations, or photographs are included in the shipped content.

This posture is documented now, not deferred to Phase 6 (Carybé). The Carybé renderer has additional legal/sourcing requirements that are separate from the reference corpus rights posture.

## 13. Inspiration Sources

Eddy Gordo's Tekken move vocabulary may be useful as a gamified inspiration source for glossary brainstorming, especially for how a movement set is named, chunked, and presented to players. It is not a canonical capoeira source and must not replace builder/source validation. Do not use leaked source code, extracted proprietary animation files, or copyrighted assets as project content. Acceptable exploration is limited to public gameplay observation, public move lists, and high-level movement taxonomy notes written in the builder's own words.

## 14. Product Language Style

Use `Capoeira Sequencia` without a diacritic as the product name. In explanatory or in-app Portuguese, preserve diacritics where natural: `sequência`, `bênção`, `rolê`, and similar terms. Parser normalization may strip diacritics for matching, but display text should keep the user's original spelling when possible.

## 15. Gold Regional Review Process

The builder is the first-ship domain reviewer. Each animated move gets a short review artifact: rendered clip or screenshot, source pointers, mechanics summary, and the Gold Regional Standard checklist. The builder compares the rendering against their own movement knowledge, book-derived notes, and optionally a self-filmed reference clip. A move is shippable only after the builder marks its OntologyEntry and Move as `BuilderValidated`; otherwise it remains unanimated or stretch scope. This is intentionally a builder-eyeballed MVP gate, not a formal panel review.

---

## 16. UX Guarantees (Explicit Contracts)

These are load-bearing UX contracts that implementation agents must not weaken:

1. **Parse transparency:** Every non-exact parse must surface either confidence score, alternative candidates, or unresolved span text back to the user via the chip strip and SystemStatus. No hidden interpretation — the user always knows what the parser did.

2. **Degraded playback:** If one move in a sequence is missing animation data, the rest of the sequence remains visible and editable. The missing move renders as a placeholder with a `no_animation` warning. No hard failure, no blank canvas.

3. **Session consistency:** Preview, playback, and export use the same `computeNormalizationBox` → `projectPose` pipeline for the same loaded artifact, including identical sampling policy and normalization logic. The user never sees one scale in preview and a different scale in export. Export-session recomputation is permitted only when it produces equivalent framing.

4. **Save-trust:** After save, the saved sequence must round-trip identically on reload. This is primarily an internal correctness guarantee enforced by tests (`JSON.parse(JSON.stringify(entry))` identity). The UX surface is minimal: the loaded sequence must be visually identical to what was saved, and the save action should confirm success. No explicit "saved and verified" UI state is required in first ship — the trust comes from the round-trip tests, not a visible verification step.

5. **Warning unification:** All user-visible anomalies enter through `SystemStatus` store → `WarningsPanel`. No side-channel banners, no hidden console errors, no component-local warning logic. This is the single warning path.

---

## 17. Error Handling

| Scenario | Response |
|---|---|
| Empty prompt | `empty_prompt` error |
| Unknown move token | Unresolved span in ParseResult |
| Invalid content file | Reject with validation errors → `ontology_load_failure` or `toque_load_failure` warning |
| Move not found | Renderer shows placeholder + `no_animation` warning via SystemStatus. Rest of sequence remains visible/editable. |
| Save failure | `save_failure` warning via SystemStatus |
| Export failure | `export_failure` warning via SystemStatus |
| Schema version mismatch | Reject load + `schema_version_mismatch` warning. No auto-migration in v1. |
| Explicit same-side stance override | Allow the sequence, add `stance_override` warning via SystemStatus |

---

## Roadmap — Preserved, Not Deleted

### Phase 2: LLM Parser + Backend API + Content Expansion + Multi-Angle Views + Suggestions + Eval + General-Purpose Authoring UI + Complex Notes
Content expansion animates raw-note glossary entries that shipped unanimated in MVP: aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, rabo-de-arraia, and source-validated preset sequências. Mestre Bimba's numbered sequências belong here in Phase 2, after the expanded movement vocabulary can represent them honestly. The exact unlock order depends on the two selected first-ship kicks plus later additions; do not claim a preset sequência is representable until every named movement is animated or clearly flagged as `no_animation`. The glossary/content roadmap is explicitly variant-aware: when a move is common across Regional, Angola, and contemporânea, the platform can show school-specific mechanics, names, source refs, action primitives, movement qualities, and likely loaded muscle-group tags side by side. Unsupported moves render as flagged placeholders rather than wrong animations.
### Phase 3: Rust/WASM Engines + CLI Toolkit
### Phase 4: Jogo Mode + SyncBlocks + InteractionWindows
### Phase 5: Sound Release (Web Audio bateria, AudioBackend, offline render)
### Phase 6: MovementCritiqueModel + Automated Book Ingestion + Carybé

All acceptance criteria preserved in requirements.md roadmap section (R1–R16).
