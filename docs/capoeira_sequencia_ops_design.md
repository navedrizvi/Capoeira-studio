# Capoeira Sequencia — AI Ops Design

Status: working ops contract  
Owner: builder  
Audience: builder + implementation agents + review lanes  
Repo mode: one canonical monorepo, many short-lived worktrees/branches  

---

## 1. Purpose

This document captures **how to actually run the project**.

It is not the product requirements. It is the **execution/ops design** that tells us:

- how tasks are created from the requirements
- how local agents generate code
- how premium models review code and feature slices
- how GitHub PRs become the system of record
- how human UX / semantic checks are inserted
- how secrets and provider credentials are handled
- how to keep the codebase **functional-first, pragmatic, minimal, and contract-driven**

This ops model is built to fit the latest requirements, which define a **combined product + technical contract**, a **polyglot monorepo**, **thin vertical slices**, **Rust-sourced schemas**, **golden-tested TypeScript engine ports**, and the rule that the shortest path is a working **parse → edit → visual play → visual export** loop rather than trying to build everything at once. A minimal drum cue may support Phase 1 playback, but full sound is a separate Phase 2 lane.

---

## 2. Non-negotiable project truths

These are the invariants every agent, reviewer, and human should know.

1. **One canonical repo.** No separate long-lived repos for parallel work.
2. **Use short-lived worktrees/branches per task.**
3. **Rust types are the source of truth** for shared schemas. fileciteturn27file0
4. **Beat_Clock is the single authoritative timing source** for animation, optional drum cue, Phase 2 audio, export, and editor preview. fileciteturn27file0
5. **Builder is the semantic authority** for ontology; books are enrichment only. fileciteturn27file0
6. **No silent fallback.** Missing coverage and uncertainty must be surfaced, not hidden. fileciteturn27file0
7. **Stylization is visual only, not semantic.** Carybé sits on top of canonical pose/timing truth. fileciteturn27file0
8. **All core capability should be reachable through CLI + UI parity.** fileciteturn27file1
9. **Providers must be swappable by configuration**, not code rewrite. fileciteturn27file0
10. **Thin vertical slices beat broad parallel chaos.** The shortest path is parse → edit → visual play → visual export with minimal content. fileciteturn27file0

---

## 3. MVP Ops Mode — Fewer Steps, Same Quality

For MVP execution, use this simplified loop. The longer sections below are reference policy, not ceremony to repeat on every small change.

### The Five-Step Loop

1. **Select one task packet from the source-of-truth requirements/design/tasks stack.** Confirm task ID, allowed paths, required checks, and whether a human gate exists.
2. **Work in one branch/worktree.** One task, one branch, one coherent PR/CR. No unrelated cleanup.
3. **Run the local gate.** Run the smallest complete check set for the touched layer: Rust tests for Rust, TS lint/typecheck/vitest for TS, schema generation checks for contracts, golden tests when engines/CLIs move.
4. **Route review by risk.** Small isolated changes need local checks and a concise PR note. User-facing, schema, parser, storage, playback/audio/rendering, export, ontology, or cross-boundary changes need artifact evidence and the routed review lane.
5. **Stop at human gates.** Write `spec/gates/pending/{task_id}.md`; proceed only when `spec/gates/approved/{task_id}.md` exists. WhatsApp/email/desktop alerts are optional convenience, not authority.

### MVP Review Routing

| Change type | Required before merge |
|---|---|
| Small isolated helper / scaffold | local checks + PR note |
| Schema / generated contracts | local checks + generated diff clean + Codex targeted review |
| Parser / ontology / aliases | local checks + eval subset + human semantic gate |
| Playback / audio / rendering / export | local checks + artifact clip/screenshot + human trust gate |
| UX workflow | mock states + screenshot/clip + human UX gate |
| Cross-boundary feature slice | local checks + artifact pack + Google bulk review + Codex if code-risky |

### MVP Build Order

1. Foundation scaffold
2. Contracts spine
3. Motion/rhythm reference engines
4. Ginga-in-terminal proof
5. Minimal visual playback loop with optional drum cue
6. Minimal parser loop
7. Editor correction loop
8. Persistence + notes
9. Multiview + visual export
10. Sound MVP lane
11. Glossary + suggestions
12. Eval/content baseline
13. Ops hardening and stretch systems

### Human Gate Files

Gate files are plain Markdown so they are easy to read in Git and easy for agents to detect.

```text
spec/gates/
  pending/<task_id>.md
  approved/<task_id>.md
  rejected/<task_id>.md
```

Each pending gate file includes:
- task ID and PR/artifact links
- exact checklist for the builder
- requirement/design/task references
- pass/fail notes area

---

## 4. Parallel CR Delivery Topology

The goal is not to run as many agents as possible. The goal is to keep the critical path moving while sidecar work prepares the next mergeable CR. Parallelism is useful only when file ownership and data contracts are clear.

### Dataflow Topography

