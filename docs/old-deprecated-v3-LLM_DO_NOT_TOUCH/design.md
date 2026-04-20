# Design Document — Capoeira Sequencia MVP (v4)

## 0. Overview

The Capoeira Sequencia MVP is a local-first TypeScript application for building a capoeira movement glossary and relationship graph. The durable asset is the glossary plus movement-connection graph; pose strips and playback make that asset inspectable. The system takes a capoeirista's messy freeform class notes, parses them into structured move/graph references via deterministic fuzzy matching, renders canonical behind-the-mestre pose strips where available, lets the user inspect movement connections chip-by-chip, saves to a personal library, and exports shareable pose-strip clips.

**First shippable MVP:** solo mode, one behind-the-mestre/backshot shipping camera, São Bento Grande de Regional, rendered `bencao` plus one selected circular kick authored on both sides as canonical pose strips (`queixada` by default; `meia_lua_de_frente` only if it is the stronger rear-view choice), `ginga` substrate logic without a rendered ginga delivery artifact, Movement Studio source ingestion/MediaPipe trace drafting/manual correction/connection authoring, a small human-reviewed relationship graph seed, plus a raw-note glossary/ontology seed for the rest of the recognizable moves in `docs/raw-notes-input.md` as unrendered entries. Deterministic parser, pose-strip playback/stepping with a minimal beat cue, local save/load, one notes field, Chrome silent WebM export with tempo override. Planning budget is ~24–40 builder-days. Additional rendered moves, graph edges, transitions, and continuous animation are chosen after the authoring pipeline proves repeatable.

### Architecture

**TypeScript-only for v1.** No Rust, no WASM, no compiled-language boundary.

- **`packages/shared`** — Zod schemas (single source of truth), TypeScript pose/projection helpers, rhythm helper, deterministic parser, shared types
- **`packages/web`** — React + Vite frontend, Canvas pose-strip renderer, PlaybackEngine/panel stepper, Sequence/Graph Editor, stores, IndexedDB storage
- **`tools/movement-studio`** — Standalone Vite app (internal builder glossary/pose/connection authoring studio, not user-facing). Launched with `npm run dev -w tools/movement-studio`. Has its own `package.json` registered as an npm workspace. It ingests source clips, runs MediaPipe Pose trace drafts when useful, maps 33 landmarks to the 18-joint schema, proposes keyframes/stance/beat hints, supports manual correction, compares clips/angles, and exports Move/Relationship JSON for builder review.
- **`content/`** — Flat JSON: ontology, moves, toques, reference-corpus notes. Served as static assets by Vite in dev and build.

`packages/shared/package.json` uses explicit `exports` and `types` fields. During development, `packages/web` and `tools/movement-studio` resolve source TypeScript through Vite workspace aliases so shared schema/engine/parser imports work consistently across dev server and build.

### Design Principles

1. **Shortest path to proving the product.** One glossary-building pipeline, one toque, one shipping view, end-to-end. The one-move pipeline proof takes source clips/descriptions → Movement Studio SourceClip registration → MediaPipe Pose trace draft and/or manual drafting → builder-identified canonical points → manual correction → canonical panels plus connection candidates → Move/Relationship JSON → behind-the-mestre projection for one side of `bencao` or the selected circular kick. Ginga half-stances are substrate data used by that proof, not the rendered proof artifact. Continuous animation and multi-view user playback are future views over the same data, not the MVP proof.
2. **Local-first, offline-first.** One terminal tab (web) plus a second for the Movement Studio when authoring content. No cloud, no LLM dependency, no backend process. **First-ship operating model:** the delivered artifact is a localhost builder-operated MVP — the user runs `npm run dev -w packages/web` (port 5173) and opens Chrome. Parser runs in-browser as a direct import from `@capoeira/shared`. Content JSON is served as static assets by Vite. Library storage uses IndexedDB (Chrome-scoped, which matches the Chrome-only first-ship target). The internal Movement Studio is a separate Vite app launched with `npm run dev -w tools/movement-studio` (port 5174) when the builder authors move and relationship content. No packaged desktop shell, no hosted deployment, no installer, no Node backend. Practitioners who use this are technically comfortable with a terminal; first ship is not a general consumer-facing package.
3. **Zod is the single source of truth.** All data contracts defined as Zod schemas. Types via `z.infer`. No generated files.
4. **Deterministic parser.** Fuzzy match against aliases. Zero latency, offline, no provider dependency.
5. **No silent fallback.** Every uncertainty surfaces through SystemStatus store → WarningsPanel.
6. **Builder is the semantic authority.** Books enrich, never override.
7. **BeatClock is the single timing source.** One clock per playback session.
8. **Human review is load-bearing.** Every first-ship rendered move and relationship edge passes builder review.
9. **Variant-aware from day one.** First ship follows the builder's school practice, which blends Regional and contemporânea vocabulary. Lineage tags, variation axes, and typed edges record differences without turning the app into a lineage purity contest. Long term, the glossary should show shared vocabulary across Regional, Angola, and contemporânea as those variants are added.
10. **Connections are product surface, not metadata dust.** Relationship edges are first-class glossary content and the main human-authored compounding asset alongside canonical move records. First ship requires a small reviewed relationship graph seed, but it still does not force a fake edge between the two rendered moves. If the selected pair is `queixada` plus `meia_lua_de_frente`, a reviewed `same_family` edge is valid; if the selected pair is `bencao` plus a circular kick, that pair's relationship is omitted unless the builder explicitly promotes an honest edge. Natural-follow, same-side/switch-side, feint, counter, escape, setup, family, and variation edges can be authored between rendered or unrendered glossary entries when the source evidence is defensible.

