# Implementation Plan — Capoeira Sequencia MVP (v4)

## Overview

TypeScript-only MVP. Zod schemas as source of truth. Deterministic parser. 18-joint hip-local skeleton with `hip_world`. Movement Studio builds the glossary/connection graph and canonical pose strips. No Rust, no WASM, no runtime LLM dependency.

**Build order:** scaffold → Zod schemas + TS pose/rhythm/parser/source/graph helpers → Movement Studio shell → ginga substrate/reference data → three-angle capture for `bencao` and selected circular-kick candidates → one-move authoring pipeline proof through Studio → content authoring (`bencao` + selected circular kick, both sides, small reviewed connection graph seed, plus raw-note glossary seed) → UI loop (parse → inspect pose strips/edges → edit → save → export) → hardening.

**Export:** Silent WebM video via MediaRecorder with tempo override. MP4 is the higher-priority post-MVP share export; GIF is an easy lower-priority add after MP4.

**Ops:** One branch per slice. `npm test` before merge. Human review on content and UX changes.

**Testing:** Unit tests with specific examples as primary approach. Property tests (fast-check) for schema round-trips and engine determinism only. vitest for all TS.

**Phase-number note:** The numbered phases in this implementation plan are build slices. They are not the same as the product roadmap phase labels in `requirements.md` and `design.md` after first ship.

---

## Phase 0: Scaffold

- [ ] 1. Phase 0 — Scaffold
  - [ ] 1.1 Initialize npm workspaces monorepo
    Create the directory tree and configuration files.
    **Files:**
    - `package.json` — npm workspaces: `["packages/shared", "packages/web", "tools/movement-studio"]`
    - `packages/shared/package.json` — dependencies: `zod`; explicit `exports` and `types` fields. Dev: `vitest`, `typescript`
    - `packages/web/package.json` — dependencies: `react`, `react-dom`, `zustand`. Dev: `vite`, `@vitejs/plugin-react`, `vitest`, `typescript`
    - `tools/movement-studio/package.json` — dependencies: `@mediapipe/tasks-vision`, `@capoeira/shared`. Dev: `vite`, `typescript`
    - `tools/movement-studio/vite.config.ts` — Vite dev server on port 5174
    - `tools/movement-studio/tsconfig.json`
    - `justfile` — commands: `dev-web`, `dev-movement-studio`, `test`, `test-all`, `lint`, `build`
    - `.env.example` — `DEFAULT_TOQUE`, `APP_ENV`
    - `.gitignore` — node_modules, dist, .env, .local/, .DS_Store
    - Empty directories with `.gitkeep` placeholders where git must track them: `content/ontology/`, `content/moves/`, `content/substrates/`, `content/sources/source-clips/`, `content/sources/pose-traces/`, `content/capture/bencao/rear/`, `content/capture/bencao/side/`, `content/capture/bencao/front_oblique/`, `content/capture/queixada/rear/`, `content/capture/queixada/side/`, `content/capture/queixada/front_oblique/`, `content/capture/meia_lua_de_frente/rear/`, `content/capture/meia_lua_de_frente/side/`, `content/capture/meia_lua_de_frente/front_oblique/`, `content/toques/`, `content/reference-corpus/first-ship/`, `content/parser-fixtures/`, `content/seeds/library/`, `.local/exports/`, `tests/fixtures/gold-path/`
    **Done when:** `npm install` succeeds, `npm test -w packages/shared` runs, `npm run dev -w tools/movement-studio` starts Vite on port 5174, all directories exist, and large raw capture files are ignored while lightweight `.gitkeep`/log files are tracked.
    **DO NOT:** Add Rust, Cargo.toml, crates/, Python, Docker.

  - [ ] 1.2 Create CI workflow and PR template
    **Files:** `.github/workflows/ci.yml` (lint, test-shared, test-web, test-movement-studio), `.github/pull_request_template.md`
    **Done when:** CI YAML is valid, PR template exists.

---

## Phase 1: Zod Schemas + TS Engines + Deterministic Parser

