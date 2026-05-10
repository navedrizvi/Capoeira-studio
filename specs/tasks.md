# Tasks

## Active Scope

**Phase 2 is the only active phase.** Phase 2.5, Phase 4, Phase 5, and all "Later" sections exist for continuity and planning. **Do not start them without owner greenlight.** If an agent lands in this file, finish Phase 2 work first.

## Phase 2 — Glossary Completion

### Authoring Architecture (Phase B)

- [x] Pose modifier grammar: extend `derived_from` with typed `modifiers: PoseModifier[]`. See `archive/llm-authoring-handoff.md` §5.2.
- [x] Anatomical pose-atom renames (`Q_CP3` → `CROSS_STEP_RIGHT_TO_LEFT`, etc.). See `archive/llm-authoring-handoff.md` §5.3.

- [x] using intelligent model like opus4.7 do a deep review of the source
  code/core logic and composition before moving - make sure no duplication and redundancies

### Agent Context Infrastructure (ACI) — improvement workstream

> **Activation:** owner-greenlit 2026-05-09. Active Phase 2 scope, parallel to
> the VPI pipeline below. These tasks are mostly content/config, not code;
> they're small and independent.
>
> **Why this exists.** Every LLM agent landing on the repo (inside Kiro,
> Claude, Cursor, Codex, whatever) currently pays a big setup tax: traverse
> README → specs/README → tasks → glossary → system-design → types.ts → a
> recipe → the action vocab before it can produce useful output. Measured
> surface: live source + live docs ≈ 9.5k lines ≈ 24k tokens; deprecated
> docs add ~15k more lines of noise that agents grep into. Every authoring
> turn pays that tax again. Curating the surface is a one-time fix that
> pays back every turn.
>
> **The deliberate non-goal: RAG / embeddings / vector DB / MCP-over-source.**
> The entire authoritative surface fits in one context window. Retrieval is
> solution-seeking-problem at this scale. Revisit the call when either of:
> (a) repo grows past ~500 source files, or (b) Phase 3 free-text sequencia
> resolution ships and needs semantic search as a product feature. Until
> then, invest in curation, not retrieval.
>
> **Ordering.** ACI.1 → ACI.2 → (ACI.3 ∥ ACI.4) → ACI.5 → ACI.6 → ACI.7 →
> ACI.8 → ACI.9. ACI.0 is the decision-memo and is done when the memo is
> committed.
>
> **Invariants.** (1) No ML in `npm test` or CI. (2) No external API calls
> at build time. (3) Curated artifacts that duplicate source-of-truth data
> (codemap, schema doc) are freshness-checked the same way `universe.json`
> is.

#### ACI.0 — Decision memo: curation over retrieval

- [x] Write `docs/agent-context-decisions.md` (one page).
- [x] Record the scale numbers: live source LOC, live docs LOC, deprecated
  docs LOC, universe.json size, typical recipe size. Cite the current
  authoring tax (hops per task).
- [x] Record the call: curation-first, no RAG at current scale.
- [x] Record the revisit triggers: ~500 source files, OR Phase 3 free-text
  resolution needing semantic search. Either triggers opening ACI.10.
- [x] Record the target metric: typical agent-setup context tokens for an
  "author a new movement" task, before vs after ACI.1–8. Target ≥40%
  reduction.
- **Done when:** memo committed, targets pinned. **Done.**

#### ACI.1 — Quarantine deprecated docs (single biggest win)

- [x] Move `docs/old-deprecated-v1-LLM_DO_NOT_TOUCH/`, `docs/old-deprecated-
  v1.5-LLM_DO_NOT_TOUCH/`, `docs/old-deprecated-v2-LLM_DO_NOT_TOUCH/`, and
  `docs/old-deprecated-v3-LLM_DO_NOT_TOUCH/` into `.archive/docs/` at repo
  root. Keep git history via `git mv`.
- [x] Add `.archive/` to `.gitignore`-style agent-ignore conventions where
  the tooling supports it (Kiro agent config `resources` exclusion; Cursor
  `.cursorignore`; Claude Projects explicit exclude).
- [x] Leave `specs/archive/` in place — it's reference for active Phase 2
  work (e.g. the llm-authoring-handoff describes the modifier grammar and
  the §5.10 description blocks that feed ACI.4).
- [x] Add a one-line pointer in `docs/README.md` saying where the quarantined
  content lives for auditing.
- **Done when:** `find docs -name '*deprecated*'` returns empty, `.archive/
  docs/` has the moved content, `npm test` green.

#### ACI.2 — Fatten AGENTS.md to a real prelude

- [x] Rewrite `AGENTS.md` (currently 9 lines) to a one-page prelude covering:
  - Read order (AGENTS.md → specs/README → tasks → brief → source).
  - Scope reminder (active Phase 2 = VPI + glossary; everything else inactive).
  - Closed action vocabulary enum, verbatim from `src/domain/types.ts`.
  - Stance catalog: rlb, llb, cocorinha, esquiva_lado, transient.
  - Pose-atom ID index grouped by family (ginga, au, kick_*, esquiva_*, etc).
  - Deprecated NO-GO list: `.archive/`, `docs/old-deprecated-*`,
    `specs/archive/` (reference only, not to modify).
  - The three CLIs that answer most queries: `author:storyboard`,
    `author:preview`, `author:list`/`author:describe` (post-ACI.3).
  - The "before claiming done" checklist: source/content/runtime changes run
    `npm run author:build`, `npm test`, and `git diff --stat output-movements/`;
    docs/Markdown-only guidance changes skip the build/test loop.
- [x] Target: ≤150 lines.
- **Done when:** any agent reading only AGENTS.md + specs/README.md +
  tasks.md + one agent brief (ACI.5) has enough context for ≥80% of
  common tasks. **Done.** (AGENTS.md at 147 lines; `npm test` green.)

#### ACI.3 — Structured query CLIs

- [x] Add `src/authoring/list-cli.ts` backing `npm run author:list`.
  Flags: `--scope=poses|movements|atoms` (atoms = pose IDs),
  `[--json]`, `[--filter role=<role>]`, `[--filter stance=<stance>]`,
  `[--filter family=<family>]`.
- [x] Add `src/authoring/describe-cli.ts` backing `npm run author:describe
  <id>`. Returns a single pose or movement as a compact card: id, label,
  role, stance, phase, markers, description block if present, and for
  movements: pose_interface order, transitions motion summary,
  weight_trajectory, parity.
- [x] Output target: ≤2 KB JSON typical per call. Deterministic.
- [x] Tests: golden fixture — `author:list --scope=poses --json` output
  parses, is stable across runs, covers all atoms.
- [x] Update AGENTS.md (ACI.2) to mention these as the preferred query
  surface instead of grepping universe.json.
- **Done when:** `npm test` green; both CLIs produce stable output for the
  current universe; AGENTS.md references them.

#### ACI.4 — Corporeal description blocks on all pose atoms

- [x] Implement the §5.10 design from `specs/archive/llm-authoring-handoff.
  md`: add optional `description: { body_shape, weight, facing,
  landmarks? }` to `AuthoredPoseAtom` (type + parser + schema).
- [x] Hand-author one description block per existing pose atom in
  `content/movements/poses/*.json`. 1–2 sentences of `body_shape`,
  categorical `weight` and `facing`, optional landmark list. ~56 atoms;
  one focused afternoon.
- [x] `author:describe` (ACI.3) includes the description block when
  present.
- [x] Test: every atom resolves with either a description block OR an
  explicit `description: null` marker indicating "deliberate abstraction,
  no corporeal reading" (for atoms like `PARALELA` that are schematic,
  not embodied).
- **Done when:** every atom has a description or an explicit null;
  `author:describe <any_pose_id>` returns corporeal prose an LLM can
  compose with. **Done.** (28 authored atoms: 25 with a full
  `PoseDescription` block, 3 schematic-null (`PARALELA`, `STEP_FIENTA`,
  `STEP_FIENTA_BACK`); grammar validator `validatePoseDescriptions` and
  `tests/pose-descriptions.test.ts` enforce the contract; `npm test` green.)

#### ACI.5 — Per-task agent briefs

- [x] Create `specs/agents/` directory.
- [x] Author one brief per common workflow. Each ≤3k tokens, self-contained,
  points at ONE task:
  - [x] `authoring-new-movement.md` — recipe DSL, action vocab, stance catalog,
    existing-atom cheat sheet, the validators that will check the output.
    The primary entry point for composing a new movement from existing
    atoms.
  - [x] `ingesting-pose-from-image.md` — VPI pipeline brief; redirects to
    tasks.md §VPI for the full task list, shows the ingest CLI usage,
    and lists the review steps.
  - [x] `quality-fixing-existing-pose.md` — known-issue list from live
    glossary/tasks, archive-safe note for the absent
    `docs/capoeira_feedback_5_3.md`, recapture flow, when to use
    `derived_from` + modifiers vs replace wholesale.
  - [x] `working-on-renderer.md` — bone connectivity, front-projection formula,
    the "refactors don't change renders" invariant.
  - [x] `working-on-compiler.md` — pass order, validator responsibilities,
    how to add a new validator safely.
- [x] Each brief's first line is a single-sentence scope declaration so
  an agent can accept/reject the brief in one read.