### Canonical Source and Capture Strategy

First-ship movement geometry follows a strict source precedence:
1. Builder-owned or explicitly cleared video footage is canonical geometry truth.
2. Builder-identified canonical points in that footage define the authoritative pedagogical moments.
3. Builder manual correction overrides extraction output.
4. Books support naming, lineage notes, mechanics summaries, and semantic cross-checking.
5. Historical artwork supports aesthetic inspiration, composition, motion rhythm, and stylization research only.

The project should capture three angles now even though only the behind-the-mestre angle ships in the MVP UI. For each rendered move and side, capture 5–10 repetitions from rear, side profile, and front-oblique views, including at least one slow controlled repetition. Rear view supplies the shipping panels. Side profile is the correction authority for weight transfer, chamber, extension, balance, center-of-gravity changes, and groundedness. Front-oblique supports guard, torso shape, crossing path, and rotational validation. Store raw footage, manifests, or stable local references under `content/capture/{move_id}/{rear,side,front_oblique}/` and never overwrite original takes.

The three camera angles are independent reference captures. First ship does not require synchronized multi-camera timing, lens calibration, camera solving, triangulation, or multi-view reconstruction. Multi-angle data is captured now because it is hard to recreate later, not because v1 is a computer-vision reconstruction project.

The core authoring UX must make canonical points explicit. The builder marks the capture asset timestamp/frame for `entry`, action/impact, and `exit`, with an optional rationale and side/angle metadata. Those canonical point decisions are shown back in the tool, carried into corpus notes, and trace directly to exported `canonical_panels` through stable `capture_asset_id` values. A capture manifest maps those IDs to paths, links, or local-only references so Move JSON is not brittle when files move. Pose extraction may draft joint positions at those points, but it must not choose the points silently.

### Success Criterion

A practitioner types a solo sequencia → sees parsed move chips within 500ms → opens behind-the-mestre canonical pose strips with first panel < 1s → sees typed relationships between moves → corrects chip-by-chip → saves with notes → reopens a week later → exports silent WebM pose-strip clip in Chrome (optionally at a different tempo, with estimated duration shown before export).

This is an end-to-end UX target. Parser-core execution remains budgeted separately under `< 10ms`.

---

## 1. System Topology

```mermaid
graph TB
    subgraph Browser["Browser (React + Vite)"]
        UI[React UI Layer]
        SE[Sequence / Graph Editor]
        BFV[Behind-Mestre PoseStrip View]
        SFR[StickFigureRenderer]
        PE[Panel Stepper / Playback Engine]
        ME[Pose Projection Helpers TS]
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
        ME_MOD[Pose Projection Module]
        RE_MOD[Rhythm Engine Module]
        P_MOD[Parser Module]
    end

    subgraph Content["Content (static JSON via Vite)"]
        ONT[Ontology: ginga substrate + bencao + selected circular kick + glossary seed]
        REL[Relationship Edges]
        MOV[Pose Strip Library]
        SRC[SourceClips + ExtractedPoseTraces]
        TQ[Toque: SBG de Regional]
        REF[Reference Corpus Notes]
    end

    subgraph Studio["Movement Studio (builder-only Vite app)"]
        SI[Source Ingest]
        MP[MediaPipe Trace Draft]
        KM[33-to-18 Joint Mapper]
        CK[Candidate Keyframes]
        PC[Panel Correction]
        CE[Connection Editor]
        EXP[Move/Relationship Export]

        SI --> MP
        MP --> KM
        KM --> CK
        CK --> PC
        PC --> EXP
        CE --> EXP
    end

    ZOD --> UI
    ME_MOD --> ME
    RE_MOD --> RE
    P_MOD --> Parser
    Parser --> ONT
    Parser --> REL
    UI -.->|fetch static JSON| Content
    Studio --> SRC
    Studio --> REF
    Studio --> MOV
    Studio --> REL
```

### Component Boundaries

| # | Boundary | Contract |
|---|---|---|
| 1 | Schema | Zod schemas in `packages/shared` → `z.infer` types everywhere |
| 2 | Pose/rhythm helpers | TS modules in `packages/shared` → imported by web directly |
| 3 | Parser | TS module in `packages/shared` → imported by web directly. No HTTP. |
| 4 | Renderer | `Renderer.init/renderFrame/resize/dispose` interface |
| 5 | Storage | `save/load/list/delete/export/import` via StorageBackend interface (IndexedDB in v1) |
| 6 | Content | Static JSON in `content/` → fetched via Vite static serving or build-time import |

### Runtime Processes (local dev)

| Process | Command | Port |
|---|---|---|
| Web | `npm run dev -w packages/web` | 5173 |
| Movement Studio | `npm run dev -w tools/movement-studio` | 5174 |

---

## 2. Repository Layout