- [ ] 2. Phase 1 — Core Modules
  - [ ] 2.1 Zod schemas for all v1 types
    **LLD Reference:** LLD-1.1 through LLD-1.8
    **Files:** `packages/shared/src/schemas/skeleton.ts`, `graph.ts`, `rhythm.ts`, `sequence.ts`, `library.ts`, `ontology.ts`, `source.ts`, `index.ts`
    **Tests:** Round-trip for Pose (18 joints + `hip_world`), Move (≥3 canonical panels including entry/action/exit, panel `source_point_ref`, stance fields, `beat_anchors`), RelationshipEdge (including connection kinds and `confidence_level`), Combination, Toque, Sequence (`substrate_id` + `initial_stance` defaults), LibraryEntry, OntologyEntry, SourceClip, and ExtractedPoseTrace. Include Move and Sequence fixtures using `paralela` entry/exit even though first-ship content does not exercise it. Invalid data rejected, including out-of-range beat anchors, beat anchors that miss canonical panel beats without `allow_interpolated`, overlapping optional easing, easing outside `[0, duration_beats]`, third-party SourceClips treated as cleared geometry, mismatched trace timestamp/pose lengths, and RelationshipEdge records without `confidence_level`. Rendered content with `review_status: AutoExtracted` is rejected unless `has_rendering: false`. Lockstep `APP_SCHEMA_VERSION` mismatch rejects at top-level and nested schemas.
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

  - [ ] 2.3 Optional interpolation module
    **LLD Reference:** LLD-2.2
    **File:** `packages/shared/src/engine/interpolate.ts`
    **Tests:** t=0 → p0, t=1 → p1, midpoint smooth, epsilon guard throws.
    **Scope note:** This is cheap to keep as a future-animation utility, but MVP rendering must not depend on it.

  - [ ] 2.4 Bone-length enforcement
    **LLD Reference:** LLD-2.3
    **File:** `packages/shared/src/engine/bones.ts`
    **Tests:** After enforcement, every bone within 0.001 of canonical.

  - [ ] 2.5 Behind-the-mestre projection
    **LLD Reference:** LLD-2.4
    **File:** `packages/shared/src/engine/project.ts`
    **Exports:** `computeNormalizationBox(poses, camera)` → `BoundingBox`, `projectPose(pose, camera, box)` → `ProjectedPose`
    **Tests:** 18 joint pairs, 17 connections, all coords in [0,1]. Stable normalization: `computeNormalizationBox` called once across all canonical panels/sampled sequence poses, then multiple `projectPose` calls produce consistent framing. Preview, playback, and export use identical sampling policy and normalization logic; export recomputation is accepted only when framing is equivalent. Verify ginga substrate framing plus `bencao` and the selected circular kick read from the behind-the-mestre view on both sides. No mutable state hidden in module.

  - [ ] 2.6 Pose panel engine (panelAt + sequencePanels)
    **LLD Reference:** LLD-2.5
    **File:** `packages/shared/src/engine/panels.ts`
    **Tests:** Determinism (fast-check), valid poses for known panel IDs/indices, bone enforcement, out-of-range panel → error. Stance alternation matrix covers default across N moves from `initial_stance`, explicit override, mismatched adjacent stances, and explicit same-side override warning behavior. Continuous `poseAt`/`sequencePoses` is post-MVP unless it comes nearly free.

  - [ ] 2.7 Rhythm engine (BeatClock + generateBeatEvents)
    **LLD Reference:** LLD-3.1
    **File:** `packages/shared/src/engine/rhythm.ts`
    **Tests:** BeatClock round-trip within 1e-9, deterministic events. Stroke legality is enforced by Zod at schema parse time (see 2.1a); `validateToque` checks structural/semantic consistency only (e.g. bar_length > 0, events within bar bounds). Test that `validateToque` does NOT re-check stroke enum values.

  - [ ] 2.8 Deterministic fuzzy parser
    **LLD Reference:** LLD-4.1, LLD-4.2
    **Files:** `packages/shared/src/parser/aliasResolver.ts`, `packages/shared/src/parser/fuzzyParser.ts`, `content/parser-fixtures/correction-seed.json`
    **Tests:** Messy prompt resolves `jinga` to substrate/glossary `ginga`, resolves `bencao` and the selected circular kick through exact aliases, and resolves representative raw-note typos through fuzzy/correction fixtures without adding them as canonical aliases. Multi-word aliases resolve. Hyphenated aliases are not fragmented incorrectly. Diacritics normalize (`bênção` = `bencao`). `fient`/`feint`/`fenit` become annotations/modifiers, not standalone moves. `content/parser-fixtures/correction-seed.json` is deterministic, builder-approved, and test-covered. This file is a parser test fixture, not the Phase 2 eval harness. Empty → error. Unknown → unresolved span. No network, no async, parser core < 10ms. Tie-break: equal-distance candidates resolve deterministically per tie-break rules (exact > longest span > lower distance > canonical ID lexical). Ontology loaded in canonical-ID sort order before building alias map.

  - [ ] 2.9 Golden-vector fixture enforcement
    **Files:** `tests/fixtures/golden-vectors/*.json`, package-level vitest suites
    **Tests:** Interpolation, bone enforcement, projection, and motion known-input → expected-output vectors. Fixture drift fails `npm test` in v1 and blocks merge.

