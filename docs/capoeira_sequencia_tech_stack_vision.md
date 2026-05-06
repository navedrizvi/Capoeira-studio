# Capoeira Sequencia Tech Stack Vision

Status: historical planning baseline  
Audience: builder, implementation agents, future platform collaborators  
Current source of truth: `../README.md` and `../specs/`
Last updated: 2026-04-22

> This predates the current Capoeira Studio CLI/compiler shape. Keep it as product/stack context, but do not let it override the active specs.

---

## 1. Purpose

This document describes the technical stack for Capoeira Sequencia across the first shippable MVP and later product phases.

The current MVP is not a broad content library, a full animation engine, or a hosted social app. It is a local-first proof of the canonical movement-authoring pipeline:

```text
builder-owned/cleared source clips
-> Movement Studio source ingest
-> MediaPipe trace draft and/or manual pose draft
-> builder-selected canonical points
-> manual correction
-> canonical panels + connection edges
-> Move/Relationship JSON
-> behind-the-mestre projection
-> playback
-> save/load
-> export
```

The MVP stack should optimize for that proof. Later phases can add richer graph content, hosted sharing, audio, multi-view rendering, two-player jogo modeling, and ML-assisted ingestion without rewriting the core contracts.

---

## 2. Product Shape By Phase

### Phase 1: Local MVP

Goal: prove the movement-authoring pipeline and a tiny usable practice loop.

Rendered content:
- `bencao`, both sides
- one selected circular kick, both sides
- `queixada` is the default circular kick
- `meia_lua_de_frente` is the alternate if it is the stronger rear-view choice
- `ginga` is substrate logic only, not a rendered delivery artifact

User-facing capabilities:
- local React/Vite app
- deterministic parser for messy after-class notes
- chip correction
- behind-the-mestre pose-strip viewing
- minimal beat cue for practice
- local save/load through IndexedDB
- silent WebM export through browser MediaRecorder
- visible warnings for unresolved parse, missing rendering, save/export failures, schema mismatch, and related status

Builder-facing capabilities:
- Movement Studio for glossary, pose, source, and connection authoring
- SourceClip provenance and ExtractedPoseTrace draft artifacts
- MediaPipe draft extraction as core studio infrastructure when useful
- canonical point logging through `capture_asset_id`
- three independent camera angles captured as reference, not synchronized reconstruction
- JSON content validation through Zod

### Phase 2: Content Expansion

Goal: grow the movement vocabulary without breaking the authoring loop.

Adds:
- more rendered standing moves: unselected circular kick, martelo, chapa, armada, rendered ginga if it earns its place
- selected ground/low moves only after standing pipeline is stable
- richer glossary pages
- more RelationshipEdge content
- source-validated Combination entries
- Bimba sequence support only when every required move can be rendered or honestly flagged
- optional authored transitions
- optional interpolation between canonical panels

### Phase 3: Rust/WASM Engines

Goal: harden cross-client determinism and enable headless/core reuse only after the TypeScript MVP proves the data contracts.

Adds:
- Rust motion-core and rhythm-core
- WASM adapters for browser use
- headless rendering/validation entry points
- golden-vector CI comparing TypeScript and Rust/WASM outputs
- JSON CLI tooling where useful

The TypeScript engines remain the first reference implementation and migration oracle.

### Phase 4: Jogo And Synchronization

Goal: represent two-player timing and spatial relationships more honestly.

Adds:
- P2 rendering
- SyncBlocks
- InteractionWindows
- threat/response modeling
- synchronized view grid
- side, mirror, over-the-shoulder, and overhead views

This phase is separate from MVP multi-angle capture. MVP captures three angles for reference, but does not require synchronized cameras, calibration, triangulation, or reconstruction.

### Phase 5: Sound Release

Goal: make rhythm richer without corrupting the visual timing model.

Adds:
- full Web Audio bateria
- instrument channels
- toque variations
- volume/mute controls
- optional audio-bearing export
- stricter BeatClock integration

The BeatClock remains the single timing authority.

