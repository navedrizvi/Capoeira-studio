# Implementation Plan — Capoeira Sequencia MVP (v2)

## Overview

TypeScript-only MVP. Zod schemas as source of truth. Deterministic parser. 18-joint hip-local skeleton with `hip_world`. No Rust, no WASM, no LLM dependency.

**Build order:** scaffold → Zod schemas + TS engines + deterministic parser → ginga-in-browser proof → content authoring (`ginga` + two selected kicks, both sides, plus raw-note glossary seed) → UI loop (parse → edit → play → save → export) → hardening.

**Export:** Silent WebM video via MediaRecorder with tempo override. MP4 is the higher-priority post-MVP share export; GIF is an easy lower-priority add after MP4.

**Ops:** One branch per slice. `npm test` before merge. Human review on content and UX changes.

**Testing:** Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

---

## Phase 0: Scaffold

- [ ] 1. Phase 0 — Scaffold
  - [ ] 1.1 Initialize npm workspaces monorepo
    Create the directory tree and configuration files.
    **Files:**
    - `package.json` — npm workspaces: `["packages/shared", "packages/web", "tools/pose-extractor"]`
    - `packages/shared/package.json` — dependencies: `zod`; explicit `exports` and `types` fields. Dev: `vitest`, `typescript`
    - `packages/web/package.json` — dependencies: `react`, `react-dom`, `zustand`. Dev: `vite`, `@vitejs/plugin-react`, `vitest`, `typescript`
    - `tools/pose-extractor/package.json` — dependencies: `@mediapipe/tasks-vision`, `@capoeira/shared`. Dev: `vite`, `typescript`
    - `tools/pose-extractor/vite.config.ts` — Vite dev server on port 5174
    - `tools/pose-extractor/tsconfig.json`
    - `justfile` — commands: `dev-web`, `dev-pose-extractor`, `test`, `test-all`, `lint`, `build`
    - `.env.example` — `DEFAULT_TOQUE`, `APP_ENV`
    - `.gitignore` — node_modules, dist, .env, .local/, .DS_Store
    - Empty directories: `content/ontology/`, `content/moves/`, `content/toques/`, `content/reference-corpus/first-ship/`, `content/parser-fixtures/`, `content/seeds/library/`, `.local/exports/`, `tests/fixtures/gold-path/`
    **Done when:** `npm install` succeeds, `npm test -w packages/shared` runs, `npm run dev -w tools/pose-extractor` starts Vite on port 5174, all directories exist.
    **DO NOT:** Add Rust, Cargo.toml, crates/, Python, Docker.

  - [ ] 1.2 Create CI workflow and PR template
    **Files:** `.github/workflows/ci.yml` (lint, test-shared, test-web, test-pose-extractor), `.github/pull_request_template.md`
    **Done when:** CI YAML is valid, PR template exists.

---

## Phase 1: Zod Schemas + TS Engines + Deterministic Parser