---

## Phase 1.5: Capture + One-Move Pipeline Proof

This phase is the real schedule hinge. The critical proof is not that parser, renderer, storage, or export code exists; it is whether one side of one move can be captured, reviewed, corrected, and accepted as a mechanically trustworthy teaching artifact quickly enough to repeat.

- [ ] 3. Capture setup and ginga substrate reference
  **Depends on:** 2.1–2.7
    **Budget:** 0.5–1 builder-day including actual filming setup.
    **What:**
    1. Create `content/substrates/ginga.json` or equivalent substrate/reference artifact with reviewed `left_forward` and `right_forward` half-stances, default alternation metadata, and optional weight-change beat anchors. This is not a rendered Move JSON and is not counted as a first-ship rendered artifact.
    2. Create `content/reference-corpus/first-ship/capture-protocol.md` documenting the Sony a7R III setup: tripod/stand, 50mm equivalent preferred, 35mm acceptable, whole-body framing, clear light, no ultra-wide, no handheld, no low light, no extreme telephoto.
    3. Create `content/reference-corpus/first-ship/ginga-substrate.md` documenting ginga as substrate/base vocabulary: stance alternation, entry/exit reference, parser recognition, and non-rendered first-ship posture.
    4. Confirm capture folders exist for `bencao`, `queixada`, and `meia_lua_de_frente` under rear/side/front_oblique. `bencao` is mandatory; `queixada` and `meia_lua_de_frente` are circular-kick candidates for the second rendered slot.
    **Human review:** Builder confirms the capture setup and substrate stance references are usable before filming.
  **Done when:** Substrate/reference files exist, capture folders exist, and the builder confirms the protocol.
  **DO NOT:** Make rendered ginga a hard delivery artifact.

- [ ] 3a. Gold path fixture bundle
  **Depends on:** 3
  Create one blessed fixture bundle that serves as the single source of truth for all agents and review lanes:
  1. `tests/fixtures/gold-path/prompt.txt` — the messy 7-movement prompt
  2. `tests/fixtures/gold-path/expected-parse.json` — expected ParseResult, including `initial_stance`
  3. `tests/fixtures/gold-path/library-entry.json` — one saved LibraryEntry using `bencao`, the selected circular kick, substrate `ginga`, and honest `no_rendering` placeholders
  4. `tests/fixtures/gold-path/metadata.json` — expected rendered sequence panel count, optional relationship edge ID if a reviewed edge exists, total beats, and export duration at fixture tempo
  **Done when:** Fixture files exist and are used by parser tests and integration tests. Fixture drift fails `npm test` and blocks merge.
  **Later add-on (after 5.10):** `tests/fixtures/gold-path/export-snapshot.webm` — reference export added once WebM export is implemented.

- [ ] 3b. One-move capture packet
  **Depends on:** 3
  Create the smallest real capture packet for one side of `bencao` or the selected circular kick before the full content-authoring phase.
  **Files:** raw/linked capture or a local manifest under `content/capture/{move_id}/{rear,side,front_oblique}/`, plus a draft note at `content/reference-corpus/first-ship/{move_id}.md`
  **What:** rear/side/front-oblique clips or local references, ownership/permission status, initial canonical point table (`entry`, action/impact, `exit`), and a short mechanics note.
  **Done when:** The builder can point the authoring tool at a concrete reference packet without waiting for full corpus authoring.