### Phase 6: Corpus, Critique, And Stylization

Goal: use a larger owned/reviewed corpus to improve ingestion, critique, and visual identity.

Adds:
- broader book/source ingestion
- pose/movement critique models only after enough owned labeled data exists
- optional Blender/Rigify pipeline for richer 3D presentation
- optional HMR/SMPL-style experiments only after licensing review
- stylized renderer research

Historical artwork and Carybe-inspired material remain aesthetic/research inputs unless a separate legal/source review clears a specific use.

### Hosting Track: Public Sharing And Cloud Library

Goal: share examples without replacing the local-first model.

This is a platform track, not a numbered product-roadmap phase. It can begin after the local MVP is useful, but it should not distort the first-ship architecture.

Adds:
- public demo deployment
- immutable shared sequence snapshots
- optional public share pages
- optional export storage
- eventual accounts/cloud library only if needed

The local IndexedDB library and JSON import/export remain valid. Hosted mode wraps the local model; it does not erase it.

---

## 3. MVP Runtime Stack

### Language And Package Shape

Use TypeScript for the first shippable MVP.

Repository shape:
- npm workspaces
- `packages/shared`
- `packages/web`
- `tools/movement-studio`
- static `content/`

Do not add Rust, WASM, Python services, Docker, or a backend process to first ship unless the MVP scope is explicitly revised.

### Frontend

Use:
- React
- Vite
- TypeScript
- Canvas 2D for stick-figure pose-strip rendering
- zustand for lightweight app/system status state
- IndexedDB through a small `StorageBackend` abstraction

Do not require:
- Next.js
- server rendering
- hosted auth
- mobile-first layout
- native desktop shell

### Shared Package

`packages/shared` owns:
- Zod schemas
- inferred TypeScript types
- skeleton constants
- bone topology
- pose projection helpers
- rhythm helpers
- BeatClock math
- deterministic parser
- warning/status data contracts

Zod is the schema source of truth for first ship. `APP_SCHEMA_VERSION` is lockstep. Load/import rejects mismatches instead of migrating.

### Static Content

`content/` owns:
- ontology JSON
- move JSON
- substrate/reference JSON
- relationship JSON graph seed
- source clip and pose trace JSON
- toque JSON
- parser fixtures
- reference-corpus notes
- capture manifests/logs
- example library seeds

Content JSON is served as static assets by Vite. First ship has no content API.

### Builder Authoring Tool

`tools/movement-studio` is a standalone Vite app for internal builder use.

It supports:
- local video file loading
- SourceClip metadata and rights posture
- manual canonical point marking
- manual joint placement/adjustment
- MediaPipe Pose JS draft extraction when useful
- 33-landmark to 18-joint mapping
- candidate keyframe suggestions
- RelationshipEdge drafting/review helpers
- preview in the behind-the-mestre projection
- Move/Relationship JSON export

Manual-first rule:

If manual authoring is faster than extraction plus correction for the first two rendered movements, manual correction becomes the MVP default inside Movement Studio. The studio remains core because it owns provenance, canonical point decisions, source/trace review, and relationship graph authoring.

---

## 4. Data Model Stack

### Core Schemas

First-ship schemas live in `packages/shared/src/schemas/`.

Required schema families:
- `Pose`
- `CanonicalPointRef`
- `CanonicalPanel`
- `Move`
- `RelationshipEdge`
- `Combination`
- `Toque`
- `Sequence`
- `LibraryEntry`
- `OntologyEntry`
- `SourceClip`
- `ExtractedPoseTrace`

Important contract choices:
- Pose uses 18 indexed joints plus `hip_world`
- joint identity is array index, not per-joint IDs
- `hip_world` carries grounded world placement
- `CanonicalPointRef` uses `capture_asset_id`, not literal video paths
- first-ship rendered panels require non-null `source_point_ref`
- substrate/reference panels may keep `source_point_ref` null when no captured point exists
- SourceClip and ExtractedPoseTrace keep source/trace metadata separate from reviewed Move JSON

### Capture Asset Manifest

