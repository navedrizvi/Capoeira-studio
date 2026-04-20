# Execution Plan Tracker — Capoeira Sequencia MVP

Status: active
Owner: builder
Started: ____-__-__

---

## Summary

~70–100h of your focused work across 8 calendar weeks. Agents handle mechanical coding. You handle domain truth, move authoring, UX review, and integration decisions. The pacing constraint is human gates, not code generation.

**Total estimated builder hours: 70–100h**

**Your schedule reality:** Weekdays you're available late (~10pm onwards), max ~6h total across Mon–Fri. Weekends are your bulk sessions, ~12h total across Sat–Sun. That gives you roughly **18h per calendar week max**. Most weeks you'll use 10–16h. Plan accordingly.

**Weeknight strategy:** Use weeknight sessions (1–1.5h each) for agent supervision — kick off a T2/T3 task, review what an agent produced, approve gates, read diffs. Save deep work (keyframe authoring, UX review, domain writing) for weekends when you have uninterrupted blocks.

---

## Week 1 — Foundation + Contract Spine Start
**Capacity: 18h (6h weeknights + 12h weekend)**

### OPS-001: Monorepo scaffold (YOU do this, don't delegate)
- [ ] Create Cargo workspace, npm workspaces, justfile, .env.example, .gitignore, docker-compose.yml, full directory tree, ADRs, task-ledger shell
- [ ] Verify: `cargo build --workspace` passes, `npm install` passes, `just build-rust` runs
- **Your hours: 3–4h** (weekend block)
- **Why you:** Every agent task depends on this being right. Copy from design §24. It's transcription, not invention.

### OPS-002: CI + PR template + reviewer prompts (agent-safe)
- [ ] Agent creates .github/workflows/ci.yml, PR template, 3 reviewer prompt files
- [ ] You verify CI YAML is valid and content matches design §24
- **Your hours: 0.5h** (weeknight — review only)

### SCHEMA-001: Rust schema types (Kiro / strong model)
- [ ] Implement all structs from design §3 + LLD-1 in `crates/schema-types`
- [ ] Handle `[Joint; 17]` serde/schemars/ts-rs fixed-array edge case
- [ ] Write proptest round-trip tests for Pose, Move, Toque, Sequence, OntologyEntry, LibraryEntry
- [ ] Write schema-gen binary, verify TS + JSON Schema output
- [ ] Test invalid fixtures: wrong joint count, future schema version, bad toque notes
- **Your hours: 4–6h** (weekend block — pair with Kiro, review generated types, debug ts-rs edge cases)

**Week 1 spend: ~8–11h of your 18h. Remaining buffer for overruns.**

---

## Week 2 — Engines + Golden Vectors
**Capacity: 18h (6h weeknights + 12h weekend)**

### RUST-001: Motion + rhythm engines (Kiro for motion-core, local agent for rhythm-core)
- [ ] motion-core: `pose_at`, `sequence_poses`, `enforce_bone_lengths`, `project_pose` (BackFollow)
- [ ] rhythm-core: `BeatClock`, `beat_events`, `load_toque` with note validation
- [ ] CLIs: cli-validate, cli-timeline, cli-pose-at-beat, cli-project
- [ ] Property tests: determinism, bone-length invariant, BeatClock round-trip
- [ ] Generate golden vectors under tests/golden/
- **Your hours: 6–8h** (weekend block for motion-core review, weeknight sessions for rhythm-core + CLI review)

### WASM-001: Browser WASM adapters (Kiro — this is integration-risky)
- [ ] wasm-pack build for motion-wasm and rhythm-wasm
- [ ] TypeScript adapters: motionWasm.ts, rhythmWasm.ts, BeatClock.ts
- [ ] Golden-vector comparison tests in vitest
- [ ] Tolerance-based f64 comparison, not bit-identical
- **Your hours: 4–6h** (weekend block — debug wasm-bindgen issues, verify golden tests pass)

**Week 2 spend: ~10–14h of your 18h. Tight but doable if SCHEMA-001 is clean.**

---

## Week 3 — Terminal Proof + Corpus Start
**Capacity: 18h (6h weeknights + 12h weekend)**

### CHECK-001: Ginga-in-terminal proof (YOU — human gate, non-delegable)
- [ ] Run `just ginga-terminal`
- [ ] Verify beat events print at correct tempo intervals
- [ ] Verify `cli-pose-at-beat` returns valid 17-joint poses at representative beats
- [ ] Eyeball the numbers: do joint positions look like a ginga stance?
- [ ] Write spec/gates/approved/CHECK-001.md
- **Your hours: 1–2h** (weeknight)

