# Implementation Plan — Capoeira Sequencia MVP (v2)

## Overview

TypeScript-only MVP. Zod schemas as source of truth. Deterministic parser. 18-joint skeleton. No Rust, no WASM, no LLM dependency.

**Build order:** scaffold → Zod schemas + TS engines + deterministic parser → ginga-in-browser proof → content authoring (7 moves) → UI loop (parse → edit → play → save → export) → hardening.

**Export:** Silent WebM video via MediaRecorder with tempo override. No GIF in first ship.

**Ops:** One branch per slice. `npm test` before merge. Human review on content and UX changes.

**Testing:** Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

---

## Phase 0: Scaffold

- [ ] 1. Phase 0 — Scaffold
  - [ ] 1.1 Initialize npm workspaces monorepo
    Create the directory tree and configuration files.
    **Files:**
    - `package.json` — npm workspaces: `["packages/shared", "packages/web", "apps/api"]`
    - `packages/shared/package.json` — dependencies: `zod`. Dev: `vitest`, `typescript`
    - `packages/web/package.json` — dependencies: `react`, `react-dom`, `zustand`. Dev: `vite`, `@vitejs/plugin-react`, `vitest`, `typescript`
    - `apps/api/package.json` — dependencies: `hono`, `zod`. Dev: `vitest`, `tsx`, `typescript`
    - `justfile` — commands: `dev-api`, `dev-web`, `test`, `test-all`, `lint`, `build`
    - `.env.example` — `DATA_DIR`, `LIBRARY_DIR`, `DEFAULT_TOQUE`, `APP_ENV`
    - `.gitignore` — node_modules, dist, .env, exports/, .DS_Store
    - Empty directories: `content/ontology/`, `content/moves/`, `content/toques/`, `content/reference-corpus/first-ship/`, `content/eval/`, `library/sequences/`, `exports/`, `tests/`
    **Done when:** `npm install` succeeds, `npm test -w packages/shared` runs, all directories exist.
    **DO NOT:** Add Rust, Cargo.toml, crates/, Python, Docker.

  - [ ] 1.2 Create CI workflow and PR template
    **Files:** `.github/workflows/ci.yml` (lint, test-shared, test-web, test-api), `.github/pull_request_template.md`
    **Done when:** CI YAML is valid, PR template exists.

---

## Phase 1: Zod Schemas + TS Engines + Deterministic Parser

- [ ] 2. Phase 1 — Core Modules
  - [ ] 2.1 Zod schemas for all v1 types
    **LLD Reference:** LLD-1.1 through LLD-1.5
    **Files:** `packages/shared/src/schemas/skeleton.ts`, `rhythm.ts`, `sequence.ts`, `library.ts`, `ontology.ts`, `index.ts`
    **Tests:** Round-trip for Pose (18 joints), Move (≥2 keyframes), Toque, Sequence, LibraryEntry, OntologyEntry. Invalid data rejected.
    **Done when:** `npm test -w packages/shared` passes.
    **DO NOT:** Add InteractionWindow, SyncBlock, p2_moves, NoteType, TimestampedNote, SessionNote, SuggestionPayload.

  - [ ] 2.1a Rhythm schema refactor for typed beat events
    Update `packages/shared/src/schemas/rhythm.ts` to use instrument-specific beat-event note types and a schema-validated `ToqueSchema`.
    **Tests:** Invalid strokes fail at Zod parse time for each instrument, not only in engine validation tests.
    **Done when:** Zod rejects invalid stroke values for atabaque, berimbau, and pandeiro.

  - [ ] 2.2 Skeleton constants and bone topology
    **LLD Reference:** LLD-2.1
    **File:** `packages/shared/src/engine/constants.ts`
    **Exports:** `JOINT_NAMES` (18 with Chest), `JOINT_COUNT`, `BONE_CONNECTIONS` (17), `CANONICAL_BONE_LENGTHS`
    **Tests:** Length assertions, Chest between Neck and Hip.

  - [ ] 2.3 Interpolation module
    **LLD Reference:** LLD-2.2
    **File:** `packages/shared/src/engine/interpolate.ts`
    **Tests:** t=0 → p0, t=1 → p1, midpoint smooth, epsilon guard throws.

  - [ ] 2.4 Bone-length enforcement
    **LLD Reference:** LLD-2.3
    **File:** `packages/shared/src/engine/bones.ts`
    **Tests:** After enforcement, every bone within 0.001 of canonical.

  - [ ] 2.5 BackFollow projection
    **LLD Reference:** LLD-2.4
    **File:** `packages/shared/src/engine/project.ts`
    **Exports:** `computeNormalizationBox(poses, camera)` → `BoundingBox`, `projectPose(pose, camera, box)` → `ProjectedPose`
    **Tests:** 18 joint pairs, 17 connections, all coords in [0,1]. Stable normalization: `computeNormalizationBox` called once, then multiple `projectPose` calls produce consistent framing. No mutable state hidden in module.

  - [ ] 2.6 Motion engine (poseAt + sequencePoses)
    **LLD Reference:** LLD-2.5
    **File:** `packages/shared/src/engine/motion.ts`
    **Tests:** Determinism (fast-check), valid poses at known beats, boundary blending, out-of-range → error.

  - [ ] 2.7 Rhythm engine (BeatClock + generateBeatEvents)
    **LLD Reference:** LLD-3.1
    **File:** `packages/shared/src/engine/rhythm.ts`
    **Tests:** BeatClock round-trip within 1e-9, deterministic events. Stroke legality is enforced by Zod at schema parse time (see 2.1a); `validateToque` checks structural/semantic consistency only (e.g. bar_length > 0, events within bar bounds). Test that `validateToque` does NOT re-check stroke enum values.

  - [ ] 2.8 Deterministic fuzzy parser
    **LLD Reference:** LLD-4.1, LLD-4.2
    **Files:** `apps/api/src/parser/aliasResolver.ts`, `apps/api/src/parser/fuzzyParser.ts`
    **Tests:** Messy prompt resolves all 7 moves. Multi-word aliases resolve. Hyphenated aliases are not fragmented incorrectly. Empty → error. Unknown → unresolved span. No network, no async, parser core < 10ms. Tie-break: equal-distance candidates resolve deterministically per tie-break rules (exact > longest span > lower distance > longer alias > canonical ID lexical). Ontology loaded in canonical-ID sort order before building alias map.

