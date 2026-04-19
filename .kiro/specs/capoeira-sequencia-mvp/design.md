# Design Document: Capoeira Sequencia MVP

## Overview

The Capoeira Sequencia MVP is a local-first polyglot application that lets capoeira practitioners capture freeform class notes, parse them into structured move sequences, visualize those sequences as synchronized multi-angle stick-figure animation set to authentic berimbau rhythm, iterate visually until the rendering matches what the instructor showed, save sequences to a personal library with notes, and export shareable video or GIF clips.

The system is organized as a polyglot monorepo with three language workspaces:

- **Rust core** — deterministic motion engine, rhythm engine, schema source of truth, and engine-focused CLI tools. Rust structs are the schema source of truth, generating TypeScript types via `ts-rs` and JSON Schema via `schemars`. No Pydantic layer.
- **React/TypeScript frontend** — Canvas-based multi-view renderer, Web Audio synthesis, sequence editor, playback controls, glossary, notes UI, and **TypeScript engine ports** (motion-core and rhythm-core ported to TS, golden-tested against Rust CLI output). No WASM in the MVP browser hot path — the TS engine ports run natively in the browser. WASM is deferred to Phase 4.
- **TypeScript backend (Hono)** — Lightweight Hono service for parsing (Ollama HTTP + zod validation), library CRUD, storage, and parser/library CLI tools. No Python, FastAPI, Pydantic, or Instructor in the backend.

The MVP success criterion: a practitioner types a sequencia, sees a parsed structured sequence within 3 seconds, hears it played to the right toque across multiple angles with the first frame rendering within 1 second of pressing play, iterates to correct misreads with live animated previews, saves to library with notes, retrieves it later, and exports a 30-second mp4 clip within 60 seconds.

### Design Principles

1. **Shortest path to proving the product** — one move, one toque, one view, one parse-edit-play-export loop FIRST, then scale content and add stretch features
2. **Strong core, flexible shell** — the Rust motion/rhythm/sequence core must survive later phases without rewrites
3. **Local-first, offline-first** — runs entirely on the user's machine with no cloud dependency
4. **Composable toolkit** — every core capability exists as a headless CLI tool with JSON I/O; the UI is a presentation layer
5. **ML is additive** — parsing and suggestions improve the product but the system has a coherent engine-first architecture without them
6. **No silent fallback** — all uncertainty, missing coverage, and errors are surfaced to the user, never hidden
7. **The builder is the semantic authority** — book-extracted entries are enrichment proposals; the builder always has final say on the ontology
8. **Beat_Clock is the single timing source** — animation, audio, export, and editor preview all derive time from one authoritative clock

### MVP Core vs. Stretch

| MVP Core | MVP Stretch |
|----------|-------------|
| Stick-figure renderer | Carybé ML renderer |
| Parse → edit → play → export loop | Book ingestion pipeline |
| Sequence library with notes | Between-chip suggestions |
| Move library glossary | Carybé training pipeline |
| Authoring tool | |
| Eval harness | |
| CLI toolkit | |
| 4 toques, 10-15 animated moves | |

## Architecture

### System Topology

```mermaid
graph TB
    subgraph "Browser (React + TS Engine Ports)"
        UI[React UI Layer]
        SE[Sequence Editor]
        VG[View Grid]
        SFR[Stick Figure Renderer]
        CR[Carybé Renderer]
        AL[Audio Layer - Web Audio]
        PE[Playback Engine]
        TSE[TS Engine Port<br/>motion-core + rhythm-core]
        
        UI --> SE
        UI --> VG
        VG --> SFR
        VG --> CR
        PE --> VG
        PE --> AL
        PE --> SE
        SE --> TSE
        VG --> TSE
    end

    subgraph "TypeScript Backend (Hono)"
        API[REST API - Hono Routes]
        Parser[Parser - Ollama HTTP + zod]
        LibAPI[Library API]
        SB[Storage Backend]
        
        API --> Parser
        API --> LibAPI
        LibAPI --> SB
    end

    subgraph "Rust Core (Native CLI)"
        ME[Motion Engine]
        RE[Rhythm Engine]
        Schema[Schema Types]
        SG[Schema Generator]
        
        ME --> Schema
        RE --> Schema
        SG --> Schema
    end

    subgraph "CLI Toolkit"
        RCLI[Rust CLIs: validate, timeline, project]
        TSCLI[TS CLIs: parse, eval, library]
        
        RCLI --> ME
        RCLI --> RE
    end

    subgraph "Content (Flat JSON on Disk)"
        ONT[Ontology Files]
        MOV[Move Library]
        TQ[Toque Catalog]
        LIB[Sequence Library]
    end

    TSE -.->|golden-tested against| RCLI
    UI --> API
    SB --> LIB
    SB --> ONT
    Parser --> ONT
    ME --> MOV
    RE --> TQ

    subgraph "Export Pipeline"
        EXP[Exporter]
        FF[ffmpeg]
        EXP --> FF
    end
    
    API --> EXP
```

### Component Boundaries

The system has six major component boundaries, each with a defined contract:

1. **REST API Boundary** — Frontend ↔ Hono TS Backend. Hono routes for parsing, library CRUD, and export orchestration.

2. **Golden Test Boundary** — Rust CLI output ↔ TS Engine Port. The TypeScript motion-core and rhythm-core ports in the browser are golden-tested against Rust CLI output to ensure identical math. This is the correctness contract between the Rust reference implementation and the TS browser implementation.

3. **Renderer Interface** — Playback Engine ↔ Renderers. A shared contract that both Stick_Figure_Renderer and Carybé_Renderer implement, accepting projected pose streams and producing Canvas frames.

4. **Audio Backend Interface** — Playback Engine ↔ Audio Layer. Beat events in, scheduled audio out. Replaceable with recorded audio backends.

5. **Storage Backend Interface** — Library/Ontology consumers ↔ Persistence. Save/load/list/delete/search/export operations abstracted from physical storage.

6. **CLI JSON Contract** — All CLI tools accept JSON in, produce JSON out, with stable exit codes and machine-readable errors.

7. **WASM Boundary (Phase 4 Deferred)** — Rust core ↔ Browser via WASM. Not in MVP. When Phase 4 comes and WASM is needed for performance, delete the TS engine ports and plug in Rust via WASM. The golden test boundary ensures the TS ports are correct until then.

### Repository Layout

```text
capoeira/
├── Cargo.toml                    # Rust workspace root
├── package.json                  # Node workspace root (includes apps/api)
├── justfile                      # Task runner
├── docker-compose.yml            # Optional for CI/deployment (run native for MVP dev)
├── crates/
│   ├── motion-core/              # Pure Rust motion engine library
│   ├── rhythm-core/              # Pure Rust rhythm engine library
│   ├── schema-types/             # Core Rust type definitions
│   ├── schema-gen/               # TypeScript (ts-rs) + JSON Schema (schemars) generation
│   ├── cli-validate/             # Schema validation CLI
│   ├── cli-timeline/             # Beat-event generation CLI
│   ├── cli-project/              # Pose projection CLI
│   ├── cli-render-plan/          # Frame generation plan CLI
│   └── cli-export-plan/          # Export composition plan CLI
├── apps/
│   └── api/                      # TypeScript Hono backend
│       ├── package.json
│       ├── tsconfig.json
│       ├── src/
│       │   ├── index.ts          # Hono app entry point
│       │   ├── routes/           # Hono route handlers
│       │   │   ├── parse.ts      # Parser route (Ollama HTTP + zod)
│       │   │   ├── library.ts    # Library CRUD routes
│       │   │   └── export.ts     # Export orchestration route
│       │   ├── parser/           # Parser logic (Ollama HTTP, zod schemas)
│       │   ├── storage/          # Storage backend abstraction
│       │   ├── suggestion/       # Suggestion engine
│       │   └── types/            # Generated TypeScript types (from ts-rs)
│       └── tests/
├── packages/
│   └── web/                      # React + TypeScript frontend
│       ├── src/
│       │   ├── components/       # React components
│       │   │   ├── SequenceEditor/
│       │   │   ├── ViewGrid/
│       │   │   ├── MoveGlossary/
│       │   │   ├── NotesMode/
│       │   │   ├── PlaybackControls/
│       │   │   ├── SystemStatus/  # WarningsPanel + zustand store
│       │   │   └── ExportDialog/
│       │   ├── renderers/        # Renderer implementations
│       │   │   ├── types.ts      # Renderer interface
│       │   │   ├── StickFigureRenderer.ts
│       │   │   └── CarybeRenderer.ts
│       │   ├── audio/            # Web Audio synthesis
│       │   ├── engine/           # TS engine ports + Playback engine + Beat clock
│       │   │   ├── motionEngine.ts   # TS port of motion-core (golden-tested)
│       │   │   ├── rhythmEngine.ts   # TS port of rhythm-core (golden-tested)
│       │   │   ├── playbackEngine.ts
│       │   │   └── beatClock.ts
│       │   ├── stores/           # Zustand stores (including systemStatus)
│       │   ├── mocks/            # Mock data for frontend-first development
│       │   └── types/            # Generated TypeScript types (from ts-rs)
│       └── public/
├── content/
│   ├── ontology/                 # Move vocabulary JSON files
│   ├── moves/                    # Move keyframe data JSON files
│   ├── poses/                    # Foundational pose definitions
│   ├── toques/                   # Toque pattern JSON files
│   └── eval/                     # Eval harness gold corpus
├── library/
│   └── sequences/                # User's saved sequences
├── exports/                      # Generated export files
└── docs/
```

### Runtime Services

The MVP runs two services plus the user's browser:

| Service | Technology | Responsibility |
|---------|-----------|----------------|
| `web` | React dev server / static build | Frontend SPA with TS engine ports (motion + rhythm) running natively in the browser |
| `api` | TypeScript Hono (Node.js) | Parser API (Ollama HTTP + zod), Library CRUD API, Storage |
| (optional) `ollama` | Ollama (native on Mac) | Local LLM runtime for parser |

Docker is optional for MVP development — run services natively for fastest iteration. Docker Compose is available for CI and deployment environments. The frontend runs TS engine ports directly; no WASM module loading is needed in MVP.

## Components and Interfaces

### 1. Schema Types (`crates/schema-types`)

The single source of truth for all data contracts. Every other component consumes types generated from these definitions.

