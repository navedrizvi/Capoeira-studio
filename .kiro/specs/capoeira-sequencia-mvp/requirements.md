# Requirements Document

## Introduction

The Capoeira Sequencia MVP is a local-first web application that lets capoeira practitioners capture, visualize, iterate on, and share choreographed sequences of capoeira moves. A practitioner types a sequencia in freeform natural language — the messy shorthand scribbled during class — and the system parses it into a structured sequence, renders it as synchronized multi-angle animation set to authentic berimbau rhythm, and lets the user iterate visually until the rendering matches what the instructor showed. Sequences are saved to a personal library with notes, and exported as shareable video or GIF clips.

The system is built on a polyglot monorepo architecture: a pure Rust core for deterministic motion and rhythm computation, a React/TypeScript frontend with Canvas rendering and Web Audio synthesis, and a Python backend for parsing and library management. Every capability is exposed as a composable Unix-philosophy CLI tool; the UI is a presentation layer over that toolkit.

The MVP ships two rendering styles: color-coded stick figures with intentional aesthetic color schemes, and a Carybé-inspired artistic style produced by an ML model trained on the Brazilian artist Carybé's iconic capoeira illustrations — built as a visual layer on top of the stick-figure skeleton core, not a separate semantic engine. Both styles are available and switchable during playback and export. The sequence editor provides live animated previews of individual moves during editing, and the system supports ML-powered move suggestions via a stable interface.

The ontology is seeded from the builder's school-specific knowledge and enriched from authoritative capoeira reference books via a layered ML ingestion pipeline — separating ontology, lineage, coach, and renderer corpus layers that feed different subsystems rather than merging into one undifferentiated pool. **The builder remains the semantic source of truth for the school-specific ontology; books are an enrichment and provenance layer, never the final authority.** Book-extracted entries are always draft proposals that the builder reviews, validates, or overrides. Content is iteratively refined by the builder. Ontology coverage is intentionally broader than animation coverage — known-but-unanimated moves render as flagged placeholders, never as silent failures or incorrect substitutions. Conflict sets between sources are preserved with provenance, not forced into premature normalization.

**MVP success criterion:** a practitioner can type a sequencia they were just taught at class, see a parsed structured sequence within 3 seconds of submitting the prompt, hear it played to the right toque across multiple angles with the first frame rendering within 1 second of pressing play, iterate to correct any misreads — seeing animated previews of each move in either stick-figure or Carybé style — save it to their library with notes, retrieve it a week later, and export a 30-second clip as mp4 within 60 seconds.

---

## Effort Estimation Approach

All estimates assume **iterative, peel-the-onion development**: each requirement is built in thin vertical slices, validated by the builder before the next slice begins. The primary implementation team is the builder working with Kiro (Opus 4.6), with Codex as a secondary pair of hands for parallelizable code generation. Kiro handles architectural nuance and multi-file coordination; Codex gets explicit, self-contained specs for isolated components.

Estimates are in **builder-days** (a day where the builder is actively working, not calendar days). Each estimate includes time for the builder to review, understand deeply, and validate output, plus writing tests. Many requirements overlap in implementation (e.g., the renderer is built once and consumed by the view grid, editor previews, glossary, and exporter), so the total is not a simple sum — later requirements that reuse earlier infrastructure are cheaper.

**Estimate key:**
- **S** = Small (1–2 days): well-scoped, single-component, clear spec
- **M** = Medium (3–5 days): multi-file, requires integration and contract alignment
- **L** = Large (6–10 days): cross-component, requires iteration, domain expertise, or ML experimentation
- **XL** = Extra Large (11–20 days): major subsystem, heavy domain authoring, or ML pipeline with training loops

**Iterative build order matters.** Requirements are numbered for reference, not execution order. The design doc and task list define the actual build sequence as thin vertical slices — e.g., "one move, one toque, one view, end-to-end" before scaling to full content coverage. The shortest path to proving the product is a working parse-edit-play-export loop with minimal content, not the ingestion pipeline or stylized renderer.

**Total MVP estimate: ~85–125 builder-days** (with significant parallelism possible between Rust core, Python backend, and frontend work)

**Estimate risk acknowledgment:** This range is optimistic given the scope. The MVP includes a deterministic engine, audio synthesis, parser, rich editor, suggestion engine, glossary, notes mode, authoring tool, book ingestion pipeline, and a Carybé ML renderer. The Carybé work alone is flagged as XL/highest-risk. The estimate assumes: (a) Kiro/Codex handle ~60–70% of code generation from detailed specs, (b) significant overlap between requirements that share infrastructure, and (c) the Carybé renderer has an explicit fallback policy (see Req 21) that prevents it from blocking MVP ship. If Carybé proves infeasible at interactive frame rates, the MVP ships with stick-figure only and the estimate drops to ~65–95 builder-days.

**Document nature:** This document is a combined product and technical contract, not a pure requirements doc. It intentionally hard-codes certain implementation choices (Rust core, React/TS frontend, Python backend, Canvas, Web Audio, FastAPI, Instructor, Ollama, WASM, ffmpeg, flat JSON, CLI toolkit, monorepo) because those decisions are already locked and the specs will be fed directly to AI coding agents that need unambiguous direction. Treat technology choices as policy, not suggestion.

---

## Glossary

- **Sequencia**: A choreographed sequence of capoeira moves, optionally for one or two players, played to a specific toque
- **Move**: A named capoeira technique with keyframe-based motion data, duration in beats, and interaction windows; the atomic unit of choreography
- **Pose**: A 3D skeleton snapshot defining joint positions at a single point in time, using a standard 17-joint skeleton in a hip-centered, body-normalized coordinate system
- **Keyframe**: A Pose at a specific beat offset within a Move, interpolated to produce smooth motion between keyframes
- **Toque**: A rhythmic pattern (e.g., São Bento Grande Regional) defining meter, tempo range, and per-instrument beat events for berimbau, atabaque, and pandeiro
- **Ontology**: The school-specific vocabulary of move tokens (~100–150), including canonical names, aliases, categories, style tags, school-specific notes, lineage tags, interaction roles, and metadata — seeded from the builder's school-specific knowledge and enriched via layered ML extraction from reference books (ontology/lineage/coach/renderer layers). The builder is the semantic authority; book-extracted entries are enrichment proposals. Conflict sets between sources are preserved with provenance, not forced into premature normalization.
- **Motion_Engine**: The pure-Rust subsystem that produces deterministic 3D skeleton poses from Move keyframes, handling interpolation, bone-length enforcement, multi-player synchronization, and camera projection
- **Rhythm_Engine**: The pure-Rust subsystem that owns the toque catalog and beat clock, producing beat-event streams with downbeat, subdivision, accent, and bar-boundary events
- **Audio_Layer**: The browser-based subsystem that synthesizes instrument audio (berimbau, atabaque, pandeiro) from Rhythm_Engine beat events via the Web Audio API
- **Renderer**: A subsystem that projects 3D skeleton poses into 2D frames on Canvas; the MVP includes two implementations behind a shared interface: Stick_Figure_Renderer and Carybe_Renderer. Stylization is a visual layer over canonical pose/timing truth, not a second semantic engine.
- **Stick_Figure_Renderer**: The default renderer producing color-coded stick figure skeletons with intentional aesthetic color schemes — visually polished, not plain wireframes
- **Carybe_Renderer**: A stylized renderer that transforms stick-figure core output into imagery inspired by the Brazilian artist Carybé's capoeira illustrations, using an ML model trained on Carybé's visual style
- **Carybe_Style_Model**: The ML model trained to understand and reproduce Carybé's artistic style, transforming stick-figure skeleton renderings into Carybé-styled output
- **Color_Scheme**: A named set of color assignments for player limbs, torso, and head in the Stick_Figure_Renderer, designed with intentional aesthetic choices for visual appeal
- **View_Grid**: The layout system for synchronized camera angles; Solo mode (3 views in a horizontal strip: mirror, over-the-shoulder, side) or Jogo mode (4 views in a 2×2 grid: side, overhead, P1 OTS, P2 OTS)
- **Parser**: The Python-based subsystem (FastAPI + Instructor/Pydantic + Ollama) that converts freeform text prompts into structured sequences with confidence scores and alternatives. Parsing is never final authority — every output is editable.
- **Sequence_Editor**: The chip-based UI for reviewing, reordering, and swapping moves in a parsed sequence, with inline live animation previews of individual moves
- **Move_Chip**: A UI element in the Sequence_Editor representing a single move, showing its canonical name, confidence indicator, and providing access to preview animation and alternatives
- **Move_Preview**: An inline animated rendering of a single move displayed within the Sequence_Editor when a Move_Chip is selected, updating live as moves are changed or swapped
- **Move_Library_Glossary**: A browsable, searchable UI surface that presents every move in the Ontology as a glossary entry with playable animated rendering, metadata, and category navigation — the user's visual dictionary of capoeira moves
- **Notes_Mode**: A UI mode for capturing and organizing practice notes alongside saved sequences — supports both solo (1P) and jogo notes, preserving the practitioner's freeform observations, instructor cues, and personal annotations tied to specific sequences or sessions
- **Suggestion_Engine**: The ML subsystem that recommends next moves based on sequencia patterns; MVP ships a basic heuristic implementation with defined interfaces for future ML upgrade
- **Suggestion_Payload**: A data contract defining the shape of move suggestions: suggested move token, confidence score, context rationale, and rendered preview reference
- **Sequence_Library**: The local file-backed personal storage for saving, tagging, and retrieving sequences, accessed through a Storage_Backend abstraction
- **Library_Entry**: A user-facing wrapper around a Sequence with name, tags, notes, source prompt, edit history, and timestamps
- **Storage_Backend**: An abstraction layer over persistence operations (save, load, list, delete, search) that decouples business logic from the physical storage mechanism — flat JSON files in MVP, designed for migration to cloud backends
- **Exporter**: The subsystem that packages rendered frames and audio into shareable mp4 or gif clips via ffmpeg
- **Playback_Engine**: The subsystem coordinating play/pause/scrub with synchronized subscribers (renderers, audio, timeline UI, chip list) driven by the Rhythm_Engine's Beat_Clock
- **Beat_Clock**: The single authoritative timing reference derived from toque tempo, used to synchronize all playback subscribers — animation, audio, export, and editor preview all read from this one clock. This is the canonical single timing source for the entire system.
- **Authoring_Tool**: The internal tool for creating Move data by loading reference video, extracting pose-estimation keyframes, and hand-refining joint positions. First-class product surface, not a developer convenience — authoring speed is the real bottleneck for content growth.
- **Eval_Harness**: The testing infrastructure for measuring Parser accuracy against a gold-standard corpus of annotated prompts. A true MVP deliverable, not optional tooling — labeled prompt evals from day one, regression testing after alias/model changes, confidence calibration, and growth of the eval set from corrected real parses.
- **Reference_Corpus**: Structured content extracted from authoritative capoeira reference books (text and illustrations) used to bootstrap and enrich the Ontology
- **Book_Ingestion_Pipeline**: The ML-powered pipeline that accepts capoeira reference book PDFs, extracts text and illustrations across four corpus layers (ontology/lineage/coach/renderer), identifies move definitions and relationships, and produces draft Ontology entries for builder review. An enrichment tool, not the semantic authority — the builder always has final say.
- **Interaction_Window**: A time interval within a Move where another player's move can overlap or respond, encoding threat windows and typical defensive responses
- **Sync_Block**: A timing relationship in a jogo sequence where one player's move starts at a specific phase fraction of the other player's move
- **Schema**: A versioned data structure definition for Poses, Moves, Toques, Sequences, and Library Entries, with Rust types as the source of truth generating TypeScript types and JSON Schema
- **CLI_Toolkit**: The set of composable Unix-philosophy command-line tools (Rust CLIs for engine operations, Python CLIs for parser/library workflows) that expose all core capabilities as standalone commands with JSON I/O
- **WASM_Boundary**: The thin WebAssembly adapter layer exposing selected Rust core functionality to the browser frontend