- [x] Update AGENTS.md to list the briefs under "read one of these after
  this file, based on your task."
- **Done when:** any of the five workflows can be completed by an agent
  reading only AGENTS.md + one brief + the one source file it edits. **Done.**

#### ACI.6 — VPI prompt pack

- **Depends on:** VPI.3 and VPI.5 shipping.
- [x] Create `specs/prompts/`.
- [x] Commit `vpi-semantic-fields.md` — the exact prompt string VPI.3 sends
  to the vision LLM, including the JSON-schema contract, the action
  vocabulary enum, and the few-shot atoms.
- [x] Commit `vpi-geometry-from-illustration.md` — the VPI.5 fallback
  prompt for line-drawing geometry extraction.
- [x] Versioned: each prompt file has a `version: N` front-matter; bumping
  the version requires updating the golden tests in VPI.3/VPI.5.
- [x] Tests: each prompt's committed structured-output fixtures parse
  against the current schema.
- **Done when:** `src/ingest/llm-semantic.ts` and `src/ingest/llm-geometry.
  ts` load their prompts from `specs/prompts/` rather than inlining them.

#### ACI.7 — Auto-generated schema doc

- [x] Add `scripts/emit-schema-doc.mjs` reading from `src/domain/schema.ts`
  (or Effect Schema metadata) and emitting `specs/schema.md` as human-
  and LLM-readable JSON-schema prose: each type, each field, each enum,
  the validation rules.
- [x] Add `npm run docs:schema` → regenerates.
- [x] Freshness-check in `npm test` (parallel to `check:artifacts-fresh`):
  `scripts/check-schema-doc-fresh.mjs` fails CI if `specs/schema.md` is
  stale relative to schema.ts.
- **Done when:** `specs/schema.md` is a committed, freshness-checked
  artifact; no agent needs to read the 40k schema parser to understand
  the pose-atom contract.

#### ACI.8 — Tool-native agent config

- [x] If the primary authoring workflow uses Kiro CLI:
  - Create `.kiro/agents/capoeira-studio.json` with `resources` globs
    pointing at AGENTS.md, specs/schema.md, and the briefs under
    specs/agents/. Specs/tasks/system-design/source files are loaded on
    demand only. Exclude `.archive/`, `docs/old-deprecated-*`,
    `node_modules/`, `dist/`.
  - Optional: `.kiro/skills/` for on-demand per-task briefs (each skill
    corresponds to one brief from ACI.5; Kiro loads them only when the
    model requests them).
- [x] If other tools are used (Claude Projects, Cursor, Codex), document
  the equivalent config in `docs/agent-context-decisions.md` (ACI.0):
  Claude Projects file list, Cursor `.cursorrules` / `.cursorignore`, etc.
- [x] Keep the universal artifacts (AGENTS.md, briefs, schema doc)
  canonical; tool-specific config only points at them, doesn't duplicate
  content.
- **Done when:** the primary tool's context list is the minimal
  AGENTS.md-plus-brief surface; every other tool has a one-page note in
  the memo on how to reproduce.

#### ACI.9 — Measure and decide

- **Depends on:** ACI.1–ACI.8 complete.
- [x] Record baseline (pre-ACI) and post-ACI agent-setup context for one
  concrete task: "author a new movement recipe from an existing pose
  vocabulary." Count tokens for each read the agent would make.
- [x] If token reduction ≥40%, close ACI. If <20%, diagnose which step
  didn't pay off and revisit.
- [x] Explicit decision point for ACI.10 (embeddings/RAG): only open if
  a revisit trigger from ACI.0 hits. Do not speculatively build.
- **Done when:** measurement committed to `docs/agent-context-decisions.md`
  §Results, and the call to stop-or-continue is made.

### Visual Pose Ingest Pipeline (VPI) — blocks remaining glossary