### CORPUS-001: Reference-corpus notes for 7 moves (mostly YOU)
- [ ] Write 7 markdown files under content/reference-corpus/first-ship/
- [ ] For each move: canonical id, aliases, mechanics summary in your words, source pointers, keyframe plan, illustration refs
- [ ] Use Capoeira 100 as primary spine, LCB as normalizer, Capoeira Conditioning for body mechanics
- [ ] Do NOT paste long book excerpts — summarize in your own words
- [ ] Write spec/gates/approved/CORPUS-001.md
- **Your hours: 8–12h** (full weekend — this is domain work: reading books, writing mechanics, planning keyframes)

**Week 3 spend: ~9–14h. CORPUS-001 is deep domain work — protect the weekend for it.**

---

## Weeks 4–5 — Content Authoring (the hard part, split across 2 weekends)
**Capacity: 36h across 2 weeks (12h weeknights + 24h weekends)**

### CONTENT-001: Seven-move ontology, Move JSON, and Gold Regional Standard review
- [ ] Create 7 ontology JSON files with aliases, mechanics_summary, source_refs
- [ ] Create 7 Move JSON files with keyframe poses (17 joints × 3 coords per keyframe)
- [ ] Create São Bento Grande Regional toque JSON
- [ ] Validate every file through cli-validate
- [ ] Render each move through cli-pose-at-beat + cli-project --camera back-follow
- [ ] 🔴 HUMAN GATE: Review each move in Back-Follow View against Gold Regional Standard
- [ ] Iterate keyframes until form, guard, weight transfer, rhythm read correctly
- [ ] Update golden vectors
- [ ] Write spec/gates/approved/CONTENT-001.md
- **Your hours: 20–30h** (split across 2 full weekends + weeknight iteration sessions)

**Batch strategy:** Weekend 4 — ginga + armada + queixada (base + first kicks). Weeknights — iterate fixes from CLI output. Weekend 5 — bênção + martelo + meia-lua de compasso + meia-lua de frente. This is the most time-intensive task. Don't rush it.

**Weeks 4–5 spend: ~20–30h of your 36h. The rest is buffer for iteration.**

---

## Weeks 6–7 — Parser + UI Loop (split across 2 weekends)
**Capacity: 36h across 2 weeks (12h weeknights + 24h weekends)**

### PARSER-001: Provider-agnostic parser (agent-delegable with review)
- [ ] Hono route + LLMProvider interface + OllamaProvider + HostedProvider
- [ ] Alias resolver with Levenshtein fuzzy matching against ontology
- [ ] zod validation, confidence scoring, unresolved span preservation
- [ ] Deterministic post-processing tests (no LLM needed for these)
- [ ] Provider timeout → 503, empty prompt → 400
- **Your hours: 3–4h** (weeknight reviews — kick off agent, review next evening)

### UI-001: Back-Follow parse-edit-play-save-export loop (agent + your UX gates)
- [ ] PromptInput → ChipStrip → MovePreview → BackFollow playback
- [ ] StickFigureRenderer with earth-tone palette + phosphor accent
- [ ] PlaybackEngine with rAF loop + BeatClock
- [ ] Save/load with one notes textarea
- [ ] Chrome webm/GIF export via MediaRecorder
- [ ] WarningsPanel from day 1
- [ ] SystemStatus zustand store
- [ ] 🔴 UX-1: Static state review (loading, empty, ambiguous, no-animation, provider-unavailable)
- [ ] 🔴 UX-2: First interactive review (parse → chip → preview → swap → replay → save → load)
- [ ] 🔴 UX-3: Back-Follow visual trust review (camera distance, beat visibility, footwork readability)
- [ ] 🔴 UX-4: Full correction workflow (messy prompt through export)
- **Your hours: 10–15h** (weekend blocks for UX gates — 4 human gates need uninterrupted testing time)

**Strategy:** Weeknights of week 6 — kick off parser agent, review output. Weekend 6 — review parser, kick off UI agents for PlaybackEngine + Renderer. Weeknights of week 7 — review UI components as they land. Weekend 7 — run all 4 UX gates back-to-back.

**Weeks 6–7 spend: ~13–19h of your 36h.**

---

## Week 8 — Polish + Export + Hardening
**Capacity: 18h (6h weeknights + 12h weekend)**

### Integration testing + bug fixes
- [ ] Run the full CLI pipeline: parse | cli-validate | cli-timeline
- [ ] E2E smoke tests: parse → save → load → verify identical
- [ ] Export a 30-second clip, verify it's under 60 seconds
- [ ] Fix whatever broke during integration
- **Your hours: 6–8h** (weekend block)

### Final human review pass
- [ ] Run the full messy-prompt-through-export loop yourself
- [ ] Check every warning state renders correctly
- [ ] Verify the aesthetic: warm earth tones, phosphor accent only for machine state, no decorative elements
- [ ] Verify the tone: coach, not enterprise software
- **Your hours: 3–4h** (weekend)

