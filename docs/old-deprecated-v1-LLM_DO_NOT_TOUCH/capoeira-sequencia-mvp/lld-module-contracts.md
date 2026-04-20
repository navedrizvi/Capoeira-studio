# Low-Level Design — Module Contracts for Implementation Agents

> **Audience:** Implementation agents working from task packets.
> **Purpose:** Iron-clad file-by-file contracts so every module connects correctly.
> **Authority:** This document is subordinate to design.md and requirements.md. If conflict, those win.
> **Reference:** #[[file:.kiro/specs/capoeira-sequencia-mvp/design.md]]

> **No information loss rule:** This LLD narrows first-ship contracts without deleting roadmap contracts. Sections marked post-MVP must remain visible for future task packets, but first-ship agents must not implement them unless their task explicitly says so.

---

## How to Read This Document

Each section below specifies ONE module. For each module you get:

1. **File path** — exact path relative to repo root
2. **Exports** — exact named exports with full type signatures
3. **Imports** — exact imports this module consumes (file path + symbol name)
4. **Behavior contract** — what the function MUST do, step by step
5. **Error contract** — exact error types/variants this module can produce
6. **DO NOT** — explicit prohibitions to prevent over-engineering
7. **Verification** — exact command to confirm the module works

---

## LLD-1: Schema Types (Rust)

### LLD-1.1: `crates/schema-types/src/lib.rs`

**File path:** `crates/schema-types/src/lib.rs`

**Purpose:** Single source of truth for ALL data contracts. Every struct here generates TypeScript types (via `ts-rs`) and JSON Schema (via `schemars`).

**Exports:** Every public type listed in design.md §3. The exact list:

```rust
// Re-export everything from submodules
pub mod skeleton;   // Joint, JointId, Vec3, Pose, Keyframe, InteractionWindow, Move
pub mod ontology;   // DisplayName, MoveCategory, Lineage, ReviewStatus, InteractionRole,
                    // SourceRef, RightsMetadata, ConflictEntry, ConflictSet, OntologyEntry
pub mod rhythm;     // BeatEvent, InstrumentPattern, TempoSpec, Meter, TempoChangePoint,
                    // HumanizationParams, Toque
pub mod sequence;   // SequenceMode, AlternativeMove, MoveRef, SyncBlock, Sequence
pub mod library;    // EditAction, EditHistoryEntry, NoteType, TimestampedNote,
                    // SessionNote, LibraryEntry
pub mod suggestion; // SuggestionPayload
pub mod errors;     // SchemaError, ValidationError
pub mod migrations; // MigrationRegistry, MigrationFn
```

**Submodule file layout:**
- `crates/schema-types/src/skeleton.rs`
- `crates/schema-types/src/ontology.rs`
- `crates/schema-types/src/rhythm.rs`
- `crates/schema-types/src/sequence.rs`
- `crates/schema-types/src/library.rs`
- `crates/schema-types/src/suggestion.rs`
- `crates/schema-types/src/errors.rs`
- `crates/schema-types/src/migrations.rs`

**Required derives on EVERY public struct/enum:**
```rust
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
```

**Required Cargo.toml dependencies:**
```toml
[dependencies]
serde = { version = "1", features = ["derive"] }
serde_json = "1"
schemars = "0.8"
ts-rs = { version = "9", features = ["serde-compat"] }

[dev-dependencies]
proptest = "1"
```

**DO NOT:**
- Add any I/O, file reading, or network code to this crate
- Add any runtime logic beyond type definitions and migrations
- Use `unwrap()` or `expect()` in library code (only in tests)
- Add types not listed in design.md §3 without explicit approval
- Use `HashMap` for `Toque.instruments` — use `BTreeMap` instead for deterministic serialization order

**Verification:**
```bash
cargo build -p schema-types
cargo test -p schema-types
```


### LLD-1.2: `crates/schema-types/src/skeleton.rs` — Exact Type Definitions

```rust
use serde::{Serialize, Deserialize};
use schemars::JsonSchema;
use ts_rs::TS;
use crate::errors::SchemaError;

/// 3D vector. Hip-centered, body-normalized coordinate system.
/// X = right, Y = up, Z = forward (toward opponent in jogo).
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Vec3 {
    pub x: f64,
    pub y: f64,
    pub z: f64,
}

/// The 17 joints of the standard skeleton.
/// This enum is EXHAUSTIVE for MVP. Do not add joints.
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, Copy, PartialEq, Eq, Hash, Debug)]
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

/// One joint at a position in 3D space.
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Joint {
    pub id: JointId,
    pub position: Vec3,
}

/// A complete skeleton snapshot: exactly 17 joints.
/// The `joints` array MUST have exactly 17 elements, one per JointId variant,
/// in the same order as the JointId enum variants.
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Pose {
    pub schema_version: u32,
    pub joints: [Joint; 17],
}

impl Pose {
    /// Construct a Pose from exactly 17 joints.
    /// Validators must additionally ensure one joint per JointId, in enum order.
    pub fn new(schema_version: u32, joints: [Joint; 17]) -> Result<Self, SchemaError> {
        // validate_joint_order(&joints)?;
        Ok(Self { schema_version, joints })
    }
}

/// A pose at a specific beat offset within a move.
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Keyframe {
    pub beat_offset: f64, // 0.0 = move start, must be < parent Move.duration_beats
    pub pose: Pose,
}

/// A time window where another player can interact (attack/defend).
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct InteractionWindow {
    pub start_beat: f64,
    pub end_beat: f64,
    pub threat_joint: JointId,
    pub threat_direction: Vec3,
    pub typical_responses: Vec<String>, // canonical move IDs
}

/// A named capoeira technique with keyframe animation data.
#[derive(Serialize, Deserialize, JsonSchema, TS, Clone, PartialEq, Debug)]
pub struct Move {
    pub schema_version: u32,
    pub id: String,                          // e.g. "ginga"
    pub canonical_name: String,              // e.g. "Ginga"
    pub duration_beats: f64,                 // e.g. 4.0
    pub keyframes: Vec<Keyframe>,            // MUST have >= 2 keyframes
    pub entry_pose: Pose,                    // pose at beat 0.0
    pub exit_pose: Pose,                     // pose at beat duration_beats
    pub interaction_windows: Vec<InteractionWindow>,
    pub is_interactive: bool,
}
```

**Pose enforcement contract:**
- Do not expose unchecked `Vec<Joint>` as a valid Pose representation.
- If JSON Schema generation for fixed arrays needs helper annotations, keep the Rust type fixed and adapt schema generation; do not weaken the domain type.
- `validate_joint_order` must reject duplicated, missing, or out-of-order `JointId`s with a descriptive validation error.

**Canonical bone connections (16 segments):**
These define which joints are connected. Used by motion-core for bone-length enforcement and by renderers for drawing lines.

```rust
/// Returns the 16 bone segments as (parent_joint, child_joint) pairs.
/// This is the ONLY place bone topology is defined. All consumers import this.
pub fn bone_connections() -> [(JointId, JointId); 16] {
    [
        (JointId::Head, JointId::Neck),
        (JointId::Neck, JointId::LeftShoulder),
        (JointId::Neck, JointId::RightShoulder),
        (JointId::LeftShoulder, JointId::LeftElbow),
        (JointId::RightShoulder, JointId::RightElbow),
        (JointId::LeftElbow, JointId::LeftWrist),
        (JointId::RightElbow, JointId::RightWrist),
        (JointId::Neck, JointId::Hip),
        (JointId::Hip, JointId::LeftHip),
        (JointId::Hip, JointId::RightHip),
        (JointId::LeftHip, JointId::LeftKnee),
        (JointId::RightHip, JointId::RightKnee),
        (JointId::LeftKnee, JointId::LeftAnkle),
        (JointId::RightKnee, JointId::RightAnkle),
        (JointId::LeftAnkle, JointId::LeftFoot),
        (JointId::RightAnkle, JointId::RightFoot),
    ]
}

/// Canonical bone lengths in body-normalized units (hip height = 1.0).
/// Used by motion-core bone-length enforcement pass.
pub fn canonical_bone_lengths() -> [(JointId, JointId, f64); 16] {
    [
        (JointId::Head, JointId::Neck, 0.12),
        (JointId::Neck, JointId::LeftShoulder, 0.18),
        (JointId::Neck, JointId::RightShoulder, 0.18),
        (JointId::LeftShoulder, JointId::LeftElbow, 0.28),
        (JointId::RightShoulder, JointId::RightElbow, 0.28),
        (JointId::LeftElbow, JointId::LeftWrist, 0.25),
        (JointId::RightElbow, JointId::RightWrist, 0.25),
        (JointId::Neck, JointId::Hip, 0.50),
        (JointId::Hip, JointId::LeftHip, 0.10),
        (JointId::Hip, JointId::RightHip, 0.10),
        (JointId::LeftHip, JointId::LeftKnee, 0.42),
        (JointId::RightHip, JointId::RightKnee, 0.42),
        (JointId::LeftKnee, JointId::LeftAnkle, 0.40),
        (JointId::RightKnee, JointId::RightAnkle, 0.40),
        (JointId::LeftAnkle, JointId::LeftFoot, 0.08),
        (JointId::RightAnkle, JointId::RightFoot, 0.08),
    ]
}
```