---

## Functional Requirements

### Requirement 1: Book Ingestion Pipeline — Layered Corpus Architecture for Ontology Enrichment

**MVP tier: STRETCH.** The core product loop (parse → edit → play → export) does not depend on this pipeline. The builder can seed the ontology manually for MVP core. This pipeline accelerates content growth but is not a ship blocker.

**Effort: L (8–10 days)** — The corpus is not one undifferentiated pool — it is four distinct layers (ontology, lineage, coach, renderer) that feed different subsystems. **This is an enrichment pipeline, not the primary ontology source. The builder's school-specific knowledge is the semantic authority; book-extracted entries are draft proposals for builder review.** **Capoeira 100 (Gerard Taylor) is the primary ontology spine — it must be analyzed at the highest level of depth and fidelity because it is the most structured, photographically explicit, move-level-granular source available. Every move entry, drill, illustration, glossary item, and application note in Capoeira 100 should be extracted, cross-referenced, and used as the foundation for the ontology schema. Illustration analysis is critical: the photographs in Capoeira 100 show body positions, transitions, and spatial relationships that text alone cannot capture. These must be extracted and linked to pose/keyframe data.** Slice 1: deep text + illustration extraction from Capoeira 100 (every move, drill, glossary item, photograph). Slice 2: cross-reference with Little Capoeira Book for normalization. Slice 3: relationship extraction (counters, categories, aliases) + lineage metadata from history texts. Slice 4: merge with existing ontology + conflict set preservation. Slice 5: coach-layer ingestion for pedagogy and tone. Each slice validated before the next. Ingestion order: Capoeira 100 first and deepest (ontology spine), then Little Capoeira Book (bridge/normalizer), then lineage/history (Assunção, Lewis), then coach/pedagogy (Downey, Nestor Capoeira), then renderer/style (Carybé, Forsythe, Burrows). **Note: build order is defined in the task list, not by requirement numbering. The shortest path to proving the product is a working parse-edit-play-export loop, not this pipeline.**

**User Story:** As a content author, I want to feed capoeira reference books (PDFs with text and illustrations) into an ML pipeline that automatically extracts draft move definitions, categories, aliases, lineage context, and pose references across distinct corpus layers, so that the Ontology is enriched from authoritative sources while the builder retains final semantic authority.

**Legal/sourcing risk:** Ingesting copyrighted books and extracting structured data from them carries intellectual property risk that varies by jurisdiction and use. This pipeline should be treated as an internal authoring aid, not a content-redistribution mechanism. Extracted entries should reference source provenance but not reproduce substantial verbatim text. The builder should consult legal guidance before any public distribution of book-derived ontology content.

#### Acceptance Criteria

1. THE Book_Ingestion_Pipeline SHALL accept capoeira reference book PDFs as input, handling both text content and embedded illustrations
2. THE Book_Ingestion_Pipeline SHALL classify each ingested source into one or more corpus layers: **ontology** (move names, aliases, mechanics), **lineage** (style, region, history, school distinctions), **coach** (pedagogy, explanation, tone, malícia, ritual context), or **renderer** (visual style, motion traces, compositional language). Content from different layers feeds different subsystems and SHALL NOT be merged into one undifferentiated pool.
3. THE Book_Ingestion_Pipeline SHALL extract move names, descriptions, categorizations, technique notes, and relationships (e.g., "this move is a counter to X") from text content, mapping them to draft Ontology entries
4. THE Book_Ingestion_Pipeline SHALL perform **deep illustration analysis** on photographically explicit sources (especially Capoeira 100): extracting body positions, joint angles, spatial relationships, transition sequences, and movement trajectories from photographs and illustrations. These visual extractions SHALL be linked to corresponding Ontology entries and used to inform Pose and Keyframe authoring. Illustration analysis is not optional — for Capoeira 100, the photographs are as important as the text for ontology construction.
5. THE Book_Ingestion_Pipeline SHALL produce draft Ontology entries conforming to the versioned Ontology Schema, with each entry flagged as "auto-extracted, pending review" until the builder validates it
6. THE Book_Ingestion_Pipeline SHALL store rich provenance metadata for each extracted entry: source book title, author, year, edition, language, translator, page start/end, chapter/section heading, extraction timestamp, corpus layer, and ingestion confidence score
7. THE Book_Ingestion_Pipeline SHALL store extended metadata per entry where available: lineage (Angola / Regional / Contemporânea / mixed / unknown), region (Bahia / Salvador / Rio / Recôncavo / transatlantic / global), interaction_role (attack / defense / bait / counter / reset / entrance / exit / style note), musical_context (toque references, tempo feel, call-response notes), pedagogical_mode (imitation / scaffold / drill / correction / parable / anecdote / glossary / notation), and school_sensitivity (canonical / variant / disputed / school-specific)
8. WHEN a conflict is detected between extracted content and existing Ontology data (e.g., conflicting categorization or move definition across sources or schools), THE Book_Ingestion_Pipeline SHALL preserve the conflict as a **conflict set** with both values, source provenance, and lineage tags, rather than forcing immediate normalization. The app is designed to surface confidence and alternatives, so the corpus retains productive disagreement.
9. THE Book_Ingestion_Pipeline SHALL merge extracted content with the existing Ontology iteratively: each ingestion run adds new entries and enriches existing ones without overwriting builder-validated data
10. THE Book_Ingestion_Pipeline SHALL maintain **multilingual fidelity**: for all load-bearing Portuguese terms (ginga, mandinga, malícia, jogo de dentro, toque, axé, etc.), the pipeline SHALL store the Portuguese original and English gloss in parallel fields, never flattening Portuguese into English substitutes
11. THE Book_Ingestion_Pipeline SHALL store **rights metadata** per excerpt: internal_only flag, allow_verbatim flag, and max_quote_words limit. Default posture is internal-only with no verbatim reproduction. Extracted entries should reference source provenance but not reproduce substantial verbatim text.
12. THE Book_Ingestion_Pipeline SHALL validate all output against the Ontology Schema and reject malformed entries with descriptive errors
13. THE Book_Ingestion_Pipeline SHALL be runnable as a CLI command so that new books can be ingested incrementally as they become available
14. THE Book_Ingestion_Pipeline SHALL support chunking strategies appropriate to each corpus layer: one move/drill/glossary item for ontology-layer sources; one argument or scene (~300–700 words) for lineage and coach layers; caption + image description + surrounding explanation kept together for image-rich sources

### Requirement 2: Ontology — School-Specific Move Vocabulary with Lineage Awareness

**Effort: M (4–5 days)** — Schema + loader + validator + fuzzy matching + conflict set support + multilingual fields. Content is seeded from the builder's school-specific knowledge and enriched by Req 1 (book ingestion). The builder reviews auto-extracted entries, resolves conflict sets, adds school-specific aliases and notes, and iteratively grows coverage. **The builder is the semantic authority — book-extracted entries never override builder-validated data.** Slice 1: schema + loader + validator for a handful of moves. Slice 2: fuzzy matching + alias resolution. Slice 3: conflict set display + resolution workflow. Slice 4: scale to full vocabulary as book ingestion produces entries.

**User Story:** As a capoeira practitioner, I want the system to understand my school's move vocabulary including aliases, common misspellings, Portuguese/English mixing, and lineage-specific differences, so that I can describe sequences using the terms I learned in class without the system flattening away school-specific meaning.

#### Acceptance Criteria

1. THE Ontology SHALL contain a catalog of move tokens with canonical names, aliases, and metadata sufficient to represent a school-specific vocabulary of 100–150 moves, seeded from the builder's school-specific knowledge and enriched by the Book_Ingestion_Pipeline. The builder is the semantic authority; book-extracted entries are enrichment proposals, not overrides.
2. WHEN a move token is looked up by alias, THE Ontology SHALL resolve the alias to its canonical move token
3. WHEN a move token is looked up by a name not present in the Ontology, THE Ontology SHALL return a not-found result with zero or more fuzzy-match suggestions ranked by edit distance
4. THE Ontology SHALL store each move token with at minimum: canonical ID, canonical name, display names (per-language with Portuguese original and English gloss in parallel — never flattened), list of aliases (all observed spellings and phonetic variants), category (ataque, esquiva, floreio, ginga, queda, transição), style tags, default duration in beats, entry pose, exit pose, a flag indicating whether the move is solo or interactive, interaction_role (attack / defense / bait / counter / reset / entrance / exit / style note), lineage tags (Angola / Regional / Contemporânea), region tags, school-specific notes where meaning diverges from other lineages, and a review status (auto-extracted / builder-validated)
5. THE Ontology SHALL support **conflict sets**: when multiple sources disagree on a move's categorization, definition, or lineage attribution, the Ontology SHALL store all variants with source provenance and lineage tags rather than forcing premature normalization. The builder resolves conflicts explicitly; unresolved conflicts are surfaced to the user as alternatives.
6. THE Ontology SHALL be loadable from flat JSON files on disk conforming to a versioned Schema
7. WHEN the Ontology is loaded from a JSON file, THE Ontology SHALL validate the file against the current schema version and reject files with schema violations, reporting all errors
8. THE Ontology SHALL expose a stable interface such that alternative vocabulary sets (different schools) can be swapped by replacing content files without changes to downstream consumers
9. THE Ontology SHALL distinguish between moves that have animation data in the Move library and moves that are known but unanimated, so that unanimated moves can render as flagged placeholders rather than silent failures. Ontology coverage is intentionally broader than animation coverage.
10. THE Ontology SHALL preserve multilingual fidelity for all load-bearing Portuguese terms: ginga, mandinga, malícia, jogo de dentro, toque, axé, esquiva, etc. are stored as Portuguese originals with English glosses, never replaced by English equivalents

### Requirement 3: Motion Engine — Deterministic Pose Generation

**Effort: L (8–10 days)** — The hardest pure-engineering piece. Slice 1: single-move interpolation for one joint skeleton (ginga only). Slice 2: bone-length enforcement + multi-keyframe blending. Slice 3: sequence concatenation with exit-to-entry blending. Slice 4: two-player sync blocks + interaction windows. Slice 5: camera projection for all four view angles. Each slice gets property-based tests before moving on.

**User Story:** As a practitioner, I want moves to be rendered with smooth, accurate motion anchored to the beat, so that I can visually confirm the correct technique and timing.

#### Acceptance Criteria