---

## Phase 1.75: Movement Studio (Internal Authoring)

- [ ] 3c. Phase 1.75 — Movement Studio (Internal Builder-Only Authoring UI)
  **Purpose:** Internal builder-only studio for constructing the glossary asset: SourceClip provenance, MediaPipe pose traces, manual canonical panel correction, candidate keyframes, and movement connection edges. Not user-facing. Distinct from the post-MVP general-purpose authoring UI (see backlog), which is a user-facing visual editor for creating pose panels, graph edges, and later animation data from scratch.
  **Build model:** Standalone Vite app registered as an npm workspace package at `tools/movement-studio/`. Launched with `npm run dev -w tools/movement-studio` (port 5174). Imports `@capoeira/shared` for schemas, constants, and projection. No backend dependency — runs entirely client-side.
  **Depends on:** 2.1 (Zod schemas), 2.2 (skeleton constants), 2.5 (behind-the-mestre projection), 1.1 (scaffold includes `tools/movement-studio` in workspaces)

  - [ ] 3c.1 Movement Studio shell and SourceClip ingest
    **What:** Minimal in-browser Vite app that:
    1. Creates/edits manual canonical panels (`entry`, action panel, `exit`) without requiring video.
    2. Registers SourceClip metadata: URI/reference, ownership or permission status, move guess, lineage tags, camera view, quality, optional segment bounds, notes.
    3. Accepts local builder-owned/cleared video file upload (mp4/webm, short clips).
    4. Persists draft SourceClip JSON for review/export.
    **File:** `tools/movement-studio/` — standalone Vite app (npm workspace package). `index.html` is the Vite entry point, source in `src/`.
    **Build/run:** `npm run dev -w tools/movement-studio` starts Vite on port 5174.
    **Done when:** Builder can create panels manually, register a SourceClip, and load a local video. Vite dev server starts cleanly.
    **DO NOT:** Add YouTube URL fetching, server-side processing, or Python dependencies.

  - [ ] 3c.2 MediaPipe trace extraction and 33 → 18 joint mapping
    **What:** Map MediaPipe Pose's 33 landmarks to the project's 18-joint skeleton.
    **Mapping strategy:**
    - Direct maps: Head(0←nose), Neck(←midpoint shoulders), LeftShoulder(←11), RightShoulder(←12), LeftElbow(←13), RightElbow(←14), LeftWrist(←15), RightWrist(←16), LeftHip(←23), RightHip(←24), LeftKnee(←25), RightKnee(←26), LeftAnkle(←27), RightAnkle(←28), LeftFoot(←31), RightFoot(←32)
    - Derived: Hip(←midpoint 23,24), Chest(←midpoint Hip and Neck for waist rotation)
    - Coordinate transform: MediaPipe outputs normalized 2D (x,y,z with z as depth estimate). Convert to hip-centered 3D coordinates matching the project's pose format.
    **Files:** `tools/movement-studio/src/traceExtractor.ts`, `tools/movement-studio/src/jointMapper.ts`
    **Tests:** Mapped pose has exactly 18 joints plus `hip_world`. ExtractedPoseTrace timestamps match mapped pose count. Bone lengths are plausible. Hip local joint is origin; `hip_world` carries world placement.
    **Done when:** The app runs MediaPipe on a local SourceClip, stores an ExtractedPoseTrace draft, and converts output to valid `Pose` per `PoseSchema`.

  - [ ] 3c.3 Candidate keyframes, canonical panel selection, and preview UI
    **What:** Minimal Canvas UI that:
    1. Shows video playback with extracted stick figure overlay.
    2. Lets builder scrub through frames.
    3. Suggests candidate frames from foot/hip extrema, torso rotation changes, direction reversals, stance switches, and foot-near-ground moments.
    4. Builder marks exactly three starting canonical capture points (`entry`, action/impact, `exit`) with `capture_asset_id`, timestamp/frame, side, angle, kind, and short rationale.
    5. Builder converts those points into canonical panels and assigns kind/label/optional beat offset.
    6. Shows selected panels as stick figures side-by-side like a comic strip.
    7. Lets builder drag individual joints to adjust extracted poses.
    8. Preview: renders the resulting move as a behind-the-mestre pose strip.
    9. Builder may add a fourth or fifth canonical point/panel only after noting why three points are insufficient.
    **Done when:** Builder can create/load a SourceClip, inspect trace suggestions, draft poses, select panels, adjust joints, and preview the result as a behind-the-mestre pose strip.

  - [ ] 3c.4 Relationship editor and connection graph drafting
    **What:** Minimal editor for drafting RelationshipEdge JSON while the builder reviews a move:
    1. Select `from_id`, `to_id`, and kind (`natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`, `same_family`, `variation_of`, etc.).
    2. Capture lineage tags, rationale, source refs, review status, and `confidence_level`.
    3. Show existing edges for the current move and allow edits.
    4. Keep suggested edges as `AutoExtracted` until builder validates.
    **Done when:** Builder can create at least one reviewed RelationshipEdge draft between rendered or unrendered glossary nodes.
    **DO NOT:** Autogenerate trusted edges from pose similarity alone.

  - [ ] 3c.5 Move and Relationship JSON export
    **What:** Export selected canonical panels and reviewed graph edges as valid JSON:
    1. Assembles canonical panels with source canonical point metadata, panel kind, labels, poses, and optional beat offsets.
    2. Sets entry_pose, exit_pose, entry_stance, and exit_stance from the canonical ginga substrate half-stances.
    3. Sets the move's `beat_anchors` and any easing segments.
    4. Runs bone-length enforcement on all canonical panels.
    5. Validates against MoveSchema.
    6. Validates SourceClip, ExtractedPoseTrace, and RelationshipEdge JSON when present.
    7. Saves/hands off JSON for `content/moves/{id}.json`, `content/sources/source-clips/{id}.json`, `content/sources/pose-traces/{id}.json`, and `content/relationships/{edge_id}.json`.
    **Done when:** Exported Move JSON validates against MoveSchema, related source/trace/relationship JSON validates, and the move renders correctly in the behind-the-mestre view.
    **DO NOT:** Skip bone-length enforcement. Collapse ginga to one static stance. Require continuous animation.

  - [ ] 3c.6 MediaPipe usefulness gate
    **What:** Test the tool on one rendered movement, both sides.
    **Gate:** Keep MediaPipe in the authoring path when it clearly speeds up trace review, candidate keyframe selection, or panel drafting versus the manual-adjust baseline. Usable means auditable ExtractedPoseTrace, valid Pose with `hip_world`, grounded behind-the-mestre preview, and less correction time than drawing from scratch.
    **Decision:** If the gate is ambiguous for a movement, reduce MediaPipe to optional trace-inspection for that movement and keep manual correction as the default. Do not remove Movement Studio from the MVP path; it owns provenance, canonical points, panels, and graph authoring.