**CRITICAL INVARIANT:** `Pose.joints` MUST always contain exactly 17 elements. Every function that creates a Pose must validate this. The `bone_connections()` and `canonical_bone_lengths()` functions are the SINGLE SOURCE OF TRUTH for skeleton topology — do not hardcode bone connections anywhere else.


### LLD-1.3: `crates/schema-types/src/errors.rs` — Typed Error Contracts

```rust
use serde::{Serialize, Deserialize};
use std::fmt;

/// All schema-level errors. Every crate in the workspace uses this for validation failures.
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum SchemaError {
    /// A required field is missing
    MissingField { type_name: String, field_name: String },
    /// A field has an invalid value
    InvalidValue { type_name: String, field_name: String, reason: String },
    /// Pose does not have exactly 17 joints
    InvalidJointCount { expected: usize, actual: usize },
    /// Move has fewer than 2 keyframes
    InsufficientKeyframes { move_id: String, count: usize },
    /// Keyframe beat_offset is outside [0, duration_beats]
    KeyframeOutOfRange { move_id: String, beat_offset: f64, duration_beats: f64 },
    /// Schema version is newer than what this binary supports
    UnknownSchemaVersion { type_name: String, version: u32, max_supported: u32 },
    /// Schema version is older and no migration path exists
    NoMigrationPath { type_name: String, from_version: u32, to_version: u32 },
    /// JSON deserialization failed
    DeserializationFailed { detail: String },
    /// Generic validation failure
    ValidationFailed { errors: Vec<String> },
}

impl fmt::Display for SchemaError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::MissingField { type_name, field_name } =>
                write!(f, "{}: missing required field '{}'", type_name, field_name),
            Self::InvalidValue { type_name, field_name, reason } =>
                write!(f, "{}.{}: {}", type_name, field_name, reason),
            Self::InvalidJointCount { expected, actual } =>
                write!(f, "Pose: expected {} joints, got {}", expected, actual),
            Self::InsufficientKeyframes { move_id, count } =>
                write!(f, "Move '{}': needs >= 2 keyframes, has {}", move_id, count),
            Self::KeyframeOutOfRange { move_id, beat_offset, duration_beats } =>
                write!(f, "Move '{}': keyframe at beat {} exceeds duration {}", move_id, beat_offset, duration_beats),
            Self::UnknownSchemaVersion { type_name, version, max_supported } =>
                write!(f, "{}: schema version {} > max supported {}", type_name, version, max_supported),
            Self::NoMigrationPath { type_name, from_version, to_version } =>
                write!(f, "{}: no migration from v{} to v{}", type_name, from_version, to_version),
            Self::DeserializationFailed { detail } =>
                write!(f, "Deserialization failed: {}", detail),
            Self::ValidationFailed { errors } =>
                write!(f, "Validation failed: {}", errors.join("; ")),
        }
    }
}

impl std::error::Error for SchemaError {}
```

**Rule:** Every crate that validates schema data MUST return `Result<T, SchemaError>`. Do NOT invent new error types in downstream crates for schema validation — use these variants.

---

## LLD-2: Motion Engine (Rust Reference)

### LLD-2.1: `crates/motion-core/src/lib.rs`

**File path:** `crates/motion-core/src/lib.rs`

**Imports from schema-types:**
```rust
use schema_types::skeleton::{Pose, Move, Keyframe, Joint, JointId, Vec3,
                              bone_connections, canonical_bone_lengths};
use schema_types::sequence::SyncBlock;
use schema_types::errors::SchemaError;
```

**Exports:**
```rust
pub mod engine;      // DefaultMotionEngine
pub mod interpolate; // cubic_hermite_interpolate, linear_interpolate
pub mod bones;       // enforce_bone_lengths
pub mod project;     // project_pose, CameraAngle, ProjectedPose
pub mod errors;      // MotionError
```

### LLD-2.2: `crates/motion-core/src/errors.rs`

```rust
use schema_types::errors::SchemaError;

#[derive(Debug, Clone)]
pub enum MotionError {
    Schema(SchemaError),
    MoveNotFound { move_id: String },
    EmptyKeyframes { move_id: String },
    BeatOutOfRange { move_id: String, beat: f64, max_beat: f64 },
    InvalidKeyframeSpacing { move_id: String, index: usize, before: f64, after: f64 },
    InvalidCameraAngle { angle: String },
}

impl From<SchemaError> for MotionError {
    fn from(e: SchemaError) -> Self { MotionError::Schema(e) }
}
```

### LLD-2.3: `crates/motion-core/src/interpolate.rs`

**Exports:**
```rust
/// Cubic Hermite spline interpolation between two keyframes.
/// t is normalized [0.0, 1.0] between kf_before and kf_after.
/// Returns interpolated Vec3 for a single joint.
pub fn cubic_hermite_interpolate(
    p0: &Vec3,  // position at kf_before
    m0: &Vec3,  // tangent at kf_before (estimated from surrounding keyframes)
    p1: &Vec3,  // position at kf_after
    m1: &Vec3,  // tangent at kf_after
    t: f64,     // normalized parameter [0.0, 1.0]
) -> Vec3

/// Linear interpolation fallback (used for boundary blending).
pub fn linear_interpolate(a: &Vec3, b: &Vec3, t: f64) -> Vec3
```

**Behavior contract for `cubic_hermite_interpolate`:**
1. Compute Hermite basis: `h00 = 2t³ - 3t² + 1`, `h10 = t³ - 2t² + t`, `h01 = -2t³ + 3t²`, `h11 = t³ - t²`
2. Result = `h00*p0 + h10*m0 + h01*p1 + h11*m1`
3. When `t == 0.0`, result MUST equal `p0` exactly
4. When `t == 1.0`, result MUST equal `p1` exactly

**Tangent estimation:** For keyframe at index `i` in a sequence of keyframes:
- If `i == 0` (first): tangent = `(kf[1].position - kf[0].position) / (kf[1].beat_offset - kf[0].beat_offset)`
- If `i == last`: tangent = `(kf[last].position - kf[last-1].position) / (kf[last].beat_offset - kf[last-1].beat_offset)`
- Otherwise: tangent = `(kf[i+1].position - kf[i-1].position) / (kf[i+1].beat_offset - kf[i-1].beat_offset)`

**Epsilon guard:** Before any tangent division, compute `denom = ...beat_offset difference...`. If `abs(denom) < 1e-9`, do not divide. Return `MotionError::InvalidKeyframeSpacing { index, before, after }` or use a documented linear fallback selected by the caller. First-ship engine code should prefer validation error during move load so invalid dense/duplicate keyframes fail early.

**DO NOT:**
- Use any randomness
- Allocate on the heap unnecessarily (prefer stack arrays for 17-joint operations)
- Use `f32` — all math is `f64`

### LLD-2.4: `crates/motion-core/src/bones.rs`

**Exports:**
```rust
/// Post-interpolation bone-length enforcement.
/// Rescales each bone to its canonical length while preserving joint angles.
/// Operates in-place on the pose.
///
/// Algorithm:
/// 1. Start from Hip (root joint)
/// 2. BFS outward through bone_connections()
/// 3. For each bone (parent, child):
///    a. Compute current direction = normalize(child.position - parent.position)
///    b. Compute canonical length from canonical_bone_lengths()
///    c. Set child.position = parent.position + direction * canonical_length
///
/// Returns the corrected Pose.
pub fn enforce_bone_lengths(pose: &Pose) -> Result<Pose, MotionError>
```

**Invariant:** After `enforce_bone_lengths`, for every bone segment `(a, b)` in `bone_connections()`, the Euclidean distance between joint `a` and joint `b` MUST equal the canonical bone length within `0.001` tolerance.

### LLD-2.5: `crates/motion-core/src/engine.rs`

**Exports:**
```rust
pub trait MotionEngine {
    /// Compute the pose at a specific beat offset within a single move.
    fn pose_at(&self, m: &Move, beat_offset: f64) -> Result<Pose, MotionError>;

    /// Compute poses for a sequence of moves over a beat range.
    /// sample_rate = poses per beat (e.g., 30.0 for 30 samples/beat).
    fn sequence_poses(
        &self, moves: &[Move],
        beat_range: (f64, f64), sample_rate: f64,
    ) -> Result<Vec<(f64, Pose)>, MotionError>;

    /// Compute poses for two players in a jogo sequence.
    fn jogo_poses(
        &self,
        p1_moves: &[Move], p2_moves: &[Move],
        sync_blocks: &[SyncBlock],
        beat_range: (f64, f64), sample_rate: f64,
    ) -> Result<Vec<(f64, Pose, Pose)>, MotionError>;

    /// Project a 3D pose to 2D for a specific camera angle.
    fn project(&self, pose: &Pose, camera: CameraAngle) -> Result<ProjectedPose, MotionError>;
}

pub struct DefaultMotionEngine;

impl DefaultMotionEngine {
    pub fn new() -> Self { DefaultMotionEngine }
}
```

