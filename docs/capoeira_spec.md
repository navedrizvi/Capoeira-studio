# Capoeira Sequencia — Product & Engineering Spec

> **Planning background:** The current MVP source of truth is `.kiro/specs/capoeira-sequencia-mvp/`. This document preserves longer-term product vision and older negotiated decisions, but do not use its Phase 1 scope literally when it conflicts with the Kiro v4 MVP specs.

> **Document status:** spec (what & why), not design (how). Technology, infrastructure, and library choices live in the companion design doc, which consumes this spec as input.
> **Audience:** the builder (Naved), future collaborators, portfolio reviewers.
> **Goal of the project:** a portfolio-grade capoeira webapp demonstrating software engineering, applied ML, and domain usefulness.

---

## 1. Vision

A web app that takes a capoeira practitioner's messy, shorthand notes from class — the kind scribbled during water breaks — and renders the described sequence as a synchronized, multi-angle, in-motion animation of one or two capoeiristas playing, set to the proper berimbau rhythm. Users iterate on prompts until the rendering matches what they learned, save sequences to a personal library they build up over time, and export finalized clips to share. The software captures, replays, and eventually analyzes capoeira games in the vocabulary, rhythm, and style of the user's own school.

### What makes it distinctive

- **Multi-angle simultaneous playback.** Every rendering shows multiple fixed camera views at once, including angles capoeiristas almost never see — like the overhead view of a jogo, which makes footwork and spatial dynamics visible for the first time.
- **Rhythm is core, not decoration.** The app plays the toque. Ginga steps on the beat. Moves land where they should. Without this, capoeira animation is meaningless.
- **Native to the user's school.** The vocabulary, move definitions, and terminology belong to the user's lineage. A *parafuso* in one school is a different move than a *parafuso* in another, and the app respects that.
- **Iteration-first UX.** Parsing is never final. Every sequence is editable chip by chip, and corrections improve the parser over time without formal retraining.
- **Unix composability.** The entire system is built as a toolkit of small programs that compose. The UI is a presentation layer over a scriptable, headless core.
- **Pedagogical affordances over cinematic realism.** Educational scope. Clarity of movement wins over visual polish.

---

## 2. Audience and use cases

The primary user is the builder: a practicing capoeirista who wants to capture sequences taught in class before memory fades, review them later, and analyze movement from angles not available in ordinary video. Secondary users are capoeiristas from the same school — or schools willing to adopt similar ontology — who want the same workflow for their own practice.

### Core use cases

- **Capture after class:** user scribbles a sequencia during a break, later types it into the app, iterates until the rendering matches what the instructor showed, saves it tagged and named.
- **Review before class:** user pulls up a saved sequence, plays it across the view grid, watches specific angles to drill timing or form, and in the sound phase hears the toque with it.
- **Share a sequence:** user exports a finalized sequence as a clip (video or gif) with their chosen views and layout; Phase 1 exports visual clips and may use a minimal drum cue during playback, and Phase 2 adds synchronized sound export.
- **Analyze your own game** *(later phase):* user uploads a video of their roda, sees it reconstructed in the animation engine across all angles including angles the real camera never had.

### Out of scope

- Real-time motion tracking from a live camera.
- Realistic 3D character rendering aiming at cinematic quality.
- Competition judging or scoring tools.
- General fitness or choreography beyond capoeira.

---

## 3. Guiding principles

These principles are load-bearing. Every decision in the rest of this document derives from them; every decision in the design doc must respect them.

1. **Core domain comes first.** The capoeira ontology, motion data schema, rhythm engine, and playback engine are the load-bearing abstractions. Everything else sits on top of them. Build the core before the frills.
2. **Stable interfaces, swappable implementations.** Components communicate through fixed data contracts. Any component can be rewritten without touching its neighbors.
3. **ML is additive, not foundational.** The product works without ML as a pure engine driven by hand-authored data. ML layers (prompt parsing, stylized rendering, video-to-sequence) plug in as enhancements. Turning off any ML component should leave a working product behind it.
4. **Iteration is a first-class UX primitive.** Users arrive with imprecise input. Parsing produces editable output. Every correction is preserved as signal. The app is never "done parsing" after one pass.
5. **School-specific vocabulary, with room to fork.** The ontology is authored for one school first. Cross-school variants, renamings, and definitional disagreements are modeled explicitly rather than flattened. Other schools can fork the vocabulary without forking the code.
6. **Rhythm timing is not optional.** Animation without beat/toque timing is not capoeira. Phase 1 ships the rhythm engine, toque metadata, BeatClock, visual beat indicators, and optionally a minimal drum cue so movement lands correctly. Phase 2 ships serviceable synchronized sound and audio-bearing export. Authentic berimbau/bateria samples and playful alternate palettes can arrive later. The product may have only a tiny sound sketch in Phase 1, but it is never rhythmless.
7. **Local-first, portable.** Phase 1 runs entirely on the user's machine with no cloud dependency. Deployability to a public host is a property preserved by the architecture, not a first-phase goal. Portability means every swappable integration point is abstracted behind a clean boundary from day one.
8. **Authoring time is the real bottleneck.** The rate at which the move library grows determines the rate at which the app becomes useful. Invest in authoring tooling early and treat it as a first-class product surface.
9. **Designed-in-but-deferred.** Later phases' requirements shape Phase 1's data model and interfaces. Shortcuts that would require rewrites to support later phases are rejected in favor of minor upfront investments that preserve optionality.
10. **Unix composability.** Every product capability is a small program that does one thing well, reads structured input, writes structured output, and composes with others via pipes and files. The UI is a presentation layer over this toolkit, not a replacement for it. Consequences: every feature is scriptable from a shell; every feature is headlessly testable; every feature is automatable in batch; the UI never exposes behavior the tools cannot perform. A power user can chain commands to do things the UI never exposed; a reviewer can see the primitives and the polish side by side.