- [ ] 3d. Single rendered movement pipeline validation gate
  **Depends on:** 3b, 3c.1–3c.5
  One side of `bencao` or the selected circular kick through the content-authoring pipeline: captured reference → SourceClip registration → MediaPipe trace draft and/or manual drafting → builder marks three canonical capture points → manual correction → three canonical panels with non-null `source_point_ref` using `capture_asset_id` → Move JSON with entry/action/exit → at least one reviewed or explicitly rejected connection candidate → behind-the-mestre preview/projection dry run using shared helpers.
  **Human review:** Builder confirms the movement side passes the requirements-defined First-Ship Domain Review Rubric using rear, side, and front-oblique evidence.
  **Done when:** Builder signs off and the exported Move JSON validates. Hard gate before authoring the remaining three side-specific Move JSON files and raw-note glossary entries. Save/load and WebM export are verified later in tasks 5.9–5.11, after the UI/storage/export path exists.

---

## Phase 2: Content Authoring (Bencao + Selected Circular Kick Both Sides + Connection Graph Seed + Raw-Note Glossary Seed)

- [ ] 4. Phase 2 — Content
  - [ ] 4.1a Capture raw reference footage
    **Files:** raw footage, local manifests, or links under `content/capture/bencao/{rear,side,front_oblique}/`, `content/capture/queixada/{rear,side,front_oblique}/`, and optionally `content/capture/meia_lua_de_frente/{rear,side,front_oblique}/`; notes in `content/reference-corpus/first-ship/capture-log.md`
    **Protocol:** For `bencao` and the selected circular kick, capture each side with 5–10 repetitions from rear, side profile, and front/3-quarter front. Include at least one slow controlled repetition per side and normal-speed repetitions for rhythm/flow validation. Rear is the shipping angle. Side is the correction authority. Front-oblique validates guard/crossing/torso rotation. Angles are independent references; no synchronized multi-camera timing or calibration is required.
    **Done when:** Capture log records `capture_asset_id`, angle, side, date, lens/framing notes, ownership/permission status, and which takes are preferred for panel extraction.

  - [ ] 4.1b Write corpus notes for fixed rendered movements
    **Files:** `content/reference-corpus/first-ship/bencao.md`, `content/reference-corpus/first-ship/{selected_circular_kick}.md`, and a short selection note comparing `queixada` vs `meia_lua_de_frente`
    **Each:** canonical id, semantic aliases, variation axes, SourceClip/capture pointers using `capture_asset_id`, builder-selected canonical point table, supporting source pointers or raw-note provenance, mechanics summary, both-side three-panel plan, requirements-defined per-panel rationale, rights metadata, side/front validation notes, and connection rationale for any promoted RelationshipEdge. Dirty raw-note spellings stay in parser fixtures rather than ontology aliases.
    **Differentiation gate:** Rear-view pose strips must keep `bencao` visually distinct from the selected circular kick. The builder compares `queixada` and `meia_lua_de_frente`; if the default circular choice reads ambiguously or collapses with the other candidate, select the clearer one or defer the ambiguous movement.
    **Done when:** Both notes exist and the builder confirms each side passes the requirements-defined domain review bar.

  - [ ] 4.2 Ontology JSON for ginga substrate + two rendered movements + raw-note glossary seed
    **Files:** `content/ontology/{id}.json` for ginga, `bencao`, the selected circular kick, the unselected circular candidate as `has_rendering: false` if normalized, and glossary-only raw-note entries
    **Each:** canonical name, aliases, category, mechanics_summary, source_refs, lineage_tags, variation_axes, has_rendering, review_status. `ginga` has parser/substrate semantics but `has_rendering: false` in first ship. Content posture follows the builder's Regional/contemporânea school context; Taylor/*Capoeira 100* source spine is explicit where used and is not geometry authority.
    **Raw-note glossary seed:** Include recognizable unrendered entries from `docs/raw-notes-input.md` such as `au`, `chapa`, `negativa`, `gancho`, `vingativa`, `parafuso`, `macaco`, `rasteira`, `role`, `banda`, `queda_de_rins`, `passada`, and `rabo_de_arraia` with `has_rendering: false`. `bencao` is rendered first-ship content, not glossary-only. Uncertain forms stay out of parser fixtures until the builder chooses a canonical normalization.
    **Alias policy:** Follow the requirements-defined alias/variation policy. Raw misspellings, phonetic spellings, and typo-heavy notes live in fuzzy/correction fixtures.
    **Done when:** All validate against OntologyEntrySchema.

  - [ ] 4.3 Move JSON pose strips for `bencao`, both sides
    **Files:** `content/moves/bencao__from_left_forward.json`, `content/moves/bencao__from_right_forward.json`
    **Each:** 18-joint hip-local poses plus `hip_world`, three starting canonical panels (`entry`, action/impact, `exit`) traced to builder-selected capture points via `capture_asset_id`, side-specific execution, entry/exit poses from the correct canonical ginga substrate half-stances, entry_stance, exit_stance, `beat_anchors`, duration_beats, optional future easing/keyframes.
    **Authoring workflow:** Use Movement Studio (3c) for source registration, trace inspection, canonical point preservation, manual correction, and export. Runtime mirroring is not first ship. If mirroring is used as an authoring shortcut, export a separate Move JSON, review it independently, and record `mirrored_from` in the reference-corpus note.
    **Human review:** Each side renders in the behind-the-mestre view and is reviewed against the requirements-defined First-Ship Domain Review Rubric using side/front capture as validation.
    **Done when:** Both `bencao` files validate against MoveSchema. Entry/exit/action panels and stances are correct. Builder signs off on each side.

  - [ ] 4.4 Move JSON pose strips for selected circular kick, both sides
    **Files:** `content/moves/{selected_circular_kick}__from_left_forward.json`, `content/moves/{selected_circular_kick}__from_right_forward.json`
    **Each:** 18-joint hip-local poses plus `hip_world`, three starting canonical panels (`entry`, action/impact, `exit`) traced to builder-selected capture points via `capture_asset_id`, side-specific execution, entry/exit poses from the correct canonical ginga substrate half-stances, entry_stance, exit_stance, `beat_anchors`, duration_beats, optional future easing/keyframes. Add a fourth/fifth panel only if the builder records why three canonical points fail the teaching bar.
    **Human review:** Each side renders in the behind-the-mestre view and is reviewed against the requirements-defined First-Ship Domain Review Rubric using side/front capture as validation.
    **Done when:** Both selected circular-kick files validate against MoveSchema. Entry/exit/action panels and stances are correct. Builder signs off on each side.

  - [ ] 4.5 SourceClip and ExtractedPoseTrace JSON for first corpus packet
    **Files:** `content/sources/source-clips/{id}.json`, `content/sources/pose-traces/{id}.json`
    **Each SourceClip:** source URI/reference, rights posture, move guess, lineage tags, camera view, quality, optional segment bounds, notes.
    **Each ExtractedPoseTrace:** source clip ID, MediaPipe model metadata, timestamps, raw/draft trace availability, mapped 18-joint draft poses, confidence summary, normalization notes.
    **Done when:** At least one rendered movement side has auditable SourceClip metadata and an ExtractedPoseTrace or an explicit note explaining why the trace was not useful.

  - [ ] 4.6 RelationshipEdge JSON for first reviewed connection graph seed
    **Files:** `content/relationships/{edge_id}.json`
    **Each:** `from_id`, `to_id`, `kind`, `lineage_tags`, source refs or builder rationale, review status, `confidence_level`, optional numeric confidence.
    **Rule:** Do not force a relationship edge for `bencao` plus a circular kick. If both `queixada` and `meia_lua_de_frente` are selected/promoted, one `same_family` edge is valid. Otherwise, create reviewed edges only where raw notes, source clips, or builder knowledge support them. Edges may connect rendered and unrendered glossary nodes.
    **Done when:** A small reviewed graph seed exists, at least one configured edge validates, and the UI can show it. If the builder cannot defend any first-batch edge, this task becomes blocked rather than silently skipping the graph seed.

  - [ ] 4.7 São Bento Grande de Regional toque JSON
    **File:** `content/toques/sao_bento_grande_de_regional.json`
    **Done when:** Validates against ToqueSchema. `generateBeatEvents` produces correct events.

  - [ ] 4.8 Parser correction seed
    **File:** `content/parser-fixtures/correction-seed.json`
    **Done when:** Parser resolves `jinga` to substrate/glossary `ginga`, `bencao`, the selected circular kick, and glossary-only raw-note terms to `has_rendering: false` entries where normalized. This is a first-ship parser fixture for deterministic correction coverage, not the Phase 2 eval harness.