> **Activation:** owner-greenlit 2026-05-09. Active Phase 2 scope; do the VPI
> work before the blank-glossary rows in `### New Movements` below.
>
> **Why now.** Hand-authoring 15 × 3 joint coordinates per pose atom via
> prose-to-LLM is the bottleneck on the remaining glossary rows (Martelo × 4,
> Chapa, Armada, Meia Lua de Compasso × 2). Geometry is where LLMs hallucinate;
> prose is where that hallucination compounds. Replace the geometry loop with
> deterministic image ingest; keep the LLM in the symbolic loop (stance, role,
> phase, action, label).
>
> **Input modalities.** Both MVP:
> 1. **Photographs** of a capoeirista in a roughly front-facing camera angle
>    (the renderer's view constraint). Pose model handles these.
> 2. **Line-drawing illustrations** from capoeira books and notes. Pose models
>    fail; the vision LLM handles these under a dedicated fallback flag.
>
> **Output.** A proposed `AuthoredPoseAtom` JSON under
> `review/artifacts/proposed-atoms/<movement_id>/<pose_id>.json` plus a
> companion `.preview.svg`. The author reviews, edits, then manually copies
> accepted atoms into `content/movements/poses/*.json`. Never auto-commit.
>
> **Non-goals (MVP, explicit).** Live webcam capture (that is Phase 4). Video
> ingest. Multi-subject scenes. Cross-frame tracking. ML at runtime or in
> `npm test` / CI. Writing directly to `content/movements/poses/`. Training
> any custom model. Browser UI. WASM.
>
> **Invariants.** (1) The IR does not change. (2) The compiler, renderer,
> and runtime CLI never import from `src/ingest/`. (3) `npm test` stays
> ML-free. (4) Every
> committed atom is resolved coordinates with `provenance` pointing at its
> source image; the pipeline is not re-run on each build. (5) Existing
> rendered figures stay bit-for-bit identical — VPI adds new atoms, it never
> rewrites existing ones silently.
>
> **Architecture.** Two stages with a fallback branch:
> - **Geometry stage (deterministic).** Off-the-shelf 2D/3D pose estimation
>   (MediaPipe Pose Landmarker / BlazePose GHUM 3D) → 33 landmarks →
>   collapse to the 15-joint canonical skeleton. Photographs only.
> - **Semantic stage (LLM, structured output).** Vision LLM → `role`,
>   `stance`, `phase`, `label`, `markers`, `ground_contacts`, `description`.
>   Both modalities.
> - **Illustration geometry fallback (LLM).** Line drawings where the pose
>   model has no signal. Vision LLM produces joint coordinates directly,
>   flagged `provenance.ingest_method: 'llm_geometry'` so the human reviews
>   with extra suspicion.
> - **Canonicalization.** Retarget captured bone lengths to
>   `CANONICAL_SKELETON` ratios, align to `WORLD_FRAME`, snap pelvis to
>   origin, zero z when monocular confidence is low.
>
> **Deferable prerequisites — hereby activated from Phase 2.5.** T2.5.A
> (WORLD_FRAME), T2.5.D (CANONICAL_SKELETON), T2.5.H (PoseProvenance). These
> are required before the full photo/canonicalization/provenance pipeline
> (VPI.4, full VPI.6, VPI.7, VPI.8), but they are **not** blockers for VPI.1,
> VPI.3, VPI.5, or the Beija-flor `llm_geometry` fast path in VPI.6a. All
> other Phase 2.5 tasks remain NOT ACTIVE.
>
> **Task ordering.** Fast Beija-flor path: VPI.1 → VPI.3 → VPI.5 → VPI.6a
> using `llm_geometry`. Full pipeline path: (VPI.0 ∥ VPI.1) → (VPI.2 ∥ VPI.3)
> → VPI.4 → VPI.5 → full VPI.6 → VPI.7 → VPI.8.

#### VPI.0 — Activate 3D-domain prerequisites (deferable)

- **Optional/deferable for:** VPI.1, VPI.3, VPI.5, and the VPI.6a
  Beija-flor `llm_geometry` fast path.
- **Required before:** VPI.4, full VPI.6, VPI.7, and VPI.8.
- [x] Complete **T2.5.A** (WORLD_FRAME constant on `src/domain/types.ts`).
- [x] Complete **T2.5.D** (CANONICAL_SKELETON bone-ratio constant).
- [x] Complete **T2.5.H** (optional `provenance?: PoseProvenance` on
  `CanonicalPose`; schema parser defaults missing provenance to
  `{ kind: 'hand_authored' }`).
- **Done when:** the three constants/types exist and are exported; every
  existing atom resolves with `provenance.kind === 'hand_authored'`;
  `npm test` green; `output-movements/` unchanged.

#### VPI.1 — Bounded-context skeleton

- **Depends on:** none. May run before or in parallel with VPI.0.
- [x] Create `src/ingest/` with `README.md` stating: this is the Visual Pose
  Ingest bounded context; it produces proposed pose atoms under
  `review/artifacts/proposed-atoms/`; the IR never sees images; the
  compiler, renderer, and runtime CLI never import from `src/ingest/`, while
  ingest tests remain deterministic and ML-free.
- [x] `src/ingest/types.ts` exporting `ImageSource`, `LandmarkSample`,
  `IngestProposal`, `IngestMethod = 'pose_model' | 'llm_geometry' | 'hybrid'`.
- [x] Stub export from `src/ingest/index.ts`.
- [x] Add `review/artifacts/proposed-atoms/.gitkeep` so the directory exists;
  existing `.gitignore` rule `review/artifacts/*` keeps generated files out
  of git.
- **Done when:** types compile, `npm test` green, and runtime code outside
  `src/ingest/` does not import from this context.

#### VPI.2 — Geometry stage (photographs)

- **Depends on:** VPI.1. VPI.0 is not required to wrap the pose model, but
  is required later for VPI.4 canonicalization.
- [x] Write `docs/ingest-decisions.md` pinning the pose-model choice
  (MediaPipe vs alternatives), the runtime (python subprocess vs node
  bindings), and the 33→15 landmark collapse rules. One page, decision
  memo format.
- [x] Add `src/ingest/pose-model.ts` wrapping the chosen pose model. Input:
  image path. Output: `LandmarkSample { landmarks: Vec3[33], confidence:
  number[33] }`.
- [x] Add `src/ingest/landmark-remap.ts` collapsing 33 source landmarks →
  15 `JointName`s. Document each mapping (including which pairs average
  into our shoulder/hip canonical joints).
- [x] Commit a small fixture image (< 200 KB) at
  `tests/__fixtures__/ingest/photo-ginga-sample.jpg`.
- [x] Test: fixture → deterministic `LandmarkSample` with plausible ranges
  (y values in [-0.1, 2.0], ankle y < knee y < hip y, etc.).
- **Done when:** `npm test` green, fixture produces a valid
  `LandmarkSample`, remap documented.

#### VPI.3 — Semantic stage (vision LLM, structured output)

- **Depends on:** VPI.1.
- [x] Define `interface VisionLLM { describe(image, context): Promise<
  SemanticFields> }` in `src/ingest/llm-semantic.ts`. `SemanticFields`
  covers: `role`, `stance`, `phase` (via inferred action → ACTION_VOCABULARY
  phase), `label`, `markers`, `ground_contacts`, `description`.
- [x] Implement one concrete provider (suggest Claude for structured-output
  quality; keep the interface provider-agnostic so Gemini/GPT-4V/local
  Llava can swap in).
- [x] Prompt composition: pose-atom schema as JSON-schema, the full
  `ACTION_VOCABULARY` enum, the stance catalog, and 2–3 committed atoms as
  few-shot examples (e.g. `GINGA_RLB`, `STANDING_PARALLEL_PRE_KICK`).
- [x] API key sourced from `INGEST_LLM_API_KEY` env var. No key in repo.
- [x] Unit tests mock the provider; assert prompt structure and structured-
  output parsing. Integration test is opt-in, skipped unless the env var
  is set.
- **Done when:** unit tests green, structured output parses into valid
  `SemanticFields`, no API key required for `npm test`.

#### VPI.3a — Multi-provider vision LLM (cost + plan-access research)

> **Activation:** deferred follow-up, opened 2026-05-10 after VPI.6a
> exposed the "Claude Pro plan doesn't grant API access" gotcha. Not on
> the critical path — the `VisionLLM` and `GeometryVisionLLM` interfaces
> are already provider-agnostic, and the sidecar offline path works today
> for tests and for authors without any API key. Activate this task if
> (a) VPI.7 / VPI.8 rollout is blocked on recurring API cost or (b)
> live vision quality on the chosen provider proves insufficient.

**Findings — subscription plans vs API access (verified 2026-05-10):**

| Plan | Grants API key? | Notes |
|---|---|---|
| Anthropic Pro ($20/mo) | **No** | claude.ai web/app only. |
| Anthropic API pay-as-you-go | **Yes** | console.anthropic.com, $5 min. Works with existing `src/ingest/claude.ts` unchanged. |
| ChatGPT Plus/Pro ($20/$200/mo) | **No** | OpenAI docs: "The API has its own [billing]" — ChatGPT plan ≠ API access. |
| OpenAI API pay-as-you-go | **Yes** | platform.openai.com, separate billing. |
| **Google AI Studio (free tier)** | **Yes, free** | aistudio.google.com issues a free API key. Gemini 2.5 Pro / 3.x — rate-limited (~5 RPM on free tier) but not paywalled. 1M-token context. |
| Google AI Pro/Ultra ($20/$250+) | Web/app features; free API tier exists independently | |
| Gemini paid API (Vertex / Developer API) | **Yes** | Gemini 3 Pro ~$2/$12 per Mtok, 2.5 Pro $1.25/$10, Flash-Lite $0.10/$0.40. Cheaper per call than Claude / GPT-4o. |

**Cost estimate for full VPI.7 + VPI.8 rollout** (≈ 30 poses × 2 calls ×
~2 iterations ≈ 120 calls): Anthropic / OpenAI ~$1–2 total;
Gemini paid ~$0.10–1 total; Gemini via AI Studio free tier: $0.

**Paths forward:**

1. **Zero-code-change:** obtain an Anthropic API key (console.anthropic.com,
   separate from any Pro plan), set `INGEST_LLM_API_KEY` in a local `.env`
   (`.env` and `.env.*` are already `.gitignore`d). Load via
   `set -a; source .env; set +a` before `npm run ingest`. No code changes.
2. **Free via Google AI Studio — SHIPPED 2026-05-10.**
   - [x] Add `src/ingest/gemini.ts` implementing `VisionLLM` +
     `GeometryVisionLLM` against the Gemini Developer API
     (`generativelanguage.googleapis.com/v1beta/models/<model>:generateContent`).
     Uses `x-goog-api-key` header auth and
     `generationConfig.responseMimeType: application/json` for strict JSON output.
   - [x] Add `--provider claude|gemini` flag to `src/ingest/ingest-cli.ts`
     and a `resolveProvider` factory so the CLI picks the right class.
     Auto-detects from env when `--provider` is omitted: Gemini if only its
     key is present, Claude otherwise.
   - [x] Unit tests with mocked `fetchImpl` for both semantic and geometry
     paths (`tests/ingest-prompts.test.ts`). Asserts the request hits the
     correct URL, sends `x-goog-api-key`, base64-inlines the image, and
     requests JSON-only output. Negative tests for missing key and safety
     blocks.
   - [x] Update `docs/ingest-decisions.md` with provider selection
     rationale.
   - [x] Update `.env.example` with `INGEST_GEMINI_API_KEY` and
     `INGEST_GEMINI_MODEL` placeholders (both documented as commented-out
     defaults).
3. **OpenAI provider:** same shape as (2), separate `src/ingest/openai.ts`,
   `chat/completions` with `image_url` content parts. Required if owner
   prefers GPT-5 structured-output quality over Gemini. Not yet
   implemented — open this sub-task if (a) or (b) in Activation holds.

**Decision criteria:**
- Sidecar-only authoring covers single-pose pilots (VPI.6a, done).
- A live provider becomes necessary when the author wants pipeline output
  without manually pre-producing structured JSON.
- If free/cheap live-call is the goal, Gemini via AI Studio beats every
  other option on cost and is competitive on quality for pose-from-image
  extraction.

**Done when:** this task is either (a) closed explicitly as "sidecar path
is sufficient, live providers deferred" or (b) one of the two code-change
paths ships with unit tests and a documented env var
(`INGEST_GEMINI_API_KEY` or `INGEST_OPENAI_API_KEY`) plus provider flag.

#### VPI.4 — Canonicalization

- **Depends on:** VPI.0 (CANONICAL_SKELETON, WORLD_FRAME), VPI.2.
- [x] Add `src/ingest/canonicalize.ts` exporting
  `canonicalizeLandmarks(sample, options) → { joints: Record<JointName,
  Vec3>, confidence: Record<JointName, number> }`.
- [x] Steps: (1) retarget captured bone lengths to `CANONICAL_SKELETON`
  ratios relative to measured torso length; (2) align pelvis to origin,
  floor at y=0; (3) reorient so torso is vertical and figure faces +X;
  (4) zero z on joints flagged `monocular_2d` or with confidence below
  threshold (start at 0.5, tune on fixtures).
- [x] Tests against the VPI.2 fixture: pelvis at origin ±ε, bone lengths
  match canonical ±5%, grounded feet have y ≈ 0, deterministic output.
- **Done when:** `npm test` green, fixture canonicalizes deterministically.

#### VPI.5 — Illustration geometry fallback (line drawings)

- **Depends on:** VPI.3.
- [x] Extend `VisionLLM` with `describeGeometry(image, context): Promise<
  Record<JointName, Vec3>>` — returns joint coordinates in the same
  normalized unit space as existing atoms (pelvis ≈ (0, 0.5, 0), head
  y ≈ 1.1, feet y ≈ 0).
- [x] Commit a small fixture line-drawing at
  `tests/__fixtures__/ingest/illustration-au.png` (extract one frame from
  a book illustration; verify the book's license permits it, or render a
  small stick-figure proxy with existing SVG tooling).
- [x] Test: fixture → all 15 joints present, bone lengths are nonzero and
  plausible, `ingest_method: 'llm_geometry'` in the resulting proposal, and
  T2.5.D skeleton-ratio deviations surface as proposal advisory notes.
- **Done when:** an illustration fixture produces a pose that
  `npm run author:preview` renders without schema errors.

#### VPI.6 — Ingest CLI + proposal writer

- **Depends on:** VPI.2, VPI.3, VPI.4, VPI.5.
- [x] Add `src/ingest/ingest-cli.ts` with flags:
  `--image <path> --pose-id <ID> --movement <movement_id>`
  `[--method pose_model|llm_geometry|hybrid]`
  `[--derived-from <pose_id>]`
  `[--label <string>]`.
- [x] Orchestration: for `hybrid`, try pose model first; if mean confidence
  < threshold OR the caller passed `--method llm_geometry`, fall back to
  LLM geometry. Always run the semantic stage. Canonicalize.
- [x] Emit `review/artifacts/proposed-atoms/<movement_id>/<pose_id>.json`
  with full `AuthoredPoseAtom` shape plus `provenance: { kind: 'captured',
  source: { image_path, ingest_method, captured_at }, author }`.
- [x] Also emit `<pose_id>.preview.svg` via `renderPoseSvgFromCanonical` so
  the reviewer sees the figure immediately.
- [x] Emit `<pose_id>.commit.json` with only the `AuthoredPoseAtom` shape so
  reviewers do not have to prune `vpi_review` fields by hand.
- [x] Wire `--derived-from` to `AuthoredPoseAtom.derived_from`; derived
  proposals omit authored `joints`/`body`/`angles` in commit JSON while
  retaining preview geometry for review.
- [x] Surface captured provenance on `author:describe` pose cards.
- [x] Add `llm_geometry` bone-ratio advisories against `CANONICAL_SKELETON`
  instead of silently accepting stylized proportions.
- [x] Document that `llm_geometry` is not retargeted through landmark
  canonicalization; it is constrained to project space and quality-checked
  with advisory notes.
- [x] Cover explicit `--method pose_model` low-confidence behavior: it refuses
  LLM fallback and stays `pose_model`.
- [x] Add reviewer guidance to preserve captured `provenance` when copying
  proposal atoms into `content/movements/poses/`.
- [x] Never auto-write to `content/movements/poses/`. The reviewer's job:
  read the proposal JSON, inspect the preview SVG, run
  `npm run author:preview` after pasting, then hand-copy into the target
  poses file.
- [x] Add `npm run ingest` to `package.json`.
- [x] Golden test: fixture photo + fixture illustration → proposal JSON +
  preview SVG, both shape-validated.
- **Done when:** `npm run ingest -- --image <fixture> --pose-id TEST_POSE
  --movement chapa` produces both artifacts; `npm test` green.

#### VPI.6a — Beija-flor impact pose insertion (single-pose pilot)

- **Depends on:** VPI.1, VPI.3, and VPI.5 for the fastest `llm_geometry`
  path. Does not require VPI.0 unless the accepted atom must carry the final
  `PoseProvenance` type immediately.
- **Can start before:** VPI.2, VPI.4, and full VPI.6 if using a line drawing
  or other reference where the LLM geometry fallback is the intended method.
- [x] Gather 2-3 reference images for the Beija-flor impact moment into
  `temp/move-images/beija_flor/`. Prefer one clear photo plus one
  illustration/reference frame if available.
- [x] Run the ingest pipeline for one new atom, suggested id
  `BEIJA_FLOR_IMPACT`, with `--movement beija_flor --method llm_geometry`
  for the fast path. Use `--method hybrid` later only if the photo geometry
  path is already available.
- [x] Review
  `review/artifacts/proposed-atoms/beija_flor/BEIJA_FLOR_IMPACT.json`
  and `.preview.svg`; verify the impact shape, grounded contacts,
  stance `transient`, role/action semantics, and description.
- [x] If VPI.0 is still deferred, mark the proposal as VPI-fast-path output
  and do not block review on final `PoseProvenance`; add provenance when
  VPI.0 lands or when committing the accepted atom if the type already
  exists.
- [ ] Commit the accepted atom into the appropriate pose family file under
  `content/movements/poses/` (likely a new Beija-flor/aerial family file
  only if the existing families do not fit cleanly).
- [ ] Update `src/authoring/movements/beija_flor.ts`: insert the new atom
  between current CP2 and CP3 so it becomes the new CP3; renumbering is
  implicit from sequence order.
- [ ] If the new CP3 uses action `impact`, change the old CP3/new CP4
  checkpoint action from `paralela` to `recovery` so phase order stays
  valid: entry/paralela -> impact -> recovery -> base_exit.
- [ ] Preserve Beija-flor's lateral transition intent: CP2 should still show
  the right-moving arrow, the new impact CP3 should carry the impact
  action/moment, and the following panel should still recover left toward
  the ginga exit.
- [ ] Run `npm run author:storyboard beija_flor`, `npm run author:build`,
  `npm test`, and inspect rendered output. Because this intentionally
  changes Beija-flor rendering, `output-movements/` diffs are expected but
  must be limited to Beija-flor artifacts.
- **Done when:** Beija-flor renders with a distinct impact CP inserted
  between the old CP2 and old CP3, the new atom has reviewed VPI
  provenance/description, and tests are green.

#### VPI.6b — High-quality VPI architecture pilot on Beija-flor CP3

> **Activation:** next VPI task after the first Beija-flor CP3 attempt
> exposed that `llm_geometry` alone is not high enough quality for the
> impact pose. This task uses Beija-flor CP3 as the pilot for the winning
> architecture before expanding VPI to more movements.

- **Depends on:** VPI.2, VPI.3a, VPI.4, VPI.5, VPI.6, and the Beija-flor
  reference set from VPI.6a.
- **Goal:** VPI should produce the highest practical quality for a still
  pose while remaining cheap enough to use repeatedly: local pose model
  first, Gemini schema-bound correction second, rendered preview critique
  third, Nano Banana Pro only as an optional visual-reference helper.
- [x] Update `docs/ingest-decisions.md` with the 2026-05-10 provider
  decision: primary VPI structured-output model is Gemini
  `gemini-3.1-pro-preview` when paid quota is available; budget fallback is
  Gemini 2.5 Pro/Flash; OpenAI/Claude are optional second-opinion reviewers;
  Nano Banana Pro (`gemini-3-pro-image-preview`) is for source-image cleanup
  or annotated visual references, not canonical joint extraction.
- [x] Update `src/ingest/gemini.ts` to use Gemini's current structured-output
  request shape (`generationConfig.responseFormat.text.mimeType:
  application/json` plus a JSON schema) instead of relying only on prompt
  text saying "return JSON".
- [x] Add explicit JSON schemas for VPI semantic fields, illustration
  geometry, and 33-landmark output. Keep them local to `src/ingest/` and
  parsed again by the existing TypeScript validators so provider output is
  both schema-constrained and runtime-validated.
- [x] Add a source-proportion mapping contract for high-quality VPI output:
  estimate the source figure's height envelope, torso length, hip width,
  upper/lower leg lengths, arm lengths, and major silhouette axes, then
  normalize into Capoeira Studio project space while preserving the visible
  person's relative proportions. This is a fuzzy form match, not an
  immutable body-size lock; later authoring tools may resize/retarget poses,
  but the initial VPI proposal should not shorten long legs or flatten the
  source figure's height/dimensions.
- [x] Add a `--quality` or equivalent CLI path for `high` mode:
  `pose_model`/MediaPipe landmarks first, canonicalize to project space,
  then ask Gemini to correct the 15-joint geometry and semantics using the
  source image plus the rendered preview/pose-model draft as context.
- [x] Add a model-quality ladder to the Gemini provider configuration:
  `INGEST_GEMINI_MODEL_HIGH=gemini-3.1-pro-preview`,
  `INGEST_GEMINI_MODEL_BUDGET=gemini-2.5-flash` or `gemini-2.5-pro`, and an
  optional `INGEST_GEMINI_IMAGE_MODEL=gemini-3-pro-image-preview` for Nano
  Banana Pro visual-reference work. Document expected paid/free-tier
  behavior in `.env.example`.
- [x] Add a preview critique pass that renders the proposed atom to SVG,
  sends the source image + preview SVG/PNG back to the structured-output
  reviewer, and asks for either `accept` or a bounded joint-delta patch with
  reasons. The critique must compare the form and proportions of the source
  figure, including height envelope, leg length, knee/ankle reach, torso
  slope, arm reach, and major negative-space shapes, not just whether all
  joints are present. The critique output must be deterministic JSON and
  never write directly to `content/movements/poses/`.
- [x] Add reviewer artifact files under
  `review/artifacts/proposed-atoms/<movement_id>/`: initial proposal,
  corrected proposal, proportion report, critique JSON, and final
  `.commit.json`, so a human can see the whole chain before accepting the
  atom.
- [x] Run the new high-quality path on
  `temp/move-images/beija-flor/impact-right.png` for
  `BEIJA_FLOR_IMPACT`; compare specifically against the source image's
  figure-left leg (viewer-right leg), leg length/proportion, one-hand
  support, torso tilt, and chambered opposite leg.
- [x] Accept the corrected CP3 only after the rendered front preview matches
  the Beija-flor impact intent better than the current VPI.6a proposal and
  the critique pass returns `accept` or only minor reviewer-approved deltas.
- [x] Keep Nano Banana Pro out of the canonical path unless the source image
  itself needs a clearer annotated reference. If used, preserve both the
  original source image and generated/annotated helper in provenance notes;
  canonical joints must still come from pose-model + structured Gemini review
  and human acceptance.
- [x] Verification for this code/content task: run
  `npm run author:storyboard beija_flor`, `npm run author:build`,
  `npm test`, and `git diff --stat output-movements/`; output diffs should
  be limited to Beija-flor artifacts unless the task intentionally broadens.
- **Done when:** Beija-flor CP3 is produced through the high-quality VPI loop,
  its provenance/review artifacts explain the model ladder and correction
  chain, tests are green, and the accepted pose visibly fixes the
  figure-left/viewer-right leg mismatch without compressing the source
  figure's leg length or height proportions.

#### VPI.7 — First captured movement (proof of concept)

- **Depends on:** VPI.0 and full VPI.6.
- [ ] Complete **VPI.6b** first if the owner wants the Beija-flor CP3 pilot
  to validate the high-quality VPI architecture before the broader Chapa
  rollout.
- [ ] Complete **VPI.6a** first if the owner wants the smaller Beija-flor
  single-pose pilot before the full Chapa rollout.
- [ ] Pick **Chapa** (linear push kick, bilaterally symmetric, static peak,
  easy to photograph, no rotation). Fallback candidate if references are
  hard to source: **Martelo front leg land back**.
- [ ] Gather ≥ 3 reference images (mix of photo + illustration) into
  `temp/move-images/chapa/`.
- [ ] Run the ingest pipeline per checkpoint. Review each proposal. Commit
  accepted atoms into `content/movements/poses/kicks.json`.
- [ ] Author `src/authoring/movements/chapa.ts` using the new atoms.
- [ ] Register in `src/authoring/movements/index.ts`.
- [ ] `npm run author:build` → `npm run render:readme` → verify the
  glossary row lands.
- [ ] Write a short retrospective at `docs/vpi-retro.md`: end-to-end time
  vs prose-authoring, where the pose model was wrong, where the LLM was
  wrong, any pipeline bugs discovered.
- **Done when:** Chapa renders in README, retrospective committed,
  pipeline either unchanged or with documented fixes.

#### VPI.8 — Roll out to remaining glossary rows

- **Depends on:** VPI.7.
- [ ] Author the remaining seven blank-glossary rows (Martelo × 4, Armada,
  Meia Lua de Compasso × 2) via the pipeline.
- [ ] Update `specs/movement-glossary.md` status column as each lands.
- [ ] Update README glossary table.
- [ ] Note any glossary rows that need 3D rotation (Compasso, Armada) and
  — if they render badly from front view — flag them to the owner as the
  trigger for activating Phase 2.5 and Phase 4 rather than cramming them
  into VPI.
- **Done when:** `specs/movement-glossary.md` WIP list is empty for the
  current scope.

### Impact Motion Primitives (IMP) — intent-level strike vocabulary

> **Activation:** owner-greenlit 2026-05-10. Active Phase 2 scope. Runs in
> parallel with VPI. IMP.1–IMP.4 unblock the remaining blank glossary rows
> (Armada, Meia Lua de Compasso ×2, Martelo ×4, Chapa) — those movements
> cannot be meaningfully rendered from the front view without a primitive-
> aware glyph, because today's renderer would draw Armada, MLC, Chapa, and
> Queixada with nearly identical `limb_arc`/`linear` arrows.
>
> **Why this exists.** `MovementAction` tells us *what phase* a checkpoint
> is (impact, peak, follow_through…). `MotionAnnotation` tells us *what
> geometric transformation* happens on a transition (lateral translate,
> rotate around vertical axis, arc around a limb anchor, linear translate).
> Neither captures the *semantic shape* of a strike: a bênção is a thrust,
> a queixada is a crescent arc, an armada is a full-body spin, a martelo is
> a chambered diagonal. These shapes are how capoeiristas name and
> distinguish movements, and they map 1:1 to distinct glyphs a reader can
> recognize at a glance. Today this information lives only in prose
> cultural notes. IMP lifts it to the type layer, the authored recipe, the
> renderer, and the README glossary note — "at all levels."
>
> **Relationship to `MotionAnnotation`.** Additive, not replacing.
> `MotionAnnotation` remains the geometric primitive (used by
> `weight_trajectory`, mirror, and the existing transition arrows).
> `ImpactPrimitive` is the intent-level primitive (used by the new glyph,
> the README glossary note, and future agentic reasoning). A given spin
> checkpoint may carry both — they must not contradict.
>
> **Non-goals.** Primitives for non-striking movements (ginga, esquiva,
> step_fienta, au-family inversions — all primitive-less). 3D / side-view
> rendering. Replacing the existing transition arrow system. ML.
>
> **Ordering.** IMP.0 → IMP.1 → (IMP.2 ∥ IMP.3) → IMP.4 → IMP.5 → IMP.6.
> IMP.5 overlaps with the `New Movements` sub-section below; IMP.5 is the
> authoring pass that uses primitives.

#### IMP.0 — Decision memo: vocabulary, locus, mirror behavior

- **Depends on:** none.
- [ ] Write `docs/impact-primitive-decisions.md` (one page, memo format
  consistent with `docs/ingest-decisions.md`).
- [ ] Pin the closed vocabulary. Starting proposal (confirm or revise in the
  memo — do not invent new values outside the memo): `thrust`, `arc`,
  `spin`, `chambered_diagonal`. Justify each with one capoeira-cultural
  sentence and one geometric sentence.
- [ ] Assign each existing impact-carrying movement a primitive and record
  the justification:
  - bênção → `thrust` (sole-of-foot push along a straight outward line)
  - chapa → `thrust` (same family — striking surface is the plate of the
    foot on a linear outward trajectory)
  - queixada → `arc` (outside-in crescent sweep, no full-body rotation)
  - meia_lua_de_frente → `arc` (inside-out crescent; same primitive, mirror
    sweep direction)
  - armada → `spin` (full 360° body rotation carries the strike)
  - meia_lua_de_compasso (both variants) → `spin` (compass-pivot spin;
    hand(s) planted is the pivot, leg traces the half-moon)
  - feinta-armada → `spin` (feint-then-spin; when authored, same primitive)
  - martelo (all 4 variants) → `chambered_diagonal` (knee chambers up,
    then leg snaps diagonally outward to target)
- [ ] Pin the encoding locus. Starting proposal (confirm or revise): add
  optional `impact_primitive?: ImpactPrimitive` to `MovementCheckpointAnnotation`
  (compiled) and to the authored recipe checkpoint shape in
  `src/authoring/types.ts`. Rationale: movement-local, attaches to the
  specific checkpoint carrying the impact/peak/follow_through action, and
  survives variant and mirror compilation cleanly. Reject alternatives in
  the memo: movement-level (too coarse for variants like martelo-land-back
  vs land-sideways where the primitive is the same but other fields differ)
  and transition-level (the primitive describes a *moment*, not a
  between-moment transformation).
- [ ] Pin mirror behavior: primitives are invariant under left/right
  mirroring. Rotation direction on any co-present `MotionAnnotation` is
  already mirrored by `mirrorMotion`.
- [ ] Pin the MotionAnnotation coexistence rule: if a checkpoint carries
  both `impact_primitive: 'spin'` and a `MotionAnnotation` of
  `kind: 'spin'`, the two must agree on rotation direction — the compiler
  should assert this. Similarly for arc-kind primitives and `limb_arc`
  MotionAnnotations.
- [ ] Decide glyph placement at a high level (the renderer task will do the
  SVG math). Starting proposal: `thrust` = straight outward arrow from the
  hip in the kick direction, same weight as existing transition arrows;
  `arc` = crescent path with arrowhead (reuses the existing `limb_arc`
  arrow style but marked as a primitive glyph); `spin` = horizontal orbit
  oval positioned above the figure's head, long axis horizontal, aspect
  ratio ~3:1, with an arrowhead on the oval showing rotation direction
  (this is visually distinct from the existing small-head-arc spin glyph
  and is the main new asset); `chambered_diagonal` = two-segment path —
  first segment straight up from hip to a chamber point, second segment
  diagonal outward to the strike target, single arrowhead on the diagonal
  segment.
- **Done when:** memo committed; IMP.1 can cite section numbers for the
  vocabulary, locus, and mirror/coexistence rules; no code changes.

#### IMP.1 — Type-level introduction (additive, no behavior change)

- **Depends on:** IMP.0.
- [ ] Add the `ImpactPrimitive` closed string union to `src/domain/types.ts`
  using exactly the vocabulary pinned in IMP.0. Export from
  `src/domain/index.ts`.
- [ ] Add optional `impact_primitive?: ImpactPrimitive` to
  `MovementCheckpointAnnotation` (compiled) and to the authored recipe
  checkpoint shape in `src/authoring/types.ts`. Do not make it required.
- [ ] Extend `src/domain/schema.ts` to parse and validate the field; reject
  unknown values with a path-scoped error (follow the existing
  `readEnum`/`fail` pattern).
- [ ] Compiler validator addition in
  `src/authoring/validate/grammar.ts`: reject `impact_primitive` on
  checkpoints whose action's phase is not `impact`, `peak`, or
  `follow_through`. Include the action name and movement id in the error.
- [ ] Compiler coexistence check: when a checkpoint carries both
  `impact_primitive` and a `MotionAnnotation` on its incoming/outgoing
  transition whose `kind` overlaps (primitive `spin` + `MotionAnnotation.
  spin`, primitive `arc` + `MotionAnnotation.limb_arc`), assert rotation
  directions agree. Primitives without a geometric partner (`thrust`,
  `chambered_diagonal`) skip the check.
- [ ] Regenerate `specs/schema.md` via `npm run docs:schema`.
- [ ] Add `tests/impact-primitive.test.ts` covering: (a) every allowed
  primitive parses; (b) unknown primitive fails with a clear error; (c)
  primitive on a non-impact/peak/follow_through phase fails; (d)
  coexistence-direction mismatch fails; (e) a matching pair passes.
- **Done when:** `npm test` green; `git diff output-movements/` empty —
  this task is purely additive at the type layer, no authored recipe
  touches this field yet.

#### IMP.2 — Annotate committed impact movements

- **Depends on:** IMP.1.
- [ ] Add `impact_primitive` on the impact/peak checkpoint of:
  - `src/authoring/movements/bencao.ts` → `thrust`
  - `src/authoring/movements/queixada.ts` → `arc`
  - `src/authoring/movements/meia_lua_de_frente.ts` → `arc`
- [ ] Verify the coexistence rule from IMP.1 passes for each — if queixada
  or meia_lua_de_frente carries a `limb_arc` MotionAnnotation, its
  direction must match the primitive's implied sweep direction (the memo
  should have resolved this).