Use stable capture asset IDs.

Example fields:
- `capture_asset_id`
- movement id
- side
- angle
- path, link, or local-only manifest reference
- date
- camera/lens notes
- ownership or permission status
- preferred-take marker

Move JSON should reference `capture_asset_id`; the manifest maps IDs to actual paths. This keeps content stable when files move.

### Relationship Policy

Do not force a graph edge just because the UI can display one.

First ship:
- a small reviewed relationship graph seed is required
- `bencao` plus a circular kick has no required relationship edge
- if `queixada` and `meia_lua_de_frente` are both selected/promoted, one `same_family` edge is valid
- connection edges may include `natural_follow`, `same_side_follow`, `switch_side_follow`, `feint_to`, `counter_to`, `escape_to`, `flow_to`, `setup_for`, `same_family`, `variation_of`, `lineage_variant_of`, `prerequisite_of`, `responds_to`, `sets_up`, and `sets_up_from`
- pose similarity can suggest a relationship, but only builder review can make it trusted

---

## 5. Movement And Capture Stack

### Required Capture

Use the Sony a7R III on tripod/stand.

Recommended:
- 50mm equivalent ideal
- 35mm equivalent acceptable
- clear whole-body framing
- good lighting
- 5-10 repetitions per side
- at least one slow controlled repetition per side
- normal-speed repetitions for rhythm/flow validation

Required angles:
- `rear`: shipping behind-the-mestre angle
- `side`: correction authority for weight transfer, chamber, extension, balance, groundedness
- `front_oblique`: guard, crossing path, torso rotation, left/right clarity

Not required:
- synchronized multi-camera timing
- lens calibration
- camera solving
- triangulation
- 3D reconstruction

### First-Ship Movement Gate

`bencao` is mandatory because it gives the MVP a visually distinct linear push-kick anchor.

The circular kick slot defaults to `queixada`. Before finalizing, compare `queixada` and `meia_lua_de_frente` from the rear view. Ship the one that stays clearer and more distinguishable in three to five canonical panels.

Reject or defer a movement side if:
- rear-view readability is weak
- three to five panels cannot teach it honestly
- side/front validation contradicts the rear-view plan
- builder cannot defend the mechanics summary
- correction time balloons

Requirements is the normative home for domain shippability. The tech stack only needs to preserve the capture, review, and panel-rationale hooks required to enforce that bar.

---

## 6. Rendering And Playback Stack

### MVP Rendering

Use Canvas 2D stick figures.

Rendering primitive:
- canonical panels, not continuous animation
- stable normalization box per move/sequence session
- behind-the-mestre projection
- identical preview/playback/export sampling policy

Projection:
- convert hip-local joints to world joints via `hip_world + joint`
- use simple rear-view projection first
- keep full 3D projection and calibrated cameras for later phases

### Playback

Use:
- panel stepping
- BeatClock
- minimal beat cue
- warning/status reporting

Do not require:
- continuous interpolation
- transition blending
- audio-bearing export
- multi-angle UI

### Export

Use browser MediaRecorder for silent WebM.

Export rules:
- tempo override applies only to export
- export does not mutate current sequence state
- visual beat indicator remains in the silent clip
- MP4 is the next post-MVP export priority
- GIF is lower priority

---

## 7. Parser And Ontology Stack

### Parser

Use deterministic TypeScript parsing in-browser.

Algorithm:
- normalize whitespace, punctuation, and diacritics
- preserve valid multi-word and hyphenated alias forms
- resolve longest exact alias spans first
- fuzzy-match unmatched spans with scaled Levenshtein tolerance
- return unresolved spans rather than guessing
- no LLM
- no network
- no async

Performance:
- parser core under 10ms
- perceived parse/update under 500ms for first-ship input sizes

### Ontology

Ontology entries are product domain objects, not pose-model output.

They include:
- canonical names
- display names
- aliases
- categories
- mechanics summaries
- source refs
- lineage tags
- variation axes
- rendering status
- review status

Dirty note spellings belong in parser fixtures/correction data, not canonical aliases.

