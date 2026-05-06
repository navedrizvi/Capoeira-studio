# MVP Execution Plan Tracker

Status: historical tracker
Last updated: 2026-04-22
Current source of truth: `../README.md` and `../specs/`

> This is no longer the active execution tracker for the current Capoeira Studio CLI/compiler work. Preserve it for product context only.

## Purpose

Track the MVP from specs to a working local product. This file is operational: it records phase status, current blockers, required human gates, and the next execution packet to create. It does not replace the requirements, design, LLD, tasks, or capture plan.

The MVP proof is:

```text
Source clips + descriptions
-> Movement Studio source ingest
-> MediaPipe trace draft and/or manual draft
-> builder canonical points
-> manual correction
-> canonical panels + connection edges
-> Move/Relationship JSON
-> behind-the-mestre playback
-> save/load
-> silent WebM export
```

## Current North Star

The durable asset is the capoeira-native glossary and movement-connection graph. Rendered pose strips make selected graph nodes inspectable; they are not the whole product.

First ship renders only:
- `bencao`, both sides
- one circular kick, both sides (`queixada` default; `meia_lua_de_frente` if clearer from rear view)

First ship also includes:
- `ginga` as substrate/parser vocabulary, not rendered delivery
- Movement Studio at `tools/movement-studio`
- SourceClip and ExtractedPoseTrace provenance
- a small human-reviewed relationship graph seed
- raw-note glossary/parser placeholders for recognizable unrendered moves

## Phase Tracker

| Phase | Status | Exit Gate | Notes |
|---|---|---|---|
| 0. Scaffold | Not started | npm workspaces, CI shell, Movement Studio workspace, gitkept content dirs | OPS baseline exists; app scaffold still pending |
| 1. Shared contracts and engines | Not started | Zod schemas, parser, pose/rhythm helpers, golden fixtures pass | Add `source.ts` and expanded `graph.ts` first |
| 1.5. Capture packet | Not started | ginga substrate reference plus first one-side capture packet | Needs builder filming/source decisions |
| 1.75. Movement Studio | Not started | local video ingest, SourceClip, MediaPipe trace, candidate keyframes, panel correction, relationship draft export | Core builder tool, not optional garnish |
| 2. Content | Not started | four rendered Move JSON artifacts, source/trace metadata, glossary seed, relationship seed, toque JSON | Human review required for content |
| 3. UI loop | Not started | parse -> chips -> pose strips/edges -> save/load -> export WebM | Practitioner-facing localhost loop |
| 4. Hardening | Not started | perf budgets, warning paths, import/export, artifact pack | No silent fallback |

## Immediate Task Packets To Create

1. `MVP-000`: Workspace scaffold
   Allowed paths: root package files, `packages/**`, `tools/movement-studio/**`, content `.gitkeep`s, CI.

2. `MVP-010`: Shared schema spine
   Allowed paths: `packages/shared/src/schemas/**`, tests, fixtures.
   Must include `SourceClipSchema`, `ExtractedPoseTraceSchema`, expanded `RelationshipKindSchema`, and `RelationshipConfidenceLevelSchema`.

3. `MVP-020`: Pose/rhythm/parser helpers
   Allowed paths: `packages/shared/src/engine/**`, `packages/shared/src/parser/**`, parser fixtures.

4. `MVP-030`: Movement Studio shell
   Allowed paths: `tools/movement-studio/**`.
   Must support SourceClip ingest and manual panel draft before polish.

5. `MVP-040`: MediaPipe trace lane
   Allowed paths: `tools/movement-studio/src/traceExtractor.ts`, `jointMapper.ts`, `keyframeCandidates.ts`, tests.

6. `MVP-050`: First capture packet and ginga substrate
   Allowed paths: `content/substrates/**`, `content/capture/**`, `content/reference-corpus/first-ship/**`, `content/sources/**`.
   Human gate: builder confirms capture quality and canonical point choices.

7. `MVP-060`: First rendered side proof
   Allowed paths: first Move JSON, source/trace JSON, one corpus note, tests.
   Human gate: First-Ship Domain Review Rubric.

## Human Gates

| Gate | Required For | Evidence |
|---|---|---|
| Capture setup | Phase 1.5 | capture log, camera/framing notes, source rights posture |
| Canonical point selection | Each rendered side | SourceClip IDs, timestamps/frames, rationale |
| Movement mechanics | Each rendered side | rear/side/front-oblique review notes, pose strip screenshot/clip |
| Connection graph | Each reviewed edge | edge kind, lineage tags, rationale, source refs, confidence level |
| UX trust | UI loop | screenshot/clip showing parse uncertainty, placeholders, playback, save/load, export |

## Active Decisions

- Movement Studio is core internal infrastructure.
- MediaPipe is core as draft trace/keyframe infrastructure, but never semantic authority.
- First-pass practitioner playback is behind-the-mestre only.
- Multi-angle source clips are captured now for validation and future views, not first-ship UI.
- Relationship edges are core glossary content; do not force dishonest edges.
- Third-party video libraries can seed reference notes and hypotheses, but not cleared training/geometry unless rights are explicit.

## Blockers

- App workspace has not been scaffolded yet.
- Builder-owned/cleared source clips do not exist in repo yet.
- First selected circular kick is not final until rear-view differentiation review.

## Done Log

| Date | Item | Evidence |
|---|---|---|
| 2026-04-22 | Specs updated to Movement Studio / glossary-connection-first posture | old v4 spec pack, now superseded |
| 2026-04-22 | MVP execution tracker created | `docs/execution-plan-tracker.md` |
