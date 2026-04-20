# Requirements Document — Capoeira Sequencia MVP (v2)

## Introduction

The Capoeira Sequencia MVP is a local-first web application that lets capoeira practitioners capture, visualize, iterate on, and share choreographed sequences of capoeira moves. A practitioner types a sequencia in freeform natural language — the messy shorthand scribbled during class — and the system parses it into a structured sequence, renders it as beat-correct single-player back-follow stick-figure animation, and lets the user iterate visually until the rendering matches what the instructor showed. Sequences are saved to a personal library with one freeform notes field and exported as shareable video clips.

The first shippable MVP is intentionally small: **solo mode only, one-player back-follow camera (GTA/RPG-style camera behind the player's back), one toque (São Bento Grande Regional), seven animated moves (ginga, armada, queixada, bênção/`bencao_kick`, martelo, meia-lua de compasso, meia-lua de frente), graphics-only playback, local save/load, Chrome-tested silent WebM video export with tempo override**. Everything else is a post-MVP release.

**Architecture:** TypeScript monorepo. React/Vite frontend with Canvas rendering, TypeScript motion and rhythm engines (~200–400 lines each), Hono backend for parsing and library management, Zod schemas as the single source of truth for all data contracts. No Rust, no WASM, no compiled-language boundary in v1. Rust/WASM engines are Phase 3 when cross-client determinism or headless rendering demands a compiled core.

**Parser:** Deterministic alias resolver. Normalize whitespace and punctuation, preserve valid intra-alias hyphens/spaces, resolve the longest matching alias spans first, then fuzzy-match remaining unmatched spans against canonical move aliases using Levenshtein distance (≤ 2). No LLM, no provider dependency, no timeout, no network latency. Parser-core execution is budgeted separately from end-to-end UX latency.

**ML is assistive, never authoritative.** The stick-figure renderer and first-ship editing work without any trained model. LLMs may help summarize book mechanics and propose rough keyframes during content authoring. Later, the MovementCritiqueModel may critique rendered movement locally. In every phase, builder review decides canonical content.

**Roadmap phases:**

1. **First shippable MVP (~25–40 builder-days):** Solo back-follow graphics loop with seven book-grounded moves, one toque, first ontology, deterministic parser, chip correction, local save/load, one notes field, warnings, Chrome silent WebM video export with tempo override. TypeScript-only.
2. **Content and UX expansion:** Batched move additions, fuller glossary, LLM-based parser, suggestions, richer notes, multi-angle solo views.
3. **Rust/WASM engines:** Rust motion-core and rhythm-core for cross-client determinism, headless rendering, golden-vector CI.
4. **Jogo and synchronization:** P2 rendering, SyncBlocks, InteractionWindows, Jogo view grid.
5. **Sound release:** Web Audio bateria, per-instrument controls, audio-bearing export.
6. **Corpus and stylization:** MovementCritiqueModel automation, automated book ingestion, Carybé training/rendering.

**Gold Regional Standard rubric — specific checkpoints:**
1. **Stance and base:** feet placement, weight distribution, stance width match the technique.
2. **Guard continuity:** hands stay in guard through transitions unless the technique explicitly drops guard. Guard position means wrists above waist level.
3. **Weight transfer:** visible weight shift on the correct beat, not just foot placement. Weight transfer direction matches the technique.
4. **Ground contact:** feet contact the ground plane at the right moments; no floating or sinking.
5. **Entry/exit shape:** starting and ending body positions match the canonical technique. Entry pose of move N+1 is compatible with exit pose of move N.
6. **Rhythm alignment:** keyframe timing aligns with São Bento Grande Regional beat structure.
7. **Back-Follow readability:** the technique is recognizable from the back-follow camera — stance width, torso rotation, kick arcs, and guard are all visible.
8. **Technique identity:** a capoeira practitioner watching the stick figure would identify the correct move name.

**Back-Follow camera justification:** Back-follow is the most humane angle for a learner — you're behind a mestre watching their movement, learning the way you actually learn in a roda. This is a deliberate pedagogical design choice, not a placeholder. It makes stance width, guard, weight transfer, torso rotation, forward steps, and kick arcs readable. Side profile is Phase 2.

---

## Effort Estimation

Estimates are in **builder-days**. S = 1–2 days, M = 3–5 days, L = 6–10 days.

**First shippable MVP: ~25–40 builder-days.** Covers Zod schemas, TS motion/rhythm engines, ginga-in-browser proof, one toque, seven human-aided book-grounded moves, first ontology, deterministic parser, chip editor, back-follow playback, save/load, Chrome silent WebM video export with tempo override, WarningsPanel, and targeted unit + property tests.

The primary implementation lane is the builder plus a high-capability coding/review model chosen per slice. Local agents, Codex, Google AI Pro, or other tools may be used depending on task risk, cost, and fit.

**Performance budget:**
| Metric | Target | Notes |
|--------|--------|-------|
| Parser core latency | < 10ms | Deterministic alias resolution only, no network |
| First frame after Play | < 1s | TS engine, no WASM cold start |
| 30s WebM export | < 30s | Browser MediaRecorder, silent |
| Frame rate | 30 fps | Canvas 2D stick figure |

End-to-end perceived parse time, including frontend request/response and render/update, should remain under 500ms for first-ship inputs.

---

## Glossary

- **Sequencia**: A choreographed sequence of capoeira moves played to a specific toque
- **Move**: A named capoeira technique with keyframe-based motion data and duration in beats
- **Pose**: A 3D skeleton snapshot with 18 joints (index-based identity via `JOINT_NAMES` constant) in a hip-centered coordinate system. The 18th joint (Chest/Sternum) sits between Hip and Neck for waist rotation, which is core to ginga.
- **Keyframe**: A Pose at a specific beat offset within a Move
- **Toque**: A rhythmic pattern defining meter, tempo range, and per-instrument beat events
- **Ontology**: The vocabulary of move tokens with canonical names, aliases, categories, and metadata
- **Motion_Engine**: TypeScript module (~200 lines) producing deterministic 3D poses via cubic Hermite interpolation and bone-length enforcement
- **Rhythm_Engine**: TypeScript module (~150 lines) producing beat-event streams from toque patterns
- **Parser**: Deterministic fuzzy matcher. Normalize input → resolve longest alias spans first → fuzzy-match remaining unmatched spans via Levenshtein. No LLM in v1.
- **Back_Follow_View**: GTA/RPG-style camera behind and slightly above the player's back
- **Gold_Regional_Standard**: Quality bar for movement content — see rubric in Introduction
- **MovementCritiqueModel**: Post-MVP movement-domain ML layer for local critique
- **Beat_Clock**: Single authoritative timing reference for all playback subscribers
- **Schema**: Zod schemas are the single source of truth. `z.infer<T>` produces TypeScript types. No generated files, no CI diff gates.

---

## Not Doing (Explicit Rejections)

1. User accounts, login, profiles
2. Cloud sync (local-first only)
3. Mobile UI (desktop browser only)
4. Video recording from app / importing sequences from video
5. Collaborative editing
6. Real-time motion tracking / webcam pose estimation
7. Competition scoring
8. General fitness features

## Not In First Ship

1. Full audio system (Web Audio bateria, per-instrument controls, audio-bearing export)
2. Multi-angle or jogo mode (mirror/OTS/overhead views, P2 rendering, SyncBlocks)
3. Automated book ingestion, Carybé, authoring UI, full glossary, suggestions, eval harness
4. Content expansion beyond seven moves
5. LLM-based parser
6. Rust/WASM engines
7. CLI toolkit (logic lives in TS modules; CLIs extractable later)
8. InteractionWindow, SyncBlock, p2_moves, NoteType enum, TimestampedNote, SessionNote, SuggestionPayload — these schema types ship when their features ship
9. GIF export (add later if users request it; WebM is the first-ship format)

---

## Functional Requirements

### Req 1: Reference Corpus and Book-Grounded Authoring

**Effort: M.** Manual corpus + human-aided move authoring for seven moves.

**Acceptance Criteria:**
1. Reference corpus includes curated source notes for all seven first-ship moves.
2. Book-grounded authoring converts notes into OntologyEntry fields and Move keyframes with builder review.
3. Class-note spellings preserved as aliases: `jinga`, `quesada`, `bencao`, `mi-lua compasso`, `mia lua frent`, etc.
4. Provenance metadata stored for every book-grounded claim (source, author, page/section, rights posture).
5. LLM output is draft-only until builder validates.
6. Every animated move passes the Gold Regional Standard rubric via close human iteration loop.

### Req 2: Ontology

**Effort: M.**

**Acceptance Criteria:**
1. Seven OntologyEntry JSON files with canonical names, aliases, categories, mechanics summaries, source refs.
2. Every alias and canonical name resolves to the correct canonical ID.
3. Fuzzy match (Levenshtein ≤ 2) ranks suggestions by edit distance ascending.
4. Unknown tokens produce unresolved spans, never silent substitutions.
5. Conflict sets between sources preserved with provenance.

### Req 3: Motion Engine

**Effort: M.** TypeScript module. Cubic Hermite interpolation, bone-length enforcement, BackFollow projection. 18-joint skeleton.

**Acceptance Criteria:**
1. `poseAt(move, beatOffset)` returns a valid 18-joint Pose for any beat in [0, duration_beats].
2. Cubic Hermite interpolation with tangent estimation and epsilon guard (< 1e-9 denominator → error).
3. Bone-length enforcement: after correction, every bone matches canonical length within 0.001.
4. Deterministic: identical inputs → identical output. No randomness, no mutable state.
5. Sequence boundary blending: linear interpolation over 0.25 beats at move boundaries.
6. BackFollow projection: `computeNormalizationBox(poses, camera)` computes a stable bounding box once per move preview or sequence session. `projectPose(pose, camera, box)` produces 18 normalized [0,1] 2D coordinate pairs using that precomputed box. No per-frame recomputation, no hidden mutable state.

### Req 4: Rhythm Engine

**Effort: S.** TypeScript module. Beat-event generation, BeatClock timing math.

**Acceptance Criteria:**
1. `generateBeatEvents(toque, tempoBpm, beatRange)` returns deterministic sorted events.
2. BeatClock: `beatToMs(b) = b * msPerBeat`, round-trip within 1e-9.
3. Typed stroke validation per instrument at schema parse time via Zod. `validateToque` handles structural/semantic consistency only (bar_length, event bounds, instrument presence) — it does NOT re-check stroke enum values.
4. Allowed strokes: atabaque (`open`, `slap`, `bass`, `muted`), berimbau (`dobrao`, `solta`, `presa`, `caxixi`), pandeiro (`open`, `slap`, `thumb_roll`).

### Req 5: 18-Joint Skeleton

**Effort: S.** Index-based identity via `JOINT_NAMES` constant. No `id` field on individual joints.

**Acceptance Criteria:**
1. `JOINT_NAMES`: Head, Neck, Chest, LeftShoulder, RightShoulder, LeftElbow, RightElbow, LeftWrist, RightWrist, Hip, LeftHip, RightHip, LeftKnee, RightKnee, LeftAnkle, RightAnkle, LeftFoot, RightFoot.
2. Chest sits between Neck and Hip in bone topology for waist rotation.
3. 17 bone connections.
4. Pose validation rejects arrays with length ≠ 18.

### Req 6: Deterministic Parser

**Effort: S.** No LLM. Normalize input, preserve valid alias shapes, resolve longest alias spans first, then fuzzy-match unmatched spans against aliases.

**Acceptance Criteria:**
1. Exact alias match → confidence 1.0.
2. Fuzzy match (Levenshtein ≤ 2) → confidence based on edit distance.
3. Multi-word and hyphenated aliases remain matchable after normalization.
4. No match → unresolved span preserved in output.
5. No timeout, no retries, no network dependency.
6. Parser-core execution completes synchronously in < 10ms.
7. `"jinga armada quesada bencao martelo mi-lua compasso mia lua frent"` resolves all 7 moves.
8. Deterministic tie-break: exact > longest span > lower edit distance > longer alias > canonical ID lexical order. Output is stable regardless of ontology load order.

### Req 7: Typed Beat Event Strokes

**Effort: S.** Replace `note: string` with typed stroke enums per instrument.

Beat events are schema-validated using instrument-specific note types; invalid strokes are rejected by Zod validation before runtime generation.

**Acceptance Criteria:**
1. `AtabaqueStroke = 'open' | 'slap' | 'bass' | 'muted'`
2. `BerimbauStroke = 'dobrao' | 'solta' | 'presa' | 'caxixi'`
3. `PandeiroStroke = 'open' | 'slap' | 'thumb_roll'`
4. Invalid strokes rejected at schema validation, not at runtime.
5. `ToqueSchema` uses instrument-specific event schemas, not a generic `note: string` field.

### Req 8: Zod Schema Pipeline

**Effort: S.** Zod schemas define all data contracts. Types via `z.infer`. No generated files.

**Acceptance Criteria:**
1. One `packages/shared/src/schemas/` directory with all Zod schemas.
2. `z.infer<typeof PoseSchema>` produces the TypeScript Pose type.
3. No generated files checked into git.
4. Schema round-trip: parse → serialize → parse produces identical instance.

### Req 9: Sequence Editor and Chip Correction

**Effort: M.** Chip-based UI for reviewing, reordering, swapping, inserting, and deleting moves.

**Acceptance Criteria:**
1. Each MoveChip shows canonical name and confidence indicator.
2. Low-confidence chips (`<= 0.70`) have warning-color border.
3. Clicking a chip shows inline animated move preview.
4. Swap, reorder, insert, delete operations update the sequence.
5. Edit history tracked.

### Req 10: Back-Follow Playback

**Effort: M.** Single Canvas with BackFollow stick-figure rendering driven by PlaybackEngine.

**Acceptance Criteria:**
1. Play/pause/scrub controls.
2. Beat position indicator visible during playback.
3. First frame renders < 1s after pressing Play.
4. 30 fps target.
5. Ground plane shadow line.
6. Downbeat flash using phosphor accent color.

### Req 11: Stick Figure Renderer

**Effort: M.** Canvas 2D with variable line thickness, earth-tone palette, phosphor accent for machine state only.

**Acceptance Criteria:**
1. Background: aged paper `#E8DDC7`.
2. Player 1 warm palette: terreiro clay `#8B3A1F`, berimbau wood `#6B4226`.
3. Phosphor accent `#C4F54A` reserved for machine-state indicators only.
4. Variable line width per body region.
5. Rounded joint markers with subtle shadow.
6. CVD-safe P1/P2 differentiation via luminance contrast.

### Req 12: Save/Load with Notes

**Effort: S.** Local JSON storage with atomic save. One freeform notes textarea.

**Acceptance Criteria:**
1. `LibraryEntry` has `notes: string` (not a complex note system).
2. Atomic save: write to temp file, rename.
3. Save/load/list/delete via StorageBackend interface.
4. Saved sequences retrievable after app restart.

### Req 13: Video Export

**Effort: S.** Silent WebM video via MediaRecorder with tempo override.

**Acceptance Criteria:**
1. Export captures BackFollow Canvas frames as WebM video via MediaRecorder.
2. Export dialog lets user set tempo (BPM) for the exported video, independent of the playback tempo used during editing.
3. Export tempo override applies only to the export job. It does not mutate the loaded sequence, the current playback tempo, or any editor state.
4. WebM export completes within 30s for a 30-second sequence.
5. Silent export in first ship.
6. Download triggers automatically.
7. GIF export is not in first ship. Can be added later if users request it.

### Req 14: WarningsPanel

**Effort: S.** Single zustand store + single WarningsPanel component.

**Acceptance Criteria:**
1. Warning kinds: `low_confidence_parse`, `unresolved_parse`, `no_animation`, `export_failure`, `incomplete_toque_pattern`.
2. Every anomaly pushes a Warning to the store.
3. WarningsPanel renders all active warnings.
4. No toast notifications, no console-only warnings that bypass the store.
5. "Move not found" (move_id in sequence but no Move JSON loaded) maps to `no_animation` warning kind. The renderer shows a placeholder for that move; the rest of the sequence remains visible and editable.
6. Unresolved parse spans (no alias match found) map to `unresolved_parse` warning kind. The chip strip shows the raw span text; the warning includes the unresolved text and its position in the input.

### Req 15: Simplified Ops

**Effort: S.** One branch per slice. `npm test` before merge. Human review on anything user-facing.

**Acceptance Criteria:**
1. PR workflow: branch → implement → test → review → merge.
2. Human review required for: content changes, UX changes, schema changes.
3. `npm test` must pass before merge.

---

## Roadmap — Preserved, Not Deleted

Every cut feature remains here with its original acceptance criteria. These do NOT influence v1 schema, interfaces, or implementation.

### R1: LLM-Based Parser (Phase 2)
LLMProvider interface with OllamaProvider and HostedProvider. Structured output via Zod schema. 5s timeout, 3 retries. Confidence merging between fuzzy pre-processing and LLM output. Provider-unavailable → 503 with `llm_unavailable` warning.

### R2: Rust/WASM Engines (Phase 3)
Rust `motion-core` and `rhythm-core` as source of truth. WASM adapters for browser. Golden-vector CI tests enforce TS ≡ Rust equivalence within 1e-6 absolute / 1e-9 relative tolerance. TypeScript engines become reference for migration testing.

### R3: Jogo Mode and SyncBlocks (Phase 4)
Two-player rendering. SyncBlock timing alignment (±1ms). InteractionWindows with threat joints and typical responses. P2 move independence property. View grid with synchronized camera angles.

### R4: Sound Release (Phase 5)
Web Audio synthesis with per-instrument recipes. AudioBackend interface with SynthAudioBackend and SampleAudioBackend. Per-instrument mute/volume. Offline audio render for export. Audio-visual sync < 10ms.

### R5: MovementCritiqueModel (Phase 6)
Local movement-domain ML layer. Structured critique output: issue, evidence, affected joints/beats, confidence, source refs, suggested revision. Movement_Domain_Learnings store. Advisory only — builder approval required.

### R6: Automated Book Ingestion (Phase 6)
Six-pass layered ingestion: ontology spine → movement domain → lineage → coach → renderer → accent. Conflict set preservation. PROV-DM provenance. Builder review queue.

### R7: Carybé Renderer (Phase 6+)
Style transfer network (pix2pix/CycleGAN). ONNX export for onnxruntime-web. 15fps target at 720p. Fallback to stick-figure if quality/perf misses. Legal/sourcing assessment required before training.

### R8: Multi-Angle Views (Phase 2)
Mirror, SideProfile, OverTheShoulder, Overhead projections. View grid with synchronized playback.

### R9: Suggestion Engine (Phase 2)
Heuristic first, ML upgrade later. Exit→entry pose compatibility. Category transition rules. Cold-start gate: N ≥ 10 saved sequences.

### R10: Eval Harness (Phase 2)
Gold corpus of 20+ labeled prompt-expected pairs. Per-move accuracy, sequence-level accuracy, confidence calibration. CI regression tracking.

### R11: Authoring Tool UI (Phase 2)
Visual draggable-joint Canvas for creating Move animation data. Keyframe management. Schema validation inline.

### R12: Complex Notes System (Phase 2)
NoteType enum (Solo, Jogo with p1/p2 notes). TimestampedNote with beat position. SessionNote for standalone practice notes.

### R13: CLI Toolkit (Phase 3)
Rust CLIs: cli-validate, cli-timeline, cli-project, cli-pose-at-beat. TS CLIs: parse, eval-parse, library-list, library-save. JSON in/out, exit 0/1/2.

### R14: Full Ops Apparatus (when scale demands)
Filesystem-authoritative human gates. Three-lane review (local agents, Google AI Pro, Codex). Worktree-per-task workflow. Task ledger with ready/active/review/blocked queues. Task class prefixes. UX-0 through UX-4 gates. BE-0 through BE-5 gates.

### R15: Content Expansion (Phase 2+)
10–15+ animated moves, 4 toques, 100–150 ontology entries. Batched move additions with all-angle verification.