```mermaid
flowchart LR
    Specs["Requirements / design / tasks"] --> Packets["Task packets<br/>allowed paths + tests + gates"]

    Packets --> SchemaCR["Schema CRs<br/>crates/schema-types"]
    SchemaCR --> Gen["Generated contracts<br/>TS types + JSON Schema"]

    Gen --> RustMotion["Rust motion core<br/>pose / project / jogo"]
    Gen --> RustRhythm["Rust rhythm core<br/>toques / BeatClock"]
    Gen --> API["Hono API<br/>parse / library / suggest / export"]
    Gen --> Web["React app<br/>editor / playback / renderer"]
    Gen --> Content["Content JSON<br/>ontology / moves / toques / eval"]

    RustMotion --> RustCLI["Rust CLIs<br/>validate / timeline / pose-at-beat / project"]
    RustRhythm --> RustCLI
    RustCLI --> Golden["Golden vectors<br/>tests/golden"]
    Golden --> TSEngine["TS engine ports<br/>motion.ts / rhythm.ts"]

    Content --> API
    Content --> Web
    API --> Web
    TSEngine --> Web

    Web --> Artifacts["Artifacts<br/>screenshots / clips / logs"]
    API --> Artifacts
    RustCLI --> Artifacts

    Artifacts --> Google["Google bulk review<br/>feature/integration"]
    Artifacts --> Codex["Codex targeted review<br/>contracts/code/tests"]
    Artifacts --> Human["Human gate<br/>semantics / UX / rhythm / rendering"]

    Human --> Gate["spec/gates/approved<br/>or rejected"]
    Google --> Followups["Follow-up task packets"]
    Codex --> Followups
    Gate --> Merge["Merge CR"]
    Followups --> Packets
```

### Workstreams

| Stream | Owns | Can parallelize with | Blocks |
|---|---|---|---|
| Contracts | `crates/schema-types`, `crates/schema-gen`, generated schemas/types | little at first | everything downstream when schema changes |
| Rust engines | `crates/motion-core`, `crates/rhythm-core`, Rust CLIs, golden fixtures | API/web mocks/content once schemas exist | TS engine equivalence, terminal proof |
| TS runtime/web | `packages/web`, TS engine ports, renderer, audio, editor | API/content/ops after generated types exist | user-facing artifacts and UX gates |
| API/parser/storage | `apps/api`, parser, storage, library, suggestion, export routes | web mocks/content/Rust engines | parse/edit/library/export integration |
| Content | `content/*`, `library/sequences`, eval corpus | most code streams after schemas exist | parser eval, glossary, human semantic gates |
| Ops/review | `scripts/*`, `.github/*`, `ops/*`, `spec/gates/*` | almost everything | human-gate reliability and review throughput |
| Review/QA | artifact packs, acceptance tests, PR review notes | implementation streams after first artifacts | merge of risky/user-facing CRs |

### Parallel Waves

**Wave 0: Repo foundation**
- Mostly serial.
- One CR creates the workspace shape, commands, CI shell, env template, gate folders, and PR template.
- Parallel work before this is noise.

**Wave 1: Contract spine**
- Mostly serial around `crates/schema-types`.
- Parallel sidecars can prepare docs, empty package scaffolds, mock UX fixtures, and ops scripts, but they must not invent schemas.
- Merge order: schema types → schema generation → generated artifacts check.

**Wave 2: Engine/API/Web/content split**
- After the first generated contracts exist, split into independent CR lanes:
- Rust motion lane: interpolation, projection, `cli-pose-at-beat`.
- Rust rhythm lane: toque loading, BeatClock, `cli-timeline`.
- API lane: Hono health/parse stubs, zod validation, storage interface.
- Web lane: Vite shell, mock data, SystemStatus, static editor/view-grid states.
- Content lane: minimal ontology, ginga move, first toque, eval seed.
- Ops lane: gate script, review pack helper, worktree helper.

**Wave 3: Integration proof**
- Join motion + rhythm + content through `just ginga-terminal`.
- This is a hard integration checkpoint before browser playback.
- Downstream UI CRs should not merge past this point if terminal proof is broken.

**Wave 4: Playback and parser vertical slices**
- Parallel but coordinated:
- Playback lane wires TS engine ports, canvas renderer, optional drum cue, and BeatClock. Full audio waits for the Sound MVP lane.
- Parser lane wires ontology loader, alias resolver, Hono parser, eval subset.
- Web editor lane continues mock-first until parser API is ready.
- Content lane expands only enough to support the slice.

**Wave 5: Product loop**
- Merge in this order when possible: parse → chip editor → visual playback → save/load → visual export → sound.
- Sidecar CRs can add glossary, suggestions, notes, and review artifacts, but the main loop remains the priority.

**Wave 6: Hardening and scale**
- After the visual loop works, parallelize content expansion, all-angles move validation, Sound MVP work, eval growth, export reliability, and UX polish.
- Stretch systems like book ingestion, Carybé model work, and pose-estimation authoring stay outside the critical path unless explicitly promoted.

### CR Slicing Rules

Each CR must have one owner and one primary write area.