---

## Phase 3: UI Loop (Parse → Edit → Play → Save → Export)

- [ ] 5. Phase 3 — UI
  - [ ] 5.1 Content loading + in-browser parse integration
    **Files:** `packages/web/src/content/`, `packages/web/src/components/PromptInput/`, `packages/shared/src/parser/*`
    **Done when:** Web app fetches static ontology/move/relationship/toque JSON via Vite, parses with Zod, calls `parsePrompt` directly in-browser, and returns valid sequences with no HTTP/API boundary.

  - [ ] 5.2 IndexedDB storage backend
    **Files:** `packages/web/src/storage/StorageBackend.ts`, `IndexedDBStorageBackend.ts`
    **Tests:** Save → load → identical. List, delete, export, import. One transaction per save; injected transaction failure leaves no partial write and surfaces `save_failure`. `edit_history` capped at newest 100 entries on save. Export library JSON and import library JSON validate lockstep schema version before writing.

  - [ ] 5.3 SystemStatus store + WarningsPanel
    **Files:** `packages/web/src/stores/systemStatus.ts`, `packages/web/src/components/WarningsPanel/`
    **Done when:** 11 warning kinds (`low_confidence_parse`, `unresolved_parse`, `no_rendering`, `missing_relationship`, `export_failure`, `incomplete_toque_pattern`, `save_failure`, `ontology_load_failure`, `toque_load_failure`, `schema_version_mismatch`, `stance_override`). Warnings push and render. No other warning mechanism.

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
    **Done when:** Swap, reorder, insert, delete. Inline pose-strip preview plus visible relationship edges where available. Edit history follows the spec semantics: swap = replace at position, reorder = move position to `to_position`, insert = insert new move at position, delete = remove old move at position.

  - [ ] 5.8 Behind-the-mestre playback view
    **Done when:** Canvas renders the behind-the-mestre pose-strip view driven by PlaybackEngine/panel stepper. Controls. Beat indicator. Minimal beat cue active unless muted. First panel < 1s. Preview/playback uses the shared `computeNormalizationBox` sampling policy and normalization logic required by export.

  - [ ] 5.9 Save/Load with notes
    **Done when:** Save with name + tags + notes. Load from library. Persists across restarts. First launch loads 1–2 builder-authored example LibraryEntry seeds; at least one messy 6–10-token seed intentionally includes recognized `no_rendering` placeholders with a note that partial coverage is expected because only `bencao` and the selected circular kick render. Empty-state copy frames the workflow as "capture what your mestre showed today." Library export/import JSON works for backup and sharing.

  - [ ] 5.10 WebM video export with tempo override
    **Done when:** Export dialog with tempo (BPM) input and estimated duration display. Tempo override is export-only — does not mutate loaded sequence or playback tempo. WebM via MediaRecorder exports the pose-strip/beat-stepped view in ≤ (sequence duration at export tempo + 5s). Silent. Download triggers with `{sequence_name}_{toque_id}_{tempo_bpm}bpm_{YYYYMMDD_HHmmss}.webm`. Export uses the same `computeNormalizationBox` sampling policy and normalization logic as preview/playback; recomputation is allowed only when framing is equivalent. Gold-path fixture export smoke test passes. MP4/GIF are not first ship; MP4 is the higher-priority next export.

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
- Multi-angle views: Mirror, SideProfile, OverTheShoulder, Overhead. MVP captures side/front footage now for validation and future corpus, but does not ship those UI views.
- Jogo mode: P2 rendering, SyncBlocks, InteractionWindows
- Sound release: Web Audio bateria, per-instrument controls, audio-bearing export
- MovementCritiqueModel: local movement-domain ML, structured critique for panels, mechanics, and flow/edges
- Movement glossary intelligence: design-first glossary taxonomy for action primitives, movement qualities, likely loaded muscle-group tags, variation axes, and typed relationship edges; keep muscle tags human-reviewed and do not claim EMG-level activation
- Multi-modal ingestion pipeline: post-MVP staged pipeline only after first-ship content loop works. TODO in design, not first-ship tasks: description extraction → optional pose extraction → panel drafting → normalization/smoothing → beat alignment (metronome/click-track preferred, manual fallback) → optional animation keyframe distillation → edge proposal → builder review
- Automated book ingestion: six-pass layered corpus
- Optional stylized renderer / Carybé-inspired research: legal assessment first; fallback remains stick-figure pose strips
- Suggestion engine: graph-first heuristic + ML upgrade, cold-start gate
- Eval harness: 20+ labeled prompts, CI regression
- General-purpose user-facing authoring UI: draggable joints, panel/edge management, later keyframe management (distinct from internal pose-strip authoring tool)
- Complex notes: NoteType, TimestampedNote, SessionNote
- CLI toolkit: Rust and TS CLIs with JSON I/O
- Content expansion: render glossary-only entries from the raw-note seed, including rendered ginga, martelo, bênção, armada, aú, negativa, chapa, rasteira, cocorinha, meia-lua de compasso, macaco, parafuso, rolê, and rabo-de-arraia; authored transitions and optional continuous animation; source-validated Mestre Bimba Combination entries; 4 toques; 100–150 ontology entries; variant-aware glossary entries across Regional, Angola, and contemporânea
- Bimba preset unlock map: Primeira after `bencao`; Segunda after `negativa` + `role`; Terceira onward after later compasso/aú/rabo-de-arraia vocabulary
- Full ops apparatus: filesystem gates, three-lane review, worktree workflow, task ledger
