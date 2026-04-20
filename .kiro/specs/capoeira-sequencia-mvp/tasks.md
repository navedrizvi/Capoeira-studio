# Implementation Plan: Capoeira Sequencia MVP

## Overview

This plan follows the simplified MVP build order from the design: foundation scaffold → contracts spine → minimal motion engine → minimal rhythm engine → **ginga-in-terminal proof** → minimal playback loop → minimal parser loop → editor correction loop → persistence + notes → full view grid + export → glossary + suggestions → eval harness + content baseline → ops hardening → stretch systems (book ingestion, Carybé, pose-estimation-assisted authoring). Each phase is a thin vertical slice that is independently testable and validatable. Tasks are ordered so each builds on the previous — no hanging or orphaned code.

**Shortest path to proving the product:** parse → edit → play → export with ONE move, ONE toque, ONE view. Everything else scales from that working loop.

**Languages:** Rust (core engine, schemas, CLIs), TypeScript/React (frontend, renderers, audio, editor), TypeScript/Hono (parser, library API, storage, eval harness).

**Testing:** Property-based tests (`proptest` for Rust, `fast-check` for TypeScript) are written alongside each engine slice. Unit tests and golden-output tests complement property tests. `vitest` for TypeScript.

**Task class prefixes:** SCHEMA-\*, RUST-\*, PARSER-\*, PLAYBACK-\*, UI-\*, EXPORT-\*, STORAGE-\*, EVAL-\*, UX-\*, OPS-\*, CONTENT-\*

**Human verification gates (🔴 HUMAN CHECKPOINT):** The agent MUST stop and write a Filesystem_Gate under `spec/gates/pending/{task_id}.md` before proceeding past these gates. WhatsApp/email/desktop notifications are optional best-effort alerts; the gate file is authoritative. See Requirement 32.15–32.18.

## Tasks

---

### Phase 0 — Foundation Scaffold and GitOps Setup

- [ ] 1. Phase 0 — Foundation Scaffold and GitOps Setup
  - [ ] 1.1 OPS-001: Initialize monorepo structure and tooling scaffold
    - Create the full directory tree: `crates/` (schema-types, motion-core, rhythm-core, schema-gen, cli-validate, cli-timeline, cli-project, cli-pose-at-beat, cli-render-plan, cli-export-plan, motion-wasm stub for Phase 4 only), `packages/web/`, `packages/shared/`, `apps/api/`, `cli/`, `content/` (ontology, moves, poses, toques, eval, illustrations), `library/sequences/`, `exports/`, `docs/`, `spec/tasks/`, `spec/gates/`, `ops/reviewer-prompts/`, `scripts/`, `.github/workflows/`
    - Create `Cargo.toml` workspace root with all crate members
    - Create `package.json` workspace root with npm workspaces for `packages/web`, `packages/shared`, and `apps/api`
    - Create `apps/api/package.json` for TypeScript backend with `hono`, `zod`, `ollama` (HTTP client), `commander` dependencies and `vitest`, `fast-check` for testing
    - Create `justfile` with the MVP commands from the design: build-rust, build-web, build-api, build-schemas, build-all, test-rust, test-rust-props, test-api, test-web, test-golden, test-engine-equivalence, test-all, lint-rust, lint-ts, lint-all, check-all, schema-gen, dev-api, dev-web, dev-ollama, up, down, wt-create, wt-remove, wt-list, artifact-pack, review-dispatch, human-gate, eval-parse, cli-validate, cli-timeline, cli-pose-at-beat, ginga-terminal, keep-awake
    - Create `.env.example` with all variables from the design
    - Create `.gitignore` with exact content from the design
    - Create `docker-compose.yml` with api, web, and ollama services
    - Create `spec/tasks/task-ledger.md` with Merge_Conveyor queues: `ready`, `active`, `review`, and `blocked`, including fields for owner, branch/worktree, changed paths, blockers, and next unblock action
    - _Requirements: 32.1, 32.2, 32.12, 28.2_

  - [ ] 1.2 OPS-002: Create PR template, CI workflows, and reviewer prompt templates
    - Create `.github/pull_request_template.md` with the exact PR template from the design (task ID, change type checkboxes, tests checkboxes, review requested checkboxes, UX checkpoints, artifacts, style check)
    - Create `.github/workflows/ci.yml` with the four CI jobs: rust (cargo test, clippy, fmt), api (npm ci, lint, typecheck, vitest --run for apps/api), web (npm ci, lint, typecheck, vitest --run for packages/web), schemas (schema-gen + git diff check)
    - Create reviewer prompt templates: `ops/reviewer-prompts/google_bulk_review.md`, `ops/reviewer-prompts/codex_pr_review.md`, `ops/reviewer-prompts/human_checkpoint.md` with exact content from the design
    - _Requirements: 32.4, 32.5, 32.6, 32.13_

---

### Phase 1 — Contracts Spine (Rust Schema Types, Generation, Validators)

- [ ] 2. Phase 1 — Contracts Spine
  - [ ] 2.1 SCHEMA-001: Define core skeleton and motion types in Rust
    - Create `crates/schema-types/src/lib.rs` with all core types: `Joint`, `JointId` (17 variants), `Vec3`, `Pose` (schema_version + 17 joints), `Keyframe` (beat_offset + pose), `InteractionWindow`, `Move` (all fields from design)
    - Add `serde`, `serde_json`, `schemars`, `ts-rs` derives to all types
    - Add `schema_version: u32` field to `Pose` and `Move`
    - Add `Cargo.toml` for schema-types crate with dependencies
    - Write unit tests: construct a Pose with 17 joints, serialize to JSON, verify all fields present
    - _Requirements: 3.1, 3.9, 18.1, 30.1_

  - [ ]* 2.2 SCHEMA-001-PBT: Write property tests for skeleton/motion schema round-trip
    - **Property 1: Schema Round-Trip Preservation (Pose, Move)**
    - Implement `proptest` arbitrary generators for `Vec3`, `Joint`, `Pose`, `Keyframe`, `InteractionWindow`, `Move`
    - Test: for any valid Pose, serialize → deserialize produces identical Pose; same for Move
    - Minimum 100 iterations per property
    - **Validates: Requirements 3.10, 18.1, 30.1**

  - [ ] 2.3 SCHEMA-002: Define ontology types in Rust
    - Add to `crates/schema-types/`: `DisplayName`, `MoveCategory`, `Lineage`, `ReviewStatus`, `InteractionRole`, `ConflictEntry`, `ConflictSet`, `OntologyEntry` (all fields from design including conflict_sets, multilingual display_names, has_animation flag)
    - All types get serde + schemars + ts-rs derives
    - Write unit test: construct an OntologyEntry with conflict sets and multilingual display names, round-trip
    - _Requirements: 2.1, 2.4, 2.5, 2.9, 2.10_

  - [ ] 2.4 SCHEMA-003: Define rhythm and toque types in Rust
    - Add to `crates/schema-types/`: `BeatEvent` (beat, note as String, stroke_type, accent, velocity), `InstrumentPattern`, `TempoSpec`, `Meter`, `TempoChangePoint`, `HumanizationParams`, `Toque` (all fields including designed-in-but-deferred: tempo_changes, vocal_layer_ref, humanization). Note: the design uses string-based note identifiers in BeatEvent (e.g. "dobrão", "solta", "presa"), not a separate BerimbauNote enum.
    - Write unit test: construct a Toque with berimbau + atabaque + pandeiro patterns, round-trip
    - _Requirements: 4.1, 4.2, 4.7, 4.8, 4.9, 4.10_

  - [ ] 2.5 SCHEMA-004: Define sequence and library types in Rust
    - Add to `crates/schema-types/`: `SequenceMode`, `AlternativeMove`, `MoveRef`, `SyncBlock`, `Sequence`, `EditAction`, `EditHistoryEntry`, `NoteType`, `TimestampedNote`, `SessionNote`, `LibraryEntry`, `SuggestionPayload`
    - Write unit tests: construct a LibraryEntry with edit history, timestamped notes, jogo sequence with sync blocks; round-trip
    - _Requirements: 11.1, 11.6, 11.8, 12.1, 12.2, 12.6, 12.7, 8.2_

  - [ ]* 2.6 SCHEMA-004-PBT: Write property tests for all remaining schema types round-trip
    - **Property 1: Schema Round-Trip Preservation (OntologyEntry, Toque, Sequence, LibraryEntry)**
    - Implement `proptest` arbitrary generators for OntologyEntry (with conflict sets, multilingual display names), Toque (with instrument patterns), Sequence (solo and jogo modes), LibraryEntry (with edit histories, timestamped notes)
    - Minimum 100 iterations per type
    - **Validates: Requirements 2.6, 4.10, 6.12, 11.8, 31.4**

  - [ ] 2.7 SCHEMA-005: Implement schema generation pipeline (TypeScript + JSON Schema)
    - Create `crates/schema-gen/src/main.rs` binary that uses `schemars` to generate JSON Schema for all types → writes to `content/*/_schema.json`, and uses `ts-rs` to generate TypeScript type definitions → writes to `packages/web/src/types/generated/`
    - Add `schema-gen` binary to Cargo workspace
    - Add `just schema-gen` command that runs the binary
    - Verify: run `just schema-gen`, confirm JSON Schema files and TypeScript files are generated and valid
    - _Requirements: 18.2, 18.3, 18.4_

  - [ ]* 2.8 SCHEMA-005-PBT: Write property tests for schema validation rejection
    - **Property 4: Schema Validation Rejects Invalid Data**
    - Generate random JSON objects that violate schemas (missing required fields, wrong field types, out-of-range values, unrecognized schema versions)
    - Test: for any invalid JSON, the schema validator rejects with descriptive error messages
    - Minimum 100 iterations
    - **Validates: Requirements 2.7, 4.7, 30.4**

  - [ ] 2.9 SCHEMA-006: Implement schema versioning and migration scaffold
    - Add a `migrations` module to `crates/schema-types/` with a migration registry: `HashMap<(TypeName, OldVersion, NewVersion), MigrationFn>`
    - Implement version-check-on-load logic: read `schema_version`, if current → proceed, if older → apply migrations, if newer → reject with descriptive error
    - Write unit tests: create a v1 Pose, register a v1→v2 migration, verify migration applies; verify unrecognized future version is rejected
    - Also create the TS-side migration scaffold at `packages/web/src/schema/migrations.ts` — a parallel migration registry for browser-side localStorage migrations, matching the Rust registry's `(TypeName, FromVersion, ToVersion) → MigrationFn` pattern. This is a scaffold only; actual migrations are added as schema versions evolve.
    - _Requirements: 18.5, 18.6, 30.1, 30.2, 30.3, 30.4_

  - [ ]* 2.10 SCHEMA-006-PBT: Write property tests for schema migration preservation
    - **Property 18: Schema Migration Preserves Data**
    - For any valid data instance at version N, applying migration N→N+1 produces valid instance at N+1; all shared fields retain values
    - Minimum 100 iterations
    - **Validates: Requirements 30.2, 30.3**