- [ ] Extend `tests/impact-primitive.test.ts` with an assertion that each
  of these three compiled movements resolves with the expected primitive.
- [ ] Regenerate `content/movements/universe.json` via `npm run author:build`.
- [ ] `output-movements/` should still match — renderer support lands in
  IMP.3.
- **Done when:** `npm test` green; `git diff output-movements/` empty; the
  three authored recipes carry `impact_primitive`.

#### IMP.3 — Renderer glyphs (first intentional rendered-output change)

- **Depends on:** IMP.1. May run in parallel with IMP.2, but IMP.2 must land
  before committing the rendered diff.
- [ ] Extend `src/render/svgRenderer.ts` with one renderer per primitive.
  Each renders on the checkpoint panel that carries the
  `impact_primitive`, not on transitions.
  - `thrust` — straight outward arrow from the striking hip/foot in the
    kick direction. Reuse the existing `MOTION_STROKE` and arrow marker so
    weight/colour are consistent. Direction resolved from the striking
    limb's joint geometry, not from `MotionAnnotation`.
  - `arc` — crescent path with arrowhead. Reuse the existing `limb_arc`
    arc-drawing logic (including `arc_position` when the checkpoint's
    outgoing `MotionAnnotation` provides it); the only delta is that the
    glyph is tagged with `data-impact-primitive="arc"` so it can be
    styled independently of a plain `limb_arc` annotation.
  - `spin` — horizontal orbit oval above the figure's head. Long axis
    horizontal, aspect ratio ~3:1. Arrowhead on the oval indicates
    rotation direction (CW/CCW; default CW if no MotionAnnotation.spin is
    present). This is the main new SVG asset. Deliberately visually
    distinct from the existing small-head-arc spin glyph so readers can
    tell "this strike is a spin" apart from "the body turns between
    these two poses."
  - `chambered_diagonal` — two-segment path. Segment 1: straight up from
    the striking hip to a chamber point at roughly knee height on the
    opposite side. Segment 2: diagonal line from chamber point outward to
    the strike target. Single arrowhead on segment 2.
