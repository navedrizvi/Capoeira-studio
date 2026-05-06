# Superseded MVP Technical Design

> **Historical note:** This is the original MVP technical design. The current implementation source of truth is `../README.md` plus `../specs/README.md`; active architecture lives in `../specs/system-design.md`.
>
> **Key changes from this design:**
> - Backend: Python FastAPI → **TypeScript Hono**
> - Parser validation: Pydantic + Instructor → **zod**
> - Browser engines: Rust WASM → **TypeScript golden-tested against Rust CLI**
> - WASM: Built in MVP → **Deferred to Phase 4**
> - Docker: Required → **Optional (CI/Linux only)**
> - Schema chain: Rust → ts-rs → TS types (no Pydantic layer)
> - MVP staging: single audio-bearing MVP → **Phase 1 Graphics MVP with optional drum cue, then Phase 2 Sound MVP**
>
> **Do not use this document for implementation.** Use `../README.md` and `../specs/`.

---

# Capoeira Sequencia — MVP Technical Design (ORIGINAL — SUPERSEDED)

## 1. Purpose

This document translates the product spec into an MVP technical design. It focuses on how the Phase 1 system should be built: system boundaries, data flow, component responsibilities, stack choices, testing strategy, and the phased implementation approach.

This is the **MVP tech doc**, not the final long-term architecture for every later phase. The design intentionally preserves the roadmap in the product spec—stylized rendering, recorded audio, broader sharing, and video-to-sequence ingestion—without overbuilding those capabilities now.

## 2. Design goals

The technical design is driven by the following constraints from the product spec:

- **Strong core, flexible shell.** The motion/rhythm/sequence core must be stable enough to survive later phases without rewrites.
- **Local-first, offline-first MVP.** Phase 1 must run entirely on the user’s machine.
- **Composable toolkit.** Every core capability should exist as a headless program with structured input/output; the UI is a presentation layer over those primitives.
- **ML is additive.** Parsing improves the product but the system still has a coherent engine-first architecture.
- **Fastest reasonable path to MVP.** This doc optimizes for shipping the first complete product while preserving the important seams for later phases.

## 3. MVP scope in technical terms

Phase 1 must support:

- school-specific ontology and aliases
- structured sequence parsing from messy prompts
- editable parsed sequences
- deterministic motion/rhythm playback
- synchronized multi-view interactive rendering
- synthesized berimbau/atabaque/pandeiro audio
- local sequence library
- export to mp4 and gif
- command-line-first toolkit under the UI

Phase 1 does **not** need to implement:

- stylized renderer backends
- recorded audio backends
- user accounts / sync
- public sharing infrastructure
- video ingestion / pose extraction pipeline

## 4. Top-level architecture

The MVP runs as a local polyglot system with two runtime services and a shared toolkit layer.

### 4.1 Runtime shape

- **Web app**
  - React frontend
  - Canvas-based interactive renderer
  - Web Audio synthesis for playback
  - WASM bindings to the Rust core where appropriate

- **Backend service (Python)**
  - parser API
  - local library CRUD API
  - orchestration entrypoint for toolkit commands
  - environment-based provider configuration

- **Toolkit binaries / commands**
  - Rust CLIs for core engine operations
  - Python CLIs for parser/eval/library workflows
  - JSON over stdin/stdout
  - callable by backend or directly by the user

This design keeps the runtime simple while preserving the stronger architectural boundary where it actually matters: **schema contracts and CLI composition**, not premature localhost microservices.

## 5. Repository and workspace structure

The project uses a **single polyglot repo**.

### 5.1 Why

A single repo is the fastest MVP path and best supports:

- atomic commits across Rust, TypeScript, and Python
- one source tree for schema generation
- one clone / one setup story
- simpler refactors across component boundaries

### 5.2 Proposed layout