- [ ] 3. Checkpoint — Contracts spine complete
  - Ensure all schema types compile, all property tests pass, schema generation produces valid TypeScript and JSON Schema artifacts, `just check-all` passes for the Rust workspace. Ask the user if questions arise.

---

### Phase 2 — Minimal Motion Engine (Single Move, One Camera Angle)

- [ ] 4. Phase 2 — Minimal Motion Engine
  - [ ] 4.1 RUST-001: Implement single-move pose interpolation (ginga only)
    - Create `crates/motion-core/src/lib.rs` with `MotionEngine` trait and `DefaultMotionEngine` implementation
    - Implement `pose_at(move_data, beat_offset)` using cubic Hermite spline interpolation between keyframes
    - Handle edge cases: beat_offset at exactly a keyframe, beat_offset at 0.0, beat_offset at duration_beats
    - Write unit tests with a hand-authored ginga move (3 keyframes): verify interpolated poses at known beat offsets
    - _Requirements: 3.1, 3.2, 3.9_

  - [ ]* 4.2 RUST-001-PBT: Write property tests for pose interpolation validity
    - **Property 5: Motion Engine Produces Valid Poses**
    - For any valid Move with ≥2 keyframes and any beat offset in [0, duration_beats], pose_at produces a Pose with exactly 17 joints, all with finite coordinates
    - Minimum 100 iterations
    - **Validates: Requirements 3.1, 3.2**

  - [ ] 4.3 RUST-002: Implement bone-length enforcement
    - Add bone-length constraint enforcement as a post-interpolation correction pass
    - Define canonical bone lengths for the 17-joint skeleton (16 bone segments)
    - After interpolation, rescale each bone to its canonical length while preserving joint angles
    - Write unit tests: verify bone lengths are within 0.001 tolerance after interpolation at various beat offsets
    - _Requirements: 3.3_

  - [ ]* 4.4 RUST-002-PBT: Write property tests for bone-length invariant
    - **Property 6: Bone-Length Invariant**
    - For any Pose produced by the Motion Engine, the Euclidean distance between every connected joint pair equals the canonical bone length within 0.001 tolerance
    - Minimum 100 iterations
    - **Validates: Requirements 3.3**

  - [ ] 4.5 RUST-003: Implement deterministic engine guarantee
    - Ensure MotionEngine has no internal mutable state, no randomness, no side effects
    - Write unit tests: call pose_at twice with identical inputs, assert bit-identical output
    - _Requirements: 3.4, 31.1_

  - [ ]* 4.6 RUST-003-PBT: Write property tests for engine determinism
    - **Property 7: Engine Determinism**
    - For any valid Move + beat offset, calling pose_at twice produces bit-identical output
    - Minimum 100 iterations
    - **Validates: Requirements 3.4, 31.1**

  - [ ] 4.7 RUST-004: Implement camera projection (side profile first)
    - Implement `project(pose, camera_angle)` for `CameraAngle::SideProfile` — the simplest 3D→2D projection
    - Return `ProjectedPose` with 17 2D coordinate pairs and connection list
    - Write unit tests: project a known pose, verify 2D coordinates are finite and in expected ranges
    - _Requirements: 3.8_

  - [ ]* 4.8 RUST-004-PBT: Write property tests for projection validity
    - **Property 5 (continued): Projection produces valid 2D coordinates**
    - For any valid Pose and any camera angle, project produces a ProjectedPose with 17 finite 2D coordinate pairs
    - Minimum 100 iterations
    - **Validates: Requirements 3.8**

- [ ] 5. Checkpoint — Minimal motion engine complete
  - Verify: single move interpolation works, bone lengths enforced, deterministic, side-profile projection works. `cargo test` passes for motion-core. Ask the user if questions arise.

---

### Phase 3 — Minimal Rhythm Engine (One Toque, Beat Clock)

- [ ] 6. Phase 3 — Minimal Rhythm Engine
  - [ ] 6.1 RUST-005: Implement beat-event generation for one toque
    - Create `crates/rhythm-core/src/lib.rs` with `RhythmEngine` trait and `DefaultRhythmEngine`
    - Implement `load_toque(toque)` with schema validation
    - Implement `beat_events(toque, tempo_bpm, beat_range)` producing `TimedBeatEvent` stream with wall-clock timestamps, instrument, note, accent, velocity, downbeat, and bar-boundary flags
    - Write unit tests with São Bento Grande Regional toque: verify beat events at known positions
    - _Requirements: 4.1, 4.3, 4.5, 4.6_

  - [ ] 6.2 RUST-006: Implement BeatClock timing math
    - Implement `BeatClock` struct with `beat_to_ms`, `ms_to_beat`, and `phase_fraction_to_ms` methods
    - Formula: `ms = (beat / tempo_bpm) * 60_000`
    - Write unit tests: verify round-trip beat→ms→beat, verify phase fraction translation
    - _Requirements: 4.3, 4.4, 9.9_

  - [ ]* 6.3 RUST-006-PBT: Write property tests for BeatClock timing math
    - **Property 11: Beat Clock Timing Math**
    - For any valid tempo and beat position B, `ms_to_beat(beat_to_ms(B)) == B` within 1e-9 tolerance
    - For any phase fraction F in [0.0, 1.0], `phase_fraction_to_ms(S, D, F) == beat_to_ms(S + F * D)`
    - Minimum 100 iterations
    - **Validates: Requirements 4.3, 4.4**

  - [ ]* 6.4 RUST-005-PBT: Write property tests for rhythm engine determinism
    - **Property 7 (continued): Rhythm Engine Determinism**
    - For any valid toque + tempo + beat range, calling beat_events twice produces identical output
    - Minimum 100 iterations
    - **Validates: Requirements 4.5, 31.1**

- [ ] 7. Checkpoint — Minimal rhythm engine complete
  - Verify: beat events generated for São Bento Grande Regional, BeatClock math correct, deterministic. `cargo test` passes for rhythm-core. Ask the user if questions arise.

---

### Phase 3.5 — Ginga-in-Terminal Proof (No UI Yet)

- [ ] 7.5 Phase 3.5 — Ginga-in-Terminal Proof
  - [ ] 7.5.1 RUST-006B: Implement canonical terminal proof for ginga + toque
    - Add `crates/cli-pose-at-beat/src/main.rs` — accepts a Move JSON file and beat offset, outputs the canonical Pose JSON for that beat
    - Add `just ginga-terminal` command that prints São Bento Grande Regional beat events and ginga poses at representative beat offsets
    - Use only Rust reference CLIs and hand-authored JSON fixtures; no React, Hono, browser, audio, or renderer dependency
    - Verify: console output shows beat events and pose values at the expected timestamps; this proves schema → motion → rhythm before UI work begins
    - _Requirements: 3.1, 3.4, 4.3, 4.5, 19.1, 19.3_

- [ ] 7.6 Checkpoint — Terminal proof complete
  - Verify: `just ginga-terminal` runs from a fresh clone after bootstrap, and its output is deterministic across two runs. This checkpoint blocks UI work.

---

### Phase 4 — Minimal Playback Loop (One View, Play/Pause, Basic Audio)