**`pose_at` behavior contract (step by step):**
1. Validate: `beat_offset >= 0.0 && beat_offset <= m.duration_beats`. If not, return `MotionError::BeatOutOfRange`.
2. Validate: `m.keyframes.len() >= 2`. If not, return `MotionError::EmptyKeyframes`.
3. Find the two bracketing keyframes: `kf_before` (largest `beat_offset <= target`) and `kf_after` (smallest `beat_offset >= target`).
4. If `beat_offset` exactly matches a keyframe's `beat_offset`, return that keyframe's pose directly (after bone-length enforcement).
5. Compute normalized `t = (beat_offset - kf_before.beat_offset) / (kf_after.beat_offset - kf_before.beat_offset)`.
6. For each of the 17 joints: interpolate position using `cubic_hermite_interpolate` with estimated tangents.
7. Assemble the 17 interpolated joints into a `Pose`.
8. Apply `enforce_bone_lengths` to the result.
9. Return the corrected Pose.

**`sequence_poses` behavior contract:**
1. Compute cumulative beat offsets for each move: move 0 starts at beat 0.0, move 1 starts at move 0's `duration_beats`, etc.
2. For each sample point in `beat_range` at `sample_rate` intervals:
   a. Determine which move the beat falls in.
   b. Compute local beat offset within that move.
   c. Call `pose_at` for that move.
3. At move boundaries (last 0.25 beats of move N, first 0.25 beats of move N+1): blend exit pose of N with entry pose of N+1 using `linear_interpolate`, then `enforce_bone_lengths`.
4. Return `Vec<(global_beat, Pose)>`.

**DETERMINISM INVARIANT:** `DefaultMotionEngine` has NO mutable state, NO randomness, NO system clock reads. Given identical inputs in the same Rust runtime, output is identical. Cross-runtime CLI/WASM comparisons use the golden-vector tolerance.


### LLD-2.6: `crates/motion-core/src/project.rs`

**Exports:**
```rust
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum CameraAngle {
    BackFollow,      // First-ship: GTA/RPG-style camera behind player
    Mirror,           // Front-facing, horizontally flipped
    OverTheShoulder,  // Alternate third-person behind-and-above angle, post-MVP
    SideProfile,      // 2D side view, post-MVP
    Overhead,         // Bird's-eye floor view
}

#[derive(Debug, Clone, PartialEq)]
pub struct ProjectedPose {
    /// 17 (x, y) pairs in normalized [0.0, 1.0] canvas coordinates.
    /// Index matches JointId enum variant order.
    pub joints: [(f64, f64); 17],
    /// Bone connections as index pairs into the joints array.
    /// Derived from bone_connections() — always 16 pairs.
    pub connections: Vec<(usize, usize)>,
}

/// Project a 3D Pose to 2D for a given camera angle.
/// Output coordinates are normalized to [0.0, 1.0] range.
/// The renderer scales these to actual canvas pixel dimensions.
pub fn project_pose(pose: &Pose, camera: CameraAngle) -> Result<ProjectedPose, MotionError>
```

**Projection math per camera angle:**

| Angle | X mapping | Y mapping | Notes |
|-------|-----------|-----------|-------|
| `BackFollow` | `joint.x` with deterministic depth cue from `joint.z` | `1.0 - joint.y` plus optional deterministic depth lift for far footwork | First-ship camera. Behind the player's back, slightly elevated, aligned to facing/movement direction. Must make guard, weight transfer, ground contact, forward steps, rasteiras, fintas/feints, and vingativa-style entries readable enough for human review. |
| `Mirror` | `1.0 - joint.x` (flip horizontal) | `1.0 - joint.y` | Front-facing mirror view |
| `OverTheShoulder` | `joint.x + 0.3 * joint.z` | `1.0 - joint.y + 0.15 * joint.z` | Pseudo-perspective from behind |
| `SideProfile` | `joint.z` (depth becomes horizontal) | `1.0 - joint.y` (flip Y for canvas) | Side-view projection, post-MVP |
| `Overhead` | `joint.x` | `joint.z` | Bird's-eye, Y axis ignored |

After raw projection, normalize all coordinates to [0.0, 1.0] by finding min/max across all 17 joints and scaling. Add 10% padding on each side.

**First-ship projection gate:** `BackFollow` is the only projection required to be production-usable before the first ship. Other camera angles may exist as enum variants and may return typed `not_implemented_for_first_ship` errors until their roadmap slices activate.

**DO NOT:**
- Use a full 3D projection matrix — these are simplified pedagogical projections, not photorealistic camera models
- Return pixel coordinates — always return normalized [0.0, 1.0]; the renderer handles pixel scaling

---

## LLD-3: Rhythm Engine (Rust Reference)

### LLD-3.1: `crates/rhythm-core/src/lib.rs`

**File path:** `crates/rhythm-core/src/lib.rs`

**Imports:**
```rust
use schema_types::rhythm::{Toque, BeatEvent, InstrumentPattern, Meter, TempoSpec};
use schema_types::errors::SchemaError;
```

**Exports:**
```rust
pub mod engine;    // DefaultRhythmEngine
pub mod clock;     // BeatClock
pub mod errors;    // RhythmError
pub mod validate;  // validate_toque
```

### LLD-3.1b: `crates/rhythm-core/src/errors.rs`

```rust
use schema_types::errors::SchemaError;

#[derive(Debug, Clone)]
pub enum RhythmError {
    Schema(SchemaError),
    /// Toque JSON failed validation
    InvalidToque { toque_id: String, reason: String },
    /// A beat event references an unknown instrument
    UnknownInstrument { instrument: String },
    /// A beat event has an invalid note or stroke_type for its instrument
    InvalidBeatEvent { instrument: String, note: String, stroke_type: Option<String> },
    /// Tempo is outside the toque's allowed range
    TempoOutOfRange { toque_id: String, tempo_bpm: u32, min_bpm: u32, max_bpm: u32 },
}

impl From<SchemaError> for RhythmError {
    fn from(e: SchemaError) -> Self { RhythmError::Schema(e) }
}
```

**Rule:** Use `RhythmError` for all rhythm-core validation and runtime errors. Do NOT invent new error types — use these variants.

### LLD-3.2: `crates/rhythm-core/src/clock.rs`

```rust
/// The single authoritative timing reference for the entire system.
/// ONE BeatClock per playback session. Animation, audio, export, editor
/// preview ALL derive time from this one instance.
#[derive(Debug, Clone)]
pub struct BeatClock {
    pub tempo_bpm: u32,
    pub ms_per_beat: f64,
}

impl BeatClock {
    pub fn new(tempo_bpm: u32) -> Self {
        BeatClock {
            tempo_bpm,
            ms_per_beat: 60_000.0 / tempo_bpm as f64,
        }
    }

    /// Convert beat position to wall-clock milliseconds.
    /// Formula: ms = (beat / tempo_bpm) * 60_000
    pub fn beat_to_ms(&self, beat: f64) -> f64 {
        beat * self.ms_per_beat
    }

    /// Convert wall-clock milliseconds to beat position.
    /// Round-trip invariant: ms_to_beat(beat_to_ms(b)) == b within 1e-9.
    pub fn ms_to_beat(&self, ms: f64) -> f64 {
        ms / self.ms_per_beat
    }

    /// Convert a phase fraction within a move to absolute wall-clock ms.
    /// phase_fraction_to_ms(start_beat, duration_beats, fraction) ==
    ///   beat_to_ms(start_beat + fraction * duration_beats)
    pub fn phase_fraction_to_ms(&self, start_beat: f64, duration_beats: f64, fraction: f64) -> f64 {
        self.beat_to_ms(start_beat + fraction * duration_beats)
    }
}
```

**CRITICAL:** This is the ONLY timing math in the system. The browser `BeatClock` in `packages/web/src/engine/BeatClock.ts` MUST implement this simple conversion identically, while beat-event generation remains in Rust/WASM. Golden-vector tests enforce event output equivalence.

### LLD-3.3: `crates/rhythm-core/src/engine.rs`

```rust
pub struct TimedBeatEvent {
    pub beat: f64,
    pub wall_clock_ms: f64,
    pub instrument: String,     // "berimbau", "atabaque", "pandeiro"
    pub note: String,           // "dobrao", "solta", "presa", "open", "slap", etc.
    pub stroke_type: Option<String>,
    pub accent: bool,
    pub velocity: f64,          // 0.0 to 1.0
    pub is_downbeat: bool,
    pub is_bar_boundary: bool,
}

pub trait RhythmEngine {
    /// Validate and load a toque from JSON data.
    fn load_toque(&self, toque: &Toque) -> Result<ValidatedToque, RhythmError>;

    /// Generate beat events for a toque at a given tempo over a beat range.
    fn beat_events(
        &self, toque: &ValidatedToque, tempo_bpm: u32,
        beat_range: (f64, f64),
    ) -> Vec<TimedBeatEvent>;

    /// Create a BeatClock for a given toque and tempo.
    fn create_beat_clock(&self, toque: &ValidatedToque, tempo_bpm: u32) -> BeatClock;
}

/// A toque that has passed validation.
pub struct ValidatedToque {
    pub toque: Toque,
    // Precomputed: total beats per bar, instrument list, etc.
    pub beats_per_bar: u32,
    pub instruments: Vec<String>,
}
```

**`beat_events` behavior contract:**
1. For each instrument in the toque's `instruments` map:
2. For each beat in `beat_range` at the instrument pattern's resolution:
   a. Check if the beat falls on a pattern event (modulo `bar_length`).
   b. If yes, create a `TimedBeatEvent` with `wall_clock_ms = BeatClock::beat_to_ms(beat)`.
   c. Set `is_downbeat = (beat % beats_per_bar == 0.0)`.
   d. Set `is_bar_boundary = (beat % beats_per_bar == 0.0)`.