Requirements owns the alias/variation policy. The stack should preserve separate fields for aliases, variation axes, relationship-linked entries, and source notes so that policy can be enforced without schema churn.

---

## 8. Testing Stack

Use:
- Vitest
- focused unit tests
- property tests only where they buy real confidence
- schema fixture round-trips
- deterministic parser fixtures
- golden-vector tests for math/projection helpers

Test categories:
- Zod schema valid/invalid fixtures
- skeleton topology constants
- bone-length enforcement
- projection normalization lifecycle
- BeatClock math
- parser exact/fuzzy behavior
- storage transaction behavior
- export path smoke tests
- first-ship content validation

Manual review remains load-bearing for movement truth. Tests can catch schema and engine regressions; they cannot certify capoeira mechanics.

---

## 9. Storage And Persistence Stack

### MVP

Use IndexedDB behind a `StorageBackend` interface.

Support:
- save
- load
- list
- delete
- export library JSON
- import library JSON
- edit history cap
- schema-version rejection

The content bundle is read-only seed data. The user library is local browser data.

### Hosted Later

Keep the storage interface portable.

Likely hosted records:
- User
- LibraryEntry
- PublishedSequence
- ContentVersion
- ExportJob
- CorrectionEvent
- CaptureAsset metadata for hosted authoring only

Postgres is the clearest long-term data shape. DynamoDB or document storage can work for early share snapshots, but the model should not assume a document-only future.

---

## 10. Hosting And Deployment Path

### MVP

Local only:
- `npm install`
- `npm run dev -w packages/web`
- `npm run dev -w tools/movement-studio` for builder authoring
- Chrome target

No accounts, no cloud sync, no hosted content API.

### Public Demo

Likely stack:
- Vite static site on Cloudflare Pages, Vercel, or AWS Amplify/S3+CloudFront
- static content bundle
- local browser saves only

### Shareable Sequences

Likely stack:
- Hono API when a server boundary becomes necessary
- object storage for exported clips
- immutable published sequence snapshots
- CDN for public assets
- optional signed upload URLs

### Cloud Library

Likely stack:
- auth provider
- Postgres-shaped database
- object storage
- background jobs for exports
- correction/eval event logging

The hosted path should preserve local import/export so users are not trapped.

---

## 11. ML And Vision Stack

### MVP

Allowed:
- MediaPipe Pose JS as local draft trace/keyframe helper in Movement Studio
- LLM or vision calls only as builder-side drafting aids if cheap and non-blocking
- manual correction as authority

Not allowed:
- runtime LLM parser
- automatic video-to-Move truth
- custom trained capoeira model
- third-party video scraping
- copyrighted illustration tracing

### Later

Potential additions:
- MediaPipe for standing-move drafts
- offline Python batch tools for video/corpus processing
- One-Euro smoothing
- HMR/4D-Humans/SMPL-style experiments after licensing review
- Blender Pose Library and Rigify after canonical panels exist
- critique models after enough owned, labeled data exists

The taxonomy must not be dictated by any model.

---

## 12. Security, Rights, And Provenance

MVP is local-first, so security risk is modest, but provenance risk is high.

Rules:
- builder-owned or explicitly cleared video is canonical geometry
- third-party videos inform notes only unless rights are confirmed
- books support naming/semantics, not geometry
- historical artwork supports aesthetic study only
- no traced book scans or copyrighted images as product assets
- store provenance for every claim and asset

Use `capture_asset_id` and reference-corpus notes so future audits can answer: where did this panel come from, who selected it, why was it canonical, and what rights posture applies?

---

## 13. Stack Decisions To Defer

Defer until there is evidence:
- Rust/WASM motion core
- Python batch processing
- hosted backend
- auth
- cloud database
- MP4 muxing workers
- full 3D rig rendering
- SMPL/HMR fitting
- custom ML models
- synchronized multi-camera reconstruction
- Carybe-inspired renderer training

The first stack should stay boring enough that the hard thing remains visible: trustworthy capoeira content.