- [ ] 8. Phase 4 — Minimal Playback Loop
  - [ ] 8.1 RUST-007: Implement Rust CLI commands for validation, pose_at, project, timeline
    - These are the reference implementations that TS engine ports are golden-tested against. No WASM in MVP.
    - Create `crates/cli-validate/src/main.rs` — accepts any content JSON file path or stdin, validates against schema, outputs validation result JSON
    - Create `crates/cli-timeline/src/main.rs` — accepts sequence JSON + toque JSON + tempo, outputs beat-event stream JSON
    - Create `crates/cli-project/src/main.rs` — accepts pose JSON + camera angle, outputs projected 2D pose JSON
    - All CLIs: JSON stdin/file → JSON stdout, exit codes (0=success, 1=validation error, 2=runtime error)
    - Write golden-output tests for each CLI: known input → expected output diff
    - _Requirements: 19.1, 19.3, 19.4, 19.5_

  - [ ]* 8.2 RUST-007-PBT: Write property tests for Rust CLI golden-output equivalence
    - **Property 19: Rust CLI Golden-Output Equivalence**
    - For any valid input to a Rust CLI command, the output is deterministic and matches the golden reference
    - Minimum 100 iterations
    - **Validates: Requirements 19.1, 31.1**

  - [ ] 8.3 UI-000: Create SystemStatus zustand store and WarningsPanel component
    - Create `packages/web/src/stores/systemStatus.ts` — a zustand store implementing the `SystemStatus` design (§13): holds an array of active warnings, each with `kind`, `message`, `severity`, `source`, and `timestamp`. Provides `addWarning`, `removeWarning`, `clearWarnings` actions. Warning kinds include: `parser_low_confidence`, `missing_animation`, `audio_gap`, `carybe_perf_degraded`, `carybe_unavailable`, `provider_unavailable`, `schema_version_unknown`, `conflict_set_unresolved`.
    - Create `packages/web/src/components/WarningsPanel/WarningsPanel.tsx` — renders all active warnings from the SystemStatus store. Displays warning severity with appropriate visual treatment. Collapsible panel, always accessible from the main layout.
    - Write vitest tests: adding a warning updates the store, removing clears it, WarningsPanel renders warnings from store
    - _Requirements: 26.1, 26.2, 26.3, 26.4_

  - [ ] 8.4 UI-001: Create React app scaffold with TS engine ports
    - Initialize `packages/web/` with React + TypeScript + Vite
    - Create TS engine ports: `packages/web/src/engine/motion.ts` and `packages/web/src/engine/rhythm.ts` that implement the same math as Rust core
    - Golden-test TS engine ports against Rust CLI output (cli-project, cli-timeline, cli-pose-at-beat) to ensure identical results within the design tolerance (1e-6 absolute / 1e-9 relative)
    - Import generated TypeScript types from `packages/web/src/types/generated/`
    - Verify: app loads in browser, TS engine ports produce correct output matching Rust CLI golden fixtures
    - _Requirements: 3.9, 31.1_

  - [ ] 8.5 UI-002: Implement Stick Figure Renderer (single view, side profile)
    - Create `packages/web/src/renderers/types.ts` with `Renderer` interface from design
    - Create `packages/web/src/renderers/StickFigureRenderer.ts` implementing the interface
    - Render projected poses on Canvas 2D: variable line thickness per body region, rounded joint markers, earth-tone color palette (terreiro clay, berimbau wood, smoke charcoal, aged paper), ground plane shadow line
    - Single camera angle (side profile) for now
    - Write vitest unit tests: renderer initializes, renders a known ProjectedPose without errors
    - _Requirements: 20.1, 20.4, 20.5, 20.6_

  - [ ] 8.6 PLAYBACK-001: Implement PlaybackEngine with single Canvas subscriber
    - Create `packages/web/src/playback/PlaybackEngine.ts` with subscriber pattern from design
    - Implement play/pause using `requestAnimationFrame` loop
    - On each frame: read wall-clock time → translate to beat via BeatClock (from TS engine port) → notify subscribers
    - Create `packages/web/src/engine/BeatClock.ts` implementing BeatClock timing math in TypeScript
    - Wire PlaybackEngine → StickFigureRenderer: on beat update, compute pose via TS engine port `poseAt` + `project`, call `renderFrame`
    - Write vitest tests: PlaybackEngine emits beat updates, pause freezes state
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.7, 9.8, 9.9_

  - [ ] 8.7 UI-003: Implement basic audio synthesis (atabaque only)
    - Create `packages/web/src/audio/types.ts` with `AudioBackend` interface from design
    - Create `packages/web/src/audio/SynthAudioBackend.ts` implementing the interface
    - Implement atabaque synthesis: open tone (110 Hz sine + noise + bandpass + medium decay), slap (200 Hz + noise + highpass + short decay), bass (60 Hz + lowpass + long decay), muted (80 Hz + noise + lowpass + very short decay)
    - Schedule beat events using `AudioContext.currentTime` with 100ms pre-scheduling
    - Wire as PlaybackEngine subscriber: on beat update, schedule upcoming beat events
    - Write vitest tests: AudioBackend initializes, schedules events without errors
    - _Requirements: 5.1, 5.3, 5.5, 5.8, 5.11_

  - [ ] 8.8 UI-004: Create minimal playback UI — single view + play/pause button
    - Create `packages/web/src/components/PlaybackControls/` with play/pause button
    - Create a minimal page layout: one Canvas view (side profile) + play/pause control
    - Load a hardcoded ginga move + São Bento Grande Regional toque for testing
    - Wire: play button → PlaybackEngine.play() → renderer updates + audio plays
    - Verify in browser: pressing play shows animated ginga with atabaque rhythm
    - _Requirements: 9.2, 9.3, 9.4_

  - 🔴 **HUMAN CHECKPOINT: First audio playback with atabaque rhythm**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: atabaque sounds authentic, timing feels right, animation is smooth, visual aesthetic matches Bahia-minimalist direction.
    - _Requirements: 32.15, 32.17, 25b.1_

- [ ] 9. Checkpoint — Minimal playback loop complete
  - Verify: TS engine ports produce correct output golden-tested against Rust CLIs, stick figure renders on Canvas, PlaybackEngine drives animation + audio in sync, play/pause works. Ask the user if questions arise.

---

### Phase 5 — Minimal Parser Loop (Prompt → Structured Sequence)

- [ ] 10. Phase 5 — Minimal Parser Loop
  - [ ] 10.1 CONTENT-001: Seed minimal ontology (5–10 moves for parser bootstrap)
    - Create `content/ontology/` JSON files for 5–10 core moves: ginga, armada, meia_lua_de_compasso, esquiva_lateral, au, queixada, bencao, negativa, role, cocorinha
    - Each file conforms to OntologyEntry schema with canonical name, display names (Portuguese + English), aliases, category, style tags, default duration, lineage tags, review_status: "builder_validated"
    - Validate all files against JSON Schema using `cli-validate` (or cargo test)
    - _Requirements: 2.1, 2.4, 2.6, 2.10, 33.3_

  - [ ] 10.2 CONTENT-002: Author first animated move (ginga) with keyframe data
    - Create `content/moves/ginga_basic.json` with hand-authored keyframe data: 3–4 keyframes covering the ginga cycle (left base → center → right base → center)
    - Create `content/poses/base_ginga_left.json` and `base_ginga_right.json` as foundational poses
    - Validate against Move schema
    - Verify: `pose_at_beat` via Rust tests produces valid poses for ginga at various beat offsets
    - _Requirements: 3.1, 3.2, 33.1_

  - [ ] 10.3 CONTENT-003: Author first toque (São Bento Grande Regional)
    - Create `content/toques/sao_bento_grande_regional.json` with per-instrument patterns for berimbau (dobrão, solta, presa, caxixi), atabaque (open, slap, bass, muted), and pandeiro (open, slap, thumb)
    - Set tempo range (min: 60, default: 80, max: 120 BPM), meter (4/4), lineage (Regional)
    - Validate against Toque schema
    - _Requirements: 4.1, 4.2, 33.2_

  - 🔴 **HUMAN CHECKPOINT: Ontology content validation**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: move names are correct for their school, aliases are accurate, toque pattern is musically correct, keyframe data for ginga looks reasonable.
    - _Requirements: 32.15, 32.17_

  - [ ] 10.4 PARSER-001: Implement TypeScript backend scaffold (Hono + zod schemas)
    - Create `apps/api/src/main.ts` with Hono app entry point
    - Create `apps/api/src/parser/zodSchemas.ts` plus generated schema output under `apps/api/src/schemas/generated/`, matching Rust-defined Sequence schema (ParseRequest, ParseResponse, MoveRef, AlternativeMove, etc.)
    - Create `apps/api/src/routes/parse.ts` with `POST /parse` endpoint stub returning 501
    - Create `apps/api/src/routes/health.ts` with `GET /health` endpoint
    - Create `apps/api/src/routes/ontology.ts` with `GET /ontology` endpoint — returns the full ontology catalog as JSON (consumed by the frontend glossary and parser bootstrap). This endpoint loads from the ontology files seeded in CONTENT-001.
    - Write vitest tests: health endpoint returns 200, parse endpoint accepts valid request body, ontology endpoint returns valid JSON array
    - _Requirements: 6.7, 6.9_

  - [ ] 10.5 PARSER-002: Implement ontology loader with alias resolution and fuzzy matching
    - Create `apps/api/src/ontology/loader.ts` — load ontology JSON files from disk, validate against schema
    - Create `apps/api/src/ontology/resolver.ts` — alias lookup (exact match), fuzzy match (Levenshtein distance), ranked suggestions for not-found tokens
    - Write vitest tests: exact alias resolves to canonical ID, fuzzy match returns ranked suggestions, not-found returns empty with suggestions
    - _Requirements: 2.2, 2.3, 2.6, 2.7, 2.8_

  - [ ]* 10.6 PARSER-002-PBT: Write property tests for ontology alias resolution
    - **Property 2: Ontology Alias Resolution**
    - For any OntologyEntry with aliases, looking up any alias resolves to the canonical ID; looking up the canonical name also resolves
    - **Property 3: Ontology Fuzzy Match Ranking**
    - For any non-matching string, fuzzy suggestions are ranked by edit distance (closest first)
    - Minimum 100 iterations each
    - **Validates: Requirements 2.2, 2.3**

  - [ ] 10.7 PARSER-003: Implement LLM-backed parser with Hono + Ollama HTTP + zod
    - Create `apps/api/src/parser/provider.ts` with abstract `LLMProvider` class and `OllamaProvider` implementation using Ollama HTTP API
    - Create `apps/api/src/parser/parser.ts` — pre-processing (normalize, split on delimiters), alias resolution pass, LLM structured output via Ollama HTTP + zod validation, post-processing (validate against Sequence schema, flag low-confidence tokens, preserve unresolved spans)
    - Wire into `POST /parse` route
    - Handle edge cases: empty prompt → 400, LLM unavailable → 503 within 5 seconds, LLM invalid output → retry up to 3 times
    - Write vitest tests: empty prompt returns 400, valid prompt returns structured sequence, mock LLM unavailable returns 503
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8, 6.10, 6.11_

  - [ ]* 10.8 PARSER-003-PBT: Write property tests for parser confidence and span preservation
    - **Property 12: Parser Confidence Threshold Flagging**
    - Every move token with confidence < 0.7 is flagged as ambiguous; every token with confidence >= 0.7 is not flagged
    - **Property 14: Parser Unresolved Span Preservation**
    - The union of resolved move spans and unresolved spans covers all non-whitespace content of the original prompt
    - Minimum 100 iterations each
    - **Validates: Requirements 6.3, 6.6**

  - [ ]* 10.9 PARSER-003-PBT-2: Write property tests for parser delimiter handling
    - **Property 13: Parser Delimiter and Modifier Handling**
    - For any prompt constructed from valid ontology names joined by supported delimiters and decorated with modifiers, the parser produces at least as many move tokens as distinct move names
    - Minimum 100 iterations
    - **Validates: Requirements 6.5**

  - [ ] 10.10 PARSER-004: Wire frontend to parser API — prompt input → parsed chip display
    - Create `packages/web/src/components/PromptInput/` — text area for freeform prompt, submit button
    - On submit: POST to `/parse`, receive structured sequence
    - Display parsed moves as a simple list (chip strip comes in Phase 6)
    - Show confidence scores, flag low-confidence tokens with warning color
    - Verify in browser: type "ginga armada esquiva lateral", see parsed sequence with move names and confidence
    - _Requirements: 6.1, 26.1_