---

## Phase 1.5: Ginga-in-Browser Proof

- [ ] 3. Ginga-in-browser proof
  **Depends on:** 2.1–2.7
  **What:** Minimal HTML page that:
  1. Loads ginga Move JSON.
  2. Calls `poseAt` at several beats.
  3. Projects via BackFollow using `computeNormalizationBox` + `projectPose`.
  4. Renders one frame to Canvas using StickFigureRenderer.
  5. Generates beat events and logs them.
  **Human review:** Builder verifies stick figure looks like a ginga and beat events are correct.
  **Done when:** Builder confirms. Go/no-go gate before UI work.
  **DO NOT:** Build the full UI.

- [ ] 3a. Gold path fixture bundle
  **Depends on:** 3, 4.1 (ginga corpus note)
  Create one blessed fixture bundle that serves as the single source of truth for all agents and review lanes:
  1. `tests/fixtures/gold-path/prompt.txt` — the messy 7-move prompt
  2. `tests/fixtures/gold-path/expected-parse.json` — expected ParseResult
  3. `tests/fixtures/gold-path/ginga-library-entry.json` — one saved LibraryEntry
  **Done when:** Fixture files exist and are used by parser tests and integration tests.
  **Later add-on (after 5.10):** `tests/fixtures/gold-path/ginga-export-snapshot.webm` — reference export added once WebM export is implemented.

- [ ] 3b. Single move end-to-end validation gate
  **Depends on:** 3, 4.1 (ginga only)
  One fully authored move (ginga) through the complete pipeline: corpus note → ontology JSON → move JSON → BackFollow preview → save/load round-trip. This flushes bad abstractions before multiplying by seven.
  **Human review:** Builder confirms ginga passes Gold Regional Standard AND round-trips through save/load.
  **Done when:** Builder signs off. Hard gate before bulk content authoring (4.2–4.3 for remaining 6 moves).

---

## Phase 2: Content Authoring (7 Moves)

- [ ] 4. Phase 2 — Content
  - [ ] 4.1 Reference-corpus notes for 7 moves
    **Files:** `content/reference-corpus/first-ship/{ginga,armada,queixada,bencao_kick,martelo,meia_lua_de_compasso,meia_lua_de_frente}.md`
    **Each:** canonical id, aliases (class-note spellings), source pointers, mechanics summary, keyframe plan, rights metadata.
    **Done when:** All 7 exist. Builder confirms usefulness.

  - [ ] 4.2 Ontology JSON for 7 moves
    **Files:** `content/ontology/{id}.json` × 7
    **Each:** canonical name, aliases, category, mechanics_summary, source_refs, has_animation: true, review_status: BuilderValidated.
    **Done when:** All validate against OntologyEntrySchema.

  - [ ] 4.3 Move JSON for 7 moves
    **Files:** `content/moves/{id}.json` × 7
    **Each:** 18-joint poses, ≥ 2 keyframes, entry/exit poses, duration_beats.
    **Human review:** Each move rendered in BackFollow and reviewed against Gold Regional Standard rubric (8 checkpoints).
    **Done when:** All validate against MoveSchema. Builder signs off on each move.

  - [ ] 4.4 São Bento Grande Regional toque JSON
    **File:** `content/toques/sao_bento_grande_regional.json`
    **Done when:** Validates against ToqueSchema. `generateBeatEvents` produces correct events.

  - [ ] 4.5 Eval corpus seed
    **File:** `content/eval/corpus.json`
    **Done when:** Parser resolves all 7 moves from the messy prompt.