```text
capoeira/
├── Cargo.toml
├── package.json
├── pyproject.toml
├── justfile
├── docker-compose.yml
├── crates/
│   ├── motion-core/
│   ├── motion-wasm/
│   ├── schemagen/
│   ├── cli-motion/
│   ├── cli-rhythm/
│   ├── cli-validate/
│   └── cli-export-helpers/
├── packages/
│   └── web/
├── services/
│   └── backend/
├── content/
│   ├── ontology/
│   ├── moves/
│   ├── poses/
│   ├── toques/
│   └── audio/
├── library/
│   └── sequences/
└── docs/
    ├── spec.md
    └── tech-design-mvp.md
```

This exact layout can evolve, but the core commitment is: **one repo, three language workspaces, centralized content and schema flow**.

## 6. Schema strategy

### 6.1 Source of truth

**Rust types are the schema source of truth.**

The system defines core data contracts in Rust and generates:

- TypeScript types for frontend/tooling use
- JSON Schema artifacts for validation and cross-language consumption

### 6.2 Why this choice

This is the best MVP path because:

- the most important deterministic core already lives in Rust
- Rust structs + derives are easier to keep correct than hand-maintained schemas in three languages
- generated types reduce drift between engine, frontend, and backend

### 6.3 Codegen flow

- Rust structs derive `serde` traits
- `schemars` generates JSON Schema
- `ts-rs` generates TypeScript definitions
- generated artifacts are used by the web app and backend validation layer

### 6.4 Schema versioning

All core content schemas must be versioned from the beginning:

- `Pose`
- `Move`
- `Toque`
- `Sequence`
- `LibraryEntry`

Migration support is part of the design, even if early MVP migrations are small.

## 7. Core engine design

## 7.1 Rust motion core

The deterministic core lives in Rust and is designed as a pure library.

Responsibilities:

- move keyframe resolution
- pose interpolation
- beat-relative timing resolution
- multi-player synchronization
- projection-ready pose stream generation
- camera/view transformations
- invariant enforcement where possible

### 7.2 Why Rust

Rust is the right fit for the load-bearing pieces because they are:

- deterministic
- math-heavy
- correctness-sensitive
- shared between interactive playback and headless tooling

### 7.3 WASM boundary

A thin WASM layer exposes selected engine functionality to the web app. The WASM layer should remain a thin adapter, not a second home for business logic.

Likely exports:

- validate/normalize sequence input
- compute playback timeline
- emit projected pose stream slices or frame-ready data
- expose deterministic helpers used by the UI timeline

## 8. Rendering architecture

### 8.1 Phase 1 renderer choice

**Interactive Phase 1 rendering uses Canvas.**

### 8.2 Why Canvas

Canvas is the best fit for the product roadmap because it supports:

- smooth multi-view redraw
- synchronized 3–4 view playback
- easier frame capture/export workflows
- fewer DOM assumptions leaking into renderer design
- a cleaner path to later alternate renderers

SVG would be more DOM-friendly, but it is a weaker fit for the high-frequency, multi-view playback and export-heavy nature of this product.

### 8.3 Renderer contract

The architecture must not treat Canvas as the deep abstraction. The deeper commitment is a **renderer interface**.

Renderer input:

- projected pose stream
- player/style metadata
- view configuration
- frame time or timeline position

Renderer output:

- frame draw to target surface
- or headless frame emission for export pipeline

This preserves the Phase 2 path for alternate renderers while keeping Phase 1 implementation simple.

### 8.4 UI overlays

Labels, controls, selections, and timeline UI should remain in normal React/HTML where practical. Canvas should be used for the animated educational drawing surface.

## 9. Rhythm and audio architecture

### 9.1 Rhythm core

The rhythm engine is part of the deterministic system and should live alongside the motion core in Rust.

Responsibilities:

- toque catalog interpretation
- beat clock generation
- subdivision and accent events
- bar timing
- translation of beat-relative move durations into absolute time

### 9.2 Audio backend for MVP

**Superseded:** the current spec pack replaces this with Phase 1 Graphics MVP plus optional minimal drum cue, followed by Phase 2 Sound MVP.