- [ ] 11. Checkpoint — Minimal parser loop complete
  - Verify: type a prompt → get parsed sequence → see moves listed in UI. Parser handles aliases, flags low confidence, preserves unresolved spans. Ask the user if questions arise.

---

### Phase 6 — Editor Correction Loop (Chip Strip, Drag-Drop, Live Preview)

- [ ] 12. Phase 6 — Editor Correction Loop
  - [ ] 12.1 UI-005: Implement chip strip display from parsed sequence
    - Create `packages/web/src/components/SequenceEditor/MoveChip.tsx` — displays move canonical name + confidence indicator (color-coded: green ≥0.8, yellow 0.7–0.8, orange <0.7)
    - Create `packages/web/src/components/SequenceEditor/ChipStrip.tsx` — horizontal strip of MoveChips from parsed sequence
    - Show original prompt text above the chip strip for reference
    - _Requirements: 7.1, 7.9, 26.1_

  - [ ] 12.2 UI-006: Implement drag-and-drop reorder for chips
    - Add drag-and-drop to ChipStrip using a lightweight DnD library (e.g., @dnd-kit)
    - On reorder: update underlying sequence data immediately
    - Record reorder in edit history
    - Write vitest tests: reorder updates sequence, edit history records the action
    - _Requirements: 7.2, 7.10, 32.1_

  - [ ] 12.3 UI-007: Implement Move Preview — inline animated rendering on chip click
    - Create `packages/web/src/components/SequenceEditor/MovePreview.tsx` — small Canvas rendering a single move animation
    - On MoveChip click: compute poses for that move via TS engine port `poseAt` + `project`, render with StickFigureRenderer in a preview panel
    - Loop the animation continuously while chip is selected
    - Display move canonical name and duration in beats alongside animation
    - Target: 30 fps rendering
    - _Requirements: 7.3, 24.1, 24.2, 24.3, 24.6, 24.7_

  - [ ] 12.4 UI-008: Implement alternatives dropdown with live preview switching
    - On MoveChip, add alternatives dropdown showing parser alternatives + full ontology search
    - Each alternative shows a Move_Preview that updates as user navigates
    - On swap: update sequence data, update Move_Preview within 500ms, record in edit history
    - _Requirements: 7.4, 7.5, 24.4, 24.5, 32.1_

  - [ ] 12.5 UI-009: Implement chip delete and insert
    - Add delete button on each MoveChip
    - Add insert affordance between chips — opens ontology search to pick a move
    - Record all edits in edit history
    - _Requirements: 7.6, 7.7, 7.10_

  - [ ] 12.6 UI-010: Wire editor changes to full-sequence playback preview
    - After any edit (reorder, swap, delete, insert), recompute the full sequence timeline via TS engine port
    - Update PlaybackEngine with new sequence data
    - Playback reflects changes without re-submitting to parser
    - _Requirements: 7.8_

  - [ ] 12.7 UI-011: Implement no-silent-fallback indicators in editor
    - Low-confidence chips: warning color + confidence tooltip
    - Unanimated moves: placeholder silhouette + "no animation yet" badge
    - Conflict sets: conflict indicator on chip + "pick your school's version" dropdown
    - _Requirements: 26.1, 26.2, 26.5, 26.7_

  - 🔴 **HUMAN CHECKPOINT: First successful end-to-end parse → edit → play loop**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: type a messy prompt, see parsed chips, click to preview, swap alternatives, reorder, play the sequence. UX-2 interactive review.
    - _Requirements: 32.15, 32.17, 25b.6_

- [ ] 13. Checkpoint — Editor correction loop complete
  - Verify: full parse → chip strip → drag-drop → preview → alternatives → play loop works. Edit history is tracked. No-silent-fallback indicators visible. Ask the user if questions arise.

---

### Phase 7 — Persistence + Notes (Library Save/Load, Notes Mode)

- [ ] 14. Phase 7 — Persistence + Notes
  - [ ] 14.1 STORAGE-001: Implement Storage Backend interface and local JSON implementation
    - Create `apps/api/src/storage/backend.ts` with abstract `StorageBackend` interface (save, load, list, delete, search, exportAll, importArchive)
    - Create `apps/api/src/storage/localJson.ts` with `LocalJsonStorageBackend` — flat JSON files on disk, one file per entry
    - Implement atomic save: write to temp file, then rename
    - Entry types: "sequences", "ontology", "moves", "toques", "session_notes"
    - Write vitest tests: save/load round-trip, list returns saved entries, delete removes entry, atomic save survives simulated interruption
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5_

  - [ ]* 14.2 STORAGE-001-PBT: Write property tests for storage atomic save and round-trip
    - **Property 16: Storage Atomic Save Integrity**
    - If save is interrupted after partial write, previously stored data remains intact
    - **Property 17: Storage Export/Import Round-Trip**
    - Export all entries → import into empty backend → entries are identical to originals
    - Minimum 100 iterations each
    - **Validates: Requirements 13.5, 13.6, 13.7**

  - [ ] 14.3 STORAGE-002: Implement library API endpoints (save, load, list, search, delete)
    - Create `apps/api/src/routes/library.ts` with Hono route handlers:
      - `POST /library` — save a LibraryEntry
      - `GET /library` — list all entries (with optional tag/move/toque/mode filters)
      - `GET /library/{id}` — load a single entry
      - `PUT /library/{id}` — update an entry
      - `DELETE /library/{id}` — delete an entry
      - `GET /library/search?q=` — search by tag, move name, toque, mode
    - Also implement session_notes storage path: `library/session_notes/` with CRUD operations (save, load, list, delete) for standalone `SessionNote` entries not tied to a specific sequence (per Req 12.4 and design §11 entry types). Wire into the library route or a dedicated `/session-notes` route.
    - Validate all inputs against LibraryEntry / SessionNote schema using zod; reject invalid with descriptive errors
    - Write vitest tests: full CRUD cycle, search by tag, schema validation on load, session_notes CRUD
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5, 11.6, 11.7, 12.4_

  - [ ] 14.4 STORAGE-003: Implement bulk export/import (zip of JSON files)
    - Add `POST /library/export` Hono route — returns zip archive of all LibraryEntries
    - Add `POST /library/import` Hono route — accepts zip archive, imports entries
    - Write vitest tests: export → import round-trip produces identical entries
    - _Requirements: 13.6, 13.7_

  - [ ] 14.5 UI-012: Implement library save/load UI
    - Create `packages/web/src/components/Library/` with:
      - Save dialog: name, tags, notes input fields + save button
      - Library list view: shows saved sequences with name, tags, toque, mode, date
      - Search/filter bar: filter by tag, move, toque, mode
    - On save: POST to `/library` with current sequence + editor state + original prompt + edit history
    - On load: GET from `/library/{id}`, load into PlaybackEngine + SequenceEditor
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 11.5_

  - [ ] 14.6 UI-013: Implement Notes Mode
    - Create `packages/web/src/components/NotesMode/` with:
      - Freeform text area for notes attached to current sequence
      - Solo notes (1P) and jogo notes (2P with per-player annotations) support
      - Timestamped notes: click "add note at current beat" to annotate specific moments
      - Session-level notes not tied to a specific sequence
    - Notes displayed alongside sequence in editor/playback views, not obstructing animation
    - Notes persisted as part of LibraryEntry JSON
    - Notes preserved across sequence edits
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7_

- [ ] 15. Checkpoint — Persistence + notes complete
  - Verify: save a sequence with notes → close → reopen → load from library → sequence + notes intact. Search/filter works. Atomic saves work. Ask the user if questions arise.

---

### Phase 8 — Full View Grid + Export