| CR type | Good scope | Bad scope |
|---|---|---|
| Contract CR | one schema family + generated artifacts + round-trip tests | schema changes plus UI rewrite |
| Rust engine CR | one deterministic function family + property tests + CLI/golden update if needed | motion + rhythm + parser together |
| API CR | one route family or backend interface + vitest tests | API route plus frontend redesign |
| Web CR | one component/workflow state + mock fixtures + visual artifact | component changes plus storage migration |
| Content CR | one content batch + validation + human gate if semantic | generated content mixed with code refactor |
| Ops CR | one tool/workflow improvement + smoke check | changing gates, CI, and task policy together |

Default CR size target:
- small scaffold/helper: under 150 changed lines
- normal implementation: under 500 changed lines
- generated artifacts may exceed this, but must be clearly separated
- anything larger needs a short split/merge rationale in the PR

### File Ownership and Collision Rules

- `crates/schema-types/**` is exclusive. Only one active schema CR at a time.
- Generated files are owned by the schema CR that changes them.
- `packages/web/src/engine/**` belongs to TS engine equivalence work; UI CRs consume it, not rewrite it.
- `packages/web/src/stores/systemStatus.ts` is shared infrastructure; changes require coordination note in the PR.
- `apps/api/src/parser/**` and `content/ontology/**` must coordinate when alias semantics change.
- `content/moves/**` and glossary UI can parallelize, but every animated move requires its own human gate before shipping.
- If two tasks need the same file, one waits or the task packet is rewritten. Agents do not resolve ownership by racing.

### Merge Conveyor

Use four queues in the task ledger:

| Queue | Meaning | Action |
|---|---|---|
| `ready` | dependencies satisfied, no file collision | create worktree/branch |
| `active` | agent is implementing | owner updates status and changed paths |
| `review` | local checks passed, waiting review/gate | route to local/Codex/Google/human |
| `blocked` | waiting schema, gate, artifact, or merge | name the blocker and next unblock action |

Merge order is dependency-first, not completion-first:
1. contract/schema CRs
2. generated types/schemas
3. deterministic Rust reference and CLIs
4. golden vectors
5. TS engine equivalence
6. API/web consumers
7. user-facing integration
8. content expansion and polish

### Review Topography

Local agents can open many CRs, but review should be batched by risk:

- **Local-only:** small helpers, scaffolds, non-user-facing cleanup.
- **Codex targeted:** schema, engine math, parser contracts, storage/export, large refactors, integration tests.
- **Google bulk:** screenshots/clips/logs for a whole feature slice or daily artifact pack.
- **Human gate:** ontology meaning, move correctness, rhythm feel, audio authenticity, UX trust, rendering usefulness.

Do not send every micro-CR to premium review. Save premium review for places where the mistake would be expensive.

### Practical Daily Operating Rhythm

1. Start day by updating the task ledger queues.
2. Pick one critical-path task for the strongest local agent.
3. Start one or two sidecar tasks only when their write paths are disjoint.
4. Merge dependency CRs before consumer CRs.
5. End day with one artifact pack for whatever user-facing slice exists.
6. Convert review findings into new task packets, not loose notes.

### Do Not Parallelize These Blindly

- schema redesign
- BeatClock semantics
- renderer interface changes
- parser output schema
- storage migration behavior
- gate approval/rejection semantics
- all-angles move verification

These are coordination points. Move fast around them, not through them.

---

## Detailed Tooling and Review Lanes

### Generation lanes

**Primary implementation lane**
- main coding lane for first ship
- owns most contract, engine, adapter, API, UI, and refactor work
- chosen per slice based on quality, not ideology

**Optional local lab lane**
- cheap boilerplate, experiments, offline learning, and non-critical scaffolds
- may assist, but is not a merge-critical dependency
- never becomes the default writer for risky or cross-boundary slices

### Premium review lanes

**Google AI Pro**
- primary bulk review lane
- best for large-context feature review, screenshot/video review, high-level bug catching, and requirements drift checks
- use for batched slice review, not tiny PR-by-PR nitpicking

**Codex via ChatGPT Plus**
- highest-reasoning **code** critique lane
- targeted code/refactor/integration-review lane
- use for risky PRs, cross-file refactors, schema/parser/storage/runtime cleanup, and keeping the codebase minimal and composable
- review the **spec packet** for a slice when needed: requirements excerpts, design notes/ADRs, and task packet, not just the diff
- write or tighten **integration and acceptance tests** when a slice needs stronger end-to-end verification than local smoke tests provide
- act as a cross-worktree/cross-lane collaborator that spots missing coordination between different agent branches touching different parts of the monorepo
- Codex is included with ChatGPT Plus. citeturn0search2turn0search5

### Human lanes

**Human review is mandatory for**
- ontology semantics
- lineage-sensitive meaning
- UX trust
- rendering usefulness
- tone/microcopy
- disagreement between Google and Codex

### Important Google note

Google AI Pro is excellent for **bulk review and app-level analysis**, but if you want to automate Gemini from code using `.env` keys, that means using the **Gemini API / AI Studio billing path**, which is separate from the Google AI Pro subscription. Do not assume your AI Pro subscription itself is the API credential. citeturn0search0turn0search1