- [ ] Each glyph emits a `<g class="impact-primitive" data-impact-primitive="
  <name>">` wrapper so the strip CSS can style or hide it independently.
- [ ] If a checkpoint has both a primitive glyph and a plain
  `MotionAnnotation` arrow on the same panel and they would overdraw, the
  primitive glyph wins and the plain arrow is suppressed for that panel
  (document in code JSDoc and test). `display_motion: 'suppress'` on the
  checkpoint already suppresses the plain arrow; the primitive glyph
  ignores that and renders unconditionally when `impact_primitive` is set.
- [ ] Update `tests/renderer.test.ts` with structural assertions per
  primitive: the glyph's `<g>` wrapper is present with the right
  `data-impact-primitive`, and the expected number of path segments is
  emitted (1 for thrust, 1 for arc, 1 for spin, 2 for chambered_diagonal).
  Keep assertions structural, not pixel-perfect.
- [ ] Re-render the README glossary: `npm run render:readme`. Committed
  SVGs for bênção, queixada, and meia_lua_de_frente (and their `_left`
  mirrors, six files total) will change. Visually review each before
  committing.
- **Done when:** `npm test` green; `git diff output-movements/` is limited
  to the six expected files; owner has done a visual review of at least
  bênção and queixada to confirm the glyphs read correctly.