**Week 8 spend: ~9–12h of your 18h.**

---

## Hour Summary + Agent Assignment

### Agent Tiers

| Tier | Examples | Use for | Cost posture |
|------|----------|---------|--------------|
| **T1 — Top** | Claude Opus/Sonnet (Kiro), Gemini Pro | Architecture, multi-file coordination, Rust generics/macros, WASM integration, complex math, spec-aware review | Use for anything where a wrong answer costs you a day |
| **T2 — Mid** | Codex (ChatGPT Plus), Claude via API | Targeted code review, integration test authorship, cross-file refactors, parser logic, React components | Use for solid single-file or single-module work with clear contracts |
| **T3 — Local** | Ollama qwen3-coder:30b, deepseek-coder-v2, codestral | Isolated functions, CRUD routes, boilerplate, test scaffolds, file creation from templates | Use for mechanical work where the LLD contract is unambiguous |

### Assignment Table

**Read the "Who Writes / Who Reviews" column carefully.** "T3 → T1 review" means a local model writes the code and a top model reviews it before you merge. "T1 writes" means the top model does the implementation directly — don't waste time having a local model attempt it first.

| Week | Task | Your Hours | When | Who Writes | Who Reviews | Why |
|------|------|-----------|------|------------|-------------|-----|
| 1 | OPS-001 scaffold | 3–4h | Weekend | **You** | n/a | Foundation. Copy from design §24. Don't delegate. |
| 1 | OPS-002 CI/PR/prompts | 0.5h | Weeknight | **T3 local writes** | **You glance** | Pure template copy. If the YAML is valid, ship it. |
| 1 | SCHEMA-001 types | 4–6h | Weekend | **T1 writes** | **You pair** | `[Joint; 17]` + serde/schemars/ts-rs is genuinely hard. A local model will get the derive combinations wrong and waste your time. T1 gets it right in one pass. |
| 2 | RUST-001 motion-core | 4–5h | Weekend | **T1 writes** | **You verify math** | Hermite interpolation, BFS bone enforcement, projection. Wrong math = wrong product. Not reviewable by a lesser model. |
| 2 | RUST-001 rhythm-core | 2–3h | Weeknight | **T3 local writes** | **T1 reviews** | BeatClock and beat-event generation are simple modulo math. LLD-3 is explicit enough. T1 reviews the output for edge cases (float modulo, bar boundaries). |
| 2 | RUST-001 CLIs | 1h | Weeknight | **T3 local writes** | **You glance** | Thin clap wrappers. LLD-4 spells out every arg and exit code. If `cargo build` passes and the golden output looks right, done. |
| 2 | WASM-001 adapters | 4–6h | Weekend | **T1 writes** | **You debug** | wasm-pack + wasm-bindgen + TypeScript adapter is cross-language plumbing. Local models consistently botch WASM binding types. T1 writes, you debug the inevitable wasm-bindgen edge case. |
| 3 | CHECK-001 terminal proof | 1–2h | Weeknight | **You** | n/a | Human gate. You run `just ginga-terminal` and judge the output. |
| 3 | CORPUS-001 notes | 8–12h | Weekend | **You** | n/a | Your domain knowledge. No model can write your mechanics summaries from your school's perspective. |
| 4 | CONTENT-001 ontology JSON | 3–4h | Weekend | **T3 local drafts** | **You correct values** | Local model creates the 7 JSON files from your corpus notes. You fix every field value — aliases, mechanics_summary, source_refs. The structure is mechanical; the content is yours. |
| 4–5 | CONTENT-001 Move keyframes | 15–24h | 2 weekends | **T1 proposes rough coords** | **You iterate every pose** | T1 reads your mechanics description and proposes initial joint positions. You run cli-pose-at-beat, look at the numbers, adjust until Gold Regional Standard. This is the soul of the product. No model can judge whether a ginga has correct weight transfer. |
| 4 | CONTENT-001 toque JSON | 1h | Weeknight | **T3 local writes** | **You glance** | Single file, exact format in LLD-13.3. Mechanical copy. |
| 5 | CONTENT-001 golden vectors | 1–2h | Weeknight | **T3 local runs CLIs** | **You glance** | Run cli-pose-at-beat and cli-timeline, capture output. No judgment needed. |
| 6 | PARSER-001 LLMProvider + route | 1–2h | Weeknight | **T3 local writes** | **T2 reviews** | Hono route + zod is standard backend. LLD-10 is explicit. T2 reviews for error handling edge cases (timeout, retry logic). |
| 6 | PARSER-001 alias resolver | 1–2h | Weeknight | **T3 local writes** | **T2 reviews** | Levenshtein + ontology lookup. Deterministic logic. T2 reviews for off-by-one in edit distance and multi-word alias matching. |
| 6 | UI-001 PlaybackEngine | 2–3h | Weekend | **T1 writes** | **You verify timing** | rAF loop + BeatClock + subscriber error isolation. One timing bug breaks all playback. Not worth risking a local model attempt. |
| 6 | UI-001 StickFigureRenderer | 2–3h | Weekend | **T1 writes** | **You judge aesthetics** | Canvas 2D with body-region color mapping, line widths, joint markers, ground plane, phosphor accent. The aesthetic is load-bearing. T1 gets the drawing code right; you judge whether it looks like the spec's visual identity. |
| 7 | UI-001 SequenceEditor + chips | 2–3h | Weeknight | **T3 local writes** | **T2 reviews** | React components + zustand. Standard frontend. T2 reviews for drag-and-drop edge cases and edit history correctness. |
| 7 | UI-001 PromptInput + save/load | 1–2h | Weeknight | **T3 local writes** | **You glance** | Form + fetch + file persistence. Boilerplate. |
| 7 | UI-001 ExportDialog | 1–2h | Weeknight | **T3 local writes** | **T2 reviews** | MediaRecorder API has Chrome-specific quirks. T2 reviews for codec handling and error states. |
| 7 | UI-001 WarningsPanel | 1h | Weeknight | **T3 local writes** | **You glance** | Zustand store is already written in LLD-12. Component is a list renderer. |
| 7 | UI-001 UX gates (×4) | 4–6h | Weekend | **You** | n/a | Human gates. You test the full loop end-to-end. |
| 8 | Integration testing | 3–4h | Weekend | **T2 writes tests** | **You run them** | E2E smoke tests need cross-module understanding. T2 writes, you execute and judge. |
| 8 | Bug fixes | 3–4h | Weekend | **T1 for cross-module, T2 for isolated** | **You verify** | Triage first: if the bug crosses crate/package boundaries, T1. If it's in one file, T2. |
| 8 | Final review pass | 3–4h | Weekend | **You** | n/a | Full loop, aesthetic, tone. Non-delegable. |