1. THE Motion_Engine SHALL produce a Pose (17-joint 3D skeleton snapshot) for any given move token and beat offset within that move's duration
2. WHEN a beat offset falls between two Keyframes, THE Motion_Engine SHALL interpolate joint positions to produce a smooth intermediate Pose
3. THE Motion_Engine SHALL enforce bone-length constraints during interpolation so that limb proportions remain anatomically consistent across all frames
4. THE Motion_Engine SHALL be deterministic: given the same move token, beat offset, and move library, THE Motion_Engine SHALL always produce the identical Pose
5. WHEN a sequence of moves is provided, THE Motion_Engine SHALL concatenate move Keyframes respecting each move's duration in beats and produce continuous Pose output across move boundaries, using exit-pose-to-entry-pose blending
6. THE Motion_Engine SHALL support two-player sequences by maintaining independent pose state for Player 1 and Player 2, each driven by their respective move lists
7. WHEN two players are in a Jogo sequence with Sync_Blocks, THE Motion_Engine SHALL align Interaction_Windows so that responsive moves (e.g., an esquiva to a kick) overlap at the correct beat offsets as specified by the Sync_Block phase fractions
8. THE Motion_Engine SHALL project 3D poses into 2D coordinates for any of the supported camera angles (mirror, over-the-shoulder, side, overhead) using the appropriate projection transform
9. THE Motion_Engine SHALL be implemented in pure Rust with no external runtime dependencies, compilable to both native and WASM targets
10. FOR ALL valid move tokens and beat offsets, producing a Pose then serializing and deserializing that Pose SHALL yield an identical Pose (round-trip property)

### Requirement 4: Rhythm Engine — Toque Catalog and Beat Clock

**Effort: M (3–4 days)** — Pure Rust, well-scoped math. Slice 1: beat-event generation for one toque at one tempo. Slice 2: phase-fraction translation + tempo scaling. Slice 3: remaining three toques + validation. The toque content authoring (per-instrument patterns) requires the builder's capoeira knowledge but the code is clean and testable.

**User Story:** As a practitioner, I want my sequences played to authentic capoeira rhythms with the correct toque, so that I can practice timing and feel the music as it would be in a roda.

#### Acceptance Criteria

1. THE Rhythm_Engine SHALL provide a catalog of four toques for MVP: São Bento Grande Regional, Angola, São Bento Pequeno, and Iúna
2. THE Rhythm_Engine SHALL store each toque as structured data containing: canonical ID, display name, associated lineage, tempo range (min/default/max BPM), meter and accent pattern, per-instrument loopable beat-event patterns for berimbau, atabaque, and pandeiro, and cultural context notes
3. WHEN a toque and tempo (BPM) are selected, THE Rhythm_Engine SHALL produce a Beat_Clock that maps wall-clock time to beat positions and emits beat events (downbeat, subdivision, accent, bar boundary) with precise timestamps
4. THE Rhythm_Engine SHALL translate phase fractions within a move (0.0 to 1.0) into absolute wall-clock times by anchoring them to the Beat_Clock
5. THE Rhythm_Engine SHALL be deterministic: given the same toque, tempo, and beat range, THE Rhythm_Engine SHALL always produce the identical set of beat events at the identical timestamps
6. THE Rhythm_Engine SHALL be implemented in pure Rust with no audio I/O dependencies, performing only data and time math
7. WHEN a toque pattern is loaded from a JSON file, THE Rhythm_Engine SHALL validate the pattern against the versioned toque Schema and reject invalid patterns with descriptive errors
8. THE Rhythm_Engine SHALL support a single tempo per sequence in MVP, while the toque Schema SHALL accommodate a list of tempo-change points for future chamada and toque-transition support without requiring schema rewrites
9. THE toque Schema SHALL also accommodate future toque transitions mid-sequence and corridos/ladainhas as designed-in-but-deferred fields
10. FOR ALL valid toque patterns, serializing then deserializing a toque SHALL produce an identical toque (round-trip property)

### Requirement 5: Audio Layer — Synthesized Instrument Playback

**Effort: L (6–8 days)** — Web Audio API synthesis for three instruments with recognizable timbres. Slice 1: berimbau dobrão/solta/presa with basic oscillator + filter. Slice 2: caxixi rattle + atabaque. Slice 3: pandeiro. Slice 4: per-instrument mute/volume + scrub sync. Slice 5: offline rendering for export. The builder iterates on sound quality by ear at each slice.

**User Story:** As a practitioner, I want to hear berimbau, atabaque, and pandeiro playing the correct toque while I watch my sequence, so that I can connect the visual movement to the musical rhythm.

#### Acceptance Criteria

1. THE Audio_Layer SHALL synthesize audio for three instruments: berimbau (with distinguishable dobrão, solta, and presa pitches plus caxixi rattle), atabaque, and pandeiro
2. WHEN the Playback_Engine provides beat events from the Rhythm_Engine, THE Audio_Layer SHALL trigger the corresponding instrument sounds at the correct wall-clock times via the Web Audio API
3. THE Audio_Layer SHALL allow each instrument to be individually muted and unmuted during playback without interrupting other instruments
4. THE Audio_Layer SHALL provide per-instrument volume control
5. THE Audio_Layer SHALL synchronize audio onset to the Beat_Clock so that audible beats align with rendered animation frames within a tolerance of 10 milliseconds
6. WHEN playback is paused, THE Audio_Layer SHALL immediately silence all audio output
7. WHEN playback is resumed or scrubbed to a new position, THE Audio_Layer SHALL re-synchronize audio to the new beat position within one beat event
8. THE Audio_Layer SHALL use strict metronome timing in the MVP (humanization timing variation is designed-in-but-deferred in the toque data model)
9. THE Audio_Layer SHALL render audio offline via OfflineAudioContext for inclusion in exported clips, producing an audio track synchronized to the same Beat_Clock used during interactive playback
10. THE Audio_Layer SHALL expose a stable interface (audio backend seam) behind which the synthesis implementation can be replaced with recorded audio backends via configuration change, not code rewrite
11. WHEN a toque's audio pattern is incomplete for an instrument, THE Audio_Layer SHALL display a warning in the UI rather than playing silence for that instrument

### Requirement 6: Parser — Natural Language to Structured Sequence

**Effort: M (4–5 days)** — FastAPI + Instructor + Pydantic is well-trodden ground. Slice 1: basic prompt → structured output with a handful of ontology tokens. Slice 2: alias resolution + fuzzy matching. Slice 3: confidence scoring + alternatives. Slice 4: jogo mode + modifier parsing. The real work is prompt engineering and building the initial eval corpus from real class notes.

**User Story:** As a practitioner, I want to type a sequence description in my own messy shorthand — mixing Portuguese and English, with misspellings and informal structure — and have the system parse it into a structured sequence of moves, so that I can quickly capture what I learned in class.

#### Acceptance Criteria

1. WHEN a freeform text prompt is submitted, THE Parser SHALL return a structured sequence containing: an ordered list of move tokens with canonical IDs, inferred modifiers (e.g., switch, opposite, anti, same leg), player assignments for jogo sequences, a confidence score per move, zero or more alternative interpretations per move, a suggested toque, and preserved freeform annotations
2. THE Parser SHALL resolve move names against the Ontology, matching canonical names, aliases, and common misspellings using fuzzy matching
3. WHEN the Parser cannot confidently resolve a token (confidence below 0.7), THE Parser SHALL flag the token as ambiguous and provide ranked alternatives from the Ontology
4. THE Parser SHALL handle both solo sequences (single player) and jogo sequences (two players with call-and-response structure, including inline interaction grammar such as "X vs Y")
5. THE Parser SHALL handle mixed Portuguese and English input, freeform delimiters (spaces, commas, slashes, dashes, "or", parentheses), inline annotations, and modifier syntax (e.g., "3x", "same leg", "anti", "switch", "from X")
6. THE Parser SHALL preserve unresolved spans and user annotations in the output so that no information from the original prompt is silently discarded. Parsing is never final authority — every output is editable.
7. THE Parser SHALL be implemented as a Python FastAPI service using Instructor with Pydantic models for structured output, backed by a local Ollama LLM runtime
8. THE Parser SHALL present a provider-agnostic interface so the LLM backend can be swapped between local and hosted, OSS and proprietary models, via environment configuration without code changes
9. THE Parser SHALL return responses conforming to a versioned Pydantic schema that maps to the Rust-defined Sequence Schema
10. WHEN the Parser receives an empty or whitespace-only prompt, THE Parser SHALL return a validation error with a descriptive message
11. IF the Parser's LLM backend is unavailable, THEN THE Parser SHALL return a service-unavailable error within 5 seconds rather than hanging indefinitely
12. FOR ALL valid structured sequences, serializing a Parser response to JSON then deserializing it SHALL produce an identical structured sequence (round-trip property)

### Requirement 7: Sequence Editor — Chip-Based Iteration with Live Move Preview

**Effort: L (6–8 days)** — Rich interactive React component. Slice 1: static chip strip from parsed sequence (no drag, no preview). Slice 2: drag-and-drop reorder. Slice 3: inline Move_Preview animation on chip click (requires WASM + Canvas integration). Slice 4: alternatives dropdown with live preview switching. Slice 5: insert/delete + edit history tracking. Each slice is a working increment validated before moving on.

**User Story:** As a practitioner, I want to review, reorder, and swap moves in my parsed sequence using a visual chip-based editor with live animation previews of each move, so that I can quickly correct misreads and compare alternatives visually.

#### Acceptance Criteria

