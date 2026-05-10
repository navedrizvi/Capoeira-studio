# Capoeira Studio Specs

## Read Order

1. This file — scope and rules
2. `system-design.md` — architecture
3. `movement-glossary.md` — what movements exist
4. `tasks.md` — what to do next
5. `patterns.md` — abstract patterns (goldens, freshness checks, branded types, bounded contexts, discriminated unions, etc.). Reference material, not a brief. Read when a test or invariant surprises you.

Historical context: `specs/archive/`

Project quickstart: `../README.md`

Broader docs map: `../docs/README.md`

Forward-looking design (read before Phase 2.5, Phase 4, or Phase 5 work — NOT before Phase 2):

- `../docs/capoeira_feedback_5_3.md` — current render truthfulness feedback
- `../docs/capoeira_feedback_5_5.md` — 3D domain formalization + kinesthetic authoring ideation

## Scope

**Phase 2 is active.** Three workstreams, runnable in parallel for (0) and (1):

0. **Agent Context Infrastructure (ACI)** — curate the repo surface so
   agents stop paying a setup tax every turn. Non-goal: RAG/embeddings
   (overkill at this scale). See `tasks.md` §Phase 2 → Agent Context
   Infrastructure.
1. **Visual Pose Ingest (VPI) pipeline** — authoring-time image-to-pose
   ingest under `src/ingest/`. Unblocks the remaining blank glossary rows.
   See `tasks.md` §Phase 2 → Visual Pose Ingest Pipeline.
2. **Blank README glossary rows** — authored via VPI once VPI.6 is
   complete. See `tasks.md` §Phase 2 → New Movements.

**ML is allowed only in VPI authoring-time tooling** (`src/ingest/`). The IR
(`content/movements/universe.json`), the compiler, the renderer, the CLI,
and `npm test` stay ML-free and deterministic. Don't expand into Phase 3
browser work, animation, parser, database, or anything not in the explicit
glossary list.

**Phase 2.5 (3D Domain Formalization), Phase 4 (Kinesthetic Authoring), and Phase 5 (Rust/WASM Domain Kernel Exploration) are planned but NOT active.** They exist in `tasks.md` so we don't lose the design context. Do not start them without owner greenlight. VPI activates T2.5.A, T2.5.D, and T2.5.H as prerequisites; all other Phase 2.5 tasks remain inactive. If you're a quick agent landing in the repo, work Phase 2 (ACI/VPI/glossary) only.

## Rules

1. `content/movements/universe.json` is generated — never hand-edit it
2. Don't change rendered figures during refactors
3. Run `npm test` before claiming completion
4. Update `system-design.md` when architecture changes