3. Sort all events by `beat` ascending, then by instrument name for deterministic order.
4. Return the sorted event list.

**DETERMINISM INVARIANT:** Same toque + tempo + beat_range = identical output. No randomness, no system state.

**Note/stroke validation contract:**
- `BeatEvent.note` remains a string for schema flexibility, but `load_toque` MUST validate note/stroke values before producing `ValidatedToque`.
- First-ship allowed minimum:
  - `atabaque`: `open`, `slap`, `bass`, `muted`
  - `berimbau`: `dobrao`, `solta`, `presa`, `caxixi`
  - `pandeiro`: `open`, `slap`, `thumb_roll`
- Unknown instruments or unknown notes/strokes return `RhythmError::InvalidBeatEvent { instrument, note, stroke_type }`.
- Do not silently skip typoed beat events.

---

## LLD-4: Rust CLI Commands

### LLD-4.1: CLI JSON Contract (applies to ALL Rust CLIs)

Every Rust CLI follows this exact contract:

**Input:** JSON from file path (`--input FILE`) or stdin (pipe).
**Output:** JSON to stdout.
**Exit codes:**
- `0` = success, valid JSON on stdout
- `1` = validation/input error, error JSON on stderr
- `2` = runtime error, error JSON on stderr

**Error output format (stderr):**
```json
{
  "error": "error_code_snake_case",
  "message": "Human-readable description",
  "context": { "field": "value" }
}
```

**`--pretty` flag:** When present, output JSON is pretty-printed with 2-space indent. Default is compact.

### LLD-4.2: `crates/cli-validate/src/main.rs`

**Input:** Any content JSON file (Move, Pose, Toque, OntologyEntry, Sequence, LibraryEntry).
**Behavior:**
1. Read JSON from `--input FILE` or stdin.
2. Attempt to deserialize as each known type (try Move first, then Pose, Toque, etc.).
3. If deserialization succeeds, run schema validation (check invariants like 17 joints, >= 2 keyframes, etc.).
4. Output: `{ "valid": true, "type": "Move", "schema_version": 1 }` or `{ "valid": false, "errors": [...] }`.

### LLD-4.3: `crates/cli-pose-at-beat/src/main.rs`

**Input:** `--move FILE --beat FLOAT`
**Behavior:**
1. Load Move JSON from file.
2. Validate against schema.
3. Call `DefaultMotionEngine::pose_at(move, beat)`.
4. Output: the Pose as JSON.

**This is the CLI that generates golden vectors for the browser WASM adapter.**

### LLD-4.4: `crates/cli-timeline/src/main.rs`

**Input:** `--toque FILE --tempo INT --beats START..END` (e.g., `--beats 0..4`)
**Behavior:**
1. Load Toque JSON from file.
2. Validate against schema.
3. Call `DefaultRhythmEngine::beat_events(toque, tempo, (start, end))`.
4. Output: array of `TimedBeatEvent` as JSON.

### LLD-4.5: `crates/cli-project/src/main.rs`

**Input:** `--pose FILE --camera ANGLE` (ANGLE = `back-follow|backFollow|mirror|ots|side|overhead`)
**Behavior:**
1. Load Pose JSON from file.
2. Call `project_pose(pose, camera_angle)`.
3. Output: `ProjectedPose` as JSON.


---

## LLD-5: Golden Vector Test Format

This is the exact format for golden-vector test fixtures that enforce TS ≡ Rust equivalence.

### LLD-5.1: Directory structure

```text
tests/golden/
├── motion/
│   ├── ginga_beat_0.0.input.json     # Move JSON
│   ├── ginga_beat_0.0.expected.json   # Pose JSON (Rust CLI output)
│   ├── ginga_beat_0.5.input.json
│   ├── ginga_beat_0.5.expected.json
│   ├── ginga_beat_1.0.input.json
│   ├── ginga_beat_1.0.expected.json
│   └── ...
├── rhythm/
│   ├── sao_bento_grande_80bpm_0_4.input.json   # { toque_path, tempo, beat_range }
│   ├── sao_bento_grande_80bpm_0_4.expected.json # TimedBeatEvent[] from Rust CLI
│   └── ...
├── project/
│   ├── ginga_beat_0.5_back_follow.input.json    # { pose_path, camera }
│   ├── ginga_beat_0.5_back_follow.expected.json # ProjectedPose from Rust CLI
│   └── ...
└── cli/
    ├── validate/
    ├── timeline/
    └── project/
```

### LLD-5.2: Input fixture format (motion)

```json
{
  "_fixture": "golden_motion_input",
  "move_file": "content/moves/ginga.json",
  "beat_offset": 0.5
}
```

### LLD-5.3: Expected output format (motion)

The expected file is the EXACT JSON output of `cli-pose-at-beat --move <move_file> --beat <beat_offset>`. It is a `Pose` JSON object.

### LLD-5.4: Tolerance rules

| Comparison | Tolerance |
|------------|-----------|
| Joint position (x, y, z) | 1e-6 absolute OR 1e-9 relative, whichever is larger |
| Beat timing (ms) | 1e-9 absolute |
| Projected 2D coordinates | 1e-6 absolute |

**Comparison algorithm:**
```
fn approx_eq(a: f64, b: f64) -> bool {
    let abs_diff = (a - b).abs();
    let rel_diff = if a.abs() > 1e-10 { abs_diff / a.abs() } else { abs_diff };
    abs_diff <= 1e-6 || rel_diff <= 1e-9
}
```

### LLD-5.5: Golden vector generation workflow

1. **Rust is authority.** When Rust engine code changes, regenerate golden vectors:
   ```bash
   cargo run --bin cli-pose-at-beat -- --move content/moves/ginga.json --beat 0.5 > tests/golden/motion/ginga_beat_0.5.expected.json
   ```
2. **WASM adapter must match.** The web test loads the same input, runs the WASM adapter, compares against the expected file within tolerance.
3. **Never update golden vectors from TS output.** If TS diverges, fix the TS code, not the golden vectors.

---

## LLD-6: Browser WASM Engine Adapters

### LLD-6.1: `packages/web/src/engine/motionWasm.ts`

**File path:** `packages/web/src/engine/motionWasm.ts`

**Imports:**
```typescript
import type { Pose, Move, Joint, Vec3, SyncBlock } from '../types/generated';
// NOTE: types come from schema-gen output, NOT hand-written
```

**Exports:**
```typescript
export interface MotionEngine {
  poseAt(move: Move, beatOffset: number): Pose;
  sequencePoses(moves: Move[], beatRange: [number, number], sampleRate: number): Array<[number, Pose]>;
  jogoPoses(
    p1Moves: Move[], p2Moves: Move[], syncBlocks: SyncBlock[],
    beatRange: [number, number], sampleRate: number,
  ): Array<[number, Pose, Pose]>;
  project(pose: Pose, camera: CameraAngle): ProjectedPose;
}

export type CameraAngle = 'backFollow' | 'mirror' | 'overTheShoulder' | 'sideProfile' | 'overhead';

export interface ProjectedPose {
  joints: Array<[number, number]>; // 17 [x, y] pairs, normalized [0, 1]
  connections: Array<[number, number]>; // 16 bone connection index pairs
}

export function createMotionEngine(): MotionEngine;
```

**Implementation contract:** This file is an adapter, not an engine port. It MUST:
- Load the compiled Rust WASM package from `crates/motion-wasm`
- Convert generated TypeScript schema types to the WASM binding input shape
- Convert WASM outputs back to generated TypeScript schema types
- Map Rust errors into typed frontend errors
- Support first-ship `backFollow` projection
- Preserve post-MVP API shape for `jogoPoses`, but it may throw a typed `not_implemented_for_first_ship` error until the jogo task activates

**DO NOT:**
- Re-implement Hermite interpolation, bone-length enforcement, projection, or sequence math in TypeScript
- Use `Math.random()` or `Date.now()` anywhere
- Import from `apps/api` — this is a browser-only module
- Patch around Rust output with browser-only math behavior

### LLD-6.2: `packages/web/src/engine/rhythmWasm.ts`

**File path:** `packages/web/src/engine/rhythmWasm.ts`

**Exports:**
```typescript
export interface TimedBeatEvent {
  beat: number;
  wallClockMs: number;
  instrument: string;
  note: string;
  strokeType: string | null;
  accent: boolean;
  velocity: number;
  isDownbeat: boolean;
  isBarBoundary: boolean;
}

export interface RhythmEngine {
  beatEvents(toque: Toque, tempoBpm: number, beatRange: [number, number]): TimedBeatEvent[];
}

export function createRhythmEngine(): RhythmEngine;
```

**Implementation contract:** This file is an adapter, not an engine port. It MUST load the Rust WASM package from `crates/rhythm-wasm`, call Rust rhythm functions, and return generated TypeScript-compatible values. It must not calculate beat events independently in TypeScript.

**Golden-vector verification:** `packages/web` tests compare `motionWasm` and `rhythmWasm` outputs to Rust CLI golden vectors within 1e-6 absolute / 1e-9 relative tolerance. Do not use bit-identical f64 assertions across CLI/WASM/browser serialization paths.