- [ ] 16. Phase 8 — Full View Grid + Export
  - [ ] 16.1 RUST-008: Implement remaining camera projections (mirror, OTS, overhead)
    - Add `CameraAngle::Mirror`, `CameraAngle::OverTheShoulder`, `CameraAngle::Overhead` projection implementations to motion-core
    - Mirror view: front-facing with horizontal flip
    - OTS: third-person behind-and-above perspective
    - Overhead: bird's-eye floor view
    - Write unit tests for each projection with known poses
    - _Requirements: 3.8, 10.1, 10.2, 10.3_

  - [ ] 16.2 RUST-009: Implement sequence concatenation with exit-to-entry blending
    - Implement `sequence_poses(moves, beat_range, sample_rate)` — concatenate moves respecting durations, blend exit→entry poses over 0.25 beat window with linear interpolation + bone-length correction
    - Write unit tests: two-move sequence produces continuous poses across boundary
    - _Requirements: 3.5_

  - [ ]* 16.3 RUST-009-PBT: Write property tests for sequence boundary continuity
    - **Property 8: Sequence Boundary Continuity**
    - At the boundary between move N and N+1, joint positions lie within the convex hull of the two endpoint poses (within bone-length correction tolerance)
    - Minimum 100 iterations
    - **Validates: Requirements 3.5**

  - [ ] 16.4 UI-014: Implement View Grid — solo mode (3 views) and jogo mode (2×2)
    - Create `packages/web/src/components/ViewGrid/ViewGrid.tsx`
    - Solo mode: 3 Canvas views in horizontal strip (Mirror, OTS, Side Profile)
    - Jogo mode: 4 Canvas views in 2×2 grid (Side, Overhead, P1 OTS, P2 OTS)
    - All views share the same BeatClock position from PlaybackEngine
    - Dynamic resize to fit browser viewport while maintaining aspect ratios
    - _Requirements: 10.1, 10.2, 10.3, 10.4, 10.6, 10.7_

  - [ ] 16.5 UI-015: Implement render style switching
    - Add style-switch toggle in View Grid (Stick Figure / Carybé — Carybé disabled until stretch phase)
    - On switch: update all views within 500ms, playback continues without interruption
    - Persist last-selected style across sessions (localStorage)
    - _Requirements: 23.1, 23.2, 23.3, 23.4_

  - 🔴 **HUMAN CHECKPOINT: First multi-view rendering**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: all 3 solo views render correctly, angles are useful for studying technique, views are in lockstep, aesthetic matches Bahia-minimalist direction. UX-3 visual trust review.
    - _Requirements: 32.15, 32.17, 25b.1_

  - [ ] 16.6 UI-016: Complete audio synthesis — berimbau + pandeiro + two playback modes
    - Add berimbau synthesis: dobrão (220 Hz sine + bandpass + decay), solta (330 Hz), presa (440 Hz + muted), caxixi (white noise + highpass)
    - Add pandeiro synthesis: open (noise + bandpass + ring), slap (noise + highpass), thumb roll (rapid noise bursts + tremolo)
    - Implement two playback contexts: drill mode (atabaque prominent) and sequence/jogo mode (berimbau leads)
    - Add per-instrument mute/unmute and volume controls
    - Add sample bank interface for future real-sample replacement
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.6, 5.7, 5.13, 5.14_

  - 🔴 **HUMAN CHECKPOINT: First audio playback with all three instruments**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: berimbau sounds distinguishable (dobrão/solta/presa), atabaque strokes are distinct, pandeiro adds texture, drill mode vs. jogo mode feel different, overall bateria feels authentic enough for practice.
    - _Requirements: 32.15, 32.17, 5.1, 5.4_

  - [ ] 16.7 PLAYBACK-002: Implement scrub-to-beat and audio sync tuning
    - Add scrub control (timeline slider) to PlaybackControls
    - On scrub: update BeatClock, notify all subscribers within 33ms, re-sync audio to new position within one beat event
    - Tune audio-visual sync to <10ms tolerance
    - _Requirements: 9.5, 9.6, 5.8, 5.10_

  - [ ] 16.8 EXPORT-001: Implement offline audio rendering
    - Add `renderOffline(events, durationMs)` to AudioBackend using `OfflineAudioContext`
    - Produce AudioBuffer synchronized to the same BeatClock used during interactive playback
    - Encode AudioBuffer to WAV for ffmpeg muxing
    - Write vitest tests: offline render produces non-empty AudioBuffer of expected duration
    - _Requirements: 5.12, 14.1_

  - [ ] 16.9 EXPORT-002: Implement frame rendering + ffmpeg mux to mp4
    - Create `apps/api/src/routes/export.ts` with `POST /export` Hono route handler
    - Export pipeline: compute timeline via Rust CLI → generate projected poses → render frames (headless Canvas or frontend-rendered) → render audio offline → mux with ffmpeg → return file
    - Support single-view and multi-view grid layout export
    - Add progress indicator and error reporting (ffmpeg not found → clear install instructions)
    - _Requirements: 14.1, 14.3, 14.4, 14.5, 14.7, 14.8, 14.9, 14.10_

  - [ ] 16.10 EXPORT-003: Implement GIF export + separate audio file
    - Add GIF export option: render frames → encode as animated GIF (no embedded audio)
    - When exporting as GIF, offer separate audio file download alongside
    - _Requirements: 14.2_

  - [ ] 16.11 UI-017: Implement export dialog UI
    - Create `packages/web/src/components/ExportDialog/` with:
      - Format selection: mp4 / gif
      - Camera angle selection: checkboxes for which views to include
      - Grid layout arrangement (defaults provided, reorderable)
      - Render style selection (stick figure / Carybé)
      - Progress indicator during export
      - Error display with descriptive messages
    - _Requirements: 14.3, 14.4, 14.5, 14.6, 14.7_

  - 🔴 **HUMAN CHECKPOINT: First export of a clip**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: exported mp4 plays correctly, audio is in sync, multi-view layout looks good, file size is reasonable, export completes within 60 seconds for a 30-second clip.
    - _Requirements: 32.15, 32.17_

  - 🔴 **HUMAN CHECKPOINT: UX-4 — Full correction workflow review**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must complete the full loop: type a messy prompt → inspect low-confidence chips → preview alternatives → swap/reorder → replay across multiple views → save with notes → export a clip. If this feels awkward, the slice is not done.
    - _Requirements: 25b.6, 32.17_

- [ ] 17. Checkpoint — Full view grid + export complete
  - Verify: multi-view rendering works, all instruments play, export produces valid mp4/gif, full parse→edit→play→export loop works end-to-end. Ask the user if questions arise.

---

### Phase 9 — Glossary + Suggestions

- [ ] 18. Phase 9 — Glossary + Suggestions
  - [ ] 18.1 UI-018: Implement Move Library Glossary — list view with metadata
    - Create `packages/web/src/components/MoveGlossary/GlossaryList.tsx` — browsable list of every OntologyEntry
    - Each row displays: canonical name, display names (Portuguese + English), aliases, category badge, style tags, duration in beats, review status badge (`auto-extracted` / `builder-validated`), school-specific notes (truncated)
    - Fetch ontology data from backend `GET /ontology` endpoint (create if not exists: `apps/api/src/routes/ontology.ts` with `GET /ontology` returning all OntologyEntry JSON files from `content/ontology/`)
    - Show animation coverage indicator per move: green dot = has animation data, grey dot + "no animation yet" badge = known but unanimated
    - _Requirements: 15.1, 15.3, 2.9_

  - [ ] 18.2 UI-019: Implement glossary animated preview per move
    - Create `packages/web/src/components/MoveGlossary/GlossaryPreview.tsx` — reuses `MovePreview` component from SequenceEditor
    - When a move with animation data is selected, show looping animated rendering using active Renderer (StickFigureRenderer) at side-profile camera angle
    - For unanimated moves: show placeholder silhouette with "no animation yet" text
    - Preview plays at 30 fps, loops continuously while selected
    - _Requirements: 15.2, 15.3, 24.1, 24.3_

  - [ ] 18.3 UI-020: Implement glossary filtering and search
    - Add category filter bar: Ataque, Esquiva, Floreio, Ginga, Queda, Transição (toggle buttons)
    - Add animation coverage filter: All / Animated / Not Yet Animated
    - Add text search input: searches across canonical name, aliases, display names (Portuguese + English)
    - Filter and search are combinable (AND logic)
    - _Requirements: 15.4, 15.5_

  - [ ] 18.4 UI-021: Implement glossary detail view
    - Create `packages/web/src/components/MoveGlossary/GlossaryDetail.tsx` — full detail panel for a selected move
    - Shows: all metadata fields, looping animated rendering (if available), related moves (counters, common pairings from OntologyEntry), conflict sets with source provenance, illustration references from ingested books (if available, otherwise omit section)
    - Accessible as standalone page/route (`/glossary`) and inline from SequenceEditor when inserting/swapping moves
    - _Requirements: 15.6, 15.7, 15.8_

  - [ ] 18.5 UI-022: Wire glossary into SequenceEditor for insert/swap
    - When user clicks "insert move" between chips or opens alternatives dropdown, show glossary search inline
    - User can browse/search/filter the glossary to find the right move, then click to insert or swap
    - Selected move shows MovePreview before confirming
    - _Requirements: 15.8, 7.7, 7.4_

  - 🔴 **HUMAN CHECKPOINT: Glossary UX review**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: glossary is browsable, search works, animated previews are correct, unanimated moves show honest placeholders, detail view is useful for studying moves, inline glossary from editor feels natural. UX-3 visual trust review.
    - _Requirements: 32.17, 25b.1, 25b.3_

  - [ ] 18.6 PARSER-005: Implement Suggestion Engine — heuristic MVP
    - Create `apps/api/src/suggestion/engine.ts` with abstract `SuggestionEngine` class and `HeuristicSuggestionEngine` implementation
    - Heuristic algorithm: (1) filter by exit-pose → entry-pose compatibility (Euclidean distance between exit joints and entry joints below configurable threshold), (2) rank by category transition rules (ataque → esquiva is common, ginga → ataque is common, etc.), (3) boost moves frequently seen after the preceding move in the saved library corpus
    - Return ranked list of `SuggestionPayload` objects: move_id, confidence, rationale string, has_animation flag
    - Create `apps/api/src/routes/suggest.ts` with `POST /suggest` Hono route accepting partial sequence → returning ranked suggestions
    - Handle edge cases: empty sequence → return most common starting moves, no library corpus → use only ontology-based rules, suggestion engine unavailable → return empty list
    - Write vitest tests: known sequence produces expected suggestions, empty sequence returns starting moves, graceful degradation when no corpus
    - _Requirements: 8.1, 8.2, 8.5, 8.6, 8.7_

  - [ ]* 18.7 PARSER-005-PBT: Write property tests for suggestion ranking and pose compatibility
    - **Property 15: Suggestion Ranking and Pose Compatibility**
    - For any partial sequence of ≥1 moves, suggestions are ranked by confidence descending; for any suggested move, entry pose is compatible with preceding move's exit pose (joint distance below threshold)
    - Minimum 100 iterations
    - **Validates: Requirements 8.1, 8.5**

  - [ ] 18.8 UI-023: Implement Suggestion Slots in SequenceEditor
    - Add Suggestion_Slot after the last MoveChip (MVP core): shows top-ranked suggestion with small MovePreview
    - On click: expand to show full ranked list with MovePreview for each suggestion on hover/select
    - Accept suggestion: insert into sequence, update PlaybackEngine
    - Dismiss suggestion: collapse slot
    - When SuggestionEngine returns empty: show empty slot without errors
    - _Requirements: 8.3, 8.4, 8.7, 25.1, 25.2, 25.3, 25.4_

- [ ] 19. Checkpoint — Glossary + suggestions complete
  - Verify: glossary is browsable with animated previews, search/filter works, inline glossary from editor works, suggestion slots appear after last chip, suggestions are contextually relevant. Ask the user if questions arise.