---

## 4. System overview

The application is composed of a small number of logical components with clear responsibilities.

### 4.1 Components

**Ontology.** The curated, versioned, school-specific vocabulary of every move and pose the app knows about. Contains canonical IDs, aliases (including every observed spelling and phonetic variant), categories, style tags, descriptions, and school-specific notes where meaning diverges from other lineages. Ontology coverage is broader than animation coverage — unrecognized-but-known moves render as placeholders with a flag rather than silent failures.

**Motion engine.** The core. Given a sequence, produces a time-indexed stream of 3D skeleton poses for each player. Handles keyframe interpolation, bone-length enforcement, multi-player timing synchronization, tempo scaling, and camera projection into each of the required views. Pure in the functional sense: same input in, same output out. No side effects, no network, no DOM.

**Rhythm engine.** Owns the toque catalog, the clock, and the beat and accent event stream. Pure data and time math. Emits events for downbeat, subdivision, accent, and bar boundary. Knows what "Angola at 50 BPM" means versus "São Bento Grande Regional at 80 BPM." Sequences derive wall-clock timing from the rhythm engine; animation syncs to its events; the audio layer plays against its clock.

**Audio layer.** Produces the sound in Phase 2. Takes the rhythm engine's beat events and a chosen sound palette and emits synchronized audio for interactive playback and for inclusion in exported clips. Backend is pluggable — synthesized sounds first, real recordings or alternate sound packs later — without changes to the rhythm engine or the rest of the system.

**Renderer(s).** Given a projected pose and a view configuration, produce a frame. Phase 1 uses a flat vector renderer. Later phases add a stylized renderer that can apply visual styles (comic, Carybé, Bimba) to the output. Multiple renderers coexist: the interactive grid uses the fast vector renderer; the export-to-polished-video path uses the stylized one when enabled.

**View grid.** The UI surface where renderings play. Solo mode shows a row of views (mirror / over-shoulder / side). Jogo mode shows a 2x2 grid (side / overhead / P1 over-shoulder / P2 over-shoulder). All views are synchronized to the rhythm engine's clock and play the same sequence from different camera angles simultaneously.

**Parser.** Transforms the user's freeform prompt into a structured, validated sequence. Returns move IDs from the ontology, inferred modifiers, player assignments, confidence scores, alternatives for ambiguous moves, and preserved freeform annotations. The underlying language model is pluggable: swappable between local and hosted, OSS and proprietary, without changes elsewhere.

**Sequence editor.** The UI for iterating on a parse. Chip-based representation of moves, drag to reorder, click to swap or modify, alternative suggestions surfaced, original prompt preserved alongside the parsed structure. Every edit is local and reversible.

**Sequence library (personal management layer).** A user's saved sequences with names, tags, personal notes, source prompts, and edit history. Searchable, filterable, organizable. This is the retention layer of the product: users build up their own corpus over time.

**Exporter.** Takes a finalized sequence, a user-chosen set of views, a user-chosen grid arrangement, and a target format, and produces a downloadable clip. Phase 1 exports visual clips/GIFs; these may be silent even if interactive playback has a minimal drum cue. Phase 2 adds synchronized audio. Composable via the command toolkit first; the export UI is a thin layer over the same command surface.

**Authoring tool.** A separate internal workflow for building the pose and move library itself. Loads reference video, shows pose-estimation as a starting keyframe, allows hand-correction of joint positions, saves moves into the library with full metadata. The workshop behind the product — where animations come from. Used primarily by the builder in Phase 1; exposable to power users in later phases.

**Playback engine.** Drives everything time-based for the UI: play / pause / scrub, subscriber notifications, mode toggles. Takes its beat clock from the rhythm engine and its motion data from the motion engine. Subscribers (renderers, timeline UI, chip list, and Phase 2 audio layer) update in lockstep.

### 4.2 Data flow

```
  ┌───────────────┐
  │ User prompt   │  free-form, messy, Portuguese/English mixed
  └───────┬───────┘
          │
          ▼
  ┌───────────────┐      ┌──────────────┐
  │    Parser     │◀─────│  Ontology    │  aliases, modifiers, school vocab
  └───────┬───────┘      └──────────────┘
          │  structured sequence (with confidence + alternatives)
          ▼
  ┌───────────────┐
  │ Sequence      │  user iterates: swap, reorder, modify, annotate
  │ editor        │
  └───────┬───────┘
          │  finalized sequence
          ▼
  ┌─────────────────────────────┐      ┌──────────────┐
  │ Motion engine ◀── Rhythm    │◀─────│ Move library │
  │                  engine     │      └──────────────┘
  │                  ↓          │
  │                  Audio layer│
  └───────┬─────────────────────┘
          │  3D pose stream per player, beat events; audio in Phase 2
          ▼
  ┌───────────────┐
  │ Playback      │  single clock from rhythm engine
  │ engine        │
  └───────┬───────┘
          │  pose-at-time; audio in Phase 2
          ▼
  ┌───────────────┐            ┌───────────────────┐
  │ View grid     │───export──▶│ Exporter          │──▶ visual clip; audio in Phase 2
  └───────┬───────┘            └───────────────────┘
          │
          ▼
  ┌───────────────┐
  │ User saves    │──▶  Library (local storage in Phase 1)
  └───────────────┘
```