#### IMP.4 — Mirror and sequencia invariance

- **Depends on:** IMP.3.
- [ ] Confirm `src/domain/mirror.ts` leaves `impact_primitive` invariant
  under `mirrorMovement`. Add a test asserting
  `bencao_left.impact_primitive === 'thrust'`, etc.
- [ ] Confirm `resolveSequencia` does not alter `impact_primitive` across
  composition; add a short JSDoc note on `resolveSequencia` clarifying
  that primitives are a property of the checkpoint and are preserved
  across stance joins.
- [ ] Extend `tests/sequencia.test.ts` with one composition case that
  asserts primitives survive a join.
- **Done when:** mirror and sequencia tests green; no behavior regression.

#### IMP.5 — New movements authored with primitives (overlaps `New Movements`)

- **Depends on:** IMP.3 for glyph rendering; VPI pipeline (VPI.6 / VPI.7 /
  VPI.8) for the underlying pose atoms.
- [ ] As each blank glossary row lands via VPI, set its `impact_primitive`
  per the IMP.0 memo:
  - Chapa → `thrust`
  - Armada → `spin`
  - Meia Lua de Compasso — two hands → `spin`
  - Meia Lua de Compasso — one hand → `spin`
  - Martelo — front leg, land sideways → `chambered_diagonal`
  - Martelo — front leg, land back → `chambered_diagonal`
  - Martelo — back leg, land sideways → `chambered_diagonal`
  - Martelo — back leg, land back → `chambered_diagonal`
  - Feinta-armada (if/when authored as its own movement or variant) →
    `spin`
- [ ] Register each in `src/authoring/movements/index.ts` as usual.
- [ ] Tick the matching checkbox in the `New Movements` sub-section below
  as each lands.
- **Done when:** every blank glossary row that lands via VPI carries the
  correct `impact_primitive` and renders with the expected glyph.

#### IMP.6 — README cultural-note pass

- **Depends on:** IMP.5 (or may run earlier per-movement as IMP.2 / IMP.5
  movements land).
- [ ] Update `MOVEMENT_META` in `scripts/render-readme.mjs` so each
  primitive-carrying movement's note mentions the primitive kind in plain
  language. Example: bênção note ends "— a straight thrusting kick";
  armada's ends "— a full-body spin"; martelo's ends "— a chambered
  diagonal strike." No schema changes; just human-facing glossary text
  that stays in lockstep with the visual glyph.
- [ ] Keep notes short — a single added sub-clause is fine. Do not rewrite
  the existing cultural history.
- **Done when:** `npm test` green (the README-freshness check will rebuild
  the glossary); all primitive-carrying glossary rows mention the
  primitive in plain language.

### New Movements

Author these via the VPI pipeline (see above). Do not start this sub-section
until VPI.6 is complete. VPI.7 (Chapa) is the first row. Each row needs
its `impact_primitive` set per IMP.5 before the rendered glossary row is
accepted.

- [ ] Martelo - front leg - land sideways                *(primitive: `chambered_diagonal`)*
- [ ] Martelo - front leg - land back                    *(primitive: `chambered_diagonal`)*
- [ ] Martelo - back leg - land sideways                 *(primitive: `chambered_diagonal`)*
- [ ] Martelo - back leg - land back                     *(primitive: `chambered_diagonal`)*
- [ ] Chapa                                              *(VPI.7 proof of concept; primitive: `thrust`)*
- [ ] Armada                                             *(primitive: `spin`)*
- [ ] Meia Lua de Compasso - two hands                   *(primitive: `spin`)*
- [ ] Meia Lua de Compasso - one hand                    *(primitive: `spin`)*

improvements (human written):
- [ ] in beija_flor, add VPI-authored impact pose between current CP2 and
  CP3 (new CP3; tracked as VPI.6a)
- [ ] in step fientas need to improve hands
- [] in mlf, hands are suddnly going up in cp5
- [ ] annotate bênção, queixada, meia_lua_de_frente with their impact
  primitives (tracked as IMP.2)


For new movements: gather images → `npm run ingest` → review proposals →
commit accepted atoms to `content/movements/poses/*.json` → author the recipe
in `src/authoring/movements/*.ts` → `author:build` → tests →
`render:readme` → update `movement-glossary.md`. For existing-movement
quality fixes, update only the affected recipe/pose artifacts and inspect the
intended rendered diff.


