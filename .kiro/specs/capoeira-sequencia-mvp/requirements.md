# Requirements Document

## Introduction

The Capoeira Sequencia MVP is a local-first web application that lets capoeira practitioners capture, visualize, iterate on, and share choreographed sequences of capoeira moves. A practitioner types a sequencia in freeform natural language — the messy shorthand scribbled during class — and the system parses it into a structured sequence, renders it as beat-correct single-player back-follow stick-figure animation, and lets the user iterate visually until the rendering matches what the instructor showed. Sequences are saved to a personal library with one freeform notes field and exported as shareable visual clips or GIFs.

The first shippable MVP is intentionally small in UI and playback surface, but it is not content-empty: **solo mode only, one-player back-follow camera only (GTA/RPG-style camera behind the player's back), one toque (São Bento Grande Regional), a book-grounded first ontology, seven animated moves (ginga, armada, queixada, bênção / `bencao_kick`, martelo, meia-lua de compasso, meia-lua de frente), graphics-only playback, local save/load, and Chrome-tested visual export**. Everything else in this document is either an extension seam or a post-MVP release unless explicitly labeled as first-ship core. This scope is the product contract agents must optimize for.

The system is built on a polyglot monorepo architecture: a pure Rust core for deterministic motion and rhythm computation (schema source of truth, engine implementations, and composable CLI tools), a Rust-to-WASM browser runtime for engine math behind TypeScript adapters, a React/TypeScript frontend with Canvas rendering, and a TypeScript backend (Hono) for parsing and library management. Every core capability needed by the first shippable loop is exposed as a composable Unix-philosophy CLI tool; the UI is a presentation layer over that toolkit.

The MVP ships as a graphics-first product. It keeps the Rhythm_Engine, Toque schema, and Beat_Clock as the timing spine so animation is beat-correct. It may include a minimal optional drum pulse (an atabaque-like beat cue or metronomic thump) to illustrate timing, but this is not the full sound system, not an authenticity gate, and not required for export. A later Sound release adds Web Audio synthesis or sound packs, sound controls, audio warnings, audio/video synchronization, and audio-bearing export. The future sound model keeps berimbau, atabaque, pandeiro, and caxixi as explicit domain instruments rather than flattening them into generic audio.

The MVP renderer is a color-coded stick figure with intentional aesthetic color schemes. A Carybé-inspired renderer and ML training pipeline are post-MVP systems with rights, quality, and performance gates. The first ship must not block on Carybé, multi-angle rendering, full authoring UI, automated large-scale ingestion, or audio, but it **does** include a human-reviewed ontology and a book-grounded movement-encoding workflow for the initial move set. The larger systems remain preserved in this requirements document as phased roadmap commitments.

**No information loss / phased approach rule:** scope reduction means "ship this later," not "delete the idea." When a requirement is too large for the first shippable MVP, the requirement remains in this document with its original domain detail, acceptance criteria, risks, and extension seams unless explicitly listed under **Not Doing (Explicit Rejections)**. Agents must implement only the current phase, but they must not remove or damage deferred contracts while doing so.

**Roadmap phases:**

1. **First shippable MVP:** solo back-follow graphics loop with seven book-grounded moves, one toque, first ontology, chip correction, local save/load, one notes field, warnings, and Chrome visual export.
2. **Content and UX expansion:** batched move additions beyond the initial seven, fuller glossary, suggestions after cold-start gating, richer notes, and multi-angle solo views.
3. **Jogo and synchronization expansion:** P2 rendering, SyncBlocks, Interaction_Windows, Jogo view grid, and all-angle move verification batches.
4. **Sound release:** Web Audio bateria, per-instrument controls, missing-audio warnings, offline audio render, and audio-bearing export.
5. **Corpus, movement-domain, and stylization expansion:** Capoeira_Mestre_Surveyor automation, automated book ingestion at scale, local movement critique, pose-estimation-assisted authoring, Carybé training/rendering, provenance lenses, and larger lineage-aware content workflows.

The ontology is seeded from the builder's school-specific knowledge and grounded in authoritative capoeira reference books. The first ship uses a **manual, human-reviewed reference-corpus workflow**: the builder and agents consult book text/illustrations for the initial moves, store provenance and mechanics notes, and translate them into validated Ontology and Move JSON with deep human aid. A later generic movement-domain ML layer, the **Capoeira_Mestre_Surveyor**, scales that workflow across full books and local movement review. This layer is not merely a "book ingestion" job: it is the long-lived capoeira movement knowledge system that studies source texts/illustrations, surveys rendered motion, gives local feedback on form, and captures builder-approved learnings so the system's understanding of movement keeps improving. It separates ontology, lineage, coach, renderer, and movement-domain critique layers that feed different subsystems rather than merging into one undifferentiated pool. **The builder remains the semantic and movement authority; books and ML are enrichment and critique layers, never final authority.** Book-extracted entries and model critiques are always draft proposals that the builder reviews, validates, or overrides. Content is iteratively refined by the builder. Ontology coverage is intentionally broader than animation coverage — known-but-unanimated moves render as flagged placeholders, never as silent failures or incorrect substitutions. Conflict sets between sources are preserved with provenance, not forced into premature normalization.

The first-ship movement library requires a close human loop. Every animated move is iterated with the builder until its form, technique, timing, and camera readability meet the project's **gold Regional standard** for Capoeira Regional practice. "Gold" here means human-approved movement truth for this product: the rendering must show recognizable, usable Regional mechanics and rhythm, not merely plausible skeleton motion.

**First shippable MVP success criterion:** a practitioner can type a solo sequencia using the initial seven-move vocabulary, see a parsed structured sequence within 3 seconds when the configured LLM provider is available, visually play it from a one-player back-follow camera to São Bento Grande Regional timing with beat-position indicators and first frame rendering within 1 second of pressing play, correct any misreads chip-by-chip with live stick-figure move previews, save it to a local library entry with one notes textarea, retrieve it a week later, and export a 30-second silent visual clip or GIF in Chrome within 60 seconds.

**Post-MVP sound success criterion:** the same loop also produces serviceable audible playback to the selected toque, maintains audio-visual synchronization within tolerance, exposes sound controls and missing-audio warnings, and exports clips with synchronized audio. The default sound palette should point toward capoeira bateria (berimbau/atabaque/pandeiro), but museum-grade authentic timbre and recorded sample quality are later refinements.

---

## Effort Estimation Approach

All estimates assume **iterative, peel-the-onion development**: each requirement is built in thin vertical slices, validated by the builder before the next slice begins. The primary implementation lane is the builder plus a high-capability coding/review model chosen per slice. Local agents, Codex, Google AI Pro, or other tools may be used depending on task risk, cost, and fit. High-capability models handle architectural nuance and multi-file coordination; local agents and mid-tier models get explicit, self-contained specs for isolated components.

Estimates are in **builder-days** (a day where the builder is actively working, not calendar days). Each estimate includes time for the builder to review, understand deeply, and validate output, plus writing tests. Many requirements overlap in implementation (e.g., the renderer is built once and consumed by the view grid, editor previews, glossary, and exporter), so the total is not a simple sum — later requirements that reuse earlier infrastructure are cheaper.

**Estimate key:**
- **S** = Small (1–2 days): well-scoped, single-component, clear spec
- **M** = Medium (3–5 days): multi-file, requires integration and contract alignment
- **L** = Large (6–10 days): cross-component, requires iteration, domain expertise, or ML experimentation
- **XL** = Extra Large (11–20 days): major subsystem, heavy domain authoring, or ML pipeline with training loops

**Iterative build order matters.** Requirements are numbered for reference, not execution order. The design doc and task list define the actual build sequence as thin vertical slices — e.g., "one move, one toque, one view, end-to-end" before scaling to all seven initial moves. The shortest path to proving Phase 1 is a working parse-edit-visual-play-export loop with a real ontology/content spine, not the fully automated ingestion pipeline, stylized renderer, or audible sound layer.

**First shippable MVP estimate: ~25–40 builder-days.** This estimate covers the narrow UI loop plus the content spine: schema/contracts, Rust engines, WASM adapters, ginga-in-terminal proof, one toque, seven human-aided book-grounded moves, first ontology, hosted-or-local parser provider seam, chip editor, back-follow playback, save/load with one notes field, Chrome visual export, WarningsPanel, and a small number of high-value property/golden tests. It assumes the builder performs the Phase 0.5 ginga-in-terminal checkpoint personally before agents implement product slices and that move animation, camera readability, and rhythmic form are validated with deep human review.

**Post-MVP expansion estimate: intentionally not bundled into the MVP.** Audio, multi-view, jogo, SyncBlocks, glossary UI, authoring UI, eval harness, Carybé, the Capoeira_Mestre_Surveyor movement-domain layer, and fully automated book ingestion are separate releases. The earlier full-roadmap estimate of ~75–110 builder-days is retained as a warning label for the complete ambition, not as the first-ship estimate. The prior split of ~50–75 days for graphics breadth plus ~20–35 days for sound remains useful only after the first loop has implementation evidence and real user feedback.

**Estimate risk acknowledgment:** The original 75–110 builder-day scope was not an MVP. The current estimate is only plausible because the first ship cuts UI breadth, audio, multi-camera rendering, two-player choreography, fully automated corpus ingestion, and ML rendering. It does not cut the need for correct capoeira movement semantics. Human review bandwidth remains the constraint: semantic, corpus, and UX checks must be batched, and animated move verification happens in small groups instead of one interrupt per move or angle.

**Document nature:** This document is a combined product and technical contract, not a pure requirements doc. It intentionally hard-codes certain implementation choices (Rust core, Rust/WASM browser engine adapters, React/TS frontend, Hono TS backend, Canvas, post-MVP Web Audio, LLMProvider with hosted and Ollama adapters, flat JSON, CLI toolkit, monorepo) because those decisions are already locked and the specs will be fed directly to AI coding agents that need unambiguous direction. Treat technology choices as policy, not suggestion.

---

## Glossary

- **Sequencia**: A choreographed sequence of capoeira moves, optionally for one or two players, played to a specific toque
- **Move**: A named capoeira technique with keyframe-based motion data, duration in beats, and interaction windows; the atomic unit of choreography
- **Pose**: A 3D skeleton snapshot defining joint positions at a single point in time, using a standard 17-joint skeleton in a hip-centered, body-normalized coordinate system
- **Keyframe**: A Pose at a specific beat offset within a Move, interpolated to produce smooth motion between keyframes
- **Toque**: A rhythmic pattern (first ship: São Bento Grande Regional only) defining meter, tempo range, and beat events. The schema can represent per-instrument events for berimbau, atabaque, pandeiro, and caxixi, but first-ship playback is graphics-only with an optional lightweight drum cue.
- **Ontology**: The school-specific vocabulary of move tokens (~100–150 target, with seven animated moves in first ship), including canonical names, aliases, categories, style tags, school-specific notes, lineage tags, interaction roles, mechanics notes, source provenance, and animation coverage metadata. The first ship uses builder knowledge plus book-grounded human review; later automation enriches via the Capoeira_Mestre_Surveyor and layered ML extraction from reference books. The builder is the semantic authority; book-extracted entries and model critiques are enrichment proposals. Conflict sets between sources are preserved with provenance, not forced into premature normalization.
- **Motion_Engine**: The subsystem that produces deterministic 3D skeleton poses from Move keyframes, handling interpolation, bone-length enforcement, sequence concatenation, and camera projection. Implemented in pure Rust and consumed by the browser via WASM behind a TypeScript adapter. Two-player synchronization is post-MVP.
- **Rhythm_Engine**: The subsystem that owns the toque catalog and beat clock, producing beat-event streams with downbeat, subdivision, accent, and bar-boundary events. Implemented in pure Rust and consumed by the browser via WASM behind a TypeScript adapter.
- **Audio_Layer**: A post-MVP browser-based subsystem that synthesizes or plays instrument audio (berimbau, atabaque, pandeiro, caxixi) from Rhythm_Engine beat events via the Web Audio API. The MVP may use a minimal Drum_Cue adapter for beat illustration, but that adapter is not the Audio_Layer and must be deleted or replaced when the sound release begins.
- **Renderer**: A subsystem that projects 3D skeleton poses into 2D frames on Canvas; the first ship includes Stick_Figure_Renderer only. Stylization is a visual layer over canonical pose/timing truth, not a second semantic engine.
- **Stick_Figure_Renderer**: The default renderer producing color-coded stick figure skeletons with intentional aesthetic color schemes — visually polished, not plain wireframes
- **Carybe_Renderer**: A post-MVP stylized renderer that transforms stick-figure core output into imagery inspired by the Brazilian artist Carybé's capoeira illustrations, after rights, quality, and performance gates pass
- **Carybe_Style_Model**: A post-MVP ML model trained to understand and reproduce Carybé's artistic style, transforming stick-figure skeleton renderings into Carybé-styled output
- **Color_Scheme**: A named set of color assignments for player limbs, torso, and head in the Stick_Figure_Renderer, designed with intentional aesthetic choices for visual appeal
- **Back_Follow_View**: The first-ship single-player camera: a GTA/RPG-style view behind and slightly above the player's back, looking forward along the player's facing/movement direction. This is the primary UX lens for judging form, steps, forward motion, feints/fintas, rasteiras, vingativa-style entries, and rhythmic weight transfer.
- **View**: The first-ship layout is one Back_Follow_View Canvas. The future View_Grid adds synchronized side profile, mirror/front, overhead, and alternate over-the-shoulder camera angles after the back-follow loop is trusted.
- **Parser**: The TypeScript-based subsystem (Hono route + LLMProvider + zod validation) that converts freeform text prompts into structured sequences with confidence scores and alternatives. First ship defaults to a configured structured-output-capable hosted provider when available; Ollama is an optional local provider, not a quality assumption. Parsing is never final authority — every output is editable.
- **Sequence_Editor**: The chip-based UI for reviewing, reordering, and swapping moves in a parsed sequence, with inline live animation previews of individual moves
- **Move_Chip**: A UI element in the Sequence_Editor representing a single move, showing its canonical name, confidence indicator, and providing access to preview animation and alternatives
- **Move_Preview**: An inline animated rendering of a single move displayed within the Sequence_Editor when a Move_Chip is selected, updating live as moves are changed or swapped
- **Move_Library_Glossary**: A post-MVP browsable, searchable UI surface that presents moves in the Ontology as glossary entries with playable animated rendering, metadata, and category navigation
- **Notes_Mode**: The first ship is a single freeform textarea stored on each Library_Entry. Jogo notes, timestamped notes, and standalone session notes are post-MVP.
- **Suggestion_Engine**: The post-MVP subsystem that recommends next moves based on sequencia patterns; first enabled version is heuristic with defined interfaces for future ML upgrade
- **Suggestion_Payload**: A data contract defining the shape of move suggestions: suggested move token, confidence score, context rationale, and rendered preview reference
- **Sequence_Library**: The local file-backed personal storage for saving, tagging, and retrieving sequences, accessed through a Storage_Backend abstraction
- **Library_Entry**: A user-facing wrapper around a Sequence with name, tags, notes, source prompt, edit history, and timestamps
- **Storage_Backend**: An abstraction layer over persistence operations (save, load, list, delete, search) that decouples business logic from the physical storage mechanism — flat JSON files in MVP, designed for migration to cloud backends
- **Exporter**: The subsystem that captures Canvas output via the browser-native MediaRecorder API to produce shareable webm clips or GIFs directly in Chrome. Audio-bearing export and cross-browser codec support are post-MVP.
- **Playback_Engine**: The subsystem coordinating play/pause/scrub with synchronized subscribers (renderers, timeline UI, chip list, and post-MVP audio) driven by the Rhythm_Engine's Beat_Clock
- **Beat_Clock**: The single authoritative timing reference derived from toque tempo, used to synchronize all playback subscribers — animation, visual beat indicators, optional Drum_Cue, export, editor preview, and post-MVP audio all read from this one clock. This is the canonical single timing source for the entire system.
- **Authoring_Tool**: Post-MVP UI for creating move animation data. First ship still has an authoring workflow: builder and agents hand-author Move/Pose JSON for seven moves from book mechanics, reference illustrations, and human correction, then validate with cli-validate. The visual draggable authoring UI comes later.
- **Eval_Harness**: Post-MVP testing infrastructure for measuring Parser accuracy against a gold-standard corpus of annotated prompts. It begins after at least 20 real corrected prompts exist or parser regressions become a recurring problem.
- **Reference_Corpus**: Structured notes, excerpts metadata, page references, image references, and mechanics summaries from authoritative capoeira reference books (text and illustrations), used to bootstrap and enrich the Ontology. First ship can be manually curated; later pipeline automation scales it.
- **Book_Grounded_Authoring**: The first-ship workflow where the builder and agents use reference-corpus mechanics and illustrations to translate each initial move into OntologyEntry and Move keyframes. The LLM may assist with summarization and coordinate proposals, but every pose/keyframe is human-reviewed before becoming builder-validated content.
- **Gold_Regional_Standard**: The first-ship quality bar for movement content. A move meets this standard only after close builder review confirms that its rendered form, body mechanics, entry/exit shape, footwork, guard, rhythm, and Back_Follow_View readability match the intended Capoeira Regional technique closely enough to become canonical MVP content.
- **Capoeira_Mestre_Surveyor**: The later generic movement-domain ML layer trained and evaluated on the reference corpus plus builder-approved movement-review learnings. It acts as a capoeira surveyor/assistant: it proposes ontology updates, critiques rendered move form locally, flags likely body-mechanics issues, and records what the builder approves or rejects. It is a model-assisted feedback layer, not a replacement for a real mestre or the builder's authority.
- **Movement_Domain_Learnings**: Versioned records of what the project learns about capoeira movement over time: body mechanics, range/size adaptations, jump height variability, weight transfer, guard, ground contact, timing, camera readability, common rendering errors, and builder-approved corrections. These records improve future authoring, critique, ontology, and model training without silently rewriting canonical content.
- **Book_Ingestion_Pipeline**: A later component of the Capoeira_Mestre_Surveyor system that accepts capoeira reference book PDFs, extracts text and illustrations across corpus layers (ontology/lineage/coach/renderer/movement-domain), identifies move definitions and relationships, and produces draft Ontology, movement-domain, and critique artifacts for builder review. An enrichment tool, not the semantic authority — the builder always has final say.
- **Interaction_Window**: A time interval within a Move where another player's move can overlap or respond, encoding threat windows and typical defensive responses
- **Sync_Block**: A timing relationship in a jogo sequence where one player's move starts at a specific phase fraction of the other player's move
- **Schema**: A versioned data structure definition for Poses, Moves, Toques, Sequences, and Library Entries, with Rust types as the source of truth generating TypeScript types (via ts-rs) and JSON Schema (via schemars)
- **CLI_Toolkit**: The set of composable Unix-philosophy command-line tools (Rust CLIs for engine operations and validation, TS CLI commands via commander for parser/library workflows) that expose all core capabilities as standalone commands with JSON I/O
- **WASM_Engine_Adapter**: The TypeScript wrapper around Rust-compiled WASM motion/rhythm engines. The adapter owns browser loading, data conversion, and error mapping; the math stays in Rust.
- **SystemStatus_WarningsPanel**: A single unified warning surface that aggregates all active warnings (parser low-confidence, missing animations, audio gaps, conflict sets). Each component pushes warnings to a zustand store; the panel renders them. One mental model, not five scattered patterns.
- **Filesystem_Gate**: The human verification mechanism. Agent writes `spec/gates/pending/{task_id}.md` with checkpoint info; builder checks that folder; builder creates `spec/gates/approved/{task_id}.md` to unblock or `spec/gates/rejected/{task_id}.md` to stop. Zero integration surface, same effect as any notification system.
- **Parallel_CR_Topology**: The ops model for delivering the MVP through multiple isolated CRs without merge chaos: explicit workstreams, file ownership, dependency-first merge order, and review routing by risk.
- **Workstream**: A bounded implementation lane with clear ownership, such as contracts, Rust engines, frontend/WASM adapters, API/parser/storage, content, ops/review, or review/QA.
- **Merge_Conveyor**: The task-ledger queue model for moving CRs through `ready`, `active`, `review`, and `blocked` states, always merging dependency CRs before consumer CRs.

---

## Not Doing (Explicit Rejections)

The following are explicitly out of scope for this product. They are not deferred — they are rejected.

1. **User accounts** — no login, no registration, no profiles
2. **Cloud sync** — local-first only; cloud storage is a future Storage_Backend swap, not an MVP feature
3. **Mobile UI** — desktop browser only; responsive mobile layout is not a goal
4. **Recording video from the app** — the app renders animation, it does not capture webcam
5. **Importing sequences from video** — no CV pipeline that watches a video and produces a sequence
6. **Collaborative editing** — single user, single machine
7. **Real-time motion tracking** — no webcam pose estimation during practice
8. **Competition scoring** — this is a learning tool, not a judging system
9. **General fitness features** — no calorie tracking, no workout plans, no heart rate integration

## Not In First Ship

The following are deferred deliberately. They remain designed-in where useful, but they are not hidden blockers for the first shippable MVP.

1. **Full audio system** — no Web Audio bateria, per-instrument controls, or audio-bearing export in first ship
2. **Multi-angle or jogo mode** — no mirror/OTS/overhead views, P2 rendering, SyncBlocks, or Jogo UI in first ship
3. **Fully automated book ingestion, Carybé, authoring UI, full glossary, suggestions, and eval harness** — these are post-MVP systems
4. **Large content expansion beyond the first seven moves** — no 10–15+ animated move set, four-toque catalog, or 100–150 move ontology before the first loop works

---

## Functional Requirements

### Requirement 1: Reference Corpus, Book-Grounded Authoring, and Capoeira Mestre/Surveyor Layer

**MVP tier: CORE FOR MANUAL CORPUS + HUMAN-AIDED MOVE AUTHORING; POST-MVP FOR CAPOEIRA_MESTRE_SURVEYOR AUTOMATION.** The first ship includes a curated reference-corpus folder and book-grounded authoring notes for the initial seven animated moves. The builder may use LLM assistance to summarize source mechanics and propose rough keyframe ideas, but the builder remains the semantic and movement authority. The fully automated PDF-to-ontology pipeline and local ML movement critique layer are post-MVP and must not block first ship.

**Effort: M first ship for curated corpus and seven-move authoring aid; L/XL later for automation and movement-domain critique.** The corpus is not one undifferentiated pool — it has distinct ontology, lineage, coach, renderer, and movement-domain critique layers that feed different subsystems. **This is an enrichment and feedback workflow, not the primary ontology source. The builder's school-specific knowledge is the semantic and movement authority; book-extracted entries and model feedback are draft proposals for builder review.** **Capoeira 100 (Gerard Taylor) is the primary ontology and visual mechanics spine — it must be analyzed at high depth for the first seven moves and eventually at full-book depth because it is structured, photographically explicit, and move-level granular.** The core Mestre/Surveyor seed corpus also includes *The Little Capoeira Book* as a bridge/normalizer and *Capoeira Conditioning* as a body-mechanics, strength, range, and movement-quality reference. Illustration analysis matters for first ship: photographs and diagrams show body positions, transitions, and spatial relationships that text alone cannot capture. First-ship Slice 1: manually curate source notes and illustration references for ginga, armada, queixada, bênção (`bencao_kick`), martelo, meia-lua de compasso, and meia-lua de frente. First-ship Slice 2: convert those notes into OntologyEntry mechanics/provenance fields and Move keyframes with builder review. Later automation Slice 3+: deep text + illustration extraction from the core source set; cross-reference with lineage/coaching texts; relationship extraction; lineage metadata; conflict set preservation; movement-domain critique training; and local feedback loops that compare rendered motion against learned capoeira form constraints. Ingestion order: Capoeira 100 first and deepest (ontology/visual spine), then Little Capoeira Book (bridge/normalizer), then Capoeira Conditioning (movement-domain/body mechanics), then lineage/history (Assunção, Lewis), then coach/pedagogy (Downey, Nestor Capoeira), then renderer/style (Carybé, Forsythe, Burrows).

**User Story:** As a content author, I want the initial move ontology and animations to be grounded in capoeira reference books and human movement review, so that each rendered move reflects how the technique is executed rather than being invented from a name alone. Later, I want the Capoeira_Mestre_Surveyor to study the source corpus, inspect rendered motion, and offer local feedback on whether a move's form, timing, weight transfer, guard, range, and camera readability look right — while the builder keeps final authority and the project captures each approved learning for continuous improvement.

**Legal/sourcing risk:** Ingesting copyrighted books and extracting structured data from them carries intellectual property risk that varies by jurisdiction and use. This pipeline should be treated as an internal authoring aid, not a content-redistribution mechanism. Extracted entries should reference source provenance but not reproduce substantial verbatim text. The builder should consult legal guidance before any public distribution of book-derived ontology content.

#### Acceptance Criteria

1. THE first-ship Reference_Corpus SHALL include curated source notes and source-location metadata for ginga, armada, queixada, bênção (`bencao_kick`), martelo, meia-lua de compasso, and meia-lua de frente.
2. THE first-ship Book_Grounded_Authoring workflow SHALL convert those source notes into OntologyEntry mechanics fields, aliases, entry/exit pose references, and Move keyframe plans, with builder review before the content is marked `BuilderValidated`.
3. THE first-ship workflow SHALL preserve user/class-note spellings as aliases where useful: `jinga`, `quesada`, `queixada`, `bencao`, `bênção`, `mi-lua compasso`, `meia lua de compasso`, `mia lua frent`, and `meia lua de frente`.
4. THE first-ship workflow SHALL store provenance metadata for every book-grounded content claim: source title, author, edition/year if known, page or section when available, corpus layer, rights posture, and builder review status. It SHALL NOT reproduce substantial verbatim copyrighted text.
5. THE first-ship workflow SHALL allow LLM assistance for summarizing mechanics and proposing coordinate/keyframe drafts, but the LLM output SHALL NOT become canonical content until the builder validates the movement.
6. THE first-ship workflow SHALL include a close human iteration loop for every animated move: draft keyframes → render in Back_Follow_View → builder reviews form/technique/rhythm → revise poses and timing → repeat until the move meets Gold_Regional_Standard.
7. THE post-MVP Capoeira_Mestre_Surveyor SHALL treat the ML layer generically as a movement-domain intelligence layer, not as a narrow PDF ingestion script.
8. THE core Mestre/Surveyor seed corpus SHALL include *Capoeira 100*, *The Little Capoeira Book*, and *Capoeira Conditioning* before broader source expansion. These sources SHALL be tagged by role: ontology/visual mechanics, bridge/normalizer, and physical movement conditioning/body-mechanics respectively.
9. THE Capoeira_Mestre_Surveyor SHALL eventually run locally or offline-capably against rendered Move clips or sampled Pose sequences and produce structured critique: likely form issue, evidence, affected joints/beats, confidence, source links, and suggested revision. The critique is advisory until builder-approved.
10. THE Movement_Domain_Learnings store SHALL capture builder-approved and builder-rejected critique outcomes so the model/domain layer improves over time without silently rewriting canonical Move files.
11. THE movement-domain model SHALL explicitly represent flexibility and exactness together: capoeira form varies by body size, limb length, range, jump height, flexibility, injury history, and school style, but core mechanics such as timing, weight transfer, ground contact, guard, directionality, entry/exit continuity, and rhythm must remain constrained and reviewable.
12. THE fully automated Book_Ingestion_Pipeline SHALL accept capoeira reference book PDFs as input, handling both text content and embedded illustrations.
13. THE Book_Ingestion_Pipeline SHALL classify each ingested source into one or more corpus layers: **ontology** (move names, aliases, mechanics), **lineage** (style, region, history, school distinctions), **coach** (pedagogy, explanation, tone, malícia, ritual context), **renderer** (visual style, motion traces, compositional language), or **movement_domain** (body mechanics, strength/range constraints, form critique, movement-quality cues). Content from different layers feeds different subsystems and SHALL NOT be merged into one undifferentiated pool.
14. THE Book_Ingestion_Pipeline SHALL extract move names, descriptions, categorizations, technique notes, and relationships (e.g., "this move is a counter to X") from text content, mapping them to draft Ontology entries.
15. THE Book_Ingestion_Pipeline SHALL perform **deep illustration analysis** on photographically explicit sources (especially Capoeira 100): extracting body positions, joint angles, spatial relationships, transition sequences, and movement trajectories from photographs and illustrations. These visual extractions SHALL be linked to corresponding Ontology entries and used to inform Pose and Keyframe authoring. Illustration analysis is not optional — for Capoeira 100, the photographs are as important as the text for ontology construction.
16. THE Book_Ingestion_Pipeline SHALL produce draft Ontology entries conforming to the versioned Ontology Schema, with each entry flagged as "auto-extracted, pending review" until the builder validates it.
17. THE Book_Ingestion_Pipeline SHALL store rich provenance metadata for each extracted entry: source book title, author, year, edition, language, translator, page start/end, chapter/section heading, extraction timestamp, corpus layer, and ingestion confidence score.
18. THE Book_Ingestion_Pipeline SHALL store extended metadata per entry where available: lineage (Angola / Regional / Contemporânea / mixed / unknown), region (Bahia / Salvador / Rio / Recôncavo / transatlantic / global), interaction_role (attack / defense / bait / counter / reset / entrance / exit / style note), musical_context (toque references, tempo feel, call-response notes), pedagogical_mode (imitation / scaffold / drill / correction / parable / anecdote / glossary / notation), school_sensitivity (canonical / variant / disputed / school-specific), and movement-domain constraints where relevant.
19. WHEN a conflict is detected between extracted content and existing Ontology data (e.g., conflicting categorization, move definition, or movement-quality critique across sources or schools), THE Book_Ingestion_Pipeline SHALL preserve the conflict as a **conflict set** with both values, source provenance, and lineage tags, rather than forcing immediate normalization. The app is designed to surface confidence and alternatives, so the corpus retains productive disagreement.
20. THE Book_Ingestion_Pipeline SHALL merge extracted content with the existing Ontology iteratively: each ingestion run adds new entries and enriches existing ones without overwriting builder-validated data.
21. THE Book_Ingestion_Pipeline SHALL maintain **multilingual fidelity**: for all load-bearing Portuguese terms (ginga, mandinga, malícia, jogo de dentro, toque, axé, etc.), the pipeline SHALL store the Portuguese original and English gloss in parallel fields, never flattening Portuguese into English substitutes.
22. THE Book_Ingestion_Pipeline SHALL store **rights metadata** per excerpt: internal_only flag, allow_verbatim flag, and max_quote_words limit. Default posture is internal-only with no verbatim reproduction. Extracted entries should reference source provenance but not reproduce substantial verbatim text.
23. THE Book_Ingestion_Pipeline SHALL validate all output against the Ontology, Movement_Domain_Learnings, and critique schemas as appropriate and reject malformed entries with descriptive errors.
24. THE Book_Ingestion_Pipeline SHALL be runnable as a CLI command so that new books can be ingested incrementally as they become available.
25. THE Book_Ingestion_Pipeline SHALL support chunking strategies appropriate to each corpus layer: one move/drill/glossary item for ontology-layer sources; one argument or scene (~300–700 words) for lineage and coach layers; caption + image description + surrounding explanation kept together for image-rich sources; and pose/conditioning/mechanics chunks for movement-domain sources.

### Requirement 2: Ontology — School-Specific Move Vocabulary with Lineage Awareness

**Effort: M first ship; M later expansion** — First ship needs schema + loader + validator + alias/fuzzy matching for the seven animated moves and their realistic aliases, plus mechanics/provenance fields that explain how each move maps to rendering. Conflict sets, broader lineage metadata, and full vocabulary scaling are later expansion. Content is seeded from the builder's school-specific knowledge and first-ship Reference_Corpus notes. **The builder is the semantic authority — book-extracted entries never override builder-validated data.**

**User Story:** As a capoeira practitioner, I want the system to understand my school's move vocabulary including aliases, common misspellings, Portuguese/English mixing, and lineage-specific differences, so that I can describe sequences using the terms I learned in class without the system flattening away school-specific meaning.

#### Acceptance Criteria

1. THE first-ship Ontology SHALL contain canonical names, canonical IDs, aliases, mechanics summaries, provenance metadata, entry/exit pose references, and animation coverage metadata for the initial seven animated moves: `ginga`, `armada`, `queixada`, `bencao_kick` (displayed as bênção), `martelo`, `meia_lua_de_compasso`, and `meia_lua_de_frente`. The Ontology schema SHALL be sufficient to grow into a school-specific vocabulary of 100–150 moves, seeded from the builder's school-specific knowledge and later enriched by the Book_Ingestion_Pipeline. The builder is the semantic authority; book-extracted entries are enrichment proposals, not overrides.
2. WHEN a move token is looked up by alias, THE Ontology SHALL resolve the alias to its canonical move token
3. WHEN a move token is looked up by a name not present in the Ontology, THE Ontology SHALL return a not-found result with zero or more fuzzy-match suggestions ranked by edit distance
4. THE Ontology SHALL store each move token with at minimum: canonical ID, canonical name, display names (per-language with Portuguese original and English gloss in parallel — never flattened), list of aliases (all observed spellings and phonetic variants), category (ataque, esquiva, floreio, ginga, queda, transição), style tags, default duration in beats, entry pose, exit pose, a flag indicating whether the move is solo or interactive, interaction_role (attack / defense / bait / counter / reset / entrance / exit / style note), lineage tags (Angola / Regional / Contemporânea), region tags, school-specific notes where meaning diverges from other lineages, and a review status (auto-extracted / builder-validated)
5. THE Ontology schema SHALL support **conflict sets** for post-MVP content expansion: when multiple sources disagree on a move's categorization, definition, or lineage attribution, the Ontology SHALL store all variants with source provenance and lineage tags rather than forcing premature normalization. The builder resolves conflicts explicitly; unresolved conflicts are surfaced to the user as alternatives.
6. THE Ontology SHALL be loadable from flat JSON files on disk conforming to a versioned Schema
7. WHEN the Ontology is loaded from a JSON file, THE Ontology SHALL validate the file against the current schema version and reject files with schema violations, reporting all errors
8. THE Ontology SHALL expose a stable interface such that alternative vocabulary sets (different schools) can be swapped by replacing content files without changes to downstream consumers
9. THE Ontology SHALL distinguish between moves that have animation data in the Move library and moves that are known but unanimated, so that unanimated moves can render as flagged placeholders rather than silent failures. Ontology coverage is intentionally broader than animation coverage.
10. THE Ontology SHALL preserve multilingual fidelity for all load-bearing Portuguese terms: ginga, mandinga, malícia, jogo de dentro, toque, axé, esquiva, etc. are stored as Portuguese originals with English glosses, never replaced by English equivalents
11. THE Ontology SHALL preserve messy class-note aliases for the first-ship moves, including common accentless, phonetic, and abbreviated forms, so that parser correction work improves the vocabulary instead of forcing users to type canonical Portuguese.

### Requirement 3: Motion Engine — Deterministic Pose Generation

**Effort: M/L (6–9 days first ship)** — The hardest pure-engineering piece, deliberately narrowed in modes but not fake in content or camera. Slice 1: single-move interpolation for ginga only. Slice 2: bone-length enforcement + multi-keyframe blending. Slice 3: sequence concatenation with exit-to-entry blending for solo sequences. Slice 4: back-follow projection only, tuned through human iteration until body form and footwork read clearly. Slice 5: validate the same engine against the remaining first-ship moves: armada, queixada, `bencao_kick`, martelo, meia-lua de compasso, and meia-lua de frente. Two-player sync blocks, interaction windows, and additional camera projections are post-MVP. The implementation is pure Rust and runs in the browser through WASM; TypeScript only adapts the API and data shapes.

**User Story:** As a practitioner, I want moves to be rendered with smooth, accurate motion anchored to the beat, so that I can visually confirm the correct technique and timing.

#### Acceptance Criteria

1. THE Motion_Engine SHALL produce a Pose (17-joint 3D skeleton snapshot) for any given move token and beat offset within that move's duration
2. WHEN a beat offset falls between two Keyframes, THE Motion_Engine SHALL interpolate joint positions to produce a smooth intermediate Pose
3. THE Motion_Engine SHALL enforce bone-length constraints during interpolation so that limb proportions remain anatomically consistent across all frames
4. THE Motion_Engine SHALL be deterministic: given the same move token, beat offset, and move library, THE Motion_Engine SHALL always produce the identical Pose
5. WHEN a sequence of moves is provided, THE Motion_Engine SHALL concatenate move Keyframes respecting each move's duration in beats and produce continuous Pose output across move boundaries, using exit-pose-to-entry-pose blending
6. THE first-ship Motion_Engine SHALL support solo sequences only. Two-player pose independence, Jogo mode, Sync_Blocks, and Interaction_Windows are post-MVP requirements.
7. THE first-ship Motion_Engine SHALL project 3D poses into 2D Back_Follow_View coordinates: a one-player camera behind and slightly above the player's back, aligned to the player's facing/movement direction. Side profile, mirror/front, alternate over-the-shoulder, and overhead projections are post-MVP requirements.
8. THE Motion_Engine implementation SHALL be pure Rust with no external runtime dependencies and SHALL be compiled to WASM for browser use behind a TypeScript adapter. The browser SHALL NOT maintain a separate hand-written TypeScript math port for MVP.
9. THE Motion_Engine SHALL include golden-vector tests generated from Rust CLI output; the WASM adapter output SHALL match Rust CLI output within the documented floating-point tolerance.
10. THE Pose schema SHALL enforce exactly 17 joints at construction and validation time. A raw variable-length joint vector SHALL NOT be accepted as a valid Pose without validation through a constructor or schema validator.
11. FOR ALL valid move tokens and beat offsets, producing a Pose then serializing and deserializing that Pose SHALL yield an identical Pose (round-trip property)

### Requirement 4: Rhythm Engine — Toque Catalog and Beat Clock

**Effort: S/M (2–3 days first ship)** — Pure Rust implementation, well-scoped math, compiled to WASM for browser use. Slice 1: beat-event generation for São Bento Grande Regional at one tempo. Slice 2: phase-fraction translation + tempo scaling. Additional toques and instrument-complete patterns are post-MVP content work.

**User Story:** As a practitioner, I want my sequences played to authentic capoeira rhythms with the correct toque, so that I can practice timing and feel the music as it would be in a roda.

#### Acceptance Criteria

1. THE first-ship Rhythm_Engine SHALL provide São Bento Grande Regional as the only required toque. Angola, São Bento Pequeno, and Iúna are post-MVP content expansions.
2. THE Rhythm_Engine SHALL store each toque as structured data containing: canonical ID, display name, associated lineage, tempo range (min/default/max BPM), meter and accent pattern, deterministic beat-event patterns, and cultural context notes. The schema SHALL support per-instrument loopable patterns for berimbau, atabaque, pandeiro, and caxixi even when first-ship playback is visual-only.
3. WHEN a toque and tempo (BPM) are selected, THE Rhythm_Engine SHALL produce a Beat_Clock that maps wall-clock time to beat positions and emits beat events (downbeat, subdivision, accent, bar boundary) with precise timestamps
4. THE Rhythm_Engine SHALL translate phase fractions within a move (0.0 to 1.0) into absolute wall-clock times by anchoring them to the Beat_Clock
5. THE Rhythm_Engine SHALL be deterministic: given the same toque, tempo, and beat range, THE Rhythm_Engine SHALL always produce the identical set of beat events at the identical timestamps
6. THE Rhythm_Engine implementation SHALL be in pure Rust with no audio I/O dependencies, performing only data and time math, and SHALL be compiled to WASM for browser use behind a TypeScript adapter.
7. WHEN a toque pattern is loaded from a JSON file, THE Rhythm_Engine SHALL validate the pattern against the versioned toque Schema and reject invalid patterns with descriptive errors
8. THE Rhythm_Engine SHALL validate BeatEvent note and stroke_type values against an allowed set for each instrument. If note remains a string for schema flexibility, runtime validation SHALL still reject typos and unknown strokes with descriptive errors.
9. THE Rhythm_Engine SHALL support a single tempo per sequence in MVP, while the toque Schema SHALL accommodate a list of tempo-change points for future chamada and toque-transition support without requiring schema rewrites
10. THE toque Schema SHALL also accommodate future toque transitions mid-sequence and corridos/ladainhas vocal layers as placeholder fields, even though these are not implemented in MVP
11. FOR ALL valid toque patterns, serializing then deserializing a toque SHALL produce an identical toque (round-trip property)

### Requirement 5: Audio Layer — Drum-First Synthesized Instrument Playback

**MVP tier: POST-MVP SOUND RELEASE.** The first shippable MVP is graphics-only. It may include a tiny optional Drum_Cue subscriber tied to Beat_Clock, implemented in roughly 30 lines, muted by default or clearly labeled as a timing cue, and marked for deletion/replacement when the sound release begins. Authentic instrument playback, per-instrument controls, and audio export do not block first ship.

**Domain principle:** Drum sounds are the deepest domain concern. The post-MVP sound release is not just a media feature; it is the audible domain layer that makes toque timing, drill feel, and practice context legible. The system may start with simple synthesis, but drum/atabaque scheduling, berimbau leading patterns, pandeiro texture, caxixi noise, and trust are load-bearing.

**Effort: L (7–9 days post-MVP)** — The atabaque is the rhythmic spine for drill mode; the berimbau leads jogo mode. Both must feel trustworthy. Slice 1: atabaque synthesis or samples (open/slap/bass/muted strokes) + scheduling against Beat_Clock. Slice 2: berimbau synthesis or samples (dobrão/solta/presa + caxixi). Slice 3: pandeiro synthesis or samples (open/slap/thumb roll). Slice 4: two playback contexts (drill mode = atabaque prominent, sequence/jogo mode = berimbau leads). Slice 5: per-instrument mute/volume + offline render for export. Slice 6: audio backend seam for swapping synthesis → recorded samples or alternate sound packs via config. Sample-based playback is strongly preferred for eventual authenticity, especially for hand-struck drum timbre, but synthesis is acceptable as a serviceable first sound-release implementation while real samples are sourced.

**User Story:** As a practitioner, I want to hear capoeira percussion — atabaque, berimbau, pandeiro, and caxixi texture — synchronized to my sequence's toque and tempo, so that I can practice timing and feel the music as it would be in a roda, even if the first implementation uses serviceable synthesis before real samples are sourced.

#### Acceptance Criteria

1. THE Audio_Layer SHALL expose a Sound_Palette interface and SHALL synthesize or play samples for the full post-MVP bateria: atabaque (open tone, slap, bass, muted strokes), berimbau (dobrão, solta, presa + caxixi), and pandeiro (open, slap, thumb roll). If a sound is approximate, the UI/status layer SHALL present it honestly rather than pretending to be final authentic timbre.
2. THE Audio_Layer SHALL schedule beat events from the Rhythm_Engine against the Beat_Clock using Web Audio API pre-scheduling with a 100ms lookahead window
3. THE Audio_Layer SHALL maintain audio-visual synchronization within 10ms tolerance during interactive playback
4. THE Audio_Layer SHALL support two playback contexts: **drill mode** (atabaque is the primary rhythmic driver, louder and more prominent) for individual move practice and Move_Preview animations, and **sequence/jogo mode** (berimbau leads the full bateria as it does in a roda)
5. THE Audio_Layer SHALL provide per-instrument mute and volume controls, allowing the user to isolate or silence any instrument independently
6. THE Audio_Layer SHALL render audio offline via OfflineAudioContext for export, producing an AudioBuffer that can be encoded for muxing with video
7. THE Audio_Layer SHALL implement an audio backend seam: a stable interface that synthesis, sample-based playback, and future alternate sound palettes implement, so that recorded samples or experimental palettes can replace synthesis via configuration without changing scheduling logic or rhythm semantics
8. WHEN sample banks are loaded for an instrument, THE Audio_Layer SHALL use AudioBufferSourceNode instead of oscillators, with identical scheduling logic
9. THE Audio_Layer SHALL emit a warning when a toque pattern is incomplete for an instrument (e.g., a toque references berimbau events but no berimbau pattern is defined)
10. THE Audio_Layer SHALL use synthesis as the first sound-release default sound source unless acceptable samples are available, with the following approach: atabaque via low-frequency sine + noise burst + bandpass/lowpass filters with stroke-specific decay profiles; berimbau via sine oscillators at instrument-appropriate frequencies with bandpass filter and exponential decay; caxixi via white noise burst with highpass filter; pandeiro via noise bursts with bandpass/highpass filters. Approximation quality must be surfaced honestly.
11. EACH instrument SHALL have its own GainNode for independent volume control, and the Audio_Layer SHALL support a master gain for overall volume
12. THE Audio_Layer SHALL pause all audio immediately on pause command and resume from a specific beat position on resume, re-scheduling upcoming events from the new position
13. THE Audio_Layer SHALL expose an init() method that creates the AudioContext (handling browser autoplay policy by requiring user gesture before first play)
14. THE Audio_Layer SHALL clean up all audio nodes and release the AudioContext on dispose()
15. FOR ALL valid toque patterns and tempo values, rendering audio offline then comparing event timestamps against Beat_Clock-derived timestamps SHALL show alignment within 1ms tolerance (deterministic offline render property)

### Requirement 6: Parser — Natural Language to Structured Sequence

**Effort: M (3–5 days)** — TypeScript backend (Hono) using a provider-agnostic LLMProvider interface, with zod for structured output validation. First ship should default to a structured-output-capable hosted provider when configured, because local Ollama structured JSON quality and latency are not assumed good enough for the 3s target. Ollama remains an optional local provider and offline fallback. **This is NOT the old Python/FastAPI/Pydantic/Instructor architecture.** Slice 1: Hono route + LLMProvider + zod schema for Sequence output. Slice 2: pre-processing (normalize, split, fuzzy alias match against the seven-move first-ship ontology). Slice 3: confidence scores + alternatives + unresolved spans. Slice 4: provider selection via env config.

**User Story:** As a practitioner, I want to type my messy class notes — mixed Portuguese and English, abbreviations, slang — and get back a structured sequence with confidence scores and alternatives for ambiguous moves, so that I can quickly see what the system understood and correct any misreads.

#### Acceptance Criteria

1. THE Parser SHALL accept a freeform text prompt and return a structured Sequence conforming to the versioned Schema, with confidence scores and alternatives for each parsed move
2. THE Parser SHALL be implemented as a TypeScript Hono route using zod schemas for structured output validation. There is no Python, FastAPI, Pydantic, or Instructor in the parser path.
3. THE Parser SHALL present a provider-agnostic interface via an abstract LLM provider contract. The first-ship default SHALL be whichever configured provider is explicitly marked as primary in environment configuration. Hosted providers and Ollama SHALL be swappable without code changes to the parser route or post-processing logic.
4. THE Parser SHALL pre-process input by normalizing whitespace, splitting on common delimiters (commas, slashes, dashes, "then", "→"), and fuzzy-matching each token against the Ontology using Levenshtein distance and phonetic matching
5. THE Parser SHALL handle mixed Portuguese and English input, recognizing move names in either language and resolving aliases across languages
6. THE Parser SHALL support modifier syntax: "3x" for repetition, "switch" / "opposite" / "anti" for side changes, "same leg" for continuation, and freeform annotations preserved in the output
7. THE Parser SHALL return confidence scores (0.0–1.0) for each parsed move, alternatives ranked by confidence for ambiguous tokens, preserved freeform annotations, and a list of unresolved spans (tokens that could not be matched to any ontology entry)
8. WHEN the prompt is empty or whitespace-only, THE Parser SHALL return HTTP 400 with a descriptive error message
9. WHEN the LLM provider is unavailable or does not respond within 5 seconds, THE Parser SHALL return HTTP 503 with a descriptive error message indicating provider unavailability, and the UI SHALL preserve the prompt so the user can retry or edit manually
10. THE Parser SHALL include parse metadata in the response: model name, latency in milliseconds, and token counts where available from the provider
11. THE Parser SHALL document its acceptable first-ship failure budget: structured-output validation failures after retries and provider-unavailable responses are expected operational failures, not silent fallbacks; both SHALL be visible in parse metadata, logs, and SystemStatus warnings
12. FOR ALL valid prompts, parsing a prompt into a Sequence then serializing the Sequence's move list back to canonical names SHALL produce a list where every entry is a valid Ontology move token or is flagged as unresolved (round-trip property)

### Requirement 7: Sequence Editor — Chip-Based Iteration with Live Move Preview

**Effort: L (6–8 days)** — The primary iteration surface. Slice 1: chip strip rendering from parsed Sequence (move name + confidence badge). Slice 2: click-to-select + Move_Preview animation panel (single move, stick-figure, looping). Slice 3: alternatives dropdown on chip click (swap move, see confidence, rationale). Slice 4: drag-and-drop reorder. Slice 5: insert/delete chips. Slice 6: edit history tracking (every swap, reorder, delete, insert recorded with timestamps). The Move_Preview reuses the same Renderer interface and Motion_Engine as the View_Grid — it is not a separate animation system.

**User Story:** As a practitioner, I want to review my parsed sequence as a strip of move chips, click any chip to see a live animated preview of that move, swap ambiguous moves from a dropdown of alternatives, drag to reorder, and insert or delete moves — so that I can iterate quickly until the sequence matches what I was taught.

#### Acceptance Criteria

1. THE Sequence_Editor SHALL render a parsed Sequence as a horizontal strip of Move_Chips, each showing the move's canonical name and a confidence indicator (color-coded: green ≥0.8, yellow 0.7–0.8, orange <0.7)
2. WHEN a Move_Chip is clicked/selected, THE Sequence_Editor SHALL display a Move_Preview: a looping animated rendering of that single move using the same Renderer interface and Motion_Engine as the View_Grid
3. THE Move_Preview SHALL update live when the selected chip changes or when a move is swapped, showing the new move's animation within 200ms of the change
4. WHEN a Move_Chip is clicked, THE Sequence_Editor SHALL show an alternatives dropdown listing alternative moves with their confidence scores and rationale, allowing the user to swap the current move for any alternative
5. THE Sequence_Editor SHALL support drag-and-drop reordering of Move_Chips within the strip
6. THE Sequence_Editor SHALL support inserting a new move at any position in the strip (from ontology search) and deleting any existing chip
7. THE Sequence_Editor SHALL maintain a complete edit history: every swap, reorder, delete, and insert is recorded with timestamp, position, old move ID, and new move ID
8. THE Sequence_Editor SHALL preserve the original prompt text alongside the edited sequence, so the user can always see what they originally typed
9. THE Sequence_Editor SHALL display a warning badge on any chip whose move lacks animation data in the Move library (unanimated placeholder)
10. THE Sequence_Editor SHALL be keyboard-navigable: arrow keys to move between chips, Enter to select/preview, Delete to remove, and Escape to deselect

### Requirement 8: Move Suggestion Engine — Heuristic Next-Move Recommendations (ML-Upgradeable)

**MVP tier: POST-MVP / OPTIONAL AFTER FIRST LOOP.** Suggestions are not required for the first shippable MVP. The first product loop must work without suggestions.

**Effort: M (3–5 days)** — Heuristic-first, ML-upgradeable. Slice 1: Suggestion_Engine interface definition + Suggestion_Payload contract. Slice 2: heuristic implementation (entry/exit pose compatibility + category transition rules + library frequency weighting). Slice 3: after-last-chip Suggestion_Slots in the editor UI. Slice 4 (stretch): between-chip Suggestion_Slots.

**User Story:** As a practitioner, I want the system to suggest plausible next moves after my last chip based on what naturally follows in capoeira, so that I can discover transitions I might not have remembered and build longer sequences more fluidly.

#### Acceptance Criteria

1. THE Suggestion_Engine SHALL expose a stable interface that accepts the current sequence context (preceding moves, toque, mode) and returns a ranked list of Suggestion_Payloads
2. THE Suggestion_Payload SHALL contain: suggested move token, confidence score (0.0–1.0), context rationale (human-readable string explaining why this move is suggested), and a flag indicating whether the move has animation data
3. THE Suggestion_Engine MVP implementation SHALL use a heuristic algorithm: entry/exit pose compatibility (the suggested move's entry pose must be compatible with the preceding move's exit pose), category transition rules (e.g., attack → esquiva is common, floreio → floreio is rare), and library frequency weighting (moves that appear more often in the user's saved sequences are weighted higher)
4. THE Suggestion_Engine interface SHALL be designed for future ML upgrade: the heuristic implementation and a future ML implementation SHALL be swappable behind the same interface without changes to the editor UI or Suggestion_Payload contract
5. WHEN enabled after first ship, THE Sequence_Editor SHALL display Suggestion_Slots after the last chip in the strip, showing the top 3 suggestions with their confidence and rationale
6. WHEN a suggestion is accepted, THE Sequence_Editor SHALL append the suggested move as a new chip and record the action in edit history
7. THE Suggestion_Engine SHALL return an empty list rather than low-quality suggestions when no move in the ontology has compatible entry pose with the current sequence's last exit pose
8. THE Suggestion_Engine SHALL gate library-frequency-based suggestions until at least 10 saved sequences exist. Before that threshold, it SHALL either use curated deterministic transition rules or return no suggestions with a visible cold-start state; it SHALL NOT silently degrade to low-quality ontology-only suggestions

### Requirement 9: Playback Engine — Synchronized Multi-Subscriber Coordination

**Effort: S/M (2–3 days first ship)** — The coordination layer. Slice 1: Beat_Clock integration + requestAnimationFrame loop + play/pause. Slice 2: subscriber registration + beat-position broadcast for Back_Follow_View renderer and chip highlight. Slice 3: optional tiny Drum_Cue subscriber for illustrative beat pulse. Slice 4: scrub-to-beat with subscriber re-sync. The Playback_Engine does not own rendering or audio — it owns timing and coordination.

**User Story:** As a practitioner, I want to press play and see active views animate in sync, scrub to any beat position and have everything update together, and in the post-MVP sound release hear the same timing through the audio layer, so that I can study specific moments in my sequence clearly.

#### Acceptance Criteria

1. THE Playback_Engine SHALL use the Beat_Clock as the single authoritative timing source, translating wall-clock time to beat positions for all subscribers
2. THE Playback_Engine SHALL support subscriber registration: Back_Follow_View renderer, timeline UI, chip list highlight, optional Drum_Cue, and future audio layer all register as PlaybackSubscribers and receive beat-position updates on each frame
3. THE Playback_Engine SHALL drive a requestAnimationFrame loop during playback, targeting 30fps, notifying all subscribers with the current beat position and wall-clock time on each frame
4. THE Playback_Engine SHALL support play, pause, and scrub-to-beat controls. On scrub, all subscribers SHALL be notified of the new beat position and update accordingly.
5. IN first ship, THE Playback_Engine SHALL maintain visual subscriber synchronization within one animation frame at 30fps and keep any optional Drum_Cue perceptually aligned to the Beat_Clock; IN the post-MVP sound release, it SHALL maintain audio-visual synchronization within 10ms tolerance across all subscribers during playback
6. WHEN playback reaches the end of the sequence, THE Playback_Engine SHALL stop and notify all subscribers of the stop event
7. THE Playback_Engine SHALL expose current state: isPlaying, currentBeat, and totalBeats
8. THE Playback_Engine SHALL handle subscriber errors gracefully: if one subscriber throws during an update, other subscribers SHALL still receive their updates
9. THE Playback_Engine SHALL support loading a new sequence without requiring subscriber re-registration — existing subscribers receive updates for the new sequence automatically

### Requirement 10: View — First-Ship Back-Follow Camera and Future Multi-Angle Layout

**MVP tier: FIRST-SHIP BACK-FOLLOW VIEW ONLY; MULTI-ANGLE POST-MVP.** Slice 1 is a single Back_Follow_View Canvas for solo mode: GTA/RPG-style camera behind the player's back, slightly elevated, looking forward with the player. This view is core UX, not a replaceable demo angle. Mirror/front, side profile, overhead, alternate over-the-shoulder, and Jogo layouts are post-MVP additions after the back-follow loop is trusted. Each future view remains an independent Canvas with its own Renderer instance, all driven by the same Beat_Clock.

**User Story:** As a practitioner, I want the first view to feel like I am behind my own body in the movement — close enough to judge stance, facing, forward motion, feints/fintas, steps, rasteiras, vingativa-style entries, and rhythmic weight transfer — so that the rendered form is useful for learning rather than just technically animated. Later, I want multiple camera angles simultaneously, including overhead and side profile, so that I can study spacing and timing from perspectives that video cannot provide.

#### Acceptance Criteria

1. THE first-ship View SHALL support Solo Back_Follow_View only: one player, camera behind the player's back, slightly elevated, looking forward along the player's facing/movement direction.
2. THE future View_Grid SHALL support Solo mode with back-follow, mirror/front, side profile, and overhead views, and Jogo mode with side profile, overhead, Player 1 back-follow/over-the-shoulder, and Player 2 back-follow/over-the-shoulder views.
3. ALL active views SHALL be synchronized to the same Beat_Clock via the Playback_Engine, rendering the same beat position simultaneously
4. EACH active view SHALL be an independent Canvas element with its own Renderer instance, receiving projected poses for its specific camera angle from the Motion_Engine
5. THE first-ship UI SHALL reject or clearly disable Jogo sequences. Future View_Grid work SHALL switch between Solo and Jogo mode based on the loaded Sequence's mode without requiring a page reload.
6. THE View_Grid SHALL be responsive within the desktop viewport, scaling Canvas dimensions proportionally when the browser window is resized
7. THE first-ship View SHALL use Stick_Figure_Renderer only. Future renderer switching SHALL update all active views simultaneously when alternate renderers are enabled.
8. THE Back_Follow_View SHALL be a mandatory human-iteration surface. Before first ship, the builder SHALL review clips for camera distance, height, facing direction, ground contact readability, lateral/forward stepping, body guard visibility, and beat/rhythm legibility. If rasteiras, fintas/feints, steps, forward moves, or vingativa-style entries cannot be made readable from this view, the camera contract or move keyframes SHALL be revised before building larger content batches.

### Requirement 11: Sequence Library — Local Persistence and Retrieval

**Effort: M (3–4 days)** — Slice 1: save/load a single Library_Entry as flat JSON. Slice 2: list + search + filter by tags. Slice 3: edit history preservation + notes attachment. Slice 4: bulk export/import for backup. The library is accessed through the Storage_Backend abstraction (Req 13).

**User Story:** As a practitioner, I want to save my sequences with names, tags, and notes to a personal library on my machine, search and filter them later, and never lose my work — so that I build up a personal corpus of sequences over time.

#### Acceptance Criteria

1. THE Sequence_Library SHALL save a Library_Entry containing: unique ID, user-chosen name, tags, notes, original prompt text, the Sequence data, complete edit history, and created/updated timestamps
2. THE Sequence_Library SHALL persist Library_Entries as flat JSON files on disk, one file per entry, in a configurable library directory
3. THE Sequence_Library SHALL support listing all saved entries with summary metadata (name, tags, created date, move count)
4. THE Sequence_Library SHALL support searching entries by name substring and filtering by tags
5. THE Sequence_Library SHALL support updating an existing entry (rename, re-tag, edit notes) without losing edit history or original prompt
6. THE Sequence_Library SHALL support deleting an entry by ID
7. THE Sequence_Library SHALL validate all Library_Entries against the versioned Schema on save, rejecting malformed entries with descriptive errors
8. FOR ALL valid Library_Entries, saving an entry then loading it by ID SHALL produce an identical Library_Entry (round-trip property)

### Requirement 12: Notes Mode — Practice Notes Tied to Sequences

**Effort: XS/S (first ship)** — First ship is one freeform textarea attached to a Library_Entry. Jogo notes, timestamped notes, and standalone session notes are post-MVP.

**User Story:** As a practitioner, I want to attach practice notes to my saved sequences — what the instructor emphasized, what felt wrong, what to focus on next time — so that when I review a sequence weeks later, I remember the context and coaching cues, not just the moves.

#### Acceptance Criteria

1. THE Notes_Mode first ship SHALL support one freeform text field attached to a Library_Entry for general observations about the sequence
2. THE Notes_Mode post-MVP SHALL support jogo notes: separate P1 and P2 note fields when the sequence is in Jogo mode, so the user can record observations specific to each player's role
3. THE Notes_Mode post-MVP SHALL support timestamped notes: notes tied to a specific beat position within the sequence, displayed alongside the timeline during playback
4. THE Notes_Mode post-MVP SHALL support session notes: general practice observations not tied to a specific sequence, stored as standalone entries in the library
5. THE Notes_Mode SHALL preserve all notes across save/load cycles as part of the Library_Entry schema
6. THE Notes_Mode post-MVP SHALL display timestamped notes at the appropriate moment during playback, synchronized with the Beat_Clock
7. THE first-ship Notes_Mode SHALL support editing the single notes textarea and persisting changes to the Library_Entry; deleting individual note objects is post-MVP because first ship has no note objects

### Requirement 13: Storage Backend — Cloud-Ready Persistence Abstraction

**Effort: M (3–4 days)** — Slice 1: Storage_Backend interface definition (save, load, list, delete, search, export, import). Slice 2: flat-JSON-on-disk implementation. Slice 3: atomic save (write to temp file, rename) + corrupt-entry handling. Slice 4: bulk export/import for backup and migration. The interface is designed so that a future cloud backend (S3, Supabase, etc.) can be swapped in without changing business logic.

**User Story:** As a practitioner, I want my sequences saved reliably to my local machine with no risk of data corruption, and I want the system designed so that cloud sync could be added later without rebuilding the storage layer.

#### Acceptance Criteria

1. THE Storage_Backend SHALL define an abstract interface with operations: save, load, list, delete, search, bulkExport, and bulkImport
2. THE Storage_Backend MVP implementation SHALL use flat JSON files on disk, one file per Library_Entry, in a configurable directory
3. THE Storage_Backend SHALL perform atomic saves: write to a temporary file first, then rename to the target path, so that a crash mid-save does not corrupt existing data
4. WHEN loading a Library_Entry that fails schema validation, THE Storage_Backend SHALL return a descriptive error identifying the entry and the validation failure, rather than silently skipping or crashing
5. THE Storage_Backend SHALL support bulk export: serialize all Library_Entries into a single JSON array file for backup
6. THE Storage_Backend SHALL support bulk import: accept a JSON array file of Library_Entries, validate each against the schema, and save valid entries (skipping invalid ones with error reports)
7. THE Storage_Backend interface SHALL be designed so that alternative implementations (cloud storage, IndexedDB, etc.) can be swapped via configuration without changes to consumers (Sequence_Library, Notes_Mode, CLI commands)

### Requirement 14: Exporter — Shareable Clip Generation

**MVP approach: browser-native MediaRecorder for Chrome-tested quick export.** First ship exports a single Back_Follow_View Canvas as a silent webm clip or GIF. Cross-browser codec support, multi-view composition, Web Audio capture/muxing, and ffmpeg/mp4 quality control are post-MVP upgrades.

**Effort: M (3–5 days) for first-ship visual export; +S/M for post-MVP audio-bearing export** — The exporter captures what the user sees during first-ship playback and what the user sees/hears during the post-MVP sound release. Capturing the optional first-ship drum cue is allowed but not required.

**User Story:** As a practitioner, I want to export my finalized sequence as a video clip or GIF with my chosen camera angles, and in the post-MVP sound release include synchronized audio, so that I can share it with training partners or post it as a visual reference.

#### Acceptance Criteria

1. THE first-ship Exporter SHALL capture Back_Follow_View Canvas rendering using the browser-native MediaRecorder API in Chrome to produce silent webm video clips directly in the browser; it MAY omit the optional Drum_Cue
2. THE post-MVP Exporter SHALL support view selection: the user chooses which views (single view or multi-view grid) to include in the export
3. THE post-MVP Exporter SHALL support grid layout composition: when multiple views are selected, they are arranged in the same layout as the View_Grid (horizontal strip for Solo, 2×2 for Jogo)
4. THE Exporter SHALL support gif export for short clips, either via MediaRecorder with format conversion or a client-side gif encoder library
5. THE Exporter SHALL synchronize frames to the same Beat_Clock timing as interactive playback; post-MVP audio export SHALL also synchronize audio and video in the exported file using that same Beat_Clock
6. THE Exporter SHALL produce a 30-second clip within 60 seconds of the user initiating export (MVP performance target)
7. THE Exporter SHALL display export progress to the user and allow cancellation of in-progress exports
8. THE Exporter SHALL handle export errors gracefully, displaying a descriptive error message if capture fails (e.g., browser does not support MediaRecorder, codec unavailable)
9. THE post-MVP Exporter SHALL be invocable as a CLI command for headless export, accepting sequence ID, view selection, format, and output path as arguments
10. THE post-MVP Exporter SHALL support an optional ffmpeg upgrade path: when ffmpeg is available (local binary or ffmpeg.wasm), the exporter can produce mp4 with better codec control and quality, behind the same export interface

### Requirement 15: Move Library Glossary — Browsable Visual Dictionary of Moves

**MVP tier: POST-MVP.** The first ship does not include a full glossary. Move preview inside the Sequence_Editor is enough for the first loop. Reintroduce the glossary after the move library grows beyond the initial seven animated moves.

**User Story:** As a practitioner, I want to browse every move the system knows about, see a playable animation of each one, filter by category, and search by name or alias — so that I can learn the vocabulary, discover moves I don't know, and verify that the system's understanding matches my school's definitions.

#### Acceptance Criteria

1. THE Move_Library_Glossary SHALL display every move in the Ontology as a browsable list, showing canonical name, display names (Portuguese + English), category, lineage tags, and aliases
2. THE Move_Library_Glossary SHALL provide a playable animated rendering for each move that has animation data, using the same Renderer interface and Motion_Engine as the View_Grid
3. THE Move_Library_Glossary SHALL display unanimated moves as flagged placeholders with a clear visual indicator that animation is not yet available, rather than hiding them
4. THE Move_Library_Glossary SHALL support filtering by category (ataque, esquiva, floreio, ginga, queda, transição)
5. THE Move_Library_Glossary SHALL support search by canonical name, alias, or display name substring, with results updating as the user types
6. THE Move_Library_Glossary SHALL display conflict sets for moves that have them, showing the different definitions/categorizations from different sources with provenance
7. THE Move_Library_Glossary SHALL display school-specific notes where they exist, so the user can see how their school's interpretation differs from others
8. THE Move_Library_Glossary SHALL be accessible from the main navigation and from the Sequence_Editor (when inserting a new move or browsing alternatives)

### Requirement 16: Authoring Tool — Move Data Creation

**MVP tier: FIRST-SHIP WORKFLOW, POST-MVP UI.** For the first seven moves, hand-author JSON directly from book-grounded mechanics notes and human correction, then validate it with cli-validate. Do not build the draggable authoring UI until more than 10 moves are queued for animation or manual JSON authoring becomes the bottleneck.

**User Story:** As the builder, I want a minimal tool to create move animation data by positioning skeleton joints on a canvas and setting beat offsets for keyframes, so that I can build the initial move library without writing raw JSON by hand for every move.

#### Acceptance Criteria

1. THE Authoring_Tool SHALL display a 17-joint skeleton on a Canvas, with each joint draggable to set its position
2. THE Authoring_Tool SHALL support creating multiple keyframes for a move, each with a beat offset and a joint configuration
3. THE Authoring_Tool SHALL provide a metadata form for: canonical name, category, default duration in beats, entry pose reference, exit pose reference, is_interactive flag, and interaction_role
4. THE Authoring_Tool SHALL export authored moves as JSON files conforming to the versioned Move Schema, validated by cli-validate before save
5. THE Authoring_Tool SHALL support loading an existing Move JSON file for editing, displaying its keyframes and metadata for modification
6. THE Authoring_Tool SHALL provide a preview animation of the authored move, playing through keyframes at the specified beat offsets to verify the motion looks correct before saving
7. THE Authoring_Tool SHALL be a web page accessible from the main app navigation, not a separate application — it reuses the same Renderer and Motion_Engine infrastructure

### Requirement 17: Eval Harness — Parser Accuracy Testing

**MVP tier: POST-MVP, triggered by real data.** Do not build the eval harness before first ship. Start it when there are at least 20 real corrected prompts or when parser accuracy becomes a recurring blocker. Until then, rely on deterministic parser post-processing tests and correction-data export.

**User Story:** As the builder, I want to measure parser accuracy against a gold-standard corpus of labeled prompts, track regressions after model or alias changes, and grow the eval set from corrected real parses — so that parser quality is measurable and improvable, not just vibes.

#### Acceptance Criteria

1. THE Eval_Harness SHALL maintain a gold corpus of labeled prompts: each entry contains a freeform prompt, the expected Sequence output (move IDs in order), and optional metadata (difficulty, language mix, modifier complexity)
2. THE Eval_Harness SHALL run the Parser against every prompt in the gold corpus and compare the output against expected results
3. THE Eval_Harness SHALL compute accuracy metrics: exact sequence match rate, token-level precision and recall, mean confidence score for correct vs. incorrect parses, and unresolved span rate
4. THE Eval_Harness SHALL track metrics over time so that regressions after model changes, alias updates, or prompt template changes are detectable
5. THE Eval_Harness SHALL support growing the gold corpus from corrected real parses: when a user corrects a parse in the editor, the original prompt + corrected sequence can be exported as a new eval entry
6. THE Eval_Harness SHALL be runnable as a CLI command: `eval-parse` accepts the gold corpus path and outputs metrics as JSON
7. WHEN the Eval_Harness is activated post-MVP, it SHALL be integrated into the vitest test suite so that eval regressions are caught in CI
8. THE Eval_Harness SHALL report per-prompt results (pass/fail/partial) in addition to aggregate metrics, so the builder can identify which prompts are failing and why

### Requirement 18: Schema Strategy — Rust-Sourced Cross-Language Type Generation

**Effort: M (3–4 days)** — Rust types are the single source of truth. Slice 1: Rust structs with serde + schemars + ts-rs derives. Slice 2: ts-rs generation pipeline → TypeScript types consumed by frontend and TS backend. Slice 3: schemars generation → JSON Schema for validation. Slice 4: schema versioning + a single canonical migration registry owned by Rust/server tooling. **There is no Pydantic layer. The Python backend is gone. The schema chain is: Rust types → ts-rs → TypeScript types. JSON Schema via schemars is used for cross-language validation.**

**User Story:** As a developer, I want all data contracts defined once in Rust and automatically generated as TypeScript types and JSON Schema, so that the frontend, backend, and CLI tools all share the same type definitions without manual synchronization or drift.

#### Acceptance Criteria

1. THE Schema types SHALL be defined as Rust structs in the schema-types crate, with serde, schemars, and ts-rs derives
2. THE Schema generation pipeline SHALL produce TypeScript type definitions from Rust types via ts-rs, consumed by the React frontend and the Hono TypeScript backend
3. THE Schema generation pipeline SHALL produce JSON Schema artifacts from Rust types via schemars, used for cross-language validation and documentation
4. THERE SHALL BE no Pydantic models, no Python schema layer, and no Python-generated types in the MVP. The schema chain is exclusively: Rust types → ts-rs → TypeScript types + Rust types → schemars → JSON Schema.
5. ALL core content schemas (Pose, Move, Toque, Sequence, LibraryEntry, OntologyEntry) SHALL carry a schema_version field, and the system SHALL include one canonical migration registry that maps (type, old_version, new_version) to a transform function. Browser code SHALL validate with JSON Schema and call server/CLI migration when migration is required; it SHALL NOT maintain a second independent migration registry in MVP.
6. FOR ALL schema types, serializing a value to JSON then deserializing it back SHALL produce an identical value (round-trip property). This property SHALL be tested for every schema type in the test suite.

### Requirement 19: CLI Toolkit — Composable Unix-Philosophy Command Surface

**Effort: M (3–5 days first ship, narrowed)** — Slice 1: Rust CLIs for engine operations needed by Phase 0.5 and first ship (cli-validate, cli-timeline, cli-pose-at-beat, cli-project back-follow). Slice 2: TS CLI commands via commander for parser and library workflows (parse, library-list, library-save, library-export). Eval and headless export CLIs are post-MVP. Slice 3: consistent JSON I/O contract across all first-ship commands. Slice 4: stable exit codes + machine-readable errors.

**User Story:** As a power user or automation script, I want every core capability available as a composable command-line tool with JSON input/output, so that I can script workflows, batch-process sequences, and integrate with other tools without needing the UI.

#### Acceptance Criteria

1. THE CLI_Toolkit SHALL provide Rust CLI commands for engine operations: cli-validate (schema validation), cli-timeline (beat-event generation from toque + tempo), cli-project (pose projection for camera angles), and cli-render-plan (frame generation plan)
2. THE CLI_Toolkit SHALL provide TypeScript CLI commands via commander for parser and library workflows: parse (call parser with a prompt), library-list, library-save, library-export, and library-import. eval-parse is post-MVP with the Eval_Harness.
3. ALL CLI commands SHALL accept JSON input from file or stdin and produce JSON output to stdout
4. ALL CLI commands SHALL use stable exit codes: 0 for success, 1 for validation/input errors, 2 for runtime errors
5. ALL CLI commands SHALL produce machine-readable error output as JSON objects with error code, message, and context fields
6. ALL CLI commands SHALL support a --pretty flag for human-readable formatted output
7. THE CLI_Toolkit SHALL expose no behavior that is unavailable through the UI, and the UI SHALL expose no behavior that is unavailable through the CLI — full parity between surfaces
8. THE CLI_Toolkit SHALL be documented with usage examples in the repository README, including pipe-composition examples showing how commands chain together

---

## UX Design Requirements

### Requirement 20: Stick Figure Visual Design — Aesthetic Color Schemes

**Effort: S (2–3 days)** — Slice 1: base palette definition (terreiro clay, berimbau wood, smoke charcoal, aged paper) + electric phosphor accent. Slice 2: player color scheme assignments (limbs, torso, head) with color-vision-deficiency safety. Slice 3: variable line thickness per body region + rounded joint markers + ground plane shadow. The stick figure is not a wireframe placeholder — it is the MVP's primary visual identity.

**User Story:** As a practitioner, I want the stick-figure rendering to look intentional and beautiful — warm earth tones for the human body, one precise electric accent for machine state — so that the app feels like a designed tool, not a debug visualization.

#### Acceptance Criteria

1. THE Stick_Figure_Renderer SHALL use a base palette anchored in: terreiro clay (warm reddish-brown), berimbau wood (golden-brown), smoke charcoal (dark warm gray), and aged paper (off-white warm background)
2. THE Stick_Figure_Renderer SHALL reserve one electric phosphor accent color (bright cyan-green or similar) exclusively for machine-state indicators: active beat pulse, parser confidence signals, motion traces, and alternative-branch highlights
3. THE Stick_Figure_Renderer SHALL assign distinct color schemes per player that are distinguishable by users with common color vision deficiencies (protanopia, deuteranopia), using luminance contrast as the primary differentiator
4. THE Stick_Figure_Renderer SHALL use variable line thickness per body region: thicker for torso and thighs, thinner for forearms and shins, creating visual weight hierarchy
5. THE Stick_Figure_Renderer SHALL render rounded joint markers with subtle shadow, giving the skeleton a sense of volume without approaching 3D realism
6. THE Stick_Figure_Renderer SHALL render a ground plane as a faint shadow line beneath the figure, providing spatial grounding
7. THE Stick_Figure_Renderer SHALL support multiple named Color_Schemes that the user can switch between, all adhering to the warm-earth + electric-accent design language

### Requirement 21: Carybé Style — ML-Trained Artistic Rendering

**MVP tier: POST-MVP.** The stick-figure renderer is the MVP core visual. The Carybé renderer does not ship in the first MVP and must not appear as a blocking dependency in first-ship tasks.

**Effort: XL (12–18 days post-MVP)** — The highest-risk visual roadmap item. Slice 1: training data preparation (Carybé illustration collection + stick-figure pair generation). Slice 2: model architecture selection and training (style transfer or image-to-image). Slice 3: JS/WebGPU/ONNX Runtime Web inference pipeline for browser-side inference. Slice 4: integration with Renderer interface (Carybé_Renderer implements the same contract as Stick_Figure_Renderer). Slice 5: performance optimization for interactive frame rates. Slice 6: fallback policy implementation. **This is NOT a Python inference pipeline. The Carybé renderer runs in the browser via JS/WebGPU/ONNX Runtime Web.** Training may use Python (see Req 22), but inference is JS.

**Fallback policy:** The stick-figure renderer is sufficient for first ship and remains the guaranteed rendering path. When Carybé work is activated post-MVP, if the Carybé renderer cannot achieve acceptable quality at interactive frame rates (target: 30fps at 720p), it degrades to export-only mode (offline rendering at lower frame rate). If export-only is also unacceptable, the Carybé renderer stays deferred and the app remains stick-figure only.

**Legal/sourcing risk:** Training an ML model on Carybé's artwork raises intellectual property questions. The builder should assess fair use / transformative use considerations and consult legal guidance before public distribution of Carybé-styled output.

**User Story:** As a practitioner, I want to see my sequences rendered in a style inspired by the Brazilian artist Carybé's iconic capoeira illustrations — bold lines, dynamic silhouettes, Bahian visual soul — so that the app feels connected to capoeira's artistic heritage, not just its biomechanics.

#### Acceptance Criteria

1. THE Carybe_Renderer SHALL implement the same Renderer interface as the Stick_Figure_Renderer, accepting projected pose streams and producing Canvas frames
2. THE Carybe_Renderer SHALL transform stick-figure skeleton output into imagery that captures the visual character of Carybé's capoeira illustrations: bold line economy, dynamic body emphasis, and Bahian warmth
3. THE Carybe_Renderer inference pipeline SHALL run in the browser via JS/WebGPU and ONNX Runtime Web — there is no Python inference server in the runtime path
4. THE Carybe_Renderer SHALL target 30fps at 720p resolution for interactive playback. If this target cannot be met, the renderer SHALL degrade to export-only mode with a clear user-facing message.
5. THE Carybe_Renderer SHALL be switchable with the Stick_Figure_Renderer at any time during playback, with the transition completing within 500ms
6. THE Carybe_Renderer SHALL preserve the anatomical accuracy of the underlying skeleton — stylization affects visual appearance, not pose truth. The Carybé layer is a visual transformation, not a second semantic engine.
7. THE Carybe_Renderer SHALL display a clear indicator when operating in degraded mode (export-only) or when the model is not loaded/available

### Requirement 22: Carybé Style Model Training Pipeline

**MVP tier: POST-MVP.** This pipeline produces the model consumed by Req 21. Training happens offline, not at runtime.

**Effort: included in Req 21 XL estimate** — Training is in Python (PyTorch or similar), which is separate from the JS runtime inference pipeline. The training pipeline produces an ONNX model that the browser-side Carybé_Renderer loads.

**User Story:** As the builder, I want a training pipeline that takes paired examples of stick-figure skeletons and Carybé-style illustrations and produces an ONNX model that the browser can load for real-time style transfer.

#### Acceptance Criteria

1. THE training pipeline SHALL accept paired training data: stick-figure skeleton renderings and corresponding Carybé-style target images
2. THE training pipeline SHALL produce an ONNX model artifact that can be loaded by ONNX Runtime Web in the browser
3. THE training pipeline SHALL track training metrics (loss, visual quality scores) and produce evaluation samples at checkpoints
4. THE training pipeline SHALL be runnable as a CLI command with configurable hyperparameters, data paths, and output paths
5. THE training pipeline SHALL document the minimum training data requirements and expected training time
6. THE training pipeline MAY use Python (PyTorch, TensorFlow, or similar) for training — this is the one place where Python is acceptable in the MVP, because it is an offline build step, not a runtime dependency

### Requirement 23: Render Style Switching

**MVP tier: POST-MVP.** First ship has no render style toggle because it has one renderer. Add this only when a second renderer is real enough to test.

**User Story:** As a practitioner, I want to toggle between stick-figure and Carybé rendering styles during playback with a smooth transition, and have my preference remembered across sessions.

#### Acceptance Criteria

1. WHEN enabled post-MVP, THE render style toggle SHALL switch all active canvases between Stick_Figure_Renderer and Carybe_Renderer simultaneously
2. THE transition between render styles SHALL complete within 500ms, with no visible frame drop or desynchronization
3. THE user's render style preference SHALL be persisted locally and restored on next session
4. WHEN the Carybe_Renderer is not available (model not loaded, not yet trained, or deferred), THE toggle SHALL be disabled with a tooltip explaining why

### Requirement 24: Live Move Preview During Sequence Editing

**Effort: included in Req 7 estimate** — The Move_Preview is the animated rendering that appears when a chip is selected in the Sequence_Editor. It reuses the Renderer and Motion_Engine infrastructure.

**User Story:** As a practitioner, I want to see a live animated preview of any move when I click its chip in the editor, so that I can visually confirm what each move looks like before committing to the sequence.

#### Acceptance Criteria

1. THE Move_Preview SHALL render a looping animation of the selected move using the Stick_Figure_Renderer and the Motion_Engine. Future alternate renderers may plug into the same interface after they pass their gates.
2. THE Move_Preview SHALL display in a dedicated preview panel adjacent to the chip strip, sized to show the full skeleton clearly
3. THE Move_Preview SHALL update within 200ms when the user selects a different chip or swaps a move for an alternative
4. THE Move_Preview SHALL play the move at the sequence's current toque and tempo, synchronized to the Beat_Clock; post-MVP sound work may include audio for the move's duration
5. THE Move_Preview SHALL loop continuously until the user deselects the chip or selects a different one
6. THE Move_Preview SHALL display the move's canonical name, category, and duration in beats alongside the animation
7. WHEN the selected move lacks animation data, THE Move_Preview SHALL display the unanimated placeholder with a clear message instead of showing nothing

### Requirement 25: Suggestion Preview Rendering

**MVP tier: POST-MVP.** When the Suggestion_Engine offers next-move suggestions, each suggestion shows a small preview animation so the user can see what the move looks like before accepting it.

**User Story:** As a practitioner, I want to see a small animated preview of each suggested move before I accept it, so that I can make an informed choice based on how the move looks, not just its name.

#### Acceptance Criteria

1. EACH Suggestion_Slot in the Sequence_Editor SHALL display a small thumbnail animation of the suggested move, using the active Renderer
2. THE suggestion preview SHALL play on hover or focus, looping the move animation at a reduced size
3. WHEN a suggested move lacks animation data, THE suggestion preview SHALL display the unanimated placeholder with the move name
4. THE suggestion previews SHALL not interfere with the main Move_Preview panel or the View_Grid playback — they are independent, lightweight animation instances

### Requirement 25b: UX Aesthetic Direction and Mandatory Human Review Gates

**Effort: S (1–2 days)** — This requirement codifies the aesthetic direction and the human review checkpoints that ensure the app feels right, not just functions correctly. The aesthetic is: minimal, machinic, Bahia-minimalist-regional-functional-engineered. The human world is warm and porous; the machine world is precise and spare.

**User Story:** As the builder, I want mandatory human review gates at key UX checkpoints so that the app's aesthetic direction — warm earth tones, electric machine accents, coach-like voice, honest uncertainty — is preserved throughout development and never eroded by agent-generated code that optimizes for function without regard for feel.

#### Acceptance Criteria

1. THE app's visual aesthetic SHALL follow the direction: minimal, machinic, Bahia-minimalist-regional-functional-engineered. The human world (body, earth, rhythm) is warm and porous; the machine world (parsing, confidence, traces) is precise and spare.
2. THE app's UI language SHALL prefer capoeira-native verbs: listen, enter, answer, bait, close, open, swing through, keep low, mark the beat, change the game. It SHALL avoid corporate verbs: consume, unlock, optimize, maximize.
3. THE app's microcopy SHALL sound like a coach situated at the crossroads of rhythm, risk, invitation, and lineage-sensitive interpretation — not like a fitness tracker, not like enterprise software, not like pseudo-mystical folklore.
4. HUMAN review SHALL be mandatory but batched at the following UX checkpoints: **UX-0** (interaction framing before coding a user-facing slice), **UX-1** (static state review of mocked states including loading, empty, ambiguous, no-animation, provider-unavailable, and export-failure), **UX-2** (first interactive review of the parse → chip → preview → swap → replay flow), **UX-3** (visual trust review of screenshot/clip bundles for Back_Follow_View usefulness, beat visibility, camera distance/height, footwork readability, forward movement readability, machine accent sparseness, warmth, and placeholder honesty), **UX-4** (correction workflow review where the human tries the full correction loop end-to-end). UX-3 SHALL batch all available features in the slice instead of interrupting per component.
5. A UX checkpoint failure SHALL block the associated feature slice from merging until the human approves
6. THE SystemStatus_WarningsPanel SHALL aggregate all active warnings (parser low-confidence, missing animations, audio gaps, conflict sets) in a single unified surface, using the electric phosphor accent to draw attention without alarm

---

## Non-Functional Requirements

### Requirement 26: No Silent Fallback — Observability of Uncertainty and Missing Coverage

**Effort: M (3–4 days)** — This is a cross-cutting concern, not a single component. Every subsystem must surface uncertainty rather than hiding it. Slice 1: define the warning/uncertainty data model (zustand store). Slice 2: integrate warnings from parser (low confidence, unresolved spans). Slice 3: integrate warnings from ontology (unanimated moves, conflict sets). Slice 4: SystemStatus_WarningsPanel rendering. Slice 5, in the post-MVP sound release, integrates warnings from audio (missing instrument patterns, incomplete toques).

**User Story:** As a practitioner, I want the system to always tell me when it is uncertain, when content is missing, or when something might be wrong — so that I can trust what it shows me and know exactly where to apply my own judgment.

**Voice/tone design principle:** The app should surface uncertainty with the confidence of a coach who says "I'm not sure about this one — here are the options" rather than the anxiety of a system that says "ERROR: UNKNOWN INPUT." Uncertainty is normal in capoeira; the app should treat it as normal too.

#### Acceptance Criteria

1. WHEN the Parser produces a move with confidence below 0.7, THE system SHALL display a visible low-confidence indicator on the corresponding Move_Chip and in the SystemStatus_WarningsPanel
2. WHEN a move in a sequence lacks animation data in the Move library, THE system SHALL render it as a flagged placeholder (not a blank space, not a silent skip) with a clear message that animation is not yet available
3. IN the post-MVP sound release, WHEN the Audio_Layer encounters a toque pattern that is incomplete for an instrument (e.g., missing pandeiro pattern), THE system SHALL display a warning rather than silently omitting that instrument
4. WHEN the Ontology contains unresolved conflict sets for a move, THE system SHALL surface the conflict in the Move_Library_Glossary and in the Sequence_Editor alternatives, rather than silently picking one interpretation
5. WHEN an export fails, THE system SHALL display a descriptive error message with enough context for the user to understand what went wrong and what to try next
6. WHEN the LLM provider is unavailable, THE system SHALL display a clear message indicating the provider status rather than silently failing or returning empty results
7. THE SystemStatus_WarningsPanel SHALL aggregate all active warnings from all active subsystems (parser, ontology, renderer, storage, and post-MVP audio) in a single unified surface, using a zustand store as the warning bus. Each component pushes warnings; the panel renders them. One mental model, not five scattered patterns.

### Requirement 27: Local-First Data and Offline-Capable Playback

**Effort: S (2–3 days)** — User data, content, playback, editing, saving, and visual export are local-first. Parsing may use a hosted structured-output provider for first-ship quality/latency, while Ollama remains an optional local provider. Local-first is a property of user data and export ownership, not a promise that model inference is always offline. The browser runs the Rust motion/rhythm engines through WASM adapters, avoiding a separate TypeScript math port.

**User Story:** As a practitioner, I want my sequences, content, playback, saves, and exports to remain on my machine, and I want the system to be usable for review/export even when parsing is unavailable, so that my practice library is not hostage to a cloud account or network state.

#### Acceptance Criteria

1. THE application SHALL function offline for visual playback, editing, saving, loading, and visual export after initial setup. Parsing SHALL function offline only when a local provider such as Ollama is configured and meets the parser contract.
2. THE application SHALL store all data (ontology, moves, toques, library, eval corpus) as local files on the user's machine, not in a remote database
3. THE application SHALL use Rust-compiled WASM implementations of the Motion_Engine and Rhythm_Engine in the browser, with TypeScript adapters for loading, data conversion, and error mapping
4. THE application SHALL not make outbound network requests during normal playback, editing, saving, loading, or export. Parser requests MAY go to the configured LLM provider; when that provider is remote, the UI SHALL clearly surface provider status and failure
5. THE application SHALL preserve user prompts and allow manual chip editing when parsing is unavailable, rather than blocking access to saved content

### Requirement 28: Pluggability — Swappable External Providers

**Effort: S (2–3 days)** — Every external dependency is behind an interface. Slice 1: LLM provider interface (hosted or Ollama via env). Slice 2: storage backend interface (flat JSON default, swappable to cloud via implementation swap). Slice 3: renderer interface (stick-figure default, Carybé as alternate when activated). Slice 4, in the post-MVP sound release, audio backend interface (synthesis default, swappable to samples via config).

**User Story:** As a developer, I want every external provider (LLM, audio source, storage, renderer) to be swappable via configuration or implementation swap, so that the system can evolve without architectural rewrites.

#### Acceptance Criteria

1. THE LLM provider SHALL be swappable via environment configuration: a hosted provider may be the first-ship primary for quality/latency, and Ollama may be configured as local/offline provider, without code changes to the parser route or post-processing logic
2. IN the post-MVP sound release, THE audio backend SHALL be swappable via configuration: synthesis is the default, but sample-based playback or alternate sound palettes can be activated by providing sound pack files and updating config
3. THE storage backend SHALL be swappable via implementation: flat JSON is the default, but alternative implementations (cloud, IndexedDB) can be plugged in behind the same Storage_Backend interface
4. THE renderer SHALL be swappable at runtime: Stick_Figure_Renderer is the default, Carybe_Renderer is the alternate, both behind the same Renderer interface
5. NO provider-specific behavior SHALL leak into business logic. Provider-specific code lives in adapter modules behind stable interfaces.
6. ALL provider swaps SHALL be documented in the repository with configuration examples

### Requirement 29: Schema Evolution and Migration

**Effort: S (2–3 days)** — Slice 1: schema_version field on all core types. Slice 2: migration registry (type, old_version, new_version) → transform function. Slice 3: on-load version check + auto-migration for saved Library_Entries. Slice 4: CLI command for batch migration of content files.

**User Story:** As a developer, I want the system to handle schema changes gracefully — automatically migrating saved data to new schema versions — so that users never lose their saved sequences when the app is updated.

#### Acceptance Criteria

1. ALL core schema types (Pose, Move, Toque, Sequence, LibraryEntry, OntologyEntry) SHALL carry a schema_version field
2. THE system SHALL include one canonical migration registry that maps (type, old_version, new_version) to a transform function
3. WHEN loading a file with an older schema_version, THE server/CLI migration layer SHALL automatically apply the appropriate migration chain to bring it to the current version. Browser code SHALL validate and request migration rather than maintaining a parallel registry.
4. THE CLI_Toolkit SHALL include a batch migration command that upgrades all content files in a directory to the current schema version

### Requirement 30: Determinism and Correctness

**Effort: M (3–5 days)** — Consolidated to first-ship core properties. Property tests for engine math and schema round-trips. Unit tests for ontology, parser post-processing, and storage. Slice 1: Motion_Engine property tests (interpolation determinism, bone-length invariants, Back_Follow_View projection consistency). Slice 2: Rhythm_Engine property tests (beat-event determinism, phase-fraction math). Slice 3: schema round-trip property tests for first-ship core types. Slice 4: parser post-processing unit tests (alias resolution, confidence scoring). Slice 5: storage round-trip tests.

**User Story:** As a developer, I want the core engines to be provably deterministic and the data layer to be provably round-trippable, so that I can trust the system's output and catch regressions automatically.

#### Acceptance Criteria

1. THE Motion_Engine SHALL be covered by property tests verifying: (a) determinism (same input → same output), (b) bone-length invariants (limb proportions preserved across all interpolated frames), (c) projection consistency (projecting the same pose from the same angle always produces the same 2D coordinates)
2. THE Rhythm_Engine SHALL be covered by property tests verifying: (a) determinism (same toque + tempo + beat range → same events), (b) phase-fraction math correctness (fraction 0.0 maps to move start, 1.0 maps to move end)
3. ALL core schema types SHALL be covered by round-trip property tests: serialize → deserialize → compare for equality
4. THE WASM engine adapters SHALL be golden-tested against Rust CLI output: for a set of reference inputs, the browser adapter must produce output equivalent within the documented floating-point tolerance. The spec SHALL NOT require bit-identical f64 output across Rust CLI, WASM/browser, and JavaScript serialization paths.
5. THE parser post-processing logic (alias resolution, confidence scoring, modifier parsing) SHALL be covered by unit tests with known inputs and expected outputs

### Requirement 31: Iteration as Data — Learning from User Corrections

**Effort: S (1–2 days)** — Every user correction in the Sequence_Editor is recorded as structured data that can feed back into parser improvement. This is not ML retraining — it is structured logging of corrections that grow the eval corpus and alias dictionary.

**User Story:** As the builder, I want every user correction (move swap, reorder, delete, insert) recorded as structured data, so that I can analyze common parser failures, grow the eval corpus, and expand the alias dictionary from real usage patterns.

#### Acceptance Criteria

1. THE Sequence_Editor SHALL record every correction (swap, reorder, delete, insert) as a structured EditHistoryEntry with timestamp, position, old move ID, new move ID, and the original parser output for that position
2. THE system SHALL support exporting correction data as eval corpus entries: original prompt + corrected sequence, suitable for adding to the Eval_Harness gold corpus
3. THE system SHALL support extracting new alias candidates from corrections: when a user consistently swaps move A for move B after parsing, this pattern is surfaceable as a candidate alias for the Ontology

### Requirement 32: Multi-Agent Ops — Task Packets, Review Lanes, Parallel CR Topology, Feature Branch Pattern

**Effort: S/M first ship** — This requirement codifies the operational model for building the app with AI agents without making swarm coordination the product. First ship uses a primary agent lane plus selective review, not maximal parallelism. Small PRs get lightweight automated review; feature branches touching user-facing/semantic/cross-cutting behavior require human review; multiple local agents run in parallel only when file ownership and data contracts are clear. Human checkpoints are filesystem-authoritative through `spec/gates/`; WhatsApp/email/desktop alerts are optional notification UX only. Human gates are batched to protect builder focus.

**User Story:** As the builder, I want a structured ops model where local agents implement tasks from explicit task packets, premium models review code in defined lanes, and human checkpoints guard semantics and UX — so that the project moves fast without losing quality or coherence.

#### Acceptance Criteria

1. THE task ledger SHALL define every implementation task as a task packet containing: task ID, slice name, linked requirements, allowed files/directories, exact inputs/contracts, exact outputs, tests required, artifact requirements, reviewer routing, and invariants not to break
2. EACH task SHALL be implemented in an isolated git worktree/branch (one task = one branch = one PR), with no unrelated edits accumulated in a single branch
3. ONE commit per CR, modular intent — each PR represents a single coherent change, not a grab-bag of unrelated modifications
4. LOCAL agents SHALL run unit tests, lint, typecheck, schema round-trip tests, and CLI golden tests before creating a PR. Local agents do NOT claim a feature is "done" based only on local checks.
5. A primary high-capability coding/review lane SHALL own most implementation work. Additional review lanes such as Google AI Pro or Codex are optional first-ship accelerators, not required ceremony for every PR.
6. CODEX or equivalent targeted code-review lane SHOULD review schema changes, parser contracts, cross-file refactors, and risky PRs. Such reviews SHOULD include the spec packet (requirements + design + task packet), not just the diff.
7. SMALL low-risk PRs (isolated helpers, minor CRUD, non-risky CLI work) MAY use lightweight automated review after local checks, but merge remains controlled by the builder or an explicitly configured repository rule
8. FEATURE branches that touch user-facing surfaces, ontology semantics, or cross-cutting concerns SHALL require human review before merge
9. MULTIPLE local agents SHALL be able to run in parallel on separate packages/repos within the monorepo without conflicting, using isolated worktrees
10. OPTIONAL notification channels (WhatsApp, email, or desktop) MAY notify the builder when a human CR is needed, with a link to the PR/gate file and a summary of what needs review; these channels are best-effort and never the source of truth
11. EACH human CR SHALL include review guidance: specific questions to answer, checkpoints to verify, and the relevant requirement excerpts
12. THE frontend SHALL be built mock-first: UI components are developed against mock data and stable interfaces so that frontend work does not block on backend implementation
13. THE review routing table SHALL define which review lanes are required for each change type (small helper, feature slice, schema change, parser/ontology, playback/rendering, storage, export, Carybé)
14. THE ops model SHALL defer a rate-limiting/backoff scheduler for premium review lanes until review APIs have hit quota limits at least twice. Before then, manual batching is sufficient.
15. THE ops model SHALL include a Filesystem_Gate for human verification: agent writes pending checkpoint files under `spec/gates/pending/`, builder reviews and writes an approval or rejection under `spec/gates/approved/` or `spec/gates/rejected/` to unblock or stop the task
16. IF premium review jobs are automated, they SHALL record observability metadata: provider, model, batch ID, queue time, attempt count, rate-limit error count, and final outcome
17. THE first-ship human gate list SHALL include Phase 0.5 ginga-in-terminal, first parse→play, first visual export, first schema migration, ontology content validation for the initial vocabulary, and batched UX trust gates. Post-MVP gates include all-instrument audio, multiview rendering, audio/sample-bank changes, first Carybé output, and animated move batches from every available camera angle.
18. AGENTS SHALL treat Filesystem_Gate approval as a hard stop-and-wait contract: no implementation task may proceed past a required human checkpoint until the matching approval file exists
19. THE ops model SHALL define a Parallel_CR_Topology with explicit workstreams for contracts, Rust engines, frontend/WASM adapters, API/parser/storage, content, ops/review, and review/QA
20. THE task ledger SHALL maintain Merge_Conveyor queues: `ready` (dependencies satisfied, no file collision), `active` (agent implementing), `review` (local checks passed, waiting review/gate), and `blocked` (waiting on schema, gate, artifact, or merge), with owner, changed paths, blocker, and next-unblock action recorded for each active or blocked task
21. THE ops model SHALL define file ownership and collision rules: `crates/schema-types/**` is exclusive, generated artifacts belong to the schema CR that changes them, `crates/*-wasm/**` and `packages/web/src/engine/**` belong to WASM adapter/equivalence work, shared stores require a coordination note, parser/ontology changes must coordinate, and agents SHALL NOT race on the same file
22. THE merge order SHALL be dependency-first, not completion-first: schema/contracts → generated types/schemas → Rust engines and CLIs → golden vectors → WASM adapters/equivalence → API/web consumers → user-facing integration → content expansion and polish
23. THE MVP delivery plan SHALL use narrow waves: foundation, contract spine, ginga-in-terminal proof built by the builder, parser/playback vertical slice, save/export product loop, then hardening. Parallelism is allowed only after file ownership is enforceable.
24. EACH CR SHALL have one owner, one primary write area, and a clear scope class (contract, Rust engine, API, web, content, ops, or review/QA). Large or generated-heavy CRs SHALL include a split/merge rationale.
25. THE ops model SHALL explicitly identify coordination points that must not be parallelized blindly: schema redesign, BeatClock semantics, WASM adapter contracts, renderer interface changes, parser output schema, storage migrations, gate approval/rejection semantics, and move verification batches
26. REVIEW findings from Google, Codex, or human gates SHALL be converted into follow-up task packets or task-ledger blockers, not loose notes
27. THE repo SHALL include a pre-commit or equivalent local check that enforces task-packet file ownership against the current branch/task ID before agents commit changes
28. Filesystem_Gate markdown files SHALL be trackable or otherwise synchronized for every machine participating in agent work. The repo SHALL NOT ignore `spec/gates/**/*.md` in a way that makes multi-machine gates invisible; only local notification/cache files may be ignored.

### Requirement 33: Content Baseline — MVP Domain Data

**Effort: M (4–7 days first ship)** — The minimum content needed to prove the product works end-to-end. This is hand-authored and book-grounded with deep builder review, not automatically generated by the ingestion pipeline.

**User Story:** As a practitioner, I want the MVP to ship with enough real capoeira content — moves, toques, and ontology entries — to demonstrate a complete workflow from parsing through visual playback and export, then later grow into sound playback and audio-bearing export.

#### Acceptance Criteria

1. THE first shippable MVP SHALL ship with exactly seven animated moves: `ginga`, `armada`, `queixada`, `bencao_kick` (displayed as bênção), `martelo`, `meia_lua_de_compasso`, and `meia_lua_de_frente`. Additional moves are post-MVP content batches.
2. THE first shippable MVP SHALL ship with one toque authored enough to define meter, tempo range, accents, and Beat_Clock timing: São Bento Grande Regional. Additional toques and sound palettes are post-MVP.
3. THE first shippable MVP SHALL ship with a small Ontology containing the seven animated moves plus aliases needed to parse realistic prompts for those moves, including `jinga`, `quesada`, `queixada`, `bencao`, `bênção`, `bencao kick`, `mi-lua compasso`, `meia lua de compasso`, `mia lua frent`, and `meia lua de frente`. The canonical ID for bênção SHALL be `bencao_kick` to keep movement-type suffixes explicit. The schema supports larger vocabularies, but full vocabulary expansion is iterative post-MVP content work.
4. THE first shippable MVP SHALL include book-grounded mechanics/provenance notes for each initial move, with enough detail for the builder to verify that the rendering matches the execution idea rather than merely matching the move name.
5. THE first shippable MVP SHALL include a builder-approved Gold_Regional_Standard status for every animated move before it is considered shippable. This approval SHALL cover form, technique, rhythm, Back_Follow_View readability, and entry/exit continuity.
6. THE first shippable MVP SHALL capture correction data for future eval growth. The Eval_Harness gold corpus of at least 20 labeled prompts is post-MVP and starts from real corrected prompts.
7. THE content SHALL be validated against the versioned Schema and pass all round-trip property tests before ship

---

## Performance Budget

The following performance targets are load-bearing constraints, not aspirational goals. The system must meet these targets for the MVP success criterion to be satisfied.

### Frame Budget @ 30fps (33ms per frame)

| Phase | Budget | Notes |
|-------|--------|-------|
| JS event handler | <2ms | Input processing, state updates |
| Engine pose_at | <5ms | TS Motion_Engine interpolation for current beat |
| Projection | <3ms | 3D → 2D camera projection per view |
| Canvas draw | <8ms | Stick_Figure_Renderer draw calls per view |
| Browser overhead | <15ms | Compositing, GC, layout |
| **Total** | **<33ms** | **Must not exceed for sustained 30fps** |

### Audio Budget (Post-MVP Sound Release)

| Metric | Target |
|--------|--------|
| Pre-scheduling lookahead | 100ms |
| Audio-visual sync tolerance | <10ms |
| AudioContext resume latency | <50ms |

### Parser Budget

| Metric | Target |
|--------|--------|
| End-to-end parse latency | <3s |
| Pre-processing + alias match | <200ms |
| LLM call | <2.5s |
| Post-processing + validation | <300ms |

### Export Budget

| Metric | Target |
|--------|--------|
| 30-second clip export | <60s |
| First frame render after play | <1s |

---

## Explicitly Not Building

The following are explicitly out of scope for this product. They are not deferred — they are rejected. This section consolidates and extends the "Not Doing" list from the introduction.

1. **User accounts** — no login, no registration, no profiles
2. **Cloud sync** — local-first only; cloud storage is a future Storage_Backend swap, not an MVP feature
3. **Mobile UI** — desktop browser only; responsive mobile layout is not a goal
4. **Recording video from the app** — the app renders animation, it does not capture webcam
5. **Importing sequences from video** — no CV pipeline that watches a video and produces a sequence
6. **Collaborative editing** — single user, single machine
7. **Real-time motion tracking** — no webcam pose estimation during practice
8. **Competition scoring** — this is a learning tool, not a judging system
9. **General fitness features** — no calorie tracking, no workout plans, no heart rate integration
10. **Cinematic 3D rendering** — pedagogical clarity over visual realism; no Unreal/Unity/three.js character models
11. **Multi-agent maximal parallelism as a goal** — first ship prioritizes narrow task packets and human review bandwidth over swarm throughput
12. **Separate hand-written TypeScript motion/rhythm math port** — the earlier TS-port plan is retired for MVP to avoid permanent dual-maintenance. TypeScript still owns browser adapters, UI, API, and tests.

---

## Designed-In-But-Deferred

The following capabilities are explicitly designed into the MVP's data model, interfaces, and architecture — but are not implemented in the MVP. They shape schema fields, interface contracts, and extension points so that adding them later does not require architectural rewrites.

1. **Toque transitions mid-sequence** — the Toque schema includes tempo_changes and transition fields, but MVP uses a single tempo per sequence
2. **Corridos and ladainhas vocal layers** — the Toque schema includes a vocal_layer_ref placeholder field, not populated in MVP
3. **Humanization parameters** — the Toque schema includes swing, accent_variation, and micro_timing_ms fields, not used in MVP
4. **Chamada sequences** — the Sequence schema can represent chamada as a special toque-transition event, but chamada logic is not implemented
5. **Multi-school ontology switching** — the Ontology interface supports swapping vocabulary sets by replacing content files, but MVP ships with one school's vocabulary
6. **Recorded audio samples** — the post-MVP Audio_Layer interface supports sample-based playback, but the first sound release ships with synthesis unless sample quality and rights are ready
7. **Cloud storage backend** — the Storage_Backend interface supports alternative implementations, but MVP ships with flat JSON on disk
8. **Video-to-sequence ingestion** — the Sequence schema is the same contract that a future CV pipeline would produce, but no CV pipeline exists in MVP
9. **Pose estimation in authoring** — the Authoring_Tool interface can accept pose-estimation input, but MVP uses manual joint positioning only
10. **ML-based suggestion engine** — the Suggestion_Engine interface supports ML implementations, but first enabled suggestions are heuristic
11. **Between-chip suggestion slots** — the Suggestion_Slot UI can eventually support insertion between chips, but the first suggestion slice only shows suggestions after the last chip and only after cold-start gating is satisfied
12. **Lineage diff view** — the Ontology stores conflict sets with provenance, but a dedicated side-by-side lineage comparison UI is not built in MVP
13. **Mandinga view** — the Ontology stores interaction_role (bait, counter, etc.), but a dedicated view annotating invitation/deception/answer patterns is not built in MVP
14. **Street-roda mode** — a compressed, louder, less-polished UI mode is designed-in as a future aesthetic variant, not implemented in MVP
15. **Trace mode / ghost frames** — the Motion_Engine produces pose streams that could drive trajectory overlays, but no trace rendering is implemented in MVP
16. **Provenance lens** — the Ontology stores full provenance metadata, but a tap-to-see-source UI is not built in MVP
17. **Drill composer** — the Ontology stores category and entry/exit pose data that could drive automated drill generation, but no drill composer UI exists in MVP
18. **Confidence overlays on playback** — the parser produces confidence scores that could be visualized during playback, but MVP only shows confidence in the editor chip strip
19. **Session recording / practice log** — the Notes_Mode stores timestamped notes, but a structured practice-session recording workflow is not built in MVP
20. **Multi-language UI** — the Ontology stores Portuguese/English parallel fields, but the UI itself is English-only in MVP
21. **Hybrid retrieval stack** — the corpus strategy calls for symbolic alias tables + sparse search + late-interaction dense reranking, but MVP uses simple alias resolution + fuzzy matching only. The hybrid stack is designed-in for when the automated Book_Ingestion_Pipeline and Capoeira_Mestre_Surveyor ship.
22. **Capoeira_Mestre_Surveyor local movement critique** — the first ship uses direct human review for movement form. The post-MVP movement-domain model can critique rendered clips/pose streams and propose fixes, but every critique remains advisory until builder-approved.
23. **Large-scale move/content expansion** — the first ship has seven animated moves and one toque. The 10–15+ move set, four-toque catalog, and 100–150 ontology target are post-MVP content batches.
24. **Sound palettes beyond the default** — the Audio_Layer interface is designed to support alternate palettes after MVP, including authentic recorded capoeira bateria, minimalist metronome/drum practice modes, and deliberately nontraditional palettes such as techno. These are presentation layers over the same capoeira timing data; they do not change the ontology, sequence, motion, or Beat_Clock semantics.
25. **Multi-angle / jogo rendering** — the schema can grow toward side profile, mirror/front, alternate OTS, overhead, P2, and SyncBlocks, but first ship renders solo Back_Follow_View only.
26. **Eval harness** — correction export is first-ship; the full parser eval harness starts after at least 20 real corrected prompts exist.

---

## Book Corpus Strategy Reference

The ontology is seeded from the builder's school-specific knowledge and first-ship reference-corpus notes from authoritative capoeira books. The fully automated Book_Ingestion_Pipeline and Capoeira_Mestre_Surveyor movement-domain layer (Req 1) scale that process later. The corpus is organized as five core ingestion layers plus a sixth accent layer, each feeding different subsystems:

### Ingestion Layers

1. **Ontology layer** — move names, aliases, mechanics, counters, categories. Primary sources: *Capoeira 100* (Gerard Taylor), *The Little Capoeira Book* (Nestor Capoeira).
2. **Lineage layer** — region, chronology, style distinctions, school sensitivity, dispute handling. Primary sources: *Capoeira: The History of an Afro-Brazilian Martial Art* (Assunção), *Ring of Liberation* (Lewis).
3. **Coach layer** — explanatory voice, pedagogy, correction language, malícia, mandinga, embodied learning. Primary sources: *Learning Capoeira* (Downey), *A Street-Smart Song* (Nestor Capoeira).
4. **Renderer layer** — visual tokens, body-line language, trace logic, sequencing language. Primary sources: *O jogo da capoeira* (Carybé), *Improvisation Technologies* (Forsythe), *A Choreographer's Handbook* (Burrows).
5. **Movement-domain layer** — body mechanics, conditioning, range/strength constraints, jump/size variability, groundedness, footwork quality, common form errors, and critique language. Primary sources: *Capoeira 100*, *The Little Capoeira Book*, *Capoeira Conditioning*, plus builder-approved local movement-review learnings.
6. **Accent layer (post-MVP)** — urban density, sonic-fiction energy, place-language. Sources: *Black Noise* (Rose), *More Brilliant Than the Sun* (Eshun), *Bahia de Todos os Santos* (Amado).

### Ingestion Order (Six Passes)

**Pass 1:** Ontology + movement spine — first-ship manual pass over the seven initial moves using *Capoeira 100* as the primary mechanics/illustration spine, *The Little Capoeira Book* as bridge/normalizer where helpful, and *Capoeira Conditioning* as the first movement-domain/body-mechanics reference. Later automated pass covers this core source set first and deepest, then expands. Creates canonical move candidates, aliases, drill patterns, level tags, move-family links, and initial movement-domain constraints.

**Pass 2:** Lineage — *Assunção* and *Lewis*. Enriches entries with Angola/Regional distinctions, place, chronology, ritual expectations, and competing claims. Does not rewrite move mechanics.

**Pass 3:** Coach — *Downey* and *Nestor Capoeira*. Teaches the app how to explain, caution, correct, motivate, and frame uncertainty in a voice that sounds like apprenticeship.

**Pass 4:** Movement-domain critique — Capoeira_Mestre_Surveyor training/evaluation over source mechanics, conditioning notes, approved Move/Pose examples, rejected critiques, and builder corrections. Produces advisory feedback for local iteration, never automatic canonical rewrites.

**Pass 5:** Renderer — *Carybé*, *Forsythe*, *Burrows*. Populates visual tokens, trace grammars, motion overlays, sequence labels, and compositional heuristics. Never used as authority for lineage or alias resolution.

**Pass 6:** Accent (post-MVP) — *Rose*, *Eshun*, *Amado*. Low-weight style and motif material for atmosphere and metaphor, not for factual or pedagogical claims.

### Retrieval Strategy (Designed-In-But-Deferred)

- **Hybrid retrieval**: symbolic alias tables + sparse search + late-interaction dense reranking (ColBERT-style)
- Symbolic rules handle synonym-rich, school-sensitive naming
- Sparse retrieval retains exact-match behavior for Portuguese and lineage terms
- Dense reranking handles descriptive prose that explains a move without using the expected name
- HyDE only for messy novice notes or under-specified prompts
- Hard provenance requirement before writing factual app copy
- Separate indexes per corpus layer: ontology_idx, lineage_idx, coach_idx, renderer_idx, movement_domain_idx, accent_idx
- Runtime routes queries by task: "What is this move?" → ontology first; "How should I explain this?" → coach + lineage; "How should this look?" → renderer + accents

### Builder Authority

- The builder remains the semantic authority for the school-specific ontology
- Book-extracted entries are always draft proposals for builder review
- Builder-validated data is never overwritten by ingestion
- Conflicts between sources are preserved as conflict sets with provenance, not flattened
- Ontology coverage can be broader than animation coverage; known-but-unanimated moves remain visible as flagged placeholders