### 4.3 Interaction between players in jogo mode

Two players' moves overlap in time. A defender's *esquiva* must begin *during* the attacker's kick, not after it. The data model encodes this via *interaction metadata* on moves (threat windows, threat joint, typical responses) and *sync blocks* on sequences (defender's move starts at phase 0.45 of attacker's move). The motion engine resolves these into absolute timestamps against the rhythm engine's clock; the playback engine enforces the timeline; the view grid shows the result. This timing relationship is load-bearing for capoeira authenticity and is not simplified away.

---

## 5. The view system

Multi-angle synchronized playback is central to the product. The view system is a core pedagogical feature.

### 5.1 Solo mode (one player, for drilling and floreio)

Three views in a horizontal row, all playing the same motion in lockstep:

- **Mirror (front):** player faces the camera as if looking in a dance studio mirror. Used for direct mimicry while drilling.
- **Over-the-shoulder (third-person):** camera sits behind and slightly above the player, looking the same direction they face. Matches the "GTA main character" perspective. Used for follow-along practice.
- **Side profile:** 2D side angle. Shows full trajectory of kicks, *aús*, *macacos*. Used for form and extension.

### 5.2 Jogo mode (two players, for game analysis)

Four views in a 2x2 grid, all synchronized and playing simultaneously:

- **Side profile (top-left):** the classic roda angle, anchor view.
- **Overhead (top-right):** bird's-eye view of the floor. Shows footwork patterns, spatial dynamics, who's circling whom. *This view is the single most distinctive feature of the product for jogo analysis because real-world video almost never captures it.*
- **Over-the-shoulder, Player 1 (bottom-left):** third-person as P1. Teaches attack reads and defensive timing from P1's perspective.
- **Over-the-shoulder, Player 2 (bottom-right):** same, for P2.

### 5.3 Why multiple fixed views, not a rotatable 3D camera

A learning tool cannot afford to let users get lost navigating a scene. Fixed, purposeful angles teach specific things. Overhead teaches spatial dynamics; side teaches biomechanics; over-the-shoulder teaches timing from a player's POV. A free-flying camera teaches nothing in particular.

### 5.4 View system implications for the data model

All views render from the same underlying data, so skeleton poses must be stored in 3D. Each view is a projection of that 3D data. Storing 2D poses would force re-authoring every move per view and is rejected. This is a Phase 1 commitment whose value compounds through every later phase.

---

## 6. Rhythm and music

Rhythm is the core of capoeira. An animation that doesn't step on the beat isn't capoeira — it's choreography. This section describes the rhythm engine, the toque catalog, the audio layer, and how they relate to the rest of the system.

### 6.1 The rhythm engine (silent, pure, load-bearing)

The rhythm engine owns the toque catalog and the clock. Given a sequence with a chosen toque and tempo, it produces:

- An absolute timeline in wall-clock time.
- A stream of beat events (downbeat, subdivision, accent, end-of-bar) with precise timestamps.
- A way to translate phase fractions within a move (0.0 to 1.0) into absolute times by anchoring them to beats.

The rhythm engine has no audio. It's sheet music. Everything else in the system — animation timing, move sync blocks, optional Phase 1 drum cue, Phase 2 audio playback, export timing — reads its clock or listens to its events. This separation is what lets Phase 1 ship graphics-first with a tiny sound sketch if useful, and Phase 2 or post-MVP sound packs add synthesized, recorded, or experimental audio without touching animation or logic code.

### 6.2 The toque catalog

The catalog is versioned, school-aware content. Each toque is structured data, not just a name:

- Identity: canonical ID, display name, associated lineage (Regional / Angola / Contemporânea / all).
- Tempo: a range with a default (Regional São Bento Grande 70–90 BPM, default 80).
- Meter and accent pattern: the rhythmic structure of the toque.
- Instrument patterns: what each instrument plays, as a loopable pattern in a notation the audio layer understands. Per-instrument, per-toque.
- Context: what game or energy level this toque calls for; cultural notes.

**Phase 1 toque set:** the four most foundational, authored first for timing, accent, and visual beat behavior. Phase 2 completes the per-instrument sound patterns required for audible playback.

- *São Bento Grande Regional* (fast Regional)
- *Angola*
- *São Bento Pequeno* or another foundational Regional toque
- *Iúna*

The catalog is authored by the builder as a capoeirista who knows these. It is content, not code. Schema validation treats it like any other first-class data.

### 6.3 The audio layer

Drum sounds are the deepest domain concern. Phase 2 sound is not decorative audio over animation; it is the audible domain layer that makes timing, drill feel, and practice context trustworthy.

The audio layer is a Phase 2 subsystem and the only part of the system that actually produces full sound. Phase 1 may have a minimal drum cue tied to the BeatClock, but that is deliberately a beat illustration, not the final sound design. The Phase 2 audio layer takes beat events from the rhythm engine and a chosen sound palette, and emits synchronized audio in two contexts:

- **Interactive playback:** streamed to the user while they watch the view grid. Mutable per instrument. Scrubbing rewinds audio and animation together.
- **Export:** rendered as an audio track synchronized to the exported video clip, muxed into the final file.