```rust
// Core skeleton types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Joint {
    pub id: JointId,
    pub position: Vec3,  // hip-centered, body-normalized coordinates
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum JointId {
    Head, Neck, 
    LeftShoulder, RightShoulder,
    LeftElbow, RightElbow,
    LeftWrist, RightWrist,
    Hip,
    LeftHip, RightHip,
    LeftKnee, RightKnee,
    LeftAnkle, RightAnkle,
    LeftFoot, RightFoot,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Vec3 {
    pub x: f64,
    pub y: f64,
    pub z: f64,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Pose {
    pub schema_version: u32,
    pub joints: [Joint; 17],
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Keyframe {
    pub beat_offset: f64,  // beats from move start
    pub pose: Pose,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct InteractionWindow {
    pub start_beat: f64,
    pub end_beat: f64,
    pub threat_joint: JointId,
    pub threat_direction: Vec3,
    pub typical_responses: Vec<String>,  // canonical move IDs
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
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

// Ontology types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct DisplayName {
    pub portuguese: String,
    pub english: String,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum MoveCategory {
    Ataque, Esquiva, Floreio, Ginga, Queda, Transicao,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum Lineage {
    Angola, Regional, Contemporanea, Mixed, Unknown,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum ReviewStatus {
    AutoExtracted, BuilderValidated,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum InteractionRole {
    Attack, Defense, Bait, Counter, Reset, Entrance, Exit, StyleNote,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct ConflictEntry {
    pub value: String,
    pub source_book: String,
    pub source_page: Option<String>,
    pub lineage: Lineage,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct OntologyEntry {
    pub schema_version: u32,
    pub id: String,
    pub canonical_name: String,
    pub display_names: DisplayName,
    pub aliases: Vec<String>,
    pub category: MoveCategory,
    pub style_tags: Vec<String>,
    pub default_duration_beats: f64,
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
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct ConflictSet {
    pub field_name: String,
    pub entries: Vec<ConflictEntry>,
}

// Toque / Rhythm types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum BerimbauNote {
    Dobrao, Solta, Presa, Caxixi,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct BeatEvent {
    pub beat: f64,
    pub note: String,       // instrument-specific note identifier (e.g., "dobrao", "solta", "presa" for berimbau)
    pub stroke_type: Option<String>,  // drum stroke type (e.g., "open", "slap", "bass", "muted" for atabaque)
    pub accent: bool,
    pub velocity: f64,      // 0.0-1.0
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct InstrumentPattern {
    pub bar_length: u32,    // bars before loop
    pub events: Vec<BeatEvent>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct TempoSpec {
    pub min_bpm: u32,
    pub default_bpm: u32,
    pub max_bpm: u32,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Meter {
    pub beats_per_bar: u32,
    pub subdivisions: u32,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Toque {
    pub schema_version: u32,
    pub id: String,
    pub display_name: String,
    pub lineage: Lineage,
    pub tempo: TempoSpec,
    pub meter: Meter,
    pub instruments: HashMap<String, InstrumentPattern>,
    pub cultural_notes: Option<String>,
    // Designed-in-but-deferred fields
    pub tempo_changes: Vec<TempoChangePoint>,  // empty in MVP
    pub vocal_layer_ref: Option<String>,        // None in MVP
    pub humanization: Option<HumanizationParams>, // None in MVP
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct TempoChangePoint {
    pub at_beat: f64,
    pub new_bpm: u32,
    pub transition_beats: f64,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct HumanizationParams {
    pub swing: f64,
    pub accent_variation: f64,
    pub micro_timing_ms: f64,
}

// Sequence types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum SequenceMode {
    Solo, Jogo,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct MoveRef {
    pub move_id: String,
    pub modifiers: Vec<String>,  // "switch", "opposite", "anti", "same leg", "3x"
    pub confidence: f64,
    pub alternatives: Vec<AlternativeMove>,
    pub annotations: Vec<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct AlternativeMove {
    pub move_id: String,
    pub confidence: f64,
    pub rationale: Option<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct SyncBlock {
    pub p1_move_index: usize,
    pub p2_move_index: usize,
    pub phase_fraction: f64,  // 0.0-1.0: when in P1's move does P2's start
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct Sequence {
    pub schema_version: u32,
    pub mode: SequenceMode,
    pub toque_id: String,
    pub tempo_bpm: u32,
    pub p1_moves: Vec<MoveRef>,
    pub p2_moves: Option<Vec<MoveRef>>,  // None for Solo
    pub sync_blocks: Vec<SyncBlock>,     // empty for Solo
}

// Library types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct EditHistoryEntry {
    pub timestamp: String,  // ISO 8601
    pub action: EditAction,
    pub position: usize,
    pub old_move_id: Option<String>,
    pub new_move_id: Option<String>,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum EditAction {
    Swap, Reorder, Delete, Insert,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub enum NoteType {
    Solo,
    Jogo { p1_notes: Option<String>, p2_notes: Option<String> },
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct TimestampedNote {
    pub beat_position: Option<f64>,
    pub text: String,
    pub created_at: String,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct SessionNote {
    pub id: String,
    pub text: String,
    pub created_at: String,
    pub updated_at: String,
}

#[derive(Serialize, Deserialize, JsonSchema, TS)]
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

// Suggestion types
#[derive(Serialize, Deserialize, JsonSchema, TS)]
pub struct SuggestionPayload {
    pub move_id: String,
    pub confidence: f64,
    pub rationale: String,
    pub has_animation: bool,
}
```

### Schema Generation Pipeline

```mermaid
flowchart LR
    RS[Rust Structs<br/>schema-types crate] -->|serde derives| JSON_SER[JSON Serialization]
    RS -->|schemars| JSON_SCHEMA[JSON Schema<br/>artifacts]
    RS -->|ts-rs| TS_TYPES[TypeScript<br/>type definitions]
    
    JSON_SCHEMA --> FE_VAL[Frontend + Backend<br/>zod validation]
    TS_TYPES --> FE[Frontend<br/>type safety]
    TS_TYPES --> BE[Hono Backend<br/>type safety]
    JSON_SER --> CLI[CLI JSON I/O]
```

Schema chain: **Rust structs → schemars → JSON Schema** and **Rust structs → ts-rs → TypeScript types**. No Pydantic layer. The TypeScript types generated by `ts-rs` are consumed by both the frontend and the Hono backend. Runtime validation in the backend uses zod schemas aligned with the generated types.

All schema types carry a `schema_version` field. On load, consumers check the version and apply migrations if needed. The migration registry maps `(type, old_version, new_version)` to a transform function.

### 2. Motion Engine (`crates/motion-core`)

Pure Rust library. No I/O, no side effects, no external runtime dependencies. Compilable to native (and to WASM in Phase 4). The reference implementation; a TypeScript port runs in the browser and is golden-tested against Rust CLI output.

**Interface:**

```rust
pub trait MotionEngine {
    /// Produce a Pose for a single move at a given beat offset
    fn pose_at(
        &self,
        move_data: &Move,
        beat_offset: f64,
    ) -> Result<Pose, MotionError>;

    /// Produce a continuous pose stream for a full sequence
    fn sequence_poses(
        &self,
        moves: &[Move],
        beat_range: Range<f64>,
        sample_rate: f64,  // samples per beat
    ) -> Result<Vec<(f64, Pose)>, MotionError>;

    /// Two-player synchronized pose stream
    fn jogo_poses(
        &self,
        p1_moves: &[Move],
        p2_moves: &[Move],
        sync_blocks: &[SyncBlock],
        beat_range: Range<f64>,
        sample_rate: f64,
    ) -> Result<Vec<(f64, Pose, Pose)>, MotionError>;

    /// Project a 3D pose to 2D for a given camera angle
    fn project(
        &self,
        pose: &Pose,
        camera: CameraAngle,
    ) -> Result<ProjectedPose, MotionError>;
}

pub enum CameraAngle {
    Mirror,           // front-facing, dance-studio
    OverTheShoulder,  // third-person behind-and-above
    SideProfile,      // 2D side angle
    Overhead,         // bird's-eye floor view
}

pub struct ProjectedPose {
    pub joints: [(f64, f64); 17],  // 2D screen coordinates
    pub connections: Vec<(usize, usize)>,  // joint index pairs for limb segments
}
```

**Interpolation strategy:** Cubic Hermite spline interpolation between keyframes for smooth motion. Bone-length constraints enforced as a post-interpolation correction pass — after interpolation, each bone is rescaled to its canonical length while preserving joint angles.

**Move boundary blending:** When concatenating moves in a sequence, the engine blends the exit pose of move N with the entry pose of move N+1 over a configurable blend window (default: 0.25 beats). The blend uses linear interpolation with bone-length correction.

### 3. Rhythm Engine (`crates/rhythm-core`)

Pure Rust library. Produces beat-event streams and timing math. No audio I/O.

**Interface:**

```rust
pub trait RhythmEngine {
    /// Load and validate a toque pattern
    fn load_toque(&self, toque: &Toque) -> Result<ValidatedToque, RhythmError>;

    /// Generate beat events for a time range
    fn beat_events(
        &self,
        toque: &ValidatedToque,
        tempo_bpm: u32,
        beat_range: Range<f64>,
    ) -> Vec<TimedBeatEvent>;

    /// Create a beat clock for real-time playback
    fn create_beat_clock(
        &self,
        toque: &ValidatedToque,
        tempo_bpm: u32,
    ) -> BeatClock;
}

pub struct TimedBeatEvent {
    pub beat: f64,
    pub wall_clock_ms: f64,
    pub instrument: String,
    pub note: String,
    pub accent: bool,
    pub velocity: f64,
    pub is_downbeat: bool,
    pub is_bar_boundary: bool,
}

pub struct BeatClock {
    pub tempo_bpm: u32,
    pub ms_per_beat: f64,
    // Methods:
    // beat_to_ms(beat: f64) -> f64
    // ms_to_beat(ms: f64) -> f64
    // phase_fraction_to_ms(move_start_beat: f64, duration_beats: f64, fraction: f64) -> f64
}
```

The BeatClock is the single authoritative timing source. All subscribers (renderers, audio, timeline UI, editor) read from this clock. The clock translates between beat positions and wall-clock milliseconds using the formula: `ms = (beat / tempo_bpm) * 60_000`.

### 4. WASM Boundary — Phase 4 Deferred (`crates/motion-wasm`)

