# Execution Plan Tracker — Capoeira Sequencia MVP (v2)

Status: active
Owner: builder
Started: ____-__-__

---

## Summary

~25–40 builder-days across 8 calendar weeks. TypeScript-only MVP. Zod schemas as source of truth. Deterministic parser. 18-joint skeleton. No Rust, no WASM, no LLM dependency. Silent WebM video export with tempo override (no GIF).

**Total estimated builder hours: 57–84h**

**Your schedule:** Weekdays ~6h total (Mon–Fri, late evenings). Weekends ~12h total (Sat–Sun). ~18h/week max.

**Weeknight strategy:** Use weeknight sessions (1–1.5h each) for agent supervision and merge-conveyor movement: kick off one scoped task in the primary coding lane, review diffs, approve/deny gates, and unblock dependency CRs. Save deep work (keyframe authoring, corpus semantics, UX trust review, movement verification) for weekends when you have uninterrupted blocks.

**Execution rule:** First ship does not depend on local code models. Use one primary high-capability coding/review lane for most implementation, Google AI Pro for batched multimodal slice review, and human review for semantics / UX / movement truth. Local models are optional lab tools, not required delivery infrastructure.

**Tracking rule:** The weekly plan is advisory; the actual delivery system is the Merge_Conveyor: ready → active → review → blocked. Dependency-first merges beat calendar order.

---

## Delivery Lanes

| Lane | Default role |
|------|-------------|
| **Primary coding lane** | Main implementation lane for schemas, engines, parser, API, UI, and risky slices |
| **Google bulk review lane** | Batched review of screenshots, clips, UX states, requirement drift |
| **Codex targeted review lane** | Code-centric review for schema contracts, parser edge cases, risky PRs |
| **Human gate** | Ontology semantics, movement truth, UX trust, rendering usefulness |
| **Optional local lab lane** | Cheap boilerplate, experiments; never a shipping dependency |

---

## Week 1 — Scaffold + Zod Schemas
**Capacity: 18h (6h weeknights + 12h weekend)**

### 1.1 Initialize npm workspaces monorepo (YOU)
- [ ] package.json with workspaces, packages/shared, packages/web, apps/api
- [ ] justfile, .env.example, .gitignore, empty content directories
- [ ] Verify: `npm install` succeeds
- **Your hours: 2–3h** (weekend)

### 1.2 CI workflow + PR template (primary coding lane)
- [ ] .github/workflows/ci.yml, PR template
- **Your hours: 0.5h** (weeknight review)

### 2.1 Zod schemas for all v1 types (primary coding lane)
- [ ] skeleton.ts (18-joint Pose), rhythm.ts (typed strokes via discriminated union), sequence.ts, library.ts, ontology.ts
- [ ] Round-trip tests, invalid data rejection tests
- **Your hours: 3–4h** (weekend — pair with primary lane, verify schema contracts)

### 2.1a Rhythm schema typed beat events (primary coding lane)
- [ ] Instrument-specific BeatEvent schemas via z.discriminatedUnion
- [ ] Tests: invalid strokes fail at Zod parse time per instrument
- **Your hours: 0.5h** (weeknight review — this is part of 2.1 but verify separately)

**Week 1 spend: ~6–8h**

---

## Week 2 — TS Engines + Deterministic Parser
**Capacity: 18h (6h weeknights + 12h weekend)**

### 2.2 Skeleton constants + bone topology (primary coding lane)
- [ ] JOINT_NAMES (18 with Chest), BONE_CONNECTIONS (17), CANONICAL_BONE_LENGTHS
- **Your hours: 0.5h** (weeknight review)

### 2.3 Interpolation module (primary coding lane)
- [ ] cubicHermiteInterpolate, linearInterpolate, epsilon guard
- **Your hours: 1h** (weeknight — verify math)

### 2.4 Bone-length enforcement (primary coding lane)
- [ ] BFS from Hip, canonical length correction
- **Your hours: 1h** (weeknight — verify invariant test)

### 2.5 BackFollow projection (primary coding lane)
- [ ] Stable normalization box (not per-frame), 10% padding
- [ ] Tests: 18 pairs, 17 connections, [0,1] coords, stable across frames
- **Your hours: 1h** (weeknight review)

### 2.6 Motion engine — poseAt + sequencePoses (primary coding lane)
- [ ] Hermite interpolation, bone enforcement, boundary blending
- [ ] Tests: determinism (fast-check), known beats, out-of-range error
- **Your hours: 2–3h** (weekend — verify math correctness)