- [ ] 2. Phase 1 — Core Modules
  - [ ] 2.1 Zod schemas for all v1 types
    **LLD Reference:** LLD-1.1 through LLD-1.5
    **Files:** `packages/shared/src/schemas/skeleton.ts`, `rhythm.ts`, `sequence.ts`, `library.ts`, `ontology.ts`, `index.ts`
    **Tests:** Round-trip for Pose (18 joints + `hip_world`), Move (≥2 keyframes, stance fields, `beat_anchors`), Toque, Sequence (`initial_stance` default), LibraryEntry, OntologyEntry. Include Move and Sequence fixtures using `paralela` entry/exit even though first-ship content does not exercise it. Invalid data rejected, including out-of-range beat anchors, beat anchors that miss keyframes without `allow_interpolated`, overlapping easing, and easing outside `[0, duration_beats]`. Animated content with `review_status: AutoExtracted` is rejected unless `has_animation: false`. Lockstep `APP_SCHEMA_VERSION` mismatch rejects at top-level and nested schemas.
    **Done when:** `npm test -w packages/shared` passes.
    **DO NOT:** Add InteractionWindow, SyncBlock, p2_moves, NoteType, TimestampedNote, SessionNote, SuggestionPayload.

  - [ ] 2.1a Rhythm schema refactor for typed beat events
    Update `packages/shared/src/schemas/rhythm.ts` to use instrument-specific beat-event note types and a schema-validated `ToqueSchema`.
    **Tests:** Invalid strokes fail at Zod parse time for each instrument, not only in engine validation tests. Caxixi is accepted only as `caxixi_accent` on berimbau events, not as a berimbau stroke value.
    **Done when:** Zod rejects invalid stroke values for atabaque (`tom`/`tapa`/`base`/`fechado`), berimbau (`dobrao`/`solta`/`presa`), and pandeiro (`grave`/`tapa`/`platinela`).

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

  - [ ] 2.5 Behind-the-mestre projection
    **LLD Reference:** LLD-2.4
    **File:** `packages/shared/src/engine/project.ts`
    **Exports:** `computeNormalizationBox(poses, camera)` → `BoundingBox`, `projectPose(pose, camera, box)` → `ProjectedPose`
    **Tests:** 18 joint pairs, 17 connections, all coords in [0,1]. Stable normalization: `computeNormalizationBox` called once across all keyframes/sampled sequence poses, then multiple `projectPose` calls produce consistent framing. Preview, playback, and export use identical sampling policy and normalization logic; export recomputation is accepted only when framing is equivalent. Verify ginga and the two selected kicks read from the behind-the-mestre view on both sides. No mutable state hidden in module.

  - [ ] 2.6 Motion engine (poseAt + sequencePoses)
    **LLD Reference:** LLD-2.5
    **File:** `packages/shared/src/engine/motion.ts`
    **Tests:** Determinism (fast-check), valid poses at known beats, `hip_world` interpolation, boundary blending, out-of-range → error. Stance alternation matrix covers default across N moves from `initial_stance`, explicit override, mismatched boundary blend, and explicit same-side override warning behavior.

  - [ ] 2.7 Rhythm engine (BeatClock + generateBeatEvents)
    **LLD Reference:** LLD-3.1
    **File:** `packages/shared/src/engine/rhythm.ts`
    **Tests:** BeatClock round-trip within 1e-9, deterministic events. Stroke legality is enforced by Zod at schema parse time (see 2.1a); `validateToque` checks structural/semantic consistency only (e.g. bar_length > 0, events within bar bounds). Test that `validateToque` does NOT re-check stroke enum values.

  - [ ] 2.8 Deterministic fuzzy parser
    **LLD Reference:** LLD-4.1, LLD-4.2
    **Files:** `packages/shared/src/parser/aliasResolver.ts`, `packages/shared/src/parser/fuzzyParser.ts`, `content/parser-fixtures/correction-seed.json`
    **Tests:** Messy prompt resolves `jinga` to `ginga`, resolves both selected kick names through exact aliases, and resolves representative raw-note typos through fuzzy/correction fixtures without adding them as canonical aliases. Multi-word aliases resolve. Hyphenated aliases are not fragmented incorrectly. Diacritics normalize (`bênção` = `bencao`). `fient`/`feint`/`fenit` become annotations/modifiers, not standalone moves. `content/parser-fixtures/correction-seed.json` is deterministic, builder-approved, and test-covered. This file is a parser test fixture, not the Phase 2 eval harness. Empty → error. Unknown → unresolved span. No network, no async, parser core < 10ms. Tie-break: equal-distance candidates resolve deterministically per tie-break rules (exact > longest span > lower distance > canonical ID lexical). Ontology loaded in canonical-ID sort order before building alias map.

  - [ ] 2.9 Golden-vector fixture enforcement
    **Files:** `tests/fixtures/golden-vectors/*.json`, package-level vitest suites
    **Tests:** Interpolation, bone enforcement, projection, and motion known-input → expected-output vectors. Fixture drift fails `npm test` in v1 and blocks merge.

---

## Phase 1.5: Ginga-in-Browser Proof

- [ ] 3. Ginga-in-browser proof
  **Depends on:** 2.1–2.7, 4.1a (ginga corpus note + move JSON)
    **Budget:** 1–2 builder-hours review time plus primary-lane implementation. This is explicitly more than a static ginga pose: it proves two half-stances, default stance alternation, and boundary blending.
    **What:** Minimal HTML page that:
    1. Loads ginga Move JSON.
    2. Calls `poseAt` at several beats across both left/right half-stances.
    3. Projects via the behind-the-mestre camera using `computeNormalizationBox` + `projectPose`.
    4. Renders one frame to Canvas using StickFigureRenderer.
    5. Generates beat events and logs them.
    6. Exercises a two-move sequence boundary blend and verifies derived alternation from `initial_stance`.
    **Human review:** Builder verifies stick figure looks like a ginga, stance alternates correctly, boundary blend is believable, and beat events are correct.
  **Done when:** Builder confirms. Go/no-go gate before UI work.
  **DO NOT:** Build the full UI.