---

### Phase 10 — Eval Harness + Content Baseline

- [ ] 20. Phase 10 — Eval Harness + Content Baseline
  - [ ] 20.1 EVAL-001: Implement eval harness corpus format and loader
    - Create `apps/api/src/eval/corpus.ts` — load gold-standard corpus from `content/eval/corpus.json`
    - Corpus format: `{ "corpus_version": "1.0.0", "entries": [ { "id": "eval-001", "prompt": "...", "expected_sequence": { "mode": "solo", "p1_moves": [...] }, "source": "class_notes_...", "difficulty": "easy|medium|hard", "tags": [...] } ] }`
    - Validate each expected_sequence against Sequence schema on load; reject malformed entries with descriptive errors
    - Write vitest tests: valid corpus loads, invalid entry rejected with error, empty corpus handled gracefully
    - _Requirements: 17.1, 17.6_

  - [ ] 20.2 EVAL-002: Implement eval runner with accuracy metrics
    - Create `apps/api/src/eval/runner.ts` — submit each corpus prompt to Parser, compare returned sequence against expected
    - Compute metrics: per-move accuracy (correct token match), sequence-level accuracy (all tokens correct), alias resolution accuracy, confidence-weighted score (penalizes overconfident wrong answers), confidence calibration (correlation between predicted confidence and actual correctness)
    - Output summary report JSON: aggregate metrics + per-prompt breakdown of mismatches
    - _Requirements: 17.2, 17.3, 17.4_

  - [ ] 20.3 EVAL-003: Implement regression tracking and CLI command
    - Store each eval run result as timestamped JSON in `content/eval/results/` with: timestamp, model version, ontology version, aggregate metrics, per-prompt results
    - Compare current run against previous run; flag regressions (accuracy drops > 2%)
    - Create `apps/api/src/cli/evalParse.ts` CLI command via commander: `npx tsx src/cli/evalParse.ts [--corpus PATH] [--threshold 0.8]`
    - Exit code 0 if accuracy above threshold, exit code 1 if below or regression detected
    - Wire into `just eval-parse` command
    - Write vitest tests: regression detection works, CLI exits with correct codes
    - _Requirements: 17.5, 17.7, 17.8, 19.2, 19.4_

  - [ ] 20.4 CONTENT-004: Seed eval corpus with 20+ labeled prompts
    - Create `content/eval/corpus.json` with ≥20 labeled prompt-expected pairs
    - Source prompts from realistic class note patterns: clean prompts ("ginga armada esquiva lateral au ginga"), messy prompts ("ginga, armada then esquiva lat. → au → ginga"), Portuguese-heavy prompts ("ginga meia lua de compasso negativa rolê"), modifier prompts ("ginga 3x, armada same leg, esquiva"), jogo prompts ("P1: ginga armada / P2: ginga esquiva lateral")
    - Include difficulty tags: easy (clean, common moves), medium (aliases, modifiers), hard (messy shorthand, rare moves, jogo)
    - Validate all expected sequences against Sequence schema
    - _Requirements: 17.1, 33.4_

  - [ ] 20.5 CONTENT-005: Scale ontology to full school vocabulary (100–150 moves)
    - Expand `content/ontology/` from the initial 5–10 moves to the builder's full school vocabulary
    - Each OntologyEntry: canonical name, display names (Portuguese + English), all known aliases and misspellings, category, style tags, default duration, lineage tags, interaction role, region tags, school notes, review_status: "builder_validated", has_animation: false (for most — only the animated subset gets true)
    - Validate all files against OntologyEntry JSON Schema
    - _Requirements: 2.1, 2.4, 2.10, 33.3_

  - 🔴 **HUMAN CHECKPOINT: Full ontology content validation**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must review every ontology entry: correct canonical names, correct aliases for their school, correct categories, correct lineage tags, correct Portuguese/English display names. This is the semantic authority gate — no ontology entry ships without builder sign-off.
    - _Requirements: 32.17, 2.1_

  - [ ] 20.6 CONTENT-006: Author 10–15 animated moves with keyframe data
    - Using the Authoring Tool (Req 16, built in Phase 11) or by hand-authoring JSON:
    - Create `content/moves/` JSON files for 10–15 core moves: ginga (basic + variations), armada, meia_lua_de_compasso, esquiva_lateral, au, queixada, bencao, negativa, role, cocorinha, martelo, rasteira, macaco, ponte
    - Each move: 3–6 keyframes covering the full motion cycle, entry pose, exit pose, interaction windows where applicable, duration in beats
    - Create corresponding foundational poses in `content/poses/` as needed
    - Validate all files against Move schema
    - _Requirements: 3.1, 3.2, 33.1_

  - 🔴 **HUMAN CHECKPOINT: Animated move verification — ALL camera angles**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. **For EACH of the 10–15 animated moves**, the builder must verify the animation from ALL four camera angles (mirror, over-the-shoulder, side profile, overhead). Check: body positions are correct, timing feels right, transitions are smooth, entry/exit poses connect naturally. Builder tags each verified move with any additional aliases discovered during review. **No move ships to the glossary without human sign-off from all angles.**
    - _Requirements: 32.17, 33.1_

  - [ ] 20.7 CONTENT-007: Author remaining three toques
    - Create `content/toques/angola.json` — Angola toque with per-instrument patterns, tempo range (min: 40, default: 60, max: 80 BPM), meter, lineage: Angola
    - Create `content/toques/sao_bento_pequeno.json` — São Bento Pequeno with per-instrument patterns, tempo range, lineage
    - Create `content/toques/iuna.json` — Iúna with per-instrument patterns, tempo range, lineage
    - Validate all against Toque schema
    - _Requirements: 4.1, 4.2, 33.2_

  - 🔴 **HUMAN CHECKPOINT: Toque pattern validation**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must listen to each toque played with all three instruments and verify: rhythmic patterns are musically correct for each toque, tempo ranges feel right, berimbau patterns are distinguishable between toques, atabaque patterns match the toque's energy.
    - _Requirements: 32.17, 33.2_

  - [ ] 20.8 EVAL-004: Run first eval baseline and establish accuracy threshold
    - Run `just eval-parse` against the 20+ prompt corpus
    - Record baseline metrics in `content/eval/results/`
    - Establish minimum accuracy threshold for CI (e.g., 70% per-move accuracy for initial baseline)
    - Document baseline in a brief eval report
    - _Requirements: 17.2, 17.3, 17.7_

- [ ] 21. Checkpoint — Eval harness + content baseline complete
  - Verify: eval harness runs against 20+ prompts, baseline accuracy established, full ontology (100–150 moves) validated by builder, 10–15 animated moves verified from all angles, 4 toques validated. `just eval-parse` passes. Ask the user if questions arise.

---

### Phase 11 — Ops Scaffolding + Authoring Tool + CLI Toolkit