### 2.7 Rhythm engine — BeatClock + generateBeatEvents (primary coding lane)
- [ ] beatToMs = beat * msPerBeat, validateToque, deterministic events
- **Your hours: 1h** (weeknight review)

### 2.8 Deterministic fuzzy parser (primary coding lane)
- [ ] aliasResolver.ts + fuzzyParser.ts
- [ ] Longest-match alias resolution before fuzzy fallback
- [ ] Tests: messy prompt → 7 moves, multi-word aliases, hyphenated aliases not fragmented, empty → error
- **Your hours: 2–3h** (weekend — verify alias resolution for all 7 moves)

**Week 2 spend: ~9–11h**

---

## Week 3 — Ginga-in-Browser Proof + Corpus
**Capacity: 18h (6h weeknights + 12h weekend)**

### 3. Ginga-in-browser proof (primary coding lane builds, YOU judge)
- [ ] Minimal page: load ginga Move JSON → poseAt → computeNormalizationBox → projectPose → render one Canvas frame
- [ ] Log beat events for São Bento Grande Regional
- [ ] Builder verifies: stick figure looks like a ginga, beat events at correct times
- **Your hours: 1–2h** (weeknight — run it, judge it)

### 3a. Gold path fixture bundle (primary coding lane)
- [ ] Blessed fixture: messy prompt, expected parse output, ginga library entry
- [ ] Export snapshot added later after 5.10 (WebM export)
- **Your hours: 0.5h** (weeknight review)

### 3b. Single move end-to-end validation gate (YOU)
- [ ] Ginga through full pipeline: corpus note → ontology → move JSON → preview → save/load round-trip
- [ ] Hard gate before bulk content authoring
- **Your hours: 1–2h** (weekend)

### 4.1 Reference-corpus notes for 7 moves (YOU)
- [ ] 7 markdown files under content/reference-corpus/first-ship/
- [ ] Each: canonical id, aliases, mechanics summary, source pointers, keyframe plan
- **Your hours: 8–12h** (full weekend — domain work, reading books)

**Week 3 spend: ~11–17h**

---

## Weeks 4–5 — Content Authoring (7 Moves)
**Capacity: 36h across 2 weeks**

### 4.2 Ontology JSON for 7 moves (primary coding lane drafts, YOU correct)
- [ ] 7 ontology JSON files with aliases, mechanics_summary, source_refs
- **Your hours: 2–3h** (weeknight reviews)

### 4.3 Move JSON for 7 moves (primary coding lane proposes coords, YOU iterate)
- [ ] 18-joint poses, ≥ 2 keyframes per move, entry/exit poses
- [ ] Each move rendered in BackFollow, reviewed against Gold Regional Standard (8 checkpoints)
- **Your hours: 15–22h** (2 weekends — this is the hardest task)

### 4.4 São Bento Grande Regional toque JSON (primary coding lane)
- [ ] Typed strokes per instrument, validates against ToqueSchema
- **Your hours: 0.5h** (weeknight review)

### 4.5 Eval corpus seed (primary coding lane)
- [ ] Messy prompt resolves all 7 moves
- **Your hours: 0.5h** (weeknight review)

**Weeks 4–5 spend: ~18–26h**

---

## Weeks 6–7 — UI Loop
**Capacity: 36h across 2 weeks**