### 9.3 Why Web Audio

This is the fastest correct MVP path because it provides:

- accurate local playback scheduling
- zero extra infrastructure
- clean integration with interactive scrubbing/playback
- an easy offline render path via `OfflineAudioContext`

### 9.4 Toque notation

Toque patterns are stored as **plain JSON event lists**, per instrument.

Example shape:

```json
{
  "id": "sao_bento_grande_regional",
  "meter": { "beats_per_bar": 4, "subdivisions": 4 },
  "tempo": { "min": 70, "default": 80, "max": 90 },
  "instruments": {
    "berimbau": {
      "bar_length": 2,
      "events": [
        { "beat": 0.0, "note": "dobrao", "accent": true },
        { "beat": 0.5, "note": "solta" }
      ]
    }
  }
}
```

This is readable, diffable, extensible, and schema-validatable.

### 9.5 Audio seam

The MVP design must define an **audio backend interface** so later recorded-audio backends can replace synthesis without changing rhythm logic or sequence semantics.

## 10. Parser architecture

### 10.1 Language and service

The parser is implemented in **Python** inside the backend service.

### 10.2 Why Python

Python is the best Phase 1 choice because:

- parser work is prompt-iteration heavy
- LLM tooling is strongest there
- the future video/pose pipeline will likely need Python anyway
- eval workflows are easier to build quickly

### 10.3 Structured output

The parser uses **`instructor`** with Pydantic models for structured outputs.

This provides:

- fast schema-driven iteration
- retry-on-invalid-output behavior
- compatibility with multiple providers
- a strong fit for the already chosen Python stack

### 10.4 Local model runtime

The default Phase 1 local model runtime is **Ollama**.

The backend must still present a provider-agnostic interface so the runtime can later swap to another local or hosted option without architectural change.

### 10.5 Parser responsibilities

- normalize messy prompt text
- map aliases and fuzzy spellings toward ontology candidates
- emit structured sequence drafts
- preserve unresolved spans and annotations
- return confidence and alternatives
- support eval-harness comparison against labeled examples

The parser is not the source of truth for ontology or sequencing rules; it is an enhancement layer over those contracts.

## 11. Library and storage design

### 11.1 Storage choice

Phase 1 uses **flat JSON files on disk** for the sequence library, exposed through the Python backend.

### 11.2 Why

This fits the product principles better than IndexedDB because it preserves:

- portability
- inspectability
- shell-level composability
- easier backup/versioning
- compatibility with CLI workflows

### 11.3 Shape

Each saved sequence/library entry is stored as a file, likely one file per entry or a small directory structure keyed by ID.

Example:

```text
library/
└── sequences/
    ├── 2026-04-19-armada-esquiva-001.json
    └── 2026-04-19-jogo-drill-002.json
```

### 11.4 Backend responsibilities

The Python backend provides:

- list/search/filter library entries
- save/update/delete entries
- import/export of library files
- validation before persistence

## 12. Toolkit and CLI design

### 12.1 Toolkit strategy

The toolkit is **per-language**, not artificially unified.

- Rust CLIs for engine-heavy deterministic operations
- Python CLIs for parser/eval/library workflows
- consistent JSON contracts across them

### 12.2 Why

This is the fastest MVP path while still honoring the composability principle. Forcing a single language or a premature CLI meta-framework would slow delivery and give little architectural value.

### 12.3 CLI conventions

All toolkit commands should follow consistent conventions:

- JSON input from file or stdin
- JSON output to stdout
- stable exit codes
- machine-readable errors
- optional pretty output for humans
- no hidden behavior unavailable to the UI

### 12.4 Likely command families

Rust:

- `validate`
- `timeline`
- `project`
- `render-plan`
- `export-plan`

Python:

- `parse`
- `eval-parse`
- `library-list`
- `library-save`
- `library-export`

A thin unified wrapper can be added later if helpful, but it is not required for MVP.