### Optional Mac host policy (24/7 local lab mode)

This section matters only if the builder chooses to run local models or long-lived local automation. It is not a first-ship dependency.

This project assumes the Mac may stay plugged in and run local agents for long stretches.

Host rules:
- run the local model server natively on macOS, not through a Docker path that would block GPU acceleration
- keep the Mac on power when running long local-agent sessions
- prevent automatic sleeping while on power so local agents, Ollama, queues, and worktrees do not stall mid-task
- allow the display to sleep if desired, but keep compute awake
- treat the Mac as an always-on workstation for agent runs, not as a laptop that may casually sleep in the middle of a slice

Recommended setup:
- on a Mac laptop: Apple menu → System Settings → Battery → Options → enable **“Prevent automatic sleeping on power adapter when the display is off”**
- for temporary long runs, it is acceptable to wrap the agent runner in `caffeinate` so a review/export batch cannot die due to sleep

Rationale:
- Apple’s current guidance documents the **“Prevent automatic sleeping on power adapter when the display is off”** setting for Mac laptops, and Apple also notes that `caffeinate` can be used to keep a Mac awake from Terminal when needed. citeturn0search0turn0search3

### Review responsibilities by layer

**Implementation lane + deterministic tooling**
- generate code in the routed implementation lane
- run unit tests
- run lint / typecheck / golden tests
- run schema round-trip tests
- run deterministic engine checks
- run fast smoke tests where appropriate

**Premium review lanes (Google + Codex)**
- review integration-test results
- inspect artifact packs (screenshots, clips, logs)
- judge whether feature slices actually satisfy the requirements
- catch high-level bugs, missing states, and cross-file regressions that local unit tests will miss

**Codex specifically owns the highest-reasoning code-integration role**
- review **requirements, design notes/ADRs, and task packets** before or during risky implementation, not just after code exists
- author or harden **integration tests / acceptance tests** for slice-level correctness when the local lane only has unit tests and smoke tests
- review coordination across multiple active worktrees/branches so one agent does not silently break another agent's assumptions
- turn high-level issues found by Google bulk review into concrete code/test/refactor follow-up work

**Human**
- approves semantics, UX trust, rendering usefulness, tone, and disagreement resolution

---

## 4. Repo structure

```text
repo/
  spec/
    requirements.md
    adrs/
    slices/
    gates/
    tasks/
      task-ledger.md
      task-packets/
  ops/
    review-policy.md
    reviewer-prompts/
      google_bulk_review.md
      codex_pr_review.md
      human_checkpoint.md
  apps/
    api/
  packages/
    web/
    shared/
  cli/
  crates/
    schema-types/
    schema-gen/
    motion-core/
    rhythm-core/
    motion-wasm/        # Active MVP browser adapter
    rhythm-wasm/        # Active MVP browser adapter
    cli-validate/
    cli-timeline/
    cli-project/
    cli-pose-at-beat/
    cli-render-plan/
    cli-export-plan/
  content/
    ontology/
    moves/
    poses/
    toques/
    eval/
  library/
    sequences/
  exports/
  scripts/
  .github/
    workflows/
    pull_request_template.md
```

### Branch / worktree convention

- `main` = protected
- `agent/<lane>/<task-id>` = short-lived worktree/branch
- one task = one worktree = one CR/PR

Do **not** let an agent accumulate unrelated work in one branch.

---

## 5. Secrets, credentials, and `.env`

### 5.1 Rule

Store local credentials in a **local `.env` file** and load them into the program at runtime.

Do **not** commit `.env`.

Commit only:
- `.env.example`
- config schemas
- docs for required variables

### 5.2 Recommended env layout

```bash
# Local generation / local models
OLLAMA_BASE_URL=http://localhost:11434
LOCAL_CODE_MODEL=qwen3-coder:30b
LOCAL_REVIEW_MODEL=deepseek-r1:32b

# Premium review lanes
OPENAI_API_KEY=
GEMINI_API_KEY=

# Optional routing/config
REVIEW_USE_GOOGLE=true
REVIEW_USE_CODEX=true
REVIEW_BULK_MODE=true

# Paths
DATA_DIR=./content
LIBRARY_DIR=./library
ONTOLOGY_DIR=./content/ontology
EVAL_DIR=./content/eval
GATES_DIR=./spec/gates

# Runtime / CLI
DEFAULT_TOQUE=sao_bento_grande_regional
DEFAULT_RENDERER=stick
APP_ENV=development
```

### 5.3 Secrets policy

- `.env` stays local only
- CI uses GitHub Actions secrets
- never echo keys in logs
- never include raw keys in artifact packs
- never upload `.env` in PRs
- write a `.gitignore` rule on day one

### 5.4 Important review distinction

- **Google AI Pro app access** is for manual/bulk review workflows
- **Gemini API key** is for programmatic automation in code
- **OpenAI API key** is only needed if you automate API-based review outside the app; Codex in ChatGPT Plus can also be used manually without putting a ChatGPT web login secret in your repo

---

## 6. Work model in one sentence