---

## Phase 3: UI Loop (Parse → Edit → Play → Save → Export)

- [ ] 5. Phase 3 — UI
  - [ ] 5.1 Hono API routes
    **Files:** `apps/api/src/routes/parse.ts`, `library.ts`, `ontology.ts`, `health.ts`, `main.ts`
    **Done when:** API starts, routes respond, parse returns valid sequences.

  - [ ] 5.2 Storage backend
    **Files:** `apps/api/src/storage/StorageBackend.ts`, `LocalJsonStorageBackend.ts`
    **Tests:** Save → load → identical. Atomic save. List, delete.

  - [ ] 5.3 SystemStatus store + WarningsPanel
    **Files:** `packages/web/src/stores/systemStatus.ts`, `packages/web/src/components/WarningsPanel/`
    **Done when:** 5 warning kinds (`low_confidence_parse`, `unresolved_parse`, `no_animation`, `export_failure`, `incomplete_toque_pattern`). Warnings push and render. No other warning mechanism.

  - [ ] 5.4 StickFigureRenderer
    **LLD Reference:** LLD-6.2
    **Done when:** Renders projected pose with correct colors, line widths, ground plane, downbeat flash.

  - [ ] 5.5 PlaybackEngine
    **LLD Reference:** LLD-5.1
    **Done when:** play/pause/scrub work. Subscribers notified. rAF loop.

  - [ ] 5.6 PromptInput + Parse flow
    **Done when:** Type prompt → Parse → chip strip with confidence indicators. Chips with confidence `<= 0.70` render with warning styling and produce `low_confidence_parse` warnings. Unresolved spans produce `unresolved_parse` warnings through `SystemStatus`.

  - [ ] 5.7 SequenceEditor (chip correction)
    **Done when:** Swap, reorder, insert, delete. Inline move preview. Edit history.

  - [ ] 5.8 BackFollow playback view
    **Done when:** Canvas renders BackFollow driven by PlaybackEngine. Controls. Beat indicator. First frame < 1s.

  - [ ] 5.9 Save/Load with notes
    **Done when:** Save with name + tags + notes. Load from library. Persists across restarts.

  - [ ] 5.10 WebM video export with tempo override
    **Done when:** Export dialog with tempo (BPM) input. Tempo override is export-only — does not mutate loaded sequence or playback tempo. WebM via MediaRecorder within 30s for 30s sequence. Silent. Download triggers. No GIF encoder.

  - [ ] 5.11 Human UX review
    **Human review:** Builder tests full loop: messy prompt → correct chips → play → save → reload → export.
    **Perf checks:** parser-core benchmark (< 10ms), end-to-end parse UX benchmark (< 500ms).
    **Done when:** Builder confirms loop works and feels trustworthy.

---

## Post-MVP Backlog — Preserved, Not Deleted

- LLM-based parser with LLMProvider interface
- Rust/WASM engines with golden-vector CI
- Multi-angle views: Mirror, SideProfile, OverTheShoulder, Overhead
- Jogo mode: P2 rendering, SyncBlocks, InteractionWindows
- Sound release: Web Audio bateria, per-instrument controls, audio-bearing export
- MovementCritiqueModel: local movement-domain ML, structured critique
- Automated book ingestion: six-pass layered corpus
- Carybé renderer: style transfer, ONNX, legal assessment
- Suggestion engine: heuristic + ML upgrade, cold-start gate
- Eval harness: 20+ labeled prompts, CI regression
- Authoring tool UI: draggable joints, keyframe management
- Complex notes: NoteType, TimestampedNote, SessionNote
- CLI toolkit: Rust and TS CLIs with JSON I/O
- Content expansion: 10–15+ moves, 4 toques, 100–150 ontology entries
- Full ops apparatus: filesystem gates, three-lane review, worktree workflow, task ledger