- [ ] 22. Phase 11 — Ops Scaffolding + Authoring Tool + CLI Toolkit
  - [ ] 22.0 OPS-002B: Encode parallel CR topology in task ledger and task packet templates
    - Update `spec/tasks/task-ledger.md` to track workstream, queue state (`ready` / `active` / `review` / `blocked`), owner, branch/worktree, changed paths, blockers, and next unblock action for each task
    - Update task-packet template docs to require one owner, one primary write area, explicit allowed paths, dependency list, collision check, required review lane, artifact requirements, and human gate file path when applicable
    - Add a workstream map to the task ledger: contracts, Rust engines, TS runtime/web, API/parser/storage, content, ops/review, review/QA
    - Add merge-order rules to the ledger: schema/contracts → generated artifacts → Rust reference engines/CLIs → golden vectors → TS engine equivalence → API/web consumers → user-facing integration → content/polish
    - Add "do not parallelize blindly" coordination points: schema redesign, BeatClock semantics, renderer interface changes, parser output schema, storage migrations, gate approval/rejection semantics, all-angles move verification
    - _Requirements: 32.19, 32.20, 32.21, 32.22, 32.23, 32.24, 32.25, 32.26_

  - [ ] 22.1 OPS-003: Implement review queue scheduler and artifact pack script
    - Create `scripts/review_queue_scheduler.ts` — reads review requests from a queue file (`review/queue/pending.json`), groups them into bulk artifact packs per slice/day, writes bundled review request to `review/artifacts/`
    - Each review request entry: task_id, pr_url, slice_name, review_type (google_bulk / codex_targeted / human_checkpoint), priority, created_at
    - Scheduler groups by slice, creates artifact pack directory with: PR summaries, screenshots, clips, logs, linked requirements excerpt, explicit review questions
    - Only items marked `needs_code_review=true` are escalated to Codex
    - Update `scripts/collect_artifacts.sh` to populate artifact packs from PR data
    - _Requirements: 32.5, 32.6, 32.14, 32.16_

  - [ ] 22.2 OPS-004: Implement rate-limit backoff and observability for premium review lanes
    - Create `scripts/review_dispatcher.ts` — sends bundled review requests to premium lanes with exponential backoff
    - Backoff policy: attempt 1 immediate, attempt 2 after 30–60s with jitter, attempt 3 after 2–5min with jitter, attempt 4 defers to next scheduled window and marks as `queued-rate-limit`
    - Record per-job: provider, model, batch_id, queue_time, attempt_count, rate_limit_error_count, final_outcome (reviewed / queued / deferred / failed-hard)
    - Store observability data in `review/queue/dispatch_log.json`
    - Surface queue status in logs; never silently drop review jobs
    - _Requirements: 32.14, 32.16_

  - [ ] 22.3 OPS-005: Implement filesystem-authoritative human gates with optional alerts
    - Create `scripts/human_gate.ts` — writes a pending gate file to `spec/gates/pending/{task_id}.md` with task ID, verification needed, artifact/PR links, and clear instructions for what to check
    - Add approval/rejection detection: a task is unblocked only by `spec/gates/approved/{task_id}.md`; `spec/gates/rejected/{task_id}.md` stops the task and records required fixes
    - Create optional notification adapters (`scripts/notify_whatsapp.ts`, email, or desktop later) that send the gate summary to the builder when configured
    - Add `GATES_DIR`, `HUMAN_GATE_CHANNEL`, and optional notification variables to `.env.example`
    - Write vitest tests: pending gate file is created, approval/rejection is detected, optional missing notification config logs a warning instead of crashing
    - _Requirements: 32.15, 32.17, 32.18_

  - [ ] 22.4 UI-024: Implement Authoring Tool — manual move authoring shell
    - Create `packages/web/src/components/AuthoringTool/AuthoringTool.tsx` — standalone page/route (`/author`)
    - Display a 17-joint skeleton on Canvas with selectable joints and a keyframe list
    - Support creating a new move or loading an existing Move JSON file for editing
    - Provide buttons to add, duplicate, delete, and reorder keyframes
    - _Requirements: 16.1, 16.2, 16.5_

  - [ ] 22.5 UI-025: Implement Authoring Tool — manual joint refinement
    - Allow user to drag individual joints to set 3D hip-centered coordinates via numeric controls and Canvas interactions
    - Enforce 17-joint skeleton completeness before a keyframe can be saved
    - Show bone-length warnings through SystemStatus when authored poses violate canonical proportions
    - Pose estimation from video (MoveNet/MediaPipe/OpenPose) is deferred to stretch and must not block MVP move authoring
    - _Requirements: 16.1, 16.2, 16.4_

  - [ ] 22.6 UI-026: Implement Authoring Tool — beat offset assignment + interaction windows
    - For each selected keyframe, allow user to set beat offset (numeric input or drag on beat timeline)
    - For interactive moves: allow user to define InteractionWindows — start/end beat offsets, threat joint (dropdown of JointId), threat direction (3D vector input), typical defensive responses (multi-select from ontology)
    - _Requirements: 16.2, 16.5_

  - [ ] 22.7 UI-027: Implement Authoring Tool — metadata entry + export
    - Metadata form: canonical name, aliases (comma-separated), category (dropdown), style tags, entry pose reference, exit pose reference, school-specific notes
    - Export button: validate against Move schema via Rust CLI `cli-validate`, write to `content/moves/{id}.json`
    - Show validation errors inline if schema validation fails
    - Preview the authored move using StickFigureRenderer before export
    - _Requirements: 16.3, 16.4, 16.6, 16.7_

  - 🔴 **HUMAN CHECKPOINT: Authoring Tool UX review**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must try the full manual authoring workflow: create/load a move, drag joints, add keyframes, set beat offsets, define metadata, preview, validate, and export. If the workflow feels slow or awkward, iterate before proceeding. UX-2 interactive review.
    - _Requirements: 32.17, 16.7, 25b.6_

  - [ ] 22.8 RUST-010: Implement CLI toolkit — Rust CLIs (render-plan, export-plan) and remaining golden tests
    - Create `crates/cli-render-plan/src/main.rs` — accepts sequence + views config, outputs frame-by-frame render plan JSON
    - Create `crates/cli-export-plan/src/main.rs` — accepts render plan + format, outputs ffmpeg command plan JSON
    - All CLIs: JSON stdin/file → JSON stdout, exit codes (0=success, 1=validation error, 2=runtime error), machine-readable error objects on stderr, `--pretty` flag for human output
    - Write golden-output tests for each CLI: known input → expected output diff
    - _Requirements: 19.1, 19.3, 19.4, 19.5, 19.7, 31.3_

  - [ ] 22.9 PARSER-006: Implement TypeScript CLI commands via commander (parse, eval-parse, library-list, library-save, library-export)
    - Create `apps/api/src/cli/parse.ts` — accepts freeform text prompt from stdin or `--prompt`, outputs structured sequence JSON
    - Create `apps/api/src/cli/libraryList.ts` — accepts filter params, outputs library entry summaries JSON
    - Create `apps/api/src/cli/librarySave.ts` — accepts library entry JSON from stdin, saves to storage, outputs confirmation
    - Create `apps/api/src/cli/libraryExport.ts` — accepts format + filters, outputs archive file path
    - All CLIs: JSON I/O, stable exit codes, `--pretty` flag, implemented via commander
    - Write golden-output tests for parse CLI with known prompts
    - _Requirements: 19.2, 19.3, 19.4, 19.5, 19.7, 19.8_

  - [ ] 22.10 RUST-011: Implement two-player jogo pose generation
    - Implement `jogo_poses(p1_moves, p2_moves, sync_blocks, beat_range, sample_rate)` in motion-core
    - Maintain independent pose state for P1 and P2
    - Align InteractionWindows via SyncBlock phase fractions: P2's move J starts at wall-clock time = P1's move I start + (phase_fraction × P1 move I duration)
    - Write unit tests: two-player sequence with sync blocks produces correctly timed poses for both players
    - _Requirements: 3.6, 3.7_

  - [ ]* 22.11 RUST-011-PBT: Write property tests for two-player pose independence
    - **Property 9: Two-Player Pose Independence**
    - Modifying P2's move list does not change any P1 pose at any beat offset, and vice versa (except where coupled by SyncBlocks)
    - **Property 10: Sync Block Timing Alignment**
    - For any SyncBlock, P2's move J wall-clock start = P1's move I wall-clock start + (F × P1 move I wall-clock duration), within 1ms tolerance
    - Minimum 100 iterations each
    - **Validates: Requirements 3.6, 3.7**

  - [ ] 22.12 UI-028: Wire jogo mode into View Grid and PlaybackEngine
    - When a jogo sequence is loaded: switch View Grid to 2×2 layout (Side, Overhead, P1 OTS, P2 OTS)
    - PlaybackEngine computes poses for both players via TS engine port `jogoPoses`
    - Renderer draws both players with distinct color palettes (color-vision-deficiency-safe)
    - ChipStrip shows P1 and P2 move lists side by side
    - _Requirements: 10.3, 3.6, 3.7, 20.3_

- [ ] 23. Checkpoint — Ops scaffolding + authoring tool + CLI toolkit complete
  - Verify: review queue scheduler works, Filesystem_Gate files are created and optional notifications fire at human gates, authoring tool produces valid Move JSON, all Rust and TypeScript CLIs work with golden-output tests passing, jogo mode renders two players. `just check-all` passes. Ask the user if questions arise.

  **Ops patterns in effect:** lightweight automated review for small PRs (< 50 lines, single-file, passing CI), feature branch pattern with human review for larger changes, filesystem-authoritative human gates with optional alerts, frontend mock-first development (mock data in `packages/web/src/mocks/` before backend wiring).

---

### Phase 12 — Stretch Systems (Book Ingestion, Carybé, Between-Chip Suggestions)