**The builder maintains the source-of-truth requirements/design/tasks stack. A designated planning lane turns that into task packets. A primary high-capability coding lane implements most slices in isolated worktrees. Local checks gate every change. Google reviews batched feature artifacts. Codex reviews code-risky slices. Humans approve semantics, UX, and rendering trust.**

---

## 7. Step-by-step operating process

## Step 0 — Keep the source of truth clean

Inputs:
- requirements doc
- ADRs
- slice plan
- task ledger

Actions:
- update `spec/requirements.md` only when product/technical truth changes
- update ADRs for cross-cutting architectural decisions
- update slice/task docs before implementation starts

Output:
- stable spec packet for agents

---

## Step 1 — Build the task ledger from the requirements

The builder or designated planning lane creates and maintains:
- `spec/tasks/task-ledger.md`
- one task packet per task under `spec/tasks/task-packets/`

A task packet must contain:
- task ID
- slice name
- linked requirement sections
- linked design notes / ADRs if relevant
- allowed files/directories
- exact inputs/contracts
- exact outputs
- tests required
- artifact requirements
- reviewer routing
- whether Codex review must include **spec review**, **integration test authorship**, or **cross-worktree coordination**
- invariants not to break

### Task classes

- `SCHEMA-*`
- `RUST-*`
- `PARSER-*`
- `PLAYBACK-*`
- `UI-*`
- `EXPORT-*`
- `STORAGE-*`
- `EVAL-*`
- `UX-*`

### Example rule

A local agent should **never** get: “build the MVP.”  
It should get: “Implement `SCHEMA-004`: add versioned `Sequence` schema field generation, update TS + JSON Schema artifacts, add round-trip tests, touch only `crates/schema/*` and generated artifacts.”

---

## Step 2 — Pick only thin vertical slices

Default build order (must match §3 MVP Build Order):

1. contracts spine
2. motion/rhythm reference engines
3. ginga-in-terminal proof
4. minimal visual playback loop with optional drum cue
5. minimal parser loop
6. editor correction loop
7. persistence + notes
8. multiview + visual export
9. sound MVP lane
10. glossary + suggestions
11. eval/content baseline
12. ops hardening
13. stretch systems (ingestion, Carybé, deeper authoring)

This follows the requirements directly: thin slices, “one move / one toque / one view,” and the shortest path being parse → edit → visual play → visual export rather than ingestion or full sound first. fileciteturn27file0

---

## Step 3 — Create agent worktree / branch

For each task:

```bash
git worktree add ../wt-schema-004 -b agent/schema/SCHEMA-004 main
cd ../wt-schema-004
```

Rules:
- one worktree per task
- one task per branch
- no unrelated edits
- delete worktree after merge

---

## Step 4 — Local agent implements

Local agent responsibilities:
- write code
- add/update unit tests
- update fixtures/golden files when required
- keep changes small and scoped
- respect task packet file boundaries
- prefer pure functions and thin adapters

### Style doctrine

The codebase should stay:
- functional-first
- pragmatic
- minimal
- contract-driven
- low-magic
- composable
- explicit about side effects

### Style rules

- prefer pure functions over stateful service objects
- isolate side effects at boundaries
- prefer data transformations over inheritance / framework cleverness
- avoid speculative abstractions
- keep orchestration thin
- keep the TS engine ports math-only and golden-tested against the Rust CLI reference
- do not hide provider-specific behavior in business logic

This style is aligned with the requirements: deterministic Rust core, pluggable providers, golden-tested TypeScript runtime ports, and CLI composition.

---

## Step 5 — Local verification gate

Every task must pass local checks before PR creation.

### Required local checks

- unit tests
- lint / format
- typecheck
- schema round-trip tests where relevant
- CLI golden tests where relevant
- deterministic property tests for core math where relevant
- parser JSON round-trip where relevant
- fast local integration smoke tests where relevant

### Rule

Local agents verify **unit tests and deterministic checks** and may run fast smoke-level integration checks. They do **not** claim a feature is “done” based only on that. Feature-level integration acceptance, especially when screenshots, clips, timing, or multi-view behavior matter, is part of the premium review + human checkpoint path.

Operational split:
- **local agents own unit tests, deterministic checks, and smoke tests**
- **Codex owns the strongest code-level integration-test / acceptance-test authorship pass when a slice is risky or cross-cutting**
- **Google owns bulk multimodal/high-level feature review of the resulting artifacts**

---

## Step 6 — Open PR / CR in GitHub

All serious review lives in GitHub PRs.

A PR must include:
- task ID
- linked requirement(s)
- changed files summary
- tests run
- artifacts attached if user-facing or integration-affecting
- known limitations
- requested review lanes

### PR classes

**Small**
- isolated helper / minor CRUD / non-risky CLI work

**Standard**
- parser, schema, storage, runtime, UI component work

**High scrutiny**
- rendering, playback, timing, ontology semantics, migration, provider swap, export

---

## Step 7 — Build the artifact pack

For any feature slice or integration-affecting PR, create an artifact pack.

Artifact pack contents:
- screenshots
- short clips/GIFs
- PR summary
- failing cases
- logs/traces
- before/after screenshots where relevant
- known limitations
- linked requirements