## 13. Backend service design

The backend is a single Python service for MVP.

### 13.1 Responsibilities

- parser API
- local library API
- orchestrate toolkit subprocess calls when needed
- expose import/export endpoints
- own environment/config management for local model providers

### 13.2 Why one backend

This keeps runtime complexity low while leaving real boundaries in the places that matter:

- file/schema contracts
- CLI/tool boundaries
- renderer/audio/backend interfaces

If Phase 2 later requires a separate worker/export service, the current design can split cleanly.

## 14. Export architecture

### 14.1 Encoding choice

The MVP export pipeline uses **local `ffmpeg`**.

### 14.2 Why

`ffmpeg` is the right boring choice for:

- mp4 generation
- gif generation
- audio/video muxing
- a CLI-first architecture
- later polished export workflows

`ffmpeg.wasm` is possible, but slower, heavier, and less aligned with the toolkit-first design.

### 14.3 Export flow

1. resolve finalized sequence
2. generate timeline and projected frame data
3. render frames for selected views/layout
4. render audio track from Web Audio-compatible backend or equivalent export path
5. use `ffmpeg` to compose frames + audio into mp4
6. for gif, export gif plus separate audio artifact if needed

### 14.4 View selection and layout

The exporter must accept:

- chosen views
- grid arrangement
- output format
- tempo/toque settings inherited from the sequence

This aligns with the Phase 1 product commitments.

## 15. API surface

The MVP backend API should stay small and boring.

Likely endpoints:

- `POST /parse`
- `POST /validate-sequence`
- `GET /library`
- `POST /library`
- `PUT /library/{id}`
- `DELETE /library/{id}`
- `POST /export`
- `GET /health`

The backend may internally invoke toolkit commands rather than reimplementing their logic.

## 16. Container and local runtime approach

The MVP remains containerized/local-first, but runtime service count stays small.

### 16.1 Containers

Expected containers:

- `web`
- `backend`
- optional supporting local runtime container(s) depending on dev setup, such as Ollama

The architecture should not require a separate long-running service per toolkit command.

### 16.2 Local volumes

Persisted local directories should include:

- content files
- generated artifacts if needed
- library files
- export outputs

## 17. Testing strategy

The MVP tech doc explicitly commits to a layered testing strategy.

### 17.1 Rust core

- unit tests
- property tests for interpolation, timing math, projection invariants, schema round-trips

### 17.2 Toolkit CLIs

- golden-output tests over structured input/output
- exit-code and error-shape checks

### 17.3 Parser

- labeled prompt eval set
- regression testing on prompt/model/alias changes
- confidence and alternative-output checks where useful

### 17.4 Frontend

- focused integration tests for playback state, view synchronization hooks, and export initiation
- avoid overbuilding end-to-end browser automation early

### 17.5 End-to-end

- a small number of smoke tests covering parse → edit/save → playback → export

This is the right level for this project: strong enough for a correctness-heavy system, without drowning MVP in UI test infrastructure.

## 18. Observability and failure behavior

The product must surface uncertainty and missing coverage explicitly.

Examples:

- parser low-confidence results are shown, not hidden
- ontology-known but unanimated moves remain flagged placeholders
- invalid sequence data fails loudly
- export errors are visible and inspectable
- backend/toolkit subprocess failures preserve structured error output

Silent fallback behavior is explicitly avoided.

## 19. Designed-in seams for later phases

The MVP should formalize a few key boundaries now, without overbuilding them.

### 19.1 Renderer seam

Later stylized renderers plug into the same renderer contract used by the Phase 1 Canvas renderer.

### 19.2 Audio seam

Later recorded-audio backends replace the synthesis backend behind the same audio interface.

### 19.3 Sequence-ingest seam

Future video/pose/classification pipelines must terminate in the same `Sequence` schema used in Phase 1. The consumption side—playback, rhythm, rendering, export, UI—should not need a new architecture.

### 19.4 Why this is enough