## Phase 2.5 — 3D Domain Formalization (NOT ACTIVE)

> **Do not start without owner greenlight.** This phase is a prerequisite for Phase 4 (Kinesthetic Authoring) and it unlocks side-view rendering for Phase 3. Rationale and target contracts: `docs/capoeira_feedback_5_5.md`.
>
> **Invariant: every task must keep rendered SVG output bit-for-bit identical to current output.** Verify with `npm test` + `npm run render:readme` + `git diff --stat output-movements/` — any non-empty diff is a regression unless the task explicitly changes output (none of these do).
>
> Order: T2.5.A, T2.5.B, T2.5.D, T2.5.H can run in parallel. T2.5.C depends on T2.5.B. T2.5.E depends on T2.5.D. T2.5.F and T2.5.G depend on T2.5.B (root transform already wired). T2.5.I depends on T2.5.D. T2.5.J is last.

### T2.5.A — World frame constant

- [ ] Add `WORLD_FRAME` constant to `src/domain/types.ts` documenting `+X right`, `+Y up`, `+Z toward viewer`, `floor y=0`, `default facing +X`.
- [ ] Add a JSDoc block on `CanonicalPose` referencing `WORLD_FRAME`.
- [ ] No behavioral change. No test changes.
- **Done when:** constant exported, `npm test` green, no diff in `output-movements/`.

### T2.5.B — Root transform field (optional, defaulted)

- [ ] Add type `RootTransform = { translation: Vec3; yaw_deg: number }` to `src/domain/types.ts`.
- [ ] Add optional `root?: RootTransform` on `CanonicalPose`.
- [ ] Extend `src/domain/schema.ts` parser to accept `root` and default to `{ translation: {x:0,y:0,z:0}, yaw_deg: 0 }` when absent.
- [ ] Add test `tests/root-transform.test.ts` — every pose in `content/movements/universe.json` parses with a resolved `root`; default atoms get the zero root.
- [ ] Do NOT touch `src/render/project.ts` yet. That is T2.5.C.
- **Done when:** `npm test` green, `output-movements/` unchanged.

### T2.5.C — Wire root transform into projection (identity case)

- **Depends on:** T2.5.B.
- [ ] In `src/render/project.ts`, before computing normalized coords, apply `root.yaw_deg` as a rotation around Y to all joints, then add `root.translation` to all joints.
- [ ] All existing atoms have the zero default, so the math is identity for current content.
- [ ] Add test `tests/projection.test.ts` — snapshot every existing pose's projected 2D coords before and after this change; assert bitwise identical.
- **Done when:** `npm test` green, `output-movements/` unchanged, snapshot asserts identity.

### T2.5.D — Canonical skeleton constants

- [ ] Pick a reference pose atom (suggest `GINGA_RLB`) and compute bone-length ratios relative to pelvis→neck distance.
- [ ] Add `CANONICAL_SKELETON` constant to `src/domain/types.ts` with ratios: `torso`, `shoulder_width`, `hip_width`, `upper_arm`, `forearm`, `femur`, `tibia`, `neck`, `head`.
- [ ] Add JSDoc documenting the reference pose and the ratio formula.
- [ ] No behavioral change, no test changes.
- **Done when:** constant exported, `npm test` green.

### T2.5.E — Bone-length validator (advisory, locks current baseline)

- **Depends on:** T2.5.D.
- [ ] Create `src/domain/skeleton.ts` exporting `computeBoneLengths(pose: CanonicalPose) → Record<BoneName, number>` and `validateBoneProportions(pose: CanonicalPose, tolerance: number) → BoneIssue[]`.
- [ ] Pick the smallest tolerance that makes every existing atom pass; document it in a JSDoc comment.
- [ ] Add test `tests/skeleton.test.ts` — assert every atom in `universe.json` passes at that tolerance.
- [ ] Do NOT gate the compiler on this yet. Validator is advisory-only.
- **Done when:** `npm test` green, baseline tolerance documented.

### T2.5.F — View-aware projection

- **Depends on:** T2.5.C.
- [ ] Refactor `src/render/project.ts` so `projectPose(pose, box, view)` takes `view: View` (default `'front'`). `computeProjectionBox(poses, view)` takes the same.
- [ ] Extend `type View = 'front' | 'side' | 'three_quarter' | 'top'` in `src/render/project.ts` (or `src/render/svgRenderer.ts` — pick one home).
- [ ] Implement `'front'` using `(x, y)` — identical to current.
- [ ] Implement `'side'` using `(z, y)`.
- [ ] Implement `'three_quarter'` using a 45° yaw around Y applied to joint positions, then front-project.
- [ ] Implement `'top'` using `(x, z)`.
- [ ] Add test in `tests/projection.test.ts` — `'front'` output identical to current for every atom (snapshot); `'side'`, `'three_quarter'`, `'top'` produce well-formed output (non-NaN, within projection box).
- [ ] Expected side-view shape: since most current atoms have `z=0`, `side` view collapses to a vertical smear. Document this as known; it will improve when T2.5.H atoms (captured) land real z.
- **Done when:** `npm test` green, front-view bitwise unchanged.

### T2.5.G — Extend `MovementParameters.view` enum

- **Depends on:** T2.5.F.
- [ ] Change `view: 'front'` → `view: View` in `src/domain/types.ts` (`View` imported from render layer, or duplicated as a string-literal union — pick one).
- [ ] Every existing recipe continues to declare `view: 'front'`. No render output changes.
- [ ] Add `--view=<front|side|three_quarter|top>` CLI flag to `src/cli.ts`. Default is `front`. Currently only `front` produces meaningful output; others are advisory.
- [ ] Add test in `tests/cli.test.ts` — `--view=side` on `au` produces an SVG without errors.
- **Done when:** `npm test` green, default-path `output-movements/` unchanged.

### T2.5.H — `PoseProvenance` type + migration

- [ ] Add type `PoseProvenance = { kind: 'hand_authored' | 'captured' | 'derived'; author?: string; source?: { take_id: string; frame_index: number } }` to `src/domain/types.ts`.
- [ ] Add optional `provenance?: PoseProvenance` on `CanonicalPose`.
- [ ] Extend `src/domain/schema.ts` parser to default missing provenance to `{ kind: 'hand_authored' }`.
- [ ] Add test `tests/provenance.test.ts` — every existing atom resolves with `provenance.kind === 'hand_authored'`.
- [ ] No authored-data changes. Hand-authored is the default.
- **Done when:** `npm test` green, no diff in `content/` or `output-movements/`.

### T2.5.I — Derived ground contacts (advisory, warn-only)

- **Depends on:** T2.5.D.
- [ ] In `src/domain/skeleton.ts`, add `deriveGroundContacts(pose: CanonicalPose, floorThreshold: number) → BodyPart[]`. Rule: a foot/knee/hand is grounded if its joint y is below `floorThreshold` (start with `0.02`).
- [ ] Add test `tests/ground-contacts.test.ts` — for each atom, compare derived contacts to authored `body.ground_contacts`; log divergences to a baseline file. Do not fail the test yet.
- [ ] Divergences are expected (cf. `docs/capoeira_feedback_5_3.md` §2 — floating back foot in `GINGA_RLB`). They're fixed as part of Phase 2 content-quality, not here.
- **Done when:** `npm test` green, divergence baseline committed at `tests/__baselines__/ground-contacts.json`.

### T2.5.J — Document the 3D domain contracts in system-design

- **Depends on:** T2.5.A–T2.5.I complete and merged.
- [ ] Add a "3D Domain Contracts" section to `specs/system-design.md` documenting: world frame, root transform, canonical skeleton, view-aware projection, pose provenance, derived ground contacts.
- [ ] Reference `docs/capoeira_feedback_5_5.md` for rationale.
- [ ] Update the "Key Invariants" section if any invariant changes (e.g. "pose atoms assert the world frame").
- **Done when:** spec reads cleanly, `specs/README.md` read order still makes sense.

## Phase 3 — Sequencia Notebook MVP

Starts after Phase 2 glossary is complete. NOT in scope: ML, accounts, backend, parser, MediaPipe, Rust/WASM.

- [ ] Free-text sequencia input (aliases, normalization, did-you-mean)
- [ ] Stitched strip with stance trace
- [ ] Stance-mismatch feedback (loud errors, then fix suggestions)
- [ ] Deterministic 24fps mechanical clip (SLERP interpolation, no ML)
- [ ] localStorage saves
- [ ] Whole-sequencia mirror toggle
- [ ] Variant chips for ambiguous families

## Phase 4 — Kinesthetic Authoring MVP (NOT ACTIVE)

> **Do not start without owner greenlight.** This phase depends on Phase 2.5 (3D domain formalization) being complete AND Phase 3 having shipped. Rationale: `docs/capoeira_feedback_5_5.md` §4–§8.
>
> Scope: a new bounded context (`src/capture/`) that ingests sensor data → canonicalized `PoseTrack` → author-marked checkpoints → `AuthoredPoseAtom[]` feeding the existing compiler. **The IR does not change.** The back-end does not change. This is purely a new front-end for pose-atom authoring.
>
> Explicitly out of scope for the MVP: multi-author capture, IMU hardware, ML-assisted segmentation, cloud storage, real-time preview. Those are post-MVP.