### Why

Google should review **bundles**, not tiny diffs one by one. This is where your student Google AI Pro gives the best value.

---

## Step 8 — Run bulk Google review

Use Google AI Pro as the **primary bulk review lane**.

### Send Google
- artifact pack
- relevant requirement excerpts
- PR summary or set of related PRs
- explicit review questions

### Ask Google to review for
- feature-level breakage
- missing states
- requirement drift
- screenshot/render inconsistencies
- bad UX flow
- obvious integration bugs
- missing uncertainty surfacing
- high-level “what are we missing?” critique

### Cadence

- daily batch
- or per slice batch
- not every tiny PR unless high risk

This is the cheapest strong strategy because Google AI Pro is already in your stack, is strong on large-context and multimodal review, and supports uploads / long review sessions. citeturn0search0

---

## Step 8.5 — Prepare the Codex spec packet for risky slices

Before a risky slice goes to Codex, assemble a compact **spec packet**:

- exact requirement excerpts
- relevant ADR/design notes
- the current task packet
- PR summary
- touched files list
- current local test results
- artifact pack summary if one exists
- list of neighboring active worktrees touching related areas

Purpose:
- Codex should review the **intended behavior and contracts**, not just the final diff
- Codex should be able to see when multiple branches are evolving interacting parts of the monorepo and call out coordination gaps early

---

## Step 9 — Escalate targeted PRs to Codex

Use Codex only when the review needs to be **code-centric**.

### Escalate to Codex when
- schema changed
- parser contracts changed
- storage / migration changed
- cross-file refactor happened
- Rust core logic changed
- Google bulk review found a high-level issue that now needs code surgery
- you want simplification / cleanup / better functional style

### Ask Codex to review for
- overengineering
- hidden coupling
- refactor opportunities
- broken contracts
- unnecessary mutable state
- violations of functional/minimal style
- missing or weak integration tests
- whether the code actually satisfies the requirements/design/task packet together, not just the diff in isolation
- cross-worktree / cross-lane coordination issues between simultaneously developed areas of the monorepo

This keeps Codex focused on the smaller set of high-value code reviews instead of wasting Plus usage on bulk multimodal inspection. In this ops model, Codex is not just a linter with opinions: it is the **highest-reasoning code lane** that can read the slice spec packet, tighten integration tests, and coordinate code changes across concurrently developed worktrees before merge. Codex is included with Plus, but Plus is still positioned as lighter-use than higher tiers, so use it surgically. citeturn0search2turn0search14

---

## Step 10 — Human checkpoint

Human review is required when the change affects:
- ontology semantics
- lineage-sensitive interpretation
- UX clarity
- confidence/ambiguity presentation
- rendering usefulness
- tone/microcopy
- disagreement between Google and Codex

### Human review questions

#### Semantics
- did the system preserve school-specific meaning?
- did it flatten conflict sets or keep them visible?
- are Portuguese originals and English glosses preserved correctly?

#### UX
- can I understand the main action in 5 seconds?
- can I tell when the system is uncertain?
- can I correct the machine quickly?
- does the interface feel like a coach, not a dashboard?

#### Rendering / trust
- do the previews actually help correction?
- are missing animation / missing audio / ambiguity states surfaced honestly?
- does playback feel synchronized enough to trust?

---

## Step 11 — Merge and clean up

Only merge after:
- local checks pass
- all review lanes required by the task packet completed
- human checkpoint passed where needed

Then:

```bash
git checkout main
git merge --ff-only origin/main
cd ../repo
git worktree remove ../wt-schema-004
```

---

## 8. Review routing policy

### Default routing table

| Change type | Local checks | Google bulk review | Codex review | Human checkpoint |
|---|---:|---:|---:|---:|
| small helper / isolated CRUD | yes | no | no | no |
| feature slice demo | yes | yes | maybe | yes |
| schema / migration | yes | maybe | yes | maybe |
| parser / ontology | yes | yes | yes if risky | yes |
| playback / rendering | yes | yes | yes if refactor-heavy | yes |
| storage backend | yes | maybe | yes | yes if durability/UX impact |
| export path | yes | yes | maybe | yes |
| Carybé / multimodal rendering | yes | yes | maybe | yes |

### Escalation rule

- if local tests fail → local agent fixes
- if Google flags feature/integration issues → create follow-up task(s)
- if Codex flags code/design issues → local agent revises PR
- if Google and Codex disagree materially → human decides
- if issue is semantic, UX, or cultural → escalate to human immediately

---

## 9. Backend flow checkpoints

These must be explicit, not assumed.

### BE-0 — Contract checkpoint
Before implementation:
- schema impact
- migration impact
- file boundaries
- test plan
- failure states

### BE-1 — Schema trust checkpoint
After schema change:
- Rust compile
- JSON Schema generation
- TS generation
- round-trip tests
- migration impact review

### BE-2 — Ontology semantic checkpoint
After ontology/parser alias changes:
- alias resolution tests
- conflict set tests
- multilingual fidelity checks
- human semantic review