The MVP should define these boundaries in the design and code organization, but it does **not** need full alternate stub implementations now.

## 20. Phased implementation approach

This phased build plan is optimized for a visible end-to-end checkpoint early, while preserving the strong core.

### Phase 0: skeleton and contracts

- create repo/workspaces
- define Rust schema types
- wire codegen to TS + JSON Schema
- stand up web app shell and backend shell
- add sample content files
- validate round-trip flow

### Phase 1: deterministic engine vertical slice

- implement basic `Pose`, `Move`, `Sequence`, `Toque` validation
- build rhythm timing logic
- build core playback timeline generation
- expose minimal WASM bindings
- render one simple move in one view on Canvas

### Phase 2: multi-view playback + basic audio

- implement all MVP fixed views
- add multi-view synchronization
- add Web Audio synthesis for berimbau/atabaque/pandeiro
- connect rhythm clock to audio schedule
- verify deterministic playback shape

### Phase 3: parser + editor + library

- add parser endpoint with Ollama + `instructor`
- build sequence editor around structured parse output
- persist sequences to flat-file local library
- add eval harness and regression fixtures

### Phase 4: export pipeline

- render selected-view frames
- render synchronized audio track in the current spec pack's Phase 2 Sound MVP
- compose exports through `ffmpeg`
- support mp4 and gif

### Phase 5: hardening

- tighten property tests and golden tests
- improve error handling and observability
- verify offline/local-first workflow end to end
- clean up CLI surfaces

This gets a real MVP in place without prematurely spending time on Phase 2/4 future implementations.

## 21. Major risks and mitigations

### 21.1 Audio/video sync drift

Mitigation:

- one authoritative timeline source
- deterministic timeline generation in core
- explicit tests around event timestamps
- export path uses the same timing model, not a separate ad hoc one

### 21.2 Parser quality instability

Mitigation:

- parser remains editable, never final authority
- grow alias dictionary from real corrections
- maintain labeled eval set from day one

### 21.3 Overcoupling renderer to MVP implementation

Mitigation:

- renderer contract defined now
- Canvas treated as Phase 1 backend, not the architectural abstraction

### 21.4 Premature service sprawl

Mitigation:

- keep Phase 1 at two runtime services
- rely on CLI/tool boundaries for separation
- split runtime services only when later operational needs appear

## 22. Appendix: locked decisions

This appendix records the technical decisions settled across the handoff conversation and the current decision session.

### 22.1 From the earlier handoff

1. **Repo structure:** single polyglot repo
2. **Schema source of truth:** Rust types generate TS + JSON Schema
3. **Parser language:** Python
4. **Structured output library:** `instructor`
5. **Audio synthesis approach:** browser Web Audio API
6. **Audio pattern notation:** plain JSON event list
7. **Library storage:** flat JSON files on disk behind a local API

### 22.2 Finalized in this session

8. **Interactive renderer surface:** Canvas
9. **Export path:** local `ffmpeg`
10. **Runtime service split:** 2 services (`web` + Python `backend`), with toolkit commands executed behind them
11. **Toolkit shape:** per-language CLIs composed over structured JSON
12. **Default local parser runtime:** Ollama
13. **Testing stance:** layered testing with property tests, golden CLI tests, parser eval harness, focused frontend tests, and a small number of end-to-end smoke tests
14. **Phase 2 / Phase 4 design-ins:** formalize renderer/audio/sequence-ingest seams now, but do not build full alternate stubs in Phase 1

### 22.3 Practical summary

The MVP stack is therefore:

- **Core engine:** Rust
- **Schema source:** Rust-generated
- **Web app:** React + Canvas + Web Audio + WASM bindings
- **Backend:** Python
- **Parser:** Python + `instructor` + Ollama
- **Storage:** flat JSON files on disk
- **Toolkit:** per-language CLIs over JSON contracts
- **Export:** `ffmpeg`
- **Runtime shape:** local-first, offline-first, containerized, two main services
