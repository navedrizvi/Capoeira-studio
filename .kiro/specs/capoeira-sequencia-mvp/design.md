# Design Document — Capoeira Sequencia MVP (v2)

## 0. Overview

The Capoeira Sequencia MVP is a local-first TypeScript application that takes a capoeirista's messy freeform class notes, parses them into structured move sequences via deterministic fuzzy matching, renders them as beat-correct stick-figure animation from a back-follow camera, lets the user iterate chip-by-chip, saves to a personal library, and exports shareable video clips.

**First shippable MVP:** solo mode, back-follow camera, São Bento Grande Regional, seven book-grounded animated moves, deterministic parser, graphics-only playback, local save/load, one notes field, Chrome silent WebM video export with tempo override. ~25–40 builder-days.

### Architecture

**TypeScript-only for v1.** No Rust, no WASM, no compiled-language boundary.

- **`packages/shared`** — Zod schemas (single source of truth), TypeScript motion engine, rhythm engine, shared types
- **`packages/web`** — React + Vite frontend, Canvas renderer, PlaybackEngine, Sequence Editor, stores
- **`apps/api`** — Hono backend for deterministic parsing, library CRUD, ontology serving
- **`content/`** — Flat JSON: ontology, moves, toques, reference-corpus notes

### Design Principles

1. **Shortest path to proving the product.** One move, one toque, one view, end-to-end. Phase 0.5 ginga-in-browser proof before UI work.
2. **Local-first, offline-first.** Two terminal tabs (api, web). No cloud, no LLM dependency. **First-ship operating model:** the delivered artifact is a localhost developer tool — the user runs `npm run dev` for both the Hono API (port 8000) and the Vite frontend (port 5173), then opens Chrome. No packaged desktop shell, no hosted deployment, no installer. Practitioners who use this are comfortable with a terminal.
3. **Zod is the single source of truth.** All data contracts defined as Zod schemas. Types via `z.infer`. No generated files.
4. **Deterministic parser.** Fuzzy match against aliases. Zero latency, offline, no provider dependency.
5. **No silent fallback.** Every uncertainty surfaces through SystemStatus store → WarningsPanel.
6. **Builder is the semantic authority.** Books enrich, never override.
7. **BeatClock is the single timing source.** One clock per playback session.
8. **Human review is load-bearing.** Every first-ship move passes the Gold Regional Standard rubric.

### Success Criterion

A practitioner types a solo sequencia → sees parsed sequence within 500ms → plays back-follow stick-figure animation with first frame < 1s → corrects chip-by-chip → saves with notes → reopens a week later → exports 30s silent WebM video in Chrome within 30s (optionally at a different tempo).

This is an end-to-end UX target. Parser-core execution remains budgeted separately under `< 10ms`.

---

## 1. System Topology

```mermaid
graph TB
    subgraph Browser["Browser (React + Vite)"]
        UI[React UI Layer]
        SE[Sequence Editor]
        BFV[Back-Follow View]
        SFR[StickFigureRenderer]
        PE[Playback Engine]
        ME[Motion Engine TS]
        RE[Rhythm Engine TS]
        BC[BeatClock]
        SS[SystemStatus store]
        WP[WarningsPanel]

        UI --> SE
        UI --> BFV
        UI --> WP
        BFV --> SFR
        PE --> BFV
        PE --> SE
        PE --> BC
        BFV --> ME
        SE --> ME
        SE --> SS
        BFV --> SS
        SS --> WP
    end

    subgraph Backend["Node Backend (Hono)"]
        API[Hono routes]
        Parser[Deterministic Parser]
        LibAPI[Library API]
        SB[Storage Backend]

        API --> Parser
        API --> LibAPI
        LibAPI --> SB
    end

    subgraph Shared["packages/shared"]
        ZOD[Zod Schemas]
        ME_MOD[Motion Engine Module]
        RE_MOD[Rhythm Engine Module]
    end

    subgraph Content["Content (flat JSON)"]
        ONT[Ontology 7 moves]
        MOV[Move Library]
        TQ[Toque: SBG Regional]
        REF[Reference Corpus Notes]
    end

    ZOD --> UI
    ZOD --> API
    ME_MOD --> ME
    RE_MOD --> RE
    UI --> API
    SB --> Content
    Parser --> ONT
```