1. WHEN the Parser returns a structured sequence, THE Sequence_Editor SHALL display each move as a Move_Chip in a horizontal strip, showing the move's canonical name and a confidence indicator (color-coded or numeric)
2. THE Sequence_Editor SHALL allow the user to reorder Move_Chips via drag-and-drop, updating the underlying sequence data immediately
3. WHEN a Move_Chip is clicked or selected, THE Sequence_Editor SHALL display a Move_Preview: an inline animated rendering of that specific move using the currently active Renderer, playing the move's full animation loop
4. WHEN the user opens the alternatives dropdown on a Move_Chip, THE Sequence_Editor SHALL show alternative move tokens (from the Parser's alternatives and the full Ontology) with a Move_Preview for each alternative, so the user can visually compare before swapping
5. WHEN the user swaps a move via the alternatives dropdown, THE Sequence_Editor SHALL update the Move_Preview to show the newly selected move's animation within 500 milliseconds
6. THE Sequence_Editor SHALL allow the user to delete a Move_Chip from the sequence
7. THE Sequence_Editor SHALL allow the user to insert a new Move_Chip at any position in the sequence by searching the Ontology
8. WHEN any edit is made (reorder, swap, delete, insert), THE Sequence_Editor SHALL update the full-sequence playback preview to reflect the change without requiring the user to re-submit to the Parser
9. THE Sequence_Editor SHALL preserve the original freeform prompt alongside the structured sequence, visible to the user for reference
10. THE Sequence_Editor SHALL record all edits (swaps, reorders, deletions, insertions) as part of the sequence's edit history, so that corrections serve as signal for alias dictionary growth and parser improvement

### Requirement 8: Move Suggestion Engine — Heuristic Next-Move Recommendations (ML-Upgradeable)

**Effort: M (3–5 days)** — MVP ships a heuristic version (entry/exit pose compatibility + category-based rules + frequency from library corpus), not a trained ML model. Slice 1: interface definition + stub returning empty suggestions. Slice 2: heuristic engine using ontology metadata. Slice 3: UI integration with Suggestion_Slots and previews. The trained ML upgrade is post-MVP; the interface is the important deliverable. **MVP tier: Suggestion_Slots after the last chip are MVP core. Suggestion_Slots between chips are MVP stretch.**

**User Story:** As a practitioner, I want the system to suggest plausible next moves based on the current sequence context, so that I can discover natural continuations and build more authentic sequences.

#### Acceptance Criteria

1. THE Suggestion_Engine SHALL accept a partial sequence (the moves preceding a given position) and return a ranked list of suggested next moves as Suggestion_Payloads
2. EACH Suggestion_Payload SHALL contain: the suggested move token (canonical ID), a confidence score, a brief context rationale (e.g., "common follow-up to armada"), and a reference to the move's animation data for rendering a preview
3. THE Sequence_Editor SHALL display suggestion affordances (Suggestion_Slots) after the last Move_Chip (MVP core), and optionally between Move_Chips (MVP stretch), showing the top-ranked suggestion with a rendered Move_Preview
4. WHEN the user clicks a Suggestion_Slot, THE Sequence_Editor SHALL show the full ranked list of suggestions with Move_Previews, allowing the user to accept a suggestion (inserting it into the sequence) or dismiss it
5. THE Suggestion_Engine SHALL derive its recommendations from patterns in the Ontology (move categories, entry/exit pose compatibility, common pairings) and from the saved Sequence_Library corpus
6. THE Suggestion_Engine SHALL expose a stable interface so that the underlying recommendation algorithm can be upgraded (e.g., from heuristic to trained ML model) without changes to the Sequence_Editor or data contracts
7. IF the Suggestion_Engine is unavailable or has insufficient data, THEN THE Sequence_Editor SHALL display empty Suggestion_Slots without errors, degrading gracefully

### Requirement 9: Playback Engine — Synchronized Multi-Subscriber Coordination

**Effort: M (3–4 days)** — Pub-sub pattern over a Beat_Clock. Slice 1: play/pause with a single Canvas subscriber. Slice 2: add audio subscriber + sync tuning. Slice 3: scrub + multi-view subscriber registration. The subtle part is audio-visual sync within 10ms tolerance — the builder tunes this by hand.

**User Story:** As a practitioner, I want to play, pause, and scrub through my sequence with animation, audio, and UI all perfectly synchronized to the beat, so that I can study specific moments and transitions.

#### Acceptance Criteria

1. THE Playback_Engine SHALL coordinate playback across all subscribers: the active Renderer (all View_Grid views), the Audio_Layer, the Sequence_Editor's beat-position indicator, and any registered timeline UI components
2. THE Playback_Engine SHALL provide play, pause, and scrub-to-beat controls accessible from the UI
3. WHEN the user presses play, THE Playback_Engine SHALL start the Beat_Clock from the Rhythm_Engine and notify all subscribers of beat-position updates at a rate sufficient for 30 fps rendering
4. WHEN the user presses pause, THE Playback_Engine SHALL freeze the Beat_Clock and notify all subscribers to hold their current state, silencing audio immediately
5. WHEN the user scrubs to a new beat position, THE Playback_Engine SHALL update the Beat_Clock and notify all subscribers of the new position within one frame interval (33 milliseconds at 30 fps)
6. THE Playback_Engine SHALL maintain synchronization between audio and visual output within a tolerance of 10 milliseconds throughout playback
7. WHEN playback reaches the end of the sequence, THE Playback_Engine SHALL stop and reset the Beat_Clock to the beginning
8. THE Playback_Engine SHALL expose a subscriber registration interface so that new consumers (e.g., future beat-visualization widgets, suggestion engine triggers) can be added without modifying the Playback_Engine
9. THE Beat_Clock SHALL be the single authoritative timing source for the entire system: animation, audio, export, and editor preview all derive their time from this one clock

### Requirement 10: View Grid — Multi-Angle Synchronized Camera Layout

**Effort: M (3–5 days)** — Slice 1: single Canvas view rendering one camera angle. Slice 2: solo mode (3 views in a strip). Slice 3: jogo mode (2×2 grid). Slice 4: responsive resizing + style switching. Reuses the renderer and playback engine built in earlier requirements.

**User Story:** As a practitioner, I want to see my sequence from multiple camera angles simultaneously — including angles I can never see in a real roda — so that I can understand spatial positioning, footwork, and technique from every perspective.

#### Acceptance Criteria

1. THE View_Grid SHALL support two layout modes: Solo mode (three camera views in a horizontal strip) and Jogo mode (four camera views in a 2×2 grid)
2. WHEN a solo sequence is loaded, THE View_Grid SHALL default to Solo mode with three views: Mirror (front-facing, dance-studio perspective), Over-the-Shoulder (third-person behind-and-above), and Side Profile (2D side angle)
3. WHEN a jogo (two-player) sequence is loaded, THE View_Grid SHALL default to Jogo mode with four views: Side Profile (top-left, classic roda angle), Overhead (top-right, bird's-eye floor view), Player 1 Over-the-Shoulder (bottom-left), and Player 2 Over-the-Shoulder (bottom-right)
4. THE View_Grid SHALL render each camera view using the currently active Renderer (Stick_Figure_Renderer or Carybe_Renderer), with all views sharing the same Beat_Clock position from the Playback_Engine
5. WHEN the render style is switched, THE View_Grid SHALL update all camera views to the new style simultaneously within one frame interval
6. THE View_Grid SHALL dynamically resize camera views to fit the browser viewport while maintaining aspect ratios
7. ALL views in the View_Grid SHALL play in lockstep: the same beat position renders across all camera angles at the same wall-clock moment

### Requirement 11: Sequence Library — Local Persistence and Retrieval

**Effort: M (3–4 days)** — Slice 1: save/load a single sequence as flat JSON. Slice 2: list + search + filter. Slice 3: update + edit history preservation. Slice 4: schema validation on load + graceful error handling. Straightforward CRUD over files.

**User Story:** As a practitioner, I want to save my sequences to a personal library with tags and notes, and retrieve them later, so that I can build a collection of sequences I've learned over time.

#### Acceptance Criteria

1. WHEN the user saves a sequence, THE Sequence_Library SHALL persist a Library_Entry containing: the structured sequence, toque selection, tempo, user-provided name, user-provided tags, user-provided notes, the original freeform prompt, edit history, and created/updated timestamps
2. THE Sequence_Library SHALL allow the user to list all saved Library_Entries, displaying name, tags, toque, mode (solo/jogo), and date
3. THE Sequence_Library SHALL allow the user to search and filter Library_Entries by tag, move name, toque, or mode
4. WHEN the user selects a Library_Entry, THE Sequence_Library SHALL load the full sequence into the Playback_Engine and Sequence_Editor for review and further editing
5. THE Sequence_Library SHALL allow the user to update tags, notes, name, and the sequence content of an existing Library_Entry
6. THE Sequence_Library SHALL store each Library_Entry as an individual flat JSON file conforming to the versioned Schema, enabling manual backup, version control, and shell-level inspection
7. IF a Library_Entry file fails schema validation on load, THEN THE Sequence_Library SHALL report the validation errors and skip the corrupted entry without crashing
8. FOR ALL valid Library_Entries, saving then loading a Library_Entry SHALL produce an identical Library_Entry (round-trip property)

### Requirement 12: Notes Mode — Practice Notes Tied to Sequences

**Effort: S (2–3 days)** — Slice 1: freeform text notes attached to a Library_Entry (solo notes). Slice 2: jogo-specific notes with per-player annotations. Slice 3: session-level notes not tied to a specific sequence. Lightweight UI — a text area with save, not a rich editor.

**User Story:** As a practitioner, I want to save freeform practice notes alongside my sequences — capturing instructor cues, personal observations, and things to work on — so that I can review both the movement and my own commentary when I come back to a sequence later.

#### Acceptance Criteria

1. THE Notes_Mode SHALL allow the user to attach freeform text notes to any saved Library_Entry, with the notes persisted as part of the Library_Entry JSON
2. THE Notes_Mode SHALL support two note types: solo notes (1P — personal observations on a solo sequence) and jogo notes (2P — observations on a jogo sequence, with optional per-player annotations for P1 and P2)
3. THE Notes_Mode SHALL allow the user to create session-level notes not tied to a specific sequence, for capturing general class observations, instructor feedback, or training goals
4. THE Notes_Mode SHALL display notes alongside the sequence in the Sequence_Editor and Playback views, visible but not obstructing the animation or chip strip
5. THE Notes_Mode SHALL preserve notes across edits to the underlying sequence — editing a sequence does not discard its attached notes
6. THE Notes_Mode SHALL support timestamps within notes so the user can annotate specific moments in a sequence (e.g., "at beat 12, instructor said to keep head lower")
7. THE Notes_Mode SHALL store all notes in the same flat JSON format as Library_Entries, accessible via the Storage_Backend and inspectable from the shell

### Requirement 13: Storage Backend — Cloud-Ready Persistence Abstraction

**Effort: M (3–4 days)** — Slice 1: interface definition + local flat-JSON implementation. Slice 2: atomic saves (write-to-temp + rename). Slice 3: bulk export/import as zip. The interface is the important deliverable — the local implementation is simple, but the abstraction must be clean enough that a cloud backend can slot in later without touching consumers.

**User Story:** As a developer, I want all persistence operations to go through a clean abstraction layer, so that the system can migrate from local flat-file storage to a cloud-hosted backend without rewriting business logic.

#### Acceptance Criteria

1. THE Storage_Backend SHALL define a stable interface for persistence operations: save, load, list, delete, search, and export/import
2. THE Sequence_Library, Ontology loader, and all other persistence consumers SHALL access storage exclusively through the Storage_Backend interface, never directly reading or writing files
3. THE Storage_Backend SHALL ship with a local flat-JSON-file implementation for MVP that stores files in a well-defined directory structure on disk
4. THE Storage_Backend interface SHALL be designed so that a remote/cloud implementation (e.g., REST API, database-backed) can be substituted via configuration without changes to consumers
5. THE Storage_Backend SHALL support atomic save operations: a save either fully succeeds or leaves the previous state intact
6. THE Storage_Backend SHALL support bulk export of all Library_Entries to a portable archive format (e.g., zip of JSON files) for migration to a future cloud backend
7. THE Storage_Backend SHALL support bulk import from the same portable archive format

### Requirement 14: Exporter — Shareable Clip Generation

**Effort: M (3–5 days)** — Slice 1: render frames to disk from a single view. Slice 2: multi-view grid composition. Slice 3: audio render + ffmpeg mux to mp4. Slice 4: gif export + separate audio file. Slice 5: UI controls for view selection and grid arrangement. CLI-first, UI is a thin layer.

**User Story:** As a practitioner, I want to export my sequence as a video clip or animated GIF with synchronized audio, so that I can share it with training partners and instructors who do not have the application.

#### Acceptance Criteria

1. THE Exporter SHALL generate mp4 video clips from rendered frames and synthesized audio using ffmpeg
2. THE Exporter SHALL generate animated GIF clips from rendered frames (without embedded audio); WHEN exporting as GIF, THE Exporter SHALL offer a separate audio file alongside the GIF
3. WHEN the user initiates an export, THE Exporter SHALL render the full sequence using the user-selected Renderer and camera angles, combine frames with Audio_Layer output rendered offline, and produce the output file
4. THE Exporter SHALL allow the user to select which camera angles to include in the export (single view or full View_Grid layout) via checkboxes
5. THE Exporter SHALL allow the user to arrange the grid layout of exported views (defaults provided, reorderable)
6. THE Exporter SHALL allow the user to select the render style (Stick_Figure_Renderer or Carybe_Renderer) for the export independently of the current playback style
7. THE Exporter SHALL display a progress indicator during export and report completion or errors with descriptive messages
8. IF ffmpeg is not available on the system, THEN THE Exporter SHALL display a clear error message explaining the dependency and how to install it
9. THE Exporter SHALL be implementable as a CLI command first, with the UI export workflow invoking the same underlying command surface
10. Audio is included by default in all exports. Silent export is available as an option but not the default.

### Requirement 15: Move Library Glossary — Browsable Visual Dictionary of Moves

**Effort: M (3–4 days)** — Slice 1: list view of all ontology moves with metadata (name, category, aliases). Slice 2: playable animation preview per move (reuses the Move_Preview component from the editor). Slice 3: category filtering + search. Slice 4: animation coverage indicators (animated vs. placeholder). Reuses renderer and ontology infrastructure heavily.

**User Story:** As a practitioner, I want to browse a visual glossary of all moves the system knows about, with playable animated renderings for each move, so that I can learn the vocabulary, explore moves by category, and see what each move looks like before using it in a sequence.

#### Acceptance Criteria

1. THE Move_Library_Glossary SHALL present every move in the Ontology as a browsable glossary entry, displaying: canonical name, aliases, category, style tags, duration in beats, school-specific notes, and review status (auto-extracted / builder-validated)
2. THE Move_Library_Glossary SHALL provide a playable animated rendering for each move that has animation data in the Move library, using the currently active Renderer (Stick_Figure_Renderer or Carybe_Renderer)
3. WHEN a move in the Ontology has no animation data, THE Move_Library_Glossary SHALL display the entry with a "no animation yet" indicator and a placeholder silhouette, not omit the entry
4. THE Move_Library_Glossary SHALL support filtering by category (ataque, esquiva, floreio, ginga, queda, transição) and by animation coverage (animated / not yet animated)
5. THE Move_Library_Glossary SHALL support text search across move names, aliases, and descriptions
6. THE Move_Library_Glossary SHALL allow the user to click a move to see its full detail view: all metadata, the animated rendering (looping), related moves (counters, common pairings from the Ontology), and illustration references from ingested books if available
7. THE Move_Library_Glossary SHALL be accessible as a standalone page/view in the app, separate from the Sequence_Editor, so users can browse moves independently of any sequence context
8. THE Move_Library_Glossary SHALL also be accessible inline from the Sequence_Editor when inserting or swapping moves, so the user can browse the glossary to find the right move

### Requirement 16: Authoring Tool — Move Data Creation

**Effort: L (6–8 days)** — First-class product surface, not a dev convenience. Slice 1: load reference video + display frames. Slice 2: pose-estimation keyframe extraction. Slice 3: manual joint position refinement UI. Slice 4: beat offset assignment + interaction window definition. Slice 5: export to Move Schema JSON + validation. Authoring speed is the real bottleneck for content growth — this tool's ergonomics directly determine how fast the move library grows.

**User Story:** As a content author, I want to create and refine move keyframe data from reference video, so that the system's move library can be populated with accurate motion data efficiently.

#### Acceptance Criteria

1. THE Authoring_Tool SHALL load a reference video file and extract pose-estimation Keyframes using a supported pose-estimation model
2. WHEN Keyframes are extracted, THE Authoring_Tool SHALL display them for manual review and refinement, allowing the author to adjust individual joint positions, add or remove Keyframes, and set beat offsets
3. THE Authoring_Tool SHALL export refined move data as a flat JSON file conforming to the Move Schema, ready for inclusion in the move library
4. THE Authoring_Tool SHALL validate exported move data against the Move Schema before writing to disk, rejecting invalid data with descriptive errors
5. WHEN a move has Interaction_Windows, THE Authoring_Tool SHALL allow the author to define the start and end beat offsets, threat joint, threat direction, and typical defensive responses for each Interaction_Window
6. THE Authoring_Tool SHALL allow the author to set move metadata: canonical name, aliases, category, style tags, entry pose, exit pose, and school-specific notes
7. THE Authoring_Tool SHALL be treated as a first-class product surface with its own usable interface, not a developer convenience tool — its ergonomics directly determine how fast the move library can grow

### Requirement 17: Eval Harness — Parser Accuracy Testing

**Effort: M (3–4 days)** — Slice 1: corpus format + loader + single-prompt evaluation. Slice 2: batch evaluation + accuracy metrics. Slice 3: regression tracking over time. Slice 4: CLI command for CI integration. A true MVP deliverable — labeled prompt evals from day one.

**User Story:** As a developer, I want to measure and track the Parser's accuracy against a gold-standard corpus of annotated sequences from real class notes, so that I can detect regressions and improve parsing quality over time.

#### Acceptance Criteria

1. THE Eval_Harness SHALL maintain a gold-standard corpus of freeform text prompts (sourced from actual class notes) paired with expected structured sequence outputs
2. WHEN the Eval_Harness is run, THE Eval_Harness SHALL submit each corpus prompt to the Parser and compare the returned structured sequence against the expected output
3. THE Eval_Harness SHALL compute per-move accuracy (correct token match), sequence-level accuracy (all tokens correct), alias resolution accuracy, and a confidence-weighted score
4. THE Eval_Harness SHALL output a summary report with aggregate metrics and a per-prompt breakdown of mismatches
5. THE Eval_Harness SHALL be runnable as a CLI command suitable for integration into CI pipelines
6. WHEN a new prompt-expected pair is added to the corpus, THE Eval_Harness SHALL validate the expected output against the Sequence Schema before accepting it
7. THE Eval_Harness SHALL track metrics over time so that regressions from prompt changes, model changes, or alias additions are detectable
8. THE Eval_Harness corpus SHALL grow organically from corrected real parses — prompt-correction pairs from the Sequence_Editor's edit history are candidate additions

### Requirement 18: Schema Strategy — Rust-Sourced Cross-Language Type Generation

**Effort: M (3–4 days)** — Slice 1: core Rust types with serde derives. Slice 2: TypeScript generation (ts-rs or similar). Slice 3: JSON Schema generation (schemars). Slice 4: version field on all schemas + basic migration scaffold.

**User Story:** As a developer, I want core data schemas defined once in Rust and automatically generated for TypeScript and JSON Schema, so that type contracts stay consistent across the polyglot codebase without manual synchronization.

#### Acceptance Criteria

1. THE Schema system SHALL define all core data types (Pose, Move, Toque, Sequence, Library_Entry) as Rust structs with serde serialization derives
2. THE Schema system SHALL generate TypeScript type definitions from Rust types for use by the frontend and tooling
3. THE Schema system SHALL generate JSON Schema artifacts from Rust types for cross-language validation
4. WHEN a Rust type definition changes, THE Schema generation pipeline SHALL produce updated TypeScript and JSON Schema artifacts that reflect the change
5. THE Schema system SHALL version all core content schemas from the beginning, with each schema carrying a version identifier
6. THE Schema system SHALL support forward migration of persisted content when schema versions change

### Requirement 19: CLI Toolkit — Composable Unix-Philosophy Command Surface

**Effort: M (3–5 days)** — Slice 1: validate command (schema validation for any content file). Slice 2: timeline command (beat-event generation). Slice 3: parse command (prompt → structured sequence). Slice 4: library-list + library-save. Slice 5: export-plan + render-plan. Each command is independently testable with golden-output tests.

**User Story:** As a developer or power user, I want every core capability exposed as a composable CLI command with JSON I/O, so that I can script workflows, automate batch operations, and test components in isolation.

#### Acceptance Criteria

1. THE CLI_Toolkit SHALL provide Rust CLI commands for engine-heavy deterministic operations: validate (schema validation), timeline (beat-event generation), project (pose projection), render-plan (frame generation plan), and export-plan (export composition plan)
2. THE CLI_Toolkit SHALL provide Python CLI commands for parser and library workflows: parse (prompt to structured sequence), eval-parse (run eval harness), library-list, library-save, and library-export
3. ALL CLI_Toolkit commands SHALL accept JSON input from file or stdin and produce JSON output to stdout
4. ALL CLI_Toolkit commands SHALL use stable exit codes and machine-readable error output
5. THE CLI_Toolkit commands SHALL compose via pipes and files, enabling workflows such as: prompt → parse → edit → timeline → render → export
6. THE CLI_Toolkit SHALL expose no behavior that is unavailable to the UI, and the UI SHALL expose no behavior that the CLI_Toolkit cannot perform
7. THE CLI_Toolkit commands SHALL support an optional human-readable pretty-print output mode
8. THE CLI_Toolkit SHALL support power-user workflows not exposed in the UI, such as: exporting only the overhead view of every jogo sequence tagged "drill", previewing a toque without any sequence, or batch-regenerating the library after a schema change

---

## UX Design Requirements

### Requirement 20: Stick Figure Visual Design — Aesthetic Color Schemes

**Effort: S (2–3 days)** — Slice 1: basic stick figure rendering with uniform color. Slice 2: per-body-region color scheme + variable line thickness. Slice 3: joint styling + ground plane + player differentiation. Color palette design is a creative task the builder does by eye. The visual system should be grounded in earth, charcoal, and oxidized metal tones with one electric accent color reserved for machine-state indicators (active beat, trajectory prediction, parser confidence, alternative lineage branch). The human world stays warm and porous; the machine world stays precise and spare.

**User Story:** As a practitioner, I want the default stick-figure rendering to look visually appealing with intentional color design rooted in Bahian warmth rather than generic neon, so that the tool feels culturally grounded and I enjoy using it for study and sharing.

#### Acceptance Criteria

1. THE Stick_Figure_Renderer SHALL apply a curated Color_Scheme to each player, using distinct colors per body region (head, torso, left arm, right arm, left leg, right leg) that are aesthetically harmonious, grounded in a palette of terreiro clay, berimbau wood, smoke charcoal, and aged paper — not arbitrary or neon
2. THE Stick_Figure_Renderer SHALL reserve one electric phosphor accent color for machine-state indicators: active beat highlight, parser confidence state, trajectory prediction, and alternative lineage branch markers. The accent appears only when the machine is speaking.
3. THE Stick_Figure_Renderer SHALL use visually distinct palettes for Player 1 and Player 2 in jogo mode that are easily distinguishable at a glance, including for users with common color vision deficiencies
4. THE Stick_Figure_Renderer SHALL render line segments with variable thickness: thicker for torso and thighs, thinner for forearms and shins, to convey body proportion and visual weight
5. THE Stick_Figure_Renderer SHALL render joint markers with subtle styling (e.g., rounded endpoints, slight glow or shadow) rather than plain circles, contributing to a polished appearance
6. THE Stick_Figure_Renderer SHALL render against a clean, uncluttered background with subtle ground-plane indication (e.g., a faint shadow or ground line) to provide spatial context
7. THE Stick_Figure_Renderer SHALL support figure flipping (mirroring) for the Mirror view so that the practitioner sees the figure as if looking in a mirror

### Requirement 21: Carybé Style — ML-Trained Artistic Rendering

**MVP tier: STRETCH.** The stick-figure renderer is MVP core. Carybé is MVP stretch — high-value but not a ship blocker.

**Effort: XL (12–18 days)** — The ML training pipeline is the big unknown. Slice 1: collect and curate Carybé reference dataset. Slice 2: training pipeline scaffold (paired stick-figure → Carybé data). Slice 3: initial model training + evaluation. Slice 4: inference integration into the Carybe_Renderer. Slice 5: temporal consistency tuning (frame-to-frame smoothness). Slice 6: performance optimization for interactive frame rates. This is the highest-risk requirement — the builder should validate feasibility early with a small proof-of-concept before committing to full training.

**MVP fallback policy:** The stick-figure renderer is the canonical MVP path and is sufficient for MVP ship on its own. If the Carybé proof-of-concept fails to meet quality or performance targets, the MVP ships with stick-figure only. Carybé may also degrade to export-only mode (non-real-time rendering for polished clips) or beta/experimental mode (available but not default) if interactive inference does not meet the 15 fps target on a mid-range laptop. This fallback is not a failure — it is a planned escape hatch that keeps the MVP shippable regardless of ML outcomes.

**Legal/sourcing risk:** Training an ML model on Carybé's artwork raises intellectual property questions. Carybé's works may be under copyright depending on jurisdiction and estate status. The builder should assess fair use / transformative use considerations and consult legal guidance before distributing a model trained on Carybé's images. The training pipeline should document its data provenance clearly.

**User Story:** As a practitioner, I want to see my sequence rendered in a style inspired by the artist Carybé's iconic capoeira illustrations, so that I can experience a culturally resonant and visually rich representation of the movements.

#### Acceptance Criteria

1. THE Carybe_Style_Model SHALL be an ML model trained on Carybé's capoeira artwork to learn and reproduce the visual characteristics of Carybé's style: variable line weight, fluid silhouettes, warm earth-tone palettes, expressive limb proportions, and dynamic compositional energy
2. THE Carybe_Renderer SHALL take the Stick_Figure_Renderer's core skeleton output (projected 2D joint positions and connections) as input and transform it through the Carybe_Style_Model to produce Carybé-styled frames. Stylization is a visual layer over canonical pose/timing truth, not a second semantic engine.
3. THE Carybe_Renderer SHALL differentiate Player 1 and Player 2 using distinct tonal variations within the Carybé-inspired palette
4. THE Carybe_Renderer SHALL produce visually consistent output: the same Pose at the same camera angle SHALL produce a visually consistent frame across renders (allowing for minor stochastic variation inherent in generative models, but no jarring frame-to-frame flicker)
5. THE Carybe_Renderer SHALL render at a minimum of 15 frames per second at 720p resolution on a machine with a mid-range discrete GPU (e.g., NVIDIA GTX 1650 or Apple M1 integrated) for interactive playback. If this target is not met, the Carybe_Renderer SHALL degrade to export-only mode (rendering at non-real-time speed for polished clips) while the Stick_Figure_Renderer remains the interactive default.
6. THE Carybe_Renderer SHALL render onto an HTML Canvas element and support dynamic resizing when the View_Grid layout changes
7. THE Carybe_Renderer SHALL implement the same Renderer interface as the Stick_Figure_Renderer so that the Playback_Engine and View_Grid interact with both renderers through an identical contract

### Requirement 22: Carybé Style Model Training Pipeline

**MVP tier: STRETCH** (same as Req 21).

**Effort: included in Req 21 estimate** — The training pipeline is part of the Carybé effort. Separated as a requirement because the pipeline is a distinct deliverable from the renderer integration.

**User Story:** As a developer, I want a reproducible pipeline for training the Carybé style ML model, so that the model can be iterated on and improved as more training data becomes available.

#### Acceptance Criteria

1. THE Carybe_Style_Model training pipeline SHALL accept paired training data: stick-figure skeleton renderings as input and Carybé-styled reference images as target output
2. THE training pipeline SHALL produce a model artifact that can be loaded by the Carybe_Renderer for inference
3. THE training pipeline SHALL be reproducible: given the same training data and hyperparameters, THE pipeline SHALL produce a comparable model
4. THE training pipeline SHALL include evaluation metrics for style fidelity (visual similarity to Carybé reference images) and temporal consistency (frame-to-frame smoothness)
5. THE training pipeline SHALL document the training data requirements, preprocessing steps, and model architecture so that the model can be retrained as more reference data is collected
6. THE trained model SHALL be small enough to run inference on a mid-range laptop GPU or CPU within the frame-rate targets specified for the Carybe_Renderer

### Requirement 23: Render Style Switching

**Effort: S (1–2 days)** — Thin UI control that swaps the active renderer. Most of the work is already done by the renderer interface contract. Slice 1: toggle button + renderer swap. Slice 2: persist preference across sessions.

**User Story:** As a practitioner, I want to switch between stick-figure and Carybé rendering styles at any time during playback, so that I can choose the visual representation that best suits my current purpose.

#### Acceptance Criteria

1. THE View_Grid SHALL provide a visible style-switch control that toggles between Stick_Figure_Renderer and Carybe_Renderer
2. WHEN the user activates the style switch control, THE View_Grid SHALL transition all camera views to the selected style within 500 milliseconds
3. WHILE the render style is being switched, THE Playback_Engine SHALL continue playback without interruption to audio or beat timing
4. THE View_Grid SHALL persist the user's last-selected render style across sessions so that the preferred style is restored on next launch

### Requirement 24: Live Move Preview During Sequence Editing

**Effort: included in Req 7 estimate** — The Move_Preview is built as part of the Sequence_Editor (Req 7). Separated as a UX requirement because the preview behavior has its own acceptance criteria distinct from the editor's chip-management logic.

**User Story:** As a practitioner iterating on a parsed sequence, I want to see a live animated rendering of each move as I click through the chip editor, so that I can visually confirm what each move looks like and compare alternatives before committing to changes.

#### Acceptance Criteria

1. WHEN the user clicks on a Move_Chip in the Sequence_Editor, THE Sequence_Editor SHALL display a Move_Preview panel showing an animated rendering of that specific move, playing the move's full animation from entry pose to exit pose
2. THE Move_Preview SHALL use the currently active Renderer (Stick_Figure_Renderer or Carybe_Renderer) and a default camera angle (side profile) for the preview animation
3. THE Move_Preview SHALL loop the move animation continuously while the Move_Chip is selected, so the user can study the motion
4. WHEN the user opens the alternatives dropdown for a Move_Chip, THE Sequence_Editor SHALL show a Move_Preview for the currently highlighted alternative, updating the preview as the user navigates through alternatives
5. WHEN the user swaps a move, THE Move_Preview SHALL update to show the new move's animation within 500 milliseconds
6. THE Move_Preview SHALL render at a minimum of 30 frames per second to provide smooth animation
7. THE Move_Preview SHALL display the move's canonical name and duration in beats alongside the animation

### Requirement 25: Suggestion Preview Rendering

**Effort: included in Req 8 estimate** — The suggestion previews reuse the Move_Preview component. Separated as a UX requirement for its own acceptance criteria.

**User Story:** As a practitioner, I want to see animated previews of suggested next moves in the context of my sequence, so that I can evaluate whether a suggestion fits before accepting it.

#### Acceptance Criteria

1. WHEN the Suggestion_Engine provides suggestions for a Suggestion_Slot, THE Sequence_Editor SHALL render a small Move_Preview of the top-ranked suggestion within the Suggestion_Slot
2. WHEN the user expands a Suggestion_Slot to see all ranked suggestions, THE Sequence_Editor SHALL show a Move_Preview for each suggestion that the user hovers over or selects
3. THE suggestion Move_Previews SHALL use the currently active Renderer and match the visual style of the main Move_Preview panel
4. THE suggestion Move_Previews SHALL show the suggested move in the context of the preceding move's exit pose, so the user can evaluate transition smoothness

### Requirement 25b: UX Aesthetic Direction and Mandatory Human Review Gates

**Effort: S (1–2 days per gate)** — Not a standalone build task. This is a cross-cutting aesthetic constraint and review process that applies to every user-facing surface. The aesthetic is enforced through human review gates at UX checkpoints (UX-0 through UX-4 defined in the ops design), not through automated tests.

**User Story:** As a practitioner, I want the app to feel minimal, machinic, and regionally grounded in Bahia — engineered and functional, not decorative or generic — so that the tool earns trust through clarity and cultural authenticity rather than visual noise.

**Aesthetic direction (binding design constraint, enforced via human review):**

The visual and interaction aesthetic is **minimal / machinic / Bahia-minimalist-regional-functional-engineered**. Concretely:

- **Minimal:** Every UI element must justify its presence. No decorative chrome, no gratuitous animation, no feature-marketing surfaces. If a control doesn't help the practitioner capture, correct, play, or export a sequence, it doesn't belong on screen.
- **Machinic:** The machine's presence is visible only where it is genuinely useful — confidence overlays, trajectory traces, beat markers, parse uncertainty, lineage comparison. The machine accent (electric phosphor) is sparse and precise. The machine never pretends to be human.
- **Bahia-regional:** The warmth comes from the palette (terreiro clay, berimbau wood, smoke charcoal, aged paper), from the rhythm (berimbau leads, not a click track), and from the language (capoeira-native verbs, Portuguese preserved). The app should feel like it was made in Salvador, not in Silicon Valley.
- **Functional-engineered:** The app should feel like a well-made tool — like a berimbau, not like a toy. Clean lines, predictable behavior, honest about its limitations, fast to use, no loading spinners where data should be instant.

#### Acceptance Criteria

1. EVERY user-facing surface SHALL pass human UX review (UX-0 through UX-4 checkpoints from the ops design) before being considered done. No feature slice ships without human visual/interaction approval.
2. THE UI SHALL use a maximum of 4 primary colors from the Bahia-regional palette (terreiro clay, berimbau wood, smoke charcoal, aged paper) plus one electric phosphor accent for machine-state indicators. No additional accent colors without human approval.
3. THE UI SHALL have no decorative elements that do not serve a functional purpose. Every visual element must either convey information, afford interaction, or provide spatial context.
4. THE UI SHALL feel responsive and immediate: no loading spinners for operations that complete in <100ms, no transition animations longer than 200ms, no modal dialogs for routine operations.
5. HUMAN review is mandatory for: (a) any new user-facing surface before it ships, (b) any change to color palette or visual style, (c) any change to microcopy or UI labels, (d) any change to the sequence editor interaction model, (e) any change to how uncertainty or missing coverage is presented. These gates are non-negotiable and cannot be bypassed by passing automated tests.
6. THE UX review process SHALL follow the five-checkpoint model: UX-0 (interaction framing before coding), UX-1 (static state review of mocked states), UX-2 (first interactive review), UX-3 (visual trust review of screenshot/clip bundle), UX-4 (full correction workflow review where the human types a messy prompt and iterates through the complete parse → correct → play → save loop). If UX-4 feels awkward, the slice is not done.

---

## Non-Functional Requirements

### Requirement 26: No Silent Fallback — Observability of Uncertainty and Missing Coverage

**Effort: S (1–2 days)** — Cross-cutting UI behavior, not a standalone component. Implemented incrementally as each subsystem is built. The rule is simple: never silently substitute, skip, or average over uncertainty.

**User Story:** As a practitioner, I want the system to clearly show me when it is uncertain or when content is missing, so that I am never misled by silent failures or incorrect substitutions.

#### Acceptance Criteria

1. WHEN the Parser produces a low-confidence result (below 0.7) for a move token, THE Sequence_Editor SHALL visually distinguish that Move_Chip (e.g., with a warning color or icon) and surface the confidence score
2. WHEN a move in the Ontology has no animation data in the Move library, THE Sequence_Editor SHALL display the Move_Chip with a "no animation" flag and THE Renderer SHALL display a placeholder silhouette rather than silently omitting the move. The Move_Library_Glossary SHALL likewise show a placeholder indicator.
3. WHEN a toque's audio pattern is incomplete for an instrument, THE Audio_Layer SHALL display a warning in the UI rather than playing silence for that instrument
4. WHEN an export fails, THE Exporter SHALL display a descriptive error message identifying the failure point (rendering, audio, muxing, or file I/O)
5. THE system SHALL never silently substitute a different move, skip a move, or average over uncertainty — all ambiguity is surfaced to the user for resolution
6. WHEN the Suggestion_Engine has insufficient data to make recommendations, it SHALL show empty suggestion slots rather than low-quality guesses
7. WHEN a parse result is school-sensitive or lineage-bound (conflict set exists in the Ontology), THE Sequence_Editor SHALL indicate this and let the user pick the version they train

**Voice and tone design principle (non-testable, for design reference):** The app should speak like a coach at the crossroads of rhythm, risk, invitation, deception, and attention — not like a fitness tracker or move database. Prefer capoeira-native verbs (listen, enter, answer, bait, close, open, swing through, keep low, mark the beat, change the game) over corporate verbs (consume, unlock, optimize, maximize). The voice should be warm, concise, skeptical of overclaiming, and comfortable saying when a parse is uncertain or lineage-bound. This principle guides microcopy and UI labels but is not a mechanically testable acceptance criterion.

### Requirement 27: WASM Boundary — Browser-Accessible Rust Core

**Effort: M (3–4 days)** — Slice 1: basic WASM build + one function exposed (validation). Slice 2: timeline computation. Slice 3: pose projection. The boundary is thin — the real work is in the Rust core (Req 3, 4). This is the adapter layer.

**User Story:** As a developer, I want selected Rust core functionality exposed to the browser via WASM, so that the frontend can perform deterministic computations (validation, timeline generation, pose projection) without round-tripping to the backend.

#### Acceptance Criteria

1. THE WASM_Boundary SHALL expose Rust core functions for: sequence validation/normalization, playback timeline computation, projected pose stream generation, and deterministic helpers used by the UI timeline
2. THE WASM_Boundary SHALL remain a thin adapter layer that delegates to the Rust core library, containing no business logic of its own
3. THE WASM_Boundary SHALL accept and return data in JSON-serializable formats compatible with the generated TypeScript types
4. THE WASM_Boundary SHALL be compilable and loadable in modern browsers (Chrome, Firefox, Safari, Edge) without plugins

### Requirement 28: Local-First Offline-First Operation

**Effort: S (1–2 days)** — Architectural property, not a standalone build task. Enforced by design decisions throughout. The containerization setup (Docker Compose) is a one-time scaffold.

**User Story:** As a practitioner, I want the application to run entirely on my machine with no cloud dependency, so that I can use it offline and retain full control of my data.

#### Acceptance Criteria

1. THE system SHALL run entirely on the user's local machine with no external network dependency for core functionality (parsing, rendering, playback, library, export)
2. THE system SHALL be deployable as a set of containerized services managed by a container orchestrator (e.g., Docker Compose)
3. THE system SHALL persist all user data (library, ontology, content) to local disk, accessible and inspectable by the user
4. WHEN the Ollama LLM runtime is running locally, THE Parser SHALL function without any internet connection
5. THE system SHALL preserve the architectural property that every external integration point (parser LLM, storage backend, audio backend) sits behind a pluggable configuration, so that deployment to a hosted environment requires configuration changes, not code changes

### Requirement 29: Pluggability — Swappable External Providers

**Effort: S (1–2 days)** — Architectural property enforced by interface design throughout. Not a standalone build task, but a hard constraint on every integration point.

**User Story:** As a developer, I want every external integration point to be swappable by configuration, so that the system can evolve its providers (LLM, audio, storage, inference) without code rewrites.

#### Acceptance Criteria

1. THE Parser's LLM backend SHALL be swappable between local Ollama, hosted API providers, and alternative OSS models via environment configuration without code changes
2. THE Audio_Layer's synthesis backend SHALL be replaceable with a recorded-audio backend via configuration without changes to the Playback_Engine, Renderer, or Exporter
3. THE Storage_Backend SHALL be replaceable with a cloud/remote implementation via configuration without changes to the Sequence_Library or any other consumer
4. THE Carybe_Renderer's inference backend SHALL be replaceable (e.g., local GPU vs. remote inference endpoint) via configuration without changes to the View_Grid or Playback_Engine
5. THE Suggestion_Engine's recommendation algorithm SHALL be upgradeable from heuristic to trained ML model without changes to the Sequence_Editor or data contracts
6. ALL pluggable boundaries SHALL be documented with their interface contracts so that new implementations can be built against a clear spec

### Requirement 30: Schema Evolution and Migration

**Effort: S (2 days)** — Slice 1: version field on all schemas. Slice 2: migration scaffold (version check on load + migration function registry). Not optional — the ontology and move library will evolve as real usage begins.

**User Story:** As a developer, I want schema changes to be versioned and migratable, so that saved user data survives schema evolution without data loss.

#### Acceptance Criteria

1. ALL core content schemas (Pose, Move, Toque, Sequence, Library_Entry) SHALL carry a version identifier
2. WHEN a schema version changes, THE system SHALL provide a migration path that transforms persisted data from the old version to the new version
3. THE system SHALL validate loaded data against the expected schema version and apply migrations automatically when version mismatches are detected
4. THE system SHALL reject data that cannot be migrated (e.g., from an unrecognized future version) with a descriptive error rather than silently corrupting it

### Requirement 31: Determinism and Correctness

**Effort: M (3–4 days)** — Distributed across all slices. Property-based tests are written alongside each engine slice. Golden-output tests are written alongside each CLI command. Round-trip tests are written alongside each schema type. The effort here is the testing discipline, not a standalone build phase.

**User Story:** As a developer, I want the core engine to be deterministic and thoroughly tested, so that the same input always produces the same output and regressions are caught automatically.

#### Acceptance Criteria

1. THE Motion_Engine and Rhythm_Engine SHALL be pure functions: given the same inputs, they SHALL always produce identical outputs with no side effects
2. THE system SHALL include property-based tests for math-heavy core components: keyframe interpolation, bone-length enforcement, beat-event generation, camera projection, and timing synchronization
3. THE system SHALL include golden-output tests for CLI toolkit commands, comparing structured output against known-good reference files
4. THE system SHALL include schema round-trip tests for all core data types: FOR ALL valid instances of Pose, Move, Toque, Sequence, and Library_Entry, serializing then deserializing SHALL produce an identical instance
5. THE system SHALL include end-to-end smoke tests covering the full workflow: parse → edit → playback → export

### Requirement 32: Iteration as Data — Learning from User Corrections

**Effort: S (1–2 days)** — Data capture is built into the Sequence_Editor (Req 7) and Library (Req 11). This requirement ensures the data is structured for downstream consumption. Slice 1: edit history format. Slice 2: alias candidate extraction from correction patterns.

**User Story:** As a developer, I want every parse-then-correct cycle to be captured as implicit training data, so that the parser and ontology improve organically from real usage.

#### Acceptance Criteria

1. THE Sequence_Editor SHALL record the original Parser output alongside all user corrections (swaps, reorders, deletions, insertions) as part of the Library_Entry's edit history
2. THE system SHALL support extracting correction patterns from edit histories to grow the alias dictionary: WHEN a user consistently swaps token A for token B, that mapping SHALL be surfaceable as a candidate alias
3. THE system SHALL preserve original freeform prompts in Library_Entries so that prompt-correction pairs can be added to the Eval_Harness corpus

### Requirement 33: Multi-Agent Ops — Task Packets, Review Lanes, Queue Architecture, and Worktree Workflow

**Effort: M (3–4 days)** — Scaffolding work: task ledger structure, PR template, .env.example, .gitignore, worktree helper script, reviewer prompt templates, review queue + backoff script, Mac host setup. Slice 1: repo scaffolding (.env.example, .gitignore, PR template, justfile commands, Mac sleep-prevention notes). Slice 2: task ledger format + first 10 task packets. Slice 3: reviewer prompt templates + artifact pack script. Slice 4: review queue scheduler + rate-limit backoff logic.

**User Story:** As a builder working with multiple AI agents (Kiro, Codex, local LLMs) and premium review lanes (Google AI Pro, Codex), I want a structured ops workflow where tasks are scoped into isolated packets, agents work in short-lived worktrees, review is queued and batched through the right lane with rate-limit awareness, and the Mac host stays awake for long agent runs, so that the codebase stays clean, review is preserved in GitHub PRs, premium quota is used efficiently, and no agent accumulates unrelated work.

#### Acceptance Criteria

1. THE project SHALL maintain a task ledger (`spec/tasks/task-ledger.md`) with one task packet per task, each containing: task ID, slice name, linked requirements, allowed files/directories, exact inputs/contracts, exact outputs, tests required, artifact requirements, reviewer routing, and invariants not to break
2. EACH task SHALL be implemented in an isolated git worktree/branch (`agent/<lane>/<task-id>`), with one task per branch and no unrelated edits accumulated in a single branch
3. THE project SHALL define three review lanes with clear responsibility separation: (a) local agent checks — code generation, unit tests, lint, typecheck, golden tests, schema round-trips, deterministic engine checks, fast local integration smoke tests; (b) Google AI Pro bulk review — feature-level integration, multimodal artifact inspection, requirements drift, missing states, cross-file regressions that local unit tests miss; (c) Codex targeted review — code quality, refactors, contract integrity, overengineering, hidden coupling. Human review is mandatory for ontology semantics, lineage-sensitive meaning, UX trust, rendering usefulness, tone, and disagreement resolution between Google and Codex.
4. THE project SHALL include a PR template in `.github/pull_request_template.md` requiring: task ID, linked requirements, changed files summary, tests run, artifacts attached, review lanes requested, and style checklist (functional-first, pragmatic/minimal, side effects isolated, no hidden fallback)
5. THE project SHALL include reviewer prompt templates for Google bulk review, Codex PR review, and human checkpoint review
6. THE project SHALL maintain a `.env.example` documenting all required environment variables (Ollama URL, model names, API keys, data paths, runtime config) without containing actual secrets. `.env` SHALL be in `.gitignore` from day one.
7. THE project SHALL define backend flow checkpoints (contract, schema trust, ontology semantic, parser, storage/migration, no-silent-fallback) and UX checkpoints (interaction framing, static state review, first interactive review, visual trust review, correction workflow review) as gates before slice promotion
8. THE codebase style SHALL be functional-first, pragmatic, minimal, contract-driven, low-magic, composable, and explicit about side effects — consistent with the deterministic Rust core, pluggable providers, thin WASM boundary, and CLI composition architecture
9. THE project SHALL implement a review queue architecture: local agents write review requests to a queue, a review scheduler groups them into bulk artifact packs, the scheduler sends one bundled request to Google per slice/day (not per micro-commit), and only items marked `needs_code_review=true` are escalated to Codex. Premium review lanes SHALL NOT be hammered in tight loops.
10. THE review queue SHALL implement exponential backoff with jitter when premium lanes return rate-limit signals (429 / RESOURCE_EXHAUSTED): attempt 1 immediate, attempt 2 after 30–60s, attempt 3 after 2–5min, attempt 4 defers to next scheduled window. Queue status SHALL be surfaced in logs/GitHub comments, never silently dropped.
11. EVERY premium review job SHALL record: provider, model, batch ID, queue time, attempt count, rate-limit error count, and final outcome (reviewed / queued / deferred / failed-hard). If a provider is being rate-limited repeatedly, the system SHALL continue local generation and testing work rather than stalling.
12. THE Mac host SHALL be configured to prevent automatic sleeping when on power adapter during long local-agent sessions. The project SHALL document the recommended macOS setup (System Settings → Battery → Options → "Prevent automatic sleeping on power adapter when the display is off") and provide an optional `caffeinate` wrapper for long review/export batches.

### Requirement 34: Content Baseline — MVP Domain Data

**Effort: L (8–12 days)** — This is domain authoring work, not code. The ontology is seeded from the builder's school-specific knowledge and enriched by book ingestion (Req 1), but the move library (10–15 animated moves) requires the builder to use the Authoring Tool (Req 16) to hand-author keyframe data from reference video. The toque patterns require the builder's capoeira knowledge. The eval corpus requires collecting and annotating real class notes. This work is parallelizable with code development.

**User Story:** As a practitioner, I want the MVP to ship with enough content (moves, poses, toques) to demonstrate the full workflow end-to-end, so that I can immediately start capturing and reviewing sequences.

#### Acceptance Criteria

1. THE MVP SHALL ship with an Ontology covering the full vocabulary of the builder's school (~100–150 move tokens with aliases and metadata), seeded from the builder's school-specific knowledge and enriched by reference book ingestion
2. THE MVP SHALL ship with a Move library of 10–15 hand-authored animated moves covering the most common ginga variations, ataques (kicks), esquivas (dodges), and at least one floreio (acrobatic move)
3. THE MVP SHALL ship with a Pose library containing the foundational poses referenced by the Move library
4. THE MVP SHALL ship with a Toque catalog containing four toques (São Bento Grande Regional, Angola, São Bento Pequeno, Iúna) with per-instrument patterns for berimbau, atabaque, and pandeiro
5. THE MVP SHALL ship with an Eval_Harness corpus of at least 20 labeled prompts sourced from actual class notes

---

## Designed-In-But-Deferred (Schema-Accommodated, Not Built in MVP)

The following capabilities are not MVP deliverables, but the MVP data model and interfaces must accommodate them so that later phases do not require rewrites. These are listed here to prevent shortcuts that would close off the roadmap.

1. **Chamadas** — mid-sequence tempo changes. The toque Schema supports a list of tempo-change points; MVP uses only a single tempo per sequence.
2. **Toque transitions** — mid-game toque switches. Same mechanism as chamadas — schema-supported, not MVP-implemented.
3. **Corridos and ladainhas** — the sung layer of capoeira. Orthogonal to the rhythm engine. The toque Schema has a placeholder field for vocal layer references.
4. **Rhythm humanization** — swing, accent-strength variation, micro-timing. The toque data model has fields for humanization parameters; MVP uses strict metronome.
5. **Recorded audio backends** — real berimbau/atabaque/pandeiro recordings replacing synthesis. The audio backend seam (Req 5, AC 10) preserves this path.
6. **Additional instruments** — reco-reco, agogô. The instrument set is extensible in the toque Schema.
7. **Stylized renderers beyond Carybé** — comic-strip, Bimba-era sepia, etc. The renderer interface (shared by Stick_Figure and Carybé) supports additional implementations.
8. **Video-to-sequence ingestion (Phase 4)** — any future CV pipeline must terminate by emitting the same Sequence schema. The sequence-ingest boundary is preserved.
9. **Cross-school ontology forking** — content-level, not code-level. The Ontology interface supports swapping vocabulary sets by replacing content files.
10. **User accounts and cloud sync** — the Storage_Backend abstraction (Req 13) preserves this path.
11. **Trained ML suggestion model** — the Suggestion_Engine interface (Req 8) supports upgrading from heuristic to trained model.
12. **Personal move libraries** — users authoring their own move variants. The Move Schema and Authoring Tool support this; the UI exposure is deferred.
13. **Trace mode (Forsythe-inspired)** — overlay vectors, arcs, and body-inscribed lines in space showing movement trajectories. The Motion_Engine already produces 3D pose streams; trace rendering is an additional visualization layer over the same data. The renderer interface supports adding this as a third renderer or an overlay mode.
14. **Mandinga view** — annotate moves with bait, feint, shield, opening, and counter roles rather than only "attack" and "defense." The Ontology's interaction_role field (Req 2, AC 4) already supports these richer role labels; the UI view is deferred.
15. **Street roda mode** — compressed UI, raised ambient room presence, privileged call-response interactions over polished tutorial pacing. A UI mode that changes layout density and audio mix, not a data model change.
16. **Lineage diff** — compare how a move or sequence is named, framed, or deployed across books and schools. The Ontology's conflict sets (Req 2, AC 5) and provenance metadata (Req 1, AC 6–7) provide the data foundation; the comparison UI is deferred.
17. **Accent corpus integration** — urban rhythm, anti-corporate texture, and hi-tech register from Black Noise, More Brilliant Than the Sun, Bahian place-writing, and Digital Performance. Feeds UI mood and sonic design in later phases, after the parser is stable.
18. **Provenance lens** — tap any claim, move definition, or alias to see the source book, chapter, page anchor, edition, review status, and rights metadata. The Book_Ingestion_Pipeline's provenance metadata (Req 1, AC 6–7) and rights metadata (Req 1, AC 11) provide the data foundation; the UI lens is deferred.
19. **Drill composer** — generate practice blocks from move family, entry/exit pose logic, conditioning load, and progression rules. The Ontology's category/pose metadata and the Suggestion_Engine's interface provide the foundation; the drill-specific UI and logic are deferred.
20. **Hybrid retrieval stack** — symbolic alias graph → sparse retrieval (SPLADE-style) → ColBERT late-interaction reranker → HyDE fallback for messy novice notes. MVP uses simple alias tables + fuzzy matching; the full hybrid stack is a post-MVP upgrade to the parser and suggestion engine.

---

## Book Corpus Strategy (Reference)

The following ingestion order and corpus layering is derived from the deep research report and governs how the Book_Ingestion_Pipeline (Req 1) should be used. This is a content strategy, not a code requirement.

**Ingestion order (five passes):**
1. **Ontology spine — Capoeira 100 (Gerard Taylor).** This is the single most important ingestion source. It must be analyzed at the highest level of depth and fidelity: every move entry, every drill, every photograph, every glossary item, every application-in-the-jogo note. The illustrations are as important as the text — they show body positions, transitions, and spatial relationships that define the ontology's pose and keyframe foundations. The Little Capoeira Book (Nestor Capoeira) serves as a bridge/normalizer in the same pass.
2. **Lineage layer** — Capoeira: The History of an Afro-Brazilian Martial Art (Assunção) and Ring of Liberation (Lewis). Enriches entries with region, chronology, style distinctions, ritual expectations, songs, and histories of use. Does not overwrite move mechanics.
3. **Coach layer** — Learning Capoeira (Downey) and A Street-Smart Song (Nestor Capoeira). Feeds explanatory prose, pedagogy, confidence notes, and the app's teacher voice. Where malícia, mandinga, axé, and compromisso gain lived context.
4. **Renderer layer** — O jogo da capoeira (Carybé), Improvisation Technologies (Forsythe), A Choreographer's Handbook (Burrows). Produces visual tokens, overlay behaviors, motion traces, rule cards, sequencing language, and camera discipline. Does not change ontology.
5. **Accent layer (post-MVP)** — Black Noise (Rose), More Brilliant Than the Sun (Eshun), Bahia de Todos os Santos (Amado). Dense urbanity, anti-corporate texture, and hi-tech register. Applied after the parser is stable.

**Retrieval strategy:** Use retrieval first, generation second. Build separate indexes for parser-grade ontology, lineage/history, coach prose, renderer/style, and accent material, then fuse at runtime according to the user's task. MVP uses simple alias tables + fuzzy matching. Post-MVP upgrades to a hybrid retrieval stack: symbolic alias graph → sparse retrieval (SPLADE-style) → ColBERT late-interaction reranker → HyDE fallback for messy novice notes. Symbolic rules handle synonym-rich, school-sensitive naming; embeddings handle descriptive prose that encodes movement without using expected names.

**Additional books identified in updated research (strong core, not essential for first ingestion pass):**
- Capoeira: Roots of the Dance-Fight-Game (Nestor Capoeira, 2002) — broader historical-cultural companion
- Capoeira Conditioning (Gerard Taylor, 2012) — drill architecture, progression, conditioning blocks
- A Beautiful Fight (Esther Viola Kurtz, 2025) — contemporary Bahian racial politics, spirituality, responsibility
- Digital Performance (Steve Dixon, 2007) — digital doubles, virtual bodies, mediated liveness (accent/engineering shelf)

**Rollout phases:**
1. **Minimal viable corpus** — Capoeira 100, Learning Capoeira, A Street-Smart Song, Assunção, Lewis, Carybé → parser, glossary, coach voice, one authentic visual register
2. **Renderer/composition layer** — Little Capoeira Book, Improvisation Technologies, Choreographer's Handbook, Capoeira Conditioning → trace mode, drill logic, stronger sequence intelligence
3. **Accent corpus** — Black Noise, Bahia de Todos-os-Santos, Digital Performance, More Brilliant Than the Sun, A Beautiful Fight → regional atmosphere, sonic language, political/ethical seriousness
4. **Hardening** — W3C PROV-DM provenance model, JSON Schema validation, OpenPose integration, full hybrid retrieval stack → trust, versioning, authoring, retrieval quality