**Phase 2 backend: synthesis / sound palette.** Procedurally generated berimbau + atabaque + pandeiro is the fastest path to audible playback without waiting on content sourcing. A berimbau has three distinguishable pitches (*dobrão*, *solta*, *presa*) plus a characteristic buzz and the caxixi rattle — approachable with basic audio primitives. Atabaque and pandeiro are more nuanced but tractable at adequate-not-perfect fidelity. The bar is usefulness and domain truth, not final acoustic authenticity.

**Later backends: recorded and alternate palettes.** When recordings become available — the builder's own rodas, licensed recordings, or commissioned tracks — the audio layer swaps its backend. The same seam can also support deliberately nontraditional palettes such as techno or other training modes. The rhythm engine and the rest of the system do not change.

**Humanization is deferred.** Phase 1 ships strict visual beat timing. Phase 2 ships strict audible playback first. Swing, accent-strength variation, and human micro-timing are later concerns. The data model leaves room for them on the toque entries.

### 6.4 Instrument set

Phase 2 ships with the canonical three as named sound sources: berimbau, atabaque, and pandeiro, with caxixi represented as part of the berimbau texture where useful. If the first implementation needs to prioritize, atabaque/drum timing comes first, then berimbau-leading sequence/jogo playback, then pandeiro texture. Each active sound source is mutable in the UI, has volume control, and can contribute to exported clip audio. Additional instruments (reco-reco, agogô) and nontraditional palettes are later additions.

### 6.5 Audio in exported clips