### BE-3 — Parser checkpoint
After model/prompt/provider changes:
- API contract tests
- timeout/unavailable-provider tests
- eval subset run
- Google review on failure patterns
- human review for uncertainty trust

### BE-4 — Storage/migration checkpoint
After persistence changes:
- save/load round-trip
- atomic save tests
- corrupt-entry handling
- export/import tests
- Codex review for design cleanliness

### BE-5 — No-silent-fallback checkpoint
Before promotion of backend-affecting slice:
- missing animation visible
- missing audio visible
- low-confidence parse visible
- provider unavailability visible
- migration failure explicit

---

## 10. UX and rendering checkpoints

### UX-0 — interaction framing
Before coding any new user-facing surface:
- is this MVP core or stretch?
- what is the simplest useful interaction?
- what uncertainty must be visible?

### UX-1 — static state review
Review mocked states:
- loading
- empty
- ambiguous
- no animation
- no audio
- export failure

### UX-2 — first interactive review
Human tests the interaction:
- parser → chip strip
- chip click → preview
- alternative swap → replay
- save → load → continue

### UX-3 — visual trust review
Review screenshot/clip bundle:
- multi-angle usefulness
- active beat visibility
- machine accent sparseness
- warmth of visuals
- honesty of placeholders

### UX-4 — correction workflow review
Human must try the full correction loop:
- type messy prompt
- inspect low-confidence chip(s)
- preview alternatives
- swap/reorder
- replay
- save notes

If this feels awkward, the slice is not done.

---

## 11. Bulk review strategy (cost-optimal)

This is the recommended low-cost / high-signal pattern.

### Per PR
- always run local checks
- do not always spend premium review effort

### Per day or per feature slice
Bundle into one pack:
- related PR summaries
- screenshots
- short clips
- integration logs
- known bugs
- linked requirements

Then:
1. send bundle to **Google AI Pro**
2. create follow-up tasks from its critique
3. escalate only the risky/fix-heavy subset to **Codex**
4. send semantics/UX trust questions to the human checkpoint

### Why this is optimal
- Google is strongest value for large-context and multimodal batch review in your stack
- Codex is better spent on code surgery and refactor critique
- local agents already cover the commodity generation lane

---


## 12. Rate limiting, queues, and backoff policy

Treat premium review lanes as quota-constrained resources.

### 12.1 General rules

- never let local agents directly hammer a premium provider in a tight loop
- batch review requests whenever possible
- queue review work instead of firing immediately from every PR event
- prefer stable Gemini models over preview models for routine automation because Google notes preview models can have more restrictive rate limits and shorter lifetimes than stable models. citeturn0search8
- assume quotas can be hit on three axes, not one

Google’s Gemini API docs say rate limits are evaluated across **requests per minute (RPM)**, **tokens per minute (TPM)**, and **requests per day (RPD)**, and exceeding any one of them can trigger a rate-limit error. Google’s troubleshooting page identifies **429 RESOURCE_EXHAUSTED** as the quota/rate-limit error. citeturn0search1turn0search2

### 12.2 Architecture rule

Use this pipeline for premium review:

1. local agents write review requests to a queue file / lightweight review table
2. a review scheduler groups them into bulk packs
3. the scheduler sends one bundled request to Google when enough related artifacts exist or on a cadence timer
4. only the subset marked `needs_code_review=true` is escalated to Codex

Do not make every PR open trigger a full premium review instantly.

### 12.3 Backoff policy

When Gemini or another premium lane returns a quota / rate-limit signal:
- classify it as transient unless repeated for the same batch after the maximum retry budget
- retry with exponential backoff and jitter
- reduce concurrency for the affected lane
- split oversized review packs if TPM pressure is likely the cause
- postpone non-urgent review jobs to the next cadence window
- surface the queue status in logs / GitHub comments rather than silently dropping review

Suggested default retry policy:
- attempt 1: immediate
- attempt 2: wait 30–60 seconds with jitter
- attempt 3: wait 2–5 minutes with jitter
- attempt 4: defer the job to the next scheduled review window and mark as `queued-rate-limit`

### 12.4 Cost / quota preservation rules

- Google is the **bulk** lane; do one large review instead of ten tiny ones
- Codex is the **surgical** lane; only escalate high-risk or code-centric items
- cache repeated requirement excerpts and invariant packets locally so they are not rebuilt or resent unnecessarily
- attach only the most relevant screenshots/clips, not entire noisy dumps
- keep one artifact pack per slice/day, not per micro-commit

### 12.5 Required observability

Every premium review job should record:
- provider
- model
- batch ID
- queue time
- attempt count
- rate-limit / quota error count
- final outcome (`reviewed`, `queued`, `deferred`, `failed-hard`)

If a provider is being rate-limited repeatedly, the system should continue local generation and testing work rather than stalling the whole pipeline.

## 12. Reviewer prompt templates

## 12.1 Google bulk review prompt