### 5.1 Hono API routes (primary coding lane)
- [ ] POST /parse, GET/POST/PUT/DELETE /library/*, GET /ontology, GET /health
- **Your hours: 1–2h** (weeknight reviews)

### 5.2 Storage backend (primary coding lane)
- [ ] Atomic save via temp + rename. Save/load/list/delete tests.
- **Your hours: 1h** (weeknight review)

### 5.3 SystemStatus store + WarningsPanel (primary coding lane)
- [ ] 5 warning kinds (`low_confidence_parse`, `unresolved_parse`, `no_animation`, `export_failure`, `incomplete_toque_pattern`), zustand store, single panel
- **Your hours: 0.5h** (weeknight review)

### 5.4 StickFigureRenderer (primary coding lane)
- [ ] Canvas 2D, earth-tone palette, phosphor accent, body-region line widths
- **Your hours: 2–3h** (weekend — judge aesthetics)

### 5.5 PlaybackEngine (primary coding lane)
- [ ] rAF loop, BeatClock, subscriber pattern, play/pause/scrub
- **Your hours: 1–2h** (weekend — verify timing)

### 5.6 PromptInput + Parse flow (primary coding lane)
- [ ] Type → Parse → chip strip. Confidence `<= 0.70` → `low_confidence_parse` warning. Unresolved spans → `unresolved_parse` warning via SystemStatus.
- **Your hours: 1–2h** (weeknight review)

### 5.7 SequenceEditor — chip correction (primary coding lane)
- [ ] Swap, reorder, insert, delete. Inline move preview. Edit history.
- **Your hours: 2–3h** (weeknight reviews)

### 5.8 BackFollow playback view (primary coding lane)
- [ ] Canvas driven by PlaybackEngine. Controls. Beat indicator. First frame < 1s.
- **Your hours: 1–2h** (weekend — verify playback)

### 5.9 Save/Load with notes (primary coding lane)
- [ ] Save with name + tags + notes string. Load from library. Persists across restarts.
- **Your hours: 1h** (weeknight review)

### 5.10 WebM video export with tempo override (primary coding lane)
- [ ] Export dialog with tempo (BPM) input. Tempo override is export-only (does not mutate sequence or playback). WebM via MediaRecorder within 30s for 30s sequence. Silent. Download triggers.
- **Your hours: 1h** (weeknight review)

### 5.11 Human UX review (YOU)
- [ ] Full loop: messy prompt → correct chips → play → save → reload → export
- [ ] Perf checks: parser-core < 10ms, end-to-end parse UX < 500ms
- **Your hours: 3–4h** (weekend — uninterrupted testing)

**Weeks 6–7 spend: ~15–22h**

---

## Week 8 — Hardening
**Capacity: 18h (6h weeknights + 12h weekend)**

### Integration testing + bug fixes (primary coding lane + you)
- [ ] E2E smoke: parse → save → load → verify identical
- [ ] API smoke script: parse route returns valid sequences via HTTP
- [ ] Export: non-empty WebM produced
- **Your hours: 4–6h** (weekend)

### Final human review (YOU)
- [ ] Full messy-prompt-through-export loop
- [ ] Every warning state renders correctly
- [ ] Aesthetic: earth tones, phosphor accent machine-state only
- [ ] Tone: coach, not enterprise software
- **Your hours: 2–3h** (weekend)

**Week 8 spend: ~6–9h**

---

## Hour Summary

| Week | Focus | Your Hours |
|------|-------|-----------|
| 1 | Scaffold + Zod schemas | 6–8h |
| 2 | TS engines + parser | 9–11h |
| 3 | Ginga proof + fixture + E2E gate + corpus | 11–17h |
| 4–5 | Content authoring (7 moves) | 18–26h |
| 6–7 | UI loop | 15–22h |
| 8 | Hardening | 6–9h |
| **Total** | | **57–84h** |

---

## Rules While Executing

1. **Serial through Week 3.** One task active at a time until ginga-in-browser proof passes.
2. **Max 2 parallel tasks in Weeks 4–7.** Parser/API and frontend touch different directories.
3. **Every human gate is a hard stop.** Content review, UX review — don't skip them.
4. **Merge dependency-first.** Schemas → engines → parser → API → UI. Never merge a consumer before its dependency.
5. **Content is calendar time, not agent time.** Move keyframes are 15–22h of your focused work.
6. **If a task fails twice, stop and rethink.** Don't burn cycles on a broken approach.
7. **End each day with one artifact.** Screenshot, terminal output, test result — something tangible.

---

## Tracking

| Week | Task | Status | Started | Completed | Notes |
|------|------|--------|---------|-----------|-------|
| 1 | 1.1 Scaffold | not started | | | |
| 1 | 1.2 CI/PR | not started | | | |
| 1 | 2.1 Zod schemas | not started | | | |
| 1 | 2.1a Typed strokes | not started | | | |
| 2 | 2.2–2.5 Engine modules | not started | | | |
| 2 | 2.6 Motion engine | not started | | | |
| 2 | 2.7 Rhythm engine | not started | | | |
| 2 | 2.8 Parser | not started | | | |
| 3 | 3. Ginga proof | not started | | | |
| 3 | 3a. Gold path fixture | not started | | | |
| 3 | 3b. Single move E2E gate | not started | | | |
| 3 | 4.1 Corpus notes | not started | | | |
| 4–5 | 4.2–4.5 Content | not started | | | |
| 6–7 | 5.1–5.11 UI loop | not started | | | |
| 8 | Hardening | not started | | | |