- [ ] 3a. Gold path fixture bundle
  **Depends on:** 3, 4.1a (ginga corpus note)
  Create one blessed fixture bundle that serves as the single source of truth for all agents and review lanes:
  1. `tests/fixtures/gold-path/prompt.txt` — the messy 7-movement prompt
  2. `tests/fixtures/gold-path/expected-parse.json` — expected ParseResult, including `initial_stance`
  3. `tests/fixtures/gold-path/ginga-library-entry.json` — one saved LibraryEntry
  4. `tests/fixtures/gold-path/metadata.json` — expected sequence keyframe count, total beats, and export duration at fixture tempo
  **Done when:** Fixture files exist and are used by parser tests and integration tests. Fixture drift fails `npm test` and blocks merge.
  **Later add-on (after 5.10):** `tests/fixtures/gold-path/ginga-export-snapshot.webm` — reference export added once WebM export is implemented.

- [ ] 3b. Single move end-to-end validation gate
  **Depends on:** 3, 4.1a (ginga only)
  One fully authored movement (ginga with both half-stances) through the complete pipeline: corpus note → ontology JSON → move JSON → behind-the-mestre preview → save/load round-trip. This flushes bad abstractions before authoring the two kicks.
  **Human review:** Builder confirms ginga passes Gold Regional Standard AND round-trips through save/load.
  **Done when:** Builder signs off. Hard gate before authoring the two selected kicks and raw-note glossary entries.

---

## Phase 1.75: Pose Extraction Tool (Internal Authoring)

- [ ] 3c. Phase 1.75 — Video-to-Pose Extraction Tool (Internal Builder-Only Authoring UI)
  **Purpose:** Internal builder-only tool that extracts 18-joint pose keyframes from short local video clips of capoeira moves. It may accelerate authoring, but manual-adjust remains acceptable for the tiny first ship. Not user-facing — this is a content authoring accelerator included in first ship. Distinct from the post-MVP general-purpose authoring UI (see backlog), which is a user-facing visual editor for creating Move data from scratch.
  **Build model:** Standalone Vite app registered as an npm workspace package at `tools/pose-extractor/`. Launched with `npm run dev -w tools/pose-extractor` (port 5174). Imports `@capoeira/shared` for schemas, constants, and projection. No backend dependency — runs entirely client-side.
  **Depends on:** 2.1 (Zod schemas), 2.2 (skeleton constants), 2.5 (behind-the-mestre projection), 1.1 (scaffold includes `tools/pose-extractor` in workspaces)

  - [ ] 3c.1 MediaPipe Pose JS integration
    **What:** Minimal in-browser Vite app that:
    1. Accepts local video file upload (mp4/webm, ~5s clips).
    2. Runs MediaPipe Pose (JS, client-side) on each frame.
    3. Extracts 33-landmark poses per frame.
    **File:** `tools/pose-extractor/` — standalone Vite app (npm workspace package). `index.html` is the Vite entry point, source in `src/`.
    **Build/run:** `npm run dev -w tools/pose-extractor` starts Vite on port 5174.
    **Done when:** Loads a local video, extracts MediaPipe landmarks for every frame, Vite dev server starts cleanly.
    **DO NOT:** Add YouTube URL fetching, server-side processing, or Python dependencies.

  - [ ] 3c.2 Joint mapping: MediaPipe 33 → Capoeira 18
    **What:** Map MediaPipe Pose's 33 landmarks to the project's 18-joint skeleton.
    **Mapping strategy:**
    - Direct maps: Head(0←nose), Neck(←midpoint shoulders), LeftShoulder(←11), RightShoulder(←12), LeftElbow(←13), RightElbow(←14), LeftWrist(←15), RightWrist(←16), LeftHip(←23), RightHip(←24), LeftKnee(←25), RightKnee(←26), LeftAnkle(←27), RightAnkle(←28), LeftFoot(←31), RightFoot(←32)
    - Derived: Hip(←midpoint 23,24), Chest(←midpoint Hip and Neck for waist rotation)
    - Coordinate transform: MediaPipe outputs normalized 2D (x,y,z with z as depth estimate). Convert to hip-centered 3D coordinates matching the project's pose format.
    **File:** `tools/pose-extractor/src/jointMapper.ts`
    **Tests:** Mapped pose has exactly 18 joints plus `hip_world`. Bone lengths are plausible. Hip local joint is origin; `hip_world` carries world placement.
    **Done when:** MediaPipe output converts to valid `Pose` per `PoseSchema`.

  - [ ] 3c.3 Keyframe selection and preview UI
    **What:** Minimal Canvas UI that:
    1. Shows video playback with extracted stick figure overlay.
    2. Lets builder scrub through frames.
    3. Builder clicks to mark keyframe beats (beat 0.0, 1.0, 2.0, etc.).
    4. Shows selected keyframes as stick figures side-by-side.
    5. Lets builder drag individual joints to adjust extracted poses.
    6. Preview: renders the resulting move in the behind-the-mestre projection.
    **Done when:** Builder can load a video, extract poses, select keyframes, adjust joints, and preview the result as a behind-the-mestre stick figure.

  - [ ] 3c.4 Move JSON export
    **What:** Export selected keyframes as a valid Move JSON file:
    1. Assembles keyframes with beat offsets.
    2. Sets entry_pose, exit_pose, entry_stance, and exit_stance from the canonical ginga half-stances.
    3. Sets the move's `beat_anchors` and any easing segments.
    4. Runs bone-length enforcement on all keyframes.
    5. Validates against MoveSchema.
    6. Saves to `content/moves/{id}.json`.
    **Done when:** Exported Move JSON validates against MoveSchema and renders correctly in the behind-the-mestre view.
    **DO NOT:** Skip bone-length enforcement. Collapse ginga to one static stance.

  - [ ] 3c.5 Pose-extractor kill/keep gate
    **What:** Test the tool on one selected kick, both sides.
    **Gate:** Keep MediaPipe only if it clearly speeds up authoring validated keyframes versus the manual-adjust baseline. Usable means valid Pose with `hip_world`, grounded behind-the-mestre preview, and less correction time than drawing from scratch.
    **Decision:** If the gate is ambiguous, remove MediaPipe extraction and keep only manual-adjust UI before kick authoring.