### LLD-6.3: `packages/web/src/engine/BeatClock.ts`

**File path:** `packages/web/src/engine/BeatClock.ts`

**Exports:**
```typescript
export class BeatClock {
  readonly tempoBpm: number;
  readonly msPerBeat: number;

  constructor(tempoBpm: number) {
    this.tempoBpm = tempoBpm;
    this.msPerBeat = 60_000 / tempoBpm;
  }

  beatToMs(beat: number): number {
    return beat * this.msPerBeat;
  }

  msToBeat(ms: number): number {
    return ms / this.msPerBeat;
  }

  phaseFractionToMs(startBeat: number, durationBeats: number, fraction: number): number {
    return this.beatToMs(startBeat + fraction * durationBeats);
  }
}
```

**This is the ONLY timing class in the browser.** Every subscriber (renderer, audio, editor, export) reads from ONE BeatClock instance owned by the PlaybackEngine. Do NOT create additional BeatClock instances or parallel timing sources.

---

## LLD-7: Playback Engine

### LLD-7.1: `packages/web/src/playback/PlaybackEngine.ts`

**File path:** `packages/web/src/playback/PlaybackEngine.ts`

**Imports:**
```typescript
import { BeatClock } from '../engine/BeatClock';
import type { Sequence, Toque, Move } from '../types/generated';
```

**Exports:**
```typescript
export interface PlaybackSubscriber {
  onBeatUpdate(beat: number, wallClockMs: number): void;
  onPlayStateChange(playing: boolean): void;
}

export class PlaybackEngine {
  private clock: BeatClock | null = null;
  private subscribers: Set<PlaybackSubscriber> = new Set();
  private rafId: number | null = null;
  private startWallMs: number = 0;
  private startBeat: number = 0;
  private _isPlaying: boolean = false;
  private _currentBeat: number = 0;
  private _totalBeats: number = 0;

  subscribe(s: PlaybackSubscriber): void;
  unsubscribe(s: PlaybackSubscriber): void;

  /** Load a new sequence. Existing subscribers are NOT removed. */
  loadSequence(sequence: Sequence, toque: Toque, moves: Map<string, Move>): void;

  play(): void;
  pause(): void;
  scrubToBeat(beat: number): void;

  get isPlaying(): boolean;
  get currentBeat(): number;
  get totalBeats(): number;
}
```

**`play()` behavior contract:**
1. If already playing, return immediately (no-op).
2. Set `_isPlaying = true`.
3. Record `startWallMs = performance.now()` and `startBeat = _currentBeat`.
4. Notify all subscribers: `onPlayStateChange(true)`.
5. Start `requestAnimationFrame` loop (see tick contract below).