Phase 1 exported clips are visual artifacts matching the sequence's toque and tempo through frame timing and visual beat indicators; they may omit the optional drum cue. Phase 2 exported clips include synchronized audio matching the sequence's toque and tempo. The Phase 2 export pipeline muxes audio into the video container (and for gif exports, the audio becomes a separate file offered alongside, since gifs don't carry audio).

### 6.6 Deferred rhythm concerns (designed-in, not built-in)

The following are non-goals for the two-phase MVP unless explicitly promoted, but the data model accommodates them so later phases don't require rewrites:

- **Chamadas.** A sequence may contain tempo changes mid-stream — a chamada slows everything, then the players resume. Phase 1 sequences have a single tempo; the schema supports a list of tempo change points for later.
- **Toque transitions.** A roda sometimes shifts toques mid-game. Same mechanism — schema-supported, not Phase 1 implemented.
- **Corridos and ladainhas.** The sung layer of capoeira. Orthogonal to the rhythm engine. Possibly a Phase 2+ concern depending on content availability.

---

## 7. The composable toolkit

The system is designed as a collection of small programs that do one thing well, consistent with the Unix composability principle. The UI is a presentation layer over this toolkit. Each tool reads structured input and writes structured output in the same schema the rest of the system uses. Tools compose via pipes and files. Everything the UI does can be done from a shell, and many things a shell can do are never exposed in the UI.

### 7.1 The toolkit, illustratively

What follows is the *shape* of the toolkit, not a final command list. Names and flags are illustrative; the design doc commits to specifics.

- A tool that takes a freeform prompt and emits a structured sequence (with confidence, alternatives, unresolved spans).
- A tool that takes a structured sequence and applies an edit (swap a move, change a modifier, insert, delete, retime).
- A tool that validates a sequence, move, pose, or toque file against the schema.
- A tool that takes a sequence and a move library and emits the time-indexed skeleton stream for each player, anchored to the rhythm engine's clock.
- A tool that takes a toque and a tempo and emits a beat-event timeline.
- A Phase 2 tool that takes beat events and an instrument set and emits an audio track.
- A tool that takes a skeleton stream, a view configuration, and a style, and emits rendered frames.
- A tool that composes rendered view-frames into a user-specified grid layout.
- A tool that takes rendered frames, and in Phase 2 an audio track, and emits a clip in a chosen format (webm, mp4, gif, etc.).
- A tool that loads a sequence from the library, or saves one to it.
- A tool that runs the parser eval harness against labeled examples and reports precision / recall / regressions.
- A tool that ingests reference video and emits pose-estimation keyframes (Phase 3+).

### 7.2 Example compositions

Because these are plain commands, real workflows look like:

- *Parse, iterate, render, export:* prompt → parser → editor rounds → motion + rhythm timing → render per view → grid compose → visual clip. In Phase 2, add audio generation + mux.
- *Batch regenerate library after a schema change:* list library → for each sequence → validate → re-render → save alongside old version.
- *Evaluate a parser prompt change:* for each labeled example → parser → diff against expected → aggregate.
- *Export only the overhead view of every jogo sequence tagged "drill":* filter library → for each → render overhead only → write to folder. In Phase 2, mux audio.
- *Preview a toque:* toque + tempo → beat events → visual metronome in Phase 1; audio layer → headphones in Phase 2. No sequence needed.

None of these workflows require UI changes to exist. They exist the moment the toolkit exists.

### 7.3 Why this matters for this project

- **Testability under AI-assisted coding.** Composable commands with structured I/O are the easiest thing to regression-test. LLM-written code produces subtle errors; catching them demands easy automation. This principle makes automation free.
- **The authoring tool and the app share a core.** The builder will spend enormous time in the authoring workflow. If that workflow is built on the same command surface the user-facing app uses, every authoring improvement improves the app, and vice versa.
- **Portfolio legibility.** The toolkit itself is a demonstration of engineering taste. A reviewer can read the command list and understand the whole architecture before opening any UI code.

---

## 8. Domain model

The data model is the contract between components. Five kinds of content files form the domain.

### 8.1 Pose

A static skeleton snapshot: the position of every joint at a moment in time. Poses are reusable vocabulary — e.g. `ginga_base_left`, `cocorinha`, `bananeira`. Named, stored once, referenced many times. Joints are 3D positions in a hip-centered, body-normalized coordinate system. The joint set is a standard 17-joint skeleton compatible with common pose-estimation pipelines for later-phase compatibility.

### 8.2 Move

A short sequence of keyframes representing a single named action — *meia lua de frente*, *armada*, *aú*, *parafuso*. Keyframes may reference poses from the pose library or specify joint positions inline for distinctive moments. Each move carries:

- Identity: canonical ID, display names (per-language, per-school), aliases (all observed spellings and variants).
- Classification: category (ataque, esquiva, floreio, ginga, queda, transição, etc.), style tags (which styles feature this move).
- Kinematic metadata: duration in beats, entry pose, exit pose, easing between keyframes.
- Interaction metadata: when in the move an opponent is in danger (threat window, threat joint, threat direction, typical defensive responses).
- School-specific notes: when this move's meaning diverges from other lineages.

Moves reference beats, not seconds. Absolute duration derives from the sequence's tempo via the rhythm engine.

### 8.3 Toque

A rhythmic pattern: meter, tempo range, per-instrument patterns, cultural context. See Section 6.2. Toques are first-class data, versioned and validated like any other schema type.

### 8.4 Sequence

A playable script. Contains:

- Metadata: name, tags, personal notes, source prompt, style, mode (solo or jogo), timestamps.
- Rhythm: chosen toque, tempo (may default from the toque's default).
- Players: starting position and orientation for each.
- Script: an ordered list of per-player move invocations, optionally with repeat counts, offsets, and sync blocks that tie one player's move to a phase of another's.

Sequences are the unit of save, share, and playback.

### 8.5 Sequence library entry

The user-facing wrapping around a sequence: library metadata (name chosen by user, tags, free-form personal notes, edit history, source prompt, iteration count, created / updated timestamps). Phase 1 lives in local storage on the user's machine. Phase 2 may sync to a backend.

### 8.6 Why this shape

Four separations make the whole system work cleanly:

- **Poses as reusable vocabulary** prevents duplicating the ginga pose in every move file.
- **Moves independent of tempo** means one authored move serves Angola, Regional, and Contemporânea with metadata toggles.
- **Toques separate from sequences** means changing a sequence's toque is a metadata edit; all timing recomputes automatically.
- **Sequences independent of visual style** means the same saved game can render in any visual style without modification.

---

## 9. The capoeira-specific complications

These are the parts that generic motion or animation tools get wrong and that make this a domain-specific problem worth solving.

### 9.1 School-specific ontology

Move names, definitions, and stylistic priorities differ meaningfully between capoeira lineages. Examples (from the builder's school):

- *Parafuso* in this school is an acrobatic floreio: a handstand where the practitioner spins on their hands. In some other lineages *parafuso* refers to a spin kick.
- Spelling drift across classes is the norm, not the exception: *cebra / kebra / quebra* may all be the same move; *feint / fient / fenit / freche* are all the same modifier; *mia lua / mialua / mei lua* are all the same kick family.
- School-specific modifiers and transitions (*switch*, *opp*, *anti*, *same leg*, *rodado*, *over (show back)*) have precise meanings in the lineage but aren't universally recognized.

The ontology is authored for one school as the source of truth, with explicit aliases capturing observed spellings and explicit notes where meaning diverges from other lineages. Forking the ontology for a different school is a content operation, not a code change.

### 9.2 Messy real-world prompts

A representative sample of actual class notes (verbatim):

> *Mia lua esquiva gelato martelo. Armada-fient martelo (two types sliding the feet vs jumping into it). Jinha anti negativa 180 negativa negativa switch au (head) role all one way. Cebra fient fient.*

Observations:

- Roughly 80–150 unique tokens appear across a practitioner's active vocabulary. The parser ontology must cover this breadth even when the animation library covers less.
- Spelling drift is constant. Aliases must be generous and fuzzy-matching must be aggressive.
- Structure is freeform. Moves chain with spaces, commas, slashes, "or", parentheses, dashes. Some lines are sequences; others are annotations on previous lines; others are meta-comments.
- Modifiers are rich: *switch*, *opposite*, *fake*, *anti*, *forward / back*, *same leg / different leg*, *over*, *from X*, *2 types*, *maybe 2*, *3x*.
- Interaction grammar appears inline: *"Armada (and fall down to escape the gaunche kick) VS Esquiva lateral gaunche"* encodes a defender-vs-counter structure.
- Portuguese and English mix freely.

The parser must handle all of this. Exact matching is a non-starter; the parser must infer from context, suggest alternatives for ambiguity, and preserve annotations the user wrote.

### 9.3 Parser output is never final

Users iterate. The parser returns a best-effort structured sequence plus confidence, alternatives, and unresolved spans. The sequence editor lets the user correct every part of it. Corrections are recorded as signal. Over time the alias dictionary grows organically from real user corrections — a learning loop that requires no formal retraining.

### 9.4 Timing is rhythm

Capoeira is played to a beat set by the berimbau. Moves chain on beats, not clock time. Tempo varies dramatically by toque. The rhythm engine holds all this; the motion engine queries it. Changing a sequence's toque mid-replay should slow or speed the whole rendering — and in Phase 2 the audio — without re-authoring anything.

### 9.5 Interaction timing

A *esquiva* that starts after the kick is over isn't capoeira — it's a sparring drill. Defender moves must begin during attacker threat windows. The data model and playback engine both encode this. Generic animation engines that schedule animations sequentially will not produce recognizable capoeira.

---

## 10. Phasing

The project is staged so each phase is a complete product on its own. Shipping Phase 1 produces a usable tool. Each subsequent phase is a capability layer added on top without rewriting what came before.

### 10.1 Phase 1 — "It moves"

The smallest thing that demonstrates the concept end-to-end as a graphics-first product: parse → edit → visually play with optional drum cue → save/load → visual export.

**Domain content:**
- Ontology covering the full vocabulary of the builder's school (~100–150 move tokens with aliases).
- Move library: 10–15 hand-authored animated moves covering the most common ginga, ataques, esquivas, and a floreio or two.
- Pose library: the foundational poses those moves reference.
- Toque catalog: 4 canonical toques (São Bento Grande Regional, Angola, São Bento Pequeno or equivalent, Iúna) with meter, tempo ranges, accents, and visual beat events. Full per-instrument sound patterns are Phase 2.

**Rendering and views:**
- One rendering style: flat vector line-work, color-coded players, educational clarity.
- Solo view grid (mirror / over-shoulder / side) and jogo view grid (side / overhead / P1 OTS / P2 OTS), all synchronized.
- Style / tempo toggles that affect playback speed and posture via metadata (no separate rendering assets needed).

**Rhythm timing:**
- Rhythm engine with BeatClock and beat-event timeline.
- Visual beat indicators in playback so the user can see timing even before audible sound exists.
- Strict metronome timing (humanization designed-in but not enabled).
- Every exported clip is timed to the same BeatClock, but Phase 1 exports may omit the optional drum cue.

**Parser and editor:**
- Prompt parser returning editable structured sequences with confidence and alternatives.
- Sequence editor with chip-based iteration UX.
- Parser backend is pluggable via configuration; Phase 1 uses a local OSS model by default.
- Eval harness with a hand-labeled dataset from actual class notes.

**Library and export:**
- Personal sequence library with save, name, tag, retrieve, edit — stored locally on the user's machine.
- Exporter: downloadable visual clips of finalized sequences. User picks which views to include (checkboxes) and how to arrange them in the grid (defaults provided, reorderable). Exports in webm and animated gif formats first. Composable from the command toolkit first; the UI is a thin layer over it.

**Authoring tool (internal):**
- Loads reference video, shows pose-estimation-assisted keyframes, allows hand-correction, saves moves into the library.
- First-class product surface, not a dev convenience.

**Deployment:**
- Runs entirely locally on the user's machine. Composed of separate services managed by a container orchestrator. No cloud dependency. No user accounts. Offline-first.
- Every external integration point (parser LLM, any future storage backend, any future inference endpoint) sits behind a pluggable configuration so deploy-target changes don't require code changes.

**Success criterion:** the builder can type a sequencia they were just taught at class, visually play it to the right beat/toque timing across multiple angles within seconds with optional drum cue, iterate to correct any misreads, save it to their library, retrieve it a week later, and export a visual clip to share.

### 10.2 Phase 2 — "It sounds"

The sound layer turns the graphics MVP into a practice object with audible timing, without changing the timing spine. Drum sounds are the deepest domain concern: Phase 2 must make timing and drill feel trustworthy before it chases final acoustic authenticity. The Phase 2 bar is serviceable and useful, not museum-grade timbre.

- Audio layer with a swappable sound palette; minimum useful palette is atabaque/drum timing, then berimbau-leading sequence/jogo playback, then pandeiro texture as quality allows.
- Audio is on by default once Phase 2 is enabled, mutable per instrument.
- Drill mode emphasizes atabaque/drum; sequence/jogo mode lets berimbau lead the bateria when available.
- Scrub and playback keep audio-visual sync within tolerance.
- Exported video clips include synchronized audio; GIF exports can offer a separate audio file.
- Audio backend seam allows later real-sample replacement and experimental palettes, including techno, without changing the rhythm engine, playback engine, renderer, parser, or storage layer.

### 10.3 Phase 3 — "It's beautiful and sharable"

Style, fidelity, and distribution.

- LoRA-based stylized renderers as alternatives to the vector renderer: comic-strip educational, Carybé-inspired, Bimba-era sepia. Styles are a visual layer, not a data change.
- "Export as polished video" path uses the stylized renderer at non-real-time quality.
- Audio layer upgraded: real recorded berimbau + atabaque + pandeiro per toque, replacing synthesis at matching fidelity where authenticity matters; alternate palettes can coexist as user-selectable sound packs.
- Rhythm humanization enabled: swing, accent-strength variation, micro-timing.
- Expanded move library to ~30 animated moves.
- Additional instruments (reco-reco, agogô) if desired.
- Shareable rendered sequences: public URLs, embeddable views. Implies some hosted deployment — the specific deploy target is negotiated at the start of Phase 2 when Phase 1 has settled.
- Optional user accounts for saved libraries that follow you across devices.

### 10.4 Phase 4 — "It's a tool"

The authoring loop opens up and the content foundation deepens.

- Video upload as an authoring assist: paste a video, the app extracts pose skeletons and pre-populates keyframes for the user to clean up. Dramatically speeds up move authoring.
- Additional schools' vocabularies become forkable content, not hardcoded assumptions.
- Personal move libraries — users can author their own move variants.
- Move classifier for suggesting ontology IDs from extracted skeletons.
- Corridos and ladainhas (sung layer) as an optional audio track if content is sourceable.

### 10.5 Phase 5 — "It's a mirror"

The full video-in, rendered-game-out loop. Any capoeira video becomes a fully playable sequence rendered across all four views, editable, shareable, classifiable by style, exportable in any visual style, with audio.

**Stages in the pipeline:**
1. Shot detection — isolate the time ranges where a roda is actually happening.
2. Pose extraction — 3D skeletons per player per frame.
3. Player tracking — stable P1 / P2 identity across the video despite position swaps, occlusion, and cross-over.
4. Skeleton cleanup — temporal smoothing, bone-length normalization, occlusion interpolation.
5. Move segmentation — locate "a move is happening here" windows against the ginga baseline.
6. Move classification — predict ontology move IDs, surfacing top-K alternatives.
7. Style and toque detection — from tempo, ginga height, move distribution, and berimbau audio.
8. Tempo extraction — from audio or skeleton rhythm.
9. Assembly — emit a Sequence in the same schema as Phase 1.

**Scope discipline:** Phase 4 is large enough to sub-phase.
- 4a: upload → skeleton playback in the grid (no classification yet — you see your game as stick figures from four angles, with audio reconstructed from detected toque).
- 4b: classification + editable sequence — chips appear, users correct them.
- 4c: style / toque detection + style-swap replay (watch your Regional game rendered in Angola tempo as a teaching contrast).

**Why Phase 4 is only feasible given Phase 1's discipline:** every pipeline stage writes into the same Sequence schema Phase 1 established. No new playback engine, no new rhythm engine, no new renderer, no new UI. The full cost of Phase 4 is in the pipeline; the consumption side is free because Phase 1 paid for it up front.

---

## 11. Cross-cutting concerns

Properties the system must have across all phases.

### 11.1 Correctness

The motion system is pure. Given the same sequence, move library, and toque, playback produces identical poses and identical audio timing every time. Tests exist at every layer: schema validators, keyframe interpolation, rhythm engine math, camera projection, sequencer timing, audio synchronization, end-to-end sequence playback. Property-based tests are expected for math-heavy pieces — AI-assisted code production increases the importance of exhaustive automated checking, not decreases it.

### 11.2 Parser quality

A labeled eval set of representative messy prompts exists from day one. Every prompt change, model change, or alias addition is tested against it. Precision, recall, and confidence calibration are tracked. The eval set grows organically as users correct real parses.

### 11.3 Pluggability

Any external integration — the parser's language model, the audio layer's backend, any future storage backend, any future inference endpoint — sits behind an interface that accepts configuration from the environment. Swapping the underlying provider is a configuration change, not a code change.

### 11.4 Schema evolution

The core domain schemas (Pose, Move, Toque, Sequence, Library entry) will grow over time. Every change is versioned. Migrations for existing saved content are a first-class concern, not a panic at deploy time.

### 11.5 Observability of failure

When parsing fails or produces low confidence, the user sees it. When a move in the ontology has no animation yet, the chip says so plainly rather than silently substituting something wrong. When a toque's audio pattern is incomplete, the audio layer warns rather than playing silence. When pose extraction (Phase 3+) is uncertain about a window, that window is flagged. Silent averaging or "close enough" behavior erodes capoeirista trust and is rejected.

### 11.6 Authoring tooling as first-class

The authoring tool is not a dev convenience. It's a product surface. Its ergonomics directly determine how fast the move library can grow. Pose-estimation-assisted keyframe suggestion is expected to reduce per-move authoring time from hours to minutes.

### 11.7 Iteration as data

Every parse-then-correct cycle is implicitly training data. Saved sequences retain original prompts and edit history. Corrections map directly to alias dictionary entries, eval examples, or (eventually, optionally) fine-tuning data. The system is designed so this data accumulates naturally as a byproduct of normal use.

### 11.8 Composability as testability

The Unix composability principle is not aesthetic. It is the testing strategy. Every command reads structured input and writes structured output, so every command is unit-testable in isolation, integration-testable in composition, and regression-testable via golden-output comparison. Under AI-assisted coding, this testability is non-negotiable.

---

## 12. What this project is a portfolio of

The project is a pet portfolio piece demonstrating three distinct things at once:

- **Software engineering.** A domain-driven data model, clean interface separation between core engine and surrounding components, a synchronized multi-view animation system with a real rhythm engine and audio layer, a Unix-composable toolkit, a custom authoring tool with real-time video-to-keyframe workflow, and a portable local-first architecture preserving deploy optionality.
- **Applied ML.** Structured LLM output against a constrained custom ontology (Phase 1); sound-palette scheduling against a cultural rhythm vocabulary (Phase 2); fine-tuned generative models for stylized rendering (later phase); pose estimation and sequence classification on a domain where off-the-shelf tools fail (later phase); a full video-understanding pipeline that ingests in-the-wild footage and produces structured playable output (later phase).
- **Usefulness.** A tool a capoeirista actually uses for lesson planning, memorization, sequence sharing, and game analysis. The overhead view for jogo analysis is a teaching affordance regular video cannot provide. Rhythm and audio integration make it genuine, not sterile. The school-specific ontology makes it genuinely yours, not a generic tool.

Each phase is a complete product and a self-contained portfolio story. Phase 1 alone is a shippable, demonstrable piece of work. Later phases compound the narrative rather than replacing it.

---

## 13. Negotiated decisions recorded in this spec

Every product-level decision reached during spec negotiation, captured in the order they were settled. Design-level decisions (language, infrastructure, specific libraries) belong in the design doc, which consumes this spec as input.

| # | Decision | Value |
|---|---|---|
| 1 | Project scope | Pet portfolio project demonstrating SWE + ML + usefulness |
| 2 | Primary deliverable aesthetic | Educational scope, not cinematic |
| 3 | Rendering medium | In-motion animation, not static comic-strip panels |
| 4 | View strategy | Multiple synchronized fixed camera views, not a free-flying 3D camera |
| 5 | Solo mode views | Mirror, over-the-shoulder, side profile |
| 6 | Jogo mode views | Side profile, overhead, P1 over-shoulder, P2 over-shoulder |
| 7 | Jogo view layout | All four views simultaneous in a 2x2 grid |
| 8 | Camera terminology clarified | "GTA main character" = over-the-shoulder third-person (distinct from overhead / top-down) |
| 9 | Motion data representation | 3D joint positions (required for multi-view projection) |
| 10 | Move rhythm unit | Beats, not seconds; tempo derives wall-clock time |
| 11 | Player interaction timing | First-class via threat windows and sync blocks |
| 12 | Ontology scope | School-specific, authored for the builder's lineage first |
| 13 | Ontology breadth | Full school vocabulary (~100–150 tokens) with aliases for spelling drift |
| 14 | Animation coverage | Decoupled from ontology; unrecognized-but-known moves render as flagged placeholders |
| 15 | Parser approach | Ontology-in-prompt + few-shot examples + structured output + eval harness; no fine-tuning in Phase 1 |
| 16 | Parser output structure | Move ID, modifiers, player, confidence, alternatives, preserved annotations |
| 17 | Parser iteration model | Every parse is editable chip-by-chip; corrections are recorded signal |
| 18 | Parser LLM plumbing | Pluggable via environment configuration; dev-time local, prod-time swappable |
| 19 | Parser LLM default | Local / OSS model in Phase 1; learning goal for the builder |
| 20 | Visual styles treatment | Pictorial / Carybé / Bimba etc. designed-in as a layered concern, deferred past Phase 1 |
| 21 | Style tags on moves | Present in the data model from Phase 1 for future use |
| 22 | Rhythm engine | Core, Phase 1, load-bearing; owns toque catalog and beat clock |
| 23 | Audio layer | Phase 2 sound layer; Phase 1 may include only a minimal optional drum cue, but drum sounds are the deepest domain concern |
| 24 | Audio backend | Synthesis-first for berimbau + atabaque + pandeiro; upgrade to recordings and alternate palettes later |
| 25 | Instrument set / palette | Phase 2 canonical three: berimbau + atabaque + pandeiro, with caxixi texture where useful; post-MVP authentic bateria and optional nontraditional palettes |
| 26 | Toque catalog for Phase 1 | 4 toques: São Bento Grande Regional, Angola, São Bento Pequeno (or equivalent), Iúna |
| 27 | Rhythm humanization | Designed-in, kept minimal / strict metronome for Phase 1 MVP |
| 28 | Deferred rhythm features | Chamadas, mid-sequence toque transitions, corridos / ladainhas — schema-accommodated but not Phase 1 |
| 29 | Deployment stance — Phase 1 | Local-first, runs fully on the user's machine, no cloud dependency, offline-first |
| 30 | Deployment stance — later phases | Portable by construction; production host negotiated when Phase 2 begins |
| 31 | Container architecture | Service-separated composition, visualizable, "actual software engineering" shape |
| 32 | Unix composability | Every capability is a small composable program; UI is a presentation layer over the toolkit |
| 33 | Management layer | Personal sequence library (save, name, tag, retrieve, edit) is a first-class product surface |
| 34 | Motion engine purity | Pure / functional core; rest of the stack can be impure as needed |
| 35 | Build order | Core engine first, with an early visible-demo checkpoint; abort path exists if the approach proves painful |
| 36 | Video-to-rendering feature | Phase 4, scoped into 4a / 4b / 4c sub-phases |
| 37 | Authoring tool | First-class product surface, not a dev convenience |
| 38 | AI-assisted coding | Heavy reliance on LLM coding assistance, which raises the bar on automated testing |
| 39 | Schema versioning and migration | First-class concern across all phases |
| 40 | Exporter — Phase 1 | Downloadable visual clips of finalized sequences; audio-bearing export is Phase 2 |
| 41 | Exporter — view selection | User picks which views to include (checkboxes) |
| 42 | Exporter — grid layout | User arranges grid (defaults provided, reorderable) |
| 43 | Exporter — formats | Both video (mp4) and animated gif |
| 44 | Exporter — composability | Built command-line-first; UI is a thin layer over the same command surface |

### Decisions deferred to the design doc

- Specific languages, frameworks, and libraries for each component.
- Exact container topology, build tooling, and CI/CD.
- Specific ML models and inference hosts for parsing, stylization, and pose extraction.
- Audio synthesis engine choice and pattern notation format.
- Database choices (if any), authentication (if needed), hosting specifics.
- Repository layout, codegen pipelines, and schema source-of-truth mechanics.

### Open product-level questions still to resolve

- Precise authoring-tool UX for pose editing — a UX pass belongs in a separate review once a working version exists.
- Toque transcription source — the builder and a berimbau-playing friend or mestre may need to collaborate on authoritative patterns when the authentic sound-pack work begins.
- Export format details beyond mp4 / gif — e.g. whether separate per-view video files are offered alongside the grid composite.
- Cross-school ontology forking workflow — content-level, not code-level, but needs a defined process before Phase 2 ships.