- [ ] 24. Phase 12 — Stretch Systems (Book Ingestion, Carybé, Between-Chip Suggestions)

  **Note: All tasks in this phase are MVP STRETCH. The core product loop (parse → edit → play → export) is complete without these. Build only after all core phases are validated.**

  - [ ] 24.1 PARSER-007: Implement Book Ingestion Pipeline — PDF text + illustration extraction (Capoeira 100 first)
    - Create `apps/api/src/ingestion/pipeline.ts` with `BookIngestionPipeline` class
    - Stage 1 — PDF page extraction: extract each page as text (PDF text layer via `pdf-parse` or `pdfjs-dist`) and image (rasterize at 300 DPI minimum)
    - Stage 2 — Image classification: classify extracted images as move photograph, drill diagram, glossary illustration, or non-move content
    - Stage 3 — Text extraction: extract move names, descriptions, categorizations, technique notes, relationships (counters, categories, aliases) from text content
    - Map extracted data to draft OntologyEntry objects with `review_status: "auto_extracted"`, rich provenance metadata (source book, author, year, page, chapter, extraction timestamp, corpus layer, confidence score)
    - Store rights metadata per excerpt: `internal_only: true`, `allow_verbatim: false`, `max_quote_words: 30`
    - Classify each source into corpus layers: ontology, lineage, coach, renderer
    - Support chunking strategies per layer: one move/drill/glossary item for ontology; ~300–700 word argument/scene for lineage/coach; caption + image + surrounding explanation for image-rich sources
    - Validate all output against OntologyEntry schema; reject malformed entries with descriptive errors
    - Create CLI command via commander: `npx tsx src/cli/ingestBook.ts --input PATH --layer ontology [--output-dir content/ontology/]`
    - Write vitest tests: extract known move from sample PDF page, validate output schema, provenance metadata present
    - _Requirements: 1.1, 1.2, 1.3, 1.5, 1.6, 1.7, 1.8, 1.11, 1.12, 1.13, 1.14_

  - [ ] 24.2 PARSER-008: Implement deep illustration analysis for Capoeira 100
    - Stage 4 — Pose estimation on move photographs: run pose-estimation model (MediaPipe Pose or OpenPose) on extracted images to get 2D joint positions
    - Stage 5 — 3D pose lifting: convert 2D joints to 3D hip-centered coordinates using body proportion heuristics
    - Stage 6 — Pose-to-ontology linking: associate extracted poses with corresponding OntologyEntry based on page proximity, caption text, and move name matching
    - Stage 7 — Keyframe candidate generation: for moves with multiple sequential photographs, generate candidate keyframe sequences with estimated beat offsets
    - Store extracted illustrations as image files alongside pose-estimation output JSON (2D/3D joint positions, confidence scores, source page reference)
    - Link to ontology entries via `illustration_refs` field
    - All extracted poses flagged as `auto_extracted, pending review` — builder validates via Authoring Tool
    - Write vitest tests: pose estimation produces valid joint positions, linking associates correct move
    - _Requirements: 1.4, 1.5_

  - [ ] 24.3 PARSER-009: Implement conflict set preservation and iterative merge
    - When ingestion detects conflict between extracted content and existing ontology (conflicting categorization, definition, or lineage attribution across sources): preserve as ConflictSet with both values, source provenance, and lineage tags
    - Iterative merge: each ingestion run adds new entries and enriches existing ones without overwriting builder-validated data
    - Maintain multilingual fidelity: Portuguese originals + English glosses in parallel fields, never flattened
    - Write vitest tests: conflict detected → conflict set created, builder-validated data not overwritten, multilingual fields preserved
    - _Requirements: 1.8, 1.9, 1.10_

  - 🔴 **HUMAN CHECKPOINT: Book ingestion output review (Capoeira 100)**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must review all auto-extracted ontology entries from Capoeira 100: verify move names, categories, aliases, illustration-to-move linking, conflict sets. Builder validates, edits, or rejects each entry. This is the ontology enrichment gate.
    - _Requirements: 32.17, 1.5, 2.1_

  - [ ] 24.4 UI-029: Implement Carybé Renderer — style transfer integration
    - Create `packages/web/src/renderers/CarybeRenderer.ts` implementing the same `Renderer` interface as StickFigureRenderer
    - Pipeline: take StickFigureRenderer's projected 2D joint positions → pass through Carybé style model (loaded via ONNX.js or TensorFlow.js) → draw styled output to Canvas
    - Differentiate P1 and P2 using distinct tonal variations within Carybé-inspired palette
    - Target: 15 fps at 720p on M1 integrated GPU for interactive playback
    - Fallback: if inference < 15 fps, degrade to export-only mode (non-real-time rendering for polished clips) while StickFigureRenderer remains interactive default
    - Implement the same `Renderer` interface so PlaybackEngine and ViewGrid interact identically
    - _Requirements: 21.2, 21.3, 21.5, 21.6, 21.7_

  - [ ] 24.5 CONTENT-008: Carybé style model training pipeline (Python — offline training)
    - Create `scripts/carybe/training.py` — style transfer training pipeline (Python is appropriate for ML training; this is an offline pipeline, not part of the TS backend)
    - Model architecture: pix2pix or CycleGAN variant transforming stick-figure skeleton renderings → Carybé-styled output
    - Training data: paired examples (stick-figure rendering as input, Carybé reference image as target)
    - Minimum dataset: ~200–500 paired examples for proof-of-concept
    - Data augmentation: pose variation, camera angle variation, player count variation
    - Evaluation metrics: style fidelity (FID score against Carybé references), temporal consistency (mean SSIM between consecutive frames)
    - Optimization: quantize/distill model for interactive inference speed
    - Export model artifact loadable by CarybeRenderer
    - Document: training data requirements, preprocessing steps, model architecture, data provenance
    - _Requirements: 22.1, 22.2, 22.3, 22.4, 22.5, 22.6_

  - 🔴 **HUMAN CHECKPOINT: First Carybé renderer output**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must verify: Carybé-styled output captures the visual essence (variable line weight, fluid silhouettes, warm earth tones, dynamic energy), frame-to-frame consistency is acceptable, performance meets targets or gracefully degrades to export-only.
    - _Requirements: 32.17, 21.1, 21.4_

  - [ ] 24.6 UI-030: Implement between-chip suggestion slots (stretch)
    - Add Suggestion_Slots between MoveChips (not just after the last chip)
    - Each between-chip slot: shows top suggestion with small MovePreview, expandable to full ranked list
    - Suggestion context: considers both preceding and following moves for between-chip suggestions
    - _Requirements: 8.3 (stretch portion)_

  - [ ] 24.7 PARSER-010: Implement iteration-as-data — alias candidate extraction from corrections
    - Create `apps/api/src/iteration/extractor.ts` — analyze edit histories across all LibraryEntries
    - When a user consistently swaps token A for token B (≥3 occurrences), surface that mapping as a candidate alias
    - Create `GET /iteration/alias-candidates` Hono route returning candidate aliases with occurrence counts
    - Candidate aliases are proposals for builder review, not auto-applied
    - Write vitest tests: repeated swap pattern detected, candidate alias surfaced
    - _Requirements: 32.1, 32.2, 32.3_

  - [ ] 24.8 CONTENT-009: Cross-reference ingestion — Little Capoeira Book + lineage sources
    - Run ingestion pipeline on Little Capoeira Book (Nestor Capoeira) as bridge/normalizer
    - Run ingestion on lineage sources (Assunção, Lewis) for region, chronology, style distinctions
    - Run ingestion on coach sources (Downey, Nestor Capoeira) for pedagogy and tone
    - Merge with existing ontology preserving conflict sets and builder-validated data
    - _Requirements: 1.2, 1.3, 1.8, 1.9_

  - 🔴 **HUMAN CHECKPOINT: Cross-reference ingestion review**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must review conflict sets from cross-referencing, verify lineage attributions, validate coach-layer content for tone and accuracy.
    - _Requirements: 32.17, 1.8_

- [ ] 25. Checkpoint — Stretch systems complete
  - Verify: book ingestion produces valid ontology entries from Capoeira 100, illustration analysis extracts poses, Carybé renderer produces styled output (or gracefully degrades), between-chip suggestions work, iteration-as-data surfaces alias candidates. Ask the user if questions arise.

---

### Phase 13 — Final Integration + End-to-End Smoke Tests

- [ ] 26. Phase 13 — Final Integration + End-to-End Smoke Tests
  - [ ] 26.1 E2E-001: Implement end-to-end smoke tests
    - Create `apps/api/tests/e2e/` test suite using vitest
    - Test 1 — Parse → Edit → Save: submit prompt to parser, verify structured sequence, save to library via API, load from library, verify identical
    - Test 2 — Parse → Play: submit prompt, load into playback engine (verify beat events generated via CLI pipeline: `echo prompt | parse | validate | timeline`)
    - Test 3 — Save → Export: load a saved sequence, export as mp4 via API, verify output file exists and is non-empty and is valid mp4
    - Test 4 — Ontology → Glossary: load ontology via API, verify all entries appear in glossary listing
    - Test 5 — CLI Pipeline: `echo "ginga armada esquiva" | parse | validate | timeline` — verify each stage produces valid JSON
    - _Requirements: 31.5, 19.5_

  - [ ]* 26.2 E2E-002: Write integration tests for TS engine port golden-test verification
    - Load TS engine ports in a headless browser (Playwright or Puppeteer)
    - Run each TS engine function with known inputs from golden test fixtures
    - Verify results match Rust CLI golden output within 1e-9 tolerance
    - _Requirements: 3.9, 31.5_

  - [ ] 26.3 UI-031: Implement local-first offline verification
    - Verify all core functionality works without network: parsing (with local Ollama), rendering, playback, library save/load, export
    - Add offline detection: if backend is unreachable, show clear error message (not silent failure)
    - Verify Docker Compose brings up all services correctly: `docker-compose up -d` → backend healthy, web accessible, ollama running
    - _Requirements: 28.1, 28.2, 28.3, 28.4_

  - [ ] 26.4 UI-032: Implement pluggability verification
    - Verify parser LLM backend is swappable via `PARSER_MODEL` env var (test with a different Ollama model)
    - Verify storage backend interface is clean: write a mock cloud backend stub that implements StorageBackend, verify library consumers work unchanged
    - Verify audio backend seam: create a stub SampleAudioBackend that loads audio buffers instead of synthesizing, verify PlaybackEngine works unchanged
    - Document all pluggable boundaries with their interface contracts in `docs/pluggable_interfaces.md`
    - _Requirements: 29.1, 29.2, 29.3, 29.5, 29.6_

  - [ ] 26.5 SCHEMA-007: Final schema validation sweep
    - Run `just schema-gen` and verify no drift between Rust types and generated TypeScript/JSON Schema
    - Verify all content files in `content/` validate against their respective JSON Schemas
    - Verify schema versioning: create a test v1 content file, register a v1→v2 migration, verify migration applies correctly
    - Verify unrecognized future version is rejected with descriptive error
    - _Requirements: 18.4, 30.1, 30.2, 30.3, 30.4_

  - 🔴 **HUMAN CHECKPOINT: UX-4 — Final full correction workflow review**
    - Stop, write a Filesystem_Gate under `spec/gates/pending/`, and optionally notify the builder. Builder must complete the FULL MVP loop from scratch:
      1. Type a messy prompt with misspellings and mixed Portuguese/English
      2. See parsed chips with confidence indicators within 3 seconds
      3. Click chips to preview moves, swap alternatives, reorder via drag-drop
      4. Play the sequence across multiple views with all three instruments
      5. First frame renders within 1 second of pressing play
      6. Save to library with notes (solo and jogo notes)
      7. Close and reopen — load from library, verify everything intact
      8. Export a 30-second clip as mp4 within 60 seconds
      9. Browse the glossary, search for a move, insert it into the sequence
      10. Verify all uncertainty is visible (low confidence, unanimated moves, missing instruments)
    - **If any step feels awkward, the MVP is not done.** Iterate until the full loop is smooth.
    - _Requirements: 25b.6, 32.17, MVP success criterion_

- [ ] 27. Checkpoint — Final integration complete
  - Verify: all end-to-end smoke tests pass, offline mode works, pluggable interfaces documented, schema validation clean, full MVP loop validated by human. `just check-all` passes. Ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- Checkpoints ensure incremental validation — the agent MUST stop and verify before proceeding
- 🔴 HUMAN CHECKPOINT gates are non-negotiable — the agent MUST write a Filesystem_Gate and wait for builder approval before proceeding past these gates
- Property tests validate universal correctness properties from the design document
- Unit tests validate specific examples and edge cases
- Golden-output tests validate CLI commands against known-good reference files
- **Audio is drum-first:** atabaque synthesis comes before berimbau (Phase 4), full bateria comes later (Phase 8)
- **Capoeira 100 illustration analysis is the ontology spine** — highest priority for book ingestion (Phase 12)
- **Every move added to the glossary needs human verification from ALL camera angles** (Req 32.17)
- **One commit per CR, modular intent** — no mixing unrelated changes in a single branch
- **UX aesthetic is minimal/machinic/Bahia-minimalist** — human review gates at every UX checkpoint (UX-0 through UX-4)
- Phase 12 (stretch systems) is entirely optional for MVP ship — the core product loop is complete after Phase 10
- The build order follows the ops design's non-negotiable sequence: foundation → contracts → engine → playback → parser → editor → persistence → views+export → glossary+suggestions → eval+content → ops → stretch