**`tick()` (rAF callback) behavior contract:**
1. Read `now = performance.now()`.
2. Compute `elapsedMs = now - startWallMs`.
3. Compute `currentBeat = startBeat + clock.msToBeat(elapsedMs)`.
4. If `currentBeat >= _totalBeats`: stop playback, notify subscribers, return.
5. Set `_currentBeat = currentBeat`.
6. For each subscriber in `subscribers`:
   a. Try: `subscriber.onBeatUpdate(currentBeat, clock.beatToMs(currentBeat))`.
   b. Catch: log error, continue to next subscriber (one subscriber's error must not break others).
7. Request next frame: `rafId = requestAnimationFrame(tick)`.

**`pause()` behavior contract:**
1. Cancel rAF via `cancelAnimationFrame(rafId)`.
2. Set `_isPlaying = false`.
3. Notify all subscribers: `onPlayStateChange(false)`.

**`scrubToBeat(beat)` behavior contract:**
1. Clamp `beat` to `[0, _totalBeats]`.
2. Set `_currentBeat = beat`.
3. If playing: update `startWallMs = performance.now()`, `startBeat = beat`.
4. Notify all subscribers: `onBeatUpdate(beat, clock.beatToMs(beat))`.

**Lifecycle:**
1. Create `PlaybackEngine` (once, at app init).
2. Subscribe renderers, audio, editor highlight.
3. Call `loadSequence` when user parses or loads a sequence.
4. `play()` / `pause()` / `scrubToBeat()` as user interacts.
5. On new `loadSequence`: existing subscribers stay registered, receive new data.

**DO NOT:**
- Create multiple PlaybackEngine instances
- Use `setInterval` or `setTimeout` for the playback loop — only `requestAnimationFrame`
- Store subscriber state inside PlaybackEngine — subscribers manage their own state


---

## LLD-8: Renderer Interface and StickFigureRenderer

### LLD-8.1: `packages/web/src/renderers/types.ts`

**File path:** `packages/web/src/renderers/types.ts`

```typescript
export interface Renderer {
  init(canvas: HTMLCanvasElement): void;
  renderFrame(frame: RenderFrame): void;
  resize(width: number, height: number): void;
  dispose(): void;
}

export interface RenderFrame {
  projectedPoses: ProjectedPose[];  // 1 for solo, 2 for jogo
  playerStyles: PlayerStyle[];      // parallel array with projectedPoses
  viewConfig: ViewConfig;
  beatPosition: number;
  isPlaying: boolean;
}

export interface PlayerStyle {
  colorScheme: ColorScheme;
  isActive: boolean;  // true if this player's move is currently in an interaction window
}

export interface ColorScheme {
  head: string;
  torso: string;
  leftArm: string;
  rightArm: string;
  leftLeg: string;
  rightLeg: string;
  accent: string;  // phosphor accent — machine-state only
}

export interface ViewConfig {
  cameraAngle: 'backFollow' | 'mirror' | 'overTheShoulder' | 'sideProfile' | 'overhead';
  flipHorizontal: boolean;
  showGroundPlane: boolean;
}
```

### LLD-8.2: `packages/web/src/renderers/StickFigureRenderer.ts`

**File path:** `packages/web/src/renderers/StickFigureRenderer.ts`

**Imports:**
```typescript
import type { Renderer, RenderFrame, ColorScheme, ViewConfig } from './types';
import type { ProjectedPose } from '../engine/motion';
```

**Exports:**
```typescript
export class StickFigureRenderer implements Renderer {
  private ctx: CanvasRenderingContext2D | null = null;
  private width: number = 0;
  private height: number = 0;

  init(canvas: HTMLCanvasElement): void;
  renderFrame(frame: RenderFrame): void;
  resize(width: number, height: number): void;
  dispose(): void;
}
```

**`renderFrame` behavior contract (step by step):**
1. Clear canvas with background color `#E8DDC7` (aged paper).
2. If `frame.viewConfig.showGroundPlane`: draw a faint horizontal line at y=85% of canvas height, color `#2A2423` at 20% opacity.
3. For each `(projectedPose, playerStyle)` pair:
   a. Scale normalized [0,1] coordinates to canvas pixel dimensions.
   b. Draw bone segments:
      - For each connection `(i, j)` in `projectedPose.connections`:
        - Determine line color from `playerStyle.colorScheme` based on body region (see mapping below).
        - Determine line width based on body region (see mapping below).
        - Draw line from `joints[i]` to `joints[j]` with rounded line caps.
   c. Draw joint markers:
      - For each joint, draw a filled circle (radius = lineWidth * 0.6).
      - Add subtle shadow (2px offset, 30% opacity black).
4. If `frame.isPlaying` and beat is on a downbeat: briefly flash the phosphor accent color on the ground plane line (100ms fade).

**Body region → color mapping:**
```
Head-Neck:           colorScheme.head
Neck-Shoulder(L/R):  colorScheme.torso
Shoulder-Elbow(L/R): colorScheme.leftArm / colorScheme.rightArm
Elbow-Wrist(L/R):    colorScheme.leftArm / colorScheme.rightArm
Neck-Hip:            colorScheme.torso
Hip-Hip(L/R):        colorScheme.torso
Hip-Knee(L/R):       colorScheme.leftLeg / colorScheme.rightLeg
Knee-Ankle(L/R):     colorScheme.leftLeg / colorScheme.rightLeg
Ankle-Foot(L/R):     colorScheme.leftLeg / colorScheme.rightLeg
```

**Body region → line width mapping (at 720p reference):**
```
Torso (Neck-Hip):     5px
Thighs (Hip-Knee):    4px
Upper arms:           3.5px
Shins (Knee-Ankle):   3px
Forearms:             2.5px
Head-Neck:            3px
Feet:                 2px
```
Scale proportionally for other resolutions.

**Default color schemes:**

Player 1 (warm):
```typescript
const P1_DEFAULT: ColorScheme = {
  head: '#8B3A1F',     // terreiro clay
  torso: '#6B4226',    // berimbau wood
  leftArm: '#8B3A1F',
  rightArm: '#8B3A1F',
  leftLeg: '#6B4226',
  rightLeg: '#6B4226',
  accent: '#C4F54A',   // phosphor — machine state only
};
```

Player 2 (cool — CVD-safe contrast via luminance):
```typescript
const P2_DEFAULT: ColorScheme = {
  head: '#2A2423',     // smoke charcoal
  torso: '#4A3F3C',    // lighter charcoal
  leftArm: '#2A2423',
  rightArm: '#2A2423',
  leftLeg: '#4A3F3C',
  rightLeg: '#4A3F3C',
  accent: '#C4F54A',
};
```

**DO NOT:**
- Use WebGL or three.js — Canvas 2D only
- Add animation logic — the renderer only draws ONE frame per `renderFrame` call
- Store playback state — the renderer is stateless between frames
- Use the phosphor accent for anything decorative — it is reserved for machine-state indicators

---

## LLD-9: Audio Layer

**Phase:** Post-MVP sound release. First ship may implement only a tiny optional `DrumCue` PlaybackSubscriber tied to BeatClock. Do not implement the full AudioBackend in first-ship tasks unless explicitly assigned.

### LLD-9.1: `packages/web/src/audio/types.ts`

```typescript
import type { TimedBeatEvent } from '../engine/rhythm';

export interface AudioBackend {
  /** Create AudioContext. Must be called after user gesture (click/tap). */
  init(): Promise<void>;

  /** Schedule beat events for upcoming playback.
   *  Called by PlaybackEngine on each frame with events in the next 100ms window. */
  scheduleBeatEvents(events: TimedBeatEvent[], currentWallMs: number): void;

  setInstrumentMute(instrument: string, muted: boolean): void;
  setInstrumentVolume(instrument: string, volume: number): void;

  /** Immediately stop all audio. */
  pause(): void;

  /** Resume from a specific beat, re-scheduling upcoming events. */
  resumeFromBeat(beat: number, clock: BeatClock): void;

  /** Render audio offline for export. Returns AudioBuffer. */
  renderOffline(events: TimedBeatEvent[], durationMs: number): Promise<AudioBuffer>;

  /** Clean up all audio nodes and release AudioContext. */
  dispose(): void;
}
```

### LLD-9.2: `packages/web/src/audio/SynthAudioBackend.ts`

**Synthesis recipes (exact parameters):**

| Instrument | Stroke | Oscillator | Freq (Hz) | Filter | Decay (s) | Noise |
|------------|--------|------------|-----------|--------|-----------|-------|
| Atabaque | open | sine | 110 | bandpass Q=2 | 0.4 | white burst 0.05s |
| Atabaque | slap | sine | 200 | highpass 300Hz | 0.15 | white burst 0.03s |
| Atabaque | bass | sine | 60 | lowpass 120Hz | 0.6 | none |
| Atabaque | muted | sine | 80 | lowpass 200Hz | 0.08 | white burst 0.02s |
| Berimbau | dobrao | sine | 220 | bandpass Q=3 | 0.5 | none |
| Berimbau | solta | sine | 330 | bandpass Q=3 | 0.35 | none |
| Berimbau | presa | sine | 440 | bandpass Q=5 | 0.15 | none |
| Caxixi | hit | noise | — | highpass 4000Hz | 0.06 | white |
| Pandeiro | open | noise | — | bandpass 800Hz Q=1 | 0.2 | white |
| Pandeiro | slap | noise | — | highpass 2000Hz | 0.08 | white |
| Pandeiro | thumb_roll | noise | — | bandpass 600Hz Q=2 | 0.15 | white tremolo 15Hz |

**Scheduling contract:**
1. Maintain a `scheduledUpTo` timestamp (wall-clock ms).
2. On each `scheduleBeatEvents` call:
   a. Filter events where `event.wallClockMs > scheduledUpTo` and `event.wallClockMs < currentWallMs + 100`.
   b. For each event: create oscillator/noise nodes per the recipe above, connect to instrument GainNode, schedule `start()` at `audioCtx.currentTime + (event.wallClockMs - currentWallMs) / 1000`.
   c. Update `scheduledUpTo`.

**Audio graph topology:**
```
[OscillatorNode/NoiseNode] → [BiquadFilterNode] → [InstrumentGainNode] → [MasterGainNode] → [AudioContext.destination]
```
One `InstrumentGainNode` per instrument (berimbau, atabaque, pandeiro). One `MasterGainNode` for overall volume.

---

## LLD-10: Parser (Hono Backend)

### LLD-10.1: `apps/api/src/parser/provider.ts`

```typescript
import { z } from 'zod';

export interface LLMProvider {
  readonly id: string;
  readonly model: string;

  generateStructured<T extends z.ZodType>(
    prompt: string,
    schema: T,
    options?: { maxRetries?: number; timeoutMs?: number },
  ): Promise<z.infer<T>>;
}
```

### LLD-10.2: `apps/api/src/parser/OllamaProvider.ts`

```typescript
import type { LLMProvider } from './provider';
import { z } from 'zod';

export class OllamaProvider implements LLMProvider {
  readonly id = 'ollama';

  constructor(
    private baseUrl: string,  // from OLLAMA_BASE_URL env
    public readonly model: string,    // from PARSER_MODEL env
  ) {}

  async generateStructured<T extends z.ZodType>(
    prompt: string,
    schema: T,
    options?: { maxRetries?: number; timeoutMs?: number },
  ): Promise<z.infer<T>> {
    // 1. POST to ${baseUrl}/api/chat with { model, messages, format: "json" }
    // 2. Parse response JSON
    // 3. Validate with schema.parse()
    // 4. If zod validation fails and retries < maxRetries (default 3): retry
    // 5. If timeout exceeded (default 5000ms): throw with code 'llm_timeout'
    // 6. If all retries exhausted: throw with code 'parse_failed'
  }
}
```

### LLD-10.2b: `apps/api/src/parser/HostedProvider.ts`

```typescript
import type { LLMProvider } from './provider';
import { z } from 'zod';

export class HostedProvider implements LLMProvider {
  readonly id = 'hosted';

  constructor(
    public readonly model: string,   // from HOSTED_LLM_MODEL env
    private apiKey: string,          // from HOSTED_LLM_API_KEY env
  ) {}

  async generateStructured<T extends z.ZodType>(
    prompt: string,
    schema: T,
    options?: { maxRetries?: number; timeoutMs?: number },
  ): Promise<z.infer<T>> {
    // 1. Call the configured hosted provider using provider-native structured output when available.
    // 2. Validate with schema.parse().
    // 3. Retry only on transient provider/validation failures up to maxRetries.
    // 4. If timeout exceeded: throw with code 'llm_timeout'.
    // 5. If all retries exhausted: throw with code 'parse_failed'.
  }
}
```

**Provider selection contract:** `PARSER_PRIMARY_PROVIDER` selects `hosted` or `ollama`. Hosted providers may be first-ship primary for quality/latency. Ollama remains supported for local/offline parsing but is not assumed to satisfy first-ship accuracy or latency.

### LLD-10.3: `apps/api/src/parser/parser.ts`

**The main parse function. This is the core of the parser module.**

```typescript
import type { LLMProvider } from './provider';
import type { OntologyEntry, Sequence, MoveRef } from '../schemas/generated';

export interface ParseResult {
  sequence: Sequence;
  unresolvedSpans: Array<{ text: string; startIndex: number; endIndex: number }>;
  parseMetadata: {
    provider: string;
    model: string;
    latencyMs: number;
    promptTokens: number | null;
    completionTokens: number | null;
  };
}

export async function parsePrompt(
  prompt: string,
  ontology: Map<string, OntologyEntry>,
  provider: LLMProvider,
  options?: { mode?: 'solo' | 'jogo'; preferredToque?: string },
): Promise<ParseResult>;
```

**`parsePrompt` behavior contract (step by step):**
1. **Validate input:** If prompt is empty or whitespace-only, throw `{ code: 'empty_prompt', status: 400 }`.
2. **Pre-process:**
   a. Normalize whitespace (collapse multiple spaces, trim).
   b. Split on delimiters: `,`, `/`, `-`, `→`, `then`, newlines.
   c. For each token: attempt exact alias match against ontology.
   d. For unmatched tokens: attempt fuzzy match (Levenshtein distance <= 2).
   e. Record pre-processing results: matched tokens with confidence 1.0, fuzzy matches with confidence based on edit distance, unmatched tokens preserved as unresolved spans.
3. **LLM structured output:**
   a. Construct prompt with: original text, pre-processing results, ontology move list, zod schema for Sequence.
   b. Call `provider.generateStructured` with the Sequence zod schema.
   c. If provider throws timeout/unavailable: throw `{ code: 'llm_unavailable', status: 503 }`.
   d. If provider throws after retries: throw `{ code: 'parse_failed', status: 500 }`.
4. **Post-process:**
   a. For each MoveRef in the LLM output: validate move_id exists in ontology.
   b. Merge pre-processing confidence with LLM confidence (take minimum).
   c. Flag any move with confidence < 0.7 as ambiguous.
   d. Collect unresolved spans (tokens that neither pre-processing nor LLM could match).
5. **Return** `ParseResult` with the validated Sequence, unresolved spans, provider id, and metadata.

**First-ship scope:** Parser returns solo sequences for the initial vocabulary. If the provider emits `mode: 'jogo'`, post-process must reject or downgrade with a visible warning rather than silently accepting unsupported UI behavior.

### LLD-10.4: `apps/api/src/routes/parse.ts`

```typescript
import { Hono } from 'hono';
import { parsePrompt } from '../parser/parser';

const parseRoute = new Hono();

parseRoute.post('/parse', async (c) => {
  // 1. Parse request body: { prompt: string, mode?: 'solo' | 'jogo', context?: { preferred_toque?, school? } }
  // 2. Validate with zod ParseRequest schema
  // 3. Call parsePrompt()
  // 4. Return 200 with ParseResult JSON
  // Error handling:
  //   - empty_prompt → 400
  //   - llm_unavailable → 503
  //   - parse_failed → 500
  //   - zod validation error → 400
});

export { parseRoute };
```

---

## LLD-11: Storage Backend

### LLD-11.1: `apps/api/src/storage/backend.ts`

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
```

**Valid `entryType` values:** `"sequences"`, `"ontology"`, `"moves"`, `"toques"`, `"poses"`, `"session_notes"`

### LLD-11.2: `apps/api/src/storage/localJson.ts`

**Atomic save contract:**
```typescript
async save(entryType: string, id: string, data: unknown): Promise<void> {
  // 1. Compute directory: path.join(this.basePath, entryType)
  // 2. Ensure directory exists: fs.mkdir(dir, { recursive: true })
  // 3. Compute file path: path.join(dir, `${id}.json`)
  // 4. Compute temp path: `${filePath}.tmp`
  // 5. Write to temp: fs.writeFile(tmpPath, JSON.stringify(data, null, 2))
  // 6. Atomic rename: fs.rename(tmpPath, filePath)
  // If step 5 or 6 fails, the original file (if any) is untouched.
}
```

---

## LLD-12: SystemStatus Store

### LLD-12.1: `packages/web/src/stores/systemStatus.ts`

```typescript
import { create } from 'zustand';

export type WarningKind =
  | 'low_confidence_parse'
  | 'no_animation'
  | 'incomplete_toque_pattern'
  | 'export_failure'
  | 'suggestion_unavailable'
  | 'conflict_set'
  | 'llm_unavailable'
  | 'audio_context_failed'
  | 'carybe_perf_degraded'
  | 'schema_migration_applied';

export interface Warning {
  id: string;           // unique per warning instance
  kind: WarningKind;
  message: string;
  severity: 'info' | 'warning' | 'error';
  source: string;       // component that emitted the warning
  timestamp: number;    // Date.now()
  metadata?: Record<string, unknown>;  // kind-specific data
}

interface SystemStatusState {
  warnings: Warning[];
  addWarning: (w: Omit<Warning, 'id' | 'timestamp'>) => void;
  removeWarning: (id: string) => void;
  clearWarnings: (predicate?: (w: Warning) => boolean) => void;
}

export const useSystemStatus = create<SystemStatusState>((set) => ({
  warnings: [],
  addWarning: (w) => set((state) => ({
    warnings: [...state.warnings, {
      ...w,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
    }],
  })),
  removeWarning: (id) => set((state) => ({
    warnings: state.warnings.filter((w) => w.id !== id),
  })),
  clearWarnings: (predicate) => set((state) => ({
    warnings: predicate ? state.warnings.filter((w) => !predicate(w)) : [],
  })),
}));
```

**Every component that detects an anomaly MUST push a Warning to this store.** The WarningsPanel renders them. This is the ONLY warning mechanism — do not add toast notifications, console.error-only warnings, or component-local error states that bypass this store.

---

## LLD-13: Content File Formats

### LLD-13.1: Ontology entry file

**Path pattern:** `content/ontology/{canonical_id}.json`
**Example:** `content/ontology/ginga.json`

```json
{
  "schema_version": 1,
  "id": "ginga",
  "canonical_name": "Ginga",
  "display_names": {
    "portuguese": "Ginga",
    "english": "Ginga (base movement)"
  },
  "aliases": ["ginga", "jinga", "ginga basica", "basic ginga", "base"],
  "category": "Ginga",
  "style_tags": ["fundamental", "base"],
  "default_duration_beats": 4.0,
  "mechanics_summary": "Alternating base movement with weight transfer, guarded torso, and triangular stepping pattern. Exact first-ship wording is builder-authored from reference-corpus notes.",
  "entry_pose_id": "ginga_left_base",
  "exit_pose_id": "ginga_left_base",
  "is_interactive": false,
  "interaction_role": "Reset",
  "lineage_tags": ["Regional", "Angola", "Contemporanea"],
  "region_tags": ["global"],
  "school_notes": "Our school emphasizes low ginga with wide stance",
  "review_status": "BuilderValidated",
  "has_animation": true,
  "conflict_sets": [],
  "source_refs": [
    {
      "source_id": "capoeira100",
      "source_title": "Capoeira 100",
      "author": "Gerard Taylor",
      "page": null,
      "section": null,
      "corpus_layer": "ontology",
      "rights": { "internal_only": true, "allow_verbatim": false, "max_quote_words": 25 },
      "review_status": "BuilderValidated"
    }
  ],
  "illustration_refs": [],
  "authoring_notes_ref": "content/reference-corpus/first-ship/ginga.md"
}
```

**First-ship OntologyEntry files required:**
- `content/ontology/ginga.json` — aliases include `jinga`
- `content/ontology/armada.json`
- `content/ontology/queixada.json` — aliases include `quesada`
- `content/ontology/bencao_kick.json` — aliases include `bênção`, `bencao`, `bencao kick`
- `content/ontology/martelo.json`
- `content/ontology/meia_lua_de_compasso.json` — aliases include `meia-lua de compasso`, `meia lua de compasso`, `mi-lua compasso`
- `content/ontology/meia_lua_de_frente.json` — aliases include `meia-lua de frente`, `meia lua de frente`, `mia lua frent`

Every first-ship OntologyEntry must include `mechanics_summary`, `source_refs`, `authoring_notes_ref`, `entry_pose_id`, `exit_pose_id`, and `has_animation: true`. LLM-generated mechanics or keyframe text is draft-only until the builder marks the entry `BuilderValidated`.

### LLD-13.2: Move file

**Path pattern:** `content/moves/{move_id}.json`
**Example:** `content/moves/ginga.json`

The Move JSON matches the Rust `Move` struct exactly. See LLD-1.2 for the schema.

### LLD-13.3: Toque file

**Path pattern:** `content/toques/{toque_id}.json`
**Example:** `content/toques/sao_bento_grande_regional.json`

```json
{
  "schema_version": 1,
  "id": "sao_bento_grande_regional",
  "display_name": "São Bento Grande Regional",
  "lineage": "Regional",
  "tempo": { "min_bpm": 60, "default_bpm": 80, "max_bpm": 120 },
  "meter": { "beats_per_bar": 4, "subdivisions": 4 },
  "instruments": {
    "berimbau": {
      "bar_length": 2,
      "events": [
        { "beat": 0.0, "note": "dobrao", "stroke_type": null, "accent": true, "velocity": 1.0 },
        { "beat": 0.5, "note": "solta", "stroke_type": null, "accent": false, "velocity": 0.7 },
        { "beat": 1.0, "note": "dobrao", "stroke_type": null, "accent": false, "velocity": 0.8 },
        { "beat": 1.5, "note": "presa", "stroke_type": null, "accent": false, "velocity": 0.6 }
      ]
    },
    "atabaque": {
      "bar_length": 2,
      "events": [
        { "beat": 0.0, "note": "open", "stroke_type": null, "accent": true, "velocity": 1.0 },
        { "beat": 0.5, "note": "slap", "stroke_type": null, "accent": false, "velocity": 0.7 },
        { "beat": 1.0, "note": "open", "stroke_type": null, "accent": false, "velocity": 0.8 },
        { "beat": 1.5, "note": "muted", "stroke_type": null, "accent": false, "velocity": 0.5 }
      ]
    },
    "pandeiro": {
      "bar_length": 2,
      "events": [
        { "beat": 0.0, "note": "open", "stroke_type": null, "accent": true, "velocity": 0.9 },
        { "beat": 0.5, "note": "thumb_roll", "stroke_type": null, "accent": false, "velocity": 0.5 },
        { "beat": 1.0, "note": "slap", "stroke_type": null, "accent": false, "velocity": 0.7 },
        { "beat": 1.5, "note": "thumb_roll", "stroke_type": null, "accent": false, "velocity": 0.5 }
      ]
    }
  },
  "cultural_notes": "The primary toque of Capoeira Regional, created by Mestre Bimba.",
  "tempo_changes": [],
  "vocal_layer_ref": null,
  "humanization": null
}
```

### LLD-13.4: Reference-corpus note file

**Path pattern:** `content/reference-corpus/first-ship/{move_id}.md`
**Example:** `content/reference-corpus/first-ship/queixada.md`

```markdown
# Queixada

canonical_id: queixada
aliases: queixada, quesada
review_status: BuilderValidated

## Source Pointers

- Capoeira 100, Gerard Taylor, page/section: TBD, rights: internal_only
- Little Capoeira Book, Nestor Capoeira, page/section: TBD, rights: internal_only
- Capoeira Conditioning, page/section: TBD, rights: internal_only

## Mechanics Summary

Builder-authored summary in original words. Do not paste long copyrighted excerpts.

## Keyframe Plan

- beat 0.0: entry stance and guard
- beat 0.5: chamber / setup
- beat 1.0: kicking leg arc checkpoint
- beat 1.5: recovery / exit pose

## Human Review

- reviewer:
- date:
- rationale:
```

**Contract:** these markdown files are source notes for humans and agents. They are not runtime data. Runtime data lives in `content/ontology/*.json` and `content/moves/*.json`. Do not copy substantial verbatim book text into these files; store page/section references and builder-authored summaries. Movement-domain notes from *Capoeira Conditioning* or local review should be summarized as builder-authored mechanics/conditioning cues, not as copied text.

### LLD-13.5: Movement-domain learning file

**Path pattern:** `content/movement-domain/learnings/{learning_id}.json`
**Phase:** Post-MVP Capoeira_Mestre_Surveyor. First ship may create the directory only; do not require these files before CONTENT-001.

```json
{
  "schema_version": "1.0.0",
  "learning_id": "mdl-ginga-weight-transfer-001",
  "move_id": "ginga",
  "source": {
    "kind": "builder_review",
    "source_refs": [
      { "source_id": "capoeira100", "page": null, "section": null },
      { "source_id": "capoeira_conditioning", "page": null, "section": null }
    ]
  },
  "domain_area": "weight_transfer",
  "body_variability": {
    "applies_across_body_sizes": true,
    "notes": "Allow stance width variation; preserve visible weight shift and grounded recovery."
  },
  "observation": "Ginga should show alternating weight transfer and guard continuity, not just lateral foot placement.",
  "approved_guidance": "When reviewing rendered ginga, check that the hips and support leg carry the beat change before the stepping foot completes.",
  "review_status": "BuilderValidated",
  "created_at": "2026-04-19T12:00:00Z"
}
```

**Contract:** Movement_Domain_Learnings are append-only knowledge records unless superseded by a later learning. They never silently rewrite `content/moves/*.json`; they inform future authoring, tests, critique prompts, and model training/evaluation.

### LLD-13.6: Capoeira Mestre/Surveyor critique output

**Path pattern:** `review/movement-critiques/{critique_id}.json`
**Phase:** Post-MVP. Produced by the Capoeira_Mestre_Surveyor when asked to inspect a rendered clip or sampled Pose stream.

```json
{
  "schema_version": "1.0.0",
  "critique_id": "crit-ginga-001",
  "move_id": "ginga",
  "input_ref": {
    "kind": "pose_stream",
    "path": "review/artifacts/ginga_back_follow_pose_stream.json",
    "camera": "backFollow"
  },
  "findings": [
    {
      "severity": "advisory",
      "domain_area": "guard_continuity",
      "beat_range": [1.0, 1.5],
      "affected_joints": ["left_wrist", "right_wrist", "sternum"],
      "issue": "Guard appears to drop during the weight shift.",
      "evidence": "Hands descend relative to sternum while support changes.",
      "source_refs": [
        { "source_id": "capoeira100", "page": null, "section": null }
      ],
      "confidence": 0.68,
      "suggested_revision": "Raise forearms through the transition; preserve torso-facing continuity."
    }
  ],
  "model": {
    "name": "capoeira_mestre_surveyor",
    "version": "untrained-or-local-placeholder"
  },
  "review_status": "PendingBuilderReview"
}
```

**Contract:** Surveyor critique is advisory. It can create review artifacts and candidate Movement_Domain_Learnings, but builder approval is required before any critique becomes canonical guidance or changes Move/Pose JSON.

### LLD-13.7: Eval corpus file

**Path:** `content/eval/corpus.json`

```json
{
  "corpus_version": "1.0.0",
  "entries": [
    {
      "id": "eval-001",
      "prompt": "jinga armada quesada bencao martelo mi-lua compasso mia lua frent",
      "expected_sequence": {
        "mode": "Solo",
        "toque_id": "sao_bento_grande_regional",
        "tempo_bpm": 80,
        "p1_moves": [
          { "move_id": "ginga", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "armada", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "queixada", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "bencao_kick", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "martelo", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "meia_lua_de_compasso", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] },
          { "move_id": "meia_lua_de_frente", "modifiers": [], "confidence": 1.0, "alternatives": [], "annotations": [] }
        ],
        "p2_moves": null,
        "sync_blocks": []
      },
      "source": "synthetic_clean",
      "difficulty": "easy",
      "tags": ["solo", "basic", "clean"]
    }
  ]
}
```

---

## LLD-14: Data Flow Traces

These are step-by-step traces of the critical user flows, showing exactly which function calls which function with which data.

### LLD-14.1: Trace — User clicks Play

```
1. User clicks Play button
2. PlaybackControls.onClick → PlaybackEngine.play()
3. PlaybackEngine.play():
   a. Sets _isPlaying = true
   b. Records startWallMs = performance.now()
   c. Notifies subscribers: onPlayStateChange(true)
   d. Starts rAF loop

4. PlaybackEngine.tick() [called every ~16ms by rAF]:
   a. now = performance.now()
   b. elapsedMs = now - startWallMs
   c. currentBeat = startBeat + clock.msToBeat(elapsedMs)
   d. Notifies each subscriber: onBeatUpdate(currentBeat, wallClockMs)

5. StickFigureRenderer.onBeatUpdate(beat, wallMs):
   a. For each view in ViewGrid:
      i.  pose = motionEngine.poseAt(currentMove, localBeatOffset)
      ii. projected = motionEngine.project(pose, view.cameraAngle)
      iii. renderer.renderFrame({ projectedPoses: [projected], ... })

6. Optional DrumCue / post-MVP audio subscriber:
   a. First ship may emit a lightweight beat cue only.
   b. Full SynthAudioBackend scheduling is post-MVP sound release.

7. SequenceEditor.onBeatUpdate(beat, wallMs):
   a. Determine which MoveChip corresponds to current beat
   b. Highlight that chip (CSS class toggle)
```

### LLD-14.2: Trace — User types prompt and clicks Parse

```
1. User types "jinga armada quesada bencao martelo mi-lua compasso mia lua frent" in PromptInput
2. User clicks Parse button
3. PromptInput.onSubmit():
   a. POST /parse { prompt: "jinga armada quesada bencao martelo mi-lua compasso mia lua frent", mode: "solo" }

4. Server: apps/api/src/routes/parse.ts handles POST /parse:
   a. Validate request body with zod ParseRequest schema
   b. Call parsePrompt(prompt, ontology, configuredProvider)

5. parsePrompt() [apps/api/src/parser/parser.ts]:
   a. Pre-process: normalize → split on delimiters → ["jinga", "armada", "quesada", "bencao", "martelo", "mi-lua compasso", "mia lua frent"]
   b. Alias resolution:
      - "jinga" → alias match → ginga (confidence 0.95)
      - "armada" → exact match → armada (confidence 1.0)
      - "quesada" → alias match → queixada (confidence 0.95)
      - "bencao" → alias match → bencao_kick (confidence 0.95)
      - "martelo" → exact match → martelo (confidence 1.0)
      - "mi-lua compasso" → alias match → meia_lua_de_compasso (confidence 0.9)
      - "mia lua frent" → fuzzy alias match → meia_lua_de_frente (confidence 0.8)
   c. LLM call: send pre-processed tokens + ontology to the configured `LLMProvider`
   d. LLM returns structured Sequence JSON
   e. Post-process: merge confidences, preserve original aliases in annotations, flag any token below threshold
   f. Return ParseResult

6. Frontend receives 200 response:
   a. Store sequence in zustand sequence store
   b. Render ChipStrip with MoveChips
   c. "lat" appears as unresolved span indicator
   d. Push warning to SystemStatus if any confidence < 0.7
```

---

## LLD-15: Inter-Module Dependency Map

This table shows which modules import from which other modules. Use this to verify you are not creating circular dependencies or importing from the wrong layer.

| Module | May import from | MUST NOT import from |
|--------|----------------|---------------------|
| `crates/schema-types` | std, serde, schemars, ts-rs | Any other crate in workspace |
| `crates/motion-core` | schema-types | rhythm-core, any CLI crate, any TS code |
| `crates/rhythm-core` | schema-types | motion-core, any CLI crate, any TS code |
| `crates/cli-*` | schema-types, motion-core, rhythm-core | Each other, any TS code |
| `packages/web/src/engine/*` | `../types/generated` | `apps/api`, `../../apps/api`, node modules |
| `packages/web/src/renderers/*` | `../engine/*`, `../types/generated` | `apps/api`, node fs/path |
| `packages/web/src/audio/*` | `../engine/*`, `../types/generated` | `apps/api`, node fs/path |
| `packages/web/src/playback/*` | `../engine/*`, `../types/generated` | `apps/api`, `../renderers/*`, `../audio/*` |
| `packages/web/src/stores/*` | `../types/generated` | `apps/api`, `../renderers/*` |
| `packages/web/src/components/*` | `../stores/*`, `../engine/*`, `../renderers/*`, `../audio/*`, `../playback/*` | `apps/api` directly (use fetch) |
| `apps/api/src/parser/*` | `../schemas/generated`, `../ontology/*` | `packages/web`, `crates/*` directly |
| `apps/api/src/storage/*` | `../schemas/generated` | `packages/web`, `crates/*` |
| `apps/api/src/routes/*` | `../parser/*`, `../storage/*`, `../suggestion/*`, `../eval/*`, `../schemas/generated` | `packages/web` |

**Rule:** The frontend (`packages/web`) communicates with the backend (`apps/api`) ONLY via HTTP fetch calls to the Hono API endpoints. No direct imports across this boundary.