### Component Boundaries

| # | Boundary | Contract |
|---|---|---|
| 1 | Schema | Zod schemas in `packages/shared` → `z.infer` types everywhere |
| 2 | Engine | TS modules in `packages/shared` → imported by web and api |
| 3 | REST API | Hono: `POST /parse`, `GET/POST/PUT/DELETE /library/*`, `GET /ontology`, `GET /health` |
| 4 | Renderer | `Renderer.init/renderFrame/resize/dispose` interface |
| 5 | Storage | `save/load/list/delete` via StorageBackend interface |

### Runtime Processes (local dev)

| Process | Command | Port |
|---|---|---|
| API | `npm run dev -w apps/api` | 8000 |
| Web | `npm run dev -w packages/web` | 5173 |

---

## 2. Repository Layout

```text
capoeira/
├── package.json                      # npm workspaces root
├── justfile
├── .env.example
├── .gitignore
├── packages/
│   ├── shared/                       # Zod schemas + engine modules
│   │   └── src/
│   │       ├── schemas/              # skeleton.ts, ontology.ts, rhythm.ts, sequence.ts, library.ts
│   │       ├── engine/               # motion.ts, rhythm.ts, bones.ts, interpolate.ts, project.ts, constants.ts
│   │       └── index.ts
│   └── web/                          # React + Vite
│       └── src/
│           ├── components/           # SequenceEditor, PlaybackControls, ExportDialog (tempo override), PromptInput, WarningsPanel
│           ├── renderers/            # types.ts, StickFigureRenderer.ts
│           ├── playback/             # PlaybackEngine.ts
│           ├── stores/               # systemStatus.ts, sequence.ts, ui.ts
│           └── App.tsx
├── apps/
│   └── api/                          # Hono backend
│       └── src/
│           ├── main.ts
│           ├── routes/               # parse.ts, library.ts, ontology.ts, health.ts
│           ├── parser/               # fuzzyParser.ts, aliasResolver.ts
│           └── storage/              # StorageBackend.ts, LocalJsonStorageBackend.ts
├── content/
│   ├── ontology/*.json
│   ├── moves/*.json
│   ├── toques/*.json
│   ├── reference-corpus/first-ship/*.md
│   └── eval/corpus.json
├── library/sequences/
├── exports/
└── tests/
```

---

## 3. Zod Schema Types

Single source of truth. All types derived via `z.infer`.

```typescript
// packages/shared/src/schemas/skeleton.ts
import { z } from 'zod';

export const Vec3Schema = z.object({ x: z.number(), y: z.number(), z: z.number() });

/** 18 joints. Index = identity. See JOINT_NAMES constant. */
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

```typescript
// packages/shared/src/schemas/rhythm.ts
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
```

```typescript
// packages/shared/src/schemas/library.ts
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
```

```typescript
// packages/shared/src/schemas/ontology.ts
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
```

---

## 4. Motion Engine (TypeScript)

Pure TypeScript module in `packages/shared/src/engine/motion.ts`. ~200 lines.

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
export const BONE_CONNECTIONS: [number, number][] = [
  [0, 1], [1, 2], [2, 9],       // Head→Neck→Chest→Hip
  [1, 3], [1, 4],               // Neck→Shoulders
  [3, 5], [4, 6],               // Shoulders→Elbows
  [5, 7], [6, 8],               // Elbows→Wrists
  [9, 10], [9, 11],             // Hip→Hips
  [10, 12], [11, 13],           // Hips→Knees
  [12, 14], [13, 15],           // Knees→Ankles
  [14, 16], [15, 17],           // Ankles→Feet
];
```

Canonical bone lengths in `CANONICAL_BONE_LENGTHS` Map. See LLD for exact values.

### Interpolation

Cubic Hermite spline. `h00*p0 + h10*m0 + h01*p1 + h11*m1`. Catmull-Rom tangents. Epsilon guard < 1e-9.