```md
You are reviewing a batched feature slice for the Capoeira Sequencia monorepo.

Review goals:
1. Catch high-level feature bugs
2. Catch integration mismatches
3. Catch missing uncertainty/fallback states (no silent fallback policy)
4. Catch requirements drift
5. Catch UX/rendering issues from screenshots/clips
6. Verify Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent)
7. Verify Beat_Clock is the single timing source (no parallel clocks)
8. Verify TS runtime engine didn't diverge from Rust reference (check golden vector test results)

Inputs: requirements excerpt, PR summaries, screenshots, short clips, failing logs, known limitations, engine equivalence test results.

Output format:
- critical issues
- likely issues
- missing states
- requirements mismatches
- follow-up tasks
- things that look correct
```

## 12.2 Codex PR review prompt

```md
Review this PR as the highest-reasoning code/refactor/integration critic for the Capoeira Sequencia monorepo.

Focus on:
1. unnecessary complexity, hidden mutable state, broken contracts
2. violations of functional-first / pragmatic / minimal style
3. refactor opportunities to reduce coupling
4. missed tests — especially integration tests and acceptance tests for risky slices
5. cross-worktree coordination: does this PR silently break assumptions in a concurrently developed branch?
6. spec/design/task-packet alignment — not just diff correctness
7. schema contract integrity (Rust → TS → JSON Schema → zod)
8. Beat_Clock invariant: one clock per session, no parallel time sources

Do not redesign the product. Stay within the task packet and requirements.

Output format:
- must fix
- should fix
- simplification opportunities
- tests missing (especially integration/acceptance)
- cross-worktree concerns
- acceptance verdict
```

## 12.3 Human checkpoint prompt

```md
Run this checklist:
- Can I understand the main action in 5 seconds?
- Can I tell when the system is uncertain?
- Can I correct the system quickly?
- Does the UI feel trustworthy?
- Does the tone feel like a coach, not enterprise software?
- Does the rendering help study and correction?
- Did the system hide any uncertainty or missing content?
- Does the aesthetic feel minimal / machinic / Bahia-regional?
- Is there any decorative element that does not serve a functional purpose?
- For move-content gates: does the animation look correct from ALL available camera angles?
```

---

## 13. GitHub PR template

```md
## Task
- Task ID:
- Slice:
- Requirements touched:

## Change type
- [ ] small isolated change
- [ ] feature slice
- [ ] schema / contract
- [ ] parser / ontology
- [ ] rust core
- [ ] TS engine
- [ ] UI / rendering
- [ ] refactor
- [ ] export / playback

## Tests
- [ ] unit tests pass (`just test-all`)
- [ ] lint / typecheck pass (`just lint-all`)
- [ ] golden outputs updated if needed
- [ ] property tests pass for affected core
- [ ] engine-equivalence tests pass if engine touched
- [ ] artifact pack attached (if user-facing)

## Review requested
- [ ] Google bulk review (feature slice / integration)
- [ ] Codex code review (schema / contract / refactor / integration tests)
- [ ] Human semantic review (ontology / lineage)
- [ ] Human UX review (any user-facing surface)

## UX Checkpoints (if user-facing)
- [ ] UX-0: interaction framing done before coding
- [ ] UX-1: static states reviewed
- [ ] UX-2: first interactive review passed
- [ ] UX-3: visual trust review (screenshot/clip bundle)
- [ ] UX-4: full correction workflow tested

## Human verification gates
- [ ] Any gate files written to `spec/gates/pending/`?
- [ ] Task blocks until approval?

## Artifacts
- screenshots:
- clips/GIFs:
- logs:
- known limitations:

## Style check
- [ ] functional-first (pure functions, data transformations)
- [ ] pragmatic/minimal (no speculative abstractions)
- [ ] side effects isolated at boundaries
- [ ] no hidden fallback (all uncertainty surfaced via SystemStatus)
- [ ] Bahia-minimalist aesthetic (terreiro clay / berimbau wood / smoke charcoal / aged paper + phosphor accent only)
```

---

## 14. Definition of done

A slice is done only when:
- task packet scope was respected
- local checks passed
- required artifacts exist
- all task-packet-routed review lanes completed
- required human checkpoint passed
- the change preserved the project invariants
- the PR review trail is preserved in GitHub

Not when “the local model said it works.”

---

## 15. Immediate next actions

1. create `spec/tasks/task-ledger.md`
2. create `.env.example`
3. add `.env` to `.gitignore`
4. add PR template
5. define first 10 task packets
6. set up worktree helper script
7. set up local test commands for each lane
8. create Google bulk-review artifact script
9. create Codex targeted-review checklist
10. add Mac 24/7 host setup notes (`prevent sleep on power adapter`, optional `caffeinate` wrapper)
11. optionally add review queue + backoff script for Gemini/Codex if API-automated review is actually used
12. run the first slice: **contracts spine + minimal parse → edit → visual play → visual export path**

---

## 16. Final rule

**The primary implementation lane does the volume work. Google catches high-level feature bugs in batch. Codex is the strongest code-review lane for risky slices, test hardening, and cross-worktree coordination. Humans guard semantics, UX, and trust. GitHub PRs preserve the memory.**

That is the operating system for this project.