### T4.A — Capture context skeleton

- [ ] Create `src/capture/` directory with a `README.md` explaining: this is the Kinesthetic Authoring bounded context, it produces `AuthoredPoseAtom`s that feed the existing compiler, the IR never embeds raw frames.
- [ ] Add `src/capture/types.ts` exporting `Take`, `PoseTrack`, `CheckpointMarker`, `RawFrame` (see `docs/capoeira_feedback_5_5.md` §4.1 for shapes).
- [ ] Stub export from `src/capture/index.ts`.
- **Done when:** types compile, `npm test` green, no runtime behavior.

### T4.B — Take JSON store convention

- [ ] Create `takes/` at repo root with a `README.md` explaining: one subdirectory per take, containing `take.json` (metadata + raw frames) and optional media (`.mp4`, `.mov`).
- [ ] Update `.gitignore` to ignore `takes/*/raw/` (large media) but track `takes/*/take.json`.
- [ ] Decide size policy: raw frames inline in JSON if < 5 MB, out-of-line otherwise. Document the threshold.
- **Done when:** README clear, `.gitignore` updated, policy documented.

### T4.C — MediaPipe ingester CLI

- **Depends on:** T4.A, T4.B.
- [ ] Add `src/capture/capture-cli.ts` — wraps MediaPipe Pose Landmarker (BlazePose GHUM 3D), captures from a webcam, emits a `Take.json` under `takes/<take-id>/`.
- [ ] Add `npm run capture -- --movement=<movement_id>` script.
- [ ] Take metadata: `{ id, timestamp, author, intended_movement_id, hardware: { kind: 'mediapipe', device: string }, raw_frames }`.
- [ ] Add tests in `tests/capture.test.ts` using a pre-recorded sample video (commit a small fixture) to avoid requiring a live webcam in CI.
- **Done when:** `npm run capture` produces a valid Take for a fixture video; `npm test` green.

### T4.D — Canonicalization service

- **Depends on:** T4.C, T2.5.D (canonical skeleton), T2.5.A (world frame).
- [ ] Add `src/capture/canonicalize.ts` exporting `canonicalizeTrack(rawFrames, CANONICAL_SKELETON) → PoseTrack`.
- [ ] Steps: (1) retarget raw bone lengths to canonical ratios, (2) align to world frame (pelvis at origin, spine vertical, facing +X), (3) apply Savitzky-Golay low-pass filter (~5 Hz cutoff).
- [ ] Add test using the T4.C fixture — canonicalized pelvis stays within bounded jitter, bone lengths match canonical within tolerance from T2.5.E.
- **Done when:** fixture canonicalizes deterministically, tests pass.

### T4.E — Checkpoint scrubber CLI

- **Depends on:** T4.D.
- [ ] Add `src/capture/scrub-cli.ts` — terminal UI. Shows frame index, basic ASCII skeleton preview, prompts for `(action, role, notes)` markers.
- [ ] Add `npm run capture:scrub -- --take=<take-id>` script.
- [ ] Output: `takes/<take-id>/checkpoints.json` containing `CheckpointMarker[]`.
- [ ] Do NOT attempt GUI / browser scrubber in MVP. Terminal is enough.
- **Done when:** agent can run scrub, mark 5+ checkpoints on a take, output file is well-formed.

### T4.F — Extract-to-atom service

- **Depends on:** T4.D, T4.E, T2.5.H (provenance).
- [ ] Add `src/capture/extract.ts` exporting `extractCheckpoints(track, markers, poseCatalog) → AuthoredPoseAtom[]`.
- [ ] For each marker: snapshot the frame, fill in `role`, `stance` (from nearest-neighbor atom in catalog OR marker override), `phase`, and `provenance: { kind: 'captured', source: { take_id, frame_index } }`.
- [ ] Do not auto-write to `content/movements/poses/`. Output to `takes/<take-id>/proposed-atoms/` for human review.
- **Done when:** fixture Take produces proposed atoms; atoms pass the schema parser from `src/domain/schema.ts`.

### T4.G — Corporeal truth validator

- **Depends on:** T4.D, T2.5.E (bone validator), T2.5.I (derived ground contacts).
- [ ] Add `src/capture/validate.ts` exporting `validateTrack(track) → Issue[]`. Issues: ground-contact discontinuity (foot un-plants without transient frame), bone-length drift over time, pelvis y-variance outside bounds.
- [ ] Run in `capture-cli` post-canonicalization; warn, don't fail.
- [ ] Add tests for each issue type with synthetic tracks.
- **Done when:** known-bad synthetic track produces the expected issue list; known-good fixture produces no issues.

### T4.H — First captured movement (proof of concept)

- **Depends on:** T4.A–T4.G complete.
- [ ] Capture `martelo_front_sideways` end-to-end: `npm run capture` → scrub → extract → human-review → commit atoms to `content/movements/poses/kicks.json`.
- [ ] Author the movement recipe in `src/authoring/movements/martelo_front_sideways.ts`.
- [ ] Verify with existing Phase 2 validators. Render. Update glossary.
- [ ] Write up the workflow in `docs/capoeira_feedback_<date>.md` — how long it took, what broke, what the capture quality felt like vs hand-authoring.
- **Done when:** Martelo renders in README, Phase 2 glossary row filled, retrospective written.

## Phase 5 — Rust/WASM Domain Kernel Exploration (NOT ACTIVE)

> **Do not start without owner greenlight.** This is a learning and performance exploration for after Phase 2.5, and preferably after Phase 4 has real captured-track workloads. It is **not** a wholesale port. TypeScript remains the authoring recipe language, compiler orchestration layer, CLI/browser shell, and SVG renderer unless measured bottlenecks prove otherwise.
>
> Rationale: at the current glossary scale, domain resolution and projection are already tiny costs. Rust becomes interesting when the project has heavier pure-domain work: 3D transforms, skeleton validation, ground-contact derivation, captured-track canonicalization, filtering, interpolation, and batch diagnostics over many frames.

### T5.0 — Rust Kernel Readiness in TypeScript (OWNER GREENLIT)

These are preparatory TypeScript refactors that make the later Rust boundary smaller and more boring. They do not start a Rust crate, do not change rendered figures, and must leave `content/movements/universe.json` plus README artifacts fresh.

- [x] Add type-theoretic helpers that mirror Rust shapes: branded primitives, non-empty arrays, and exhaustive union checks.
- [x] Add structured `Result`/`Either` entry points around domain parsing while preserving the existing throwing APIs.
- [x] Isolate numeric contracts and pure kernel-facing exports for geometry/motion functions that are likely Rust candidates.
- [x] Add focused tests for the new Rust-readiness contracts.
- [x] Split JSON boundary DTOs from validated domain values.
- [x] Make domain errors tagged data while preserving existing `MovementValidationError` throwing APIs.
- [x] Push non-empty validated types into movement pose order / sequencia refs.
- [x] Move projection into the pure domain/kernel surface while preserving existing render import paths.
- [x] Add a golden fixture writer for the future Rust sidecar.
- **Done when:** `npm test` is green and generated universe/render artifacts are unchanged. **Done.**

### T5.A — Boundary decision memo

- [ ] Write `docs/rust-domain-kernel.md` describing the intended boundary: pure deterministic domain math only, no authoring recipe DSL, no rendered-figure changes.
- [ ] List candidate Rust-owned functions: pose mirroring, root transforms, view projection, projection-box computation, bone-length measurement, ground-contact derivation, PoseTrack canonicalization, smoothing/filtering, and interpolation.
- [ ] List non-goals: porting `src/authoring/movements/*.ts`, replacing `compileUniverse.ts`, replacing the SVG renderer, or changing `content/movements/universe.json`.
- **Done when:** the memo makes the Rust boundary boringly explicit and leaves Phase 2/3/4 behavior untouched.

### T5.B — Golden-test Rust sidecar spike

- **Depends on:** T5.A.
- [ ] Create a Rust crate or sidecar prototype that reads the committed `universe.json` and implements a tiny pure subset: mirror pose, compute projection box, and project front view.
- [ ] Add golden tests against existing TypeScript output for every current pose atom. Front-view output must remain bit-for-bit compatible after agreed rounding.
- [ ] Keep integration file-based/CLI-first. Do not introduce WASM until browser reuse is needed.
- **Done when:** `npm test` remains green, Rust tests are green, and the prototype changes no rendered artifacts.

### T5.C — Capture workload benchmark

- **Depends on:** Phase 4 fixture data and T5.B.
- [ ] Benchmark TypeScript vs Rust on real or fixture `PoseTrack` data for canonicalization, retargeting, filtering, interpolation, skeleton validation, and ground-contact diagnostics.
- [ ] Compare whole-pipeline latency, not just inner-loop math. Include JSON/FFI/WASM boundary costs.
- [ ] Decide whether Rust should stay a learning sidecar, become a CLI helper, or become a shared WASM domain kernel.
- **Done when:** a short benchmark note justifies one path with measured numbers.

## Later

Side-view as default for kicks/inversions, BPM controls, GIF export, CondMDI/MDM, accounts, roda mode, IMU suit upgrade, ML-assisted checkpoint segmentation.
