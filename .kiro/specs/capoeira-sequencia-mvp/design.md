# Design Document — Capoeira Sequencia MVP

## 0. Overview

The Capoeira Sequencia MVP is a local-first polyglot application that takes a capoeirista's messy freeform class notes, parses them into structured move sequences, renders them as beat-correct stick-figure animation, lets the user iterate chip-by-chip until the rendering matches what the instructor showed, saves to a personal library with notes, and exports shareable clips.

The **first shippable MVP** is deliberately narrow in UI and playback surface: solo mode, one-player back-follow camera (GTA/RPG-style camera behind the player's back), São Bento Grande Regional only, seven book-grounded animated moves (ginga, armada, queixada, bênção, martelo, meia-lua de compasso, meia-lua de frente), graphics-only playback, local save/load, one notes field, visible warnings, and Chrome-tested visual export. The larger product roadmap remains designed here as phased work: multi-angle rendering, jogo/P2/SyncBlocks, fuller glossary and suggestions, audio, Capoeira_Mestre_Surveyor movement-domain feedback, automated book ingestion, authoring UI, eval harness, and Carybé. Scope reduction means phase sequencing, not deletion.

**No information loss rule:** first-ship design sections must identify the smallest implementation path while preserving the larger design contracts as post-MVP subsections. Agent-facing contracts should say what is active now and what is deferred; they should not remove future capabilities unless the requirements explicitly reject them.

### Language split (load-bearing architectural decision)

- **Rust (`crates/`)** — pure deterministic core. `schema-types` is the source of truth for all data contracts and generates TypeScript types (`ts-rs`) and JSON Schema (`schemars`). `motion-core` and `rhythm-core` own all engine math, invoked at the command line via CLIs (`cli-validate`, `cli-timeline`, `cli-project`, `cli-pose-at-beat`, `cli-render-plan`, `cli-export-plan`) and compiled to WASM for browser use. The earlier separate hand-written TypeScript engine-port plan is retired to avoid permanent dual maintenance.
- **TypeScript (`packages/web`, `apps/api`, `cli/`)** — everything the user interacts with plus thin engine adapters. React frontend, Canvas-based renderers (stick figure first; Carybé via ONNX Runtime Web / WebGPU post-MVP), Playback Engine, Sequence Editor, post-MVP Authoring Tool UI, post-MVP Web Audio synthesis, and a small Hono backend providing `/parse`, `/library/*`, and first-ship routes. Parser uses `zod` structured validation through an `LLMProvider` interface; hosted providers and Ollama are adapters, with provider selection via env config.
- **Curated content (`content/`)** — first-ship ontology, move JSON, toque JSON, and reference-corpus notes. Book-grounded authoring is content work with CLI validation and human review, not a separate runtime service.
- **Offline/domain pipelines (`pipelines/`, post-MVP automation)** — Carybé model training (outputs ONNX), automated book ingestion, and Capoeira_Mestre_Surveyor movement-domain training/evaluation. May use Python. Never in first-ship user runtime. Any later local critique runtime is behind an explicit interface and produces advisory output only.

### Success criterion

First shippable MVP: a practitioner types a solo sequencia using the initial seven-move vocabulary → sees a parsed structured sequence within **3 seconds** when the configured LLM provider is available → visually plays it from a one-player back-follow camera to São Bento Grande Regional timing, with optional minimal drum cue and first frame rendering within **1 second** of pressing play → iterates chip-by-chip → saves with one notes field → reopens a week later → exports a 30-second silent visual clip or GIF in Chrome within **60 seconds**.

Post-MVP sound release: the same flow also plays a serviceable sound palette to the selected toque, maintains audio-visual sync, exposes sound controls and missing-audio warnings, and exports clips with synchronized audio. The default palette should point toward capoeira bateria where useful; authentic recorded berimbau/bateria and experimental palettes are later sound packs.

### Design principles

1. **Shortest path to proving the product.** One move, one toque, one view, graphics-first end-to-end, then scale to the seven book-grounded initial moves. A Phase 0.5 ginga-in-terminal checkpoint (console logs of beat events and poses at correct timestamps) precedes *any* UI work.
2. **Strong core, flexible shell.** Rust engines survive later phases without rewrites. Browser code consumes them through WASM adapters so engine math has one implementation.
3. **Local-first, offline-first.** No cloud dependency. Three terminal tabs (api, web, ollama) are the dev setup. Docker is optional, for CI/Linux only.
4. **Composable toolkit.** Every core capability is a CLI tool with JSON I/O. The UI is a presentation layer.
5. **ML is assistive, never authoritative.** Stick-figure renderer and first-ship editing work without any trained model. LLMs may help summarize book mechanics and propose rough keyframes. Later, the Capoeira_Mestre_Surveyor may critique rendered movement locally. In every phase, builder review decides canonical content. Carybé remains a preserved roadmap target with an explicit fallback.
6. **No silent fallback.** Every uncertainty surfaces through a single `SystemStatus` store rendered by a single `WarningsPanel` — not five scattered warning patterns.
7. **Builder is the semantic authority.** Books enrich, never override.
8. **Beat_Clock is the single timing source.** One clock per playback session. Animation, visual beat indicators, optional DrumCue, export, editor preview, and post-MVP audio all read from it.
9. **Rust is the engine implementation; WASM is the browser bridge.** Golden-vector CI tests enforce that browser adapters match Rust CLI output within tolerance.
10. **Human review is load-bearing.** User-facing surfaces pass batched UX checkpoints. Animated move verification happens in a close builder loop until each first-ship move reaches the Gold Regional Standard for form, technique, rhythm, and back-follow camera readability.

### MVP core vs. stretch

| First Shippable MVP Core | Preserved Roadmap / Later |
|---|---|
| Stick-figure renderer | Automated book ingestion pipeline |
| Parse → edit → back-follow visual play → visual export loop | Carybé renderer interface, disabled/fallback state, ML model training, and interactive renderer |
| Correction-data capture | Alias candidate extraction from corrections |
| Sequence library with notes + timestamps | Large-scale cross-reference ingestion (LCB, Assunção, Lewis, Downey) |
| One freeform notes field | Jogo/timestamped/session notes |
| Seven book-grounded hand-authored moves and one toque | Move library glossary, 10–15+ animated moves, 4 toques, 100–150 ontology entries |
| First ontology + curated reference-corpus notes | Automated PDF extraction, hybrid retrieval, provenance lens |
| Gold Regional Standard human loop for first moves | Broader style/lineage variants after MVP |
| Human movement critique by builder | Capoeira_Mestre_Surveyor local critique + Movement_Domain_Learnings |
| CLI toolkit needed for Phase 0.5 and first loop | Full CLI parity, headless export, eval CLI |
| Optional minimal drum cue | Post-MVP sound layer, authentic sample packs, techno/experimental sound palettes, and audio-bearing export |
| WarningsPanel from day 1 | Trained ML suggestion model, provenance lens, trace mode, mandinga view, street roda mode |

---

## 1. System Topology

```mermaid
graph TB
    subgraph Browser["Browser (React + TypeScript)"]
        UI[React UI Layer]
        SE[Sequence Editor]
        VG[Back-Follow View first<br/>View Grid post-MVP]
        SFR[StickFigureRenderer]
        CR[CarybeRenderer<br/>post-MVP ONNX Runtime Web / WebGPU]
        AL[Audio Layer<br/>post-MVP Web Audio API]
        PE[Playback Engine]
        ME_WASM[Motion Engine WASM adapter<br/>golden-tested vs Rust CLI]
        RE_WASM[Rhythm Engine WASM adapter<br/>golden-tested vs Rust CLI]
        SS[SystemStatus store]
        WP[WarningsPanel]
        AT[Authoring Tool UI<br/>post-MVP manual draggable joints]
        GL[Move Library Glossary<br/>post-MVP]

        UI --> SE
        UI --> VG
        UI --> AT
        UI --> GL
        UI --> WP
        VG --> SFR
        VG --> CR
        PE --> VG
        PE --> AL
        PE --> SE
        SE --> ME_WASM
        VG --> ME_WASM
        AL --> RE_WASM
        PE --> RE_WASM
        SE --> SS
        AL --> SS
        VG --> SS
        CR --> SS
        SS --> WP
    end

    subgraph Backend["Node Backend (Hono + zod + LLMProvider)"]
        API[Hono routes]
        Parser[Parser module<br/>LLMProvider + zod]
        LibAPI[Library API]
        SugAPI[Suggestion API<br/>post-MVP]
        EvalAPI[Eval API<br/>post-MVP]
        ExpAPI[Export API<br/>post-MVP reproducible path]
        SB[Storage Backend<br/>LocalJsonStorageBackend]

        API --> Parser
        API --> LibAPI
        API --> SugAPI
        API --> EvalAPI
        API --> ExpAPI
        LibAPI --> SB
    end

    subgraph Rust["Rust Workspace (crates/)"]
        Schema[schema-types<br/>SOURCE OF TRUTH]
        SG[schema-gen binary]
        ME_RS[motion-core<br/>reference impl]
        RE_RS[rhythm-core<br/>reference impl]
        WASM[motion-wasm/rhythm-wasm<br/>browser adapters]

        ME_RS --> Schema
        RE_RS --> Schema
        WASM --> ME_RS
        WASM --> RE_RS
        SG --> Schema
    end

    subgraph CLI["CLI Toolkit"]
        RCLI[Rust CLIs<br/>validate · timeline · project<br/>pose-at-beat<br/>render/export plan post-MVP]
        TCLI[TS CLIs<br/>parse · library-*<br/>eval/suggest post-MVP]

        RCLI --> ME_RS
        RCLI --> RE_RS
        TCLI --> API
    end

    subgraph Content["Content (flat JSON)"]
        ONT[Ontology]
        MOV[Move Library]
        POS[Pose Library]
        TQ[Toque Catalog]
        LIB[Sequence Library]
        EV[Eval Corpus]
        REF[Reference Corpus<br/>first-ship curated notes]
        ILL[Illustrations / extracted assets<br/>post-MVP automation]
    end

    subgraph Pipelines["Offline Pipelines (pipelines/) — POST-MVP AUTOMATION"]
        BIP[Automated Book Ingestion<br/>may use Python]
        CMS[Capoeira Mestre/Surveyor<br/>movement-domain critique]
        CT[Carybé Training<br/>may use Python<br/>exports ONNX]
        BIP --> ONT
        BIP --> CMS
        CMS --> MOV
        CMS --> ONT
        CT -.ONNX.-> CR
    end

    Schema -.generates TS.-> UI
    Schema -.generates TS.-> API
    Schema -.generates JSON Schema.-> API
    Schema -.generates JSON Schema.-> Content

    UI --> API
    SB --> LIB
    SB --> ONT
    Parser --> ONT
    REF --> ONT
    REF --> MOV
    ME_WASM --> MOV
    RE_WASM --> TQ

    RCLI -.golden vectors.-> ME_WASM
    RCLI -.golden vectors.-> RE_WASM

    subgraph Export["Export Pipeline"]
        MR[MediaRecorder<br/>browser quick path]
        FF[ffmpeg<br/>reproducible path]
    end

    ExpAPI --> FF
    VG --> MR
```

### Component boundaries (7 contracts)

| # | Boundary | Contract |
|---|---|---|
| 1 | Schema Contract | Rust `schema-types` → `ts-rs` TS + `schemars` JSON Schema → `json-schema-to-zod` adapter for Hono validation. CI: `git diff --exit-code` on generated files. |
| 2 | Engine Runtime | Rust CLIs and Rust libraries own engine math. WASM adapters in `packages/web/src/engine/` are the browser runtime. Golden-vector tests in `tests/golden/` enforce browser adapter equivalence within 1e-6 absolute / 1e-9 relative tolerance. |
| 3 | REST API | Hono endpoints: `POST /parse`, `GET /library`, `POST /library`, `GET /library/:id`, `PUT /library/:id`, `DELETE /library/:id`, `POST /suggest`, `POST /export`, `POST /eval-parse`, `GET /ontology`, `GET /health`. |
| 4 | Renderer Interface | `Renderer.init/renderFrame/resize/dispose`. StickFigure and Carybé implement identically. |
| 5 | Audio Backend Interface | Post-MVP: beat events in, scheduled audio out. First ship only allows a tiny optional DrumCue subscriber; synthesis, sample-based backends, and future sound palettes are drop-in replaceable later. |
| 6 | Storage Backend Interface | `save/load/list/delete/search/exportAll/importArchive`. Local JSON now; cloud later by config swap. |
| 7 | CLI JSON Contract | All tools: JSON in, JSON out; exit 0/1/2; machine-readable errors on stderr; optional `--pretty`. |

### Runtime processes (local dev)

Three terminal tabs. No docker required for dev.

| Process | Command | Port |
|---|---|---|
| API | `just dev-api` → `tsx watch apps/api/src/main.ts` | 8000 |
| Web | `just dev-web` → `vite dev` | 5173 |
| LLM | `ollama serve` (native) | 11434 |

---

## 2. Repository Layout

```text
capoeira/
├── Cargo.toml                        # Rust workspace root
├── package.json                      # npm workspaces root
├── pnpm-workspace.yaml OR package.json workspaces config
├── justfile                          # Task runner
├── .env.example                      # Env template (committed)
├── .gitignore
├── docker-compose.yml                # Optional, for CI/Linux only
├── crates/
│   ├── schema-types/                 # Source of truth
│   ├── schema-gen/                   # Binary: TS + JSON Schema generation
│   ├── motion-core/                  # Motion engine source of truth
│   ├── rhythm-core/                  # Rhythm engine source of truth
│   ├── motion-wasm/                  # Browser adapter for motion-core
│   ├── rhythm-wasm/                  # Browser adapter for rhythm-core (or combined with motion-wasm)
│   ├── cli-validate/
│   ├── cli-timeline/
│   ├── cli-project/
│   ├── cli-pose-at-beat/
│   ├── cli-render-plan/
│   └── cli-export-plan/
├── packages/
│   ├── web/                          # React + Vite + TS
│   │   ├── src/
│   │   │   ├── components/
│   │   │   │   ├── SequenceEditor/   # MoveChip, ChipStrip, MovePreview, AlternativesDropdown
│   │   │   │   ├── ViewGrid/         # Side profile first; multi-angle post-MVP
│   │   │   │   ├── MoveGlossary/     # Post-MVP
│   │   │   │   ├── NotesMode/        # Single textarea first; richer notes post-MVP
│   │   │   │   ├── PlaybackControls/
│   │   │   │   ├── ExportDialog/
│   │   │   │   ├── AuthoringTool/    # Post-MVP UI
│   │   │   │   ├── PromptInput/
│   │   │   │   └── WarningsPanel/
│   │   │   ├── renderers/
│   │   │   │   ├── types.ts          # Renderer interface
│   │   │   │   ├── StickFigureRenderer.ts
│   │   │   │   └── CarybeRenderer.ts # Post-MVP
│   │   │   ├── audio/                # Post-MVP full audio; first ship only optional DrumCue
│   │   │   │   ├── types.ts          # AudioBackend interface
│   │   │   │   ├── SynthAudioBackend.ts
│   │   │   │   ├── SampleAudioBackend.ts
│   │   │   │   └── SampleBank.ts
│   │   │   ├── engine/               # WASM adapters, no independent TS engine math
│   │   │   │   ├── motionWasm.ts
│   │   │   │   ├── rhythmWasm.ts
│   │   │   │   └── BeatClock.ts
│   │   │   ├── playback/
│   │   │   │   └── PlaybackEngine.ts
│   │   │   ├── stores/
│   │   │   │   ├── systemStatus.ts
│   │   │   │   ├── sequence.ts
│   │   │   │   └── ui.ts
│   │   │   └── types/generated/      # From schema-types (gitignored)
│   │   └── public/
│   └── shared/                       # Cross-package TS utilities
├── apps/
│   └── api/                          # Hono backend
│       ├── src/
│       │   ├── main.ts
│       │   ├── routes/
│       │   │   ├── parse.ts
│       │   │   ├── library.ts
│       │   │   ├── suggest.ts        # Post-MVP
│       │   │   ├── eval.ts           # Post-MVP
│       │   │   ├── export.ts         # Post-MVP reproducible path
│       │   │   ├── ontology.ts
│       │   │   └── health.ts
│       │   ├── parser/
│       │   │   ├── LLMProvider.ts
│       │   │   ├── OllamaProvider.ts
│       │   │   ├── HostedProvider.ts
│       │   │   ├── parser.ts
│       │   │   ├── aliasResolver.ts
│       │   │   └── zodSchemas.ts
│       │   ├── storage/
│       │   │   ├── StorageBackend.ts
│       │   │   └── LocalJsonStorageBackend.ts
│       │   ├── suggestion/           # Post-MVP
│       │   │   ├── SuggestionEngine.ts
│       │   │   └── HeuristicSuggestionEngine.ts
│       │   ├── eval/                 # Post-MVP
│       │   │   ├── corpus.ts
│       │   │   ├── runner.ts
│       │   │   └── regressionTracker.ts
│       │   └── schemas/generated/    # From schema-types (gitignored)
│       └── tests/
├── cli/                              # TS CLIs
│   ├── parse.ts
│   ├── eval-parse.ts                 # Post-MVP
│   ├── library-list.ts
│   ├── library-save.ts
│   ├── library-export.ts
│   └── suggest.ts                    # Post-MVP
├── content/
│   ├── ontology/_schema.json  +  *.json
│   ├── moves/_schema.json  +  *.json
│   ├── poses/_schema.json  +  *.json
│   ├── toques/_schema.json  +  *.json
│   ├── reference-corpus/             # First-ship curated mechanics/provenance notes
│   ├── movement-domain/              # Post-MVP Surveyor learnings and critique training data
│   ├── illustrations/                # Post-MVP: automated book-ingestion assets
│   └── eval/
│       ├── corpus.json
│       └── results/
├── library/
│   └── sequences/                    # User's saved sequences
├── exports/
├── pipelines/                        # Offline, post-MVP
│   ├── ingest/
│   ├── surveyor/
│   └── carybe/
├── tests/
│   └── golden/
│       ├── motion/                   # WASM adapter vs Rust CLI equivalence
│       ├── rhythm/
│       └── cli/                      # CLI golden outputs
├── spec/
│   ├── requirements.md
│   ├── design.md
│   ├── tasks.md
│   ├── gates/
│   │   ├── pending/                  # Human verification gates (authoritative)
│   │   ├── approved/
│   │   └── rejected/
│   ├── tasks/
│   │   ├── task-ledger.md
│   │   └── task-packets/
│   └── adrs/
│       ├── 0001-wasm-active.md
│       ├── 0002-browser-math-via-wasm.md
│       └── 0003-no-python-in-runtime.md
├── ops/
│   ├── capoeira_sequencia_ops_design.md
│   ├── review-policy.md
│   └── reviewer-prompts/
├── scripts/
│   ├── review_queue_scheduler.ts
│   ├── review_dispatcher.ts
│   ├── notify_human_gate.ts
│   ├── collect_artifacts.sh
│   └── keep-awake.sh
└── .github/
    ├── workflows/ci.yml
    └── pull_request_template.md
```

---

## 3. Schema Types (`crates/schema-types`)

Single source of truth. Every derive matters.

```rust
// --- Skeleton / Motion ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Joint { pub id: JointId, pub position: Vec3 }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum JointId {
    Head, Neck,
    LeftShoulder, RightShoulder, LeftElbow, RightElbow, LeftWrist, RightWrist,
    Hip, LeftHip, RightHip,
    LeftKnee, RightKnee, LeftAnkle, RightAnkle, LeftFoot, RightFoot,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Vec3 { pub x: f64, pub y: f64, pub z: f64 }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Pose {
    pub schema_version: u32,
    pub joints: [Joint; 17],
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Keyframe { pub beat_offset: f64, pub pose: Pose }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct InteractionWindow {
    pub start_beat: f64, pub end_beat: f64,
    pub threat_joint: JointId, pub threat_direction: Vec3,
    pub typical_responses: Vec<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Move {
    pub schema_version: u32,
    pub id: String,
    pub canonical_name: String,
    pub duration_beats: f64,
    pub keyframes: Vec<Keyframe>,
    pub entry_pose: Pose,
    pub exit_pose: Pose,
    pub interaction_windows: Vec<InteractionWindow>,
    pub is_interactive: bool,
}

// --- Ontology ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct DisplayName { pub portuguese: String, pub english: String }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum MoveCategory { Ataque, Esquiva, Floreio, Ginga, Queda, Transicao }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum Lineage { Angola, Regional, Contemporanea, Mixed, Unknown }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum ReviewStatus { AutoExtracted, BuilderValidated }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum InteractionRole {
    Attack, Defense, Bait, Counter, Reset, Entrance, Exit, StyleNote,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct ConflictEntry {
    pub value: String,
    pub source_book: String,
    pub source_page: Option<String>,
    pub lineage: Lineage,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct ConflictSet { pub field_name: String, pub entries: Vec<ConflictEntry> }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct SourceRef {
    pub source_id: String,
    pub source_title: String,
    pub author: String,
    pub page: Option<String>,
    pub section: Option<String>,
    pub corpus_layer: String,
    pub rights: RightsMetadata,
    pub review_status: ReviewStatus,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct RightsMetadata {
    pub internal_only: bool,
    pub allow_verbatim: bool,
    pub max_quote_words: u32,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct OntologyEntry {
    pub schema_version: u32,
    pub id: String,
    pub canonical_name: String,
    pub display_names: DisplayName,
    pub aliases: Vec<String>,
    pub category: MoveCategory,
    pub style_tags: Vec<String>,
    pub default_duration_beats: f64,
    pub mechanics_summary: Option<String>,
    pub entry_pose_id: Option<String>,
    pub exit_pose_id: Option<String>,
    pub is_interactive: bool,
    pub interaction_role: InteractionRole,
    pub lineage_tags: Vec<Lineage>,
    pub region_tags: Vec<String>,
    pub school_notes: Option<String>,
    pub review_status: ReviewStatus,
    pub has_animation: bool,
    pub conflict_sets: Vec<ConflictSet>,
    pub source_refs: Vec<SourceRef>,
    pub illustration_refs: Vec<String>,
    pub authoring_notes_ref: Option<String>,
}

// --- Toques / Rhythm ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct BeatEvent {
    pub beat: f64,
    pub note: String,
    pub stroke_type: Option<String>,
    pub accent: bool,
    pub velocity: f64,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct InstrumentPattern { pub bar_length: u32, pub events: Vec<BeatEvent> }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct TempoSpec { pub min_bpm: u32, pub default_bpm: u32, pub max_bpm: u32 }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Meter { pub beats_per_bar: u32, pub subdivisions: u32 }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct TempoChangePoint { pub at_beat: f64, pub new_bpm: u32, pub transition_beats: f64 }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct HumanizationParams {
    pub swing: f64, pub accent_variation: f64, pub micro_timing_ms: f64,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Toque {
    pub schema_version: u32,
    pub id: String,
    pub display_name: String,
    pub lineage: Lineage,
    pub tempo: TempoSpec,
    pub meter: Meter,
    pub instruments: BTreeMap<String, InstrumentPattern>,  // BTreeMap for deterministic serialization order
    pub cultural_notes: Option<String>,
    pub tempo_changes: Vec<TempoChangePoint>,   // empty in MVP
    pub vocal_layer_ref: Option<String>,        // None in MVP
    pub humanization: Option<HumanizationParams>, // None in MVP
}

// --- Sequence ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum SequenceMode { Solo, Jogo }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct AlternativeMove {
    pub move_id: String, pub confidence: f64, pub rationale: Option<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct MoveRef {
    pub move_id: String,
    pub modifiers: Vec<String>,
    pub confidence: f64,
    pub alternatives: Vec<AlternativeMove>,
    pub annotations: Vec<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct SyncBlock {
    pub p1_move_index: usize, pub p2_move_index: usize, pub phase_fraction: f64,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Sequence {
    pub schema_version: u32,
    pub mode: SequenceMode,
    pub toque_id: String,
    pub tempo_bpm: u32,
    pub p1_moves: Vec<MoveRef>,
    pub p2_moves: Option<Vec<MoveRef>>,
    pub sync_blocks: Vec<SyncBlock>,
}

// --- Library ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum EditAction { Swap, Reorder, Delete, Insert }

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct EditHistoryEntry {
    pub timestamp: String,
    pub action: EditAction,
    pub position: usize,
    pub old_move_id: Option<String>,
    pub new_move_id: Option<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub enum NoteType {
    Solo,
    Jogo { p1_notes: Option<String>, p2_notes: Option<String> },
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct TimestampedNote {
    pub beat_position: Option<f64>, pub text: String, pub created_at: String,
}

/// Standalone practice note not tied to a specific sequence.
/// Stored separately from LibraryEntry in the storage backend under entry type "session_notes".
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct SessionNote {
    pub schema_version: u32,
    pub id: String, pub text: String, pub created_at: String, pub updated_at: String,
}

#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct LibraryEntry {
    pub schema_version: u32,
    pub id: String,
    pub name: String,
    pub tags: Vec<String>,
    pub notes: String,
    pub note_type: NoteType,
    pub timestamped_notes: Vec<TimestampedNote>,
    pub original_prompt: String,
    pub sequence: Sequence,
    pub edit_history: Vec<EditHistoryEntry>,
    pub created_at: String,
    pub updated_at: String,
}

// --- Suggestions ---
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct SuggestionPayload {
    pub move_id: String, pub confidence: f64,
    pub rationale: String, pub has_animation: bool,
}
```

### Schema Generation Pipeline

```mermaid
flowchart LR
    RS[Rust structs<br/>schema-types] -->|serde + schemars| JSON[JSON Schema<br/>content/*/_schema.json]
    RS -->|ts-rs| TS[TS types<br/>packages/web/src/types/generated<br/>apps/api/src/schemas/generated]

    JSON -->|json-schema-to-zod| ZOD[zod schemas<br/>apps/api runtime validation]
    TS --> FE[Frontend type safety]
    TS --> BE[Backend type safety]

    CI[CI: git diff --exit-code<br/>on generated files] -.guards.-> JSON
    CI -.guards.-> TS
```

### Schema versioning and migration

Every content file carries `schema_version: N`. On load:

1. Read `schema_version`.
2. If current → proceed.
3. If older → apply registered migrations in sequence.
4. If newer (unrecognized) → reject with `{ error: "unknown_schema_version", version: N, max_supported: M }`.

Migrations are registered once in `crates/schema-types/src/migrations.rs` and exposed through Rust CLI/server tooling. Browser code validates with generated JSON Schema and asks the server/CLI migration path to migrate older files; it does **not** maintain a second independent migration registry. Migration registry: `BTreeMap<(TypeName, FromVersion, ToVersion), MigrationFn>` or equivalent deterministic map.

---

## 4. Motion Engine — Rust Core + WASM Runtime Adapter

### Core: `crates/motion-core`

Pure Rust library, no I/O, no external runtime deps.

```rust
pub trait MotionEngine {
    fn pose_at(&self, m: &Move, beat_offset: f64) -> Result<Pose, MotionError>;

    fn sequence_poses(
        &self, moves: &[Move],
        beat_range: (f64, f64), sample_rate: f64,
    ) -> Result<Vec<(f64, Pose)>, MotionError>;

    fn jogo_poses(
        &self,
        p1_moves: &[Move], p2_moves: &[Move],
        sync_blocks: &[SyncBlock],
        beat_range: (f64, f64), sample_rate: f64,
    ) -> Result<Vec<(f64, Pose, Pose)>, MotionError>;

    fn project(&self, pose: &Pose, camera: CameraAngle) -> Result<ProjectedPose, MotionError>;
}

pub enum CameraAngle { BackFollow, SideProfile, Mirror, OverTheShoulder, Overhead }

pub struct ProjectedPose {
    pub joints: [(f64, f64); 17],
    pub connections: Vec<(usize, usize)>,
}
```

**First-ship camera:** `BackFollow` only. This is a one-player GTA/RPG-style camera behind and slightly above the player's back, looking forward along the player's facing/movement direction. `SideProfile`, `Mirror`, `OverTheShoulder`, and `Overhead` remain in the enum/roadmap but are not required to render correctly until their post-MVP projection slices.

**BackFollow projection contract:** The camera must make stance width, guard, torso orientation, ground contact, weight transfer, forward steps, retreats, pivots, rasteiras, fintas/feints, and vingativa-style entries readable. This view is iterated with the builder as part of the movement-authoring loop; projection math passing tests is not enough.

**Interpolation:** cubic Hermite spline between keyframes. Bone-length correction pass after interpolation — each bone rescaled to canonical length while preserving joint angles. Tangent estimation must guard against near-zero keyframe spacing: if the denominator is smaller than `1e-9`, return a validation error or use a documented linear fallback rather than dividing by an unstable value.

**Sequence boundary blending:** exit pose of move N blended with entry pose of move N+1 over a configurable window (default 0.25 beats), linear interpolation with bone-length correction.

**Two-player sync (post-MVP):** independent pose streams per player. Sync blocks align `p2_moves[J].start_wall_clock = p1_moves[I].start_wall_clock + phase_fraction × p1_moves[I].duration_wall_clock`, ±1ms.

### Runtime adapter: `packages/web/src/engine/motionWasm.ts`

TypeScript adapter with matching API. It loads WASM, converts generated TypeScript schema types to WASM bindings, maps Rust errors into typed frontend errors, and does no independent motion math:

```typescript
export interface MotionEngineAdapter {
  poseAt(move: Move, beatOffset: number): Pose;
  sequencePoses(moves: Move[], beatRange: [number, number], sampleRate: number): Array<[number, Pose]>;
  jogoPoses(
    p1Moves: Move[], p2Moves: Move[], syncBlocks: SyncBlock[],
    beatRange: [number, number], sampleRate: number,
  ): Array<[number, Pose, Pose]>;
  project(pose: Pose, camera: CameraAngle): ProjectedPose;
}
```

### Golden-vector testing (load-bearing CI gate)

`tests/golden/motion/` contains a curated set of input sequences and the Rust CLI's pose output for each. CI:

1. Runs the Rust CLI on each input → writes expected output files.
2. Runs the browser WASM adapter on the same input → compares field-by-field against expected.
3. Fails if any joint coordinate differs by more than 1e-6 absolute or 1e-9 relative tolerance.

If the divergence is a legitimate change (e.g., improved interpolation), the Rust core is updated first and the golden vectors regenerated. The WASM adapter is then updated only for binding/data-shape changes. Never add browser-side math to make tests pass.

---

## 5. Rhythm Engine — Rust Core + WASM Runtime Adapter

### Core: `crates/rhythm-core`

```rust
pub trait RhythmEngine {
    fn load_toque(&self, toque: &Toque) -> Result<ValidatedToque, RhythmError>;
    fn beat_events(&self, toque: &ValidatedToque, tempo_bpm: u32, beat_range: (f64, f64)) -> Vec<TimedBeatEvent>;
    fn create_beat_clock(&self, toque: &ValidatedToque, tempo_bpm: u32) -> BeatClock;
}

pub struct TimedBeatEvent {
    pub beat: f64, pub wall_clock_ms: f64,
    pub instrument: String, pub note: String,
    pub accent: bool, pub velocity: f64,
    pub is_downbeat: bool, pub is_bar_boundary: bool,
}

pub struct BeatClock { pub tempo_bpm: u32, pub ms_per_beat: f64 }
```

**Beat math:** `ms = (beat / tempo_bpm) * 60_000`. Round-trip: `ms_to_beat(beat_to_ms(b)) == b` within 1e-9. Phase fraction: `phase_fraction_to_ms(S, D, F) == beat_to_ms(S + F*D)`.

**Beat event validation:** `BeatEvent.note` and `stroke_type` remain strings for schema flexibility, but `rhythm-core` validates them against per-instrument allowed note/stroke sets. Unknown notes fail validation with descriptive errors; typoed strokes must not silently disappear from playback or golden vectors.

### Runtime: `packages/web/src/engine/rhythmWasm.ts` + `BeatClock.ts`

Same API through a TypeScript WASM adapter, same golden-vector policy. `BeatClock` is the single authoritative timing source for the entire system — animation, optional DrumCue, export, editor preview, and post-MVP audio all derive time from one instance.

---

## 6. WASM Boundary — Active MVP Browser Runtime

`crates/motion-wasm` and `crates/rhythm-wasm` (or one combined wasm crate if implementation proves simpler) expose the Rust motion/rhythm APIs to the browser. This replaces the earlier TypeScript engine-port plan to avoid continuous two-place math maintenance.

**Rationale:** The initial WASM setup cost is lower-risk than maintaining Rust and TypeScript math implementations in parallel. Canvas draw and future Carybé inference may still dominate frame time, but engine correctness is better served by one math implementation.

```mermaid
flowchart LR
    RS[Rust motion/rhythm core] --> WASM[wasm-pack build]
    WASM --> ADAPT[TypeScript adapters<br/>motionWasm/rhythmWasm]
    ADAPT --> WEB[Playback, renderer, editor]
    RCLI[Rust CLIs] -.golden vectors.-> ADAPT
```

**Acceptance:** WASM adapter output matches Rust CLI output within 1e-6 absolute / 1e-9 relative tolerance. The spec does not require bit-identical f64 output across CLI/WASM/browser serialization paths.

---

## 7. Renderer Interface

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

export interface ColorScheme {
  head: string; torso: string;
  leftArm: string; rightArm: string;
  leftLeg: string; rightLeg: string;
  accent: string;  // phosphor, machine-state only
}

export interface ViewConfig {
  cameraAngle: 'backFollow' | 'mirror' | 'overTheShoulder' | 'sideProfile' | 'overhead';
  flipHorizontal: boolean;
  showGroundPlane: boolean;
}
```

### StickFigureRenderer

Canvas 2D drawing:

- **Variable line thickness per body region** (thicker torso/thighs, thinner forearms/shins).
- **Rounded joint markers** with subtle shadow.
- **Earth-tone palette** (terreiro clay `#8B3A1F`, berimbau wood `#6B4226`, smoke charcoal `#2A2423`, aged paper `#E8DDC7`).
- **One electric phosphor accent** (`#C4F54A`) reserved for machine-state indicators — active beat highlight, parser confidence, trajectory prediction, alternative lineage branch. Never decorative.
- **Ground plane shadow line** for spatial context.
- **Color-vision-deficiency-safe** P1/P2 differentiation (tested with Deuteranopia and Protanopia filters).
- **Figure flipping** for Mirror view.

### CarybeRenderer

Same `Renderer` interface. Takes projected 2D joint positions → passes through Carybé ONNX model → draws styled output to Canvas. Inference via `onnxruntime-web` or WebGPU runtime. Target: 15 fps at 720p on M1 / GTX 1650. If missed, degrade to export-only (see fallback flow below).

```mermaid
flowchart TD
    Start[CarybeRenderer.renderFrame] --> GetPose[ProjectedPose from engine]
    GetPose --> Inf[ONNX inference<br/>style transfer]
    Inf --> CheckPerf{Frame time<br/>&lt; 66ms?}
    CheckPerf -->|Yes| Draw[Draw styled output to Canvas]
    CheckPerf -->|No for 3+ frames| Degrade[Emit SystemStatus warning<br/>kind: carybe_perf_degraded]
    Degrade --> Fallback[Fallback: render stick figure<br/>for interactive; Carybé for export only]
    Draw --> Done[Frame complete]
    Fallback --> Done
```

---

## 8. Audio Layer (TypeScript + Web Audio API)

**Drum sounds are the deepest domain concern.** The post-MVP sound release is not a decorative media layer; it is the audible expression of capoeira timing, practice context, and trust. The implementation can start simple, but the architecture must treat drum/atabaque timing as domain-critical rather than as interchangeable UI sound.

Phase 1 only needs a tiny optional `DrumCue` subscriber: one useful drum/metronome pulse tied to the Beat_Clock, muted by default or clearly lightweight, with no authenticity claim and no export requirement.

The post-MVP sound release introduces the full `AudioBackend` / `SoundPalette` seam. The first serious palette is not generic sound: it is drum/atabaque-first, with berimbau, pandeiro, and caxixi explicitly modeled as the capoeira bateria surface. The timing model is more important than museum-grade timbral realism, but the instrument vocabulary must stay specific. Authentic berimbau/bateria samples and nontraditional palettes, including techno, are later packs on the same interface.

Two playback contexts:

- **Drill/move mode:** atabaque/drum primary driver (louder, more prominent).
- **Sequence/jogo mode:** berimbau leads the full bateria when available.

```typescript
export interface SoundPalette {
  id: string;
  label: string;
  schedule(events: TimedBeatEvent[], ctx: AudioContext, destination: AudioNode): void;
}

export interface AudioBackend {
  init(): Promise<void>;
  setPalette(palette: SoundPalette): void;
  scheduleBeatEvents(events: TimedBeatEvent[]): void;
  setInstrumentMute(instrument: string, muted: boolean): void;
  setInstrumentVolume(instrument: string, volume: number): void;
  pause(): void;
  resumeFromBeat(beat: number, cfg: BeatClockConfig): void;
  renderOffline(events: TimedBeatEvent[], durationMs: number): Promise<AudioBuffer>;
  dispose(): void;
}

export interface SampleBank {
  instrument: string;
  strokes: Map<string, AudioBuffer>;  // stroke_type -> decoded sample
}
```

**Synthesis fallback per instrument (when samples unavailable):**

| Instrument | Stroke | Synthesis |
|---|---|---|
| Atabaque open | resonant | 110 Hz sine + noise burst + bandpass + medium decay |
| Atabaque slap | sharp | 200 Hz sine + noise burst + highpass + short decay |
| Atabaque bass | deep | 60 Hz sine + lowpass + long decay |
| Atabaque muted | dead | 80 Hz sine + noise burst + lowpass + very short decay |
| Berimbau dobrão | — | 220 Hz sine + bandpass + exp decay |
| Berimbau solta | — | 330 Hz sine + bandpass + shorter decay |
| Berimbau presa | — | 440 Hz sine + bandpass + very short decay, muted |
| Caxixi | — | white noise + highpass + very short decay |
| Pandeiro open | ring | noise burst + bandpass (mid) + short decay + ring |
| Pandeiro slap | — | noise burst + highpass + very short decay |
| Pandeiro thumb | roll | rapid noise bursts + bandpass + tremolo |

**Scheduling:** `AudioContext.currentTime` with 100ms pre-scheduling. Each instrument has its own `GainNode` for independent mute/volume. Audio-visual sync <10ms (measured).

**Sound palette swap:** identical timing interface. When `SampleBank` is loaded, `AudioBufferSourceNode` replaces oscillators. When an experimental palette is loaded, it maps the same beat events to different timbres. Scheduling logic and Beat_Clock semantics are unchanged.

**Offline export:** `OfflineAudioContext` renders the same beat events to an `AudioBuffer` → encoded to WAV for ffmpeg muxing.

---

## 9. Playback Engine

```typescript
export interface PlaybackEngine {
  subscribe(s: PlaybackSubscriber): void;
  unsubscribe(s: PlaybackSubscriber): void;
  loadSequence(sequence: Sequence, toque: Toque, moves: Map<string, Move>): void;
  play(): void;
  pause(): void;
  scrubToBeat(beat: number): void;
  isPlaying(): boolean;
  currentBeat(): number;
  totalBeats(): number;
}

export interface PlaybackSubscriber {
  onBeatUpdate(beat: number, wallClockMs: number): void;
  onPlayStateChange(playing: boolean): void;
}
```

Drives a `requestAnimationFrame` loop. Each frame:

1. Read `performance.now()`.
2. Translate to beat via `BeatClock.ms_to_beat`.
3. Notify all subscribers with `onBeatUpdate`.
4. Subscribers (renderers, audio, editor highlight) update independently.

Target: 30 fps for first-ship visual playback. Post-MVP audio adds <10ms audio-visual sync. One BeatClock per playback session.

---

## 10. Parser (TypeScript — Hono + zod + LLMProvider)

### API Contract

```http
POST /parse
Content-Type: application/json

{
  "prompt": "jinga, armada, quesada, bencao, martelo, mi-lua compasso, mia lua frent",
  "mode": "solo",
  "context": {
    "preferred_toque": "sao_bento_grande_regional",
    "school": "default"
  }
}

→ 200
{
  "sequence": { "schema_version": 1, "mode": "solo", "toque_id": "...",
                "tempo_bpm": 80, "p1_moves": [...], "p2_moves": null,
                "sync_blocks": [] },
  "unresolved_spans": [],
  "parse_metadata": {
    "provider": "configured-primary", "model": "provider-model", "latency_ms": 1200,
    "prompt_tokens": 45, "completion_tokens": 120
  }
}
```

### Internals

```mermaid
flowchart LR
    In[Prompt text] --> Pre[Pre-process<br/>normalize, split on delimiters]
    Pre --> Alias[Alias resolver<br/>Levenshtein + phonetic]
    Alias --> LLM[LLM structured output<br/>LLMProvider + zod schema]
    LLM --> Retry{Valid<br/>zod parse?}
    Retry -->|No, &lt;3 retries| LLM
    Retry -->|No, 3 retries| Err503[503 parse_failed]
    Retry -->|Yes| Post[Post-process<br/>flag low-conf, preserve spans]
    Post --> Out[Sequence JSON]
```

**LLMProvider interface:**

```typescript
export interface LLMProvider {
  generateStructured<T extends z.ZodType>(
    prompt: string,
    schema: T,
    options?: { maxRetries?: number; timeoutMs?: number },
  ): Promise<z.infer<T>>;
}

export class OllamaProvider implements LLMProvider {
  // POST http://localhost:11434/api/chat with format: "json"
  // zod.parse the response; retry up to 3 times on invalid
}
// HostedProvider adapters use provider-native structured output when configured.
// OllamaProvider remains available for local/offline parsing, but is not assumed to meet first-ship quality/latency.
```

**Error taxonomy:**

| Condition | Response | Timeout |
|---|---|---|
| Empty/whitespace prompt | 400 `empty_prompt` | — |
| Configured provider unreachable | 503 `llm_unavailable` | 5s |
| Invalid structured output (3 retries) | 500 `parse_failed` | — |
| Valid parse, low confidence per move | 200 + confidence flags | — |

**First-ship provider policy:** the parser must be provider-agnostic. A hosted structured-output provider may be the primary first-ship configuration for accuracy and latency; Ollama remains supported for local/offline use. The UI must preserve prompt text and allow manual chip editing when the provider is unavailable.

---

## 11. Storage Backend

```typescript
export interface StorageBackend {
  save(entryType: string, id: string, data: unknown): Promise<void>;
  load<T>(entryType: string, id: string): Promise<T>;
  list<T>(entryType: string, filters?: Record<string, unknown>): Promise<T[]>;
  delete(entryType: string, id: string): Promise<void>;
  search<T>(entryType: string, query: string): Promise<T[]>;
  exportAll(entryType: string): Promise<Buffer>;
  importArchive(entryType: string, archive: Buffer): Promise<number>;
}

export class LocalJsonStorageBackend implements StorageBackend {
  constructor(private basePath: string) {}

  async save(entryType: string, id: string, data: unknown): Promise<void> {
    const dir = path.join(this.basePath, entryType);
    await fs.mkdir(dir, { recursive: true });
    const filePath = path.join(dir, `${id}.json`);
    const tmpPath = `${filePath}.tmp`;
    await fs.writeFile(tmpPath, JSON.stringify(data, null, 2));
    await fs.rename(tmpPath, filePath);  // atomic
  }
  // ... load, list, delete, search, exportAll, importArchive
}
```

Entry types: `"sequences" | "ontology" | "moves" | "toques" | "poses" | "session_notes"`.

---

## 12. Suggestion Engine

```typescript
export interface SuggestionEngine {
  suggest(
    precedingMoves: string[],
    ontology: Record<string, OntologyEntry>,
    libraryCorpus: LibraryEntry[],
    maxSuggestions?: number,
  ): Promise<SuggestionPayload[]>;
}

export class HeuristicSuggestionEngine implements SuggestionEngine {
  // 1. Filter by exit→entry pose compatibility (Euclidean distance threshold)
  // 2. Rank by category transition rules (ataque→esquiva, ginga→ataque)
  // 3. Boost moves frequently seen after precedingMoves[-1] in library corpus
}
```

Interface stable; future ML upgrade doesn't touch consumers. Suggestions are post-MVP. When enabled, library-frequency weighting is gated until there are at least 10 saved sequences; before that threshold the engine either uses curated deterministic transition rules or returns an empty list with a visible cold-start state.

---

## 13. SystemStatus Store + WarningsPanel (No-Silent-Fallback Implementation)

Every subsystem pushes typed warnings to a single store. One `WarningsPanel` renders them.

```typescript
export type Warning =
  | { kind: 'low_confidence_parse'; chipId: string; confidence: number }
  | { kind: 'no_animation'; moveId: string }
  | { kind: 'incomplete_toque_pattern'; toqueId: string; instrument: string }
  | { kind: 'export_failure'; stage: 'rendering' | 'audio' | 'muxing' | 'io'; detail: string }
  | { kind: 'suggestion_unavailable' }
  | { kind: 'conflict_set'; moveId: string; field: string }
  | { kind: 'llm_unavailable'; detail: string }
  | { kind: 'audio_context_failed'; detail: string }
  | { kind: 'carybe_perf_degraded' }
  | { kind: 'schema_migration_applied'; type: string; from: number; to: number };

export interface SystemStatusStore {
  push(w: Warning): void;
  clear(predicate: (w: Warning) => boolean): void;
  subscribe(listener: (warnings: Warning[]) => void): () => void;
  current(): Warning[];
}
```

**CI gate:** a test checks that every declared warning kind is emitted by at least one subsystem, preventing silent-swallow regressions.

**UI treatment matrix:**

| Warning kind | Visual treatment | Location |
|---|---|---|
| `low_confidence_parse` | Warning-color chip border + confidence tooltip | MoveChip |
| `no_animation` | Placeholder silhouette + "no animation yet" badge | MoveChip + Renderer + Glossary |
| `incomplete_toque_pattern` | Muted instrument icon + banner | PlaybackControls |
| `export_failure` | Modal with failure stage + action | ExportDialog |
| `suggestion_unavailable` | Empty slot with cold-start/disabled state when suggestions are enabled post-MVP | Suggestion_Slot |
| `conflict_set` | Conflict icon + "pick your school's version" dropdown | MoveChip |
| `llm_unavailable` | Banner + retry button | PromptInput |
| `carybe_perf_degraded` | "Export only" badge on style switcher | ViewGrid |

---

## 14. Exporter (First-Ship Quick Path + Post-MVP Reproducible Path)

```mermaid
sequenceDiagram
    participant User
    participant UI as Frontend
    participant API as Backend
    participant RE as Rust CLIs
    participant FE as Frontend Renderer
    participant FF as ffmpeg

    Note over User,FF: First ship quick path — Chrome browser-native, silent visual
    User->>UI: Export (quick)
    UI->>FE: Start MediaRecorder on Back-Follow Canvas
    FE->>FE: Play sequence, capture stream
    FE-->>UI: webm Blob or GIF frames
    UI->>User: Download file

    Note over User,FF: Post-MVP reproducible path — CLI/ffmpeg
    User->>UI: Export (reproducible)
    UI->>API: POST /export {sequence, views, format, style, repro:true}
    API->>RE: cli-timeline + cli-project + cli-render-plan
    RE-->>API: Frame plan (JSON)
    API->>FE: Render frames headless (or request frame images)
    FE-->>API: PNG frames
    API->>API: OfflineAudioContext → WAV (post-MVP sound)
    API->>FF: ffmpeg -i frames -i audio -c:v libx264 -c:a aac out.mp4
    FF-->>API: output.mp4
    API-->>UI: Download URL
    UI->>User: Download file
```

**Quick path (first-ship default):** `MediaRecorder` captures the Back-Follow Canvas to webm in Chrome. GIF export may use captured frames or a client-side GIF encoder. First-ship export is silent even if the optional DrumCue exists.

**Reproducible path (post-MVP):** CLI-orchestrated for determinism, batch exports, headless CI smoke tests. Requires ffmpeg.

Formats: first ship webm/GIF in Chrome. Post-MVP mp4 (video + audio), gif (frames + separate audio file offer), and webm.

Audio default: silent first ship. Post-MVP sound release adds audio-bearing export and silent export as an option.

---

## 15. CLI Toolkit

**Rust CLIs** (`crates/cli-*`):

| Command | Input | Output |
|---|---|---|
| `cli-validate --input FILE` | content JSON | validation result, exit 0/1 |
| `cli-timeline --sequence S --toque T` | JSON | beat event stream JSON |
| `cli-project --pose P --camera C` | JSON | ProjectedPose JSON |
| `cli-pose-at-beat --move M --beat B` | JSON + number | Pose JSON |
| `cli-render-plan --sequence S --views V` | JSON | frame-by-frame render plan |
| `cli-export-plan --render-plan P --format F` | JSON | ffmpeg command plan |

**TypeScript CLIs** (`cli/`):

| Command | Input | Output |
|---|---|---|
| `parse --prompt "..." [--mode solo\|jogo]` | text | Sequence JSON |
| `eval-parse [--corpus PATH] [--threshold 0.8]` | — | accuracy report JSON, exit 0/1 |
| `library-list [--tag T] [--mode M]` | filters | entry summaries |
| `library-save < entry.json` | JSON | confirmation |
| `library-export [--format zip] [--filter ...]` | — | archive file path |
| `suggest --preceding "ginga,armada" [--max 5]` | args | SuggestionPayload[] JSON |

All commands: JSON in, JSON out; exit 0/1/2; machine-readable errors on stderr; `--pretty` flag for human output.

**Pipe composability example:**

```bash
echo "jinga armada quesada bencao martelo mi-lua compasso mia lua frent" | parse \
  | cli-validate \
  | cli-timeline --toque sao_bento_grande_regional --tempo 80 \
  | cli-render-plan --views solo
```

---

## 16. Data Model — Entity Relationships

```mermaid
erDiagram
    OntologyEntry ||--o{ ConflictSet : has
    OntologyEntry ||--o| Move : "animated by"
    Move ||--|{ Keyframe : contains
    Keyframe ||--|| Pose : "snapshot of"
    Pose ||--|{ Joint : contains
    Move ||--o{ InteractionWindow : defines

    Toque ||--|{ InstrumentPattern : contains
    InstrumentPattern ||--|{ BeatEvent : contains

    Sequence ||--|{ MoveRef : "P1 moves"
    Sequence ||--o{ MoveRef : "P2 moves"
    Sequence ||--o{ SyncBlock : "timing sync"
    MoveRef }|--|| OntologyEntry : references
    MoveRef ||--o{ AlternativeMove : alternatives

    LibraryEntry ||--|| Sequence : wraps
    LibraryEntry ||--o{ EditHistoryEntry : tracks
    LibraryEntry ||--o{ TimestampedNote : annotates

    SuggestionPayload }|--|| OntologyEntry : suggests
```

---

## 17. UX Flows (New — Polish Pass)

### Flow A: First-time user → parsed → played → saved

```mermaid
flowchart TD
    Start([User opens app]) --> Empty[Empty state:<br/>'Type a sequencia from class']
    Empty --> Type[User types:<br/>'jinga armada quesada bencao martelo mi-lua compasso mia lua frent']
    Type --> Submit[Click Parse]
    Submit --> Parsing[Loading: 1-3s<br/>LLM structured output]
    Parsing --> Chips[ChipStrip renders<br/>colored by confidence]
    Chips --> Low{Any low-<br/>confidence chip?}
    Low -->|Yes| Warn[Yellow/orange border +<br/>confidence tooltip]
    Low -->|No| Ready[All chips green]
    Warn --> Inspect[User clicks low-conf chip]
    Inspect --> Alts[Alternatives dropdown<br/>with Move_Previews]
    Alts --> Swap[User swaps or confirms]
    Swap --> Ready
    Ready --> Play[User clicks Play]
    Play --> FirstFrame[First frame &lt; 1s<br/>back-follow stick figure<br/>beat indicator visible]
    FirstFrame --> Watch[User watches, scrubs,<br/>iterates if needed]
    Watch --> Save[User clicks Save]
    Save --> Dialog[Name + tags + notes dialog]
    Dialog --> Stored([LibraryEntry persisted])
```

### Flow B: Return user → library → load → edit → export

```mermaid
flowchart TD
    Start([User opens app]) --> Lib[Navigate to Library]
    Lib --> List[LibraryList renders<br/>with filters]
    List --> Filter[Filter by tag/toque/mode]
    Filter --> Pick[User picks a saved entry]
    Pick --> Load[Sequence loads into<br/>PlaybackEngine + Editor]
    Load --> Play[Play back-follow view]
    Play --> Edit{Needs<br/>edit?}
    Edit -->|Yes| ChipEdit[Swap / reorder / insert / delete]
    Edit -->|No| ExportClick[Click Export]
    ChipEdit --> Play
    ExportClick --> Opts[ExportDialog:<br/>format and clip length]
    Opts --> MR[MediaRecorder<br/>captures Back-Follow Canvas]
    MR --> Download([Download file])
```

Post-MVP export restores the fuller ExportDialog surface: selectable views, grid layout, renderer/style selection when more than one renderer exists, quick vs reproducible path, and ffmpeg/audio muxing for audio-bearing export. First ship narrows the flow, but the export architecture keeps the larger path.

### Flow C: Book-grounded move authoring

```mermaid
flowchart TD
    Start([Builder selects move]) --> Corpus[Review reference-corpus notes<br/>book mechanics + illustration refs]
    Corpus --> Draft[LLM may draft mechanics summary<br/>and rough keyframe plan]
    Draft --> Move[Create or load Move JSON]
    Move --> Refine[Builder edits 17-joint keyframes<br/>direct JSON first ship]
    Refine --> Beats[Set beat offsets<br/>numeric fields in JSON]
    Beats --> IW{Interactive<br/>move?}
    IW -->|Yes| Windows[Define InteractionWindows:<br/>start/end beat, threat joint,<br/>threat direction, responses]
    IW -->|No| Meta[Set metadata:<br/>name, aliases, category, tags]
    Windows --> Meta
    Meta --> Preview[Preview with StickFigureRenderer]
    Preview --> Valid{Schema<br/>valid?}
    Valid -->|No| Fix[Show errors inline, fix]
    Fix --> Refine
    Valid -->|Yes| Human[🔴 HUMAN GATE: verify Back-Follow View<br/>for first ship; all available angles later]
    Human --> Export[Save content/moves/&lt;id&gt;.json<br/>and content/ontology/&lt;id&gt;.json]
    Export --> Done([Move in library])
```

### Flow C2: Gold Regional Standard movement loop

```mermaid
flowchart TD
    Draft[Draft move keyframes] --> Render[Render in Back-Follow View<br/>with São Bento Grande timing]
    Render --> Review[Builder reviews form, guard,<br/>weight transfer, footwork, rhythm]
    Review --> Good{Gold Regional<br/>Standard?}
    Good -->|No| Revise[Revise poses, timing,<br/>camera distance/height]
    Revise --> Render
    Good -->|Yes| Approve[Mark move BuilderValidated<br/>and GoldRegionalApproved]
```

Every first-ship animated move passes this loop before it is treated as shippable content. The loop is especially important for steps, forward movement, rasteiras, fintas/feints, and vingativa-style entries because these depend on body orientation, ground contact, weight transfer, and rhythm, not just keyframe interpolation.

### Flow C3: Post-MVP visual Authoring Tool UI (preserved)

```mermaid
flowchart TD
    Start([User opens Authoring Tool]) --> Move[Create or load Move JSON]
    Move --> JointCanvas[Canvas shows 17-joint skeleton]
    JointCanvas --> Refine[User drags joints manually]
    Refine --> Pick[Add / duplicate / delete keyframes]
    Pick --> Beats[User sets beat offsets<br/>numeric input]
    Beats --> IW{Interactive<br/>move?}
    IW -->|Yes| Windows[Define InteractionWindows:<br/>start/end beat, threat joint,<br/>threat direction, responses]
    IW -->|No| Meta[Set metadata:<br/>name, aliases, category, tags]
    Windows --> Meta
    Meta --> Preview[Preview animation<br/>in active camera views]
    Preview --> Valid{Schema<br/>valid?}
    Valid -->|No| Fix[Show errors inline, fix]
    Fix --> Refine
    Valid -->|Yes| Human[HUMAN GATE: verify from<br/>all active camera angles]
    Human --> Export[Export to content/moves/&lt;id&gt;.json]
    Export --> Done([Move in library])
```

This flow is not part of first ship. It is preserved so the visual Authoring Tool does not disappear from the roadmap when the first seven moves are hand-authored directly from corpus notes and human correction.

### Flow D: Human verification gate (filesystem-authoritative)

```mermaid
sequenceDiagram
    participant Agent
    participant FS as Filesystem<br/>(spec/gates/)
    participant Notify as notify_human_gate.ts
    participant Human
    participant Ch as Notify Channel<br/>(WhatsApp/email/desktop)

    Agent->>FS: write spec/gates/pending/TASK-001.md
    Agent->>Notify: invoke with task_id
    Notify->>Ch: send payload (if configured)
    Ch-->>Human: notification (best effort)
    Agent->>FS: poll pending/approved/rejected

    Note over Human: Reviews artifact, video, PR
    Human->>FS: move to approved/ OR rejected/

    FS-->>Agent: poll detects resolution
    Agent->>Agent: resume (approved) or revise (rejected)
```

Filesystem is authoritative. Notification channels are best-effort. An agent can resume deterministically even if notifications fail.

---

## 18. Correctness Properties (19 — Preserved, Phased)

Each property uses `fast-check` (TS adapters/API) or `proptest` (Rust) with ≥100 iterations. Tags format: `Feature: capoeira-sequencia-mvp, Property N: <summary>`. First ship implements the properties needed by the first loop; post-MVP properties stay listed so they are not lost.

### P1. Schema Round-Trip Preservation (all core types)

*For any* valid first-ship Pose / Move / Toque / Sequence / LibraryEntry / OntologyEntry, serialize → deserialize produces identical instance. Future fields remain covered as they activate.
**Validates:** 2.6, 3.10, 4.10, 6.12, 11.8, 31.5.

### P2. Ontology Alias Resolution

*For any* OntologyEntry with aliases, every alias and the canonical name resolve to the same canonical ID.
**Validates:** 2.2, 6.2. *(Small domain — unit tests acceptable; property test kept for completeness.)*

### P3. Ontology Fuzzy Match Ranking

*For any* non-matching string, fuzzy suggestions (if any) are ranked by edit distance ascending.
**Validates:** 2.3.

### P4. Schema Validation Rejects Invalid Data

*For any* JSON violating schema (missing required, wrong types, out-of-range, unknown future version), validator rejects with descriptive errors.
**Validates:** 2.7, 4.7, 30.4.

### P5. Motion Engine Produces Valid Poses

*For any* valid Move (≥2 keyframes) and beat offset ∈ [0, duration_beats], `pose_at` produces a Pose with 17 joints, all finite 3D coords. Projection through `BackFollow` yields 17 finite 2D pairs in first ship; future camera angles use the same property as they activate.
**Validates:** 3.1, 3.2, 3.8.

### P6. Bone-Length Invariant

*For any* Pose from the Motion Engine, Euclidean distance between every connected joint pair equals canonical bone length within 0.001.
**Validates:** 3.3.

### P7. Engine Determinism

*For any* valid inputs to Motion or Rhythm engines in the same runtime, two identical calls produce identical output. Cross-runtime CLI/WASM comparisons use P19 tolerance rather than bit-identical f64 requirements.
**Validates:** 3.4, 4.5, 31.1.

### P8. Sequence Boundary Continuity

At the boundary between move N and N+1, joint positions lie within the convex hull of the two endpoint poses (±bone-length tolerance).
**Validates:** 3.5.

### P9. Two-Player Pose Independence (post-MVP)

Modifying P2's move list does not change any P1 pose at any beat offset (and vice versa), except where coupled by SyncBlocks.
**Validates:** 3.6.

### P10. Sync Block Timing Alignment (post-MVP)

*For any* SyncBlock, P2's move J wall-clock start = P1's move I wall-clock start + (F × P1 move I duration), ±1ms.
**Validates:** 3.7.

### P11. Beat Clock Timing Math

`beat_to_ms(B) == (B / tempo_bpm) * 60000`; round-trip within 1e-9; phase fraction consistent with beat translation.
**Validates:** 4.3, 4.4.

### P12. Parser Confidence Threshold Flagging

Every move token with confidence <0.7 is flagged ambiguous and has ≥0 alternatives; every token ≥0.7 is not flagged.
**Validates:** 6.3. *(Tests post-processing layer; LLM itself is non-deterministic. Pair with eval harness.)*

### P13. Parser Delimiter and Modifier Handling

*For any* prompt built from ontology names joined by supported delimiters with supported modifiers, parser produces ≥ distinct move count (accounting for repetitions).
**Validates:** 6.5. *(Tests deterministic pre-processing layer, not LLM.)*

### P14. Parser Unresolved Span Preservation

*For any* prompt, union of resolved move spans + unresolved spans covers all non-whitespace content.
**Validates:** 6.6.

### P15. Suggestion Ranking and Pose Compatibility (post-MVP)

*For any* partial sequence ≥1, suggestions ranked by confidence descending; each suggested move's entry pose is compatible with preceding exit pose (Euclidean joint distance below threshold).
**Validates:** 8.1, 8.5.

### P16. Storage Atomic Save Integrity

If save is interrupted after partial write, previously stored data remains intact and loadable.
**Validates:** 13.5.

### P17. Storage Export/Import Round-Trip

Export all entries → import into empty backend → entries identical to originals.
**Validates:** 13.6, 13.7.

### P18. Schema Migration Preserves Data

*For any* valid instance at version N, migrate N→N+1 yields valid N+1 instance; all shared fields retain values; full chain from any historical version to current produces valid current-version instance.
**Validates:** 18.6, 30.2, 30.3.

### P19. Engine Equivalence (WASM Adapter ≡ Rust CLI)

*For any* valid input to motion or rhythm engines, browser WASM adapter output matches Rust CLI output within 1e-6 absolute / 1e-9 relative tolerance.
**Validates:** 3.9, 27.3, 30.4.

**Property tests by module:**

| Module | Properties | Library |
|---|---|---|
| `crates/schema-types` | P1, P4 | `proptest` |
| `crates/motion-core` | P5, P6, P7, P8, P9, P10 | `proptest` |
| `crates/rhythm-core` | P7, P11 | `proptest` |
| `packages/web/src/engine` | P19 (via golden vectors against WASM adapters) | `vitest` + `fast-check` |
| `apps/api/parser` | P12, P13, P14 | `vitest` + `fast-check` |
| `apps/api/storage` | P16, P17 | `vitest` + `fast-check` |
| `apps/api/suggestion` | P15 | `vitest` + `fast-check` |
| `apps/api/schemas` | P1 (TS-side), P18 | `vitest` + `fast-check` |

---

## 19. Error Handling

Layered error taxonomy:

| Layer | Error Type | Strategy |
|---|---|---|
| Rust Core | `Result<T, E>` with typed errors | No panics, no unwraps in lib code |
| Rust CLI | exit 0/1/2 + JSON stderr | Machine-readable errors |
| TS Backend | Hono HTTP errors + zod ValidationError | Structured JSON responses |
| Frontend | try/catch at API boundaries + SystemStatus warnings | User-visible messages |
| Offline pipelines | Python exceptions logged + builder review | Draft status in output JSON |

### Error scenarios

| Scenario | Response | Timeout |
|---|---|---|
| Empty prompt | 400 `empty_prompt` | — |
| Configured LLM provider unreachable | 503 `llm_unavailable` | 5s |
| LLM returns unparseable JSON (3 retries) | 500 `parse_failed` | — |
| Invalid content file | Reject with all validation errors | — |
| Unknown future schema version | Reject with `unknown_version` | — |
| Older schema version | Auto-migrate, log, emit `schema_migration_applied` warning | — |
| Move not found in library | `MotionError::MoveNotFound`, renderer shows placeholder | — |
| File not found on load | Not-found error, skip in list, continue | — |
| Write failure | Atomic save ensures no corruption; return error | — |
| ffmpeg missing | Clear error with install instructions; offer quick path fallback | — |
| Incomplete toque pattern | UI warning, play available instruments | — |
| AudioContext creation failure | Silent mode + visual playback + warning | — |

### No silent fallback policy (concrete UI treatments)

See §13 SystemStatus UI treatment matrix. The rule: every failure mode must produce a visible warning. CI enforces one warning kind per documented failure mode.

---

## 20. Testing Strategy

### Pyramid

```mermaid
graph TB
    E2E[End-to-End Smoke Tests<br/>5-10 tests]
    INT[Integration Tests<br/>~50 tests]
    PROP[Property-Based Tests<br/>19 properties × 100+ iterations each]
    UNIT[Unit Tests + Golden Outputs<br/>~200 tests]

    E2E --> INT
    INT --> PROP
    PROP --> UNIT

    style E2E fill:#f4a261
    style INT fill:#e9c46a
    style PROP fill:#2a9d8f,color:#fff
    style UNIT fill:#264653,color:#fff
```

### Layer 1: Property-based tests (see §18)

### Layer 2: Unit tests + golden outputs

Unit tests cover specific examples, edge cases, error conditions. Golden outputs cover CLI commands:

```text
tests/golden/
├── motion/
│   ├── ginga.input.json
│   ├── ginga.expected-poses.json   # Rust CLI output, WASM adapter must match
│   └── ...
├── rhythm/
│   ├── sao_bento_grande.input.json
│   └── sao_bento_grande.expected-events.json
└── cli/
    ├── validate/
    ├── timeline/
    ├── project/
    └── ...
```

### Layer 3: Integration tests

- **Parser integration:** deterministic parser post-processing tests first; provider integration tests run against the configured provider and are allowed to be separately gated from offline CI.
- **Storage integration:** full save/load/list/search/delete cycle against local filesystem.
- **Export integration:** first ship generates a 2-3s Chrome webm/GIF clip and verifies output is non-empty and decodable; mp4/ffmpeg export is post-MVP.
- **Engine equivalence:** batch-run golden vectors in CI; fail on any WASM adapter divergence beyond tolerance.

### Layer 4: End-to-end smoke tests

1. **Parse → Edit → Save:** prompt → sequence → save → load → verify identical.
2. **Parse → Play:** prompt → PlaybackEngine load → verify beat events generated.
3. **Save → Export:** saved sequence → export webm/GIF → verify file exists, non-empty, valid.
4. **Ontology → Editor:** load ontology → verify initial seven moves resolve by canonical name and aliases, including messy class-note spellings. Glossary E2E is post-MVP.
5. **CLI Pipeline:** `echo "jinga armada quesada bencao martelo mi-lua compasso mia lua frent" | parse | cli-validate | cli-timeline` — each stage valid JSON.

### Eval harness (parser-specific)

Post-MVP gold corpus of 20+ labeled prompt-expected pairs, seeded from real corrected prompts. Metrics: per-move accuracy, sequence-level accuracy, alias resolution accuracy, confidence calibration, confidence-weighted score. Regression tracking via timestamped results. Once activated, CI fails if accuracy drops >2%.

**Corpus format:**

```json
{
  "corpus_version": "1.0.0",
  "entries": [
    {
      "id": "eval-001",
      "prompt": "jinga armada quesada bencao martelo mi-lua compasso mia lua frent",
      "expected_sequence": {
        "mode": "solo",
        "p1_moves": [
          {"move_id": "ginga", "modifiers": []},
          {"move_id": "armada", "modifiers": []},
          {"move_id": "queixada", "modifiers": []},
          {"move_id": "bencao_kick", "modifiers": []},
          {"move_id": "martelo", "modifiers": []},
          {"move_id": "meia_lua_de_compasso", "modifiers": []},
          {"move_id": "meia_lua_de_frente", "modifiers": []}
        ]
      },
      "source": "class_notes_2024_03_15",
      "difficulty": "easy",
      "tags": ["solo", "basic"]
    }
  ]
}
```

### Runners

| Language | Runner | Config |
|---|---|---|
| Rust | `cargo test` | `proptest.toml` (iteration count via PROPTEST_CASES) |
| TS | `vitest` | `vitest.config.ts`; CI uses `--run` (no watch) |
| E2E | `vitest` + subprocess | Custom harness invoking CLIs + HTTP endpoints |

### Dual testing balance

- **Property tests** for input-space coverage (Rust core, parser logic layers).
- **Unit tests** for specific examples, integration points, edge cases.
- **Avoid over-testing:** if a property covers "all valid Poses round-trip," do not also write 20 unit tests for specific poses. Write 2–3 for documentation.

---

## 21. Reference Corpus, Capoeira Mestre/Surveyor, and Book Ingestion Design

### First-ship curated corpus workflow

The first ship does not wait for automated PDF ingestion or ML critique, but it does use books as movement evidence. For the initial seven moves, content authors create one curated note file per move under `content/reference-corpus/first-ship/`.

Each note file records:

- canonical move id and aliases, including class-note spellings;
- source book title/author/page or section where available;
- short mechanics summary in the builder's words;
- illustration or photo references when available;
- suggested keyframe beats and body-shape checkpoints;
- rights metadata (`internal_only`, `allow_verbatim`, `max_quote_words`);
- builder review status and rationale.

The LLM may help summarize source mechanics and propose rough keyframe checkpoints, but its output is a draft. The builder validates the mechanics, edits Move/Pose JSON, previews the stick figure, and only then marks the OntologyEntry and Move as `BuilderValidated`.

The later system is the **Capoeira_Mestre_Surveyor**, not just "book ingestion." It is a generic movement-domain layer trained/evaluated from the source corpus plus local builder-approved movement reviews. It studies the rendered motion itself and gives advisory feedback while the builder remains the movement authority.

Core seed sources:

| Source | Role in Mestre/Surveyor |
|---|---|
| *Capoeira 100* | Primary move ontology, photos/illustrations, mechanics spine |
| *The Little Capoeira Book* | Bridge vocabulary, normalization, pedagogy/context |
| *Capoeira Conditioning* | Movement-domain body mechanics, conditioning, strength/range constraints |

The Movement_Domain_Learnings store captures what the project learns while authoring and reviewing moves: form errors, approved corrections, rejected critiques, body-size/range considerations, jump-height variability, ground contact, guard, weight transfer, rhythm, and camera-readability lessons. These learnings become future training/evaluation data. They do not silently mutate Move JSON.

Initial move set:

| Canonical id | Canonical name | Required aliases |
|---|---|---|
| `ginga` | Ginga | `ginga`, `jinga`, `ginga basica`, `base` |
| `armada` | Armada | `armada` |
| `queixada` | Queixada | `queixada`, `quesada` |
| `bencao_kick` | Bênção | `bênção`, `bencao`, `bencao kick` |
| `martelo` | Martelo | `martelo` |
| `meia_lua_de_compasso` | Meia-lua de compasso | `meia-lua de compasso`, `meia lua de compasso`, `mi-lua compasso` |
| `meia_lua_de_frente` | Meia-lua de frente | `meia-lua de frente`, `meia lua de frente`, `mia lua frent` |

### Automated ingestion pipeline (post-MVP)

### Capoeira Mestre/Surveyor local critique loop (post-MVP)

```mermaid
flowchart TD
    Render[Rendered move clip<br/>or sampled Pose stream] --> Surveyor[Capoeira Mestre/Surveyor<br/>movement-domain model]
    Surveyor --> Critique[Structured critique:<br/>issue, beats, joints, evidence,<br/>source refs, confidence, suggested fix]
    Critique --> Builder[Builder reviews locally]
    Builder -->|Approve| Learn[Append Movement_Domain_Learning<br/>and optional Move revision task]
    Builder -->|Reject| Reject[Record rejected critique<br/>with rationale]
    Learn --> Future[Future model eval/training<br/>and authoring guidance]
    Reject --> Future
```

Critique is flexible but constrained: bodies differ in limb length, size, flexibility, explosiveness, jump height, and school style, so the model must avoid pretending there is one exact silhouette. At the same time, capoeira movement has exact domain constraints: timing, groundedness, direction, entry/exit continuity, weight transfer, guard, rhythm, and recognizable technique. The Surveyor exists to help keep that balance improving over time.

### Illustration analysis pipeline (Capoeira 100 is the spine)

```mermaid
flowchart TD
    PDF[Capoeira 100 PDF] --> P1[Stage 1: PDF page extraction<br/>text + image at 300 DPI]
    P1 --> P2[Stage 2: Image classification<br/>move photo / drill diagram /<br/>glossary illustration / non-move]
    P2 --> P3[Stage 3: Text extraction<br/>move names, descriptions,<br/>categories, relationships]
    P3 --> P4[Stage 4: Pose estimation<br/>OpenPose / MediaPipe<br/>on move photos]
    P4 --> P5[Stage 5: 3D pose lifting<br/>body proportion heuristics]
    P5 --> P6[Stage 6: Pose-to-ontology linking<br/>page proximity + caption + move name]
    P6 --> P7[Stage 7: Keyframe candidate generation<br/>for multi-photo moves]
    P7 --> P8[Stage 8: PROV-DM provenance<br/>entity / activity / agent records]
    P8 --> Out[Draft OntologyEntry JSONs<br/>review_status: auto_extracted<br/>rights: internal_only]
    Out --> Review[🔴 HUMAN GATE:<br/>builder review queue]
    Review --> Valid[validated / edited / rejected]
```

### Illustration record schema

```json
{
  "illustration_id": "capoeira100.p045.armada.step2",
  "source_book": "Capoeira 100",
  "author": "Gerard Taylor",
  "year": 2007,
  "page": 45,
  "move_id": "armada",
  "step_number": 2,
  "image_path": "content/illustrations/capoeira100/p045_armada_step2.png",
  "pose_estimation": {
    "model": "mediapipe_pose",
    "confidence": 0.87,
    "joints_2d": [...],
    "joints_3d_estimated": [...]
  },
  "review_status": "auto_extracted",
  "rights": {
    "internal_only": true,
    "allow_verbatim": false,
    "max_quote_words": 30
  },
  "provenance": {
    "entity": "illustration:capoeira100.p045.armada.step2",
    "activity": "ingestion_run_2026-04-19T12:00:00Z",
    "agent": "book_ingestion_pipeline_v1"
  }
}
```

### Six-pass ingestion order

| Pass | Layer | Sources | Purpose |
|---|---|---|---|
| 1 | **Ontology spine** | Capoeira 100 (deepest), Little Capoeira Book (normalizer) | Move names, aliases, mechanics, illustrations |
| 2 | **Movement domain** | Capoeira 100, Little Capoeira Book, Capoeira Conditioning, builder-approved local learnings | Body mechanics, conditioning, range/size variability, local movement critique |
| 3 | **Lineage** | Assunção, Lewis | Region, chronology, style distinctions, rituals |
| 4 | **Coach** | Downey (Learning Capoeira), Nestor Capoeira (Street-Smart Song) | Pedagogy, malícia, confidence, tone |
| 5 | **Renderer** | Carybé (O jogo da capoeira), Forsythe (Improvisation Technologies), Burrows (Choreographer's Handbook) | Visual tokens, motion traces, compositional heuristics |
| 6 | **Accent (post-MVP)** | Rose (Black Noise), Eshun (More Brilliant Than the Sun), Amado (Bahia de Todos os Santos), Dixon (Digital Performance) | Sonic/urban/Bahian atmosphere, UI mood |

### Chunking strategy per layer

- **Ontology:** one move / drill / glossary item per chunk.
- **Movement domain:** one movement-quality concept, body-mechanics cue, conditioning constraint, or builder-approved critique per chunk.
- **Lineage / coach:** one argument or scene (~300–700 words).
- **Renderer (image-rich):** caption + image + surrounding explanation kept together.
- **Accent:** smaller 150–400 word chunks, low-authority weight.

### Conflict set preservation (builder is authority)

When ingestion detects conflict between extracted content and existing ontology:

1. Do NOT overwrite builder-validated data.
2. Preserve as `ConflictSet` with both values + source provenance + lineage tags.
3. Builder resolves explicitly via review queue.
4. Unresolved conflicts surface in UI as alternatives.

### Multilingual fidelity rule

Portuguese originals always preserved alongside English glosses. Never flatten `ginga`, `mandinga`, `malícia`, `jogo de dentro`, `toque`, `axé`, `esquiva` into English substitutes.

### Builder review workflow

```
auto_extracted → under_review → {builder_validated | rejected | deferred}
```

1. Ingestion produces drafts with `review_status: auto_extracted`.
2. Builder opens review queue (UI surface listing unreviewed entries).
3. Per entry: validate / edit+validate / reject / defer.
4. Conflict sets shown side-by-side with provenance; builder chooses which to keep or keeps both as alternatives.
5. Review decisions logged with timestamp + rationale.
6. Validated entries never overwritten by subsequent runs.

### Retrieval strategy (MVP vs post-MVP)

- **MVP:** simple alias tables + Levenshtein fuzzy matching.
- **Post-MVP hybrid retrieval:** symbolic alias graph → sparse (SPLADE-style) → ColBERT late-interaction reranker → HyDE fallback for messy novice notes. Symbolic handles synonym-rich school-sensitive naming; embeddings handle descriptive prose.

---

## 22. Carybé ML Training Pipeline Design (Post-MVP)

### Model architecture

Style transfer network (pix2pix or CycleGAN variant) mapping stick-figure skeleton renderings → Carybé-styled output.

### Training data requirements

| Item | Minimum | Production |
|---|---|---|
| Paired examples (stick + Carybé) | 200–500 | 2000+ |
| Carybé reference images | 100 curated | 500+ |
| Pose variation | 10 categories | 30+ |
| Camera angle variation | 4 angles | 4 angles × stylistic |
| Data augmentation | rotation, scale, player count | + pose perturbation |

### Pipeline stages

```mermaid
flowchart LR
    C[Curate Carybé references<br/>legal assessment first] --> E[Estimate poses<br/>per reference]
    E --> G[Generate paired stick<br/>figure rendering]
    G --> T[Train style transfer model]
    T --> Eval[Evaluate:<br/>FID vs references<br/>SSIM frame-to-frame]
    Eval --> Q[Quantize / distill<br/>for 15fps @ 720p]
    Q --> ONNX[Export ONNX<br/>for onnxruntime-web]
    ONNX --> Ship[Ship to<br/>CarybeRenderer]
```

### Evaluation metrics

- **Style fidelity:** FID (Fréchet Inception Distance) against Carybé reference set.
- **Temporal consistency:** mean SSIM between consecutive frames (lower = more jitter = bad).
- **Performance:** frame time on target hardware (M1 integrated GPU, GTX 1650); target <66ms per frame for 15fps.

### Fallback policy (restated)

If quality or performance misses targets:

1. **Quality miss:** ship MVP with stick-figure only; move Carybé to post-MVP.
2. **Perf miss (interactive):** degrade to export-only mode; stick-figure remains default.
3. **Total failure:** stick-figure only, no Carybé button in UI.

The `CarybeRenderer` lives behind the same `Renderer` interface; removing it is a zero-consumer-change operation.

### Legal/sourcing assessment (required before training)

- Carybé copyright status in relevant jurisdictions (builder + legal counsel).
- Fair use / transformative use analysis.
- Data provenance documentation (every reference image tagged with source, date acquired, rights assessment).
- Distribution restrictions documented in model artifact metadata.

---

## 23. Multi-Agent Ops Architecture (Summary — Full Details in Ops Doc)

This design references the canonical ops contract at `docs/capoeira_sequencia_ops_design.md`. Summary of architectural touchpoints affecting the codebase:

### Task packet structure

Every task in `spec/tasks/task-packets/` contains:

- Task ID (class-prefixed: `SCHEMA-*`, `RUST-*`, `ENGINE-TS-*`, `PARSER-*`, `PLAYBACK-*`, `UI-*`, `EXPORT-*`, `STORAGE-*`, `EVAL-*`, `UX-*`, `OPS-*`, `CONTENT-*`, `CORPUS-*`, `SURVEY-*`, `CARY-*`, `INGEST-*`)
- Slice name + linked requirements
- Allowed files/directories (agent must respect boundaries)
- Exact inputs/contracts + exact outputs
- Tests required
- Artifact requirements (screenshots, clips, logs)
- Reviewer routing
- **Human verification gates** (stop-and-wait points with gate file locations)
- Invariants not to break

### Worktree-per-task workflow

```bash
git worktree add ../wt-SCHEMA-004 -b agent/task/SCHEMA-004 main
# work happens in isolated worktree
# one task = one worktree = one branch = one PR
git worktree remove ../wt-SCHEMA-004  # after merge
```

### Parallel CR delivery topology

Parallelism follows the dataflow in `docs/capoeira_sequencia_ops_design.md`: requirements / design / tasks → task packets → schema/contracts → Rust engines and CLIs → golden vectors → WASM adapters → API/web/content consumers → artifacts → selective review/human gates → merge or follow-up task packets.

**Workstreams and ownership:**

| Stream | Primary write area | Parallelization rule |
|---|---|---|
| Contracts | `crates/schema-types`, `crates/schema-gen`, generated schemas/types | serialize schema changes; downstream waits for generated artifacts |
| Rust engines | `crates/motion-core`, `crates/rhythm-core`, Rust CLIs, golden fixtures | can split motion/rhythm once schemas exist |
| Frontend/WASM adapters | `packages/web`, WASM adapters, renderer, editor, post-MVP audio | can run mock-first after generated types exist; must not rewrite Rust contracts or duplicate engine math |
| API/parser/storage | `apps/api` | can run against mocks/generated schemas; parser changes coordinate with ontology |
| Content | `content/*`, `library/sequences`, eval corpus | can expand after schemas exist; semantic changes require human gates |
| Ops/review | `scripts/*`, `.github/*`, `ops/*`, `spec/gates/*` | can run beside product work unless it changes gate semantics |
| Review/QA | artifact packs, acceptance tests, review notes | runs after artifacts exist; creates follow-up task packets |

**Merge conveyor:** task ledger entries move through `ready`, `active`, `review`, and `blocked`. Merge order is dependency-first: schema/contracts → generated artifacts → Rust engines/CLIs → golden vectors → WASM adapter equivalence → API/web consumers → user-facing integration → content/polish.

**Do not parallelize blindly:** schema redesign, BeatClock semantics, renderer interface changes, parser output schema, storage migrations, gate approval/rejection semantics, or all-angles move verification.

### Primary agent lane + optional review lanes

A primary high-capability implementation lane owns first-ship execution. Local automated checks/agents, Google AI Pro, and Codex are selective accelerators routed by task risk and artifact quality, not required ceremony for every CR.

| Lane | Responsibility |
|---|---|
| Local automated checks/agents | Generate or review isolated code, run unit tests, lint, typecheck, golden tests, schema round-trips, deterministic engine checks, fast integration smokes |
| Google AI Pro bulk | Feature-level integration, multimodal artifact inspection, requirements drift, missing states, cross-file regressions, **bulk batched review per slice/day** |
| Codex (ChatGPT Plus) | Code quality, refactors, contract integrity, **integration/acceptance test authorship**, **cross-worktree coordination**, simplification critique |
| Human | Ontology semantics, lineage meaning, UX trust, rendering usefulness, tone, disagreement resolution |

### Backend checkpoints (BE-0 to BE-5)

| Gate | Trigger |
|---|---|
| BE-0 Contract | Before implementation — schema/migration/file-boundary/test-plan/failure-states review |
| BE-1 Schema trust | After schema change — compile, gen, TS round-trip, migration impact |
| BE-2 Ontology semantic | After ontology/alias change — alias tests, conflict sets, multilingual, 🔴 human semantic review |
| BE-3 Parser | After model/prompt/provider change — API contract, timeouts, eval subset, 🔴 human uncertainty-trust review |
| BE-4 Storage/migration | After persistence change — round-trip, atomic save, corrupt-entry, export/import, Codex review |
| BE-5 No-silent-fallback | Before slice promotion — missing animation/audio/low-conf/unavailable/migration-failure all visible |

### UX checkpoints (UX-0 to UX-4)

| Gate | Trigger |
|---|---|
| UX-0 Interaction framing | Before coding new surface — MVP core vs stretch, simplest useful interaction, uncertainty visibility |
| UX-1 Static state review | Mocked states — loading, empty, ambiguous, no-animation, no-audio, export-failure |
| UX-2 First interactive review | Human tests parse → chip → preview → swap → replay → save → load |
| UX-3 Visual trust review | Screenshot/clip bundle — Back-Follow camera usefulness, active-beat visibility, footwork/forward-motion readability, accent sparseness, warmth, honesty of placeholders |
| UX-4 Correction workflow review | Human runs full messy-prompt-through-export loop; **if awkward, not done** |

### Critical camera-and-movement review rule

**No first-ship animated move ships without human sign-off in Back-Follow View.** The builder reviews the rendered motion against the Gold Regional Standard: form, technique, guard, weight transfer, ground contact, entry/exit continuity, and rhythmic legibility. Side profile, mirror/front, alternate over-the-shoulder, and overhead review become required as those projections come online. The human tags each verified move with aliases discovered during review. This is the ontology and movement-form verification gate.

### Filesystem-authoritative human gates

`spec/gates/pending/{task_id}.md` → `spec/gates/approved/{task_id}.md` OR `spec/gates/rejected/{task_id}.md`.

WhatsApp / email / desktop notifications are best-effort UX. Filesystem is the authoritative mechanism so agents can resume deterministically.

---

## 24. Gitops and Multi-Agent Setup (Reproducible from Scratch)

### Prerequisites

```text
rustup (stable + wasm32-unknown-unknown target)
node >= 20
ollama (optional local parser provider; native on Mac, not Docker)
ffmpeg (post-MVP reproducible export path)
just (cargo install just)
git >= 2.40
```

No Python required for MVP runtime. Optional `pyenv` + `uv` if working on `pipelines/` (stretch).

### Bootstrap

```bash
git clone <repo> capoeira
cd capoeira

# Add WASM target for browser engine adapters
rustup target add wasm32-unknown-unknown

# Install Node dependencies (npm workspaces)
npm install

# Copy env template
cp .env.example .env
# Edit .env with your paths and optional API keys

# Optional local parser provider
ollama pull llama3.1:8b

# Build schemas and Rust
just schema-gen
just build-rust

# Verify everything builds
just check-all
```

### `.env.example` (committed)

```bash
# --- Parser providers ---
PARSER_PRIMARY_PROVIDER=hosted  # hosted | ollama
OLLAMA_BASE_URL=http://localhost:11434
PARSER_MODEL=llama3.1:8b
PARSER_TIMEOUT_MS=5000
PARSER_MAX_RETRIES=3
HOSTED_LLM_API_KEY=
HOSTED_LLM_MODEL=

# --- Local agent review models (for ops scripts) ---
LOCAL_CODE_MODEL=qwen3-coder:30b
LOCAL_REVIEW_MODEL=deepseek-r1:32b

# --- Premium review lanes (optional) ---
GEMINI_API_KEY=
OPENAI_API_KEY=

# --- Review routing ---
REVIEW_USE_GOOGLE=true
REVIEW_USE_CODEX=true
REVIEW_BULK_MODE=true

# --- Paths ---
DATA_DIR=./content
LIBRARY_DIR=./library
ONTOLOGY_DIR=./content/ontology
EVAL_DIR=./content/eval
EXPORT_DIR=./exports
GATES_DIR=./spec/gates

# --- Runtime defaults ---
DEFAULT_TOQUE=sao_bento_grande_regional
DEFAULT_RENDERER=stick
APP_ENV=development
LOG_LEVEL=info

# --- Human-gate notification (optional, best-effort) ---
HUMAN_GATE_CHANNEL=filesystem  # filesystem | whatsapp | email | desktop
WHATSAPP_API_KEY=
WHATSAPP_PHONE_NUMBER=
EMAIL_SMTP_URL=
EMAIL_TO=

# --- Carybé (post-MVP) ---
CARYBE_MODEL_PATH=./models/carybe.onnx
CARYBE_INFERENCE_BACKEND=onnxruntime-web  # onnxruntime-web | webgpu
```

### `.gitignore`

```gitignore
# Secrets
.env
*.env.local

# Build artifacts
target/
node_modules/
dist/
.vite/
__pycache__/
*.pyc

# Generated schemas (regen from Rust source)
packages/web/src/types/generated/
apps/api/src/schemas/generated/

# Exports / artifacts
exports/
artifacts/

# Human gate local notification/cache files only.
# Gate markdown files under spec/gates/** are intentionally trackable/synchronizable.
spec/gates/**/*.local
spec/gates/**/.cache/

# Models (tracked via LFS or external)
models/

# OS + IDE
.DS_Store
Thumbs.db
.idea/
.vscode/settings.json

# Worktrees live outside repo root by convention
```

### `justfile`

```just
# --- Build ---
build-rust:
    cargo build --workspace

build-web:
    npm run build --workspace=packages/web

build-api:
    npm run build --workspace=apps/api

build-schemas:
    cargo run --bin schema-gen

build-all: build-rust build-schemas build-api build-web

# --- Test ---
test-rust:
    cargo test --workspace

test-rust-props:
    PROPTEST_CASES=200 cargo test --workspace -- --test-threads=1

test-web:
    npm run test --workspace=packages/web -- --run

test-api:
    npm run test --workspace=apps/api -- --run

test-golden:
    cargo test --workspace -- golden
    npm run test:golden --workspace=packages/web -- --run

test-engine-equivalence:
    # P19 — WASM adapters must match Rust CLI within tolerance
    npm run test:engine-equivalence --workspace=packages/web -- --run

test-all: test-rust test-api test-web test-golden test-engine-equivalence

# --- Lint / format ---
lint-rust:
    cargo clippy --workspace -- -D warnings
    cargo fmt --check

lint-ts:
    npm run lint
    npm run typecheck

lint-all: lint-rust lint-ts

# --- Full local verification gate ---
check-all: lint-all test-all build-all
    @echo "All local checks passed."

# --- Schema generation ---
schema-gen:
    cargo run --bin schema-gen
    @echo "TS types and JSON Schema generated."

# --- Dev servers (three terminal tabs) ---
dev-api:
    npm run dev --workspace=apps/api

dev-web:
    npm run dev --workspace=packages/web

dev-ollama:
    ollama serve

# --- Docker (CI/Linux only, optional) ---
up:
    docker-compose up -d

down:
    docker-compose down

# --- Worktree helpers ---
wt-create TASK_ID:
    git worktree add ../wt-{{TASK_ID}} -b agent/task/{{TASK_ID}} main
    @echo "Worktree at ../wt-{{TASK_ID}}"

wt-remove TASK_ID:
    git worktree remove ../wt-{{TASK_ID}}
    -git branch -d agent/task/{{TASK_ID}}

wt-list:
    git worktree list

# --- Review helpers ---
artifact-pack SLICE:
    mkdir -p artifacts/{{SLICE}}
    bash scripts/collect_artifacts.sh {{SLICE}}

review-dispatch:
    npx tsx scripts/review_dispatcher.ts

human-gate TASK_ID:
    npx tsx scripts/notify_human_gate.ts {{TASK_ID}}

# --- Eval ---
eval-parse:
    npx tsx cli/eval-parse.ts

# --- CLI toolkit ---
cli-validate FILE:
    cargo run --bin cli-validate -- --input {{FILE}}

cli-timeline SEQ TOQUE:
    cargo run --bin cli-timeline -- --sequence {{SEQ}} --toque {{TOQUE}}

cli-pose-at-beat MOVE BEAT:
    cargo run --bin cli-pose-at-beat -- --move {{MOVE}} --beat {{BEAT}}

# --- Mac host ---
keep-awake:
    caffeinate -dims &
    @echo "Mac will stay awake. Kill caffeinate to allow sleep."

# --- Ginga-in-terminal (Phase 0.5 canonical checkpoint) ---
ginga-terminal:
    @echo "=== Beat events for São Bento Grande Regional @ 80bpm ==="
    cargo run --bin cli-timeline -- \
      --toque content/toques/sao_bento_grande_regional.json --tempo 80 --beats 0..4
    @echo ""
    @echo "=== Ginga pose at beat 0.5 ==="
    cargo run --bin cli-pose-at-beat -- \
      --move content/moves/ginga.json --beat 0.5
```

### Optional `docker-compose.yml` (CI/Linux only)

```yaml
version: '3.8'
services:
  api:
    build: { context: ., dockerfile: apps/api/Dockerfile }
    ports: ["8000:8000"]
    volumes:
      - ./content:/app/content
      - ./library:/app/library
      - ./exports:/app/exports
    env_file: [.env]
    depends_on: [ollama]

  web:
    build: { context: ., dockerfile: packages/web/Dockerfile }
    ports: ["3000:3000"]
    depends_on: [api]

  ollama:
    image: ollama/ollama:latest
    ports: ["11434:11434"]
    volumes: [ollama_data:/root/.ollama]
    # Mac users: prefer running Ollama natively for GPU acceleration

volumes:
  ollama_data:
```

### GitHub Actions CI (`.github/workflows/ci.yml`)

```yaml
name: CI
on:
  pull_request: { branches: [main] }
  push: { branches: [main] }

jobs:
  rust:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - run: cargo test --workspace
      - run: cargo clippy --workspace -- -D warnings
      - run: cargo fmt --check

  schemas:
    runs-on: ubuntu-latest
    needs: rust
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - run: cargo run --bin schema-gen
      - run: git diff --exit-code packages/web/src/types/generated/
      - run: git diff --exit-code apps/api/src/schemas/generated/

  web:
    runs-on: ubuntu-latest
    needs: schemas
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: npm run lint
      - run: npm run typecheck
      - run: npm run test --workspace=packages/web -- --run
      - run: npm run test --workspace=apps/api -- --run

  engine-equivalence:
    runs-on: ubuntu-latest
    needs: [rust, web]
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - uses: actions/setup-node@v4
        with: { node-version: 20 }
      - run: npm ci
      - run: cargo build --workspace --release
      - run: npm run test:engine-equivalence --workspace=packages/web -- --run
```

### PR Template (`.github/pull_request_template.md`)

```markdown
## Task
- Task ID:
- Slice:
- Requirements touched:

## Change type
- [ ] small isolated change
- [ ] feature slice
- [ ] schema / contract
- [ ] parser / ontology
- [ ] rust core
- [ ] WASM adapter / engine runtime
- [ ] UI / rendering
- [ ] refactor
- [ ] export / playback

## Tests
- [ ] unit tests pass (`just test-all`)
- [ ] lint / typecheck pass (`just lint-all`)
- [ ] golden outputs updated if needed
- [ ] property tests pass for affected core
- [ ] engine-equivalence tests pass if engine touched
- [ ] artifact pack attached (if user-facing)

## Review requested
- [ ] Google bulk review (feature slice / integration)
- [ ] Codex code review (schema / contract / refactor / integration tests)
- [ ] Human semantic review (ontology / lineage)
- [ ] Human UX review (any user-facing surface)

## UX Checkpoints (if user-facing)
- [ ] UX-0: interaction framing done before coding
- [ ] UX-1: static states reviewed
- [ ] UX-2: first interactive review passed
- [ ] UX-3: visual trust review (screenshot/clip bundle)
- [ ] UX-4: full correction workflow tested

## Human verification gates
- [ ] Any gate files written to `spec/gates/pending/`?
- [ ] Task blocks until approval?

## Artifacts
- screenshots:
- clips/GIFs:
- logs:
- known limitations:

## Style check
- [ ] functional-first (pure functions, data transformations)
- [ ] pragmatic/minimal (no speculative abstractions)
- [ ] side effects isolated at boundaries
- [ ] no hidden fallback (all uncertainty surfaced via SystemStatus)
- [ ] Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent only)
```

### Reviewer prompt templates

**`ops/reviewer-prompts/google_bulk_review.md`**

```markdown
You are reviewing a batched feature slice for the Capoeira Sequencia monorepo.

Review goals:
1. Catch high-level feature bugs
2. Catch integration mismatches
3. Catch missing uncertainty/fallback states (no silent fallback policy)
4. Catch requirements drift
5. Catch UX/rendering issues from screenshots/clips
6. Verify Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent)
7. Verify Beat_Clock is the single timing source (no parallel clocks)
8. Verify WASM engine adapters didn't diverge from Rust CLI outputs (check golden vector test results)

Inputs: requirements excerpt, PR summaries, screenshots, short clips, failing logs, known limitations, engine equivalence test results.

Output format:
- critical issues
- likely issues
- missing states
- requirements mismatches
- follow-up tasks
- things that look correct
```

**`ops/reviewer-prompts/codex_pr_review.md`**

```markdown
Review this PR as the highest-reasoning code/refactor/integration critic for the Capoeira Sequencia monorepo.

Focus on:
1. unnecessary complexity, hidden mutable state, broken contracts
2. violations of functional-first / pragmatic / minimal style
3. refactor opportunities to reduce coupling
4. missed tests — especially integration tests and acceptance tests for risky slices
5. cross-worktree coordination: does this PR silently break assumptions in a concurrently developed branch?
6. spec/design/task-packet alignment — not just diff correctness
7. schema contract integrity (Rust → TS → JSON Schema → zod)
8. Beat_Clock invariant: one clock per session, no parallel time sources

Do not redesign the product. Stay within the task packet and requirements.

Output format:
- must fix
- should fix
- simplification opportunities
- tests missing (especially integration/acceptance)
- cross-worktree concerns
- acceptance verdict
```

**`ops/reviewer-prompts/human_checkpoint.md`**

```markdown
Run this checklist:
- Can I understand the main action in 5 seconds?
- Can I tell when the system is uncertain?
- Can I correct the system quickly?
- Does the UI feel trustworthy?
- Does the tone feel like a coach, not enterprise software?
- Does the rendering help study and correction?
- Did the system hide any uncertainty or missing content?
- Does the aesthetic feel minimal / machinic / Bahia-regional?
- Is there any decorative element that does not serve a functional purpose?
- For first-ship move-content gates: does the animation meet Gold Regional Standard in Back-Follow View?
- For later camera slices: does the animation look correct from all available camera angles?
```

### Worktree workflow (step-by-step)

```bash
# 1. Create worktree for the task
just wt-create SCHEMA-001

# 2. Move to worktree
cd ../wt-SCHEMA-001

# 3. Implement (respecting task packet file boundaries)

# 4. Run local verification gate
just check-all

# 5. Commit + push (one commit per CR, single coherent intent)
git add -A
git commit -m "SCHEMA-001: versioned Pose schema with round-trip tests"
git push -u origin agent/task/SCHEMA-001

# 6. Open PR using the template
gh pr create --template .github/pull_request_template.md

# 7. Wait for review lanes as routed by the task packet

# 8. If human gates: monitor spec/gates/pending/

# 9. After merge, clean up
cd ../capoeira
just wt-remove SCHEMA-001
```

---

## 25. Summary of Architectural Changes vs Earlier Design

| Area | Earlier design | This design |
|---|---|---|
| Parser runtime | Python FastAPI + Pydantic + Instructor + Ollama-py | TypeScript Hono + zod + LLMProvider adapters |
| Library/suggestion/eval APIs | Python FastAPI | TypeScript Hono; suggestion/eval are post-MVP |
| CLI toolkit | Rust CLIs + Python CLIs | Rust CLIs + TS CLIs |
| Browser motion/rhythm | Separate TypeScript engine ports were previously considered | Rust-compiled-to-WASM adapters, golden-tested vs Rust CLI |
| WASM | Previously deferred as Phase 4 | Active MVP browser runtime for engine math |
| Docker | Required dev dependency | Optional (CI/Linux only) |
| Python | Runtime path | Offline pipelines only (`pipelines/`, post-MVP) |
| SystemStatus | Scattered warnings per subsystem | Single store + WarningsPanel + UI treatment matrix |
| Export | ffmpeg only | MediaRecorder Chrome quick path first; ffmpeg reproducible path post-MVP |
| MVP content | Smaller content baseline | Seven book-grounded moves, first ontology, curated reference-corpus notes, builder validation |
| Performance budget | Implicit | Explicit table, tracked as perf regression trigger |
| Non-goals | Implicit | Explicit list in requirements |
| Human gates | WhatsApp-only | Filesystem-authoritative; WhatsApp/email/desktop optional |
| Phase 0.5 | Missing | Ginga-in-terminal checkpoint before any UI |
| Build order | Python-service first | Contracts spine → engines → terminal proof → UI |
| Carybé tier | Stretch | Preserved post-MVP roadmap; first ship uses stick-figure only |

**Zero requirements removed. Zero properties removed. Zero designed-in-but-deferred items removed.** Scope is phased, not erased. The intentional product-contract changes are: first ship is narrowed in UI/playback surface, browser engine math moves to WASM instead of a duplicate TS port, hosted LLM providers may be primary while Ollama remains supported, book-grounded ontology/authoring is part of MVP content, fully automated ingestion remains later, and human gates are batched to protect builder review bandwidth.

---

## 26. Low-Level Design — Module Contracts

The detailed low-level design (exact file paths, exact exports/imports, exact function signatures, step-by-step behavior contracts, error enums, golden vector formats, data flow traces, and inter-module dependency rules) is in a companion document:

**→ #[[file:.kiro/specs/capoeira-sequencia-mvp/lld-module-contracts.md]]**

That document is the implementation-agent-facing contract. Every task packet in tasks.md references the relevant LLD section. If a junior agent needs to know "what exact function do I call, with what exact arguments, and what exact shape does the return value have" — the answer is in the LLD module contracts, not in this design overview.