```text
capoeira/
├── package.json                      # npm workspaces root (workspaces: packages/shared, packages/web, tools/movement-studio)
├── justfile
├── .env.example
├── .gitignore
├── packages/
│   ├── shared/                       # Zod schemas + engine modules + parser
│   │   ├── package.json                # exports/types fields; Vite aliases source TS in dev
│   │   └── src/
│   │       ├── schemas/              # skeleton.ts, graph.ts, ontology.ts, rhythm.ts, sequence.ts, library.ts
│   │       ├── engine/               # panels.ts, rhythm.ts, bones.ts, project.ts, constants.ts; interpolation later
│   │       ├── parser/               # fuzzyParser.ts, aliasResolver.ts
│   │       └── index.ts
│   └── web/                          # React + Vite (single-process app, no backend)
│       └── src/
│           ├── components/           # SequenceGraphEditor, PlaybackControls, ExportDialog (tempo override), PromptInput, WarningsPanel
│           ├── renderers/            # types.ts, StickFigureRenderer.ts
│           ├── playback/             # PlaybackEngine.ts
│           ├── storage/              # StorageBackend.ts, IndexedDBStorageBackend.ts
│           ├── stores/               # systemStatus.ts, sequence.ts, ui.ts
│           └── App.tsx
├── content/                          # Static JSON, served by Vite dev server
│   ├── ontology/*.json
│   ├── moves/*.json                  # rendered pose strips: bencao + selected circular kick, both sides
│   ├── substrates/*.json             # ginga substrate stance/reference panels, not rendered delivery
│   ├── sources/source-clips/*.json   # SourceClip records for Movement Studio source provenance
│   ├── sources/pose-traces/*.json    # ExtractedPoseTrace draft artifacts
│   ├── capture/                      # gitkept folder skeleton + local/raw builder-owned reference video ignored when large
│   ├── relationships/*.json          # first-class graph edges
│   ├── combinations/*.json           # schema-ready; may be empty in MVP
│   ├── toques/*.json
│   ├── reference-corpus/first-ship/*.md
│   ├── parser-fixtures/correction-seed.json
│   └── seeds/library/*.json             # 1-2 builder-authored example LibraryEntry seeds
├── .local/                           # gitignored user state (exports only; library is in IndexedDB)
│   └── exports/                       # WebM and library JSON backups
├── tools/
│   └── movement-studio/             # Standalone Vite app — internal builder glossary/movement tool, not user-facing
│       ├── package.json             # npm workspace package; deps: vite, @mediapipe/tasks-vision, @capoeira/shared
│       ├── vite.config.ts           # Vite config, dev server on port 5174
│       ├── index.html               # Vite entry point
│       ├── tsconfig.json
│       └── src/
│           ├── main.ts              # Vite app entry
│           ├── sourceClipStore.ts    # SourceClip metadata + local references
│           ├── traceExtractor.ts     # MediaPipe Pose Landmarker integration
│           ├── jointMapper.ts        # MediaPipe 33 → Capoeira 18
│           ├── keyframeCandidates.ts # extrema/reversal/stance/beat suggestions
│           ├── posePreview.ts        # Canvas overlay + canonical panel selection
│           ├── connectionEditor.ts   # RelationshipEdge drafting/review helpers
│           └── moveExporter.ts       # Export to Move/relationship JSON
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
  keyframes: z.array(KeyframeSchema).default([]), // optional/post-MVP interpolation data
  entry_pose: PoseSchema,
  exit_pose: PoseSchema,
  entry_stance: StanceSideSchema,
  exit_stance: StanceSideSchema,
  beat_anchors: z.array(BeatAnchorSchema).min(1),
  easing: z.array(EasingSegmentSchema).default([]),
}).superRefine((move, ctx) => {
  // Semantic validation: panels, anchors, and easing must make musical/engine sense.
  const panelKinds = new Set(move.canonical_panels.map((p) => p.kind));
  if (!panelKinds.has('entry')) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include entry' });
  if (!panelKinds.has('exit')) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include exit' });
  const actionKinds = new Set(['impact', 'sweep', 'low_point', 'weight_change']);
  if (!move.canonical_panels.some((p) => actionKinds.has(p.kind))) ctx.addIssue({ code: 'custom', message: 'canonical_panels must include an action panel' });
  const panelBeats = new Set(move.canonical_panels.map((p) => p.beat_offset).filter((b): b is number => b !== null));
  for (const anchor of move.beat_anchors) {
    if (anchor.beat > move.duration_beats) ctx.addIssue({ code: 'custom', message: 'beat anchor exceeds duration' });
    if (!anchor.allow_interpolated && !panelBeats.has(anchor.beat)) ctx.addIssue({ code: 'custom', message: 'beat anchor must land on a canonical panel' });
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
export type CanonicalPanel = z.infer<typeof CanonicalPanelSchema>;
export type CanonicalPointRef = z.infer<typeof CanonicalPointRefSchema>;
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
  relationship_edge_ids: z.array(z.string()).default([]),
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
  substrate_id: z.string().default('ginga'),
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
```