### The Simple Rule

- **T1 writes** when getting it wrong costs you a full session to debug (math, WASM bindings, timing, aesthetics)
- **T3 writes → T1 or T2 reviews** when the LLD contract is unambiguous and the risk is edge cases, not fundamental approach
- **T3 writes → you glance** when it's pure template/boilerplate and `cargo build` or `npm run typecheck` is the real gate
- **You write** when it's domain knowledge, movement truth, or aesthetic judgment

### Decision Rules for Tier Selection

- **If the task touches 3+ files across crate/package boundaries** → T1
- **If the task involves Rust generics, macros, WASM bindings, or f64 math correctness** → T1
- **If the task is a single module with a clear LLD contract and tests** → T2
- **If the task is file creation from a template, CRUD, or boilerplate** → T3
- **If the task involves domain judgment, aesthetics, or movement truth** → You
- **If a T3 agent fails the same task twice** → escalate to T2, don't retry at T3
- **If a T2 agent produces code that breaks golden tests or cross-module contracts** → escalate to T1 for the fix

---

## Rules While Executing

1. **Serial through Week 3.** No more than 1 agent at a time until CHECK-001 passes. The contract spine must be solid before fanning out.
2. **Max 2 parallel agents in Weeks 4–5.** One on parser/API, one on frontend. They touch different directories.
3. **Every human gate is a hard stop.** Don't let agents proceed past a 🔴 checkpoint. Write the gate file.
4. **Merge dependency-first.** Schema → engines → WASM → golden vectors → API/web. Never merge a consumer before its dependency.
5. **Content is calendar time, not agent time.** CONTENT-001 is 20–30h of your focused work. Plan for it. It's the soul of the product.
6. **If a task fails twice with the same approach, stop the agent and rethink.** Don't let local models burn cycles on a broken approach.
7. **End each day with one artifact.** Screenshot, clip, terminal output, golden vector diff — something tangible that proves progress.

---

## Tracking

Use this section to mark progress as you go.

| Week | Task | Status | Started | Completed | Gate Approved | Notes |
|------|------|--------|---------|-----------|---------------|-------|
| 1 | OPS-001 | not started | | | n/a | |
| 1 | OPS-002 | not started | | | n/a | |
| 1 | SCHEMA-001 | not started | | | n/a | |
| 2 | RUST-001 | not started | | | n/a | |
| 2 | WASM-001 | not started | | | n/a | |
| 3 | CHECK-001 | not started | | | pending | |
| 3 | CORPUS-001 | not started | | | pending | |
| 4–5 | CONTENT-001 | not started | | | pending | |
| 6 | PARSER-001 | not started | | | n/a | |
| 6–7 | UI-001 | not started | | | pending (×4) | |
| 8 | Integration | not started | | | n/a | |
| 8 | Final review | not started | | | n/a | |