---

## Phase 2: Content Authoring (Ginga + Two Kicks Both Sides + Raw-Note Glossary Seed)

- [ ] 4. Phase 2 — Content
  - [ ] 4.1a Ginga corpus note + move JSON (author first, before kicks)
    **Files:** `content/reference-corpus/first-ship/ginga.md`, `content/ontology/ginga.json`, `content/moves/ginga.json`
    **Why first:** Ginga defines the two canonical half-stances for the kick entries/exits and the ginga-in-browser proof (3, 3b) depends on it. Author this before the selected kicks.
    **Done when:** Ginga corpus note exists, ontology validates, move JSON validates against MoveSchema, includes both left/right half-stances, and ginga renders correctly in the behind-the-mestre proof.

  - [ ] 4.1b Select two basic kicks + write corpus notes
    **Files:** `content/reference-corpus/first-ship/{selected_kick_id}.md` × 2
    **Each:** canonical id, semantic aliases, known_variations, source pointers or raw-note provenance, mechanics summary, both-side keyframe plan, rights metadata. Dirty raw-note spellings stay in parser fixtures rather than ontology aliases.
    **Done when:** Two kick IDs are selected by the builder, both notes exist, and the builder confirms they are basic/useful from the behind-the-mestre view.

  - [ ] 4.2 Ontology JSON for ginga + two kicks + raw-note glossary seed
    **Files:** `content/ontology/{id}.json` for ginga, two selected kicks, and glossary-only raw-note entries
    **Each:** canonical name, aliases, category, mechanics_summary, source_refs, lineage_tags, variation_of, known_variations, has_animation: true, review_status: BuilderValidated. Content posture follows the builder's Regional/contemporânea school context; Taylor/*Capoeira 100* source spine is explicit where used.
    **Raw-note glossary seed:** Include recognizable unanimated entries from `docs/raw-notes-input.md` such as `au`, `chapa`, `negativa`, `gancho`, `bencao_kick`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia` with `has_animation: false`. Uncertain forms stay out of parser fixtures until the builder chooses a canonical normalization.
    **Alias policy:** Semantic aliases only. Raw misspellings, phonetic spellings, and typo-heavy notes live in fuzzy/correction fixtures.
    **Done when:** All validate against OntologyEntrySchema.

  - [ ] 4.3 Move JSON for two selected kicks, both sides
    **Files:** `content/moves/{canonical_id}__from_left_forward.json` and `content/moves/{canonical_id}__from_right_forward.json` for each selected kick (4 kick files total; ginga already done in 4.1a)
    **Each:** 18-joint hip-local poses plus `hip_world`, ≥ 2 keyframes, side-specific execution, entry/exit poses from the correct canonical ginga half-stances, entry_stance, exit_stance, `beat_anchors`, duration_beats, optional easing segments.
    **Authoring workflow:** Use the pose extraction tool (3c) only if it clearly helps; otherwise hand-edit/manual-adjust JSON. Runtime mirroring is not first ship. If mirroring is used as an authoring shortcut, export a separate Move JSON, review it independently, and record `mirrored_from` in the reference-corpus note.
    **Human review:** Each kick side renders in the behind-the-mestre view and is reviewed against Gold Regional Standard rubric (side appropriateness, beat anchor, phrasing, and groundedness included).
    **Done when:** Both kicks validate against MoveSchema on both sides. Entry/exit stances are correct. Builder signs off on each kick side.

  - [ ] 4.4 São Bento Grande de Regional toque JSON
    **File:** `content/toques/sao_bento_grande_de_regional.json`
    **Done when:** Validates against ToqueSchema. `generateBeatEvents` produces correct events.

  - [ ] 4.5 Parser correction seed
    **File:** `content/parser-fixtures/correction-seed.json`
    **Done when:** Parser resolves `jinga` to `ginga`, both selected kick names, and glossary-only raw-note terms to `has_animation: false` entries where normalized. This is a first-ship parser fixture for deterministic correction coverage, not the Phase 2 eval harness.

---

## Phase 3: UI Loop (Parse → Edit → Play → Save → Export)

- [ ] 5. Phase 3 — UI
  - [ ] 5.1 Content loading + in-browser parse integration
    **Files:** `packages/web/src/content/`, `packages/web/src/components/PromptInput/`, `packages/shared/src/parser/*`
    **Done when:** Web app fetches static ontology/move/toque JSON via Vite, parses with Zod, calls `parsePrompt` directly in-browser, and returns valid sequences with no HTTP/API boundary.

  - [ ] 5.2 IndexedDB storage backend
    **Files:** `packages/web/src/storage/StorageBackend.ts`, `IndexedDBStorageBackend.ts`
    **Tests:** Save → load → identical. List, delete, export, import. One transaction per save; injected transaction failure leaves no partial write and surfaces `save_failure`. `edit_history` capped at newest 100 entries on save. Export library JSON and import library JSON validate lockstep schema version before writing.

  - [ ] 5.3 SystemStatus store + WarningsPanel
    **Files:** `packages/web/src/stores/systemStatus.ts`, `packages/web/src/components/WarningsPanel/`
    **Done when:** 10 warning kinds (`low_confidence_parse`, `unresolved_parse`, `no_animation`, `export_failure`, `incomplete_toque_pattern`, `save_failure`, `ontology_load_failure`, `toque_load_failure`, `schema_version_mismatch`, `stance_override`). Warnings push and render. No other warning mechanism.

  - [ ] 5.4 StickFigureRenderer
    **LLD Reference:** LLD-6.2
    **Done when:** Renders projected pose with correct colors, line widths, ground plane, downbeat flash.

  - [ ] 5.5 PlaybackEngine
    **LLD Reference:** LLD-5.1
    **Done when:** play/pause/scrub work. Subscribers notified. rAF loop.

  - [ ] 5.5a Minimal beat cue
    **Files:** `packages/web/src/playback/MinimalBeatCue.ts`
    **Done when:** BeatClock-driven click/thump plays during preview/playback at gain `0.3` (about -10.5 dB), can be muted or adjusted, schedules from the same BeatClock tick as downbeat flash, and is never included in first-ship WebM export.

  - [ ] 5.6 PromptInput + Parse flow
    **Done when:** Type prompt → Parse → chip strip with confidence indicators. Chips with confidence `<= 0.70` render with warning styling and produce `low_confidence_parse` warnings. Unresolved spans produce `unresolved_parse` warnings through `SystemStatus`.

  - [ ] 5.7 SequenceEditor (chip correction)
    **Done when:** Swap, reorder, insert, delete. Inline move preview. Edit history follows the spec semantics: swap = replace at position, reorder = move position to `to_position`, insert = insert new move at position, delete = remove old move at position.

  - [ ] 5.8 Behind-the-mestre playback view
    **Done when:** Canvas renders the behind-the-mestre view driven by PlaybackEngine. Controls. Beat indicator. Minimal beat cue active unless muted. First frame < 1s. Preview/playback uses the shared `computeNormalizationBox` sampling policy and normalization logic required by export.

  - [ ] 5.9 Save/Load with notes
    **Done when:** Save with name + tags + notes. Load from library. Persists across restarts. First launch loads 1–2 builder-authored example LibraryEntry seeds; at least one messy 6–10-token seed intentionally includes recognized `no_animation` placeholders with a note that partial coverage is expected. Empty-state copy frames the workflow as "capture what your mestre showed today." Library export/import JSON works for backup and sharing.

  - [ ] 5.10 WebM video export with tempo override
    **Done when:** Export dialog with tempo (BPM) input and estimated duration display. Tempo override is export-only — does not mutate loaded sequence or playback tempo. WebM via MediaRecorder completes in ≤ (sequence duration at export tempo + 5s). Silent. Download triggers with `{sequence_name}_{toque_id}_{tempo_bpm}bpm_{YYYYMMDD_HHmmss}.webm`. Export uses the same `computeNormalizationBox` sampling policy and normalization logic as preview/playback; recomputation is allowed only when framing is equivalent. MP4/GIF are not first ship; MP4 is the higher-priority next export.

  - [ ] 5.11 Human UX review
    **Human review:** Builder tests full loop: messy prompt → correct chips → play → save → reload → export.
    **Perf checks:** parser-core benchmark (< 10ms), end-to-end parse UX benchmark (< 500ms).
    **Done when:** Builder confirms loop works and feels trustworthy.

  - [ ] 5.12 Dev timing overlay
    **Done when:** In `import.meta.env.DEV`, overlay is visible by default or available through a local toggle and reports parser-core latency, frame time, first-frame latency, export timing, and beat-clock drift.

---

## Post-MVP Backlog — Preserved, Not Deleted

- LLM-based parser with LLMProvider interface
- Rust/WASM engines with golden-vector CI
- Multi-angle views: Mirror, SideProfile, OverTheShoulder, Overhead
- Jogo mode: P2 rendering, SyncBlocks, InteractionWindows
- Sound release: Web Audio bateria, per-instrument controls, audio-bearing export
- MovementCritiqueModel: local movement-domain ML, structured critique
- Movement glossary intelligence: design-first glossary taxonomy for action primitives, movement qualities, and likely loaded muscle-group tags; keep muscle tags human-reviewed and do not claim EMG-level activation
- Video-to-Move ingestion pipeline: post-MVP staged pipeline only after first-ship content loop works. TODO in design, not first-ship tasks: pose extraction → normalization/smoothing → beat alignment (metronome/click-track preferred, manual fallback) → keyframe distillation → anchor/easing inference → builder review
- Automated book ingestion: six-pass layered corpus
- Carybé renderer: style transfer, ONNX, legal assessment
- Suggestion engine: heuristic + ML upgrade, cold-start gate
- Eval harness: 20+ labeled prompts, CI regression
- General-purpose user-facing authoring UI: draggable joints, keyframe management (distinct from internal pose-extractor shipped in Phase 1.75)
- Complex notes: NoteType, TimestampedNote, SessionNote
- CLI toolkit: Rust and TS CLIs with JSON I/O
- Content expansion: animate glossary-only entries from the raw-note seed, including aú, negativa, chapa, bênção, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, and rabo-de-arraia; source-validated Mestre Bimba preset sequências; 4 toques; 100–150 ontology entries; variant-aware glossary entries across Regional, Angola, and contemporânea
- Bimba preset unlock map: Primeira after `bencao_kick`; Segunda after `negativa` + `role`; Terceira onward after later compasso/aú/rabo-de-arraia vocabulary
- Full ops apparatus: filesystem gates, three-lane review, worktree workflow, task ledger