```typescript
// packages/shared/src/schemas/graph.ts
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

```typescript
// packages/shared/src/schemas/source.ts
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
```

---

## 4. Pose Rendering Helpers (TypeScript)

Pure TypeScript modules in `packages/shared/src/engine/panels.ts`, `bones.ts`, and `project.ts`. Continuous interpolation may be added later in `motion.ts`, but MVP rendering is canonical-panel-first.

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

### Panel Stepping and Optional Interpolation

MVP preview/export steps through `canonical_panels` in authored order. Each panel carries a `kind`, label, pose, optional beat offset, teaching note, and `source_point_ref` when it comes from a first-ship rendered movement. Cubic Hermite interpolation is preserved as an optional future feature: `h00*p0 + h10*m0 + h01*p1 + h11*m1`, Catmull-Rom tangents, epsilon guard < 1e-9.

### Canonical Base Panels and Move Relationships

**V1 ginga stance model.** Ginga is not one pose; it is an alternating two-half base/substrate. V1 defines three stance labels: `left_forward`, `right_forward`, and `paralela`. The first-ship authored moves use the two ginga half-stances for entry/exit, but `paralela` is included now for neutral/even-foot entries without later schema churn. Every Sequence has `substrate_id: 'ginga'` and `initial_stance` (default `left_forward`). Every rendered Move declares `entry_stance` and `exit_stance`, and every MoveRef may carry `stance_side` when the user explicitly requests same-side or switched-side execution. If `stance_side` is null, pose-strip playback alternates ginga side from the sequence's initial side when moving through ginga halves.

**First-ship side authoring unit:** First ship stores side-specific rendered Move JSONs only for `bencao` and one selected circular kick, named by entry/kicking-side convention: `{canonical_id}__from_left_forward` and `{canonical_id}__from_right_forward`. The sequence resolver uses `MoveRef.stance_side` plus default alternation to select the side-specific artifact. Runtime programmatic mirroring is not first ship. Mirroring may be used only as an authoring shortcut: the mirrored side is exported as its own rendered Move JSON, reviewed independently, and documented in the reference-corpus note with `mirrored_from`.

This design decision has consequences:
- **Rubric checkpoint 5 is explicit.** Entry/exit compatibility depends on stance side and is tested, not assumed.
- **Graph edges carry the connection.** MVP flow is represented by adjacent panels and reviewed RelationshipEdge content. The first graph seed is small, but connection authoring is core builder work and may include rendered or unrendered glossary nodes. Boundary blending/animated transitions are Phase 2+.
- **The move graph stays tiny.** First-ship graph content is optional. If `queixada` and `meia_lua_de_frente` are both selected/promoted, a `same_family` edge is valid; if `bencao` pairs with a circular kick, do not force that family edge. Ginga remains substrate state, not an edge fan-out.
- **Entry/exit poses are reviewable.** Two canonical half-stances to verify for primary first ship, not N² transitions.

The canonical ginga half-stances are defined as substrate/reference data under `content/substrates/ginga.json` and reused as entry/exit reference poses for the first-ship rendered movements. They are builder-reviewed, but they are not counted as rendered Move artifacts.

**Beat anchors and phrasing:** Each rendered Move may carry `beat_anchors` (`strike`, `squat`, `sweep`, or `weight_change`) so recognizable panels land on intended beats. Ginga substrate may record weight-change anchors for later rendered ginga work, but first ship consumes it only as substrate/reference. Optional easing segments shape future interpolation; MVP panel stepping does not require easing consumption.

### Bone-Length Enforcement

BFS from Hip outward. Normalize direction, set child = parent + direction × canonical_length.

### Units and Coordinate System

All skeleton coordinates and bone lengths are measured in meters. Hip-local joints use Hip as `{ x: 0, y: 0, z: 0 }`. `hip_world` is the Hip position in a shared world frame, also in meters. The world frame is y-up with the ground plane at `world_y = 0`, x as lateral left/right, and z as forward from the player's starting facing direction. Ground contact checks operate on `pose.hip_world + joint`: feet in contact should have world y approximately 0 within tolerance. The 0.001 bone-length tolerance is therefore 1 millimeter.

### Behind-Mestre Projection

Each pose remains hip-local, but projection first converts every joint to world space: `world_joint = pose.hip_world + joint`. The behind-the-mestre projection then uses `X: world_joint.x + 0.15 * world_joint.z`, `Y: 1.0 - world_joint.y`. Normalize to [0,1] with 10% padding using a stable bounding box that spans all relevant world-space poses.

**Projection calibration harness:** Before full content authoring, build a calibration harness with ginga substrate plus one side of `bencao` or the selected circular kick. The harness decides whether v1 uses the simple shear (`X = x + k*z`) or a mild perspective divide (`X = x / (1 + k*z)`) by checking rear-view readability, groundedness, and stable framing against the side/front validation footage. The initial shear coefficient is 0.15, but it is not accepted until the first authored movement side reads clearly enough from the behind-the-mestre view.

**Single-view MVP:** Do not add alternate UI angles to make first ship work. The MVP is deliberately the backshot learning-behind-the-mestre view. Side and front-oblique footage are captured for validation/correction/future corpus, not as first-ship product views. If a candidate movement side does not teach well enough from the rear view, defer that rendered artifact.

**API:** `computeNormalizationBox(poses, camera)` computes the box once across all canonical panels for a move preview, or across representative panels for a loaded sequence playback/export session. Preview, playback, and export use the identical sampling policy and normalization logic for the same loaded artifact. Export may recompute the box for its own session only if the resulting framing is equivalent to the preview/playback framing. It must not compute each pose's own extent. `projectPose(pose, camera, box)` projects using that precomputed box. Do not recompute per frame, do not hide mutable state.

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

**Overlapping alias disambiguation:** When two different canonical IDs share an alias (e.g., "bencao" aliased by rendered `bencao` and a hypothetical later `bencao_sweep`), canonical ID lexical order is the final tiebreaker. This is already specified in the tie-break rules but stated explicitly here: the parser will always pick the lexically-first canonical ID when all other tie-break criteria are equal.

Hyphen is not treated as a blind split delimiter when it is part of a known alias form.

**First-ship movement selection:** First ship renders exactly two movements: mandatory `bencao` plus one selected circular kick, each on both sides. The circular kick defaults to `queixada`; `meia_lua_de_frente` may replace it only if the builder decides it is more useful/readable from the rear. Raw-note frequency in `docs/raw-notes-input.md` informs glossary seed and parser fixtures, not rendered movement selection. `ginga` parses as substrate/base vocabulary and supplies stance alternation, but it does not ship as a rendered pose strip. `finta/feint` appears frequently but is a modifier/annotation, not a standalone rendered move in v1.

**Movement differentiation gate:** Before finalizing the second rendered movement, compare rear-view pose strips for `queixada` and `meia_lua_de_frente` against `bencao`. The shipped pair must remain visually distinguishable from the behind-the-mestre view: linear push-kick geometry for `bencao` versus a clear circular/crescent leg path for the selected second move. If `queixada` and `meia_lua_de_frente` collapse into near-identical panels or the selected circular kick reads ambiguously from the rear, replace the circular choice rather than shipping confusing content.

**Raw-note vocabulary seed:** The MVP may include recognizable moves from `docs/raw-notes-input.md` as ontology/glossary/parser entries with `has_rendering: false` once the builder is confident enough to normalize them. This includes at least `au`, `chapa`, `negativa`, `gancho`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia`; `bencao` is rendered first-ship content, not a glossary-only seed. Uncertain terms stay out of parser fixtures until the builder chooses a canonical normalization. These entries can parse and appear in the glossary, but playback shows placeholders with `no_rendering` until rendered panels exist.

