# Capoeira Sequencia — AI Ops Design

Status: working ops contract  
Owner: builder  
Audience: builder + local agents + premium review lanes  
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

This ops model is built to fit the latest requirements, which define a **combined product + technical contract**, a **polyglot monorepo**, **thin vertical slices**, **Rust-sourced schemas**, a **thin WASM boundary**, and the rule that the shortest path is a working **parse → edit → play → export** loop rather than trying to build everything at once. fileciteturn27file0turn27file1

---

## 2. Non-negotiable project truths

These are the invariants every agent, reviewer, and human should know.

1. **One canonical repo.** No separate long-lived repos for parallel work.
2. **Use short-lived worktrees/branches per task.**
3. **Rust types are the source of truth** for shared schemas. fileciteturn27file0
4. **Beat_Clock is the single authoritative timing source** for animation, audio, export, and editor preview. fileciteturn27file0
5. **Builder is the semantic authority** for ontology; books are enrichment only. fileciteturn27file0
6. **No silent fallback.** Missing coverage and uncertainty must be surfaced, not hidden. fileciteturn27file0
7. **Stylization is visual only, not semantic.** Carybé sits on top of canonical pose/timing truth. fileciteturn27file0
8. **All core capability should be reachable through CLI + UI parity.** fileciteturn27file1
9. **Providers must be swappable by configuration**, not code rewrite. fileciteturn27file0
10. **Thin vertical slices beat broad parallel chaos.** The shortest path is parse → edit → play → export with minimal content. fileciteturn27file0

---

## 3. Tooling and review lanes

### 3.1 Generation lanes

**Primary code generation**
- local LLM agents on the Mac
- continuous unit-test-driven iteration
- can run for long periods

### 3.2 Premium review lanes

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

### 3.3 Human lanes

**Human review is mandatory for**
- ontology semantics
- lineage-sensitive meaning
- UX trust
- rendering usefulness
- tone/microcopy
- disagreement between Google and Codex

### 3.4 Important Google note

Google AI Pro is excellent for **bulk review and app-level analysis**, but if you want to automate Gemini from code using `.env` keys, that means using the **Gemini API / AI Studio billing path**, which is separate from the Google AI Pro subscription. Do not assume your AI Pro subscription itself is the API credential. citeturn0search0turn0search1


### 3.5 Mac host operating policy (24/7 local agent mode)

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

### 3.6 Review responsibilities by layer

**Local LLMs + deterministic tooling**
- generate code
- run unit tests
- run lint / typecheck / golden tests
- run schema round-trip tests
- run deterministic engine checks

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
    tasks/
      task-ledger.md
      task-packets/
  ops/
    capoeira_sequencia_ops_design.md
    review-policy.md
    reviewer-prompts/
      google_bulk_review.md
      codex_pr_review.md
      human_checkpoint.md
  apps/
    web/
    parser/
  crates/
    core/
    schema/
    cli/
  data/
    ontology/
    moves/
    toques/
    eval/
    library/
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
DATA_DIR=./data
LIBRARY_DIR=./data/library
ONTOLOGY_DIR=./data/ontology
EVAL_DIR=./data/eval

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

**Kiro produces the task ledger from the requirements. Local agents implement one task at a time in isolated worktrees. Local tests gate every change. Serious review is preserved in GitHub PRs. Google does bulk high-level review. Codex does targeted code/refactor review. Humans approve semantics, UX, and rendering trust.**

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

Kiro creates and maintains:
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

Default build order:

1. contracts spine
2. minimal parser loop
3. minimal playback loop
4. minimal export loop
5. editor correction loop
6. persistence + notes
7. glossary + suggestions
8. stretch systems (ingestion, Carybé, deeper authoring)

This follows the requirements directly: thin slices, “one move / one toque / one view,” and the shortest path being parse → edit → play → export rather than ingestion first. fileciteturn27file0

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
- keep the WASM boundary thin and logic-free
- do not hide provider-specific behavior in business logic

This style is aligned with the requirements: deterministic Rust core, pluggable providers, a thin WASM boundary, and CLI composition. fileciteturn27file0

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
- required Google review completed
- required Codex review completed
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
3. Catch missing uncertainty/fallback states
4. Catch requirements drift
5. Catch obvious UX/rendering issues from screenshots/clips

Inputs:
- requirements excerpt
- PR summaries
- screenshots
- short clips
- failing logs
- known limitations

Output format:
- critical issues
- likely issues
- missing states
- requirements mismatches
- follow-up tasks to create
- things that look correct
```

## 12.2 Codex PR review prompt

```md
Review this PR as a code/refactor critic.

Focus on:
1. unnecessary complexity
2. hidden mutable state
3. broken contracts
4. violations of functional-first / pragmatic / minimal style
5. refactors that would reduce coupling
6. missed tests

Do not redesign the product. Stay within the task packet and requirements.

Output format:
- must fix
- should fix
- simplification opportunities
- tests missing
- acceptance verdict
```

## 12.3 Human checkpoint prompt

```md
Run this checklist:
- Can I understand the main action quickly?
- Can I tell when the system is uncertain?
- Can I correct the system quickly?
- Does the UI feel trustworthy?
- Does the tone feel like a coach, not enterprise software?
- Does the rendering help study and correction?
- Did the system hide any uncertainty or missing content?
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
- [ ] UI / rendering
- [ ] refactor
- [ ] export / playback

## Tests
- [ ] unit tests
- [ ] lint / typecheck
- [ ] golden outputs
- [ ] integration tests
- [ ] artifact pack attached

## Review requested
- [ ] Google bulk review
- [ ] Codex code review
- [ ] Human semantic review
- [ ] Human UX review

## Artifacts
- screenshots:
- clips/GIFs:
- logs:
- known limitations:

## Style check
- [ ] functional-first
- [ ] pragmatic/minimal
- [ ] side effects isolated at boundaries
- [ ] no hidden fallback
```

---

## 14. Definition of done

A slice is done only when:
- task packet scope was respected
- local checks passed
- required artifacts exist
- required Google bulk review happened
- required Codex review happened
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
11. add review queue + backoff script for Gemini/Codex
12. run the first slice: **contracts spine + minimal parse → edit → play → export path**

---

## 16. Final rule

**Local agents do the volume work. Google catches high-level feature bugs in bulk. Codex is the highest-reasoning code lane: it reviews specs/design/tasks, tightens integration tests, and coordinates risky cross-worktree changes. Humans guard semantics, UX, and trust. GitHub PRs preserve the memory.**

That is the operating system for this project.