> **Phase 4 Deferred.** The MVP does not use WASM in the browser hot path. Instead, TypeScript engine ports (`packages/web/src/engine/motionEngine.ts` and `rhythmEngine.ts`) implement the same math as the Rust core and are golden-tested against Rust CLI output to ensure identical results. When Phase 4 comes and WASM is needed for performance (e.g., complex sequences exceeding the TS engine's performance budget), delete the TS engine ports and plug in Rust via WASM through this boundary.

**Deferred WASM functions (for reference — not built in MVP):**

```rust
// These will be exposed via wasm-bindgen in Phase 4
// fn validate_sequence(json: &str) -> Result<JsValue, JsValue>;
// fn compute_timeline(sequence_json: &str, toque_json: &str, tempo_bpm: u32) -> Result<JsValue, JsValue>;
// fn project_pose(pose_json: &str, camera_angle: &str) -> Result<JsValue, JsValue>;
// fn pose_at_beat(move_json: &str, beat_offset: f64) -> Result<JsValue, JsValue>;
// fn sequence_poses_for_range(moves_json: &str, beat_start: f64, beat_end: f64, samples_per_beat: f64) -> Result<JsValue, JsValue>;
```

**MVP replacement — TS Engine Ports:**

```typescript
// packages/web/src/engine/motionEngine.ts
// Golden-tested against: cargo run --bin cli-project, cargo run --bin cli-timeline

export function poseAt(moveData: Move, beatOffset: number): Pose { /* ... */ }
export function sequencePoses(moves: Move[], beatRange: [number, number], sampleRate: number): Array<[number, Pose]> { /* ... */ }
export function jogoPoses(p1Moves: Move[], p2Moves: Move[], syncBlocks: SyncBlock[], beatRange: [number, number], sampleRate: number): Array<[number, Pose, Pose]> { /* ... */ }
export function project(pose: Pose, camera: CameraAngle): ProjectedPose { /* ... */ }

// packages/web/src/engine/rhythmEngine.ts
// Golden-tested against: cargo run --bin cli-timeline

export function beatEvents(toque: Toque, tempoBpm: number, beatRange: [number, number]): TimedBeatEvent[] { /* ... */ }
export function createBeatClock(toque: Toque, tempoBpm: number): BeatClock { /* ... */ }
```

**Golden test contract:** For each Rust CLI command that produces deterministic output (cli-timeline, cli-project), there is a corresponding set of golden test fixtures. The TS engine port tests load the same input fixtures, run the TS implementation, and assert output matches the Rust CLI golden output exactly (within floating-point tolerance of 1e-9).

### 5. Renderer Interface (TypeScript)

```typescript
interface Renderer {
  /** Initialize the renderer with a canvas context */
  init(canvas: HTMLCanvasElement): void;

  /** Render a single frame */
  renderFrame(frame: RenderFrame): void;

  /** Resize the rendering surface */
  resize(width: number, height: number): void;

  /** Clean up resources */
  dispose(): void;
}

interface RenderFrame {
  projectedPoses: ProjectedPose[];  // one per player
  playerStyles: PlayerStyle[];
  viewConfig: ViewConfig;
  beatPosition: number;
  isPlaying: boolean;
}

interface PlayerStyle {
  playerId: number;  // 0 = P1, 1 = P2
  colorScheme: ColorScheme;
}

interface ColorScheme {
  head: string;
  torso: string;
  leftArm: string;
  rightArm: string;
  leftLeg: string;
  rightLeg: string;
  accent: string;  // machine-state indicator color
}

interface ViewConfig {
  cameraAngle: 'mirror' | 'overTheShoulder' | 'sideProfile' | 'overhead';
  flipHorizontal: boolean;  // for mirror view
  showGroundPlane: boolean;
}
```

**Stick Figure Renderer** implements this interface using Canvas 2D drawing:
- Variable line thickness per body region (thicker for torso/thighs, thinner for forearms/shins)
- Rounded joint markers with subtle shadow
- Earth-tone color palettes with one electric accent for machine state
- Ground plane as a faint shadow line
- Color-vision-deficiency-safe player differentiation

**Carybé Renderer** (stretch) implements the same interface but passes the stick-figure skeleton through an ML inference model before drawing to Canvas.

### 6. Audio Layer (TypeScript — Web Audio API)

```typescript
interface AudioBackend {
  /** Initialize audio context */
  init(): Promise<void>;

  /** Schedule beat events for playback */
  scheduleBeatEvents(events: TimedBeatEvent[]): void;

  /** Mute/unmute individual instruments */
  setInstrumentMute(instrument: string, muted: boolean): void;

  /** Pause all audio immediately */
  pause(): void;

  /** Resume from a specific beat position */
  resumeFromBeat(beat: number, beatClock: BeatClockConfig): void;

  /** Render audio offline for export */
  renderOffline(
    events: TimedBeatEvent[],
    durationMs: number,
  ): Promise<AudioBuffer>;

  /** Clean up */
  dispose(): void;
}

interface BeatClockConfig {
  tempoBpm: number;
  msPerBeat: number;
}
```

**Drum sounds are the deepest domain concern in the audio layer.** The atabaque is the rhythmic spine of individual move practice — it drives energy and timing the way a mestre's drum drives a class. The berimbau leads during full sequence/jogo playback. Both must feel authentic.

**Two playback contexts:**
- **Drill/move mode:** Atabaque is the primary rhythmic driver (louder, more prominent) for individual move practice and Move_Preview animations
- **Sequence/jogo mode:** Berimbau leads the full bateria as it does in a roda

**Sample-based playback is strongly preferred for drums.** The timbral complexity of hand-struck skin drums (atabaque, pandeiro) is extremely difficult to synthesize convincingly. The audio backend interface supports both synthesis and sample-based playback behind the same contract. If real samples are not available at MVP, synthesis is acceptable as a placeholder.

**Synthesis fallback approach per instrument (used when samples are not available):**

| Instrument | Stroke Types | Synthesis Method |
|-----------|-------------|-----------------|
| Atabaque open tone | Open (resonant) | Low sine (110 Hz) + noise burst + bandpass filter + medium decay |
| Atabaque slap | Slap (sharp) | Mid sine (200 Hz) + noise burst + highpass filter + short decay |
| Atabaque bass | Bass (deep) | Low sine (60 Hz) + lowpass filter + long decay |
| Atabaque muted | Muted (dead) | Low sine (80 Hz) + noise burst + lowpass filter + very short decay |
| Berimbau dobrão | — | Sine oscillator (220 Hz) + bandpass filter + exponential decay |
| Berimbau solta | — | Sine oscillator (330 Hz) + bandpass filter + shorter decay |
| Berimbau presa | — | Sine oscillator (440 Hz) + bandpass filter + very short decay, muted |
| Caxixi | — | White noise burst + highpass filter + very short decay |
| Pandeiro open | Open (ring) | Noise burst + bandpass filter (mid-range) + short decay + ring |
| Pandeiro slap | Slap (sharp) | Noise burst + highpass filter + very short decay |
| Pandeiro thumb | Thumb roll | Rapid noise bursts + bandpass filter + tremolo |

**Sample-based approach (preferred when samples are available):**

```typescript
interface SampleBank {
  instrument: string;
  strokes: Map<string, AudioBuffer>;  // stroke_type -> decoded audio sample
  // e.g., atabaque: { "open": AudioBuffer, "slap": AudioBuffer, "bass": AudioBuffer, "muted": AudioBuffer }
}
```

When sample banks are loaded, the Audio_Layer uses `AudioBufferSourceNode` instead of oscillators. The scheduling logic remains identical — only the sound source changes. This is the audio backend seam in action.

Each instrument has its own `GainNode` for independent mute/volume control. Audio scheduling uses `AudioContext.currentTime` with pre-scheduling (events scheduled 100ms ahead) to maintain <10ms sync with the Beat_Clock.

For export, `OfflineAudioContext` renders the same beat events to an `AudioBuffer`, which is then encoded to WAV for ffmpeg muxing.

### 7. Playback Engine (TypeScript)

```typescript
interface PlaybackEngine {
  /** Register a subscriber for beat-position updates */
  subscribe(subscriber: PlaybackSubscriber): void;
  unsubscribe(subscriber: PlaybackSubscriber): void;

  /** Load a sequence for playback */
  loadSequence(
    sequence: Sequence,
    toque: Toque,
    moves: Map<string, Move>,
  ): void;

  /** Playback controls */
  play(): void;
  pause(): void;
  scrubToBeat(beat: number): void;
  
  /** State */
  isPlaying(): boolean;
  currentBeat(): number;
  totalBeats(): number;
}

interface PlaybackSubscriber {
  onBeatUpdate(beat: number, wallClockMs: number): void;
  onPlayStateChange(playing: boolean): void;
}
```

The Playback Engine drives a `requestAnimationFrame` loop during playback. Each frame:
1. Reads the current wall-clock time
2. Translates to beat position via the Beat_Clock
3. Notifies all subscribers with the current beat
4. Subscribers (renderers, audio, editor highlight) update independently

Target: 30 fps rendering, <10ms audio-visual sync tolerance.

### 8. Parser (TypeScript — Hono + Ollama HTTP + zod)

**API Contract:**

```
POST /parse
Content-Type: application/json

Request:
{
  "prompt": "ginga, armada, esquiva lateral, au, ginga",
  "mode": "solo",  // or "jogo"
  "context": {
    "preferred_toque": "sao_bento_grande_regional",  // optional
    "school": "default"  // optional, for future multi-school
  }
}

Response:
{
  "sequence": {
    "schema_version": 1,
    "mode": "solo",
    "toque_id": "sao_bento_grande_regional",
    "tempo_bpm": 80,
    "p1_moves": [
      {
        "move_id": "ginga",
        "modifiers": [],
        "confidence": 0.95,
        "alternatives": [],
        "annotations": []
      },
      {
        "move_id": "armada",
        "modifiers": [],
        "confidence": 0.92,
        "alternatives": [
          {"move_id": "meia_lua_de_compasso", "confidence": 0.3, "rationale": "similar spinning kick"}
        ],
        "annotations": []
      }
    ],
    "p2_moves": null,
    "sync_blocks": []
  },
  "unresolved_spans": [],
  "parse_metadata": {
    "model": "llama3.1:8b",
    "latency_ms": 1200,
    "prompt_tokens": 45,
    "completion_tokens": 120
  }
}
```

**Parser internals (TypeScript/Hono):**
1. **Pre-processing** — normalize whitespace, split on common delimiters (commas, slashes, dashes, "then", "→")
2. **Alias resolution** — fuzzy match each token against the ontology using Levenshtein distance + phonetic matching
3. **LLM structured output** — Ollama HTTP API call with the ontology vocabulary as context, response validated with zod schemas to produce structured sequence with confidence scores
4. **Post-processing** — validate against Sequence schema (zod), flag low-confidence tokens, preserve unresolved spans

The parser presents a provider-agnostic interface via an abstract `LLMProvider` TypeScript interface. The default implementation uses Ollama HTTP; alternatives (OpenAI, Anthropic, etc.) can be swapped via environment configuration.

```typescript
// apps/api/src/parser/llmProvider.ts
interface LLMProvider {
  complete(prompt: string, schema: z.ZodSchema): Promise<LLMResponse>;
}

// apps/api/src/parser/ollamaProvider.ts
class OllamaProvider implements LLMProvider {
  constructor(private baseUrl: string, private model: string) {}
  async complete(prompt: string, schema: z.ZodSchema): Promise<LLMResponse> {
    // POST to ${baseUrl}/api/generate with JSON mode
    // Validate response against zod schema
    // Return structured LLMResponse
  }
}

// apps/api/src/routes/parse.ts
import { Hono } from 'hono';
import { z } from 'zod';

const parseRequestSchema = z.object({
  prompt: z.string().min(1),
  mode: z.enum(['solo', 'jogo']).default('solo'),
  context: z.object({
    preferred_toque: z.string().optional(),
    school: z.string().default('default'),
  }).optional(),
});

const app = new Hono();
app.post('/parse', async (c) => {
  const body = parseRequestSchema.parse(await c.req.json());
  // Pre-process → alias resolve → LLM call → post-process → validate
  // Return structured Sequence with confidence scores
});
```

### 9. Storage Backend (TypeScript)

```typescript
// apps/api/src/storage/storageBackend.ts

interface StorageBackend {
  save(entryType: string, id: string, data: Record<string, unknown>): Promise<void>;
  load(entryType: string, id: string): Promise<Record<string, unknown>>;
  list(entryType: string, filters?: Record<string, unknown>): Promise<Array<Record<string, unknown>>>;
  delete(entryType: string, id: string): Promise<void>;
  search(entryType: string, query: string): Promise<Array<Record<string, unknown>>>;
  exportAll(entryType: string): Promise<Buffer>;  // zip archive
  importArchive(entryType: string, archive: Buffer): Promise<number>;
}

// apps/api/src/storage/localJsonStorage.ts
import { writeFile, readFile, rename, readdir, unlink } from 'node:fs/promises';
import { join } from 'node:path';

class LocalJsonStorageBackend implements StorageBackend {
  constructor(private basePath: string) {}

  async save(entryType: string, id: string, data: Record<string, unknown>): Promise<void> {
    // Atomic write: write to temp file, then rename
    const path = join(this.basePath, entryType, `${id}.json`);
    const tmpPath = `${path}.tmp`;
    await writeFile(tmpPath, JSON.stringify(data, null, 2));
    await rename(tmpPath, path);
  }

  async load(entryType: string, id: string): Promise<Record<string, unknown>> {
    const path = join(this.basePath, entryType, `${id}.json`);
    const content = await readFile(path, 'utf-8');
    return JSON.parse(content);
  }

  // ... list, delete, search, exportAll, importArchive
}
```

Entry types: `"sequences"`, `"ontology"`, `"moves"`, `"toques"`, `"session_notes"`.

### 10. Suggestion Engine (TypeScript)

MVP ships a heuristic implementation behind a stable interface.

```typescript
// apps/api/src/suggestion/suggestionEngine.ts

interface SuggestionEngine {
  suggest(
    precedingMoves: string[],  // canonical IDs
    ontology: Record<string, OntologyEntry>,
    libraryCorpus: LibraryEntry[],
    maxSuggestions?: number,  // default: 5
  ): Promise<SuggestionPayload[]>;
}

class HeuristicSuggestionEngine implements SuggestionEngine {
  /**
   * MVP heuristic:
   * 1. Filter by exit-pose → entry-pose compatibility
   * 2. Rank by category transition rules (e.g., ataque → esquiva is common)
   * 3. Boost moves frequently seen after the preceding move in the library corpus
   */
  async suggest(
    precedingMoves: string[],
    ontology: Record<string, OntologyEntry>,
    libraryCorpus: LibraryEntry[],
    maxSuggestions = 5,
  ): Promise<SuggestionPayload[]> {
    // ... heuristic implementation
  }
}
```

### 11. Exporter

The export pipeline is CLI-first, with the UI invoking the same command surface.

```mermaid
sequenceDiagram
    participant UI as Frontend
    participant API as Backend API
    participant RE as Rust Engine
    participant WA as Web Audio
    participant FF as ffmpeg

    UI->>API: POST /export {sequence, views, format, style}
    API->>RE: Generate timeline + projected poses
    RE-->>API: Frame data (JSON)
    API->>API: Render frames via headless renderer
    API->>WA: Render audio offline (OfflineAudioContext equivalent)
    WA-->>API: Audio WAV
    API->>FF: ffmpeg -i frames -i audio -o output.mp4
    FF-->>API: output file
    API-->>UI: Export complete + download URL
```

For MVP, the backend orchestrates export by:
1. Computing the full timeline via Rust CLI (`cli-timeline`)
2. Generating projected pose data via Rust CLI (`cli-project`)
3. Rendering frames using a headless Canvas (via Puppeteer or similar) or by having the frontend render and send frames
4. Rendering audio offline
5. Muxing with ffmpeg

Export formats: mp4 (video + audio), gif (frames only, with separate audio file option).

### 12. CLI Toolkit

**Rust CLIs:**

| Command | Input | Output | Purpose |
|---------|-------|--------|---------|
| `cli-validate` | Any content JSON file | Validation result | Schema validation |
| `cli-timeline` | Sequence + Toque JSON | Beat event stream | Timeline generation |
| `cli-project` | Pose + camera angle | Projected 2D pose | Camera projection |
| `cli-render-plan` | Sequence + views | Frame-by-frame render plan | Export preparation |
| `cli-export-plan` | Render plan + format | ffmpeg command plan | Export composition |

**TypeScript CLIs (via commander in apps/api):**

| Command | Input | Output | Purpose |
|---------|-------|--------|---------|
| `parse` | Freeform text prompt | Structured sequence JSON | Parsing |
| `eval-parse` | Eval corpus path | Accuracy report JSON | Parser evaluation |
| `library-list` | Filter params | Library entry summaries | Library browsing |
| `library-save` | Library entry JSON | Save confirmation | Library persistence |
| `library-export` | Format + filters | Archive file | Bulk export |

All commands: JSON stdin/file → JSON stdout, stable exit codes (0=success, 1=validation error, 2=runtime error), machine-readable error objects, optional `--pretty` flag for human output.

## Data Models

### Entity Relationship Diagram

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

### Content File Structure

```text
content/
├── ontology/
│   ├── _schema.json              # Generated JSON Schema for validation
│   ├── ginga.json                # One file per move token
│   ├── armada.json
│   ├── esquiva_lateral.json
│   └── ...
├── moves/
│   ├── _schema.json
│   ├── ginga_basic.json          # Keyframe data for animated moves
│   ├── armada.json
│   └── ...
├── poses/
│   ├── _schema.json
│   ├── base_ginga_left.json      # Foundational pose snapshots
│   ├── base_ginga_right.json
│   └── ...
├── toques/
│   ├── _schema.json
│   ├── sao_bento_grande_regional.json
│   ├── angola.json
│   ├── sao_bento_pequeno.json
│   └── iuna.json
└── eval/
    ├── corpus.json               # Gold-standard prompt-expected pairs
    └── results/                  # Historical eval run results
```

### Schema Versioning Strategy

Every content file carries `schema_version: N`. On load:

1. Read `schema_version` from the file
2. If version matches current, proceed
3. If version is older, apply registered migrations in sequence
4. If version is newer (unrecognized), reject with descriptive error

Migrations are registered as functions: `migrateMove_v1_to_v2(data: Record<string, unknown>): Record<string, unknown>`. The migration registry is maintained in the schema-gen crate and exposed to TypeScript via generated migration maps.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

The following properties are derived from the acceptance criteria across all 33 requirements. Each property is universally quantified and suitable for property-based testing with a minimum of 100 iterations. Properties have been consolidated after reflection to eliminate redundancy — for example, all per-type round-trip tests are unified into a single master round-trip property, and motion/rhythm determinism are combined into one engine determinism property.

### Property 1: Schema Round-Trip Preservation (All Core Types)

*For any* valid instance of Pose, Move, Toque, Sequence, LibraryEntry, or OntologyEntry (including instances with conflict sets, multilingual display names, edit histories, and timestamped notes), serializing to JSON and then deserializing SHALL produce an instance identical to the original.

**Validates: Requirements 2.6, 3.10, 4.10, 6.12, 11.8, 31.4**

### Property 2: Ontology Alias Resolution

*For any* OntologyEntry with one or more aliases, looking up any alias in the Ontology SHALL resolve to the entry's canonical ID. Furthermore, looking up the canonical name itself SHALL also resolve to the same canonical ID.

**Validates: Requirements 2.2, 6.2**

### Property 3: Ontology Fuzzy Match Ranking

*For any* string that is not an exact match for any canonical name or alias in the Ontology, the Ontology lookup SHALL return a not-found result. If fuzzy-match suggestions are returned, they SHALL be ranked by edit distance from the query string (closest first).

**Validates: Requirements 2.3**

### Property 4: Schema Validation Rejects Invalid Data

*For any* JSON object that violates the schema for its declared type (missing required fields, wrong field types, out-of-range values, or unrecognized future schema versions), the schema validator SHALL reject the object with one or more descriptive error messages and SHALL NOT produce a valid domain object.

**Validates: Requirements 2.7, 4.7, 30.4**

### Property 5: Motion Engine Produces Valid Poses

*For any* valid Move (with at least two keyframes) and *for any* beat offset within the move's duration range [0, duration_beats], the Motion Engine SHALL produce a Pose containing exactly 17 joints, each with finite (non-NaN, non-infinite) 3D coordinates. Furthermore, projecting that Pose through any of the four supported camera angles SHALL produce a ProjectedPose with 17 finite 2D coordinate pairs.

**Validates: Requirements 3.1, 3.2, 3.8**

### Property 6: Bone-Length Invariant

*For any* Pose produced by the Motion Engine (whether from single-move interpolation, sequence concatenation, or two-player synchronization), the Euclidean distance between every connected joint pair SHALL equal the canonical bone length for that limb segment, within a tolerance of 0.001 units.

**Validates: Requirements 3.3**

### Property 7: Engine Determinism

*For any* valid inputs to the Motion Engine (move + beat offset) or the Rhythm Engine (toque + tempo + beat range), calling the function twice with identical inputs SHALL produce bit-identical output. No internal state, randomness, or side effects shall cause variation between calls.

**Validates: Requirements 3.4, 4.5, 31.1**

### Property 8: Sequence Boundary Continuity

*For any* sequence of two or more Moves, the Pose produced at the boundary between move N and move N+1 SHALL be a blend of move N's exit pose and move N+1's entry pose. Specifically, the joint positions at the boundary SHALL lie within the convex hull of the two endpoint poses (within bone-length correction tolerance).

**Validates: Requirements 3.5**

### Property 9: Two-Player Pose Independence

*For any* Jogo sequence with two player move lists, modifying Player 2's move list (swapping, reordering, or replacing moves) SHALL NOT change any Pose produced for Player 1 at any beat offset, and vice versa. The two pose streams are independent except where explicitly coupled by SyncBlocks.

**Validates: Requirements 3.6**

### Property 10: Sync Block Timing Alignment

*For any* SyncBlock specifying that Player 2's move at index J starts at phase fraction F of Player 1's move at index I, the wall-clock start time of P2's move J SHALL equal the wall-clock start time of P1's move I plus (F × duration of P1's move I in wall-clock time), within a tolerance of 1 millisecond.

**Validates: Requirements 3.7**

### Property 11: Beat Clock Timing Math

*For any* valid toque and tempo (BPM within the toque's min/max range), and *for any* beat position B, the Beat Clock's `beat_to_ms(B)` SHALL equal `(B / tempo_bpm) * 60000.0`. Furthermore, `ms_to_beat(beat_to_ms(B))` SHALL equal B (round-trip within floating-point tolerance of 1e-9). Additionally, *for any* phase fraction F in [0.0, 1.0] within a move of duration D beats starting at beat S, `phase_fraction_to_ms(S, D, F)` SHALL equal `beat_to_ms(S + F * D)`.

**Validates: Requirements 4.3, 4.4**

### Property 12: Parser Confidence Threshold Flagging

*For any* Parser output containing move tokens, every move token with a confidence score below 0.7 SHALL be flagged as ambiguous and SHALL have at least zero alternative interpretations listed. Every move token with confidence >= 0.7 SHALL NOT be flagged as ambiguous.

**Validates: Requirements 6.3**

### Property 13: Parser Delimiter and Modifier Handling

*For any* freeform prompt constructed from valid ontology move names joined by any combination of supported delimiters (commas, spaces, slashes, dashes, "then", "→", parentheses) and decorated with supported modifiers ("3x", "same leg", "anti", "switch", "from X"), the Parser SHALL produce a structured sequence containing at least as many move tokens as there are distinct move names in the input (accounting for repetition modifiers).

**Validates: Requirements 6.5**

### Property 14: Parser Unresolved Span Preservation

*For any* freeform prompt, the union of (a) all resolved move tokens' source text spans and (b) all unresolved spans in the Parser output SHALL cover the entire non-whitespace content of the original prompt. No information from the original prompt is silently discarded.

**Validates: Requirements 6.6**

### Property 15: Suggestion Ranking and Pose Compatibility

*For any* partial sequence of one or more moves, the Suggestion Engine's output SHALL be a list of SuggestionPayloads ranked by confidence score in descending order. Furthermore, *for any* suggested move in the list, the suggested move's entry pose SHALL be compatible with the preceding move's exit pose (defined as: the Euclidean distance between corresponding joints of the exit pose and entry pose is below a configurable threshold).

**Validates: Requirements 8.1, 8.5**

### Property 16: Storage Atomic Save Integrity

*For any* save operation to the Storage Backend, if the save is interrupted (simulated by injecting a failure after partial write), the previously stored data SHALL remain intact and loadable. A save either fully succeeds (new data is loadable) or fully fails (old data is loadable), with no partial or corrupted state.

**Validates: Requirements 13.5**

### Property 17: Storage Export/Import Round-Trip

*For any* set of valid LibraryEntries stored in the Storage Backend, exporting all entries to a portable archive and then importing that archive into an empty Storage Backend SHALL produce a set of LibraryEntries identical to the originals.

**Validates: Requirements 13.6, 13.7**

### Property 18: Schema Migration Preserves Data

*For any* valid data instance at schema version N, applying the registered migration from version N to version N+1 SHALL produce a valid instance at version N+1. Furthermore, all fields that exist in both versions SHALL retain their values (no data loss during migration). Applying the full migration chain from any historical version to the current version SHALL produce a valid current-version instance.

**Validates: Requirements 18.6, 30.2, 30.3**

### Property 19: TS Engine Port — Rust CLI Golden Equivalence

*For any* valid input to a TS engine port function (poseAt, sequencePoses, jogoPoses, project, beatEvents), the TS output SHALL be identical to the output of running the corresponding Rust CLI command (cli-project, cli-timeline) with the same input, within floating-point tolerance of 1e-9. The TS engine ports introduce no behavioral differences from the Rust reference implementation.

**Validates: Requirements 3.9, 4.6 (golden-tested TS ports against Rust CLI output)**

## Error Handling

### Error Taxonomy

The system uses a layered error handling strategy with structured error types at each boundary:

| Layer | Error Type | Handling Strategy |
|-------|-----------|-------------------|
| Rust Core | `MotionError`, `RhythmError`, `SchemaError` | Return `Result<T, E>` — no panics, no unwraps in library code |
| TS Engine Ports | TypeScript error types | Try/catch mirroring Rust error semantics; golden tests verify error cases match |
| Hono Backend | zod validation errors, HTTP error responses | Hono error handlers return structured JSON errors with status codes |
| Frontend | TypeScript error types | Try/catch at API boundaries, user-facing error messages in UI |
| CLI | Exit codes + JSON error output | Exit 1 for validation errors, exit 2 for runtime errors, structured JSON on stderr |

### Error Scenarios and Responses

**Parser errors:**
- Empty/whitespace prompt → 400 with `{"error": "empty_prompt", "message": "Prompt cannot be empty or whitespace-only"}`
- LLM backend unavailable → 503 within 5 seconds with `{"error": "llm_unavailable", "message": "Parser model is not responding"}`
- LLM returns invalid structure → Retry up to 3 times, then 500 with parse failure details

**Schema validation errors:**
- Invalid content file → Reject with list of all validation errors (field path, expected type, actual value)
- Unrecognized future schema version → Reject with `{"error": "unknown_version", "version": N, "max_supported": M}`
- Old schema version → Auto-migrate, log migration applied

**Motion/Rhythm engine errors:**
- Move not found in library → Return `MotionError::MoveNotFound(id)` — renderer shows placeholder
- Beat offset out of range → Clamp to valid range with warning
- Invalid keyframe data → Return `MotionError::InvalidKeyframes` with details

**Storage errors:**
- File not found on load → Return not-found error, skip entry in list operations
- Schema validation failure on load → Report errors, skip corrupted entry, continue loading others
- Write failure → Atomic save ensures no corruption; return error to caller

**Export errors:**
- ffmpeg not found → Clear error message with installation instructions
- Rendering failure → Report which frame/view failed, partial export not saved
- Audio rendering failure → Report instrument/beat that failed

**Audio errors:**
- Incomplete toque pattern for instrument → UI warning, play available instruments
- AudioContext creation failure → Fallback to silent mode with visual-only playback, display warning

### No Silent Fallback Policy

The system enforces a strict no-silent-fallback policy (Requirement 26):

1. **Low-confidence parse results** → Yellow/orange chip color + confidence score tooltip
2. **Unanimated moves** → Placeholder silhouette with "no animation yet" badge in editor, glossary, and renderer
3. **Incomplete toque patterns** → Warning banner identifying missing instrument
4. **Export failures** → Modal with failure point identification (rendering, audio, muxing, file I/O)
5. **School-sensitive/lineage-bound results** → Conflict indicator on chip + "pick your school's version" dropdown
6. **Insufficient suggestion data** → Empty suggestion slots, no low-quality guesses

## Testing Strategy

### Testing Pyramid

```mermaid
graph TB
    E2E[End-to-End Smoke Tests<br/>5-10 tests] --> INT[Integration Tests<br/>~50 tests]
    INT --> PROP[Property-Based Tests<br/>19 properties × 100+ iterations]
    PROP --> UNIT[Unit Tests + Golden Output<br/>~200 tests]
    
    style E2E fill:#f9f,stroke:#333
    style INT fill:#bbf,stroke:#333
    style PROP fill:#bfb,stroke:#333
    style UNIT fill:#fbb,stroke:#333
```

### Layer 1: Property-Based Tests (Rust + TypeScript)

**Library:** `proptest` for Rust, `fast-check` for TypeScript (via vitest)

Each of the 19 correctness properties above is implemented as a property-based test with a minimum of 100 iterations. Each test is tagged with its property reference:

```rust
// Example: Property 1 — Schema Round-Trip
// Feature: capoeira-sequencia-mvp, Property 1: Schema round-trip preservation
#[test]
fn prop_pose_round_trip() {
    proptest!(|(pose in arb_pose())| {
        let json = serde_json::to_string(&pose).unwrap();
        let deserialized: Pose = serde_json::from_str(&json).unwrap();
        prop_assert_eq!(pose, deserialized);
    });
}
```

**Property test configuration:**
- Minimum 100 iterations per property (configurable via `PROPTEST_CASES` env var)
- Generators produce realistic domain data (valid joint positions, beat offsets within range, ontology entries with aliases)
- Edge cases included in generators: empty sequences, single-keyframe moves, zero-duration moves, maximum tempo, minimum tempo
- Tag format: `Feature: capoeira-sequencia-mvp, Property {N}: {property_text}`

**Property tests by crate/module:**

| Crate/Module | Properties | Library |
|-------------|-----------|---------|
| `schema-types` | 1 (round-trip), 4 (validation rejection) | `proptest` |
| `motion-core` | 5, 6, 7, 8, 9, 10 | `proptest` |
| `rhythm-core` | 7, 11 | `proptest` |
| `apps/api/parser` | 12, 13, 14 | `fast-check` (vitest) |
| `apps/api/storage` | 16, 17 | `fast-check` (vitest) |
| `apps/api/suggestion` | 15 | `fast-check` (vitest) |
| `apps/api/schemas` | 1 (TS-side round-trip), 18 | `fast-check` (vitest) |
| `packages/web/engine` | 19 (TS-Rust golden equivalence) | `vitest` + golden fixtures |

### Layer 2: Unit Tests + Golden Output Tests

**Unit tests** cover specific examples, edge cases, and error conditions:

- Rust core: specific interpolation cases, known bone-length violations, specific camera projections
- TypeScript backend (parser): specific prompt → sequence mappings, known alias resolutions, specific error cases
- TypeScript: renderer initialization, audio scheduling for known beat patterns, playback state transitions
- TS engine ports: golden output comparison against Rust CLI for specific inputs

**Golden output tests** for CLI commands:

Each CLI command has a set of known input files and expected output files. Tests run the command and diff against golden output:

```text
tests/golden/
├── validate/
│   ├── valid_move.input.json
│   ├── valid_move.expected.json
│   ├── invalid_move.input.json
│   └── invalid_move.expected.json
├── timeline/
│   ├── sao_bento_grande.input.json
│   └── sao_bento_grande.expected.json
└── project/
    ├── side_profile.input.json
    └── side_profile.expected.json
```

### Layer 3: Integration Tests

- **Parser integration:** Submit real prompts to the parser with a running Ollama instance, verify structured output
- **Storage integration:** Full save/load/list/search/delete cycle against the local filesystem
- **Export integration:** Generate a short clip (2-3 seconds) and verify the output file is a valid webm/mp4/gif
- **TS engine golden integration:** Load golden fixtures (same inputs used by Rust CLI tests), run TS engine ports, verify results match Rust CLI output

### Layer 4: End-to-End Smoke Tests

5-10 tests covering the full workflow:

1. **Parse → Edit → Save:** Submit a prompt, verify parsed sequence, save to library, load from library
2. **Parse → Play:** Submit a prompt, load into playback engine, verify beat events are generated
3. **Save → Export:** Load a saved sequence, export as mp4, verify file exists and is non-empty
4. **Ontology → Glossary:** Load ontology, verify all entries appear in glossary listing
5. **CLI Pipeline:** `echo prompt | parse | validate | timeline` — verify each stage produces valid JSON

### Eval Harness (Parser-Specific Testing)

The eval harness (Requirement 17) is a specialized testing layer for parser accuracy:

- **Gold corpus:** 20+ labeled prompt-expected pairs from real class notes
- **Metrics:** Per-move accuracy, sequence-level accuracy, alias resolution accuracy, confidence-weighted score
- **Regression tracking:** Metrics stored per run with timestamp, model version, and ontology version
- **CI integration:** `eval-parse` CLI command runs the full corpus and fails if accuracy drops below threshold
- **Corpus growth:** Corrected parses from the Sequence Editor's edit history are candidate additions to the corpus

### Test Runner Configuration

| Language | Runner | Config |
|----------|--------|--------|
| Rust | `cargo test` | `Cargo.toml` per crate, `proptest.toml` for iteration count |
| TypeScript (backend) | `vitest` | `apps/api/vitest.config.ts`, `fast-check` for property tests |
| TypeScript (frontend) | `vitest` | `packages/web/vitest.config.ts`, `--run` flag for CI (no watch mode) |
| E2E | `vitest` + subprocess | Custom test harness invoking CLI commands and HTTP endpoints |

### Dual Testing Balance

- **Property tests** handle comprehensive input coverage through randomization — they are the primary correctness mechanism for the Rust core and parser logic
- **Unit tests** handle specific examples, integration points, and edge cases — they complement property tests without duplicating coverage
- **Avoid over-testing:** If a property test covers a behavior (e.g., round-trip for all valid Poses), do not also write 20 unit tests for specific Pose round-trips. Write 2-3 unit tests for documentation/readability, not coverage.

## Performance Budget

Target frame rate: **30 fps = 33ms per frame budget**. Every frame must complete within this budget for smooth playback.

| Phase | Budget | Notes |
|-------|--------|-------|
| JS event handler (input, state) | <2ms | React state updates, subscriber dispatch |
| TS engine `pose_at` | <5ms | Per-move interpolation + bone-length correction |
| TS engine `project` | <3ms | 3D → 2D projection per camera angle |
| Canvas draw (stick figure) | <8ms | Line drawing, joint markers, ground plane |
| Browser overhead (layout, GC, compositor) | <15ms | Uncontrollable — budget must leave room |
| **Total** | **<33ms** | **30 fps target** |

**Non-frame-loop budgets:**

| Operation | Budget | Notes |
|-----------|--------|-------|
| Audio pre-scheduling lookahead | 100ms | Beat events scheduled 100ms ahead via Web Audio API |
| Parser response (end-to-end) | <3s | From prompt submit to structured Sequence displayed |
| Export (30s clip) | <60s | MediaRecorder capture + optional ffmpeg mux |

**Monitoring:** If any frame exceeds 33ms, the Playback_Engine logs a frame-drop warning to the SystemStatus store. Sustained frame drops (>10% of frames in a 5-second window) trigger a visible warning in the WarningsPanel suggesting the user reduce view count or switch to stick-figure renderer.

**Phase 4 escape hatch:** If the TS engine ports cannot meet the 5ms pose_at + 3ms project budget for complex sequences (>20 moves, two players), that is the trigger to bring in WASM. The golden test boundary ensures the swap is safe.

## SystemStatus and WarningsPanel Pattern

A single unified warning surface that aggregates all active warnings from all subsystems. One mental model, not five scattered patterns.

**Architecture:**

```typescript
// packages/web/src/stores/systemStatus.ts
import { create } from 'zustand';

interface SystemWarning {
  id: string;
  source: 'parser' | 'engine' | 'audio' | 'storage' | 'renderer' | 'export';
  severity: 'info' | 'warning' | 'error';
  message: string;
  detail?: string;
  timestamp: number;
  dismissible: boolean;
}

interface SystemStatusStore {
  warnings: SystemWarning[];
  pushWarning: (warning: Omit<SystemWarning, 'id' | 'timestamp'>) => void;
  dismissWarning: (id: string) => void;
  clearSource: (source: SystemWarning['source']) => void;
  clearAll: () => void;
}

export const useSystemStatus = create<SystemStatusStore>((set) => ({
  warnings: [],
  pushWarning: (warning) => set((state) => ({
    warnings: [...state.warnings, {
      ...warning,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    }],
  })),
  dismissWarning: (id) => set((state) => ({
    warnings: state.warnings.filter((w) => w.id !== id),
  })),
  clearSource: (source) => set((state) => ({
    warnings: state.warnings.filter((w) => w.source !== source),
  })),
  clearAll: () => set({ warnings: [] }),
}));
```

**Warning sources and examples:**

| Source | Warning Examples |
|--------|----------------|
| `parser` | Low-confidence parse (<0.5), unresolved spans, LLM timeout |
| `engine` | Frame drop detected, pose_at exceeded budget, missing move data |
| `audio` | Incomplete toque pattern, AudioContext creation failure, sample bank missing |
| `storage` | Corrupt entry skipped on load, save failure, schema validation error |
| `renderer` | Unanimated move placeholder rendered, Carybé model inference slow |
| `export` | MediaRecorder unsupported, codec unavailable, ffmpeg not found |

**WarningsPanel component:** Renders in a fixed position (bottom-right or top banner depending on severity). Groups warnings by source. Dismissible warnings fade after user action. Error-severity warnings persist until resolved. The panel is always visible when warnings exist — no hidden state.

## Frontend Mock-First Development Pattern

UI components are developed against mock data and stable interfaces. The frontend never blocks on backend availability.

**Principles:**
1. Every API call has a corresponding mock implementation that returns realistic data
2. Mock data is preserved as vitest fixtures and UX scenario states (loading, empty, error, ambiguous, full)
3. Components are developed and visually tested against mocks before backend integration
4. The mock/real switch is controlled by environment configuration (`VITE_USE_MOCKS=true`)

**Mock data structure:**

```text
packages/web/src/mocks/
├── sequences/           # Mock parsed sequences at various confidence levels
│   ├── highConfidence.ts
│   ├── lowConfidence.ts
│   ├── mixedConfidence.ts
│   └── jogoSequence.ts
├── ontology/            # Mock ontology entries
├── library/             # Mock library entries with notes and history
├── suggestions/         # Mock suggestion payloads
├── parseResponses/      # Mock parser API responses (success, error, timeout)
└── index.ts             # Mock provider that switches on VITE_USE_MOCKS
```

**Benefits:**
- Frontend development proceeds in parallel with backend and Rust core
- UX states (loading, empty, error, ambiguous) are testable without reproducing backend conditions
- Mocks serve as vitest fixtures — the same data used for visual development is used for automated tests
- New contributors can run the frontend immediately without Ollama, Hono, or Rust toolchain

## Multi-Agent Parallel Execution

Multiple local agents work on separate packages/repos simultaneously. This section defines the coordination model.

**Execution model:**
- Each agent works in an isolated git worktree on a separate package or crate
- Agents can run in parallel when their task packets touch non-overlapping file boundaries
- The task ledger tracks which worktrees are active and which file boundaries they own

**Parallel lanes:**

| Lane | Scope | Agent |
|------|-------|-------|
| Rust core | `crates/*` | Local agent (Kiro or Codex) |
| TS backend | `apps/api/*` | Local agent (Kiro or Codex) |
| Frontend | `packages/web/*` | Local agent (Kiro or Codex) |
| Content authoring | `content/*`, `data/*` | Builder (manual) |

**Gemini auto-approve for small PRs:** PRs that touch a single package, pass all local checks, and are classified as "small isolated change" can be auto-approved by Gemini bulk review without human checkpoint. This keeps the pipeline flowing for commodity work.

**Feature branch pattern with human review:** PRs that cross package boundaries, touch schemas, or affect user-facing surfaces require human review. The PR template's review routing checkboxes enforce this.

**WhatsApp alerts for human CRs:** When a PR requires human review, the CI pipeline sends a WhatsApp message to the builder with:
- PR title and link
- Which review checkpoints are needed (semantic, UX, rendering)
- A one-line summary of what changed
- Suggested review focus areas from the automated review lanes

This ensures the builder is notified promptly without needing to poll GitHub, and the review guidance reduces context-switching cost.

**Coordination rules:**
- Schema changes (`crates/schema-types`) block all downstream lanes until the generated types are updated
- Golden test fixture updates require both Rust CLI and TS engine port lanes to coordinate
- The task ledger is the single source of truth for active worktrees and their file boundaries
- If two agents need to touch the same file, one waits — no merge conflict resolution by agents

## Book Ingestion Pipeline Design (MVP Stretch)

### Illustration Analysis Pipeline

Capoeira 100 is the ontology spine. Its photographs are as important as its text — they show body positions, transitions, and spatial relationships that define the ontology's pose and keyframe foundations.

**Pipeline stages for illustration analysis:**

1. **PDF page extraction** — Extract each page as both text (via PDF text layer or OCR) and image (rasterize at 300 DPI minimum)
2. **Image classification** — Classify each extracted image as: move photograph, drill diagram, glossary illustration, or non-move content (chapter art, etc.)
3. **Pose estimation** — For move photographs, run a pose-estimation model (e.g., OpenPose or MediaPipe) to extract 2D joint positions from the photograph
4. **3D pose lifting** — Convert 2D joint estimates to 3D hip-centered coordinates using monocular depth estimation or known body proportions
5. **Pose-to-ontology linking** — Associate extracted poses with the corresponding move entry based on page proximity, caption text, and move name matching
6. **Keyframe candidate generation** — For moves with multiple sequential photographs (e.g., "step 1, step 2, step 3"), generate candidate keyframe sequences with estimated beat offsets
7. **Builder review queue** — All extracted poses and keyframe candidates are flagged as `auto-extracted, pending review`. The builder validates, adjusts joint positions, and sets final beat offsets using the Authoring Tool.

**Storage:** Extracted illustrations are stored as image files alongside their pose-estimation output (JSON with 2D/3D joint positions, confidence scores, and source page reference). These are linked to ontology entries via the `illustration_refs` field.

```json
{
  "illustration_id": "capoeira100.p045.armada.step2",
  "source_book": "Capoeira 100",
  "page": 45,
  "move_id": "armada",
  "step_number": 2,
  "image_path": "data/illustrations/capoeira100/p045_armada_step2.png",
  "pose_estimation": {
    "model": "mediapipe_pose",
    "confidence": 0.87,
    "joints_2d": [...],
    "joints_3d_estimated": [...]
  },
  "review_status": "auto_extracted",
  "rights": {"internal_only": true, "allow_verbatim": false}
}
```

### Eval Harness Design

**Corpus format:**

```json
{
  "corpus_version": "1.0.0",
  "entries": [
    {
      "id": "eval-001",
      "prompt": "ginga armada esquiva lateral au ginga",
      "expected_sequence": {
        "mode": "solo",
        "p1_moves": [
          {"move_id": "ginga", "modifiers": []},
          {"move_id": "armada", "modifiers": []},
          {"move_id": "esquiva_lateral", "modifiers": []},
          {"move_id": "au", "modifiers": []},
          {"move_id": "ginga", "modifiers": []}
        ]
      },
      "source": "class_notes_2024_03_15",
      "difficulty": "easy",
      "tags": ["solo", "basic"]
    }
  ]
}
```

**Metrics computed per eval run:**
- Per-move accuracy: % of moves where predicted move_id matches expected
- Sequence-level accuracy: % of sequences where all moves match
- Alias resolution accuracy: % of alias lookups that resolve correctly
- Confidence calibration: correlation between predicted confidence and actual correctness
- Confidence-weighted score: accuracy weighted by confidence (penalizes overconfident wrong answers)

**Regression tracking:** Each eval run produces a timestamped result file stored in `data/eval/results/`. The eval CLI compares current results against the previous run and flags regressions (accuracy drops > 2%).

### Authoring Tool Design

The Authoring Tool is a first-class product surface for creating Move keyframe data from reference video. Its ergonomics directly determine how fast the move library grows.

**Workflow:**

1. **Load reference video** — User selects a video file showing the move being performed
2. **Frame extraction** — Tool extracts frames at configurable intervals (default: every 100ms)
3. **Pose estimation** — Run pose-estimation model on each frame to extract 2D joint positions
4. **3D lifting** — Convert 2D joints to 3D hip-centered coordinates
5. **Keyframe selection** — User selects which frames become keyframes (typically: start pose, peak of move, end pose)
6. **Manual refinement** — For each selected keyframe, user can adjust individual joint positions by dragging joints in a 2D overlay on the video frame
7. **Beat offset assignment** — User assigns beat offsets to each keyframe (e.g., keyframe 1 at beat 0.0, keyframe 2 at beat 1.5, keyframe 3 at beat 2.0)
8. **Interaction window definition** — For interactive moves, user defines threat windows: start/end beat offsets, threat joint, threat direction, and typical defensive responses
9. **Metadata entry** — User sets canonical name, aliases, category, style tags, entry pose, exit pose, school-specific notes
10. **Validation + export** — Tool validates against Move Schema and exports as flat JSON file

**UI:** The authoring tool runs as a separate page/route in the web app, accessible from the main navigation. It uses the same Canvas rendering infrastructure as the View Grid for previewing authored moves.

### Builder Review Workflow

The builder is the semantic authority for the ontology. This workflow governs how auto-extracted entries from the Book Ingestion Pipeline are reviewed and validated.

**Review states:** `auto_extracted` → `under_review` → `builder_validated` or `rejected`

**Workflow:**
1. Book Ingestion Pipeline produces draft entries with `review_status: "auto_extracted"`
2. Builder opens the Ontology review queue (a UI surface listing all unreviewed entries)
3. For each entry, builder can: validate (accept as-is), edit (modify fields then validate), reject (remove from ontology), or defer (leave for later)
4. Builder-validated entries are never overwritten by subsequent ingestion runs
5. Conflict sets are presented side-by-side: builder sees both values, source provenance, and lineage tags, then chooses which to keep or keeps both as alternatives
6. All review decisions are logged with timestamp and rationale

### Carybé ML Training Pipeline Design (MVP Stretch)

**Model architecture:** Style transfer network (e.g., pix2pix or CycleGAN variant) that transforms stick-figure skeleton renderings into Carybé-styled output.

**Training data requirements:**
- **Input:** Stick-figure skeleton renderings at various poses and camera angles (generated programmatically from the Motion Engine)
- **Target:** Carybé-styled reference images (sourced from O jogo da capoeira and other Carybé capoeira artwork)
- **Minimum dataset:** ~200-500 paired examples for initial proof-of-concept; ~2000+ for production quality
- **Data augmentation:** Pose variation, camera angle variation, player count variation

**Training pipeline stages:**
1. **Data collection** — Curate Carybé reference images, categorize by pose/move type
2. **Pair generation** — For each Carybé reference, generate the corresponding stick-figure rendering from estimated pose
3. **Model training** — Train style transfer model with paired data
4. **Evaluation** — Measure style fidelity (FID score against Carybé references) and temporal consistency (frame-to-frame smoothness measured as mean structural similarity between consecutive frames)
5. **Optimization** — Quantize/distill model for interactive inference speed (target: 15 fps at 720p on GTX 1650 / M1)

**Fallback policy:** If interactive inference does not meet 15 fps, degrade to export-only mode. If style quality is insufficient, MVP ships with stick-figure only.


## Multi-Agent Ops Architecture

This section defines the execution model for building the Capoeira Sequencia MVP. It governs how tasks are created, how agents generate code, how review is routed, and how the codebase stays clean. The full ops contract is maintained in `docs/capoeira_sequencia_ops_design.md`; this section captures the architectural decisions that affect the design and implementation workflow.

### Task Packet Structure and Task Ledger

The project maintains a task ledger at `spec/tasks/task-ledger.md` with one task packet per implementation task. Each task packet is a self-contained work unit containing:

- **Task ID** — prefixed by class (`SCHEMA-*`, `RUST-*`, `PARSER-*`, `PLAYBACK-*`, `UI-*`, `EXPORT-*`, `STORAGE-*`, `EVAL-*`, `UX-*`)
- **Slice name** — which vertical slice this task belongs to
- **Linked requirements** — specific requirement sections this task addresses
- **Allowed files/directories** — file boundaries the agent must respect
- **Exact inputs/contracts** — what the task consumes
- **Exact outputs** — what the task produces
- **Tests required** — unit, property, golden, or integration tests
- **Artifact requirements** — screenshots, clips, or logs needed for review
- **Reviewer routing** — which review lane(s) must approve
- **Invariants not to break** — project truths that must hold after the change

A local agent never receives "build the MVP." It receives a scoped packet like: "Implement `SCHEMA-004`: add versioned `Sequence` schema field generation, update TS + JSON Schema artifacts, add round-trip tests, touch only `crates/schema/*` and generated artifacts."

### Worktree-Per-Task Workflow

Each task is implemented in an isolated git worktree and branch:

```bash
git worktree add ../wt-schema-004 -b agent/schema/SCHEMA-004 main
cd ../wt-schema-004
# ... implement task ...
# after merge:
git worktree remove ../wt-schema-004
```

**Rules:**
- `main` is protected — no direct pushes
- Branch naming: `agent/<lane>/<task-id>`
- One task = one worktree = one branch = one PR
- No unrelated edits accumulate in a single branch
- Worktree is deleted after merge

### Three Review Lanes + Human Checkpoint

Review is routed through three complementary lanes, with human review as a mandatory gate for specific change types.

**Lane 1: Local Agent Checks (every PR)**
- Unit tests, lint, format, typecheck
- Schema round-trip tests
- CLI golden-output tests
- Deterministic property tests for core math
- Parser JSON round-trip tests

**Lane 2: Google AI Pro Bulk Review (per slice or daily batch)**
- Feature-level breakage detection
- Missing states and requirements drift
- Screenshot/render inconsistency review
- UX flow analysis
- Multimodal review of artifact packs (screenshots, clips, logs)
- Best used for batched slice review, not per-PR nitpicking

**Lane 3: Codex Targeted Review (risky PRs only)**
- Schema and parser contract changes
- Cross-file refactors
- Storage/migration changes
- Rust core logic changes
- Code simplification and functional-style enforcement
- Escalated issues from Google bulk review

**Human Checkpoint (mandatory for):**
- Ontology semantics and lineage-sensitive meaning
- UX clarity and trust
- Rendering usefulness
- Tone and microcopy
- Disagreements between Google and Codex

**Routing table:**

| Change type | Local checks | Google bulk | Codex review | Human checkpoint |
|---|:---:|:---:|:---:|:---:|
| Small helper / isolated CRUD | ✓ | — | — | — |
| Feature slice demo | ✓ | ✓ | maybe | ✓ |
| Schema / migration | ✓ | maybe | ✓ | maybe |
| Parser / ontology | ✓ | ✓ | if risky | ✓ |
| Playback / rendering | ✓ | ✓ | if refactor-heavy | ✓ |
| Storage backend | ✓ | maybe | ✓ | if UX impact |
| Export path | ✓ | ✓ | maybe | ✓ |

### Backend Flow Checkpoints (BE-0 through BE-5)

These checkpoints are explicit gates, not assumptions. Each must be passed before a backend-affecting slice is promoted.

- **BE-0 — Contract checkpoint:** Before implementation — schema impact, migration impact, file boundaries, test plan, failure states
- **BE-1 — Schema trust checkpoint:** After schema change — Rust compile, JSON Schema generation, TS generation, round-trip tests, migration impact review
- **BE-2 — Ontology semantic checkpoint:** After ontology/parser alias changes — alias resolution tests, conflict set tests, multilingual fidelity checks, human semantic review
- **BE-3 — Parser checkpoint:** After model/prompt/provider changes — API contract tests, timeout/unavailable-provider tests, eval subset run, Google review on failure patterns, human review for uncertainty trust
- **BE-4 — Storage/migration checkpoint:** After persistence changes — save/load round-trip, atomic save tests, corrupt-entry handling, export/import tests, Codex review for design cleanliness
- **BE-5 — No-silent-fallback checkpoint:** Before promotion — missing animation visible, missing audio visible, low-confidence parse visible, provider unavailability visible, migration failure explicit

### UX Checkpoints (UX-0 through UX-4)

- **UX-0 — Interaction framing:** Before coding any new user-facing surface — is this MVP core or stretch? What is the simplest useful interaction? What uncertainty must be visible?
- **UX-1 — Static state review:** Review mocked states — loading, empty, ambiguous, no animation, no audio, export failure
- **UX-2 — First interactive review:** Human tests the interaction — parser → chip strip, chip click → preview, alternative swap → replay, save → load → continue
- **UX-3 — Visual trust review:** Review screenshot/clip bundle — multi-angle usefulness, active beat visibility, machine accent sparseness, warmth of visuals, honesty of placeholders
- **UX-4 — Correction workflow review:** Human tries the full correction loop — type messy prompt, inspect low-confidence chips, preview alternatives, swap/reorder, replay, save notes. If this feels awkward, the slice is not done.

### Artifact Pack Structure for Bulk Review

For any feature slice or integration-affecting PR, an artifact pack is assembled for Google bulk review:

- Screenshots (before/after where relevant)
- Short clips/GIFs of interactive behavior
- PR summary or set of related PR summaries
- Failing cases and logs/traces
- Known limitations
- Linked requirements
- Explicit review questions

Google reviews bundles, not tiny diffs. This is the cost-optimal strategy: Google handles large-context multimodal batch review, Codex handles targeted code surgery, local agents handle commodity generation.

### Style Doctrine

The codebase follows a consistent style doctrine aligned with the deterministic Rust core, pluggable providers, golden-tested TS engine ports, and CLI composition architecture:

- **Functional-first** — prefer pure functions over stateful service objects
- **Pragmatic** — avoid speculative abstractions; build what is needed now
- **Minimal** — keep orchestration thin; no framework cleverness
- **Contract-driven** — interfaces and schemas define boundaries; implementations are swappable
- **Low-magic** — explicit over implicit; no hidden behavior
- **Composable** — small units that combine via pipes, function calls, and data flow
- **Explicit about side effects** — isolate I/O and mutation at boundaries; keep the core pure

**Specific rules:**
- Prefer data transformations over inheritance
- Keep the TS engine ports thin and math-only — no UI logic, no side effects
- Do not hide provider-specific behavior in business logic
- Keep orchestration thin — the backend is a thin coordinator, not a framework

### Repo Structure Alignment

The canonical repo structure supports the ops workflow:

```text
repo/
  spec/                          # Requirements, ADRs, slice plans, task ledger
    requirements.md
    adrs/
    slices/
    tasks/
      task-ledger.md
      task-packets/
  ops/                           # Ops design, review policy, reviewer prompts
    capoeira_sequencia_ops_design.md
    review-policy.md
    reviewer-prompts/
      google_bulk_review.md
      codex_pr_review.md
      human_checkpoint.md
  apps/                          # Application runtimes
    web/                         # React + TypeScript frontend
    api/                         # TypeScript Hono backend (parser, library, storage)
  crates/                        # Rust workspace
    core/                        # Motion engine, rhythm engine
    schema/                      # Schema types + generation (ts-rs + schemars)
    cli/                         # CLI toolkit binaries
  data/                          # Content files (flat JSON)
    ontology/
    moves/
    toques/
    eval/
    library/
  scripts/                       # Helper scripts (worktree, artifact pack, etc.)
  .github/
    workflows/                   # CI workflows
    pull_request_template.md     # PR template with review lane routing
```

This structure maps to the design's component boundaries: `crates/` holds the Rust core and schema source of truth, `apps/web/` holds the frontend (renderer, audio, editor, playback, TS engine ports), `apps/api/` holds the TypeScript Hono backend (parser, library API, storage, suggestion engine), and `data/` holds all content files consumed by both runtimes.

### .env and Secrets Management

**Rule:** Store local credentials in a local `.env` file loaded at runtime. Never commit `.env`.

**Committed artifacts:**
- `.env.example` — documents all required variables with placeholder values
- Config schemas — define expected variable shapes
- Docs — explain what each variable controls

**Required environment variables:**

| Variable | Purpose |
|----------|---------|
| `OLLAMA_BASE_URL` | Local LLM runtime URL |
| `LOCAL_CODE_MODEL` | Model name for code generation |
| `LOCAL_REVIEW_MODEL` | Model name for local review |
| `OPENAI_API_KEY` | Optional: API-based review automation |
| `GEMINI_API_KEY` | Optional: Gemini API automation (separate from AI Pro subscription) |
| `WHATSAPP_WEBHOOK_URL` | Optional: WhatsApp alerts for human CRs |
| `WHATSAPP_RECIPIENT` | Optional: WhatsApp recipient for CR alerts |
| `DATA_DIR` | Path to content data directory |
| `LIBRARY_DIR` | Path to user's sequence library |
| `ONTOLOGY_DIR` | Path to ontology content files |
| `EVAL_DIR` | Path to eval harness corpus |
| `DEFAULT_TOQUE` | Default toque for new sequences |
| `DEFAULT_RENDERER` | Default renderer (stick / carybe) |
| `APP_ENV` | Runtime environment (development / production) |
| `API_PORT` | Hono API server port (default: 8000) |
| `PARSER_MODEL` | Ollama model for parser (default: llama3.1:8b) |
| `PARSER_TIMEOUT_MS` | Parser LLM call timeout (default: 5000) |

**Secrets policy:**
- `.env` in `.gitignore` from day one
- CI uses GitHub Actions secrets
- Never echo keys in logs or include in artifact packs
- Google AI Pro app access is for manual review; Gemini API key is for programmatic automation — these are separate credentials
- OpenAI API key is only needed for automated API-based review; Codex in ChatGPT Plus can be used manually without repo secrets

### Review Queue and Rate-Limit Architecture

Premium review lanes (Google AI Pro, Codex) are quota-constrained resources. The system treats them as batched, asynchronous services — not synchronous per-PR triggers.

**Queue architecture:**

```mermaid
flowchart LR
    LA[Local Agent<br/>completes task] -->|writes| Q[Review Queue<br/>file/table]
    Q -->|scheduler groups| BP[Bulk Artifact Pack<br/>per slice/day]
    BP -->|one request| G[Google AI Pro<br/>bulk review]
    G -->|flags issues| FU[Follow-up Tasks]
    BP -->|needs_code_review=true| C[Codex<br/>targeted review]
    C -->|flags issues| FU
    FU -->|new task packets| LA
```

**Backoff policy for rate-limit signals (429 / RESOURCE_EXHAUSTED):**
- Attempt 1: immediate
- Attempt 2: wait 30–60 seconds with jitter
- Attempt 3: wait 2–5 minutes with jitter
- Attempt 4: defer to next scheduled review window, mark as `queued-rate-limit`

**Observability:** Every premium review job records: provider, model, batch ID, queue time, attempt count, rate-limit error count, and final outcome (`reviewed` / `queued` / `deferred` / `failed-hard`). If a provider is being rate-limited repeatedly, the system continues local generation and testing work rather than stalling.

**Cost/quota preservation rules:**
- Google is the bulk lane: one large review per slice/day, not ten tiny ones
- Codex is the surgical lane: only escalate high-risk or code-centric items
- Cache repeated requirement excerpts and invariant packets locally
- Attach only the most relevant screenshots/clips, not entire noisy dumps
- Prefer stable Gemini models over preview models for routine automation

### Mac Host Operating Policy (24/7 Local Agent Mode)

The project assumes the Mac may stay plugged in and run local agents for long stretches.

**Host rules:**
- Run the local model server (Ollama) natively on macOS, not through a Docker path that would block GPU acceleration
- Keep the Mac on power when running long local-agent sessions
- Prevent automatic sleeping while on power so local agents, Ollama, queues, and worktrees do not stall mid-task
- Allow the display to sleep if desired, but keep compute awake

**Recommended setup:**
- macOS: System Settings → Battery → Options → enable "Prevent automatic sleeping on power adapter when the display is off"
- For temporary long runs, wrap the agent runner in `caffeinate` so a review/export batch cannot die due to sleep

**Review responsibility separation:**

| Layer | Responsibilities |
|-------|-----------------|
| Local LLMs + deterministic tooling | Generate code, run unit tests, lint/typecheck/golden tests, schema round-trips, deterministic engine checks, fast local integration smoke tests |
| Premium review lanes (Google + Codex) | Review integration-test results, inspect artifact packs, judge whether feature slices satisfy requirements, catch high-level bugs and cross-file regressions that local unit tests miss |
| Human | Approve semantics, UX trust, rendering usefulness, tone, and disagreement resolution |

## Gitops and Multi-Agent Setup (Reproducible from Scratch)

This section contains the exact files, commands, and scripts needed to set up the multi-agent development workflow from a fresh clone. A new contributor should be able to follow these steps and have a working development environment with all review lanes configured.

### Step 0: Prerequisites

```bash
# Required tools
rustup                    # Rust toolchain (stable)
node >= 20                # Node.js for frontend + Hono backend
ollama                    # Local LLM runtime
ffmpeg                    # Media packaging
just                      # Task runner (cargo install just)

# Optional (for CI/deployment, not required for MVP dev)
docker + docker-compose   # Container orchestration (optional for MVP dev — run native)
```

### Step 1: Clone and Bootstrap

```bash
git clone <repo-url> capoeira
cd capoeira

# Install Node dependencies (frontend + Hono backend)
npm install

# Copy environment template
cp .env.example .env
# Edit .env with your local paths and optional API keys

# Pull default Ollama model
ollama pull llama3.1:8b

# Verify everything builds
just check-all
```

### Step 2: .env.example (exact content)

```bash
# === Local generation / local models ===
OLLAMA_BASE_URL=http://localhost:11434
LOCAL_CODE_MODEL=qwen3-coder:30b
LOCAL_REVIEW_MODEL=deepseek-r1:32b

# === Premium review lanes (optional — leave blank if not using) ===
OPENAI_API_KEY=
GEMINI_API_KEY=

# === Review routing config ===
REVIEW_USE_GOOGLE=true
REVIEW_USE_CODEX=true
REVIEW_BULK_MODE=true

# === WhatsApp alerts for human CRs ===
WHATSAPP_WEBHOOK_URL=
WHATSAPP_RECIPIENT=

# === Data paths ===
DATA_DIR=./data
LIBRARY_DIR=./data/library
ONTOLOGY_DIR=./data/ontology
EVAL_DIR=./data/eval
EXPORT_DIR=./exports

# === Runtime / CLI defaults ===
DEFAULT_TOQUE=sao_bento_grande_regional
DEFAULT_RENDERER=stick
APP_ENV=development
LOG_LEVEL=info

# === Parser config ===
PARSER_MODEL=llama3.1:8b
PARSER_TIMEOUT_MS=5000
PARSER_MAX_RETRIES=3

# === Hono API config ===
API_PORT=8000
API_HOST=0.0.0.0
```

### Step 3: .gitignore (exact content for day one)

```
# Secrets
.env
*.env.local

# Build artifacts
target/
node_modules/
dist/
pkg/

# Generated schemas (regenerated from Rust source via ts-rs + schemars)
packages/web/src/types/generated/
apps/api/src/types/generated/

# Export artifacts
exports/

# OS files
.DS_Store
Thumbs.db

# IDE
.idea/
.vscode/settings.json

# Worktrees (created outside repo root)
# (worktrees live at ../wt-* by convention, outside the repo)
```

### Step 4: justfile (task runner commands)

```just
# === Build commands ===
build-rust:
    cargo build --workspace

build-web:
    npm run build --workspace=packages/web

build-api:
    npm run build --workspace=apps/api

build-schemas:
    cargo run --bin schema-gen

build-all: build-rust build-schemas build-api build-web

# === Test commands ===
test-rust:
    cargo test --workspace

test-rust-props:
    PROPTEST_CASES=200 cargo test --workspace -- --test-threads=1

test-api:
    npm run test --workspace=apps/api -- --run

test-web:
    npm run test --workspace=packages/web -- --run

test-golden:
    cargo test --workspace -- golden

test-all: test-rust test-api test-web

# === Lint / format ===
lint-rust:
    cargo clippy --workspace -- -D warnings
    cargo fmt --check

lint-api:
    npm run lint --workspace=apps/api
    npm run typecheck --workspace=apps/api

lint-web:
    npm run lint --workspace=packages/web
    npm run typecheck --workspace=packages/web

lint-all: lint-rust lint-api lint-web

# === Full local verification gate (run before PR) ===
check-all: lint-all test-all build-all
    @echo "All local checks passed."

# === Schema generation ===
schema-gen:
    cargo run --bin schema-gen
    @echo "TypeScript types (ts-rs) and JSON Schema (schemars) generated."

# === Dev servers ===
dev-api:
    npm run dev --workspace=apps/api

dev-web:
    npm run dev --workspace=packages/web

dev-ollama:
    ollama serve

# === Mock data generation ===
mock-data:
    npm run mock-data --workspace=packages/web
    @echo "Mock data generated for frontend development."

# === Docker (optional for MVP dev — run native) ===
up:
    docker-compose up -d

down:
    docker-compose down

# === Worktree helpers ===
wt-create TASK_ID:
    git worktree add ../wt-{{TASK_ID}} -b agent/task/{{TASK_ID}} main
    @echo "Worktree created at ../wt-{{TASK_ID}}"
    @echo "cd ../wt-{{TASK_ID}} to start working"

wt-remove TASK_ID:
    git worktree remove ../wt-{{TASK_ID}}
    git branch -d agent/task/{{TASK_ID}}
    @echo "Worktree and branch removed for {{TASK_ID}}"

wt-list:
    git worktree list

# === Review helpers ===
artifact-pack SLICE_NAME:
    mkdir -p artifacts/{{SLICE_NAME}}
    @echo "Place screenshots, clips, logs in artifacts/{{SLICE_NAME}}/"
    @echo "Then run: just review-google {{SLICE_NAME}}"

# === Parser eval ===
eval-parse:
    npm run eval-parse --workspace=apps/api

# === CLI toolkit ===
cli-validate FILE:
    cargo run --bin cli-validate -- --input {{FILE}}

cli-timeline SEQ_FILE TOQUE_FILE:
    cargo run --bin cli-timeline -- --sequence {{SEQ_FILE}} --toque {{TOQUE_FILE}}

# === Mac host helpers ===
keep-awake:
    caffeinate -dims &
    @echo "Mac will stay awake. Kill caffeinate to allow sleep."
```

### Step 5: docker-compose.yml

```yaml
# Docker is OPTIONAL for MVP development — run services natively for fastest iteration.
# This compose file is for CI/deployment environments.
version: '3.8'

services:
  api:
    build:
      context: ./apps/api
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    volumes:
      - ./data:/app/data
      - ./exports:/app/exports
    env_file:
      - .env
    depends_on:
      - ollama

  web:
    build:
      context: ./packages/web
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    depends_on:
      - api

  ollama:
    image: ollama/ollama:latest
    ports:
      - "11434:11434"
    volumes:
      - ollama_data:/root/.ollama
    # Note: for Mac GPU acceleration, run ollama natively instead of in Docker
    # This container is for CI/Linux environments only
    profiles:
      - ci

volumes:
  ollama_data:
```

### Step 6: GitHub PR Template (.github/pull_request_template.md)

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
- [ ] UI / rendering
- [ ] refactor
- [ ] export / playback

## Tests
- [ ] unit tests pass (`just test-all`)
- [ ] lint / typecheck pass (`just lint-all`)
- [ ] golden outputs updated if needed
- [ ] property tests pass for affected core
- [ ] artifact pack attached (if user-facing)

## Review requested
- [ ] Google bulk review (feature slice / integration)
- [ ] Codex code review (schema / contract / refactor)
- [ ] Human semantic review (ontology / lineage)
- [ ] Human UX review (any user-facing surface)

## UX Checkpoints (if user-facing)
- [ ] UX-0: interaction framing done before coding
- [ ] UX-1: static states reviewed (loading, empty, ambiguous, no animation, error)
- [ ] UX-2: first interactive review passed
- [ ] UX-3: visual trust review (screenshot/clip bundle)
- [ ] UX-4: full correction workflow tested by human

## Artifacts
- screenshots:
- clips/GIFs:
- logs:
- known limitations:

## Style check
- [ ] functional-first (pure functions, data transformations)
- [ ] pragmatic/minimal (no speculative abstractions)
- [ ] side effects isolated at boundaries
- [ ] no hidden fallback (all uncertainty surfaced)
- [ ] Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent only)
```

### Step 7: GitHub Actions CI (.github/workflows/ci.yml)

```yaml
name: CI
on:
  pull_request:
    branches: [main]
  push:
    branches: [main]

jobs:
  rust:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - run: cargo test --workspace
      - run: cargo clippy --workspace -- -D warnings
      - run: cargo fmt --check

  api:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint --workspace=apps/api
      - run: npm run typecheck --workspace=apps/api
      - run: npm run test --workspace=apps/api -- --run

  web:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - run: npm ci
      - run: npm run lint --workspace=packages/web
      - run: npm run typecheck --workspace=packages/web
      - run: npm run test --workspace=packages/web -- --run

  schemas:
    runs-on: ubuntu-latest
    needs: rust
    steps:
      - uses: actions/checkout@v4
      - uses: dtolnay/rust-toolchain@stable
      - run: cargo run --bin schema-gen
      - run: git diff --exit-code packages/web/src/types/generated/
        # Fails if generated types are out of date
```

### Step 8: Reviewer Prompt Templates

These live in `ops/reviewer-prompts/` and are used when sending artifact packs to premium review lanes.

**ops/reviewer-prompts/google_bulk_review.md:**
```markdown
You are reviewing a batched feature slice for the Capoeira Sequencia monorepo.

Review goals:
1. Catch high-level feature bugs
2. Catch integration mismatches
3. Catch missing uncertainty/fallback states (no silent fallback policy)
4. Catch requirements drift
5. Catch obvious UX/rendering issues from screenshots/clips
6. Verify the Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent)

Inputs: requirements excerpt, PR summaries, screenshots, short clips, failing logs, known limitations

Output: critical issues, likely issues, missing states, requirements mismatches, follow-up tasks, things that look correct
```

**ops/reviewer-prompts/codex_pr_review.md:**
```markdown
Review this PR as a code/refactor critic for the Capoeira Sequencia monorepo.

Focus on:
1. unnecessary complexity
2. hidden mutable state
3. broken contracts (especially schema, parser, storage boundaries)
4. violations of functional-first / pragmatic / minimal style
5. refactors that would reduce coupling
6. missed tests (especially property tests for math, golden tests for CLIs)

Do not redesign the product. Stay within the task packet and requirements.

Output: must fix, should fix, simplification opportunities, tests missing, acceptance verdict
```

**ops/reviewer-prompts/human_checkpoint.md:**
```markdown
Run this checklist:
- Can I understand the main action in 5 seconds?
- Can I tell when the system is uncertain?
- Can I correct the system quickly?
- Does the UI feel trustworthy?
- Does the tone feel like a coach, not enterprise software?
- Does the rendering help study and correction?
- Did the system hide any uncertainty or missing content?
- Does the aesthetic feel minimal/machinic/Bahia-regional? (terreiro clay, berimbau wood, smoke charcoal, aged paper, phosphor accent only)
- Is there any decorative element that doesn't serve a functional purpose?
```

### Worktree Workflow (Step-by-Step for Any Task)

```bash
# 1. Create worktree for the task
just wt-create SCHEMA-001

# 2. Move to worktree
cd ../wt-SCHEMA-001

# 3. Implement the task (respecting task packet file boundaries)
# ... write code, tests ...

# 4. Run local verification gate
just check-all

# 5. Commit and push
git add -A
git commit -m "SCHEMA-001: implement versioned Pose schema with round-trip tests"
git push -u origin agent/task/SCHEMA-001

# 6. Open PR in GitHub (use the PR template)
gh pr create --title "SCHEMA-001: Versioned Pose schema" --body-file .github/pull_request_template.md

# 7. After review and merge, clean up
cd ../capoeira
just wt-remove SCHEMA-001
```