**Alias vs typo policy:** Use semantic aliases where they match the builder's Regional/contemporânea school context. Raw misspellings from notes are parser fixtures, not automatic ontology aliases or a Phase 2 eval harness. Builder-approved corrections live in `content/parser-fixtures/correction-seed.json` and are deterministic test data, not ontology aliases.

---

## 7. Renderer, Playback, Storage, SystemStatus

See LLD for exact contracts. Summary:
- **StickFigureRenderer**: Canvas 2D, earth-tone palette, phosphor accent for machine state only.
- **PlaybackEngine**: rAF loop, BeatClock, subscriber pattern. 30 fps target.
- **StorageBackend**: IndexedDB via `StorageBackend` interface. Content JSON (ontology, moves, relationships, toques, example library seeds) is read-only seed data fetched from a stable `/content/...` URL in dev and production builds; Vite build must copy or bundle that directory without changing URLs. User library data is stored in IndexedDB. Each save is one transaction, relying on IndexedDB transaction atomicity. Import validates every entry first, then writes the full import in one transaction. Export/import library JSON provides backup and sharing because IndexedDB is Chrome-profile scoped. First launch seeds 1–2 ordinary builder-authored LibraryEntry examples; at least one seed should read like a real messy after-class note, not a polished demo, and may intentionally include recognized `no_rendering` placeholders with a note that partial coverage is expected. Empty-state copy frames the task as "capture what your mestre showed today," not composing capoeira from a blank page.
- **MinimalBeatCue**: tiny Web Audio subscriber driven by BeatClock. It defaults to gain `0.3` (about -10.5 dB), can be muted or adjusted, schedules from the same BeatClock tick as the downbeat flash, and is not exported.
- **SystemStatus**: zustand store, 11 warning kinds, single WarningsPanel.

### Export

Silent WebM video via MediaRecorder. Export dialog includes tempo (BPM) override so the user can export at a different tempo than they used during editing. Export tempo override applies only to the export job — it does not mutate the loaded sequence or current playback tempo. Export includes the visual downbeat flash/beat indicator so silent clips still carry timing information. MP4 is the next export priority because it is the better share target; GIF is an easy lower-priority add after MP4.

**Export rendering path:** Off-screen canvas with a dedicated PlaybackEngine + BeatClock instance running at export tempo. The main UI canvas and playback state are not affected — the user can continue viewing the editor while export runs. The projection box is recomputed for the export session via `computeNormalizationBox` only when the same sampling policy and normalization logic produces equivalent framing to preview/playback. Export produces frames on the off-screen canvas, pipes them to MediaRecorder, and triggers download on completion. `canvas.captureStream(30)` is treated as a 30 fps request, not a guarantee; the dev overlay reports actual encoded frame rate.

**Export filename convention:** `{sequence_name}_{toque_id}_{tempo_bpm}bpm_{YYYYMMDD_HHmmss}.webm`. Sequence name and toque ID are sanitized (alphanumeric + hyphens only). Example: `my-sequencia_sbgr_120bpm_20260420_183045.webm`.

### Movement Studio (Internal Builder-Only Authoring UI)

`tools/movement-studio` is a **standalone Vite app**, registered as an npm workspace package, launched with `npm run dev -w tools/movement-studio` (port 5174). It is internal builder-only content-authoring infrastructure for glossary construction, source review, pose drafting, canonical panel correction, and movement connection authoring. It is **not user-facing** — practitioners never interact with it.

> **Distinction from post-MVP "Authoring Tool UI" (R11):** The Movement Studio is a purpose-built internal tool for building the first glossary corpus from source clips, pose traces, manual placement, and relationship review. The post-MVP general-purpose authoring UI (R11) is a user-facing visual editor for creating and editing pose panels, graph edges, and later animation keyframes with draggable joints, panel management, and inline schema validation. These are different tools with different audiences.

**Build/run model:**
- `tools/movement-studio/package.json` — npm workspace package with dependencies: `vite`, `@capoeira/shared`, and `@mediapipe/tasks-vision`
- `tools/movement-studio/vite.config.ts` — Vite dev server on port 5174
- Launched via `npm run dev -w tools/movement-studio`
- Imports `@capoeira/shared` for Zod schemas, skeleton constants, and behind-the-mestre projection
- No backend dependency — runs entirely client-side
- Tests run via `npm test -w tools/movement-studio`