### Bone-Length Enforcement

BFS from Hip outward. Normalize direction, set child = parent + direction × canonical_length.

### BackFollow Projection

`X: joint.x + 0.15 * joint.z`, `Y: 1.0 - joint.y`. Normalize to [0,1] with 10% padding using a stable bounding box.

**API:** `computeNormalizationBox(poses, camera)` computes the box once. `projectPose(pose, camera, box)` projects using that precomputed box. The box is computed once per move preview or once per loaded sequence playback/export session. Do not recompute per frame, do not hide mutable state.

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

Normalize whitespace and punctuation, preserve valid intra-alias hyphens/spaces, resolve longest matching alias spans first, then fuzzy-match unmatched spans against aliases. The parser must not fragment valid move aliases such as multi-word or hyphenated names before matching. No LLM, no network, no async. See LLD for exact algorithm.

Hyphen is not treated as a blind split delimiter when it is part of a known alias form.

---

## 7. Renderer, Playback, Storage, SystemStatus

See LLD for exact contracts. Summary:
- **StickFigureRenderer**: Canvas 2D, earth-tone palette, phosphor accent for machine state only.
- **PlaybackEngine**: rAF loop, BeatClock, subscriber pattern. 30 fps target.
- **StorageBackend**: atomic save via temp + rename. Local JSON files.
- **SystemStatus**: zustand store, 5 warning kinds, single WarningsPanel.

### Export

Silent WebM video via MediaRecorder. Export dialog includes tempo (BPM) override so the user can export at a different tempo than they used during editing. Export tempo override applies only to the export job — it does not mutate the loaded sequence or current playback tempo. No GIF encoder in first ship.

---

## 8. Testing Strategy

Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

---

## 8a. UX Guarantees (Explicit Contracts)

These are load-bearing UX contracts that implementation agents must not weaken:

1. **Parse transparency:** Every non-exact parse must surface either confidence score, alternative candidates, or unresolved span text back to the user via the chip strip and SystemStatus. No hidden interpretation — the user always knows what the parser did.

2. **Degraded playback:** If one move in a sequence is missing animation data, the rest of the sequence remains visible and editable. The missing move renders as a placeholder with a `no_animation` warning. No hard failure, no blank canvas.

3. **Session consistency:** Preview, playback, and export use the same `computeNormalizationBox` → `projectPose` pipeline for the same loaded artifact. The user never sees one scale in preview and a different scale in export.

4. **Save-trust:** After save, the saved sequence must round-trip identically on reload. This is primarily an internal correctness guarantee enforced by tests (`JSON.parse(JSON.stringify(entry))` identity). The UX surface is minimal: the loaded sequence must be visually identical to what was saved, and the save action should confirm success. No explicit "saved and verified" UI state is required in first ship — the trust comes from the round-trip tests, not a visible verification step.

5. **Warning unification:** All user-visible anomalies enter through `SystemStatus` store → `WarningsPanel`. No side-channel banners, no hidden console errors, no component-local warning logic. This is the single warning path.

---

## 9. Error Handling

| Scenario | Response |
|---|---|
| Empty prompt | 400 `empty_prompt` |
| Unknown move token | Unresolved span in ParseResult |
| Invalid content file | Reject with validation errors |
| Move not found | Renderer shows placeholder + `no_animation` warning via SystemStatus. Rest of sequence remains visible/editable. |
| Write failure | Atomic save ensures no corruption |
| Export failure | Warning in SystemStatus |

---

## Roadmap — Preserved, Not Deleted

### Phase 2: LLM Parser + Content Expansion + Multi-Angle Views + Suggestions + Eval + Authoring UI + Complex Notes
### Phase 3: Rust/WASM Engines + CLI Toolkit
### Phase 4: Jogo Mode + SyncBlocks + InteractionWindows
### Phase 5: Sound Release (Web Audio bateria, AudioBackend, offline render)
### Phase 6: MovementCritiqueModel + Automated Book Ingestion + Carybé

All acceptance criteria preserved in requirements.md roadmap section (R1–R15).