**Pipeline:** The core value is the source-to-glossary workflow — builder registers owned/cleared SourceClips, adds written descriptions and optional still/comic references, runs MediaPipe Pose traces when useful, marks entry/action/exit canonical points, accepts or rejects candidate keyframes, places/adjusts joints, authors relationship edges, and previews canonical panels in the behind-the-mestre view. MediaPipe Pose (JS, client-side) provides rough 33-landmark traces and mapped 18-joint draft poses; manual point selection, joint placement, relationship meaning, and correction are always the authority. The tool does not depend on MediaPipe quality to be useful, because provenance, review, and manual correction still live there.

**Video/text/image → glossary pipeline:** Builder-owned/cleared local video and reference notes → SourceClip metadata → MediaPipe Pose trace extraction and 33-to-18 mapping → candidate keyframe suggestions → builder marks canonical points → manual pose draft/correction → phase/beat assignment → bone-length enforcement → Move JSON export → RelationshipEdge drafting and review. Written sources and images support naming, semantics, connections, and aesthetic notes; they do not override video geometry.

**Domain acceptance ownership:** Requirements is the normative home for domain truth, including the First-Ship Domain Review Rubric, rear-view-overfitting rejection, canonical meaning types, and alias/variation policy. Design only specifies how the app and authoring workflow surface enough evidence for that review.

**Frame-to-beat mapping:** Source video clips may have no toque audio reference. The builder manually assigns phase labels and optional beat offsets to selected panels (entry, chamber, impact, exit; beat 0.0, 1.0, 2.0, etc.) based on their knowledge of the move's timing within São Bento Grande de Regional. The UI shows a phase selector and optional beat-offset input per panel, not an automatic audio-to-beat alignment.

**Trace and joint mapping:** MediaPipe's 33 landmarks map to the project's 18-joint skeleton via direct maps (shoulders, elbows, wrists, hips, knees, ankles, feet) and derived joints (Hip = midpoint of left/right hip, Chest = midpoint of Hip and Neck, Head = nose landmark, Neck = midpoint of shoulders). The Studio stores ExtractedPoseTrace records for audit and comparison, but exported Move JSON stores only reviewed canonical panels. The exported Pose stores hip-local joints and `hip_world`; the Hip joint stays local origin while `hip_world` carries the frame's grounded world placement.

**Candidate keyframe suggestions:** The Studio may suggest frames using foot-height extrema, hip-height extrema, torso rotation changes, direction reversals, joint-velocity minima/maxima, stance switches, and foot-near-ground/contact-like moments. Suggestions are review aids. The builder chooses the actual canonical points.

**Relationship authoring workflow:** While reviewing a move, the builder can create or edit RelationshipEdges to other glossary nodes: natural follow-ups, same-side/switch-side continuations, feints, counters, escapes, setups, family links, and variants. Edges store rationale, source refs, lineage tags, review status, and confidence level. The Studio should make it cheap to record a connection while the source clip and mechanics are fresh.

**Authoring workflow:** Builder opens the move capture/note packet → registers SourceClips → loads local reference video if available → runs/examines MediaPipe trace drafts → marks three canonical points (`entry`, action/impact, `exit`) with timestamps/frames and requirements-defined panel rationale → optionally adds a fourth/fifth point only if three points fail the teaching bar → adjusts individual joints via drag → sets panel kind, beat anchor, and entry/exit stance → authors or confirms relationship edges → previews in the behind-the-mestre view → exports as Move JSON with the appropriate canonical ginga substrate half-stances and RelationshipEdge JSON where reviewed.

**ML is still assistive, not authoritative.** Extracted poses and proposed edges are draft content. Builder reviews every move and edge against the First-Ship Domain Review Rubric. The tool accelerates authoring; it does not replace human judgment.

**MediaPipe usefulness gate:** Record a manual hand-draft baseline using the manual-adjust workflow. Keep MediaPipe in the MVP authoring path when it clearly speeds up trace review, candidate keyframe selection, or panel drafting for one rendered movement side while producing auditable SourceClip/ExtractedPoseTrace evidence. "Validated" means each exported Pose passes schema checks, preserves level/ground relationship through `hip_world`, previews with grounded feet in the behind-the-mestre view, and has a reviewed panel kind/beat offset. If results are ambiguous for a movement, reduce MediaPipe to optional trace inspection for that movement and continue manual correction inside the Studio. Do not remove the Studio from the MVP path; it owns provenance, canonical points, panels, and graph authoring.

---

## 8. Movement Glossary Intelligence (Product Vision, Mostly Post-MVP)

This section preserves the product vision while keeping the MVP small. First ship implements the hand-authored glossary graph and canonical pose strips for two rendered movements. The richer multi-modal ingestion and critique features are post-MVP unless they are trivial, cheap builder-only helpers.

### Two Separate Problems

**Problem A — glossary taxonomy:** the domain schema for a move and its connections. It exists whether ML exists or not. It covers canonical names, aliases, lineage tags, variation axes, categories, canonical panels, entry/exit stances, beat anchors, relationship edges, action primitives, movement qualities, likely loaded muscle groups, mechanics summaries, and source/provenance.

**Problem B — ingestion pipeline:** descriptions/source clips/panels in, draft Move/Relationship JSON out. It covers semantic extraction from written descriptions, MediaPipe pose extraction from video, optional panel-to-pose drafting, normalized skeleton coordinates, `hip_world`, phase/beat alignment, candidate keyframe detection, canonical panel selection, relationship proposals, and builder review.

Design the target glossary schema first. The ingestion pipeline exists to produce drafts that satisfy that schema. Do not let MediaPipe, HMR, SMPL, LLMs, vision APIs, or any other model dictate the taxonomy.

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

### Staged Multi-Modal Pipeline

Use existing tools and simple algorithms first. Do not train a capoeira-specific pose/panel/critique model until the project has enough owned, labeled data and a proven reason to go beyond general tools. For portfolio scale, API spend should be negligible and the default workflow should work offline/manual.

1. **Source ingest:** source clip + written source note + optional image/comic reference → SourceClip metadata, rights posture, initial move guess, camera view, quality label, lineage tags, and reference notes.
2. **Description extraction:** written source note → draft mechanics summary, category, variation axes, lineage tags, and proposed RelationshipEdges. Use structured-output LLM calls only as builder tooling, not runtime dependency.
3. **Pose extraction:** builder-owned/cleared video → per-frame landmark draft. Use MediaPipe Pose Landmarker in Movement Studio for standing/non-ground move traces, candidate keyframes, stance hints, and rough 3D skeleton rendering. Later, evaluate HMR2/4D-Humans or equivalent SMPL-based fitters for inversions and ground movements where MediaPipe breaks.
4. **Pose normalization:** landmark/panel draft → 18-joint pose + `hip_world`. Map to the project skeleton, enforce canonical bone lengths, preserve left/right joint identity, and keep MediaPipe schema behind a translation layer.
5. **Candidate keyframes:** dense trace → suggested entry/action/exit candidates based on velocity extrema, hip/foot height extrema, torso rotation changes, stance switches, and contact-like moments. The builder chooses canonical points.
6. **Canonical point and panel drafting:** builder marks entry/action/exit points in owned/cleared video, then creates panels from those points. Optional image/panel reference can seed a draft pose, but the builder's video point selection is the authority. Comic/photo/source panels are valuable because they suggest pedagogically canonical moments, not because they replace review.
7. **Phase/beat alignment:** panel order → phase labels and optional beat offsets. Preferred future recording protocol is click-track/metronome audio, because onset detection is cheap and reliable. Existing footage falls back to manual beat markers.
8. **Optional animation distillation:** dense trajectory → sparse keyframes that reconstruct movement within tolerance. This is Phase 2+; MVP stops at canonical panels.
9. **Relationship proposal and authoring:** description text, adjacent panels, raw-note sequences, source examples, and existing graph may suggest `natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`, `same_family`, `variation_of`, and `prerequisite_of` edges. First ship authors a small reviewed graph seed without forcing a false edge between the rendered pair.
10. **Builder review:** render in the behind-the-mestre view, compare to rear/side/front-oblique reference, edit panels/tags/anchors/edges, and mark `BuilderValidated` only when the move/edge passes the requirements-defined First-Ship Domain Review Rubric. ML proposes; builder disposes.

### First Experiment

Run one side of `bencao` or the selected circular kick end to end before expanding the pipeline:

1. Hand-author the side-specific canonical pose strip first as ground truth.
2. Register the source clip packet in Movement Studio and record clean rear/side/front-oblique clips of the movement, both sides, with stable tripod framing and a slow controlled repetition.
3. Run MediaPipe trace extraction and compare candidate keyframes/panels/edges to the hand-authored version.
4. Measure correction time, candidate quality, stance/keyframe usefulness, and obvious pose/relationship errors.
5. Hard stop only on automatic reliance. If extraction takes more correction than manual authoring, keep manual correction as the MVP default while retaining Movement Studio for provenance, canonical points, trace inspection, and relationship authoring.

### Scope Order

Start first with `bencao` and one circular kick (`queixada` by default, `meia_lua_de_frente` as alternate). After the pipeline works, consider the unselected circular kick, rendered ginga, `martelo`, `chapa`, and `armada`.

Defer ground, inversion, and low-transition moves until the standing pipeline proves useful: `au`, `negativa`, `role`, `esquivas`, `queda_de_rins`, `meia_lua_de_compasso`, `rasteira`, and related variants.

### Open Decisions

- Whether richer post-MVP ingestion runs inside the browser Movement Studio or as an offline Python batch tool that emits JSON for review. Default recommendation: keep first-ship Studio browser-only; use offline Python later only for scientific/video tooling that is too heavy for browser APIs, with the browser Studio remaining the review/edit surface.
- Reference clips are builder-recorded or explicitly cleared for MVP canonical geometry. Third-party clips may inform mechanics notes only unless rights are confirmed.
- Whether muscle/action/quality tags live directly on `OntologyEntry` or in a linked `MovementAnalysis` artifact that can evolve without bumping every ontology entry.
- Whether authored Transition content should use the same `CanonicalPanelSchema` as Moves, or a sibling `TransitionSchema` with stricter endpoint validation.

---

## 9. Testing Strategy

Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

**Golden vectors (anchor now, reuse in Phase 3):** Even though Rust/WASM is Phase 3, anchor golden-vector test fixtures in v1 for the TS engines. For each engine module (interpolation, bone enforcement, projection, motion), commit a set of known-input → expected-output pairs as JSON fixtures. Fixture drift fails `npm test` in v1 and blocks merge. When Phase 3 Rust engines arrive, the same fixtures become the cross-engine equivalence tests. Cost: near zero. Value: catches subtle nondeterminism before it ships.

**Golden-vector regeneration:** Fixture updates must go through `npm run regen-fixtures -w packages/shared` or an equivalent documented script, followed by manual diff review. The review note must explain why the fixture changed (intentional math/projection change, schema change, or corrected expected value). Blind regeneration is not a valid response to a failing fixture.

**Integration tests:** Parse → render pose strips → export integration test covering the gold path fixture. The fixture lives in `tests/fixtures/gold-path/` and defines the exact input string, expected parse output, expected sequence-level panel count, optional expected relationship edge IDs when a reviewed edge is configured, expected total beats, and expected export duration at the fixture tempo. At least one rendered-panel snapshot test per rendered move side (pixel hash or bounding-box assertion) catches rendering regressions.

**Stance alternation tests:** Cover default alternation across N moves from `initial_stance`, explicit `stance_side` override, adjacent panels between mismatched stances, and explicit consecutive same-side moves producing a `stance_override` warning.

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

First-ship geometry is derived from builder-owned or explicitly cleared video, then corrected by the builder. Published capoeira instructional books support naming, lineage, mechanics summaries, and semantic cross-checking. Rights posture for the reference corpus:
- Builder-owned/cleared video may be processed through pose-estimation tools and used as canonical geometry reference.
- Third-party instructional videos may inform mechanics notes only unless usage rights are confirmed.
- Source pointers (book, author, page/section) are stored as provenance metadata in every ontology entry and corpus note.
- Mechanics summaries are builder-authored paraphrases, not verbatim excerpts.
- Keyframe/canonical-panel poses are original creations informed primarily by builder-owned/cleared video and builder correction, not traced from copyrighted illustrations.
- No book text, illustrations, photographs, museum images, or third-party video frames are included in the shipped content.

This posture is documented now, not deferred to Phase 6 (Carybé). The Carybé renderer has additional legal/sourcing requirements that are separate from the reference corpus rights posture.

## 13. Inspiration Sources

Eddy Gordo's Tekken move vocabulary may be useful as a gamified inspiration source for glossary brainstorming, especially for how a movement set is named, chunked, and presented to players. It is not a canonical capoeira source and must not replace builder/source validation. Do not use leaked source code, extracted proprietary animation files, or copyrighted assets as project content. Acceptable exploration is limited to public gameplay observation, public move lists, and high-level movement taxonomy notes written in the builder's own words.

## 14. Product Language Style

Use `Capoeira Sequencia` without a diacritic as the product name. In explanatory or in-app Portuguese, preserve diacritics where natural: `sequência`, `bênção`, `rolê`, and similar terms. Parser normalization may strip diacritics for matching, but display text should keep the user's original spelling when possible.

## 15. First-Ship Domain Review Process

The builder is the first-ship domain reviewer. Requirements owns the review rubric and shippability criteria. Design requires each rendered move and promoted relationship edge to produce a short review artifact: pose-strip clip or screenshot, capture/source pointers, mechanics summary, per-panel teaching rationale, relationship rationale when applicable, and the requirements-defined checklist result. A move is shippable only after the builder marks its OntologyEntry and Move as `BuilderValidated`; otherwise it remains unrendered or stretch scope. This is intentionally a builder-eyeballed MVP gate, not a formal panel review.

---

## 16. UX Guarantees (Explicit Contracts)

These are load-bearing UX contracts that implementation agents must not weaken:

1. **Parse transparency:** Every non-exact parse must surface either confidence score, alternative candidates, or unresolved span text back to the user via the chip strip and SystemStatus. No hidden interpretation — the user always knows what the parser did.

2. **Degraded playback:** If one move in a sequence is missing rendered panel data, the rest of the sequence remains visible and editable. The missing move renders as a placeholder with a `no_rendering` warning. No hard failure, no blank canvas.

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
| Move not found / no rendered panels | Renderer shows placeholder + `no_rendering` warning via SystemStatus. Rest of sequence remains visible/editable. |
| Expected relationship not found | Relationship area shows empty/missing state + `missing_relationship` warning via SystemStatus only when the UI is trying to display a configured reviewed first-ship relationship for the selected rendered pair. Do not warn for every unrendered placeholder adjacency or force `same_family` for `bencao` plus a circular kick. |
| Save failure | `save_failure` warning via SystemStatus |
| Export failure | `export_failure` warning via SystemStatus |
| Schema version mismatch | Reject load + `schema_version_mismatch` warning. No auto-migration in v1. |
| Explicit same-side stance override | Allow the sequence, add `stance_override` warning via SystemStatus |

---

## Roadmap — Preserved, Not Deleted

### Phase 2: LLM Parser + Backend API + Content Expansion + Multi-Angle Views + Suggestions + Eval + General-Purpose Authoring UI + Complex Notes
Content expansion renders raw-note glossary entries that shipped unrendered in MVP: rendered ginga, martelo, the unselected circular kick, armada, aú, negativa, chapa, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, rabo-de-arraia, and source-validated preset combinations. Mestre Bimba's numbered sequências belong here in Phase 2+, after the expanded movement vocabulary can represent them honestly. The exact unlock order depends on `bencao`, the selected circular kick, and later additions; do not claim a preset sequência is representable until every named movement is rendered or clearly flagged as `no_rendering`. The glossary/content roadmap is explicitly variant-aware: when a move is common across Regional, Angola, and contemporânea, the platform can show school-specific mechanics, names, source refs, relationship edges, action primitives, movement qualities, and likely loaded muscle-group tags side by side. Unsupported moves render as flagged placeholders rather than wrong animations. Authored transitions and continuous animation are preserved here, not MVP.
### Phase 3: Rust/WASM Engines + CLI Toolkit
### Phase 4: Jogo Mode + SyncBlocks + InteractionWindows
### Phase 5: Sound Release (Web Audio bateria, AudioBackend, offline render)
### Phase 6: MovementCritiqueModel + Automated Book Ingestion + Carybé

All acceptance criteria preserved in requirements.md roadmap section (R1–R16).
